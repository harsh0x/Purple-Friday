"use client";

import React from "react";
import { ShoppingCart, Zap } from "lucide-react";
import { formatINR } from "@/lib/utils";

interface StickyMobileBarProps {
  productName: string;
  unitPrice: number;
  quantity: number;
  onAddToCart: () => void;
  onBuyNow: () => void;
}

export function StickyMobileBar({
  productName,
  unitPrice,
  quantity,
  onAddToCart,
  onBuyNow,
}: StickyMobileBarProps) {
  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t-2 border-ink bg-white/95 backdrop-blur-md px-4 py-3 shadow-[0_-4px_10px_rgba(0,0,0,0.08)]">
      <div className="flex items-center justify-between gap-2 max-w-md mx-auto">
        <div className="flex flex-col min-w-0">
          <span className="font-display text-xs font-bold text-ink truncate">
            {productName}
          </span>
          <div className="flex items-baseline gap-1.5 font-mono text-xs">
            <span className="font-black text-ink text-sm">
              {formatINR(unitPrice)}
            </span>
            <span className="text-[10px] text-ink/60">/pc</span>
            <span className="text-[10px] text-violet font-semibold">({quantity} pcs)</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onAddToCart}
            className="inline-flex items-center gap-1 border-2 border-ink bg-white text-ink font-mono text-xs font-bold uppercase px-3 py-2 shadow-[2px_2px_0_0_#15101F]"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>Cart</span>
          </button>
          <button
            type="button"
            onClick={onBuyNow}
            className="inline-flex items-center gap-1 border-2 border-ink bg-violet text-white font-mono text-xs font-bold uppercase px-3.5 py-2 shadow-[2px_2px_0_0_#15101F]"
          >
            <Zap className="h-3.5 w-3.5 text-spot-lime" />
            <span>Buy Now</span>
          </button>
        </div>
      </div>
    </div>
  );
}
