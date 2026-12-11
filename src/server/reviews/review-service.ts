import crypto from "crypto";
import { getReviewSettings } from "@/lib/admin/app-settings";
import { createNotification } from "@/lib/admin/notifications";
import { writeAudit } from "@/lib/admin/audit";
import { IN_MEMORY_PRODUCTS } from "@/server/products/product-service";

async function safeRevalidateTag(tag: string) {
  try {
    const { revalidateTag } = await import("next/cache");
    revalidateTag(tag);
  } catch { }
}

import {
  REVIEW_STORE,
  StoredReview,
  getApprovedReviewsForProduct,
  getAllApprovedReviews,
  getProductReviewStats,
} from "./review-stats";

export type { StoredReview };
export {
  REVIEW_STORE,
  getApprovedReviewsForProduct,
  getAllApprovedReviews,
  getProductReviewStats,
};

// In-memory token registry
export const REVIEW_TOKEN_MAP = new Map<string, { orderNumber: string; productId: string; expiresAt: number }>();

/**
 * Generates a secure single-use review invitation token for an order.
 */
export function generateReviewInviteToken(orderNumber: string, productId: string): string {
  const token = `rev_${crypto.randomBytes(24).toString("hex")}`;
  const expiresAt = Date.now() + 30 * 24 * 3600 * 1000; // 30 days valid
  REVIEW_TOKEN_MAP.set(token, { orderNumber, productId, expiresAt });
  return token;
}

export function validateReviewInviteToken(token: string): { orderNumber: string; productId: string } | null {
  const record = REVIEW_TOKEN_MAP.get(token);
  if (!record) return null;
  if (Date.now() > record.expiresAt) {
    REVIEW_TOKEN_MAP.delete(token);
    return null;
  }
  return { orderNumber: record.orderNumber, productId: record.productId };
}

/**
 * Checks all DELIVERED orders that reached delivery >= 3 days ago and queues review invitations.
 */
export async function triggerScheduledReviewRequests(): Promise<{ requestsSent: number }> {
  const { ORDER_STORE } = await import("@/server/orders/state-machine");
  const settings = await getReviewSettings();
  const delayMs = (settings.reviewRequestDelayDays || 3) * 24 * 3600 * 1000;
  const now = Date.now();
  let requestsSent = 0;

  for (const order of new Set(ORDER_STORE.values())) {
    if (order.status !== "DELIVERED") continue;

    const deliveredEvent = (order.events || []).find((e) => e.status === "DELIVERED");
    const deliveredTime = deliveredEvent ? new Date(deliveredEvent.createdAt).getTime() : new Date(order.updatedAt).getTime();

    // Check if >= delay (3 days) has passed
    if (now - deliveredTime >= delayMs) {
      const alreadyRequested = (order.events || []).some((e) => e.type === "REVIEW_REQUESTED");
      if (!alreadyRequested) {
        const firstItem = (order.items || [])[0];
        const productId = firstItem ? firstItem.productId : "general";
        const inviteToken = generateReviewInviteToken(order.orderNumber, productId);

        if (!order.events) order.events = [];
        order.events.push({
          id: `evt_rev_req_${Date.now()}`,
          type: "REVIEW_REQUESTED",
          status: order.status,
          actor: "system@scheduler",
          actorRole: "SYSTEM",
          message: `Automated review invitation queued for delivery after 3 days. Token link generated.`,
          createdAt: new Date().toISOString(),
        });

        await createNotification({
          userOrRole: order.userId || "role:CUSTOMER",
          title: `How is your merchandise from Order #${order.orderNumber}?`,
          body: `Share your review and photo of your custom merchandise to earn exclusive corporate perks.`,
          link: `/review/${inviteToken}`,
        });

        requestsSent++;
      }
    }
  }

  return { requestsSent };
}

/**
 * Ingests a customer review.
 */
