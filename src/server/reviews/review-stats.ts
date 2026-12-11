export interface StoredReview {
  id: string;
  productId: string;
  productTitle?: string;
  orderNumber?: string;
  orderId?: string;
  authorName: string;
  city?: string;
  variant?: string;
  quantity?: number;
  rating: number; // 1 to 5
  title: string;
  body: string;
  photoUrls: string[];
  status: "PENDING" | "APPROVED" | "REJECTED";
  verified: boolean;
  adminReply?: string;
  repliedAt?: string;
  adminRepliedBy?: string;
  createdAt: string;
  updatedAt: string;
}

const globalForReviews = globalThis as unknown as {
  __pfReviewStore?: Map<string, StoredReview>;
};

export const REVIEW_STORE =
  globalForReviews.__pfReviewStore ??
  (globalForReviews.__pfReviewStore = new Map<string, StoredReview>());

export function getApprovedReviewsForProduct(
  productId: string,
  productSlug?: string
): StoredReview[] {
  return Array.from(REVIEW_STORE.values()).filter(
    (r) =>
      r.status === "APPROVED" &&
      r.verified &&
      (r.productId === productId || (productSlug ? r.productId === productSlug : false))
  );
}

export function getAllApprovedReviews(): StoredReview[] {
  return Array.from(REVIEW_STORE.values()).filter(
    (r) => r.status === "APPROVED" && r.verified
  );
}

export function getProductReviewStats(
  productId: string,
  productSlug?: string
): { rating: number; reviewCount: number } {
  const approved = getApprovedReviewsForProduct(productId, productSlug);
  if (approved.length === 0) {
    return { rating: 0, reviewCount: 0 };
  }
  const sum = approved.reduce((acc, r) => acc + r.rating, 0);
  return {
    rating: Math.round((sum / approved.length) * 10) / 10,
    reviewCount: approved.length,
  };
}
