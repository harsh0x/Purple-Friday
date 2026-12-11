"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, CreditCard, Loader2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
    };
  }
}

function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface PayLinkData {
  orderNumber: string;
  customerName: string;
  paymentStatus: string;
  totalPaise: number;
  paidPaise: number;
  balanceDuePaise: number;
  items: Array<{ name: string; qty: number; unitPricePaise: number }>;
}

export default function PublicPayLinkPage() {
  const params = useParams<{ token: string }>();
  const token = params?.token || "";

  const [data, setData] = useState<PayLinkData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paidDone, setPaidDone] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch(`/api/pay/${encodeURIComponent(token)}`);
        const json = await res.json();
        if (!res.ok) {
          if (!ignore) setError(json.error || "Invalid or expired payment link.");
          return;
        }
        if (!ignore) {
          setData(json);
          if (json.paymentStatus === "PAID" || json.balanceDuePaise <= 0) {
            setPaidDone(true);
          }
        }
      } catch {
        if (!ignore) setError("Could not load payment details.");
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    if (token) load();
    return () => {
      ignore = true;
    };
  }, [token]);

  const handlePayNow = async () => {
    if (!data) return;
    setPaying(true);
    try {
      const orderRes = await fetch("/api/payments/balance-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber: data.orderNumber, payToken: token }),
      });
      const orderJson = await orderRes.json();
      if (!orderRes.ok || !orderJson.razorpayOrderId) {
        throw new Error(orderJson.error || "Unable to start payment.");
      }

      const loaded = await loadRazorpaySdk();
      if (!loaded || !window.Razorpay) {
        throw new Error("Could not load Razorpay checkout. Please try again.");
      }

      const rzp = new window.Razorpay({
        key: orderJson.keyId,
        amount: orderJson.amount,
        currency: orderJson.currency || "INR",
        name: "Purple Friday",
        description: `Balance for Order #${data.orderNumber}`,
        order_id: orderJson.razorpayOrderId,
        prefill: orderJson.prefill,
        theme: { color: "#6A2CFF" },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderNumber: data.orderNumber,
                payToken: token,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });
            const verifyJson = await verifyRes.json();
            if (!verifyRes.ok || !verifyJson.success) {
              throw new Error(verifyJson.error || "Payment verification failed.");
            }
            toast.success("Payment received!");
            setPaidDone(true);
          } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Payment verification failed.");
          } finally {
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      });
      rzp.on("payment.failed", () => {
        toast.error("Payment failed. Please try again.");
        setPaying(false);
      });
      rzp.open();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Payment failed.");
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-pf-paper flex items-center justify-center p-6">
        <Loader2 className="w-6 h-6 animate-spin text-pf-violet" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-pf-paper flex items-center justify-center p-6">
        <div className="max-w-md w-full border-2 border-pf-ink bg-white p-8 shadow-[6px_6px_0_0_#15101F] text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-600 mx-auto" />
          <h1 className="font-display font-bold text-xl text-pf-ink">Link Unavailable</h1>
          <p className="text-sm text-pf-ink/70">{error || "Payment link not found."}</p>
          <Link
            href="/"
            className="inline-block px-5 py-2.5 bg-pf-violet text-white font-mono text-xs font-bold uppercase border border-pf-ink"
          >
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  const balanceRupees = Math.round(data.balanceDuePaise / 100);
  const totalRupees = Math.round(data.totalPaise / 100);
  const paidRupees = Math.round(data.paidPaise / 100);

  return (
    <div className="min-h-screen bg-pf-paper py-16 px-4">
      <div className="max-w-lg mx-auto border-2 border-pf-ink bg-white p-6 sm:p-8 shadow-[6px_6px_0_0_#15101F] space-y-6">
        <div className="border-b border-pf-ink/15 pb-4">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-pf-violet">
            Purple Friday Payment Link
          </span>
          <h1 className="font-display font-black text-2xl text-pf-ink mt-1">
            Order #{data.orderNumber}
          </h1>
          <p className="text-xs font-mono text-pf-ink/60 mt-1">For {data.customerName}</p>
        </div>

        <div className="space-y-2 text-xs font-mono border-b border-pf-ink/15 pb-4">
          {data.items.map((item, idx) => (
            <div key={idx} className="flex justify-between gap-2">
              <span className="text-pf-ink">
                {item.name} × {item.qty}
              </span>
              <span className="font-bold">
                ₹{Math.round((item.unitPricePaise * item.qty) / 100).toLocaleString("en-IN")}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 text-xs font-mono">
          <div className="flex justify-between text-pf-ink/70">
            <span>Order Total:</span>
            <span>₹{totalRupees.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between text-emerald-700">
            <span>Paid So Far:</span>
            <span>₹{paidRupees.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-pf-ink pt-2 border-t border-pf-ink/15">
            <span>Balance Due:</span>
            <span className="text-pf-violet">₹{balanceRupees.toLocaleString("en-IN")}</span>
          </div>
        </div>

        {paidDone ? (
          <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center gap-3 text-emerald-900 font-mono text-xs font-bold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Payment received. Thank you!</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handlePayNow}
            disabled={paying}
            className="w-full py-3.5 bg-pf-violet text-white font-mono text-xs font-bold uppercase tracking-wider border-2 border-pf-ink shadow-[3px_3px_0_0_#15101F] flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {paying ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <CreditCard className="w-4 h-4" />
                <span>Pay ₹{balanceRupees.toLocaleString("en-IN")} Now</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
