import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { resolvePaymentLink } from "@/server/payments/razorpay-service";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const clientKey = getClientKey(req, "public_pay_link");
  const rateLimit = await checkRateLimit(clientKey, 20, 60000);
  if (!rateLimit.success) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const { token } = await params;
  const resolved = await resolvePaymentLink(token);
  if (!resolved) {
    return NextResponse.json(
      { error: "This payment link is invalid or has expired." },
      { status: 404 }
    );
  }

  const { order, balanceDuePaise } = resolved;
  return NextResponse.json({
    orderNumber: order.orderNumber,
    customerName: order.customerName || "Customer",
    paymentStatus: order.paymentStatus,
    totalPaise: order.total,
    paidPaise: order.advancePaidPaise ?? 0,
    balanceDuePaise,
    items: (order.items || []).map((it) => ({
      name: String((it.options as Record<string, unknown>)?.productName || it.productId),
      qty: it.qty,
      unitPricePaise: it.unitPrice,
    })),
  });
}
