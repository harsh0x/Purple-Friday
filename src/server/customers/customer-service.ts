import { ORDER_STORE, StoredOrderRecord } from "@/server/orders/state-machine";
import { REVIEW_STORE, StoredReview } from "@/server/reviews/review-service";
import { safeCsvCell } from "@/lib/security/csv";
import { writeAudit } from "@/lib/admin/audit";
import { listRegisteredCustomers } from "@/lib/auth-service";
import prisma from "@/lib/prisma";
import { CUSTOMER_EVENTS, CustomerEventRecord } from "@/server/customers/customer-events";
import { getCustomerAddresses, CustomerAddress } from "@/server/customers/account-service";

export interface CustomerOrderSummary {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  totalPaise: number;
}

export interface CustomerProfile {
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  companyName: string;
  city: string;
  orderCount: number;
  totalSpendPaise: number;
  lastOrderDate: string;
  emailVerified?: boolean;
  joinedAt?: string;
  lastLogin?: string | null;
  orders: CustomerOrderSummary[];
}

export function computeCustomerProfiles(orders: StoredOrderRecord[]): CustomerProfile[] {
  const map = new Map<string, CustomerProfile>();

  for (const order of orders) {
    const address = (order.address || {}) as Record<string, unknown>;
    const emailCandidate =
      order.customerEmail ||
      (typeof address.email === "string" ? address.email : null) ||
      (typeof order.userId === "string" && order.userId.includes("@") ? order.userId : null) ||
      "";
    const emailKey = emailCandidate.trim().toLowerCase();
    if (!emailKey) continue;

    let profile = map.get(emailKey);
    const orderPaise =
      typeof order.subtotal === "number"
        ? Math.round(Math.max(0, (order.subtotal - (order.discount || 0)) * 100))
        : 0;

    const orderSummary: CustomerOrderSummary = {
      id: order.id,
      orderNumber: order.orderNumber,
      createdAt: order.createdAt,
      status: order.status,
      totalPaise: orderPaise,
    };

    const resolvedName =
      order.customerName ||
      (typeof address.name === "string" ? address.name : null) ||
      (typeof address.recipientName === "string" ? address.recipientName : null) ||
      "Customer";
    const resolvedPhone =
      order.customerPhone ||
      (typeof address.phone === "string" ? address.phone : null) ||
      (typeof address.recipientPhone === "string" ? address.recipientPhone : null) ||
      "";
    const resolvedCompany =
      order.companyName ||
      (typeof address.company === "string" ? address.company : null) ||
      (typeof address.companyName === "string" ? address.companyName : null) ||
      "";
    const resolvedCity =
      order.shippingAddress?.city ||
      (typeof address.city === "string" ? address.city : null) ||
      "";

    if (!profile) {
      profile = {
        customerId: emailKey,
        customerName: resolvedName,
        customerEmail: emailCandidate,
        customerPhone: resolvedPhone,
        companyName: resolvedCompany,
        city: resolvedCity,
        orderCount: 1,
        totalSpendPaise: orderPaise,
        lastOrderDate: order.createdAt,
        orders: [orderSummary],
      };
      map.set(emailKey, profile);
    } else {
      profile.orderCount += 1;
      profile.totalSpendPaise += orderPaise;
      profile.orders.push(orderSummary);
      if (new Date(order.createdAt).getTime() > new Date(profile.lastOrderDate).getTime()) {
        profile.lastOrderDate = order.createdAt;
        if (resolvedName !== "Customer") profile.customerName = resolvedName;
        if (resolvedPhone) profile.customerPhone = resolvedPhone;
        if (resolvedCompany) profile.companyName = resolvedCompany;
        if (resolvedCity) profile.city = resolvedCity;
      }
    }
  }

  // Merge registered customers (even if 0 orders, and sync latest name/phone)
  for (const reg of listRegisteredCustomers()) {
    const emailKey = reg.email.trim().toLowerCase();
    if (!emailKey) continue;
    const existing = map.get(emailKey);
    if (!existing) {
      map.set(emailKey, {
        customerId: reg.id || emailKey,
        customerName: reg.name || "Customer",
        customerEmail: reg.email,
        customerPhone: reg.phone || "",
        companyName: "",
        city: "",
        orderCount: 0,
        totalSpendPaise: 0,
        lastOrderDate: new Date(0).toISOString(),
        orders: [],
      });
    } else {
      if (reg.name && existing.customerName === "Customer") existing.customerName = reg.name;
      if (reg.phone && !existing.customerPhone) existing.customerPhone = reg.phone;
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.lastOrderDate).getTime() - new Date(a.lastOrderDate).getTime()
  );
}

