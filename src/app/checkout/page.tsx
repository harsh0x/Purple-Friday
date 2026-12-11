"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Truck,
  CreditCard,
  User,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Loader2,
  PhoneCall,
} from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/hooks/useCart";
import { CartItemThumbnail } from "@/components/product/CartItemThumbnail";
import {
  PAYMENT_TERM_OPTIONS,
  CALL_TIME_WINDOWS,
  PaymentTerm,
  CallTimeWindow,
  computePaymentTermAmounts,
  getNext7CallDates,
  normalizeIndianPhone10,
} from "@/lib/payment-terms";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
    };
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;
function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => {
        razorpayScriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }
  return razorpayScriptPromise;
}

const PIN_DIRECTORY: Record<string, { city: string; state: string }> = {
  "560": { city: "Bengaluru", state: "Karnataka" },
  "570": { city: "Mysuru", state: "Karnataka" },
  "600": { city: "Chennai", state: "Tamil Nadu" },
  "641": { city: "Coimbatore", state: "Tamil Nadu" },
  "400": { city: "Mumbai", state: "Maharashtra" },
  "411": { city: "Pune", state: "Maharashtra" },
  "110": { city: "New Delhi", state: "Delhi" },
  "122": { city: "Gurugram", state: "Haryana" },
  "201": { city: "Noida", state: "Uttar Pradesh" },
  "500": { city: "Hyderabad", state: "Telangana" },
  "700": { city: "Kolkata", state: "West Bengal" },
  "380": { city: "Ahmedabad", state: "Gujarat" },
  "302": { city: "Jaipur", state: "Rajasthan" },
};

