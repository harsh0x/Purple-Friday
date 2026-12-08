"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Heart, Plus } from "lucide-react";
import { ProductMockup } from "../mockup/ProductMockup";
import { Rating } from "../ui/rating";
import { CropCorners } from "../ui/decorative";
import { useWishlist } from "@/hooks/useWishlist";
import { formatINR, calculateDiscountPercent } from "@/lib/utils";
import { getMerchPhotoMeta, isRealMerchPhoto } from "@/lib/merch-photos";
import { QuickViewSheet } from "./QuickViewSheet";

export interface ProductCardData {
  id: string;
  slug: string;
  name: string;
  shortName?: string;
  description?: string;
  basePrice: number;
  mrp: number;
  minQty: number;
  qtyStep?: number;
  rating?: number;
  reviewCount?: number;
  badges?: string[];
  template: string;
  audience?: "TEAM" | "GIFTING" | "BOTH";
  color?: string;
  colors?: Array<{ name: string; hex: string; images?: string[] }>;
}

export function ProductCard({
  product,
  activeColorFilter,
}: {
  product: ProductCardData;
  activeColorFilter?: string;
}) {
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const { isInWishlist, toggleWishlist } = useWishlist();

  useEffect(() => {
    if (!activeColorFilter || activeColorFilter === "all" || !product.colors?.length) {
      setSelectedColorIdx(0);
      return;
    }
    const idx = product.colors.findIndex((c) =>
      c.name.toLowerCase().includes(activeColorFilter.toLowerCase())
    );
    if (idx !== -1) setSelectedColorIdx(idx);
  }, [activeColorFilter, product.colors]);

  const isFavorited = isInWishlist(product.slug);
  const discountPercent = calculateDiscountPercent(product.mrp, product.basePrice);
  const activeColor = product.colors?.[selectedColorIdx] || product.colors?.[0];
  const activeImage = activeColor?.images?.[0];
  const hasRealPhoto = isRealMerchPhoto(activeImage);
  const photoMeta = getMerchPhotoMeta(activeImage);
  const productUrl = activeColor
    ? `/product/${product.slug}?color=${encodeURIComponent(activeColor.name)}`
    : `/product/${product.slug}`;

  return (
      <>
      <div
        className="group p-4 border border-ink/20 bg-paper-pure rounded-sm hover:border-ink hover:shadow-card hover:-translate-y-1 transition-all duration-300 relative flex flex-col justify-between"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <CropCorners offset={4} length={8} />

        {/* Top Flags: Min Qty & Wishlist Button */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink bg-paper px-2 py-0.5 rounded-full border border-ink/20">
              Min. {product.minQty} pcs
            </span>

            {discountPercent > 0 && (
              <span className="font-mono text-[10px] font-bold uppercase text-ink bg-spot-lime px-2 py-0.5 rounded-full border border-ink/30">
                Save {discountPercent}%
              </span>
            )}

            <button
              type="button"
              onClick={() => toggleWishlist(product.slug)}
              className={`p-1.5 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-violet ${isFavorited ? "text-violet fill-violet" : "text-ink/40 hover:text-violet"
                }`}
              aria-label={isFavorited ? "Remove from wishlist" : "Save to wishlist"}
            >
              <Heart className={`h-4 w-4 ${isFavorited ? "fill-violet stroke-violet" : ""}`} />
            </button>
          </div>

          {/* Product Image Container */}
            <Link href={productUrl} className="block">
              <div
                className={`aspect-[4/5] w-full flex items-center justify-center rounded-xs mb-2.5 overflow-hidden relative ${photoMeta?.isLifestyle ? "p-0" : "p-3"} ${!photoMeta || photoMeta.isNearWhite ? "bg-paper" : ""}`}
                style={photoMeta && !photoMeta.isNearWhite ? { backgroundColor: photoMeta.bgColor } : undefined}
              >
                {hasRealPhoto && activeImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeImage}
                    alt={`${product.name}${activeColor ? ` - ${activeColor.name}` : ""}`}
                    className={
                      photoMeta?.isLifestyle
                        ? "w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        : `max-h-full max-w-full object-contain ${photoMeta?.isNearWhite ? "mix-blend-multiply" : ""} drop-shadow-sm transition-transform duration-300 group-hover:scale-105`
                    }
                    loading="lazy"
                  />
                ) : (
                  <ProductMockup
                    slug={product.slug}
                    template={product.template}
                    color={activeColor?.hex || product.color}
                    view={isHovered ? "back" : "front"}
                    size="card"
                    className="max-h-full max-w-full drop-shadow-sm transition-transform duration-300 group-hover:scale-105"
                  />
                )}
              </div>
            </Link>

            {/* Interactive Colour Swatches */}
            {product.colors && product.colors.length > 1 && (
              <div className="flex items-center flex-wrap gap-1.5 mb-2" aria-label="Available colours">
                {product.colors.slice(0, 9).map((c, idx) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColorIdx(idx)}
                    title={c.name}
                    aria-label={`Select ${c.name}`}
                    aria-pressed={selectedColorIdx === idx}
                    className={`w-4 h-4 rounded-full border transition-transform ${selectedColorIdx === idx
                      ? "border-ink ring-2 ring-violet ring-offset-1 scale-110"
                      : "border-ink/30 hover:scale-110"
                      }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            )}

            {/* Rating */}
            <div className="mb-1.5">
              <Rating
                score={product.rating || 4.9}
                totalReviews={product.reviewCount || 48}
                size="sm"
              />
            </div>

            {/* Product Name */}
              <Link href={productUrl}>
                <h3 className="font-display font-bold text-sm text-ink line-clamp-2 hover:text-violet transition-colors">
                  {product.name}
                </h3>
              </Link>
            </div>

            {/* Bottom Price Block & Quick Add Button */}
            <div className="pt-3 mt-3 border-t border-ink/10 flex items-end justify-between">
              <div className="font-mono">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[10px] text-ink/50 uppercase">From</span>
                  <span className="font-bold text-base text-ink tracking-tight">
                    {formatINR(product.basePrice)}
                  </span>
                  <span className="text-xs text-ink/40 line-through">
                    {formatINR(product.mrp)}
                  </span>
                </div>
                <span className="text-[10px] text-ink/60 lowercase block">
                  /pc for {product.minQty} pcs
                </span>
              </div>

              {/* Circular Quick Add Button */}
              <button
                type="button"
                onClick={() => setQuickViewOpen(true)}
                className="h-10 w-10 rounded-full border border-ink bg-paper text-ink flex items-center justify-center hover:bg-violet hover:text-white hover:border-violet shadow-stamp-sm hover:shadow-stamp active:scale-95 transition-all shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet"
                title="Quick Order"
                aria-label={`Quick View ${product.name}`}
              >
                <Plus className="h-5 w-5 stroke-[2.5]" />
              </button>
            </div>
        </div>

        {/* Quick View Bottom Sheet */}
        <QuickViewSheet
          product={product}
          isOpen={quickViewOpen}
          onClose={() => setQuickViewOpen(false)}
        />
      </>
      );
  }

