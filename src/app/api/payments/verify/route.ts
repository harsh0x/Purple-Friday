import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRazorpayConfig } from "@/lib/env";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/security/origin";
import { getOrderByIdOrNumber, ORDER_STORE } from "@/server/orders/state-machine";
import {
  captureRazorpayPayment,
  fetchRazorpayPayment,
  markPaid,
  verifyOrderOwnership,
  verifyRazorpaySignature,
} from "@/server/payments/razorpay-service";

const verifyPaymentSchema = z.object({
  orderNumber: z.string().min(3),
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
  payToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { success: false, error: "Cross-origin requests are forbidden." },
      { status: 403 }
    );
  }

  const clientKey = getClientKey(req, "payments_verify");
  const rateLimit = await checkRateLimit(clientKey, 20, 60000);
  if (!rateLimit.success) {
    return NextResponse.json(
      { success: false, error: "Too many verification attempts." },
      { status: 429 }
    );
  }

  let keySecret: string;
  try {
    keySecret = getRazorpayConfig().keySecret;
  } catch {
    return NextResponse.json(
      { success: false, error: "Razorpay is not configured on the server." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = verifyPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid payment verification payload." },
        { status: 400 }
      );
    }

    const { orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature, payToken } =
      parsed.data;

    const order = (await getOrderByIdOrNumber(orderNumber)) || ORDER_STORE.get(orderNumber);
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    const isOwner = await verifyOrderOwnership(req, order, payToken);
    if (!isOwner) {
      return NextResponse.json(
        { success: false, error: "Not authorized to verify this order." },
        { status: 403 }
      );
    }

    if (!order.razorpayOrderId || order.razorpayOrderId !== razorpay_order_id) {
      return NextResponse.json(
        { success: false, error: "Order ID mismatch." },
        { status: 400 }
      );
    }

    if (
      !verifyRazorpaySignature(
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature,
        keySecret
      )
    ) {
      return NextResponse.json(
        { success: false, error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    // Expected paise: for initial payment use amountDueNowPaise; for subsequent balance payment use balanceDuePaise
    const alreadyPaid = order.advancePaidPaise ?? 0;
    const expectedPaise =
      alreadyPaid === 0
        ? (order.amountDueNowPaise ?? order.total)
        : (order.balanceDuePaise ?? Math.max(0, order.total - alreadyPaid));

    // Fetch payment from Razorpay to verify order_id, amount, currency, and capture if authorized
    const rzpPayment = await fetchRazorpayPayment(razorpay_payment_id);
    if (rzpPayment.order_id !== razorpay_order_id) {
      return NextResponse.json(
        { success: false, error: "Payment order mismatch." },
        { status: 400 }
      );
    }
    if (rzpPayment.currency !== "INR" || rzpPayment.amount !== expectedPaise) {
      return NextResponse.json(
        { success: false, error: "Payment amount or currency mismatch." },
        { status: 400 }
      );
    }

    if (rzpPayment.status === "authorized") {
      await captureRazorpayPayment(razorpay_payment_id, expectedPaise);
    } else if (rzpPayment.status !== "captured") {
      return NextResponse.json(
        { success: false, error: "Payment is not captured." },
        { status: 400 }
      );
    }

    const settled = await markPaid(order.orderNumber, razorpay_payment_id, expectedPaise, {
      razorpayOrderId: razorpay_order_id,
      method: "RAZORPAY",
    });

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      paymentId: razorpay_payment_id,
      paymentStatus: settled.order?.paymentStatus || "PAID",
      balanceDuePaise: settled.order?.balanceDuePaise ?? 0,
      alreadyProcessed: settled.alreadyProcessed,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Payment verification failed." },
      { status: 500 }
    );
  }
}
