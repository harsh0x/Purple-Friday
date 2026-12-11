"use client";

import React, { useEffect, useState } from "react";
import { Star, ShieldCheck, MessageSquare } from "lucide-react";

interface GenuineReview {
  id: string;
  authorName: string;
  city?: string;
  variant?: string;
  quantity?: number;
  rating: number;
  title: string;
  body: string;
  photoUrls?: string[];
  verified: boolean;
  adminReply?: string;
  createdAt: string;
}

function formatReviewerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Verified Customer";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function ProductReviewsSection({
  productId,
  productName,
}: {
  productId: string;
  productName: string;
}) {
  const [reviews, setReviews] = useState<GenuineReview[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch(`/api/reviews?productId=${encodeURIComponent(productId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!ignore && Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        }
      } catch {
        // Ignore network errors
      } finally {
        if (!ignore) setLoaded(true);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [productId]);

  const totalReviews = reviews.length;
  const overallRating =
    totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

  return (
    <section className="border-t-2 border-ink bg-white py-16 px-4 md:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 border border-ink/20 bg-lilac/30 px-3 py-1 text-xs font-mono font-bold text-ink uppercase tracking-wider mb-3">
            <ShieldCheck className="h-3.5 w-3.5 text-violet" />
            Verified Purchase Reviews
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
            Customer Reviews
          </h2>
        </div>

        {totalReviews === 0 ? (
          <div className="border-2 border-ink bg-paper p-8 text-center shadow-[4px_4px_0_0_#15101F]">
            <p className="font-sans text-sm text-ink/75">
              {loaded
                ? "No reviews yet. Reviews open after your order is delivered."
                : "No reviews yet. Reviews open after your order is delivered."}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 p-6 border-2 border-ink bg-paper mb-10 shadow-[4px_4px_0_0_#15101F]">
              <div className="md:col-span-4 flex flex-col items-center justify-center text-center border-b md:border-b-0 md:border-r border-ink/15 pb-6 md:pb-0 md:pr-6">
                <span className="font-mono text-5xl font-black text-ink">
                  {overallRating.toFixed(1)}
                </span>
                <div className="flex items-center gap-1 text-violet my-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${i < Math.round(overallRating) ? "fill-violet text-violet" : "text-ink/20"}`}
                    />
                  ))}
                </div>
                <span className="font-mono text-xs text-ink/60">
                  Based on {totalReviews} verified {totalReviews === 1 ? "order" : "orders"} for {productName}
                </span>
              </div>

              <div className="md:col-span-8 flex flex-col justify-center space-y-2">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const count = reviews.filter((r) => r.rating === stars).length;
                  const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                  return (
                    <div key={stars} className="flex items-center gap-3 text-xs font-mono">
                      <span className="w-12 text-ink font-bold">{stars} Stars</span>
                      <div className="flex-1 h-3 bg-ink/10 rounded-full overflow-hidden border border-ink/20">
                        <div className="h-full bg-violet" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-8 text-ink/60 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="border-2 border-ink bg-paper p-6 shadow-[4px_4px_0_0_#15101F] flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-violet">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${i < rev.rating ? "fill-violet text-violet" : "text-ink/20"}`}
                          />
                        ))}
                      </div>
                      <span className="font-mono text-[10px] uppercase font-bold text-emerald-700 bg-spot-lime/40 px-2 py-0.5 rounded-full border border-ink/20 flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3" /> Verified purchase
                      </span>
                    </div>

                    {rev.title && (
                      <h3 className="font-display font-bold text-base text-ink">{rev.title}</h3>
                    )}
                    <p className="font-sans text-sm text-ink/80 leading-relaxed">{rev.body}</p>

                    {rev.photoUrls && rev.photoUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {rev.photoUrls.map((url, idx) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={idx}
                            src={url}
                            alt={`Customer photo ${idx + 1}`}
                            className="h-16 w-16 object-cover border border-ink/20 rounded-xs"
                          />
                        ))}
                      </div>
                    )}

                    {rev.adminReply && (
                      <div className="mt-3 p-3 bg-white border border-ink/20 rounded-xs text-xs space-y-1">
                        <div className="font-mono font-bold text-violet flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" />
                          Purple Friday Reply
                        </div>
                        <p className="font-sans text-ink/80">{rev.adminReply}</p>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-ink/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-ink/60">
                    <div>
                      <span className="font-bold text-ink">{formatReviewerName(rev.authorName)}</span>
                      {rev.city && <span> · {rev.city}</span>}
                      {(rev.variant || rev.quantity) && (
                        <span className="block text-[10px] text-ink/50">
                          {[rev.variant, rev.quantity ? `${rev.quantity} pcs` : ""].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </div>
                    <span>{new Date(rev.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
