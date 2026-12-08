import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin/admin-session";
import { requireAdmin } from "@/lib/admin/permissions";
import { isSameOrigin } from "@/lib/security/origin";
import { createNotification } from "@/lib/admin/notifications";
import { findUserByEmail } from "@/lib/auth-service";
import { writeAudit } from "@/lib/admin/audit";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export interface AdminMessageLogRecord {
  id: string;
  userId?: string | null;
  customerEmail?: string | null;
  orderNumber?: string | null;
  adminId: string;
  template: string;
  subject: string;
  body: string;
  channels: string[];
  status: string;
  createdAt: string;
}

const globalForMsgLogs = globalThis as unknown as {
  __pfAdminMessageLogs?: AdminMessageLogRecord[];
};
const ADMIN_MESSAGE_LOGS: AdminMessageLogRecord[] =
  globalForMsgLogs.__pfAdminMessageLogs ?? (globalForMsgLogs.__pfAdminMessageLogs = []);

function isResendConfigured(): boolean {
  const apiKey = process.env.RESEND_API_KEY;
  return Boolean(apiKey && !apiKey.includes("sample") && apiKey.startsWith("re_"));
}

const notifyUserSchema = z.object({
  email: z.string().email("Valid customer email is required.").optional().or(z.literal("")),
  customerId: z.string().optional(),
  orderNumber: z.string().optional(),
  template: z.string().max(60).optional(),
  title: z.string().trim().min(2, "Subject / title is required.").max(120),
  body: z.string().trim().min(2, "Message body is required.").max(1000, "Max 1000 characters."),
  link: z.string().optional(),
  sendEmail: z.boolean().optional(),
  whatsappOpened: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  try {
    requireAdmin(session);
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Forbidden" },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const customerId = searchParams.get("customerId")?.trim();
  const email = searchParams.get("email")?.toLowerCase().trim();
  const orderNumber = searchParams.get("orderNumber")?.trim();

  const merged = new Map<string, AdminMessageLogRecord>();
  for (const m of ADMIN_MESSAGE_LOGS) {
    const matchUser = customerId && m.userId === customerId;
    const matchEmail = email && m.customerEmail?.toLowerCase() === email;
    const matchOrder = orderNumber && m.orderNumber === orderNumber;
    if ((!customerId && !email && !orderNumber) || matchUser || matchEmail || matchOrder) {
      merged.set(m.id, m);
    }
  }

  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
      const orFilters: Array<Record<string, unknown>> = [];
      if (customerId) orFilters.push({ userId: customerId });
      if (orderNumber) orFilters.push({ orderNumber });
      const rows = await prisma.messageLog.findMany({
        where: orFilters.length > 0 ? { OR: orFilters } : undefined,
        orderBy: { createdAt: "desc" },
        take: 30,
      });
      for (const r of rows) {
        merged.set(r.id, {
          id: r.id,
          userId: r.userId,
          orderNumber: r.orderNumber,
          adminId: r.adminId,
          template: r.template,
          subject: r.subject || "",
          body: r.body,
          channels: r.channels,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
        });
      }
    }
  } catch {
    // Memory fallback
  }

  const messages = Array.from(merged.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 30);

  return NextResponse.json({
    success: true,
    messages,
    resendConfigured: isResendConfigured(),
  });
}

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin requests forbidden." }, { status: 403 });
  }

  const session = await getAdminSession();
  try {
    requireAdmin(session);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Forbidden";
    return NextResponse.json({ error: msg }, { status: 403 });
  }

  const rl = await checkRateLimit(getClientKey(req, "admin_notify_customer"), 30, 60000);
  if (!rl.success) {
    return NextResponse.json({ error: "Too many messages sent. Please slow down." }, { status: 429 });
  }

  try {
    const raw = await req.json();
    const parsed = notifyUserSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid notification payload." },
        { status: 400 }
      );
    }

    const email = (parsed.data.email || "").toLowerCase().trim();
    const user = email ? await findUserByEmail(email) : null;
    const resolvedUserId = user?.id || parsed.data.customerId || null;
    const target = resolvedUserId || email;

    const channels: string[] = [];
    if (!parsed.data.whatsappOpened) {
      channels.push("in_app");
      if (target) {
        await createNotification({
          audience: "CUSTOMER",
          userId: resolvedUserId,
          userOrRole: target,
          category: "message",
          orderNumber: parsed.data.orderNumber || null,
          title: parsed.data.title,
          body: parsed.data.body,
          link:
            parsed.data.link?.trim() ||
            (parsed.data.orderNumber ? `/account/orders/${parsed.data.orderNumber}` : "/account"),
        });
      }
      if (parsed.data.sendEmail && email && isResendConfigured()) {
        try {
          const fromEmail = process.env.EMAIL_FROM || "Purple Friday <orders@purplefriday.in>";
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [email],
              subject: parsed.data.title,
              text: parsed.data.body,
            }),
          });
          if (res.ok) channels.push("email");
        } catch {
          // Non-blocking
        }
      }
    } else {
      channels.push("whatsapp");
    }

    const now = new Date();
    const logId = `msglog_${now.getTime()}_${crypto.randomBytes(3).toString("hex")}`;
    const logStatus = parsed.data.whatsappOpened ? "WHATSAPP_OPENED" : "SENT";
    const logRecord: AdminMessageLogRecord = {
      id: logId,
      userId: resolvedUserId,
      customerEmail: email || null,
      orderNumber: parsed.data.orderNumber || null,
      adminId: session!.email,
      template: parsed.data.template || "custom",
      subject: parsed.data.title,
      body: parsed.data.body,
      channels,
      status: logStatus,
      createdAt: now.toISOString(),
    };

    ADMIN_MESSAGE_LOGS.unshift(logRecord);
    if (ADMIN_MESSAGE_LOGS.length > 500) ADMIN_MESSAGE_LOGS.pop();

    try {
      if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
        await prisma.messageLog.create({
          data: {
            id: logId,
            userId: resolvedUserId,
            orderNumber: parsed.data.orderNumber || null,
            adminId: session!.email,
            template: logRecord.template,
            subject: logRecord.subject,
            body: logRecord.body,
            channels,
            status: logStatus,
            createdAt: now,
          },
        });
      }
    } catch {
      // Memory fallback
    }

    await writeAudit({
      actor: session!.email,
      actorRole: session!.role,
      action: parsed.data.whatsappOpened ? "customer.whatsapp_opened" : "customer.message_sent",
      entityType: "CUSTOMER",
      entityId: email || resolvedUserId || "unknown",
      after: { title: parsed.data.title, channels, orderNumber: parsed.data.orderNumber || null },
    });

    return NextResponse.json({ success: true, messageLog: logRecord });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to send message.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
