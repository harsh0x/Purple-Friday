import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getOrderByNumberAsync } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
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

  const session = await getServerSession(authOptions);
  if (session?.user) {
    const user = session.user as { id?: string; role?: string; email?: string | null };
    if (user.role === "CUSTOMER" && order.userId && order.userId !== user.id) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
  }

  return NextResponse.json({ success: true, order });
}
