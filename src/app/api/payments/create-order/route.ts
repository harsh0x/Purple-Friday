import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getRazorpayConfig } from "@/lib/env";
import { calculateCartPricing } from "@/lib/pricing";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { isSameOrigin } from "@/lib/security/origin";
import { notify } from "@/server/notifications/notify";
import { notifyAdmin } from "@/server/notifications/admin-dispatcher";
import { generateOrderNumber } from "@/lib/orders";
import { ORDER_STORE, StoredOrderRecord } from "@/server/orders/state-machine";
import {
  CALL_TIME_WINDOWS,
  computePaymentTermAmounts,
  normalizeIndianPhone10,
} from "@/lib/payment-terms";
import {
  createRazorpayOrder,
  GUEST_ORDER_COOKIE,
  signGuestOrderToken,
} from "@/server/payments/razorpay-service";

const createPaymentOrderSchema = z.object({
  idempotencyKey: z.string().min(8).max(120),
  paymentTerm: z.enum(["FULL", "HALF", "CALL"]),
  customerName: z.string().min(2),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(6),
  companyName: z.string().optional(),
  gstin: z.string().optional(),
  couponCode: z.string().optional(),
  shippingAddress: z.object({
    line1: z.string().min(3),
    line2: z.string().optional(),
    city: z.string().min(2),
    state: z.string().min(2),
    pin: z.string().regex(/^\d{6}$/, "Valid 6-digit PIN required"),
  }),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        optionKey: z.string().min(1),
        qty: z.number().int().positive(),
        options: z.record(z.string(), z.string()).optional(),
        designId: z.string().optional(),
      })
    )
    .min(1),
  callDate: z.string().optional(),
  callWindow: z.enum(CALL_TIME_WINDOWS).optional(),
  callNote: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      { success: false, error: "Cross-origin requests are forbidden." },
      { status: 403 }
    );
  }

  const clientKey = getClientKey(req, "payments_create_order");
  const rateLimit = await checkRateLimit(clientKey, 15, 60000);
  if (!rateLimit.success) {
    return NextResponse.json(
      { success: false, error: "Too many checkout attempts. Please wait a moment." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = createPaymentOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid checkout payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const normalizedPhone = normalizeIndianPhone10(input.customerPhone);
    if ((input.paymentTerm === "HALF" || input.paymentTerm === "CALL") && !normalizedPhone) {
      return NextResponse.json(
        { success: false, error: "A valid 10-digit Indian phone number is required." },
        { status: 400 }
      );
    }

    if (input.paymentTerm === "CALL" && (!input.callDate || !input.callWindow)) {
      return NextResponse.json(
        { success: false, error: "Please select a preferred call date and time window." },
        { status: 400 }
      );
    }

    // Idempotency check: prevent duplicate orders on double-click
    for (const existing of ORDER_STORE.values()) {
      if (
        existing.idempotencyKey === input.idempotencyKey &&
        existing.status !== "CANCELLED"
      ) {
        if (existing.paymentTerm === "CALL") {
          return NextResponse.json({
            orderNumber: existing.orderNumber,
            paymentTerm: "CALL",
            amountDueNow: 0,
            balanceDue: existing.balanceDuePaise ?? existing.total,
          });
        }
        if (existing.razorpayOrderId) {
          const { keyId } = getRazorpayConfig();
          return NextResponse.json({
            orderNumber: existing.orderNumber,
            razorpayOrderId: existing.razorpayOrderId,
            amount: existing.amountDueNowPaise ?? existing.total,
            currency: "INR",
            keyId,
            prefill: {
              name: existing.customerName || input.customerName,
              email: existing.customerEmail || input.customerEmail,
              contact: existing.customerPhone || input.customerPhone,
            },
          });
        }
      }
    }

    let session: { user?: { id?: string } } | null = null;
    try {
      session = await getServerSession(authOptions);
    } catch {
      session = null;
    }
    const userId = session?.user?.id;

    // Recompute cart from server pricing engine (never trust client prices)
    const pricing = await calculateCartPricing(
      input.items,
      input.couponCode
    );
    if (pricing.hasUnavailableItems || pricing.items.length === 0) {
      return NextResponse.json(
        { success: false, error: "One or more items in your cart are unavailable." },
        { status: 400 }
      );
    }

    const subtotalPaise = Math.round(pricing.subtotal * 100);
    const discountPaise = Math.round(pricing.discount * 100);
    const gstPaise = Math.round(pricing.gst * 100);
    const shippingPaise = Math.round(pricing.shipping * 100);
    const totalPaise = Math.round(pricing.total * 100);

    const { amountDueNowPaise, balanceDuePaise } = computePaymentTermAmounts(
      totalPaise,
      input.paymentTerm
    );

    const orderNumber = generateOrderNumber();
    const nowIso = new Date().toISOString();

    const orderRecord: StoredOrderRecord = {
      id: `ord_${crypto.randomUUID()}`,
      orderNumber,
      userId: userId || null,
      status: "ORDER_PLACED",
      subtotal: subtotalPaise,
      discount: discountPaise,
      gst: gstPaise,
      shipping: shippingPaise,
      total: totalPaise,
      paymentMethod: input.paymentTerm === "CALL" ? "CALL_BOOKING" : "RAZORPAY",
      paymentStatus: "PENDING",
      paymentTerm: input.paymentTerm,
      amountDueNowPaise,
      advancePaidPaise: 0,
      balanceDuePaise: totalPaise,
      callDate: input.paymentTerm === "CALL" ? input.callDate : null,
      callWindow: input.paymentTerm === "CALL" ? input.callWindow : null,
      callNote: input.paymentTerm === "CALL" ? input.callNote?.trim() || null : null,
      idempotencyKey: input.idempotencyKey,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.trim().toLowerCase(),
      customerPhone: normalizedPhone || input.customerPhone.trim(),
      companyName: input.companyName?.trim(),
      gstin: input.gstin?.trim() || null,
      address: input.shippingAddress,
      shippingAddress: input.shippingAddress,
      couponCode: input.couponCode || null,
      version: 1,
      nudgeCount: 0,
      createdAt: nowIso,
      updatedAt: nowIso,
      payments: [],
      refunds: [],
      items: pricing.items.map((item) => ({
        id: `oi_${crypto.randomUUID()}`,
        productId: item.productId,
        artworkUrl: item.options?.artworkUrl || undefined,
        options: {
          ...(item.options || {}),
          productName: item.productName,
          template: item.template,
        },
        qty: item.qty,
        unitPrice: Math.round(item.unitPrice * 100),
      })),
      events: [
        {
          id: `evt_${crypto.randomUUID()}`,
          type: "ORDER_CREATED",
          status: "ORDER_PLACED",
          actor: input.customerEmail.trim().toLowerCase(),
          actorRole: "CUSTOMER",
          message:
            input.paymentTerm === "CALL"
              ? `Order placed with call booking (${input.callDate}, ${input.callWindow} IST).`
              : `Order initialized (${input.paymentTerm === "HALF" ? "Pay 50%" : "Pay 100%"}). Awaiting online payment.`,
          visible: true,
          createdAt: nowIso,
        },
      ],
    };

    ORDER_STORE.set(orderNumber, orderRecord);
    ORDER_STORE.set(orderRecord.id, orderRecord);

    const guestCookieValue = signGuestOrderToken(orderNumber);

    // Term C: No Razorpay call, notify immediately
    if (input.paymentTerm === "CALL") {
      await notify("order_placed", orderRecord.customerEmail!, {
        userId: userId || undefined,
        orderNumber,
        title: `Call Booked for Order #${orderNumber}`,
        message: `We received your request! Our team will call you on ${input.callDate} between ${input.callWindow} IST to confirm your order.`,
      }).catch(() => {});

      await notifyAdmin("ORDER_PLACED", {
        orderNumber,
        totalPaise: pricing.total * 100,
        paymentMethod: "Book a call",
        email: orderRecord.customerEmail,
      }).catch(() => {});

      const res = NextResponse.json({
        orderNumber,
        paymentTerm: "CALL",
        amountDueNow: 0,
        balanceDue: balanceDuePaise,
      });
      res.cookies.set(GUEST_ORDER_COOKIE, guestCookieValue, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
      });
      return res;
    }

    // Terms A and B: Create Razorpay order for amountDueNowPaise
    if (amountDueNowPaise < 100) {
      orderRecord.status = "CANCELLED";
      orderRecord.cancellationReason = "Amount due is below minimum Razorpay threshold";
      return NextResponse.json(
        { success: false, error: "Payment amount must be at least ₹1." },
        { status: 400 }
      );
    }

    try {
      const { keyId } = getRazorpayConfig();
      const rzpOrder = await createRazorpayOrder({
        amountPaise: amountDueNowPaise,
        receipt: orderNumber,
        notes: {
          orderNumber,
          paymentTerm: input.paymentTerm,
        },
      });
      orderRecord.razorpayOrderId = rzpOrder.id;
      orderRecord.updatedAt = new Date().toISOString();
      ORDER_STORE.set(orderNumber, orderRecord);
      ORDER_STORE.set(orderRecord.id, orderRecord);

      const res = NextResponse.json({
        orderNumber,
        razorpayOrderId: rzpOrder.id,
        amount: amountDueNowPaise,
        currency: "INR",
        keyId,
        prefill: {
          name: orderRecord.customerName,
          email: orderRecord.customerEmail,
          contact: orderRecord.customerPhone,
        },
      });
      res.cookies.set(GUEST_ORDER_COOKIE, guestCookieValue, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
      });
      return res;
    } catch (rzpErr) {
      console.error("[create-order] Razorpay init failed:", rzpErr);
      // Cancel order if Razorpay order creation fails
      orderRecord.status = "CANCELLED";
      orderRecord.cancellationReason = "Payment gateway initialization failed";
      orderRecord.cancelledAt = new Date().toISOString();
      orderRecord.updatedAt = new Date().toISOString();
      ORDER_STORE.set(orderNumber, orderRecord);
      ORDER_STORE.set(orderRecord.id, orderRecord);

      const rzpMessage =
        rzpErr instanceof Error &&
        (rzpErr.message.includes("Razorpay") || rzpErr.message.includes("RAZORPAY"))
          ? rzpErr.message
          : "Unable to initialize online payment. Please try again.";

      return NextResponse.json(
        { success: false, error: rzpMessage },
        { status: 502 }
      );
    }
  } catch (err) {
    console.error("[create-order] Unexpected error:", err);
    const message =
      err instanceof Error &&
      (err.message.includes("Razorpay") || err.message.includes("RAZORPAY"))
        ? err.message
        : "Failed to process checkout request.";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