export async function submitCustomerReview(params: {
  productId: string;
  orderNumber?: string;
  authorName: string;
  rating: number; // 1 to 5
  title: string;
  body: string;
  photoUrls?: string[];
}): Promise<{ review: StoredReview }> {
  const reviewSettings = await getReviewSettings();
  const reviewId = `rev_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  const isPositive = params.rating >= 4;
  let status: "PENDING" | "APPROVED" | "REJECTED" = "PENDING";

  if (isPositive) {
    status = reviewSettings.autoApprovePositiveReviews ? "APPROVED" : "PENDING";
  } else {
    status = "PENDING"; // Quarantined for moderation
  }

  const review: StoredReview = {
    id: reviewId,
    productId: params.productId,
    orderNumber: params.orderNumber,
    authorName: params.authorName,
    rating: params.rating,
    title: params.title,
    body: params.body,
    photoUrls: params.photoUrls || [],
    status,
    verified: Boolean(params.orderNumber),
    createdAt: now,
    updatedAt: now,
  };

  REVIEW_STORE.set(reviewId, review);

  return { review };
}

/**
 * Recalculates product rating average and count based strictly on APPROVED reviews.
 * Updates in-memory catalogue and revalidates cache tags.
 */
export async function recalculateProductRating(productId: string): Promise<{ average: number; count: number }> {
  const approved = Array.from(REVIEW_STORE.values()).filter(
    (r) => (r.productId === productId || r.productTitle === productId) && r.status === "APPROVED"
  );
  const count = approved.length;
  const average =
    count > 0 ? Math.round((approved.reduce((acc, r) => acc + r.rating, 0) / count) * 10) / 10 : 0;

  for (const [key, prod] of IN_MEMORY_PRODUCTS.entries()) {
    if (prod.id === productId || prod.slug === productId || key === productId) {
      prod.rating = average;
      prod.reviewCount = count;
      prod.updatedAt = new Date().toISOString();
    }
  }

  try {
    safeRevalidateTag("catalogue");
    safeRevalidateTag("products");
  } catch {
    // Outside request context in tests
  }

  return { average, count };
}

/**
 * Staff moderation of customer reviews.
 */
export async function moderateReview(params: {
  reviewId: string;
  action: "APPROVE" | "REJECT";
  actor: string;
  actorRole: string;
}): Promise<StoredReview> {
  const review = REVIEW_STORE.get(params.reviewId);
  if (!review) {
    throw new Error(`Review ${params.reviewId} not found.`);
  }

  const previousStatus = review.status;
  review.status = params.action === "APPROVE" ? "APPROVED" : "REJECTED";
  review.updatedAt = new Date().toISOString();

  await recalculateProductRating(review.productId);

  await writeAudit({
    actor: params.actor,
    actorRole: params.actorRole,
    action: "reviews.moderated",
    entityType: "REVIEW",
    entityId: review.id,
    before: { status: previousStatus },
    after: { status: review.status },
  });

  return review;
}

/**
 * Staff public reply under customer review (shown publicly on storefront).
 */
export async function replyToReview(params: {
  reviewId: string;
  replyText: string;
  actor: string;
  actorRole?: string;
}): Promise<StoredReview> {
  const review = REVIEW_STORE.get(params.reviewId);
  if (!review) throw new Error(`Review ${params.reviewId} not found.`);

  review.adminReply = params.replyText.trim();
  review.repliedAt = new Date().toISOString();
  review.adminRepliedBy = params.actor;
  review.updatedAt = new Date().toISOString();

  await writeAudit({
    actor: params.actor,
    actorRole: params.actorRole || "SUPER_ADMIN",
    action: "reviews.replied",
    entityType: "REVIEW",
    entityId: review.id,
    after: { adminReply: review.adminReply },
  });

  return review;
}

/**
 * Staff deletion of review with confirmation and recalculation.
 */
export async function deleteReview(params: {
  reviewId: string;
  actor: string;
  actorRole?: string;
}): Promise<boolean> {
  const review = REVIEW_STORE.get(params.reviewId);
  if (!review) throw new Error(`Review ${params.reviewId} not found.`);

  const productId = review.productId;
  REVIEW_STORE.delete(params.reviewId);

  await recalculateProductRating(productId);

  await writeAudit({
    actor: params.actor,
    actorRole: params.actorRole || "SUPER_ADMIN",
    action: "reviews.deleted",
    entityType: "REVIEW",
    entityId: params.reviewId,
  });

  return true;
}

/**
 * Bulk approve multiple reviews.
 */
export async function bulkApproveReviews(params: {
  reviewIds: string[];
  actor: string;
  actorRole?: string;
}): Promise<{ approvedCount: number }> {
  let count = 0;
  const affectedProducts = new Set<string>();

  for (const id of params.reviewIds) {
    const rev = REVIEW_STORE.get(id);
    if (rev) {
      rev.status = "APPROVED";
      rev.updatedAt = new Date().toISOString();
      affectedProducts.add(rev.productId);
      count++;
    }
  }

  for (const pid of affectedProducts) {
    await recalculateProductRating(pid);
  }

  await writeAudit({
    actor: params.actor,
    actorRole: params.actorRole || "SUPER_ADMIN",
    action: "reviews.bulk_approved",
    entityType: "REVIEW",
    entityId: params.reviewIds.join(","),
    after: { approvedCount: count },
  });

  return { approvedCount: count };
}
