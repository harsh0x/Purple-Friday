import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin/admin-session";
import { requireAdmin } from "@/lib/admin/permissions";
import { isSameOrigin } from "@/lib/security/origin";
import { getOrderByIdOrNumber, ORDER_STORE } from "@/server/orders/state-machine";
import { markPaid } from "@/server/payments/razorpay-service";

const recordPaymentSchema = z.object({
  amountRupees: z.number().positive(),
  method: z.enum(["UPI", "BANK_TRANSFER", "CASH", "CHEQUE"]),
  reference: z.string().min(2).max(120),
  expectedVersion: z.number().int().positive().optional(),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const session = await getAdminSession();
  try {
    requireAdmin(session);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Forbidden";
    return NextResponse.json({ error: msg }, { status: 403 });
  }

  try {
    const { orderNumber } = await params;
    const body = await req.json();
    const parsed = recordPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payment payload." },
        { status: 400 }
      );
    }

    const order = (await getOrderByIdOrNumber(orderNumber)) || ORDER_STORE.get(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (
      parsed.data.expectedVersion !== undefined &&
      order.version !== parsed.data.expectedVersion
    ) {
      return NextResponse.json(
        { error: "Someone changed this, refresh" },
        { status: 409 }
      );
    }

    const amountPaise = Math.round(parsed.data.amountRupees * 100);
    const balanceDuePaise =
      order.balanceDuePaise ?? Math.max(0, order.total - (order.advancePaidPaise ?? 0));

    if (amountPaise > balanceDuePaise) {
      return NextResponse.json(
        { error: "Amount exceeds remaining balance due." },
        { status: 400 }
      );
    }

    const settled = await markPaid(
      order.orderNumber,
      `manual_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      amountPaise,
      {
        method: parsed.data.method,
        reference: parsed.data.reference.trim(),
        recordedBy: session?.email || "admin@purplefriday.in",
      }
    );

    return NextResponse.json({
      success: true,
      order: settled.order,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to record payment";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
