import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { ORDER_STORE, normalizeOrderStatus } from "@/server/orders/state-machine";
import { StoredOrder, attachGuestOrdersToUser } from "@/lib/orders";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userRole = (session.user as { role?: string }).role;
  if (userRole && userRole !== "CUSTOMER") {
    return NextResponse.json({ success: true, orders: [] });
  }

  const userId = (session.user as { id?: string }).id;
  const userEmail = session.user.email?.toLowerCase().trim();

  if (userId && userEmail) {
    await attachGuestOrdersToUser(userId, userEmail);
  }

  const ordersMap = new Map<string, StoredOrder>();

  // 1. Fetch from PostgreSQL database if live DB is configured
  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
      const orConditions: any[] = [];
      if (userId) orConditions.push({ userId });

      const dbOrders = await prisma.order.findMany({
        where: orConditions.length > 0 ? { OR: orConditions } : undefined,
        include: {
          items: {
            include: { product: true },
          },
          events: {
            where: { visible: true },
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      for (const o of dbOrders) {
        const addr = (o.address || {}) as Record<string, string>;
        const orderEmail = (addr.customerEmail || addr.email || "").toLowerCase().trim();
        // Check if matches userEmail or userId
        if ((userId && o.userId === userId) || (userEmail && orderEmail === userEmail)) {
          const mappedOrder: StoredOrder = {
            id: o.id,
            orderNumber: o.orderNumber,
            userId: o.userId || undefined,
            customerName: addr.customerName || "Customer",
            customerEmail: addr.customerEmail || addr.email || "",
            customerPhone: addr.customerPhone || addr.phone || "",
            companyName: addr.companyName,
            gstin: o.gstin || undefined,
            shippingAddress: {
              line1: addr.line1 || "",
              line2: addr.line2,
              city: addr.city || "",
              state: addr.state || "",
              pin: addr.pin || "",
            },
            items: o.items.map((it) => ({
              productId: it.productId,
              productName: it.product?.name || it.productId.replace(/-/g, " "),
              template: it.product?.shortName || "Custom Item",
              unitPrice: it.unitPrice,
              qty: it.qty,
              lineTotal: it.unitPrice * it.qty,
              designId: it.designId || undefined,
              options: (it.options || {}) as Record<string, string>,
            })),
            subtotal: o.subtotal,
            discount: o.discount,
            shipping: o.shipping,
            gst: o.gst,
            total: o.total,
            status: normalizeOrderStatus(o.status),
            paymentMethod: o.paymentMethod,
            paymentStatus: o.paymentStatus || "PAID",
            trackingNumber: o.trackingNumber || undefined,
            courier: o.courierName || undefined,
            courierName: o.courierName || undefined,
            trackingUrl: o.trackingUrl || undefined,
            expectedDelivery: o.expectedDelivery ? o.expectedDelivery.toISOString() : undefined,
            createdAt: o.createdAt.toISOString(),
            updatedAt: o.updatedAt.toISOString(),
            events: (o.events || []).map((ev) => ({
              id: ev.id,
              type: ev.type,
              status: ev.status,
              actor: ev.actor,
              actorRole: ev.actorRole,
              message: ev.message,
              visible: ev.visible,
              createdAt: ev.createdAt.toISOString(),
            })),
          };
          ordersMap.set(o.orderNumber, mappedOrder);
        }
      }
    }
  } catch (err) {
    console.warn("[/api/orders/user] DB lookup error:", err);
  }

  // 2. Fetch and merge from in-memory ORDER_STORE
  const allOrders = Array.from(new Set(ORDER_STORE.values()));
  for (const o of allOrders) {
    const addr = (o.address || {}) as Record<string, string>;
    const orderEmail = (addr.customerEmail || addr.email || (o as any).customerEmail || "").toLowerCase().trim();
    if ((userId && o.userId === userId) || (userEmail && orderEmail === userEmail)) {
      if (!ordersMap.has(o.orderNumber)) {
        const mappedOrder: StoredOrder = {
          id: o.id,
          orderNumber: o.orderNumber,
          userId: o.userId || undefined,
          customerName: addr.customerName || (o as any).customerName || "Customer",
          customerEmail: addr.customerEmail || addr.email || (o as any).customerEmail || "",
          customerPhone: addr.customerPhone || addr.phone || (o as any).customerPhone || "",
          companyName: addr.companyName || (o as any).companyName,
          gstin: o.gstin || undefined,
          shippingAddress: {
            line1: addr.line1 || "",
            line2: addr.line2,
            city: addr.city || "",
            state: addr.state || "",
            pin: addr.pin || "",
          },
          items: o.items.map((it: any) => ({
            productId: it.productId,
            productName: it.productName || it.productId?.replace(/-/g, " ") || "Custom Item",
            template: it.template || "Custom Item",
            unitPrice: Math.round((it.unitPrice || 0) / 100),
            qty: it.qty,
            lineTotal: Math.round(((it.unitPrice || 0) * it.qty) / 100),
            designId: it.designId,
            options: it.options || {},
          })),
          subtotal: Math.round(o.subtotal / 100),
          discount: Math.round(o.discount / 100),
          shipping: Math.round(o.shipping / 100),
          gst: Math.round(o.gst / 100),
          total: Math.round(o.total / 100),
          status: o.status,
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          trackingNumber: (o.trackingNumber as string | null) || undefined,
          courier: (o.courierName as string | null) || (o.courier as string | null) || undefined,
          courierName: (o.courierName as string | null) || (o.courier as string | null) || undefined,
          trackingUrl: (o.trackingUrl as string | null) || undefined,
          expectedDelivery: (o.expectedDelivery as string | null) || undefined,
          createdAt: o.createdAt,
          updatedAt: o.updatedAt,
          events: (o.events || []).filter((ev) => ev.visible !== false),
        };
        ordersMap.set(o.orderNumber, mappedOrder);
      }
    }
  }

  return NextResponse.json({
    success: true,
    orders: Array.from(ordersMap.values()),
  });
}
