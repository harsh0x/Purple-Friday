export type PaymentTerm = "FULL" | "HALF" | "CALL";

export interface PaymentTermOption {
  value: PaymentTerm;
  label: string;
  description: string;
}

export const PAYMENT_TERM_OPTIONS: readonly PaymentTermOption[] = [
  {
    value: "FULL",
    label: "Pay 100%",
    description: "Pay the full amount online with Razorpay.",
  },
  {
    value: "HALF",
    label: "Pay 50%",
    description:
      "Pay 50% now. Our team will call you to finalise the order and the balance.",
  },
  {
    value: "CALL",
    label: "Book a call with us",
    description: "No payment now. Choose a time and we will call you.",
  },
] as const;

export const CALL_TIME_WINDOWS = [
  "10 am to 1 pm",
  "2 to 5 pm",
  "5 to 7 pm",
] as const;

export type CallTimeWindow = (typeof CALL_TIME_WINDOWS)[number];

/**
 * Computes amount due now and balance due in integer paise.
 * For HALF, 50% is rounded up to the nearest rupee (100 paise).
 */
export function computePaymentTermAmounts(
  totalPaise: number,
  term: PaymentTerm
): { amountDueNowPaise: number; balanceDuePaise: number } {
  const safeTotal = Math.max(0, Math.round(totalPaise));
  if (term === "FULL") {
    return { amountDueNowPaise: safeTotal, balanceDuePaise: 0 };
  }
  if (term === "HALF") {
    const totalRupees = safeTotal / 100;
    const dueRupees = Math.ceil(totalRupees / 2);
    const amountDueNowPaise = Math.min(safeTotal, dueRupees * 100);
    return {
      amountDueNowPaise,
      balanceDuePaise: Math.max(0, safeTotal - amountDueNowPaise),
    };
  }
  return { amountDueNowPaise: 0, balanceDuePaise: safeTotal };
}

/**
 * Normalizes a phone string and validates a 10-digit Indian mobile number.
 */
export function normalizeIndianPhone10(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  const ten =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith("0")
        ? digits.slice(1)
        : digits;
  if (!/^[6-9]\d{9}$/.test(ten)) {
    return null;
  }
  return ten;
}

/**
 * Returns the next 7 calendar days in Asia/Kolkata for call booking.
 */
export function getNext7CallDates(): Array<{ value: string; label: string }> {
  const results: Array<{ value: string; label: string }> = [];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
    const istDateStr = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    const label = d.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      day: "2-digit",
      month: "short",
    });
    results.push({ value: istDateStr, label: i === 0 ? `Today (${label})` : label });
  }
  return results;
}
