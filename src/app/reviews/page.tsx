import React from "react";
import { Metadata } from "next";
import Link from "next/link";
import { Star, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";
import { getAllApprovedReviews } from "@/server/reviews/review-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Verified Customer Reviews | Purple Friday",
  description:
    "Read genuine verified-purchase reviews from customers whose Purple Friday orders have been delivered.",
};

function formatReviewerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Verified Customer";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export default function ReviewsPage() {
  const reviews = getAllApprovedReviews();

  return (
    <div className="bg-paper min-h-screen py-16 px-4 md:px-8">
      <div className="max-w-5xl mx-auto space-y-12">
        <div className="border-2 border-ink bg-white p-8 sm:p-12 shadow-stamp">
          <div className="inline-flex items-center gap-2 border border-ink/20 bg-spot-lime px-3 py-1 text-xs font-mono font-bold text-ink uppercase tracking-wider mb-4">
            <Sparkles className="h-4 w-4" />
            Verified Feedback
          </div>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-black text-ink tracking-tight">
            Customer Reviews
          </h1>
          <p className="mt-4 text-base font-sans text-ink/75 leading-relaxed max-w-2xl">
            Every review below comes exclusively from an approved, delivered Purple Friday order.
          </p>
        </div>

        {reviews.length === 0 ? (
          <div className="border-2 border-ink bg-white p-10 text-center shadow-card space-y-4">
            <p className="font-sans text-base text-ink/75">
              No reviews yet. Reviews open after your order is delivered.
            </p>
            <Link
              href="/collections/best-sellers"
              className="inline-flex items-center gap-2 border-2 border-ink bg-violet text-white font-mono text-xs font-bold uppercase tracking-wider px-5 py-3 shadow-[3px_3px_0_0_#15101F]"
            >
              Explore Merchandise <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="border-2 border-ink bg-white p-6 sm:p-7 shadow-card flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-violet">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-violet text-violet" />
                      ))}
                    </div>
                    <span className="font-mono text-[10px] uppercase font-bold text-emerald-700 bg-spot-lime/40 px-2 py-0.5 rounded-full border border-ink/20 flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" /> Verified purchase
                    </span>
                  </div>
                  {rev.title && <h2 className="font-display font-bold text-base text-ink">{rev.title}</h2>}
                  <p className="font-sans text-sm text-ink/80 leading-relaxed">{rev.body}</p>
                </div>

                <div className="pt-3 border-t border-ink/10 flex items-center justify-between text-xs font-mono text-ink/60">
                  <span>
                    <strong className="text-ink">{formatReviewerName(rev.authorName)}</strong>
                    {rev.city ? ` · ${rev.city}` : ""}
                  </span>
                  <span>
                    {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
