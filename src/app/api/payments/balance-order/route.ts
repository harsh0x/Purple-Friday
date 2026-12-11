import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRazorpayConfig } from "@/lib/env";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/security/origin";
import { getOrderByIdOrNumber, ORDER_STORE } from "@/server/orders/state-machine";
import {
  createRazorpayOrder,
  resolvePaymentLink,
  verifyOrderOwnership,
} from "@/server/payments/razorpay-service";

const balanceOrderSchema = z.object({
  orderNumber: z.string().min(3).optional(),
  payToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { success: false, error: "Cross-origin requests are forbidden." },
      { status: 403 }
    );
  }

  const clientKey = getClientKey(req, "payments_balance_order");
  const rateLimit = await checkRateLimit(clientKey, 15, 60000);
  if (!rateLimit.success) {
    return NextResponse.json(
      { success: false, error: "Too many payment attempts." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = balanceOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: "Invalid request." }, { status: 400 });
    }

    const { orderNumber, payToken } = parsed.data;
    let order = orderNumber
      ? (await getOrderByIdOrNumber(orderNumber)) || ORDER_STORE.get(orderNumber)
      : undefined;

    if (!order && payToken) {
      const resolved = await resolvePaymentLink(payToken);
      order = resolved?.order;
    }

    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    const isOwner = await verifyOrderOwnership(req, order, payToken);
    if (!isOwner) {
      return NextResponse.json(
        { success: false, error: "Not authorized for this order." },
        { status: 403 }
      );
    }

    if (order.paymentStatus === "PAID") {
      return NextResponse.json(
        { success: false, error: "Order is already fully paid." },
        { status: 400 }
      );
    }

    const alreadyPaid = order.advancePaidPaise ?? 0;
    const amountToPayPaise =
      alreadyPaid === 0
        ? (order.amountDueNowPaise ?? order.total)
        : (order.balanceDuePaise ?? Math.max(0, order.total - alreadyPaid));

    if (amountToPayPaise < 100) {
      return NextResponse.json(
        { success: false, error: "No payable balance remaining." },
        { status: 400 }
      );
    }

    const { keyId } = getRazorpayConfig();

    // Retry payment: reuse open Razorpay order if no payment captured yet and amount is unchanged
    if (alreadyPaid === 0 && order.razorpayOrderId) {
      return NextResponse.json({
        orderNumber: order.orderNumber,
        razorpayOrderId: order.razorpayOrderId,
        amount: amountToPayPaise,
        currency: "INR",
        keyId,
        prefill: {
          name: order.customerName || "",
          email: order.customerEmail || "",
          contact: order.customerPhone || "",
        },
      });
    }

    const rzpOrder = await createRazorpayOrder({
      amountPaise: amountToPayPaise,
      receipt: `${order.orderNumber}-BAL`.slice(0, 40),
      notes: {
        orderNumber: order.orderNumber,
        type: alreadyPaid === 0 ? "RETRY" : "BALANCE",
      },
    });

    order.razorpayOrderId = rzpOrder.id;
    order.updatedAt = new Date().toISOString();
    ORDER_STORE.set(order.orderNumber, order);
    ORDER_STORE.set(order.id, order);

    return NextResponse.json({
      orderNumber: order.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amount: amountToPayPaise,
      currency: "INR",
      keyId,
      prefill: {
        name: order.customerName || "",
        email: order.customerEmail || "",
        contact: order.customerPhone || "",
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to initialize payment." },
      { status: 500 }
    );
  }
}
