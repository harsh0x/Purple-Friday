import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAdminSession } from "@/lib/admin/admin-session";
import { isStaffRole } from "@/lib/admin/permissions";
import { markOrderPaidManually } from "@/server/payments/cod-service";

export async function POST(
  req: NextRequest,
  props: { params: Promise<{ orderNumber: string }> }
) {
  const adminSession = await getAdminSession();
  const nextSession = !adminSession ? await getServerSession(authOptions) : null;
  const userRole = adminSession?.role || (nextSession?.user as { role?: string } | undefined)?.role;
  const userEmail = adminSession?.email || nextSession?.user?.email;

  if (!userRole || !isStaffRole(userRole) || !userEmail) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = userRole;
  const email = userEmail;
  const { orderNumber } = await props.params;

  try {
    const body = await req.json().catch(() => ({}));
      const result = await markOrderPaidManually({
        orderNumber,
        actor: email,
        actorRole: role,
        method: body.method || "COD",
        amountPaise: body.amountPaise,
        reference: body.reference,
        expectedVersion: body.expectedVersion,
        notes: body.notes,
      });

      return NextResponse.json({ success: true, data: result });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to record payment";
      return NextResponse.json({ error: msg }, { status: 400 });
    }
  }
