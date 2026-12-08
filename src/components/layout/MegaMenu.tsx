"use client";

import React from "react";
import Link from "next/link";
import { ProductMockup } from "../mockup/ProductMockup";
import { CropCorners } from "../ui/decorative";
import { ArrowRight, Sparkles } from "lucide-react";

export interface NavCategoryItem {
  name: string;
  slug: string;
  href: string;
  description: string;
  products: Array<{
    name: string;
    slug: string;
    href?: string;
    image?: string;
    price: string;
    template: string;
    color?: string;
  }>;
}

export const NAV_CATEGORIES: NavCategoryItem[] = [
  {
    name: "Badges",
    slug: "magnetic-badges",
    href: "/category/magnetic-badges",
    description: "Dual-neodymium magnetic fastener lapel pins and conference badges. Zero clothing damage.",
    products: [
      { name: "58mm Round Gloss Badge", slug: "round-gloss-badge-58mm", image: "/products/badges/magnetic/circle-front-160.webp", price: "From ₹42", template: "badge", color: "#F5F0E8" },
      { name: "Executive Rectangle Name Badge", slug: "matte-rectangle-name-badge", image: "/products/badges/magnetic/rect-front-160.webp", price: "From ₹95", template: "badge", color: "#DDD4E6" },
      { name: "Die-Cast Enamel Lapel Pin", slug: "metallic-gold-lapel-badge", image: "/products/badges/magnetic/contour-front-160.webp", price: "From ₹120", template: "badge", color: "#6A2CFF" },
    ],
  },
  {
    name: "T-Shirts",
    slug: "t-shirts",
    href: "/category/t-shirts",
    description: "Polo & Round Neck custom t-shirts in 180–260 GSM bio-washed cotton and piqué knit.",
    products: [
      { name: "Round Neck T-Shirts", slug: "classic-crewneck-tshirt", href: "/product/classic-crewneck-tshirt", image: "/products/tshirts/round-neck/black-front-160.webp", price: "From ₹165", template: "tee", color: "#15101F" },
      { name: "Polo T-Shirts", slug: "executive-pique-polo", href: "/product/executive-pique-polo", image: "/products/tshirts/polo/black-front-160.webp", price: "From ₹260", template: "polo", color: "#15101F" },
    ],
  },
  {
    name: "Hoodies",
    slug: "hoodies",
    href: "/category/hoodies",
    description: "320 GSM brushed heavy fleece hoodies and crewneck sweatshirts with Japanese Tajima embroidery.",
    products: [
      { name: "320 GSM Pullover Hoodie — Black", slug: "classic-pullover-hoodie", href: "/product/classic-pullover-hoodie?colour=Obsidian%20Black", image: "/products/hoodies/pullover/obsidian-black-front-160.webp", price: "From ₹495", template: "hoodie", color: "#15101F" },
      { name: "320 GSM Pullover Hoodie — Navy", slug: "classic-pullover-hoodie", href: "/product/classic-pullover-hoodie?colour=Navy%20Blue", image: "/products/hoodies/pullover/navy-blue-front-160.webp", price: "From ₹495", template: "hoodie", color: "#17223B" },
      { name: "320 GSM Pullover Hoodie — Red", slug: "classic-pullover-hoodie", href: "/product/classic-pullover-hoodie?colour=Crimson%20Red", image: "/products/hoodies/pullover/crimson-red-front-160.webp", price: "From ₹495", template: "hoodie", color: "#DC2626" },
    ],
  },
  {
    name: "Caps",
    slug: "caps",
    href: "/category/caps",
    description: "Structured 6-panel twill caps and breathable mesh truckers with 3D high-density puff embroidery.",
    products: [
      { name: "6-Panel Twill Cap — Black", slug: "structured-cotton-twill-cap", href: "/product/structured-cotton-twill-cap?colour=Obsidian%20Black", image: "/products/caps/baseball-6panel/obsidian-black-front-160.webp", price: "From ₹150", template: "cap", color: "#15101F" },
      { name: "6-Panel Twill Cap — Navy", slug: "structured-cotton-twill-cap", href: "/product/structured-cotton-twill-cap?colour=Navy%20Blue", image: "/products/caps/baseball-6panel/navy-blue-front-160.webp", price: "From ₹150", template: "cap", color: "#17223B" },
      { name: "6-Panel Twill Cap — Green", slug: "structured-cotton-twill-cap", href: "/product/structured-cotton-twill-cap?colour=Emerald%20Green", image: "/products/caps/baseball-6panel/emerald-green-front-160.webp", price: "From ₹150", template: "cap", color: "#16A34A" },
    ],
  },
];

