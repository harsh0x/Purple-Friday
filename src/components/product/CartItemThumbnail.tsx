"use client";

import React from "react";
import { ProductMockup } from "@/components/mockup/ProductMockup";
import { getMerchPhotoMeta, isRealMerchPhoto } from "@/lib/merch-photos";
import { CATALOGUE_SEED_PRODUCTS } from "@/server/products/catalogue-seed-data";

export interface CartThumbnailItem {
  image?: string;
  slug?: string;
  productId?: string;
  template?: string;
  name?: string;
  options?: Record<string, string>;
}

/**
 * Resolves the best product image URL for a cart/quick-view item, falling back
 * to the static catalogue seed data for items persisted without an image field.
 */
export function resolveProductThumbnailSrc(item: CartThumbnailItem): string | undefined {
  if (item.image) return item.image;

  const key = item.slug || item.productId;
  if (!key) return undefined;

  const product = CATALOGUE_SEED_PRODUCTS.find(
    (p) => p.slug === key || p.id === key
  );
  if (!product) return undefined;

  const targetColour = item.options?.Colour?.toLowerCase();
  if (targetColour && product.colors?.length) {
    const matchedColor = product.colors.find(
      (c) => c.name.toLowerCase() === targetColour
    );
    if (matchedColor?.images?.[0]) {
      return matchedColor.images[0];
    }
  }

  return product.colors?.[0]?.images?.[0];
}

export function CartItemThumbnail({
  item,
  className = "h-20 w-20 p-1.5 bg-paper rounded-xs shrink-0 flex items-center justify-center border border-ink/10 overflow-hidden",
}: {
  item: CartThumbnailItem;
  className?: string;
}) {
  const resolvedSrc = resolveProductThumbnailSrc(item);
  const meta = getMerchPhotoMeta(resolvedSrc);
  const isReal = isRealMerchPhoto(resolvedSrc);
  const displaySrc = meta?.thumb || resolvedSrc;

  if (displaySrc && (isReal || displaySrc.startsWith("/"))) {
    return (
      <div
        className={className}
        style={
          meta && !meta.isNearWhite
            ? { backgroundColor: meta.bgColor }
            : undefined
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={displaySrc}
          alt={item.name || item.slug || "Product"}
          className={`max-h-full max-w-full object-contain ${
            meta?.isNearWhite ? "mix-blend-multiply" : ""
          }`}
        />
      </div>
    );
  }

  return (
    <div className={className}>
      <ProductMockup
        template={item.template || "tee"}
        className="max-h-full max-w-full"
      />
    </div>
  );
}
