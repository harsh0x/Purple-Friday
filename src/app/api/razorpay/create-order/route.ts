import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { ORDER_STORE } from "@/server/orders/state-machine";
import { isSameOrigin } from "@/lib/security/origin";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

const createOrderSchema = z.object({
  orderNumber: z.string().min(3, "Order number is required."),
  amountPaise: z.number().int().positive().optional(),
  paymentToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { success: false, error: "Cross-origin requests are forbidden." },
      { status: 403 }
    );
  }

  const clientKey = getClientKey(req, "razorpay_create");
  const rateLimitResult = await checkRateLimit(clientKey, 15, 60000);
  if (!rateLimitResult.success) {
    return NextResponse.json(
      { success: false, error: "Too many payment attempts. Please wait a moment." },
      { status: 429 }
    );
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    return NextResponse.json(
      {
        success: false,
        error: "Razorpay is not configured on the server (missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET).",
      },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid request." },
        { status: 400 }
      );
    }

    const { orderNumber, amountPaise: clientAmountPaise, paymentToken } = parsed.data;
    const memOrder = ORDER_STORE.get(orderNumber);
    let amountInPaise = memOrder ? Math.round(memOrder.total) : 0;

    if (!memOrder) {
      try {
        const dbOrder = await prisma.order.findUnique({
          where: { orderNumber },
          select: { id: true, total: true },
        });
        if (dbOrder) {
          amountInPaise = Math.round(dbOrder.total * 100);
        }
      } catch {
        // Prisma DB may be unconfigured in local dev
      }
      if (!amountInPaise && clientAmountPaise && paymentToken) {
        const signingKey =
          keySecret ||
          process.env.NEXTAUTH_SECRET?.trim() ||
          process.env.ADMIN_JWT_SECRET?.trim() ||
          "pf_stateless_fallback";
        const expected = crypto
          .createHmac("sha256", signingKey)
          .update(`${orderNumber}:${clientAmountPaise}`)
          .digest("hex");
        const a = Buffer.from(expected, "utf8");
        const b = Buffer.from(paymentToken.trim(), "utf8");
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
          amountInPaise = clientAmountPaise;
        }
      }
      if (!amountInPaise) {
        return NextResponse.json(
          { success: false, error: "Order not found." },
          { status: 404 }
        );
      }
    }

    if (amountInPaise < 100) {
      return NextResponse.json(
        { success: false, error: "Order amount must be at least ₹1." },
        { status: 400 }
      );
    }

    const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: "INR",
        receipt: orderNumber,
        notes: { orderNumber },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok || !rzpData?.id) {
      return NextResponse.json(
        {
          success: false,
          error: rzpData?.error?.description || "Failed to initialize Razorpay order.",
        },
        { status: 502 }
      );
    }

    if (memOrder) {
      memOrder.razorpayOrderId = rzpData.id;
      memOrder.updatedAt = new Date().toISOString();
    }

    try {
      await prisma.order.updateMany({
        where: { orderNumber },
        data: { razorpayOrderId: rzpData.id },
      });
    } catch {
      // Order may only exist in memory store during local dev without seeded DB row
    }

    return NextResponse.json({
      success: true,
      razorpayOrderId: rzpData.id,
      amount: rzpData.amount,
      currency: rzpData.currency || "INR",
      keyId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create Razorpay order.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
