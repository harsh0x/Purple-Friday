import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin/admin-session";
import { requireAdmin } from "@/lib/admin/permissions";
import { isSameOrigin } from "@/lib/security/origin";
import { createPaymentLinkForOrder } from "@/server/payments/razorpay-service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const session = await getAdminSession();
  try {
    requireAdmin(session);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Forbidden";
    return NextResponse.json({ error: msg }, { status: 403 });
  }

  try {
    const { orderNumber } = await params;
    const result = await createPaymentLinkForOrder(
      orderNumber,
      session?.email || "admin@purplefriday.in"
    );
    return NextResponse.json({
      success: true,
      url: result.url,
      expiresAt: result.expiresAt,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create payment link";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
