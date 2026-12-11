import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin/admin-session";
import { requireAdmin } from "@/lib/admin/permissions";
import { isSameOrigin } from "@/lib/security/origin";
import { writeAudit } from "@/lib/admin/audit";
import {
  getOrderByIdOrNumber,
  ORDER_STORE,
  REFUND_STORE,
  StoredRefundRecord,
} from "@/server/orders/state-machine";
import {
  createRazorpayRefund,
  getPaymentsForOrder,
  getRefundsForOrder,
} from "@/server/payments/razorpay-service";

const refundSchema = z.object({
  amountRupees: z.number().positive(),
  reason: z.string().min(3).max(300),
  idempotencyKey: z.string().min(6).max(120),
  razorpayPaymentId: z.string().optional(),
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
    const parsed = refundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid refund payload." },
        { status: 400 }
      );
    }

    const existingByKey = Array.from(REFUND_STORE.values()).find(
      (r) => r.idempotencyKey === parsed.data.idempotencyKey
    );
    if (existingByKey) {
      return NextResponse.json({ success: true, refund: existingByKey, duplicate: true });
    }

    const order = (await getOrderByIdOrNumber(orderNumber)) || ORDER_STORE.get(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (
      parsed.data.expectedVersion !== undefined &&
      order.version !== parsed.data.expectedVersion
    ) {
      return NextResponse.json({ error: "Someone changed this, refresh" }, { status: 409 });
    }

    const amountPaise = Math.round(parsed.data.amountRupees * 100);
    const totalPaidPaise = order.advancePaidPaise ?? 0;
    const existingRefunds = getRefundsForOrder(order.orderNumber).filter(
      (r) => r.status !== "FAILED"
    );
    const totalRefundedPaise = existingRefunds.reduce((sum, r) => sum + r.amountPaise, 0);
    const refundablePaise = Math.max(0, totalPaidPaise - totalRefundedPaise);

    if (amountPaise > refundablePaise) {
      return NextResponse.json(
        { error: "Refund amount exceeds paid minus already refunded amount." },
        { status: 400 }
      );
    }

    const payments = getPaymentsForOrder(order.orderNumber);
    const targetRzpPaymentId =
      parsed.data.razorpayPaymentId ||
      payments.find((p) => p.razorpayPaymentId && p.status === "CAPTURED")?.razorpayPaymentId ||
      order.razorpayPaymentId ||
      null;

    const refundNumber = `REF-${Date.now().toString().slice(-6)}`;
    const nowIso = new Date().toISOString();

    const refundRow: StoredRefundRecord = {
      id: `ref_${crypto.randomUUID()}`,
      orderId: order.id,
      orderNumber: order.orderNumber,
      refundNumber,
      amountPaise,
      reason: parsed.data.reason.trim(),
      type: targetRzpPaymentId ? "RAZORPAY" : "MANUAL",
      reference: null,
      razorpayPaymentId: targetRzpPaymentId,
      status: targetRzpPaymentId ? "PENDING" : "PROCESSED",
      processedBy: session?.email || "admin@purplefriday.in",
      processedRole: session?.role || "ADMIN",
      idempotencyKey: parsed.data.idempotencyKey,
      createdAt: nowIso,
    };

    // Store row first
    REFUND_STORE.set(refundRow.id, refundRow);

    if (targetRzpPaymentId) {
      try {
        const rzpRefund = await createRazorpayRefund({
          paymentId: targetRzpPaymentId,
          amountPaise,
          notes: { orderNumber: order.orderNumber, reason: refundRow.reason },
        });
        refundRow.reference = rzpRefund.id;
        refundRow.status = rzpRefund.status === "processed" ? "PROCESSED" : "PENDING";
        REFUND_STORE.set(refundRow.id, refundRow);
      } catch (err: unknown) {
        refundRow.status = "FAILED";
        REFUND_STORE.set(refundRow.id, refundRow);
        const msg = err instanceof Error ? err.message : "Razorpay refund failed";
        return NextResponse.json({ error: msg }, { status: 502 });
      }
    }

    order.refunds = getRefundsForOrder(order.orderNumber);
    order.version = (order.version || 1) + 1;
    order.updatedAt = new Date().toISOString();
    ORDER_STORE.set(order.orderNumber, order);
    ORDER_STORE.set(order.id, order);

    await writeAudit({
      actor: session?.email || "admin@purplefriday.in",
      actorRole: session?.role || "ADMIN",
      action: "ORDER_REFUND_ISSUED",
      entityType: "ORDER",
      entityId: order.orderNumber,
      after: {
        refundNumber,
        amountPaise,
        type: refundRow.type,
        reference: refundRow.reference,
        status: refundRow.status,
      },
    });

    return NextResponse.json({ success: true, refund: refundRow, order });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to process refund";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
