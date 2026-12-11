import { NextRequest, NextResponse } from "next/server";
import { getRazorpayConfig } from "@/lib/env";
import { writeAudit } from "@/lib/admin/audit";
import {
  ORDER_STORE,
  REFUND_STORE,
  WEBHOOK_EVENT_STORE,
  setLastWebhookReceivedAt,
} from "@/server/orders/state-machine";
import {
  markPaid,
  markPaymentFailed,
  verifyRazorpayWebhookSignature,
} from "@/server/payments/razorpay-service";

export async function POST(req: NextRequest) {
  let webhookSecret: string | undefined;
  try {
    webhookSecret = getRazorpayConfig().webhookSecret;
  } catch {
    webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  }

  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get("x-razorpay-signature");

  if (!verifyRazorpayWebhookSignature(rawBody, signature, webhookSecret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  setLastWebhookReceivedAt(new Date().toISOString());

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const eventId = req.headers.get("x-razorpay-event-id")?.trim() || "";
  const eventType = String(payload.event || "unknown");

  if (eventId && WEBHOOK_EVENT_STORE.has(eventId)) {
    return NextResponse.json({ received: true, duplicate: true }, { status: 200 });
  }

  if (eventId) {
    WEBHOOK_EVENT_STORE.set(eventId, {
      eventId,
      eventType,
      createdAt: new Date().toISOString(),
    });
  }

  const payloadObj = (payload.payload || {}) as Record<string, { entity?: Record<string, unknown> }>;
  const paymentEntity = payloadObj.payment?.entity;
  const orderEntity = payloadObj.order?.entity;
  const refundEntity = payloadObj.refund?.entity;

  const rzpOrderId = String(paymentEntity?.order_id || orderEntity?.id || "");
  const rzpPaymentId = String(paymentEntity?.id || refundEntity?.payment_id || "");
  const notes = (paymentEntity?.notes || orderEntity?.notes || {}) as Record<string, unknown>;
  let orderNumber = typeof notes.orderNumber === "string" ? notes.orderNumber : "";

  if (!orderNumber && orderEntity?.receipt) {
    orderNumber = String(orderEntity.receipt);
  }
  if (!orderNumber && rzpOrderId) {
    for (const o of ORDER_STORE.values()) {
      if (o.razorpayOrderId === rzpOrderId) {
        orderNumber = o.orderNumber;
        break;
      }
    }
  }

  console.info(`[webhook:razorpay] event=${eventType} eventId=${eventId || "none"} order=${orderNumber || "unknown"}`);

  if ((eventType === "payment.captured" || eventType === "order.paid") && orderNumber && rzpPaymentId) {
    const amountPaise = Number(paymentEntity?.amount || orderEntity?.amount_paid || 0);
    if (amountPaise > 0) {
      await markPaid(orderNumber, rzpPaymentId, amountPaise, {
        razorpayOrderId: rzpOrderId || undefined,
        method: "RAZORPAY",
      });
    }
  } else if (eventType === "payment.failed" && orderNumber) {
    const reason = String(
      paymentEntity?.error_description || paymentEntity?.error_reason || "Payment failed"
    );
    await markPaymentFailed(orderNumber, reason);
  } else if (
    (eventType === "refund.created" || eventType === "refund.processed") &&
    refundEntity?.id
  ) {
    const rzpRefundId = String(refundEntity.id);
    const status = eventType === "refund.processed" ? "PROCESSED" : "PENDING";
    for (const [k, ref] of REFUND_STORE.entries()) {
      if (ref.reference === rzpRefundId || ref.razorpayPaymentId === rzpPaymentId) {
        ref.status = status;
        ref.reference = rzpRefundId;
        REFUND_STORE.set(k, ref);
      }
    }
    await writeAudit({
      actor: "RAZORPAY_WEBHOOK",
      actorRole: "SYSTEM",
      action: `WEBHOOK_${eventType.toUpperCase()}`,
      entityType: "REFUND",
      entityId: rzpRefundId,
      after: { status, orderNumber: orderNumber || undefined },
    });
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
