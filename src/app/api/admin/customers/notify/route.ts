import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin/admin-session";
import { requireAdmin } from "@/lib/admin/permissions";
import { isSameOrigin } from "@/lib/security/origin";
import { createNotification } from "@/lib/admin/notifications";
import { findUserByEmail } from "@/lib/auth-service";
import { writeAudit } from "@/lib/admin/audit";

const notifyUserSchema = z.object({
  email: z.string().email("Valid customer email is required."),
  title: z.string().min(2, "Notification title is required.").max(120),
  body: z.string().min(2, "Notification message is required.").max(500),
  link: z.string().optional(),
});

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

  try {
    const raw = await req.json();
    const parsed = notifyUserSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid notification payload." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const user = await findUserByEmail(email);
    const target = user?.id || email;

    const notif = await createNotification({
      userOrRole: target,
      title: parsed.data.title.trim(),
      body: parsed.data.body.trim(),
      link: parsed.data.link?.trim() || "/account",
    });

    await writeAudit({
      actor: session!.email,
      actorRole: session!.role,
      action: "customer.notification_sent",
      entityType: "CUSTOMER",
      entityId: email,
      after: { title: notif.title, target },
    });

    return NextResponse.json({ success: true, notification: notif });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to send notification.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
