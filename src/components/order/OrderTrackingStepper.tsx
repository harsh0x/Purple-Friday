"use client";

import React from "react";
import { Check, Truck, ExternalLink, Calendar, XCircle, RotateCcw, Clock } from "lucide-react";

export interface TrackableEvent {
  id: string;
  type?: string;
  status: string;
  message: string;
  visible?: boolean;
  createdAt: string;
}

export const TRACKING_STEPS = [
  { key: "PLACED", label: "Placed" },
  { key: "PROOF", label: "Design proof" },
  { key: "PRODUCTION", label: "In production" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

export function mapOrderStatusToStep(rawStatus: string): {
  stepIndex: number;
  subState: string | null;
  terminalState: "CANCELLED" | "REFUNDED" | "RTO" | null;
  terminalLabel: string | null;
} {
  const s = (rawStatus || "ORDER_PLACED").toUpperCase();
  if (s === "CANCELLED") {
    return { stepIndex: -1, subState: null, terminalState: "CANCELLED", terminalLabel: "Cancelled" };
  }
  if (s === "REFUNDED") {
    return { stepIndex: -1, subState: null, terminalState: "REFUNDED", terminalLabel: "Refunded" };
  }
  if (s === "RTO") {
    return { stepIndex: -1, subState: null, terminalState: "RTO", terminalLabel: "Returned" };
  }
  if (s === "DELIVERED") {
    return { stepIndex: 4, subState: null, terminalState: null, terminalLabel: null };
  }
  if (s === "DISPATCHED") {
    return { stepIndex: 3, subState: null, terminalState: null, terminalLabel: null };
  }
  if (s === "IN_PRINTING" || s === "IN_PRODUCTION" || s === "PACKED" || s === "QC_PASSED") {
    return { stepIndex: 2, subState: null, terminalState: null, terminalLabel: null };
  }
  if (s === "CUSTOMER_APPROVED" || s === "APPROVED") {
    return { stepIndex: 1, subState: "Approved", terminalState: null, terminalLabel: null };
  }
  if (s === "REVISION_REQUESTED" || s === "CHANGES_REQUESTED") {
    return { stepIndex: 1, subState: "Changes requested", terminalState: null, terminalLabel: null };
  }
  if (s === "MOCKUP_SENT" || s === "PROOF_READY") {
    return { stepIndex: 1, subState: "Mockup ready for review", terminalState: null, terminalLabel: null };
  }
  if (s === "ARTWORK_UPLOADED" || s === "PROOF_PENDING") {
    return { stepIndex: 1, subState: "Artwork uploaded", terminalState: null, terminalLabel: null };
  }
  return { stepIndex: 0, subState: null, terminalState: null, terminalLabel: null };
}

function getStepTimestamp(stepKey: string, events: TrackableEvent[] = [], createdAt?: string): string | null {
  const matchStatuses: Record<string, string[]> = {
    PLACED: ["ORDER_PLACED", "PENDING_PAYMENT", "PAID"],
    PROOF: ["ARTWORK_UPLOADED", "MOCKUP_SENT", "REVISION_REQUESTED", "CUSTOMER_APPROVED"],
    PRODUCTION: ["IN_PRINTING", "IN_PRODUCTION", "QC_PASSED"],
    SHIPPED: ["DISPATCHED"],
    DELIVERED: ["DELIVERED"],
  };
  const targets = matchStatuses[stepKey] || [];
  const found = [...events].reverse().find((ev) => targets.includes((ev.status || "").toUpperCase()));
  const raw = found?.createdAt || (stepKey === "PLACED" ? createdAt : undefined);
  if (!raw) return null;
  return new Date(raw).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function OrderMiniProgressBar({ status }: { status: string }) {
  const { stepIndex, terminalState, terminalLabel, subState } = mapOrderStatusToStep(status);
  if (terminalState) {
    return (
      <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 font-mono text-[10px] font-bold uppercase">
        <XCircle className="w-3 h-3" />
        <span>{terminalLabel}</span>
      </div>
    );
  }
  const pct = Math.round(((stepIndex + 1) / TRACKING_STEPS.length) * 100);
  return (
    <div className="mt-2 max-w-xs space-y-1">
      <div className="flex items-center justify-between text-[10px] font-mono text-ink/70">
        <span className="font-bold text-ink">
          {TRACKING_STEPS[stepIndex]?.label}
          {subState ? ` — ${subState}` : ""}
        </span>
        <span>{stepIndex + 1}/{TRACKING_STEPS.length}</span>
      </div>
      <div className="h-1.5 w-full bg-ink/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-violet to-spot-lime transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function OrderTrackingStepper({
  status,
  createdAt,
  courierName,
  trackingNumber,
  trackingUrl,
  expectedDelivery,
  events = [],
}: {
  status: string;
  createdAt?: string;
  courierName?: string | null;
  trackingNumber?: string | null;
  trackingUrl?: string | null;
  expectedDelivery?: string | null;
  events?: TrackableEvent[];
}) {
  const { stepIndex, subState, terminalState, terminalLabel } = mapOrderStatusToStep(status);
  const visibleEvents = events.filter((ev) => ev.visible !== false && ev.type !== "INTERNAL_NOTE");
  const resolvedTrackingUrl =
    trackingUrl ||
    (trackingNumber ? `https://track.delhivery.com/p/${encodeURIComponent(trackingNumber)}` : null);

  return (
    <div className="space-y-6">
      {terminalState ? (
        <div className="p-5 bg-rose-50 border-2 border-rose-300 rounded-2xl flex items-center gap-3 text-rose-900">
          {terminalState === "RTO" ? (
            <RotateCcw className="w-5 h-5 text-rose-600 shrink-0" />
          ) : (
            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <div className="text-xs font-mono">
            <span className="font-bold uppercase tracking-wider">{terminalLabel}:</span>{" "}
            {terminalState === "CANCELLED"
              ? "This order was cancelled."
              : terminalState === "REFUNDED"
                ? "Refund has been processed for this order."
                : "This shipment was returned to origin."}
          </div>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-2xl border-2 border-ink/15 shadow-sm">
          <h3 className="font-display font-bold text-sm text-ink uppercase tracking-wider mb-6">
            Live Order Tracking
          </h3>

          {/* Desktop Horizontal Stepper */}
          <div className="hidden md:flex items-start justify-between relative">
            {TRACKING_STEPS.map((step, idx) => {
              const isDone = idx < stepIndex || (idx === 4 && stepIndex === 4);
              const isCurrent = idx === stepIndex && !(idx === 4 && stepIndex === 4);
              const ts = getStepTimestamp(step.key, visibleEvents, createdAt);
              return (
                <div key={step.key} className="flex-1 flex flex-col items-center text-center relative px-2">
                  {idx < TRACKING_STEPS.length - 1 && (
                    <div
                      className={`absolute top-4 left-1/2 w-full h-1 -z-0 ${
                        idx < stepIndex ? "bg-spot-lime" : "bg-ink/10"
                      }`}
                    />
                  )}
                  <div
                    className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center font-mono text-xs font-bold border-2 transition-all ${
                      isDone
                        ? "bg-spot-lime border-ink text-ink shadow-xs"
                        : isCurrent
                          ? "bg-violet border-spot-lime text-white ring-4 ring-spot-lime/50 shadow-sm"
                          : "bg-paper border-ink/20 text-ink/40"
                    }`}
                  >
                    {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : idx + 1}
                  </div>
                  <span
                    className={`mt-2.5 text-xs font-mono uppercase tracking-wider ${
                      isCurrent ? "font-bold text-violet" : isDone ? "font-bold text-ink" : "text-ink/45"
                    }`}
                  >
                    {step.label}
                  </span>
                  {idx === 1 && subState && (stepIndex === 1 || stepIndex > 1) && (
                    <span className="mt-0.5 text-[11px] font-sans text-violet font-medium">
                      {idx === stepIndex ? subState : "Approved"}
                    </span>
                  )}
                  {ts && (
                    <span className="mt-1 text-[10px] font-mono text-ink/55">{ts}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mobile Vertical Stepper */}
          <div className="flex md:hidden flex-col space-y-4">
            {TRACKING_STEPS.map((step, idx) => {
              const isDone = idx < stepIndex || (idx === 4 && stepIndex === 4);
              const isCurrent = idx === stepIndex && !(idx === 4 && stepIndex === 4);
              const ts = getStepTimestamp(step.key, visibleEvents, createdAt);
              return (
                <div key={step.key} className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-bold border-2 shrink-0 ${
                      isDone
                        ? "bg-spot-lime border-ink text-ink"
                        : isCurrent
                          ? "bg-violet border-spot-lime text-white ring-2 ring-spot-lime/60"
                          : "bg-paper border-ink/20 text-ink/40"
                    }`}
                  >
                    {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : idx + 1}
                  </div>
                  <div className="pt-0.5">
                    <div
                      className={`text-xs font-mono uppercase font-bold ${
                        isCurrent ? "text-violet" : isDone ? "text-ink" : "text-ink/45"
                      }`}
                    >
                      {step.label}
                    </div>
                    {idx === 1 && subState && stepIndex >= 1 && (
                      <div className="text-[11px] text-violet font-medium">
                        {idx === stepIndex ? subState : "Approved"}
                      </div>
                    )}
                    {ts && <div className="text-[10px] font-mono text-ink/55">{ts}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Courier & Expected Delivery Card */}
      {(trackingNumber || courierName || expectedDelivery || status === "DISPATCHED" || status === "DELIVERED") && (
        <div className="bg-white p-5 rounded-2xl border-2 border-ink/15 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet/10 flex items-center justify-center text-violet shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h4 className="font-display font-bold text-sm text-ink">
                Courier: {courierName || "Delhivery Express"}
              </h4>
              {trackingNumber && (
                <p className="text-xs font-mono text-ink/70">
                  AWB / Tracking: <span className="font-bold text-ink">{trackingNumber}</span>
                </p>
              )}
              {expectedDelivery && (
                <p className="text-xs font-mono text-emerald-700 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    Expected delivery:{" "}
                    {new Date(expectedDelivery).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </p>
              )}
            </div>
          </div>

          {resolvedTrackingUrl && (
            <a
              href={resolvedTrackingUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-violet hover:bg-violet/90 text-white font-mono text-xs uppercase font-bold rounded-xl shadow-xs transition-colors shrink-0"
            >
              <span>Track on courier site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Visible Order Events History */}
      {visibleEvents.length > 0 && (
        <div className="bg-white p-5 rounded-2xl border border-ink/10 shadow-sm space-y-3">
          <h4 className="font-display font-bold text-xs uppercase tracking-wider text-ink/70 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-violet" />
            <span>Order &amp; Tracking History</span>
          </h4>
          <div className="space-y-2.5">
            {visibleEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-ink/5 pb-2 last:border-b-0 last:pb-0 text-xs"
              >
                <div className="font-sans text-ink">
                  <span className="font-mono text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-paper border border-ink/15 mr-2">
                    {(ev.status || "UPDATE").replace(/_/g, " ")}
                  </span>
                  {ev.message}
                </div>
                <span className="font-mono text-[11px] text-ink/50 shrink-0">
                  {new Date(ev.createdAt).toLocaleString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
