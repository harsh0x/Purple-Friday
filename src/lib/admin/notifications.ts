import crypto from "crypto";
import prisma from "../prisma";

export type NotificationAudience = "ADMIN" | "CUSTOMER";

export interface NotificationItem {
  id: string;
  audience: NotificationAudience;
  userId?: string | null;
  userOrRole: string; // "role:SUPER_ADMIN", "role:GRAPHIC_DESIGNER", or user ID
  category?: string | null; // "order" | "message" | "security" | "admin"
  orderNumber?: string | null;
  title: string;
  body: string;
  link?: string | null;
  readTime?: string | null;
  createdAt: string;
}

const globalForNotifs = globalThis as unknown as {
  __pfNotificationsStore?: NotificationItem[];
};

export const NOTIFICATIONS_STORE: NotificationItem[] =
  globalForNotifs.__pfNotificationsStore ??
  (globalForNotifs.__pfNotificationsStore = [
    {
      id: "notif_seed_welcome",
      audience: "ADMIN",
      userId: null,
      userOrRole: "role:SUPER_ADMIN",
      category: "admin",
      orderNumber: null,
      title: "Admin System Initialized",
      body: "Purple Friday Admin Control Room Part 1 is active. Security rules & RBAC ready.",
      link: "/admin/settings",
      readTime: null,
      createdAt: new Date().toISOString(),
    },
  ]);

export async function createNotification(params: {
  audience?: NotificationAudience;
  userId?: string | null;
  userOrRole: string;
  category?: string | null;
  orderNumber?: string | null;
  title: string;
  body: string;
  link?: string;
}): Promise<NotificationItem> {
  const now = new Date();
  const id = `notif_${now.getTime()}_${crypto.randomBytes(3).toString("hex")}`;
  const inferredAudience: NotificationAudience =
    params.audience ||
    (params.userOrRole.startsWith("role:ADMIN") ||
    params.userOrRole.startsWith("role:SUPER_ADMIN") ||
    params.userOrRole.startsWith("role:STAFF") ||
    params.userOrRole.startsWith("role:GRAPHIC_DESIGNER") ||
    params.userOrRole.startsWith("role:OPS_MANAGER") ||
    params.userOrRole.toLowerCase().startsWith("admin@")
      ? "ADMIN"
      : "CUSTOMER");

  const record: NotificationItem = {
    id,
    audience: inferredAudience,
    userId: params.userId ?? (inferredAudience === "CUSTOMER" && !params.userOrRole.startsWith("role:") && !params.userOrRole.includes("@") ? params.userOrRole : null),
    userOrRole: params.userOrRole,
    category: params.category || (inferredAudience === "ADMIN" ? "admin" : "order"),
    orderNumber: params.orderNumber || null,
    title: params.title,
    body: params.body,
    link: params.link || null,
    readTime: null,
    createdAt: now.toISOString(),
  };

  NOTIFICATIONS_STORE.unshift(record);
  if (NOTIFICATIONS_STORE.length > 200) {
    NOTIFICATIONS_STORE.pop();
  }

  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
      await prisma.notification.create({
        data: {
          id: record.id,
          audience: record.audience,
          userId: record.userId,
          userOrRole: record.userOrRole,
          category: record.category,
          orderNumber: record.orderNumber,
          title: record.title,
          body: record.body,
          link: record.link,
          createdAt: now,
        },
      });
    }
  } catch {
    // Memory fallback
  }

  return record;
}