export default function CheckoutPage() {
  const router = useRouter();
  const sessionContext = useSession();
  const session = sessionContext?.data;
  const cart = useCart();

  const [stage, setStage] = useState<1 | 2 | 3>(1);

  // Form State
  const [name, setName] = useState(session?.user?.name || "");
  const [email, setEmail] = useState(session?.user?.email || "");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");

  const [pin, setPin] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [gstin, setGstin] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmingPayment, setConfirmingPayment] = useState(false);
  const [paymentTerm, setPaymentTerm] = useState<PaymentTerm>("FULL");
  const [callDate, setCallDate] = useState<string>(() => getNext7CallDates()[0]?.value || "");
  const [callWindow, setCallWindow] = useState<CallTimeWindow>(CALL_TIME_WINDOWS[0]);
  const [callNote, setCallNote] = useState("");
  const [isTestMode, setIsTestMode] = useState(false);
  const [gstCreditEligible, setGstCreditEligible] = useState(false);

  // PIN code auto-fill
  useEffect(() => {
    if (pin.length >= 3) {
      const prefix = pin.slice(0, 3);
      if (PIN_DIRECTORY[prefix]) {
        setCity(PIN_DIRECTORY[prefix].city);
        setStateName(PIN_DIRECTORY[prefix].state);
      }
    }
  }, [pin]);

  // GSTIN format check
  useEffect(() => {
    const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    setGstCreditEligible(gstinRegex.test(gstin.toUpperCase()));
  }, [gstin]);

  // Calculate cart subtotal & 5% GST (GST-inclusive display)
  const subtotal = cart.items.reduce(
    (acc, item) => acc + (item.unitPrice || 100) * item.qty,
    0
  );
  const discount = cart.couponCode === "FIRSTORDER" ? Math.round(subtotal * 0.1) : 0;
  const shipping = subtotal - discount >= 2500 ? 0 : 150;
  const taxable = subtotal - discount;
  const gst = Math.max(0, taxable - Math.round(taxable / 1.05));
  const total = taxable + shipping;
  const totalPaise = Math.round(total * 100);
  const termAmounts = computePaymentTermAmounts(totalPaise, paymentTerm);
  const callDates = getNext7CallDates();

  const handleProceedToDelivery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[6-9][0-9]{9}$/.test(phone)) {
      toast.error("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    setStage(2);
  };

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      toast.error("Please enter a valid 6-digit Indian PIN code.");
      return;
    }
    if (!line1 || !city || !stateName) {
      toast.error("Please complete all required delivery fields.");
      return;
    }
    setStage(3);
  };

  const [idempotencyKey] = useState(() => `idemp_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`);

  const handlePlaceOrder = async () => {
    if (cart.items.length === 0) {
      toast.error("Your cart is empty.");
      return;
    }

    if ((paymentTerm === "HALF" || paymentTerm === "CALL") && !normalizeIndianPhone10(phone)) {
      toast.error("Please enter a valid 10-digit Indian mobile number.");
      setStage(1);
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          paymentTerm,
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          companyName: company || undefined,
          gstin: gstin.toUpperCase() || undefined,
          shippingAddress: {
            line1,
            line2: line2 || undefined,
            city,
            state: stateName,
            pin,
          },
          items: cart.items.map((i) => ({
            productId: i.productId,
            optionKey: i.optionKey,
            qty: i.qty,
            options: i.options,
            designId: i.designId,
          })),
          couponCode: cart.couponCode || undefined,
          callDate: paymentTerm === "CALL" ? callDate : undefined,
          callWindow: paymentTerm === "CALL" ? callWindow : undefined,
          callNote: paymentTerm === "CALL" && callNote.trim() ? callNote.trim() : undefined,
        }),
      });

      const orderData = await res.json();
      if (!res.ok || !orderData.orderNumber) {
        throw new Error(orderData.error || "Order creation failed.");
      }

      if (typeof orderData.keyId === "string" && orderData.keyId.startsWith("rzp_test_")) {
        setIsTestMode(true);
      }

      const saveSnapshotAndRedirect = (
        method: string,
        payStatus: "PAID" | "PARTIALLY_PAID" | "PENDING",
        paidPaise: number,
        balancePaise: number
      ) => {
        const orderSnapshot = {
          orderNumber: orderData.orderNumber,
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          companyName: company || undefined,
          gstin: gstin || undefined,
          shippingAddress: {
            line1,
            line2: line2 || undefined,
            city,
            state: stateName,
            pin,
          },
          items: cart.items.map((i) => ({
            productId: i.productId,
            productName: i.name || "Custom Merchandise",
            template: i.template || "Custom Item",
            unitPrice: i.unitPrice || 100,
            qty: i.qty,
            lineTotal: (i.unitPrice || 100) * i.qty,
            designId: i.designId,
            options: i.options,
          })),
          subtotal,
          discount,
          shipping,
          gst,
          total,
          status: "ORDER_PLACED",
          paymentMethod: method,
          paymentStatus: payStatus,
          paymentTerm,
          advancePaidPaise: paidPaise,
          balanceDuePaise: balancePaise,
          callDate: paymentTerm === "CALL" ? callDate : undefined,
          callWindow: paymentTerm === "CALL" ? callWindow : undefined,
          createdAt: new Date().toISOString(),
        };

        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(`pf_order_${orderData.orderNumber}`, JSON.stringify(orderSnapshot));
            sessionStorage.setItem("pf_latest_order", JSON.stringify(orderSnapshot));
          } catch { }
        }

        cart.clearCart();
        router.push(`/order/${orderData.orderNumber}/confirmation`);
      };

      if (paymentTerm === "CALL") {
        toast.success("Call booked and order placed!");
        saveSnapshotAndRedirect("CALL_BOOKING", "PENDING", 0, totalPaise);
        return;
      }

      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        throw new Error("Could not load Razorpay checkout. Please check your connection and try again.");
      }

      const rzp = new window.Razorpay({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Purple Friday",
        description: `Order #${orderData.orderNumber}`,
        order_id: orderData.razorpayOrderId,
        prefill: orderData.prefill || {
          name,
          email,
          contact: phone,
        },
        theme: { color: "#6A2CFF" },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setConfirmingPayment(true);
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderNumber: orderData.orderNumber,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.success) {
              // Poll order status every 2s for up to 20s in case webhook settles first
              let settledStatus: "PAID" | "PARTIALLY_PAID" | null = null;
              for (let attempt = 0; attempt < 10; attempt++) {
                await new Promise((r) => setTimeout(r, 2000));
                const checkRes = await fetch(`/api/orders/${encodeURIComponent(orderData.orderNumber)}`);
                if (checkRes.ok) {
                  const checkData = await checkRes.json();
                  const ps = checkData?.order?.paymentStatus;
                  if (ps === "PAID" || ps === "PARTIALLY_PAID") {
                    settledStatus = ps;
                    break;
                  }
                }
              }
              if (!settledStatus) {
                throw new Error(verifyData.error || "Payment verification failed.");
              }
              toast.success("Payment received! Order confirmed.");
              saveSnapshotAndRedirect(
                "RAZORPAY",
                settledStatus,
                orderData.amount,
                Math.max(0, totalPaise - orderData.amount)
              );
              return;
            }
            const nextStatus = verifyData.paymentStatus === "PARTIALLY_PAID" ? "PARTIALLY_PAID" : "PAID";
            toast.success("Payment received! Order confirmed.");
            saveSnapshotAndRedirect(
              "RAZORPAY",
              nextStatus,
              orderData.amount,
              verifyData.balanceDuePaise ?? Math.max(0, totalPaise - orderData.amount)
            );
          } catch (verifyErr: unknown) {
            const msg = verifyErr instanceof Error ? verifyErr.message : "Payment verification failed.";
            toast.error(msg);
            setConfirmingPayment(false);
            setIsSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            toast.info("Payment window closed. Your order is saved as pending so you can retry.");
            setIsSubmitting(false);
          },
        },
      });

      rzp.on("payment.failed", () => {
        toast.error("Payment could not be completed. Please try again.");
        setIsSubmitting(false);
      });

      rzp.open();
      return;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to place order";
      toast.error(msg);
      setIsSubmitting(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-pf-paper flex flex-col items-center justify-center p-4 text-center">
        <h2 className="font-display font-bold text-2xl text-pf-ink mb-2">Your Studio Cart is Empty</h2>
        <p className="text-sm text-pf-ink/70 mb-6">Explore our curated collections to start customizing merchandise.</p>
        <Link
          href="/collections/all"
          className="px-6 py-3 bg-pf-violet text-white font-mono text-xs uppercase tracking-wider font-bold rounded-xl"
        >
          Explore Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-pf-paper text-pf-ink pt-20 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Progress Breadcrumbs */}
        <div className="flex items-center justify-center gap-4 sm:gap-8 pb-8 border-b border-pf-ink/10 text-xs font-mono">
          <div className={`flex items-center gap-1.5 ${stage >= 1 ? "text-pf-violet font-bold" : "text-pf-ink/40"}`}>
            <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center">1</span>
            <span>Contact</span>
          </div>
          <span>•</span>
          <div className={`flex items-center gap-1.5 ${stage >= 2 ? "text-pf-violet font-bold" : "text-pf-ink/40"}`}>
            <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center">2</span>
            <span>Delivery</span>
          </div>
          <span>•</span>
          <div className={`flex items-center gap-1.5 ${stage === 3 ? "text-pf-violet font-bold" : "text-pf-ink/40"}`}>
            <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center">3</span>
            <span>Payment</span>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Stage Form Column */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-2xl border border-pf-ink/10 shadow-sm space-y-6">
            {/* STAGE 1: CONTACT */}
            {stage === 1 && (
              <form onSubmit={handleProceedToDelivery} className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-pf-ink/10">
                  <h2 className="font-display font-bold text-xl text-pf-ink flex items-center gap-2">
                    <User className="w-5 h-5 text-pf-violet" />
                    <span>Contact Information</span>
                  </h2>
                  <span className="text-xs font-mono text-pf-ink/60">Step 1 of 3</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Vikram Sharma"
                      className="w-full px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm text-pf-ink focus:outline-none focus:border-pf-violet"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1">
                      Mobile Number (10 Digits) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="9876543210"
                      className="w-full px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm font-mono text-pf-ink focus:outline-none focus:border-pf-violet"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="vikram@enterprise.in"
                      className="w-full px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm text-pf-ink focus:outline-none focus:border-pf-violet"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1">
                      Company / Organization (Optional)
                    </label>
                    <input
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Acme Innovations Pvt Ltd"
                      className="w-full px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm text-pf-ink focus:outline-none focus:border-pf-violet"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full mt-4 py-3 bg-pf-violet text-white font-mono text-xs uppercase tracking-wider font-bold rounded-xl hover:bg-pf-violet/90 transition-all flex items-center justify-center gap-2"
                >
                  <span>Continue to Delivery Address</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* STAGE 2: DELIVERY & GSTIN */}
            {stage === 2 && (
              <form onSubmit={handleProceedToPayment} className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-pf-ink/10">
                  <h2 className="font-display font-bold text-xl text-pf-ink flex items-center gap-2">
                    <Truck className="w-5 h-5 text-pf-violet" />
                    <span>Shipping & GSTIN Details</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setStage(1)}
                    className="text-xs font-mono text-pf-violet hover:underline"
                  >
                    Edit Contact
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1">
                    6-Digit PIN Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="e.g. 560001"
                    className="w-full sm:w-1/2 px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm font-mono text-pf-ink focus:outline-none focus:border-pf-violet"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1">
                    Address Line 1 (Building, Street, Landmark) *
                  </label>
                  <input
                    type="text"
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="14/B, Tech Park Main Road"
                    className="w-full px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm text-pf-ink focus:outline-none focus:border-pf-violet"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1">
                    Address Line 2 (Apartment, Suite, Unit)
                  </label>
                  <input
                    type="text"
                    value={line2}
                    onChange={(e) => setLine2(e.target.value)}
                    placeholder="Floor 4, Unit 402"
                    className="w-full px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm text-pf-ink focus:outline-none focus:border-pf-violet"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="w-full px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm text-pf-ink focus:outline-none focus:border-pf-violet"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Karnataka"
                      className="w-full px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm text-pf-ink focus:outline-none focus:border-pf-violet"
                    />
                  </div>
                </div>

                {/* GSTIN input with live credit indicator */}
                <div className="pt-2 border-t border-pf-ink/10">
                  <label className="block text-xs font-mono uppercase tracking-wider text-pf-ink/80 mb-1 flex items-center justify-between">
                    <span>Company GSTIN (Optional)</span>
                    <span className="text-pf-violet font-bold text-[11px]">5% ITC Credit</span>
                  </label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase().slice(0, 15))}
                    placeholder="29AAAAA0000A1Z5"
                    className="w-full px-3.5 py-2.5 bg-pf-paper/30 border border-pf-ink/20 rounded-xl text-sm font-mono text-pf-ink focus:outline-none focus:border-pf-violet uppercase"
                  />

                  {gstCreditEligible && (
                    <div className="mt-2 text-xs font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 p-2.5 rounded-lg flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        Verified GSTIN format. ₹{gst.toLocaleString("en-IN")} Input Tax Credit claimable on this order.
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full mt-4 py-3 bg-pf-violet text-white font-mono text-xs uppercase tracking-wider font-bold rounded-xl hover:bg-pf-violet/90 transition-all flex items-center justify-center gap-2"
                >
                  <span>Continue to Payment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {/* STAGE 3: PAYMENT / PLACE ORDER */}
            {stage === 3 && (
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-3 border-b border-pf-ink/10">
                  <h2 className="font-display font-bold text-xl text-pf-ink flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-pf-violet" />
                    <span>Payment Method</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setStage(2)}
                    className="text-xs font-mono text-pf-violet hover:underline"
                  >
                    Edit Delivery
                  </button>
                </div>

                {/* Delivery Snapshot */}
                <div className="p-4 bg-pf-paper rounded-xl border border-pf-ink/10 text-xs font-mono space-y-1">
                  <div className="font-bold text-pf-ink">Deliver to: {name} ({phone})</div>
                  <div className="text-pf-ink/70">{line1}, {city}, {stateName} - {pin}</div>
                  {gstin && <div className="text-pf-violet font-semibold">GSTIN: {gstin}</div>}
                </div>

                {/* Test Mode Banner */}
                {isTestMode && (
                  <div className="px-3.5 py-2 rounded-lg border border-amber-400 bg-amber-50 text-amber-900 font-mono text-xs font-bold">
                    TEST MODE — Razorpay sandbox payments only
                  </div>
                )}

                {/* Confirming Payment Overlay */}
                {confirmingPayment && (
                  <div className="p-4 rounded-xl border-2 border-pf-violet bg-pf-lilac/20 flex items-center gap-3 font-mono text-xs font-bold text-pf-ink">
                    <Loader2 className="w-4 h-4 animate-spin text-pf-violet shrink-0" />
                    <span>Confirming your payment...</span>
                  </div>
                )}

                {/* 3 Payment Terms Radio Cards */}
                <div className="space-y-3" role="radiogroup" aria-label="Payment terms">
                  {PAYMENT_TERM_OPTIONS.map((opt) => {
                    const amounts = computePaymentTermAmounts(totalPaise, opt.value);
                    const payNowRupees = Math.round(amounts.amountDueNowPaise / 100);
                    const balanceRupees = Math.round(amounts.balanceDuePaise / 100);
                    const selected = paymentTerm === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`block w-full text-left border-2 rounded-xl p-4 sm:p-5 cursor-pointer transition-all ${
                          selected
                            ? "border-pf-violet bg-pf-lilac/10"
                            : "border-pf-ink/15 bg-white hover:border-pf-ink/40"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <input
                              type="radio"
                              name="paymentTerm"
                              value={opt.value}
                              checked={selected}
                              onChange={() => setPaymentTerm(opt.value)}
                              className="mt-1 accent-pf-violet"
                            />
                            <div>
                              <div className="font-bold text-sm text-pf-ink flex items-center gap-2">
                                {opt.value === "CALL" ? (
                                  <PhoneCall className="w-4 h-4 text-pf-violet" />
                                ) : (
                                  <CreditCard className="w-4 h-4 text-pf-violet" />
                                )}
                                <span>{opt.label}</span>
                              </div>
                              <p className="text-xs text-pf-ink/70 mt-1 leading-relaxed">
                                {opt.description}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-xs">
                                <span className="font-bold text-pf-violet">
                                  Pay now: ₹{payNowRupees.toLocaleString("en-IN")}
                                </span>
                                <span className="text-pf-ink/60">
                                  Balance: ₹{balanceRupees.toLocaleString("en-IN")}
                                </span>
                              </div>
                            </div>
                          </div>
                          {selected && (
                            <CheckCircle2 className="w-5 h-5 text-pf-violet shrink-0 mt-0.5" />
                          )}
                        </div>

                        {opt.value === "CALL" && selected && (
                          <div className="mt-4 pt-4 border-t border-pf-ink/15 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block font-mono text-[11px] font-bold uppercase text-pf-ink/75 mb-1">
                                Preferred Date (Next 7 Days)
                              </label>
                              <select
                                value={callDate}
                                onChange={(e) => setCallDate(e.target.value)}
                                className="w-full px-3 py-2 bg-white border border-pf-ink/20 rounded-lg text-xs font-mono text-pf-ink"
                              >
                                {callDates.map((d) => (
                                  <option key={d.value} value={d.value}>
                                    {d.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block font-mono text-[11px] font-bold uppercase text-pf-ink/75 mb-1">
                                Time Window (IST)
                              </label>
                              <select
                                value={callWindow}
                                onChange={(e) => setCallWindow(e.target.value as CallTimeWindow)}
                                className="w-full px-3 py-2 bg-white border border-pf-ink/20 rounded-lg text-xs font-mono text-pf-ink"
                              >
                                {CALL_TIME_WINDOWS.map((w) => (
                                  <option key={w} value={w}>
                                    {w} IST
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block font-mono text-[11px] font-bold uppercase text-pf-ink/75 mb-1">
                                Optional Note
                              </label>
                              <input
                                type="text"
                                maxLength={300}
                                value={callNote}
                                onChange={(e) => setCallNote(e.target.value)}
                                placeholder="Any custom sizing or delivery timing notes..."
                                className="w-full px-3 py-2 bg-white border border-pf-ink/20 rounded-lg text-xs font-sans text-pf-ink"
                              />
                            </div>
                          </div>
                        )}
                      </label>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={isSubmitting || confirmingPayment}
                  className="w-full py-4 bg-pf-violet text-white font-mono text-sm uppercase tracking-wider font-bold rounded-xl hover:bg-pf-violet/90 transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
                >
                  {isSubmitting || confirmingPayment ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>
                        {confirmingPayment
                          ? "Confirming your payment..."
                          : paymentTerm === "CALL"
                            ? "Booking Call..."
                            : "Processing Payment..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      <span>
                        {paymentTerm === "CALL"
                          ? "Book a call & place order"
                          : `Place order and pay • ₹${Math.round(termAmounts.amountDueNowPaise / 100).toLocaleString("en-IN")}`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Right Summary Column */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-pf-ink/10 shadow-sm space-y-4">
            <h3 className="font-display font-bold text-lg text-pf-ink pb-3 border-b border-pf-ink/10">
              Order Summary ({cart.items.length} products)
            </h3>

            <div className="space-y-3 max-h-60 overflow-y-auto">
              {cart.items.map((item) => (
                <div key={item.optionKey} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 min-w-0">
                    <CartItemThumbnail
                      item={item}
                      className="h-12 w-12 p-1 bg-pf-paper rounded border border-pf-ink/15 shrink-0 flex items-center justify-center overflow-hidden"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-pf-ink truncate">{item.name}</div>
                      <div className="text-pf-ink/60 font-mono">
                        Qty: {item.qty} × ₹{item.unitPrice}
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-pf-ink shrink-0">
                    ₹{((item.unitPrice || 100) * item.qty).toLocaleString("en-IN")}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-pf-ink/10 space-y-2 text-xs font-mono">
              <div className="flex justify-between text-pf-ink/70">
                <span>Taxable Subtotal:</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span>Coupon Discount:</span>
                  <span>-₹{discount.toLocaleString("en-IN")}</span>
                </div>
              )}

              <div className="flex justify-between text-pf-ink/70">
                <span>Shipping:</span>
                <span>{shipping === 0 ? "FREE" : `₹${shipping}`}</span>
              </div>

              {stateName.trim().toLowerCase() === "karnataka" ? (
                <>
                  <div className="flex justify-between text-pf-ink/70">
                    <span>CGST (2.5%):</span>
                    <span>₹{Math.round(gst / 2).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-pf-ink/70">
                    <span>SGST (2.5%):</span>
                    <span>₹{(gst - Math.round(gst / 2)).toLocaleString("en-IN")}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-pf-ink/70">
                  <span>IGST (5%):</span>
                  <span>₹{gst.toLocaleString("en-IN")}</span>
                </div>
              )}

              <div className="pt-2 border-t border-pf-ink/20 flex justify-between font-bold text-base text-pf-ink">
                <span>Grand Total:</span>
                <span className="text-pf-violet">₹{total.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
