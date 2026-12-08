import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/admin/admin-session";
import { requireAdmin } from "@/lib/admin/permissions";
import { addTrackingUpdate } from "@/server/orders/state-machine";
import { isSameOrigin } from "@/lib/security/origin";

const schema = z.object({
  message: z.string().trim().min(2, "Tracking update message is required.").max(500),
  expectedVersion: z.number().int().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin requests forbidden." }, { status: 403 });
  }
  const session = await getAdminSession();
  try {
    requireAdmin(session);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Forbidden";
    return NextResponse.json({ error: msg }, { status: 403 });
  }

  const { orderNumber } = await context.params;
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payload." },
        { status: 400 }
      );
    }

    const result = await addTrackingUpdate(
      orderNumber,
      parsed.data.message,
      { email: session!.email, role: session!.role, name: session!.name },
      parsed.data.expectedVersion
    );
    return NextResponse.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to add tracking update.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
