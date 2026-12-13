import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getOrderByNumberAsync } from "@/lib/orders";
import { getAdminSession } from "@/lib/admin/admin-session";
import { verifyGuestOrderToken, GUEST_ORDER_COOKIE } from "@/server/payments/razorpay-service";
import { verifyGuestOrderToken as verifyLegacyGuestOrderToken } from "@/lib/security/guest-order";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await params;
  if (!orderNumber) {
    return NextResponse.json({ success: false, error: "Missing order number" }, { status: 400 });
  }

  const order = await getOrderByNumberAsync(orderNumber);
  if (!order) {
    return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
  }

  // 1. Admin session access
  const adminSession = await getAdminSession();
  if (adminSession) {
    return NextResponse.json({ success: true, order });
  }

  // 2. Signed guest order ownership cookie access
  const guestToken = req.cookies.get(GUEST_ORDER_COOKIE)?.value;
  if (
    guestToken &&
    (verifyGuestOrderToken(guestToken, order.orderNumber) ||
      (await verifyLegacyGuestOrderToken(order.orderNumber, guestToken)))
  ) {
    return NextResponse.json({ success: true, order });
  }

  // 3. Authenticated customer ownership check
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const user = session.user as { id?: string; role?: string; email?: string | null };
  const matchesUserId = Boolean(order.userId && user.id && order.userId === user.id);
  const matchesEmail = Boolean(
    user.email &&
      order.customerEmail &&
      order.customerEmail.toLowerCase() === user.email.toLowerCase()
  );

  if (!matchesUserId && !matchesEmail) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ success: true, order });
}
