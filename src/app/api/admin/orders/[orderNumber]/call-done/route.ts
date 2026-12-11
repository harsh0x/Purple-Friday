import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin/admin-session";
import { requireAdmin } from "@/lib/admin/permissions";
import { isSameOrigin } from "@/lib/security/origin";
import { writeAudit } from "@/lib/admin/audit";
import { getOrderByIdOrNumber, ORDER_STORE } from "@/server/orders/state-machine";

const callDoneSchema = z.object({
  note: z.string().max(500).optional(),
  expectedVersion: z.number().int().positive().optional(),
});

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
    const body = await req.json();
    const parsed = callDoneSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const order = (await getOrderByIdOrNumber(orderNumber)) || ORDER_STORE.get(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (
      parsed.data.expectedVersion !== undefined &&
      order.version !== parsed.data.expectedVersion
    ) {
      return NextResponse.json({ error: "Someone changed this, refresh" }, { status: 409 });
    }

    const nowIso = new Date().toISOString();
    order.callDoneAt = nowIso;
    order.callDoneBy = session?.email || "admin@purplefriday.in";
    if (parsed.data.note?.trim()) {
      order.callNote = parsed.data.note.trim();
    }
    order.version = (order.version || 1) + 1;
    order.updatedAt = nowIso;
    ORDER_STORE.set(order.orderNumber, order);
    ORDER_STORE.set(order.id, order);

    await writeAudit({
      actor: order.callDoneBy,
      actorRole: "ADMIN",
      action: "CALL_MARKED_DONE",
      entityType: "ORDER",
      entityId: order.orderNumber,
      after: { callDoneAt: nowIso, callNote: order.callNote },
    });

    return NextResponse.json({ success: true, order });
  } catch {
    return NextResponse.json({ error: "Failed to mark call done" }, { status: 500 });
  }
}