const globalForCustomerNotes = globalThis as unknown as {
  __pfCustomerNotes?: Map<string, string>;
};

// Registry for private admin notes on customers (Customer details themselves are strictly read-only)
export const CUSTOMER_NOTES =
  globalForCustomerNotes.__pfCustomerNotes ??
  (globalForCustomerNotes.__pfCustomerNotes = new Map<string, string>());

/**
 * Saves a private administrative note for a customer.
 */
export async function setCustomerNote(
  customerId: string,
  note: string,
  actor: string,
  actorRole?: string
): Promise<{ success: boolean; note: string }> {
  const cleanId = customerId.trim().toLowerCase();
  CUSTOMER_NOTES.set(cleanId, note.trim());

  await writeAudit({
    actor,
    actorRole: actorRole || "SUPER_ADMIN",
    action: "customer.note_updated",
    entityType: "CUSTOMER",
    entityId: cleanId,
    after: { note: note.trim() },
  });

  return { success: true, note: note.trim() };
}

/**
 * Returns complete aggregated customer detail: profile, all orders, reviews, and private admin note.
 */
export async function getAllCustomerProfiles(): Promise<CustomerProfile[]> {
  const allOrders = Array.from(new Set(ORDER_STORE.values()));
  const baseProfiles = computeCustomerProfiles(allOrders);
  const byEmail = new Map<string, CustomerProfile>();
  for (const p of baseProfiles) {
    byEmail.set(p.customerEmail.toLowerCase(), p);
  }

  // Merge registered customers from DB and in-memory auth store
  const regUsers: Array<{
    id: string;
    email: string;
    name?: string | null;
    phone?: string | null;
    active?: boolean;
    createdAt?: Date | string;
    lastLogin?: Date | string | null;
  }> = [...listRegisteredCustomers()];

  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
      const dbUsers = await prisma.user.findMany({
        where: { role: "CUSTOMER" },
        select: {
          id: true,
          email: true,
          name: true,
          phone: true,
          active: true,
          createdAt: true,
          lastLogin: true,
        },
        orderBy: { createdAt: "desc" },
        take: 200,
      });
      for (const u of dbUsers) regUsers.push(u);
    }
  } catch {
    // Memory fallback
  }

  for (const u of regUsers) {
    const emailKey = u.email.toLowerCase().trim();
    const existing = byEmail.get(emailKey);
    const joinedAt = u.createdAt ? new Date(u.createdAt).toISOString() : undefined;
    const lastLogin = u.lastLogin ? new Date(u.lastLogin).toISOString() : null;
    if (existing) {
      existing.customerId = u.id || existing.customerId;
      existing.customerName = u.name || existing.customerName;
      existing.customerPhone = u.phone || existing.customerPhone;
      existing.emailVerified = u.active;
      existing.joinedAt = joinedAt || existing.joinedAt;
      existing.lastLogin = lastLogin ?? existing.lastLogin;
    } else {
      byEmail.set(emailKey, {
        customerId: u.id,
        customerName: u.name || emailKey.split("@")[0] || "Customer",
        customerEmail: emailKey,
        customerPhone: u.phone || "",
        companyName: "",
        city: "",
        orderCount: 0,
        totalSpendPaise: 0,
        lastOrderDate: joinedAt || new Date().toISOString(),
        emailVerified: u.active,
        joinedAt,
        lastLogin,
        orders: [],
      });
    }
  }

  return Array.from(byEmail.values()).sort(
    (a, b) => new Date(b.lastOrderDate).getTime() - new Date(a.lastOrderDate).getTime()
  );
}

