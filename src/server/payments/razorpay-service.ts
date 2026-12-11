import crypto from "crypto";
import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import prisma from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { getRazorpayConfig } from "@/lib/env";
import { writeAudit } from "@/lib/admin/audit";
import { notify } from "@/server/notifications/notify";
import { notifyAdmin } from "@/server/notifications/admin-dispatcher";
import {
  ORDER_STORE,
  PAYMENT_STORE,
  REFUND_STORE,
  getOrderByIdOrNumber,
  StoredOrderRecord,
  StoredPaymentRecord,
  StoredRefundRecord,
} from "@/server/orders/state-machine";

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";
export const GUEST_ORDER_COOKIE = "pf_guest_order";

function getSigningSecret(): string {
  return (
    process.env.NEXTAUTH_SECRET?.trim() ||
    process.env.ADMIN_JWT_SECRET?.trim() ||
    "pf-guest-order-signing-secret"
  );
}

export function signGuestOrderToken(orderNumber: string): string {
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`guest_order:${orderNumber}`)
    .digest("hex");
  return `${orderNumber}.${sig}`;
}

export function verifyGuestOrderToken(token: string | undefined, orderNumber: string): boolean {
  if (!token) return false;
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return false;
  const tokenOrder = token.slice(0, idx);
  const providedSig = token.slice(idx + 1).toLowerCase();
  if (tokenOrder !== orderNumber) return false;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(`guest_order:${orderNumber}`)
    .digest("hex")
    .toLowerCase();
  const a = Buffer.from(expectedSig, "utf8");
  const b = Buffer.from(providedSig, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function verifyOrderOwnership(
  req: NextRequest,
  order: StoredOrderRecord,
  payToken?: string
): Promise<boolean> {
  if (payToken) {
    const resolved = await resolvePaymentLink(payToken);
    if (resolved && resolved.order.orderNumber === order.orderNumber) {
      return true;
    }
  }

  const guestCookie = req.cookies.get(GUEST_ORDER_COOKIE)?.value;
  if (verifyGuestOrderToken(guestCookie, order.orderNumber)) {
    return true;
  }

  let session: { user?: { id?: string; email?: string | null; role?: string } } | null = null;
  try {
    session = await getServerSession(authOptions);
  } catch {
    session = null;
  }
  if (session?.user) {
    const u = session.user;
    if (u.id && order.userId && u.id === order.userId) return true;
    if (
      u.email &&
      order.customerEmail &&
      u.email.toLowerCase() === order.customerEmail.toLowerCase()
    ) {
      return true;
    }
  }

  return false;
}

export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  providedSignature: string,
  keySecret: string
): boolean {
  if (!razorpayOrderId || !razorpayPaymentId || !providedSignature || !keySecret) {
    return false;
  }
  const expectedHex = crypto
    .createHmac("sha256", keySecret.trim())
    .update(`${razorpayOrderId.trim()}|${razorpayPaymentId.trim()}`)
    .digest("hex")
    .toLowerCase();
  const providedHex = providedSignature.trim().toLowerCase();
  const a = Buffer.from(expectedHex, "utf8");
  const b = Buffer.from(providedHex, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  providedSignature: string | null,
  webhookSecret: string
): boolean {
  if (!rawBody || !providedSignature || !webhookSecret) {
    return false;
  }
  const expectedHex = crypto
    .createHmac("sha256", webhookSecret.trim())
    .update(rawBody)
    .digest("hex")
    .toLowerCase();
  const providedHex = providedSignature.trim().toLowerCase();
  const a = Buffer.from(expectedHex, "utf8");
  const b = Buffer.from(providedHex, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function getBasicAuthHeader(keyId: string, keySecret: string): string {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string; receipt: string; status: string }> {
  const { keyId, keySecret } = getRazorpayConfig();
  const receipt = params.receipt.slice(0, 40);
  const res = await fetch(`${RAZORPAY_API_BASE}/orders`, {
    method: "POST",
    headers: {
      Authorization: getBasicAuthHeader(keyId, keySecret),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.round(params.amountPaise),
      currency: "INR",
      receipt,
      notes: params.notes || { orderNumber: receipt },
    }),
  });
  const data = await res.json();
  if (!res.ok || !data?.id) {
    throw new Error(data?.error?.description || "Failed to create Razorpay order.");
  }
  return data;
}

export async function fetchRazorpayPayment(paymentId: string): Promise<{
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
}> {
  const { keyId, keySecret } = getRazorpayConfig();
  const res = await fetch(`${RAZORPAY_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
    method: "GET",
    headers: {
      Authorization: getBasicAuthHeader(keyId, keySecret),
    },
  });
  const data = await res.json();
  if (!res.ok || !data?.id) {
    throw new Error(data?.error?.description || "Failed to fetch Razorpay payment.");
  }
  return data;
}

export async function captureRazorpayPayment(
  paymentId: string,
  amountPaise: number
): Promise<{ id: string; status: string; amount: number; currency: string }> {
  const { keyId, keySecret } = getRazorpayConfig();
  const res = await fetch(
    `${RAZORPAY_API_BASE}/payments/${encodeURIComponent(paymentId)}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: getBasicAuthHeader(keyId, keySecret),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Math.round(amountPaise),
        currency: "INR",
      }),
    }
  );
  const data = await res.json();
  if (!res.ok || !data?.id) {
    throw new Error(data?.error?.description || "Failed to capture Razorpay payment.");
  }
  return data;
}

