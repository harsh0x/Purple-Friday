import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { ORDER_STORE } from "@/server/orders/state-machine";
import { isSameOrigin } from "@/lib/security/origin";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { toPaise } from "@/server/pricing/engine";

const verifySchema = z.object({
  orderNumber: z.string().min(3),
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { success: false, error: "Cross-origin requests are forbidden." },
      { status: 403 }
    );
  }

  const clientKey = getClientKey(req, "razorpay_verify");
  const rateLimitResult = await checkRateLimit(clientKey, 20, 60000);
  if (!rateLimitResult.success) {
    return NextResponse.json(
      { success: false, error: "Too many verification attempts." },
      { status: 429 }
    );
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    return NextResponse.json(
      { success: false, error: "Razorpay secret is not configured on the server." },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid payment verification payload." },
        { status: 400 }
      );
    }

    const { orderNumber, razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
    const memOrder = ORDER_STORE.get(orderNumber);

    if (memOrder?.razorpayOrderId && memOrder.razorpayOrderId !== razorpay_order_id) {
      return NextResponse.json(
        { success: false, error: "Order ID mismatch." },
        { status: 400 }
      );
    }

    const expectedHex = crypto
      .createHmac("sha256", keySecret)
      .update(`${razorpay_order_id.trim()}|${razorpay_payment_id.trim()}`)
      .digest("hex")
      .toLowerCase();
    const providedHex = razorpay_signature.trim().toLowerCase();

    const expectedBuf = Buffer.from(expectedHex, "utf8");
    const providedBuf = Buffer.from(providedHex, "utf8");

    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      return NextResponse.json(
        { success: false, error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();
    if (memOrder) {
      memOrder.paymentMethod = "RAZORPAY";
      memOrder.paymentStatus = "PAID";
      memOrder.razorpayOrderId = razorpay_order_id;
      memOrder.razorpayPaymentId = razorpay_payment_id;
      memOrder.paidAt = nowIso;
      memOrder.advancePaidPaise = toPaise(memOrder.total);
      memOrder.balanceDuePaise = 0;
      memOrder.updatedAt = nowIso;
    }

    try {
      await prisma.order.updateMany({
        where: { orderNumber },
        data: {
          paymentMethod: "RAZORPAY",
          paymentStatus: "PAID",
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
          balanceDuePaise: 0,
        },
      });
    } catch {
      // Order may only exist in memory store during local dev without seeded DB row
    }

    return NextResponse.json({
      success: true,
      orderNumber,
      paymentId: razorpay_payment_id,
      paymentStatus: "PAID",
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Payment verification failed.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
