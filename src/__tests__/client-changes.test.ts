import crypto from "crypto";
import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import {
  DEFAULT_GST_RATE,
  calculateGstBreakdown,
  resolveSlabUnitPrice,
} from "@/server/pricing/engine";
import {
  getAllApprovedReviews,
  getApprovedReviewsForProduct,
  getProductReviewStats,
  REVIEW_STORE,
} from "@/server/reviews/review-service";
import {
  computePaymentTermAmounts,
  normalizeIndianPhone10,
} from "@/lib/payment-terms";
import {
  createPaymentLinkForOrder,
  markPaid,
  resolvePaymentLink,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from "@/server/payments/razorpay-service";
import {
  ORDER_STORE,
  PAYMENT_STORE,
  StoredOrderRecord,
  WEBHOOK_EVENT_STORE,
} from "@/server/orders/state-machine";
import { POST as createPaymentOrderPost } from "@/app/api/payments/create-order/route";
import { POST as webhookPost } from "@/app/api/webhooks/razorpay/route";

function seedTestOrder(overrides: Partial<StoredOrderRecord> = {}): StoredOrderRecord {
  const orderNumber = overrides.orderNumber || `PF-TEST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const order: StoredOrderRecord = {
    id: `ord_${orderNumber}`,
    orderNumber,
    userId: "usr_test_1",
    status: "ORDER_PLACED",
    subtotal: 200000,
    discount: 0,
    gst: 9524,
    shipping: 0,
    total: 200000,
    paymentMethod: "RAZORPAY",
    paymentStatus: "PENDING",
    paymentTerm: "HALF",
    amountDueNowPaise: 100000,
    advancePaidPaise: 0,
    balanceDuePaise: 200000,
    customerName: "Aarav Sharma",
    customerEmail: "aarav@example.com",
    customerPhone: "9876543210",
    address: { line1: "12 MG Road", city: "Bengaluru", state: "Karnataka", pin: "560001" },
    shippingAddress: { line1: "12 MG Road", city: "Bengaluru", state: "Karnataka", pin: "560001" },
    version: 1,
    nudgeCount: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    items: [
      {
        id: "oi_1",
        productId: "classic-crewneck-tshirt",
        options: { productName: "Classic Tee" },
        qty: 10,
        unitPrice: 20000,
      },
    ],
    events: [],
    ...overrides,
  };
  ORDER_STORE.set(order.orderNumber, order);
  ORDER_STORE.set(order.id, order);
  return order;
}

describe("Client Changes Verification", () => {
  beforeEach(() => {
    REVIEW_STORE.clear();
  });

  it("1. GST 5% split for same state (CGST 2.5% + SGST 2.5%) and other state (IGST 5%)", () => {
    expect(DEFAULT_GST_RATE).toBe(0.05);
    const sameState = calculateGstBreakdown(10500, DEFAULT_GST_RATE, "Karnataka", "Karnataka");
    expect(sameState.isInterstate).toBe(false);
    expect(sameState.totalGstPaise).toBe(500);
    expect(sameState.cgstPaise).toBe(250);
    expect(sameState.sgstPaise).toBe(250);
    expect(sameState.igstPaise).toBe(0);

    const otherState = calculateGstBreakdown(10500, DEFAULT_GST_RATE, "Maharashtra", "Karnataka");
    expect(otherState.isInterstate).toBe(true);
    expect(otherState.totalGstPaise).toBe(500);
    expect(otherState.cgstPaise).toBe(0);
    expect(otherState.sgstPaise).toBe(0);
    expect(otherState.igstPaise).toBe(500);
  });

  it("2. Slab boundaries at 4, 5, 9, 10, 24, 25, 49, 50 pieces", () => {
    const slabs = [
      { minQty: 2, maxQty: 4, unitPricePaise: 35000 },
      { minQty: 5, maxQty: 9, unitPricePaise: 30000 },
      { minQty: 10, maxQty: 24, unitPricePaise: 25000 },
      { minQty: 25, maxQty: 49, unitPricePaise: 22000 },
      { minQty: 50, maxQty: null, unitPricePaise: 19000 },
    ];
    expect(resolveSlabUnitPrice(4, slabs, 35000)).toBe(35000);
    expect(resolveSlabUnitPrice(5, slabs, 35000)).toBe(30000);
    expect(resolveSlabUnitPrice(9, slabs, 35000)).toBe(30000);
    expect(resolveSlabUnitPrice(10, slabs, 35000)).toBe(25000);
    expect(resolveSlabUnitPrice(24, slabs, 35000)).toBe(25000);
    expect(resolveSlabUnitPrice(25, slabs, 35000)).toBe(22000);
    expect(resolveSlabUnitPrice(49, slabs, 35000)).toBe(22000);
    expect(resolveSlabUnitPrice(50, slabs, 35000)).toBe(19000);
  });

  it("3. No review text or rating on a clean store", () => {
    expect(getAllApprovedReviews()).toHaveLength(0);
    expect(getApprovedReviewsForProduct("classic-crewneck-tshirt")).toHaveLength(0);
    expect(getProductReviewStats("classic-crewneck-tshirt")).toEqual({
      rating: 0,
      reviewCount: 0,
    });
  });

  it("4. Payment terms A, B (rounded up to rupee), C amounts & phone validation", async () => {
    expect(computePaymentTermAmounts(10100, "FULL")).toEqual({
      amountDueNowPaise: 10100,
      balanceDuePaise: 0,
    });
    expect(computePaymentTermAmounts(10100, "HALF")).toEqual({
      amountDueNowPaise: 5100,
      balanceDuePaise: 5000,
    });
    expect(computePaymentTermAmounts(10100, "CALL")).toEqual({
      amountDueNowPaise: 0,
      balanceDuePaise: 10100,
    });

    expect(normalizeIndianPhone10("12345")).toBeNull();
    expect(normalizeIndianPhone10("+91 98765 43210")).toBe("9876543210");

    // Term C without valid phone is rejected
    const badPhoneReq = new NextRequest("http://localhost:3000/api/payments/create-order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
      body: JSON.stringify({
        idempotencyKey: "idemp_bad_phone_123",
        paymentTerm: "CALL",
        customerName: "Test User",
        customerEmail: "test@example.com",
        customerPhone: "123",
        shippingAddress: {
          line1: "12 MG Road",
          city: "Bengaluru",
          state: "Karnataka",
          pin: "560001",
        },
        items: [{ productId: "classic-crewneck-tshirt", optionKey: "Black", qty: 5 }],
        callDate: "2026-12-12",
        callWindow: "10 am to 1 pm",
      }),
    });
    const badRes = await createPaymentOrderPost(badPhoneReq);
    expect(badRes.status).toBe(400);

    // Term C with valid phone & tampered total ignores client price and uses server pricing
    const callReq = new NextRequest("http://localhost:3000/api/payments/create-order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
      },
      body: JSON.stringify({
        idempotencyKey: "idemp_call_ok_12345",
        paymentTerm: "CALL",
        customerName: "Test User",
        customerEmail: "test@example.com",
        customerPhone: "9876543210",
        shippingAddress: {
          line1: "12 MG Road",
          city: "Bengaluru",
          state: "Karnataka",
          pin: "560001",
        },
        items: [{ productId: "classic-crewneck-tshirt", optionKey: "Black", qty: 5 }],
        callDate: "2026-12-12",
        callWindow: "10 am to 1 pm",
        total: 1, // tampered amount must be ignored
      }),
    });
    const callRes = await createPaymentOrderPost(callReq);
    expect(callRes.status).toBe(200);
    const callJson = await callRes.json();
    expect(callJson.amountDueNow).toBe(0);
    expect(callJson.balanceDue).toBeGreaterThan(10000);
  });

  it("5. Razorpay signature verification (valid, tampered, wrong-length, missing)", () => {
    const secret = "rzp_test_secret_12345";
    const orderId = "order_ABC123";
    const paymentId = "pay_XYZ789";
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(verifyRazorpaySignature(orderId, paymentId, validSig, secret)).toBe(true);
    expect(verifyRazorpaySignature(orderId, paymentId, "0".repeat(validSig.length), secret)).toBe(false);
    expect(verifyRazorpaySignature(orderId, paymentId, "short", secret)).toBe(false);
    expect(verifyRazorpaySignature(orderId, paymentId, "", secret)).toBe(false);
  });

  it("6. markPaid idempotency & Term B balance completion", async () => {
    const order = seedTestOrder({
      total: 200000,
      paymentTerm: "HALF",
      amountDueNowPaise: 100000,
      balanceDuePaise: 200000,
    });

    const pay1 = await markPaid(order.orderNumber, "pay_first_111", 100000);
    expect(pay1.alreadyProcessed).toBe(false);
    expect(pay1.order?.paymentStatus).toBe("PARTIALLY_PAID");
    expect(pay1.order?.balanceDuePaise).toBe(100000);

    // Duplicate payment id returns alreadyProcessed: true
    const dup = await markPaid(order.orderNumber, "pay_first_111", 100000);
    expect(dup.alreadyProcessed).toBe(true);
    expect(PAYMENT_STORE.get("pay_first_111")?.amountPaise).toBe(100000);

    // Second (balance) payment completes Term B order -> PAID
    const pay2 = await markPaid(order.orderNumber, "pay_second_222", 100000);
    expect(pay2.alreadyProcessed).toBe(false);
    expect(pay2.order?.paymentStatus).toBe("PAID");
    expect(pay2.order?.balanceDuePaise).toBe(0);
  });

  it("7. /pay/[token] validation and expiry", async () => {
    const order = seedTestOrder({ balanceDuePaise: 100000 });
    const link = await createPaymentLinkForOrder(order.orderNumber, "admin@purplefriday.in");
    expect(await resolvePaymentLink("wrong_token_value_123456")).toBeNull();

    const valid = await resolvePaymentLink(link.token);
    expect(valid?.order.orderNumber).toBe(order.orderNumber);
    expect(valid?.balanceDuePaise).toBe(100000);

    // Expire token
    order.payLinkExpiresAt = new Date(Date.now() - 1000).toISOString();
    expect(await resolvePaymentLink(link.token)).toBeNull();
  });

  it("8. Webhook bad signature returns 400 & duplicate event is processed once", async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_test_secret";
    const order = seedTestOrder({ total: 100000, paymentTerm: "FULL", amountDueNowPaise: 100000 });
    const bodyStr = JSON.stringify({
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: "pay_wh_001",
            order_id: "order_wh_001",
            amount: 100000,
            notes: { orderNumber: order.orderNumber },
          },
        },
      },
    });

    const badReq = new NextRequest("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: { "x-razorpay-signature": "bad_sig", "x-razorpay-event-id": "evt_bad" },
      body: bodyStr,
    });
    const badRes = await webhookPost(badReq);
    expect(badRes.status).toBe(400);

    const goodSig = crypto
      .createHmac("sha256", "whsec_test_secret")
      .update(bodyStr)
      .digest("hex");
    expect(verifyRazorpayWebhookSignature(bodyStr, goodSig, "whsec_test_secret")).toBe(true);

    const goodReq1 = new NextRequest("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: { "x-razorpay-signature": goodSig, "x-razorpay-event-id": "evt_unique_1" },
      body: bodyStr,
    });
    const res1 = await webhookPost(goodReq1);
    expect(res1.status).toBe(200);
    expect(WEBHOOK_EVENT_STORE.has("evt_unique_1")).toBe(true);

    const goodReq2 = new NextRequest("http://localhost:3000/api/webhooks/razorpay", {
      method: "POST",
      headers: { "x-razorpay-signature": goodSig, "x-razorpay-event-id": "evt_unique_1" },
      body: bodyStr,
    });
    const res2 = await webhookPost(goodReq2);
    expect(res2.status).toBe(200);
    const json2 = await res2.json();
    expect(json2.duplicate).toBe(true);
  });
});
