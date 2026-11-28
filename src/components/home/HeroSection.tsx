"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Gift,
  Copy,
  Star,
  Package,
  Play,
  ArrowRight,
  PenTool,
  Truck,
  BarChart3,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { RegistrationMark, CropCorners } from "@/components/ui/decorative";
import { formatINR } from "@/lib/utils";
import { HeroOfferingProduct, getHeroOfferingProducts } from "@/lib/catalogue";

const QUICK_PRODUCTS = [
  { name: "Magnetic Badge", price: 42, slug: "round-gloss-badge-58mm" },
  { name: "Polo T-Shirt", price: 265, slug: "executive-pique-polo" },
  { name: "Caps", price: 150, slug: "structured-cotton-twill-cap" },
  { name: "Hoodies", price: 495, slug: "classic-pullover-hoodie" },
  { name: "Pure Cotton Tee", price: 165, slug: "classic-crewneck-tshirt" },
  { name: "Steel Flask", price: 295, slug: "matte-insulated-steel-flask" },
];

export interface HeroSectionProps {
  cmsHero?: {
    badgeText?: string;
    headline?: string;
    subtext?: string;
    primaryButtonText?: string;
    primaryButtonUrl?: string;
    secondaryButtonText?: string;
    secondaryButtonUrl?: string;
  };
  offeringProducts?: HeroOfferingProduct[];
}

  export function HeroSection({ cmsHero, offeringProducts }: HeroSectionProps = {}) {
    // Use passed database offering products, fallback to default seed-derived products
    const cards =
      offeringProducts && offeringProducts.length === 4
        ? offeringProducts
        : getHeroOfferingProducts();

    const col1Cards = [cards[0], cards[2]];
    const col2Cards = [cards[1], cards[3]];

    const scrollToLogoPreview = (e: React.MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      const target = document.getElementById("logo-preview");
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
      }
    };

  const handleCopyCoupon = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
          navigator.clipboard.writeText("FIRSTORDER");
        toast.success("Coupon code FIRSTORDER copied to clipboard!");
    }
  };

        return (
        <section
          id="hero-section"
          className="relative pt-8 sm:pt-12 md:pt-16 pb-12 sm:pb-16 border-b border-slate-200/70 bg-[#FAFBFD] overflow-hidden"
        >
          {/* Subtle Luminous Ambient Glows */}
          <div
            className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-violet/5 rounded-full blur-3xl pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute top-1/3 left-10 w-[450px] h-[450px] bg-orange-500/[0.04] rounded-full blur-3xl pointer-events-none"
            aria-hidden="true"
          />

                  {/* Decorative Atelier Framing Registration Marks */}
                  <div className="absolute top-4 left-4 pointer-events-none opacity-30">
                    <RegistrationMark size={24} variant="ink" />
                  </div>
                  <div className="absolute top-4 right-4 pointer-events-none opacity-30">
                    <RegistrationMark size={24} variant="ink" />
                  </div>

                  <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                      {/* Left Column: Brand Story, Social Proof & CTAs */}
                      <div className="lg:col-span-6 space-y-6 text-left">
                        {/* 1. Coupon / Offer Pill */}
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-slate-200/80 shadow-xs text-xs font-sans">
                          <div className="w-5 h-5 rounded-full bg-orange-100 flex items-center justify-center text-[#FF4B26] shrink-0">
                            <Gift className="w-3 h-3" />
                          </div>
                          <span className="font-medium text-slate-700">Extra 12% off on first order</span>
                          <button
                            type="button"
                            onClick={handleCopyCoupon}
                            className="ml-1 px-2.5 py-0.5 rounded border border-dashed border-slate-300 font-mono text-[11px] font-bold text-slate-800 hover:border-violet hover:text-violet transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                            title="Copy coupon code FIRSTORDER"
                          >
                            <span>FIRSTORDER</span>
                            <Copy className="w-3 h-3 text-slate-400" />
                          </button>
                        </div>

                        {/* 2. Headline with Translucent Watermark Depth */}
                        <div className="relative">
                          <h1 className="font-display font-extrabold text-ink tracking-tight text-4xl sm:text-5xl lg:text-[54px] leading-[1.08]">
                            <span className="block text-ink">Your Logo.</span>
                            <span className="block text-[#FF4B26] sm:text-violet">On Everything.</span>
                          </h1>
                          {/* Subtle translucent ambient watermark text */}
                          <span
                            className="absolute -top-5 left-0 text-ink/[0.035] text-5xl sm:text-6xl lg:text-7xl font-display font-black select-none pointer-events-none -z-10 whitespace-nowrap"
                            aria-hidden="true"
                          >
                            Joining Kits.
                          </span>
                        </div>

                        {/* 3. Subtitle */}
                        <p className="text-base sm:text-lg text-ink/75 font-sans max-w-xl leading-relaxed">
                          {cmsHero?.subtext ||
                            "Made in our own factory in Raipur CG. Dispatched in 24–48 hours across India."}
                        </p>

                        {/* 4. Dual Social Proof Metric Card */}
                        <div className="inline-flex items-center divide-x divide-slate-200 rounded-2xl bg-white border border-slate-200/90 shadow-xs p-2 sm:p-2.5">
                          <div className="flex items-center gap-2.5 px-3">
                            <div className="w-8 h-8 rounded-xl bg-amber-100/90 flex items-center justify-center text-amber-500 shrink-0">
                              <Star className="w-4 h-4 fill-amber-400 stroke-amber-500" />
                            </div>
                            <div className="text-left">
                              <div className="flex items-center gap-1 font-bold text-ink text-sm leading-none font-sans">
                                <span>4.4</span>
                                <span className="text-amber-400 text-xs">★★★★★</span>
                              </div>
                              <span className="text-[11px] text-ink/60 font-sans">3,400+ Reviews</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2.5 px-3">
                            <div className="w-8 h-8 rounded-xl bg-violet/10 flex items-center justify-center text-violet shrink-0">
                              <Package className="w-4 h-4" />
                            </div>
                            <div className="text-left">
                              <div className="font-bold text-ink text-sm leading-none font-sans">81,000+</div>
                              <span className="text-[11px] text-ink/60 font-sans">Orders Delivered</span>
                            </div>
                          </div>
                        </div>

                        {/* 5. CTAs: Watch Factory Tour & Shop Best Sellers */}
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <a
                            href="#logo-preview"
                            onClick={scrollToLogoPreview}
                            className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#FF4B26] hover:bg-[#ea3e19] text-white font-sans text-sm font-bold shadow-md hover:shadow-lg active:scale-[0.98] transition-all flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4B26]"
                          >
                            <div className="w-7 h-7 rounded-full bg-white flex items-center justify-center text-[#FF4B26] shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                            </div>
                            <div className="text-left leading-tight">
                              <span className="block font-bold">Watch Factory Tour</span>
                              <span className="block text-[11px] font-normal text-white/80">1 min video</span>
                            </div>
                          </a>

                          <Link
                            href="/collections/best-sellers"
                            className="min-h-[48px] px-6 py-3 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-ink font-sans text-sm font-bold shadow-xs hover:shadow transition-all flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet"
                          >
                            <span>Shop Best Sellers</span>
                            <ArrowRight className="w-4 h-4 text-violet group-hover:translate-x-1 transition-transform" />
                          </Link>
                        </div>

                          {/* 6. 2x2 Feature / Trust Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 max-w-xl">
                            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/90 border border-slate-200/80 shadow-xs">
                              <PenTool className="w-4 h-4 text-[#FF4B26] shrink-0 mt-0.5" />
                              <div>
                                <p className="font-bold text-xs text-ink">Approve Before We Print</p>
                                <p className="text-[11px] text-ink/60 mt-0.5">Upload your logo, preview it live</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/90 border border-slate-200/80 shadow-xs">
                              <Truck className="w-4 h-4 text-[#FF4B26] shrink-0 mt-0.5" />
                              <div>
                                <p className="font-bold text-xs text-ink">Dispatch in 24–48 hrs</p>
                                <p className="text-[11px] text-ink/60 mt-0.5">Straight from our factory floor</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/90 border border-slate-200/80 shadow-xs">
                              <BarChart3 className="w-4 h-4 text-[#FF4B26] shrink-0 mt-0.5" />
                              <div>
                                <p className="font-bold text-xs text-ink">In-house manufacturing</p>
                                <p className="text-[11px] text-ink/60 mt-0.5">Our own factory in Raipur</p>
                              </div>
                            </div>
                            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/90 border border-slate-200/80 shadow-xs">
                              <MapPin className="w-4 h-4 text-[#FF4B26] shrink-0 mt-0.5" />
                              <div>
                                <p className="font-bold text-xs text-ink">Pan-India delivery</p>
                                <p className="text-[11px] text-ink/60 mt-0.5">Safe, tracked shipping</p>
                              </div>
                            </div>
                          </div>
                        </div>

                    {/* Right Column: 4 Offering Cards in a 2x2 Grid with Stagger */}
                    <div className="lg:col-span-6 w-full">
                      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:gap-5 w-full">
                        {/* Column 1: Cards 0 (Magnetic Badges) and 2 (Caps) */}
                        <div className="flex flex-col gap-3.5 sm:gap-4 lg:gap-5">
                          {col1Cards.map((card, idx) => {
                            const cardIndex = idx === 0 ? 0 : 2;

                                    return (
                                      <div
                                        key={card.id || card.slug}
                                        style={{
                                          animationDelay: `${cardIndex * 60}ms`,
                                          animationFillMode: "both",
                                        }}
                                        className="animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"
                                      >
                                        <Link
                                          href={card.href}
                                          data-testid="hero-offering-card"
                                          className="group relative flex flex-col justify-between overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:shadow-[0_16px_40px_rgb(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet focus-visible:ring-offset-2 select-none"
                                        >
                                          {/* Photo on Top (Aspect 4/5, object-cover) */}
                                          <div className="relative w-full aspect-[4/5] bg-paper-pure overflow-hidden border-b border-slate-100">
                                            <Image
                                              src={card.photoUrl}
                                              alt={card.name}
                                              fill
                                              priority={cardIndex === 0}
                                              sizes="(max-width: 640px) 48vw, (max-width: 1024px) 44vw, 320px"
                                              className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                                            />
                                            <CropCorners offset={6} length={10} />
                                          </div>

                                          {/* Info Bar at Bottom */}
                                          <div className="p-3 sm:p-4 bg-white flex items-center justify-between gap-2">
                                            <div className="min-w-0 flex-1">
                                              <h3 className="font-display font-bold text-ink text-xs sm:text-sm lg:text-[15px] truncate leading-tight group-hover:text-violet transition-colors">
                                                {card.name}
                                              </h3>
                                              <div className="font-mono text-[11px] sm:text-xs flex items-baseline gap-1 mt-0.5 truncate">
                                                <span className="text-[#FF4B26] font-bold sm:text-sm">
                                                  {card.unitPriceFormatted}
                                                </span>
                                                <span className="text-ink/60">{card.minQtyText}</span>
                                              </div>
                                            </div>

                                            {/* Round Vibrant Arrow Button */}
                                            <div
                                              className="shrink-0 w-7 h-7 sm:w-8 sm:h-8 lg:w-9 lg:h-9 bg-[#FF4B26] text-white flex items-center justify-center rounded-full shadow-sm group-hover:scale-105 group-hover:shadow transition-all duration-200"
                                              aria-hidden="true"
                                            >
                                              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                            </div>
                                          </div>
                                        </Link>
                                      </div>
                                    );
                                  })}
                              </div>

                                  {/* Column 2: Cards 1 (Polo T-Shirts) and 3 (Hoodies) - Starts 24px lower on desktop */ }
                                  <div className="flex flex-col gap-3.5 sm:gap-4 lg:gap-5 lg:pt-6">
                                    {col2Cards.map((card, idx) => {
                                      const cardIndex = idx === 0 ? 1 : 3;

                                            return (
                                            <div
                                              key={card.id || card.slug}
                                              style={{
                                                animationDelay: `${cardIndex * 60}ms`,
                                                animationFillMode: "both",
                                              }}
                                              className="animate-in fade-in slide-in-from-bottom-2 duration-300 motion-reduce:animate-none"
                                            >
                                              <Link
                                                href={card.href}
                                                data-testid="hero-offering-card"
                                                className="group relative flex flex-col justify-between overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:shadow-[0_16px_40px_rgb(0,0,0,0.12)] transition-all duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet focus-visible:ring-offset-2 select-none"
                                              >
                                                {/* Photo on Top (Aspect 4/5, object-cover) */}
                                                <div className="relative w-full aspect-[4/5] bg-paper-pure overflow-hidden border-b border-slate-100">
                                                  <Image
                                                    src={card.photoUrl}
                                                    alt={card.name}
                                                    fill
                                                    priority={false}
                                                    sizes="(max-width: 640px) 48vw, (max-width: 1024px) 44vw, 320px"
                                                    className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                                                  />
                                                  <CropCorners offset={6} length={10} />
                                                </div>

                                                  {/* Info Bar at Bottom */}
                                                  <div className="p-3 sm:p-4 bg-white flex items-center justify-between gap-2">
                                                    <div className="min-w-0 flex-1">
                                                      <h3 className="font-display font-bold text-ink text-xs sm:text-sm lg:text-[15px] truncate leading-tight group-hover:text-violet transition-colors">
                                                        {card.name}
                                                      </h3>
                                                      <div className="font-mono text-[11px] sm:text-xs flex items-baseline gap-1 mt-0.5 truncate">
                                                        <span className="text-[#FF4B26] font-bold sm:text-sm">
                                                          {card.unitPriceFormatted}
                                                        </span>
                                                        <span className="text-ink/60">{card.minQtyText}</span>
                                                      </div>
                                                    </div>

                                                  {/* Round Vibrant Arrow Button */}
                                                  <div
                                                    className="shrink-0 w-7 h-7 sm:w-8 sm:h-8 lg:w-9 lg:h-9 bg-[#FF4B26] text-white flex items-center justify-center rounded-full shadow-sm group-hover:scale-105 group-hover:shadow transition-all duration-200"
                                                    aria-hidden="true"
                                                  >
                                                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                                                  </div>
                                                </div>
                                              </Link>
                                        </div>
                                      );
                                    })}
                      </div>
                    </div>
                  </div>
                </div>

            {/* Below-Fold Quick Links Strip with Product Thumbnails */}
            <div className="mt-12 pt-6 border-t border-slate-200/80">
              <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-none">
                {QUICK_PRODUCTS.map((prod) => (
                  <Link
                    key={prod.slug}
                    href={`/product/${prod.slug}`}
                    className="shrink-0 inline-flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-white border border-slate-200/80 hover:border-violet/40 hover:shadow-xs text-xs font-sans text-ink transition-all group"
                  >
                    <div className="relative w-8 h-8 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200/50">
                      <Image
                        src={`/products/${prod.slug}/thumb.webp`}
                        alt={prod.name}
                        fill
                        sizes="32px"
                        className="object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="font-bold text-ink group-hover:text-violet transition-colors">
                        {prod.name}
                      </span>
                      <span className="text-[#FF4B26] font-mono text-[11px] font-semibold">
                        From {formatINR(prod.price)}/pc
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
        );
}
