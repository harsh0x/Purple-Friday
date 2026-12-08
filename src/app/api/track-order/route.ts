import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getOrderByNumberAsync } from "@/lib/orders";
import { ORDER_STORE } from "@/server/orders/state-machine";
import { maskCustomerName, maskPhoneNumber, maskEmail } from "@/lib/security/privacy";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const trackOrderSchema = z.object({
  orderNumber: z.string().min(3),
  contact: z.string().min(3),
});

export async function POST(req: NextRequest) {
  const startTime = Date.now();

  const rl = await checkRateLimit(getClientKey(req, "track_order"), 20, 60000);
  if (!rl.success) {
    return NextResponse.json(
      { success: false, error: "Too many tracking requests. Please wait a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = trackOrderSchema.safeParse(body);

    if (!parsed.success) {
      await ensureConstantTime(startTime, 150);
      return NextResponse.json(
        { success: false, error: "Please enter both an order number and phone or email." },
        { status: 400 }
      );
    }

    const { orderNumber, contact } = parsed.data;
    const cleanOrderNumber = orderNumber.trim().toUpperCase();
    const cleanContact = contact.trim().toLowerCase();

    const order = await getOrderByNumberAsync(cleanOrderNumber);

    const matchesEmail = order?.customerEmail.toLowerCase() === cleanContact;
    const matchesPhone =
      order?.customerPhone.replace(/\D/g, "") === cleanContact.replace(/\D/g, "");

    if (!order || (!matchesEmail && !matchesPhone)) {
      await ensureConstantTime(startTime, 150);
      return NextResponse.json(
        {
          success: false,
          error: "No matching order found for this order reference and contact detail.",
        },
        { status: 404 }
      );
    }

    // Calculate expected dispatch date (4 days from order creation)
    const orderDate = new Date(order.createdAt);
    const expectedDispatch = new Date(orderDate.getTime() + 4 * 24 * 60 * 60 * 1000);

    await ensureConstantTime(startTime, 150);

    const stateRecord = ORDER_STORE.get(cleanOrderNumber);
    const liveStatus = stateRecord?.status || order.status;
    const liveTracking =
      stateRecord?.trackingNumber ||
      order.trackingNumber ||
      (liveStatus === "DISPATCHED" ? `EXP-DEL-${order.orderNumber.replace("PF-", "")}` : undefined);
    const liveEvents = (stateRecord?.events || [])
      .filter((e) => e.type !== "INTERNAL_NOTE")
      .map((e) => ({
        id: e.id,
        status: e.status || liveStatus,
        message: e.message,
        createdAt: e.createdAt,
      }));

    return NextResponse.json({
      success: true,
      order: {
        orderNumber: order.orderNumber,
        status: liveStatus,
        createdAt: order.createdAt,
        updatedAt: stateRecord?.updatedAt || order.updatedAt,
        expectedDispatchDate: expectedDispatch.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        courier: stateRecord?.courier || stateRecord?.courierName || order.courierName || undefined,
        courierName: stateRecord?.courierName || stateRecord?.courier || order.courierName || undefined,
        trackingNumber: liveTracking,
        trackingUrl: stateRecord?.trackingUrl || order.trackingUrl || undefined,
        expectedDelivery: stateRecord?.expectedDelivery || order.expectedDelivery || undefined,
        events: liveEvents.length > 0 ? liveEvents : (order.events || []).filter((e) => e.visible !== false),
        customerName: maskCustomerName(order.customerName),
        customerPhone: maskPhoneNumber(order.customerPhone),
        customerEmail: maskEmail(order.customerEmail),
        city: order.shippingAddress.city,
        state: order.shippingAddress.state,
        itemsCount: order.items.length,
        itemsSummary: order.items.map((i) => `${i.qty}x ${i.productName}`),
      },
    });
  } catch (err: unknown) {
    await ensureConstantTime(startTime, 150);
    const msg = err instanceof Error ? err.message : "Tracking lookup error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

/**
 * Ensures uniform response time to mitigate side-channel timing attacks
 */
async function ensureConstantTime(startMs: number, targetMs: number) {
  const elapsed = Date.now() - startMs;
  if (elapsed < targetMs) {
    await new Promise((r) => setTimeout(r, targetMs - elapsed));
  }
}

