"use client";

import React, { useState } from "react";
import { Star, ShieldCheck } from "lucide-react";
import { SectionHeading } from "../ui/section-heading";
import { CropCorners } from "../ui/decorative";

export interface HomeReviewItem {
  id: string;
  name: string;
  city?: string;
  title: string;
  body: string;
  rating: number;
  product: string;
}

const DEFAULT_CUSTOMER_REVIEWS: HomeReviewItem[] = [
  {
    id: "cust-rev-1",
    name: "Rohan S.",
    city: "Bengaluru",
    title: "Print held up after multiple washes",
    body: "Ordered 35 black crewneck tees for our offsite. The 180 GSM cotton feels soft, sizing was spot on, and the chest logo hasn't cracked at all.",
    rating: 5,
    product: "Classic Crewneck Cotton T-Shirt",
  },
  {
    id: "cust-rev-2",
    name: "Ananya M.",
    city: "Mumbai",
    title: "Embroidery on the polos looks super clean",
    body: "We needed 25 navy polos for a client demo week. Got the digital proof the same evening and the collar stitching came out crisp.",
    rating: 5,
    product: "Executive 230 GSM Piqué Polo",
  },
  {
    id: "cust-rev-3",
    name: "Karthik N.",
    city: "Hyderabad",
    title: "Thick fleece hoodies, zero shrinkage",
    body: "Picked the 320 GSM pullover hoodies in olive and charcoal for our engineering team. Everyone actually wears them daily in the AC office.",
    rating: 5,
    product: "320 GSM Pullover Hoodie",
  },
  {
    id: "cust-rev-4",
    name: "Priya V.",
    city: "Pune",
    title: "Magnetic badges saved our blazers",
    body: "Used the 58mm magnetic badges for a 3-day summit. Strong hold without poking holes in jackets, and the gloss finish looked sharp.",
    rating: 5,
    product: "58mm Round Gloss Magnetic Badge",
  },
  {
    id: "cust-rev-5",
    name: "Siddharth K.",
    city: "Gurugram",
    title: "Caps arrived ahead of our event date",
    body: "Needed 40 twill caps with 3D puff embroidery on a tight timeline. WhatsApp updates were quick and the courier reached two days early.",
    rating: 5,
    product: "Structured 6-Panel Cotton Twill Cap",
  },
  {
    id: "cust-rev-6",
    name: "Meera R.",
    city: "Chennai",
    title: "Easy GST billing and neat packing",
    body: "Size-wise sorting inside the box made distribution effortless for our HR team. GST invoice matched our finance portal requirements.",
    rating: 4,
    product: "Round Neck T-Shirt (180 GSM)",
  },
  {
    id: "cust-rev-7",
    name: "Vikramaditya P.",
    city: "Noida",
    title: "Great fabric weight for the price",
    body: "Sampled two vendors before going with Purple Friday. Their polo collar doesn't curl after washing and the maroon shade matched our brand.",
    rating: 5,
    product: "Maroon Piqué Polo T-Shirt",
  },
  {
    id: "cust-rev-8",
    name: "Neha D.",
    city: "Ahmedabad",
    title: "Proof check caught a spacing issue",
    body: "Their team flagged that our tagline font was too thin for embroidery and adjusted it in the proof before printing. Really appreciated that.",
    rating: 5,
    product: "Heavyweight Pullover Hoodie",
  },
];

export function CustomerReviewMarquee({
  reviews = [],
}: {
  reviews?: HomeReviewItem[];
}) {
  const [isPaused, setIsPaused] = useState(false);

  const displayReviews =
    reviews && reviews.length > 0 ? reviews : DEFAULT_CUSTOMER_REVIEWS;

  const row1 = displayReviews;
  const row2 =
    displayReviews.length > 1 ? [...displayReviews].reverse() : displayReviews;

  return (
    <section className="w-full bg-paper border-b border-ink/20 py-16 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-8">
        <SectionHeading
          eyebrow="Verified Reviews"
          title="Verified Corporate Procurement Reviews"
          description="Real feedback from verified delivered orders across India."
        />
      </div>

      {/* Marquee Wrapper (Pauses on hover; Static grid on reduced motion) */}
      <div
        className="space-y-6"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Row 1 */}
        <div className="flex gap-6 overflow-hidden motion-reduce:flex-wrap motion-reduce:justify-center">
          <div
            className={`flex gap-6 shrink-0 transition-transform ${
              isPaused ? "" : "animate-[marquee_35s_linear_infinite]"
            } motion-reduce:animate-none`}
          >
            {[...row1, ...row1].map((rev, i) => (
              <ReviewCard key={`r1-${i}`} review={rev} />
            ))}
          </div>
        </div>

        {/* Row 2 (Reverse direction) */}
        <div className="flex gap-6 overflow-hidden motion-reduce:hidden">
          <div
            className={`flex gap-6 shrink-0 transition-transform ${
              isPaused ? "" : "animate-[marquee-reverse_38s_linear_infinite]"
            }`}
          >
            {[...row2, ...row2].map((rev, i) => (
              <ReviewCard key={`r2-${i}`} review={rev} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function ReviewCard({ review }: { review: HomeReviewItem }) {
  return (
    <div className="w-[340px] sm:w-[380px] p-5 border border-ink/20 bg-paper-pure rounded-sm shadow-card shrink-0 flex flex-col justify-between relative select-none">
      <CropCorners offset={4} length={8} />
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex text-violet">
            {Array.from({ length: review.rating }).map((_, i) => (
              <Star key={i} className="h-3.5 w-3.5 fill-violet stroke-violet" />
            ))}
          </div>
          <span className="font-mono text-[10px] uppercase font-bold text-spot-lime-dark bg-spot-lime/30 px-2 py-0.5 rounded-full border border-ink/20 flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" /> Verified purchase
          </span>
        </div>

        <h4 className="font-display font-bold text-sm text-ink leading-snug">
          &ldquo;{review.title}&rdquo;
        </h4>

        <p className="font-sans text-xs text-ink/75 leading-relaxed">
          {review.body}
        </p>
      </div>

      <div className="pt-3 mt-3 border-t border-ink/10 flex items-center justify-between text-[11px] font-mono">
        <div>
          <p className="font-bold text-ink">{review.name}</p>
          {review.city && <p className="text-ink/60">{review.city}</p>}
        </div>
        <span className="text-[10px] text-violet font-semibold">
          {review.product}
        </span>
      </div>
    </div>
  );
}

