"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowUpRight, Sparkles, Shield, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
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

  const scrollToLogoPreview = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const target = document.getElementById("logo-preview");
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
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
          {/* Left Column: Editorial Headline & Trust Badges */}
          <div className="lg:col-span-6 space-y-6 text-left">
            {/* Trust Chips */}
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-paper-pure border border-ink/20 text-ink">
                <Shield className="h-3.5 w-3.5 text-violet" />
                <span>Approve before we print</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-paper-pure border border-ink/20 text-ink">
                <Clock className="h-3.5 w-3.5 text-violet" />
                <span>Dispatch in 24–48 hours</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-paper-pure border border-ink/20 text-ink">
                <MapPin className="h-3.5 w-3.5 text-violet" />
                <span>Pan-India courier</span>
              </span>
            </div>

            {/* Headline */}
            <h1 className="heading-hero font-extrabold text-ink tracking-tight text-3xl sm:text-4xl lg:text-5xl">
              {cmsHero?.headline || (
                <>
                  Print Your Brand on Products That People <span className="text-violet">Actually Keep</span>.
                </>
              )}
            </h1>

            <p className="text-base sm:text-lg text-ink/70 font-sans max-w-xl leading-relaxed">
              {cmsHero?.subtext || (
                <>
                  Industrial print shop for Indian startups, college fests, and enterprises.
                  Drop your logo to see it live across 6 merchandise categories in 10 seconds.
                </>
              )}
            </p>

            {/* Two CTAs: Primary smooth-scrolls to #logo-preview */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#logo-preview"
                onClick={scrollToLogoPreview}
                className="min-h-[50px] px-6 py-3 rounded-sm bg-violet text-white font-mono text-sm font-bold uppercase shadow-stamp hover:shadow-stamp-hover active:translate-x-[2px] active:translate-y-[2px] active:shadow-stamp-active transition-all flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-spot-lime"
              >
                <Sparkles className="h-4 w-4" />
                <span>{cmsHero?.primaryButtonText || "Start instant customizer"}</span>
              </a>

              <Link href={cmsHero?.secondaryButtonUrl || "/about"}>
                <Button variant="secondary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  {cmsHero?.secondaryButtonText || "Watch the Factory Tour"}
                </Button>
              </Link>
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

                                {/* Floating Pill Info Bar at Bottom (PrintMine style, Purple Friday theme) */ }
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