export async function getCustomerDetail(customerId: string): Promise<{
  profile: CustomerProfile;
  orders: StoredOrderRecord[];
  reviews: StoredReview[];
  addresses: CustomerAddress[];
  recentChanges: CustomerEventRecord[];
  privateNote: string;
  totalSpentPaise: number;
} | null> {
  const cleanId = decodeURIComponent(customerId).trim().toLowerCase();
  const allOrders = Array.from(new Set(ORDER_STORE.values()));
  const profiles = await getAllCustomerProfiles();

  const profile = profiles.find(
    (p) =>
      p.customerId.toLowerCase() === cleanId ||
      p.customerEmail.toLowerCase() === cleanId
  );

  if (!profile) return null;

  // Filter orders for this customer
  const customerOrders = allOrders.filter((o) => {
    const addr = (o.address || {}) as Record<string, string>;
    const email = (o.customerEmail || addr.email || (typeof o.userId === "string" && o.userId.includes("@") ? o.userId : "")).toLowerCase();
    const phone = (o.customerPhone || addr.phone || "").replace(/\D/g, "");
    const profPhone = profile.customerPhone.replace(/\D/g, "");
    return (
      email === profile.customerEmail.toLowerCase() ||
      (o.userId && o.userId.toLowerCase() === profile.customerId.toLowerCase()) ||
      (phone && profPhone && phone === profPhone)
    );
  });

  // Fetch addresses
  let addresses: CustomerAddress[] = [];
  try {
    addresses = await getCustomerAddresses(profile.customerId);
  } catch { }

  // Fetch recent customer events (DB + in-memory merged)
  const memEvents = CUSTOMER_EVENTS.filter(
    (ev) =>
      ev.customerEmail.toLowerCase() === profile.customerEmail.toLowerCase() ||
      (ev.userId && ev.userId.toLowerCase() === profile.customerId.toLowerCase())
  );
  const eventsMap = new Map<string, CustomerEventRecord>();
  for (const ev of memEvents) eventsMap.set(ev.id, ev);
  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
      const dbEvents = await prisma.customerEvent.findMany({
        where: { userId: profile.customerId },
        orderBy: { createdAt: "desc" },
        take: 30,
      });
      for (const ev of dbEvents) {
        eventsMap.set(ev.id, {
          id: ev.id,
          userId: ev.userId,
          customerEmail: profile.customerEmail,
          type: ev.type as CustomerEventRecord["type"],
          summary: ev.message,
          metadata: (ev.metadata || undefined) as Record<string, unknown> | undefined,
          createdAt: ev.createdAt.toISOString(),
        });
      }
    }
  } catch { }
  const recentChanges = Array.from(eventsMap.values())
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 30);

  // Filter reviews for this customer
  const allReviews = Array.from(REVIEW_STORE.values());
  const orderNums = new Set(customerOrders.map((o) => o.orderNumber));
  const customerReviews = allReviews.filter(
    (r) =>
      (r.orderNumber && orderNums.has(r.orderNumber)) ||
      r.authorName.toLowerCase() === profile.customerName.toLowerCase()
  );

  const privateNote =
    CUSTOMER_NOTES.get(profile.customerId.toLowerCase()) ||
    CUSTOMER_NOTES.get(profile.customerEmail.toLowerCase()) ||
    "";

  return {
    profile,
    orders: customerOrders,
    reviews: customerReviews,
    addresses,
    recentChanges,
    privateNote,
    totalSpentPaise: profile.totalSpendPaise,
  };
}

/**
 * Exports customers list to CSV with safe formula injection escaping.
 */
export function exportCustomersCsv(profiles: CustomerProfile[]): string {
  const headers = [
    "Customer Name",
    "Email",
    "Phone",
    "Company",
    "City",
    "Total Orders",
    "Lifetime Spend (INR)",
    "Last Order Date",
  ];

  const rows = profiles.map((p) => [
    safeCsvCell(p.customerName),
    safeCsvCell(p.customerEmail),
    safeCsvCell(p.customerPhone),
    safeCsvCell(p.companyName),
    safeCsvCell(p.city),
    safeCsvCell(String(p.orderCount)),
    safeCsvCell((p.totalSpendPaise / 100).toFixed(2)),
    safeCsvCell(p.lastOrderDate),
  ]);

  return [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
}
