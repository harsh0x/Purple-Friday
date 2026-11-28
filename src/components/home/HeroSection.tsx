"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Gift,
  Copy,
  Star,
  Package,
  Play,
  PenTool,
  Truck,
  BarChart3,
  MapPin,
} from "lucide-react";
import { toast } from "sonner";
import { RegistrationMark, CropCorners, HalftoneBackground } from "@/components/ui/decorative";
import { formatINR } from "@/lib/utils";
import { HeroOfferingProduct, getHeroOfferingProducts } from "@/lib/catalogue";

const QUICK_PRODUCTS = [
  { name: "Magnetic Badges", price: 42, slug: "round-gloss-badge-58mm" },
  { name: "Bio-Washed Tees", price: 165, slug: "classic-crewneck-tshirt" },
  { name: "Piqué Polos", price: 265, slug: "executive-pique-polo" },
  { name: "Fleece Hoodies", price: 495, slug: "classic-pullover-hoodie" },
  { name: "Twill Caps", price: 150, slug: "structured-cotton-twill-cap" },
  { name: "Steel Bottles", price: 295, slug: "matte-insulated-steel-flask" },
];

const ROTATING_WORDS = [
  "Everything.",
  "T-Shirts.",
  "Hoodies.",
  "Caps.",
  "Magnetic Badges.",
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
  const cards = offeringProducts && offeringProducts.length === 4
    ? offeringProducts
    : getHeroOfferingProducts();

  const col1Cards = [cards[0], cards[2]];
  const col2Cards = [cards[1], cards[3]];

  const [wordIndex, setWordIndex] = React.useState(0);
  const [isMounted, setIsMounted] = React.useState(false);

  React.useEffect(() => {
    setIsMounted(true);
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const interval = setInterval(() => {
      setWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 2400);

    return () => clearInterval(interval);
  }, []);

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
    <section id="hero-section" className="relative pt-10 md:pt-16 pb-12 border-b border-ink/20 bg-paper overflow-hidden">
      <HalftoneBackground variant="subtle" />

      {/* Decorative Framing Crop Marks */}
      <div className="absolute top-4 left-4 pointer-events-none opacity-40">
        <RegistrationMark size={28} variant="ink" />
      </div>
      <div className="absolute top-4 right-4 pointer-events-none opacity-40">
        <RegistrationMark size={28} variant="ink" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Brand Story, Social Proof & CTAs (Reference Picture A Layout, Purple Friday Theme) */}
          <div className="lg:col-span-6 space-y-6 text-left">
                {/* 1. Coupon / Offer Pill */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-paper-pure border border-ink shadow-[2px_2px_0px_#15101F] text-xs font-sans">
                  <div className="w-5 h-5 rounded-full bg-lime/40 border border-ink/20 flex items-center justify-center text-ink shrink-0">
                    <Gift className="w-3 h-3 text-ink" />
                  </div>
                  <span className="font-semibold text-ink">Extra 12% off on first order</span>
                  <button
                    type="button"
                    onClick={handleCopyCoupon}
                    className="ml-1 px-2.5 py-0.5 rounded border border-dashed border-ink/40 bg-paper font-mono text-[11px] font-bold text-ink hover:border-violet hover:text-violet hover:bg-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                    title="Copy coupon code FIRSTORDER"
                  >
                    <span>FIRSTORDER</span>
                    <Copy className="w-3 h-3 text-ink/50" />
                  </button>
                </div>

                {/* 2. Headline with Dynamic Cycling Text & Watermark Depth (Reference Video Animation) */}
                <div className="relative">
                  <h1 className="font-display font-black text-ink tracking-tight text-4xl sm:text-5xl lg:text-[54px] leading-[1.08]">
                    <span className="block text-ink">Your Logo.</span>
                    <span className="flex items-baseline flex-wrap gap-x-2">
                      <span className="text-ink">On</span>
                      <span className="relative inline-block overflow-hidden align-bottom h-[1.24em] min-w-[190px] sm:min-w-[250px] lg:min-w-[310px]">
                        {/* Screen reader text for accessibility */}
                        <span className="sr-only">
                          {ROTATING_WORDS[wordIndex]}
                        </span>

                        {/* Visual Animated Words */}
                        <span aria-hidden="true" className="relative block h-full">
                          {isMounted ? (
                            <AnimatePresence mode="popLayout" initial={false}>
                              <motion.span
                                key={ROTATING_WORDS[wordIndex]}
                                initial={{ y: "100%", opacity: 0 }}
                                animate={{ y: "0%", opacity: 1 }}
                                exit={{ y: "-100%", opacity: 0 }}
                                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                                className="inline-block text-violet relative whitespace-nowrap pb-1.5"
                              >
                                <span>{ROTATING_WORDS[wordIndex]}</span>
                                {/* Spot Lime Accent Underline Bar matching reference video */}
                                <span
                                  className="absolute bottom-0 left-0 right-0 h-[3.5px] bg-lime rounded-full shadow-[0_1px_4px_rgba(216,255,63,0.3)]"
                                  aria-hidden="true"
                                />
                              </motion.span>
                            </AnimatePresence>
                          ) : (
                            <span className="inline-block text-violet relative whitespace-nowrap pb-1.5">
                              <span>Everything.</span>
                              <span
                                className="absolute bottom-0 left-0 right-0 h-[3.5px] bg-lime rounded-full shadow-[0_1px_4px_rgba(216,255,63,0.3)]"
                                aria-hidden="true"
                              />
                            </span>
                          )}
                        </span>
                      </span>
                    </span>
                  </h1>

                  {/* Subtle translucent ambient watermark text */}
                  <span
                    className="absolute -top-6 left-0 text-ink/[0.04] text-5xl sm:text-6xl lg:text-7xl font-display font-black select-none pointer-events-none -z-10 whitespace-nowrap tracking-tight"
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
                    <div className="inline-flex items-center divide-x divide-ink/15 rounded-2xl bg-paper-pure border border-ink shadow-[3px_3px_0px_#15101F] p-2 sm:p-2.5">
                      <div className="flex items-center gap-2.5 px-3">
                        <div className="w-8 h-8 rounded-xl bg-lime/40 border border-ink/20 flex items-center justify-center text-ink shrink-0">
                          <Star className="w-4 h-4 fill-ink stroke-ink" />
                        </div>
                        <div className="text-left">
                          <div className="flex items-center gap-1 font-display font-bold text-ink text-sm leading-none">
                            <span>4.4</span>
                            <span className="text-amber-500 text-xs">★★★★★</span>
                          </div>
                          <span className="text-[11px] text-ink/60 font-sans">3,400+ Reviews</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 px-3">
                        <div className="w-8 h-8 rounded-xl bg-violet/15 border border-ink/20 flex items-center justify-center text-violet shrink-0">
                          <Package className="w-4 h-4" />
                        </div>
                        <div className="text-left">
                          <div className="font-display font-bold text-ink text-sm leading-none">81,000+</div>
                          <span className="text-[11px] text-ink/60 font-sans">Orders Delivered</span>
                        </div>
                      </div>
                    </div>

                    {/* 5. CTAs: Watch Factory Tour / Customizer & Shop Best Sellers */}
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <a
                        href="#logo-preview"
                        onClick={scrollToLogoPreview}
                        className="min-h-[50px] px-6 py-2.5 rounded-full bg-violet hover:bg-violet-hover text-white font-sans text-sm font-bold border border-ink shadow-[3px_3px_0px_#15101F] hover:shadow-[4px_4px_0px_#15101F] hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[1px] active:translate-y-[1px] transition-all flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime cursor-pointer"
                      >
                        <div className="w-7 h-7 rounded-full bg-lime text-ink border border-ink/30 flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        </div>
                        <div className="text-left leading-tight">
                          <span className="block font-bold">Watch Factory Tour</span>
                          <span className="block text-[11px] font-normal text-white/80">1 min video</span>
                        </div>
                      </a>

                        <Link
                          href="/collections/best-sellers"
                          className="min-h-[50px] px-6 py-3 rounded-full bg-paper-pure hover:bg-paper border border-ink text-ink font-sans text-sm font-bold shadow-[3px_3px_0px_#15101F] hover:shadow-[4px_4px_0px_#15101F] hover:-translate-x-[1px] hover:-translate-y-[1px] active:translate-x-[1px] active:translate-y-[1px] transition-all flex items-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet"
                        >
                          <span>Shop Best Sellers</span>
                          <ArrowRight className="w-4 h-4 text-violet group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </div>

                    {/* 6. 2x2 Feature / Trust Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 max-w-xl">
                      <div className="flex items-start gap-3 p-3 rounded-xl bg-paper-pure border border-ink/30 shadow-[2px_2px_0px_rgba(21,16,31,0.08)] hover:border-ink hover:shadow-[3px_3px_0px_#15101F] transition-all">
                        <div className="w-7 h-7 rounded-lg bg-lime/40 border border-ink/20 flex items-center justify-center text-ink shrink-0 mt-0.5">
                          <PenTool className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="font-display font-bold text-xs text-ink">Approve Before We Print</p>
                          <p className="text-[11px] text-ink/65 mt-0.5 font-sans">Upload your logo, preview it live</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-3 rounded-xl bg-paper-pure border border-ink/30 shadow-[2px_2px_0px_rgba(21,16,31,0.08)] hover:border-ink hover:shadow-[3px_3px_0px_#15101F] transition-all">
                        <div className="w-7 h-7 rounded-lg bg-violet/10 border border-ink/20 flex items-center justify-center text-violet shrink-0 mt-0.5">
                          <Truck className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="font-display font-bold text-xs text-ink">Dispatch in 24–48 hrs</p>
                          <p className="text-[11px] text-ink/65 mt-0.5 font-sans">Straight from our factory floor</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-3 rounded-xl bg-paper-pure border border-ink/30 shadow-[2px_2px_0px_rgba(21,16,31,0.08)] hover:border-ink hover:shadow-[3px_3px_0px_#15101F] transition-all">
                        <div className="w-7 h-7 rounded-lg bg-lime/40 border border-ink/20 flex items-center justify-center text-ink shrink-0 mt-0.5">
                          <BarChart3 className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="font-display font-bold text-xs text-ink">In-house manufacturing</p>
                          <p className="text-[11px] text-ink/65 mt-0.5 font-sans">Our own factory in Raipur</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3 p-3 rounded-xl bg-paper-pure border border-ink/30 shadow-[2px_2px_0px_rgba(21,16,31,0.08)] hover:border-ink hover:shadow-[3px_3px_0px_#15101F] transition-all">
                        <div className="w-7 h-7 rounded-lg bg-violet/10 border border-ink/20 flex items-center justify-center text-violet shrink-0 mt-0.5">
                          <MapPin className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <p className="font-display font-bold text-xs text-ink">Pan-India delivery</p>
                          <p className="text-[11px] text-ink/65 mt-0.5 font-sans">Safe, tracked shipping</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: 4 Offering Cards in a 2x2 Grid (Picture A layout) */}
                  <div className="lg:col-span-6 w-full flex justify-center lg:justify-end">
                    <div className="w-full max-w-[420px] sm:max-w-[460px] lg:max-w-[480px]">
                      <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full">
                        {/* Column 1: Cards 0 (Magnetic Badges) and 2 (Caps) */}
                        <div className="flex flex-col gap-3 sm:gap-4">
                          {col1Cards.map((card, idx) => {
                            const cardIndex = idx === 0 ? 0 : 2;

                            return (
                              <div
                                key={card.id || card.slug}
                                style={{
                                  animationDelay: `${cardIndex * 60}ms`,
                                  animationFillMode: "both",
                                }}
                                className="animate-in fade-in duration-300 motion-reduce:animate-none"
                              >
                                <Link
                                  href={card.href}
                                  data-testid="hero-offering-card"
                                  className="group relative flex flex-col overflow-hidden bg-paper-pure border border-ink shadow-[3px_3px_0px_#15101F] rounded-xl sm:rounded-2xl transition-all duration-200 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[5px_5px_0px_#15101F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet focus-visible:ring-offset-2 select-none"
                                >
                                  {/* Photo with Hero Artwork (Aspect Square for balanced sizing) */}
                                  <div className="relative w-full aspect-square bg-[#FAF8F5] overflow-hidden">
                                    <Image
                                      src={card.photoUrl}
                                      alt={card.name}
                                      fill
                                      priority={cardIndex === 0}
                                      sizes="(max-width: 640px) 46vw, 240px"
                                      className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                                    />
                                    <CropCorners offset={4} length={8} />

                                    {/* Floating Pill Info Bar at Bottom (PrintMine style, Purple Friday theme) */}
                                    <div className="absolute bottom-1.5 left-1.5 right-1.5 sm:bottom-2 sm:left-2 sm:right-2 p-1.5 sm:p-2 bg-paper-pure/95 backdrop-blur-md rounded-lg sm:rounded-xl border border-ink/20 shadow-xs flex items-center justify-between gap-1.5 transition-colors group-hover:border-ink/40">
                                      <div className="min-w-0 flex-1">
                                        <h3 className="font-display font-bold text-ink text-[11px] sm:text-xs lg:text-[13px] truncate leading-tight group-hover:text-violet transition-colors">
                                          {card.name}
                                        </h3>
                                        <div className="font-mono text-[9px] sm:text-[10px] lg:text-[11px] flex items-baseline gap-1 mt-0.5 truncate">
                                          <span className="text-violet font-bold">{card.unitPriceFormatted}</span>
                                          <span className="text-ink/60">{card.minQtyText}</span>
                                        </div>
                                      </div>

                                      {/* Violet Stamp Arrow Button */}
                                      <div
                                        className="shrink-0 w-6 h-6 sm:w-7 sm:h-7 bg-violet text-white flex items-center justify-center rounded-md border border-ink/30 shadow-xs transition-all duration-200 group-hover:bg-violet-hover group-hover:shadow-stamp-sm"
                                        aria-hidden="true"
                                      >
                                        <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                      </div>
                                    </div>
                                  </div>
                                </Link>
                              </div>
                            );
                          })}
                        </div>

                        {/* Column 2: Cards 1 (Polo T-Shirts) and 3 (Hoodies) - Starts 24px lower on desktop */}
                        <div className="flex flex-col gap-3 sm:gap-4 lg:pt-6">
                          {col2Cards.map((card, idx) => {
                            const cardIndex = idx === 0 ? 1 : 3;

                            return (
                              <div
                                key={card.id || card.slug}
                                style={{
                                  animationDelay: `${cardIndex * 60}ms`,
                                  animationFillMode: "both",
                                }}
                                className="animate-in fade-in duration-300 motion-reduce:animate-none"
                              >
                                <Link
                                  href={card.href}
                                  data-testid="hero-offering-card"
                                  className="group relative flex flex-col overflow-hidden bg-paper-pure border border-ink shadow-[3px_3px_0px_#15101F] rounded-xl sm:rounded-2xl transition-all duration-200 hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[5px_5px_0px_#15101F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet focus-visible:ring-offset-2 select-none"
                                >
                                  {/* Photo with Hero Artwork (Aspect Square for balanced sizing) */}
                                  <div className="relative w-full aspect-square bg-[#FAF8F5] overflow-hidden">
                                    <Image
                                      src={card.photoUrl}
                                      alt={card.name}
                                      fill
                                      priority={false}
                                      sizes="(max-width: 640px) 46vw, 240px"
                                      className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                                    />
                                    <CropCorners offset={4} length={8} />

                                    {/* Floating Pill Info Bar at Bottom (PrintMine style, Purple Friday theme) */}
                                    <div className="absolute bottom-1.5 left-1.5 right-1.5 sm:bottom-2 sm:left-2 sm:right-2 p-1.5 sm:p-2 bg-paper-pure/95 backdrop-blur-md rounded-lg sm:rounded-xl border border-ink/20 shadow-xs flex items-center justify-between gap-1.5 transition-colors group-hover:border-ink/40">
                                      <div className="min-w-0 flex-1">
                                        <h3 className="font-display font-bold text-ink text-[11px] sm:text-xs lg:text-[13px] truncate leading-tight group-hover:text-violet transition-colors">
                                          {card.name}
                                        </h3>
                                        <div className="font-mono text-[9px] sm:text-[10px] lg:text-[11px] flex items-baseline gap-1 mt-0.5 truncate">
                                          <span className="text-violet font-bold">{card.unitPriceFormatted}</span>
                                          <span className="text-ink/60">{card.minQtyText}</span>
                                        </div>
                                      </div>

                                      {/* Violet Stamp Arrow Button */}
                                      <div
                                        className="shrink-0 w-6 h-6 sm:w-7 sm:h-7 bg-violet text-white flex items-center justify-center rounded-md border border-ink/30 shadow-xs transition-all duration-200 group-hover:bg-violet-hover group-hover:shadow-stamp-sm"
                                        aria-hidden="true"
                                      >
                                        <ArrowUpRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                      </div>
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
                </div>

                {/* Below-Fold Quick Links Strip (Kept intact) */}
                <div className="mt-12 pt-6 border-t border-ink/15">
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                    <span className="font-mono text-xs uppercase font-bold text-ink/50 shrink-0 mr-2">
                      Quick Price Lookups:
                    </span>
                    {QUICK_PRODUCTS.map((prod) => (
                      <Link
                        key={prod.slug}
                        href={`/product/${prod.slug}`}
                        className="shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-paper-pure border border-ink/20 hover:border-ink hover:shadow-stamp-sm text-xs font-mono text-ink transition-all"
                      >
                        <span className="font-bold">{prod.name}</span>
                        <span className="text-violet">From {formatINR(prod.price)}/pc</span>
                      </Link>
                    ))}
                  </div>
                </div>
            </div>
          </section>
          );
}