export async function createRazorpayRefund(params: {
  paymentId: string;
  amountPaise: number;
  notes?: Record<string, string>;
}): Promise<{ id: string; amount: number; status: string; payment_id: string }> {
  const { keyId, keySecret } = getRazorpayConfig();
  const res = await fetch(
    `${RAZORPAY_API_BASE}/payments/${encodeURIComponent(params.paymentId)}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: getBasicAuthHeader(keyId, keySecret),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Math.round(params.amountPaise),
        notes: params.notes || {},
      }),
    }
  );
  const data = await res.json();
  if (!res.ok || !data?.id) {
    throw new Error(data?.error?.description || "Failed to create Razorpay refund.");
  }
  return data;
}

export function getPaymentsForOrder(orderIdOrNumber: string): StoredPaymentRecord[] {
  return Array.from(PAYMENT_STORE.values()).filter(
    (p) => p.orderId === orderIdOrNumber || p.orderNumber === orderIdOrNumber
  );
}

export function getRefundsForOrder(orderIdOrNumber: string): StoredRefundRecord[] {
  return Array.from(REFUND_STORE.values()).filter(
    (r) => r.orderId === orderIdOrNumber || r.orderNumber === orderIdOrNumber
  );
}

/**
 * ONE shared idempotent payment settlement function used by both /api/payments/verify and /api/webhooks/razorpay.
 * Inserts a Payment row uniquely keyed by razorpayPaymentId and updates order paymentStatus.
 * Sends customer email & admin notification ONLY on the call that actually inserts the payment row.
 */
export async function markPaid(
  orderIdOrNumber: string,
  razorpayPaymentId: string,
  amountPaise: number,
  opts?: {
    razorpayOrderId?: string;
    method?: string;
    reference?: string;
    recordedBy?: string;
  }
): Promise<{ alreadyProcessed: boolean; order: StoredOrderRecord | null; payment?: StoredPaymentRecord }> {
  const order = (await getOrderByIdOrNumber(orderIdOrNumber)) || ORDER_STORE.get(orderIdOrNumber) || null;
  if (!order) {
    return { alreadyProcessed: false, order: null };
  }

  // Idempotency check by razorpayPaymentId
  if (razorpayPaymentId && PAYMENT_STORE.has(razorpayPaymentId)) {
    return {
      alreadyProcessed: true,
      order,
      payment: PAYMENT_STORE.get(razorpayPaymentId),
    };
  }

  const nowIso = new Date().toISOString();
  const paymentKey = razorpayPaymentId || `pay_${crypto.randomUUID()}`;
  const previousCaptured = getPaymentsForOrder(order.orderNumber).filter(
    (p) => p.status === "CAPTURED"
  );
  const isFirstPayment = previousCaptured.length === 0;

  const paymentRow: StoredPaymentRecord = {
    id: `pay_${crypto.randomUUID()}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    amountPaise: Math.round(amountPaise),
    method: opts?.method || "RAZORPAY",
    reference: opts?.reference || razorpayPaymentId,
    razorpayOrderId: opts?.razorpayOrderId || order.razorpayOrderId || null,
    razorpayPaymentId: razorpayPaymentId || null,
    status: "CAPTURED",
    recordedBy: opts?.recordedBy || "SYSTEM",
    createdAt: nowIso,
  };

  PAYMENT_STORE.set(paymentKey, paymentRow);

  const totalPaidPaise =
    previousCaptured.reduce((sum, p) => sum + p.amountPaise, 0) + paymentRow.amountPaise;
  const balanceDuePaise = Math.max(0, order.total - totalPaidPaise);
  const newPaymentStatus = balanceDuePaise === 0 ? "PAID" : "PARTIALLY_PAID";

  order.paymentMethod = opts?.method || order.paymentMethod || "RAZORPAY";
  order.paymentStatus = newPaymentStatus;
  order.advancePaidPaise = totalPaidPaise;
  order.balanceDuePaise = balanceDuePaise;
  if (razorpayPaymentId) {
    order.razorpayPaymentId = razorpayPaymentId;
  }
  if (opts?.razorpayOrderId) {
    order.razorpayOrderId = opts.razorpayOrderId;
  }
  order.paidAt = nowIso;
  order.paymentFailureReason = null;
  order.verifyError = null;
  order.version = (order.version || 1) + 1;
  order.updatedAt = nowIso;
  order.payments = getPaymentsForOrder(order.orderNumber);
  order.events = order.events || [];
  order.events.push({
    id: `evt_${crypto.randomUUID()}`,
    type: "PAYMENT_CAPTURED",
    status: order.status,
    actor: opts?.recordedBy || "SYSTEM",
    actorRole: "SYSTEM",
    message:
      balanceDuePaise === 0
        ? `Payment of ₹${Math.round(amountPaise / 100).toLocaleString("en-IN")} received. Order is fully paid.`
        : `Payment of ₹${Math.round(amountPaise / 100).toLocaleString("en-IN")} received. Remaining balance: ₹${Math.round(balanceDuePaise / 100).toLocaleString("en-IN")}.`,
    visible: true,
    createdAt: nowIso,
  });

  ORDER_STORE.set(order.orderNumber, order);
  ORDER_STORE.set(order.id, order);

  try {
    await prisma.order.updateMany({
      where: { orderNumber: order.orderNumber },
      data: {
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        advancePaidPaise: order.advancePaidPaise,
        balanceDuePaise: order.balanceDuePaise,
        razorpayOrderId: order.razorpayOrderId || undefined,
        razorpayPaymentId: order.razorpayPaymentId || undefined,
        paymentFailureReason: null,
        version: order.version,
      },
    });
  } catch {
    // In-memory store remains authoritative in local dev without seeded DB
  }

  await writeAudit({
    actor: opts?.recordedBy || "RAZORPAY",
    actorRole: "SYSTEM",
    action: "PAYMENT_CAPTURED",
    entityType: "ORDER",
    entityId: order.orderNumber,
    after: {
      paymentId: paymentRow.id,
      razorpayPaymentId,
      amountPaise,
      paymentStatus: newPaymentStatus,
      balanceDuePaise,
    },
  });

  if (order.customerEmail) {
    const amountRupees = Math.round(amountPaise / 100).toLocaleString("en-IN");
    const termLabel =
      order.paymentTerm === "HALF"
        ? "Pay 50%"
        : order.paymentTerm === "CALL"
          ? "Book a call"
          : "Pay 100%";

    await notify("payment_received", order.customerEmail, {
      userId: order.userId || undefined,
      orderNumber: order.orderNumber,
      title: `Payment received for Order #${order.orderNumber}`,
      message:
        balanceDuePaise === 0
          ? `We received ₹${amountRupees} (${termLabel}). Your order is fully paid.`
          : `We received ₹${amountRupees} (${termLabel}). Remaining balance due: ₹${Math.round(balanceDuePaise / 100).toLocaleString("en-IN")}.`,
    }).catch(() => {});

    if (isFirstPayment) {
      await notify("order_placed", order.customerEmail, {
        userId: order.userId || undefined,
        orderNumber: order.orderNumber,
        title: `Order Placed #${order.orderNumber}`,
        message: `Your custom order #${order.orderNumber} (${termLabel}) has been confirmed and queued for pre-press proofing.`,
      }).catch(() => {});
    }
  }

  const termBadge =
    order.paymentTerm === "HALF"
      ? "Pay 50%"
      : order.paymentTerm === "CALL"
        ? "Book a call"
        : "Pay 100%";

  await notifyAdmin(isFirstPayment ? "ORDER_PLACED" : "ORDER_PAID", {
    orderNumber: order.orderNumber,
    totalPaise: amountPaise,
    paymentMethod: `${paymentRow.method} (${termBadge})`,
    isAdvance: balanceDuePaise > 0,
    email: order.customerEmail,
  }).catch(() => {});

  return { alreadyProcessed: false, order, payment: paymentRow };
}