interface MegaMenuPanelProps {
  category: NavCategoryItem;
  onClose: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function MegaMenuPanel({
  category,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: MegaMenuPanelProps) {
  return (
    <div
      className="absolute top-full left-0 w-full bg-paper border-b-2 border-ink shadow-stamp-lg animate-in fade-in-0 slide-in-from-top-1 duration-200 z-50"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave || onClose}
    >
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-12 gap-8 items-start">
          {/* Left Column: Category Summary */}
          <div className="col-span-4 border-r border-ink/20 pr-8 space-y-4">
            <span className="font-mono text-xs uppercase tracking-widest text-violet font-bold block">
              Prepress Department
            </span>
            <h3 className="font-display font-extrabold text-2xl text-ink">
              {category.name}
            </h3>
            <p className="text-sm font-sans text-ink/70 leading-relaxed">
              {category.description}
            </p>
            {category.slug === "t-shirts" && (
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/category/t-shirts?type=round-neck"
                  onClick={() => setTimeout(() => onClose(), 50)}
                  className="px-2.5 py-1 text-[11px] font-mono font-bold uppercase border border-ink/30 rounded-xs bg-paper-pure hover:border-ink hover:bg-spot-lime transition-colors"
                >
                  Round Neck
                </Link>
                <Link
                  href="/category/t-shirts?type=polo"
                  onClick={() => setTimeout(() => onClose(), 50)}
                  className="px-2.5 py-1 text-[11px] font-mono font-bold uppercase border border-ink/30 rounded-xs bg-paper-pure hover:border-ink hover:bg-spot-lime transition-colors"
                >
                  Polo T-Shirts
                </Link>
              </div>
            )}
            <div className="pt-2">
              <Link
                href={category.href}
                onClick={() => {
                  setTimeout(() => onClose(), 50);
                }}
                className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase text-ink hover:text-violet transition-colors group"
              >
                <span>View Full Catalogue</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Right Columns: 3 Product Cards */}
          <div className="col-span-8 grid grid-cols-3 gap-6">
            {category.products.map((item) => (
              <Link
                key={item.slug + (item.href || "")}
                href={item.href || `/product/${item.slug}`}
                onClick={() => {
                  setTimeout(() => onClose(), 50);
                }}
                className="group p-4 border border-ink/30 bg-paper-pure rounded-sm hover:border-ink hover:shadow-card transition-all relative block"
              >
                <CropCorners offset={4} length={6} />
                {/* Product Thumbnail */}
                <div className="h-32 w-full flex items-center justify-center p-2 mb-3 bg-paper rounded-xs overflow-hidden transition-transform duration-300 group-hover:scale-105">
                  {item.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt={item.name}
                      className="max-h-full max-w-full object-contain mix-blend-multiply drop-shadow-sm"
                    />
                  ) : (
                    <ProductMockup
                      slug={item.slug}
                      template={item.template}
                      color={item.color}
                      className="max-h-full max-w-full drop-shadow-sm"
                    />
                  )}
                </div>
                <p className="font-display font-bold text-sm text-ink truncate group-hover:text-violet transition-colors">
                  {item.name}
                </p>
                <div className="flex items-center justify-between mt-1 text-xs font-mono">
                  <span className="font-bold text-ink">{item.price}</span>
                  <span className="text-[10px] text-violet flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Sparkles className="h-3 w-3" /> Customize
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