export async function getNotificationsForUserOrRole(
  identifiers: string[],
  after?: string | null,
  options?: { audience?: NotificationAudience; userId?: string }
): Promise<NotificationItem[]> {
  const targetAudience = options?.audience;
  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
      const whereClause: Record<string, unknown> =
        targetAudience === "CUSTOMER" && options?.userId
          ? {
              audience: "CUSTOMER",
              OR: [
                { userId: options.userId },
                ...(identifiers.length > 0 ? [{ userOrRole: { in: identifiers } }] : []),
              ],
            }
          : targetAudience
            ? { audience: targetAudience, userOrRole: { in: identifiers } }
            : { userOrRole: { in: identifiers } };

      const rows = await prisma.notification.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        take: 50,
      });

      if (rows.length > 0) {
        const mapped: NotificationItem[] = rows.map((r) => ({
          id: r.id,
          audience: (r.audience === "CUSTOMER" ? "CUSTOMER" : "ADMIN") as NotificationAudience,
          userId: r.userId,
          userOrRole: r.userOrRole,
          category: r.category,
          orderNumber: r.orderNumber,
          title: r.title,
          body: r.body,
          link: r.link,
          readTime: r.readTime ? r.readTime.toISOString() : null,
          createdAt: r.createdAt.toISOString(),
        }));

        if (after) {
          const idx = mapped.findIndex((n) => n.id === after);
          if (idx > 0) return mapped.slice(0, idx);
          if (idx === 0) return [];
        }
        return mapped;
      }
    }
  } catch {
    // Fallback to memory
  }

  const all = NOTIFICATIONS_STORE.filter((n) => {
    if (targetAudience && n.audience !== targetAudience) return false;
    if (targetAudience === "CUSTOMER" && options?.userId) {
      return n.userId === options.userId || identifiers.includes(n.userOrRole);
    }
    return identifiers.includes(n.userOrRole);
  });
  if (after) {
    const idx = all.findIndex((n) => n.id === after);
    if (idx > 0) return all.slice(0, idx);
    if (idx === 0) return [];
  }
  return all.slice(0, 50);
}

export async function getCustomerNotifications(
  userId: string,
  userEmail?: string | null
): Promise<NotificationItem[]> {
  const identifiers = [userId];
  if (userEmail) identifiers.push(userEmail.toLowerCase().trim());
  return getNotificationsForUserOrRole(identifiers, null, {
    audience: "CUSTOMER",
    userId,
  });
}

export async function markCustomerNotificationAsRead(
  id: string,
  userId: string,
  userEmail?: string | null
): Promise<boolean> {
  const now = new Date();
  const identifiers = [userId];
  if (userEmail) identifiers.push(userEmail.toLowerCase().trim());

  let updated = false;
  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
      const res = await prisma.notification.updateMany({
        where: {
          id,
          audience: "CUSTOMER",
          OR: [{ userId }, { userOrRole: { in: identifiers } }],
        },
        data: { readTime: now },
      });
      updated = res.count > 0;
    }
  } catch {
    // Memory fallback
  }

  const inMem = NOTIFICATIONS_STORE.find(
    (n) =>
      n.id === id &&
      n.audience === "CUSTOMER" &&
      (n.userId === userId || identifiers.includes(n.userOrRole))
  );
  if (inMem) {
    inMem.readTime = now.toISOString();
    updated = true;
  }
  return updated;
}

export async function markNotificationAsRead(id: string): Promise<void> {
  const now = new Date();

  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
      await prisma.notification.update({
        where: { id },
        data: { readTime: now },
      });
    }
  } catch {
    // Memory fallback
  }

  const inMem = NOTIFICATIONS_STORE.find((n) => n.id === id);
  if (inMem) {
    inMem.readTime = now.toISOString();
  }
}

export async function markAllNotificationsAsRead(identifiers: string[]): Promise<void> {
  const now = new Date();

  try {
    if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes("dummy")) {
      await prisma.notification.updateMany({
        where: {
          userOrRole: { in: identifiers },
          readTime: null,
        },
        data: { readTime: now },
      });
    }
  } catch {
    // Memory fallback
  }

  for (const n of NOTIFICATIONS_STORE) {
    if (identifiers.includes(n.userOrRole) && !n.readTime) {
      n.readTime = now.toISOString();
    }
  }
}