export async function markPaymentFailed(
  orderIdOrNumber: string,
  reason: string
): Promise<void> {
  const order = (await getOrderByIdOrNumber(orderIdOrNumber)) || ORDER_STORE.get(orderIdOrNumber);
  if (!order) return;
  order.paymentFailureReason = reason.slice(0, 200);
  order.updatedAt = new Date().toISOString();
  ORDER_STORE.set(order.orderNumber, order);
  ORDER_STORE.set(order.id, order);
}

export async function createPaymentLinkForOrder(
  orderNumber: string,
  actorEmail: string
): Promise<{ token: string; url: string; expiresAt: string }> {
  const order = (await getOrderByIdOrNumber(orderNumber)) || ORDER_STORE.get(orderNumber);
  if (!order) {
    throw new Error("Order not found.");
  }
  const balance = order.balanceDuePaise ?? Math.max(0, order.total - (order.advancePaidPaise ?? 0));
  if (balance <= 0) {
    throw new Error("Order has no remaining balance due.");
  }

  const token = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  order.payLinkTokenHash = tokenHash;
  order.payLinkExpiresAt = expiresAt;
  order.updatedAt = new Date().toISOString();
  ORDER_STORE.set(order.orderNumber, order);
  ORDER_STORE.set(order.id, order);

  try {
    await prisma.order.updateMany({
      where: { orderNumber: order.orderNumber },
      data: {
        payLinkTokenHash: tokenHash,
        payLinkExpiresAt: new Date(expiresAt),
      },
    });
  } catch {
    // In-memory store fallback
  }

  await writeAudit({
    actor: actorEmail,
    actorRole: "ADMIN",
    action: "PAYMENT_LINK_CREATED",
    entityType: "ORDER",
    entityId: order.orderNumber,
    after: { expiresAt, balanceDuePaise: balance },
  });

  return { token, url: `/pay/${token}`, expiresAt };
}

export async function resolvePaymentLink(
  rawToken: string
): Promise<{ order: StoredOrderRecord; balanceDuePaise: number } | null> {
  if (!rawToken || rawToken.length < 16) return null;
  const tokenHash = crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
  const now = Date.now();

  for (const order of ORDER_STORE.values()) {
    if (order.payLinkTokenHash === tokenHash) {
      if (order.payLinkExpiresAt && new Date(order.payLinkExpiresAt).getTime() < now) {
        return null;
      }
      const balance = order.balanceDuePaise ?? Math.max(0, order.total - (order.advancePaidPaise ?? 0));
      return { order, balanceDuePaise: balance };
    }
  }
  return null;
}
