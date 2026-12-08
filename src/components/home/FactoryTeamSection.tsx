"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Factory, ShieldCheck, Flame, Compass } from "lucide-react";

export function FactoryTeamSection() {
  return (
    <section className="relative border-b-2 border-ink bg-paper py-20 px-4 md:px-8 overflow-hidden">
      {/* Decorative Registration Marks */}
      <span className="absolute top-4 right-6 font-mono text-xs text-ink/30 select-none">
        ATELIER FLOOR // BENGALURU & TIRUPUR ⌖
      </span>

      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left / Editorial Image & Proof Area (7 cols) */}
          <div className="lg:col-span-7">
            <div className="relative border-2 border-ink bg-white p-4 shadow-[6px_6px_0_0_#15101F]">
              {/* Halftone / Technical Header */}
              <div className="flex items-center justify-between border-b-2 border-ink pb-3 mb-4 font-mono text-xs text-ink/70">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-violet" />
                  <span className="font-bold uppercase tracking-wider text-ink">
                    Purple Friday Atelier • Production &amp; Design Team
                  </span>
                </div>
                <span className="font-bold text-violet">IN-HOUSE CREW</span>
              </div>

              {/* Real Team Photo Frame */}
              <div className="relative aspect-[16/10] bg-paper-pure overflow-hidden border-2 border-ink">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/purple-friday-team.webp"
                  alt="Purple Friday Atelier production, print, and design team"
                  className="w-full h-full object-cover object-center"
                  loading="lazy"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 via-ink/40 to-transparent p-4 flex items-end justify-between text-white">
                  <span className="font-mono text-[11px] uppercase tracking-wider bg-spot-lime text-ink font-bold px-2.5 py-0.5 border border-ink">
                    Direct From Our Floor
                  </span>
                  <span className="font-mono text-[11px] text-white/90 hidden sm:inline">
                    Print • Embroidery • Quality Control
                  </span>
                </div>
              </div>

              {/* Caption */}
              <div className="mt-3 flex items-center justify-between text-xs font-mono text-ink/60">
                <span>PURPLE FRIDAY STUDIO • BENGALURU &amp; TIRUPUR</span>
                <span>100% IN-HOUSE</span>
              </div>
            </div>
          </div>

          {/* Right / Information & Stat Counters (5 cols) */}
          <div className="lg:col-span-5 space-y-8">
            <div>
              <div className="inline-flex items-center gap-2 border border-ink/20 bg-spot-lime px-3 py-1 text-xs font-mono font-bold text-ink uppercase tracking-wider mb-4 shadow-[2px_2px_0_0_#15101F]">
                Our Team &amp; Workshop
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-ink leading-tight">
                Real makers behind every print.
              </h2>
              <p className="mt-4 text-base font-sans text-ink/75 leading-relaxed">
                Most custom merchandise websites are drop-ship middlemen routing orders to unverified vendors. Our Purple Friday team runs our own print lines, embroidery heads, and quality checks in-house.
              </p>
            </div>

            {/* Micro stats grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="border-2 border-ink bg-white p-4 shadow-[3px_3px_0_0_#15101F]">
                <div className="flex items-center gap-2 text-violet mb-1">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="font-mono text-xs font-bold uppercase">Pre-Flight</span>
                </div>
                <div className="font-mono text-2xl font-black text-ink">99.8%</div>
                <p className="text-xs font-sans text-ink/65 mt-1">First-proof approval rate</p>
              </div>

              <div className="border-2 border-ink bg-white p-4 shadow-[3px_3px_0_0_#15101F]">
                <div className="flex items-center gap-2 text-violet mb-1">
                  <Flame className="h-4 w-4" />
                  <span className="font-mono text-xs font-bold uppercase">Apparel Rigs</span>
                </div>
                <div className="font-mono text-2xl font-black text-ink">14 Heads</div>
                <p className="text-xs font-sans text-ink/65 mt-1">High-density Tajima stitchers</p>
              </div>

              <div className="border-2 border-ink bg-white p-4 shadow-[3px_3px_0_0_#15101F]">
                <div className="flex items-center gap-2 text-violet mb-1">
                  <Factory className="h-4 w-4" />
                  <span className="font-mono text-xs font-bold uppercase">Daily Output</span>
                </div>
                <div className="font-mono text-2xl font-black text-ink">8,500+</div>
                <p className="text-xs font-sans text-ink/65 mt-1">Badges and shirts per day</p>
              </div>

              <div className="border-2 border-ink bg-white p-4 shadow-[3px_3px_0_0_#15101F]">
                <div className="flex items-center gap-2 text-violet mb-1">
                  <Compass className="h-4 w-4" />
                  <span className="font-mono text-xs font-bold uppercase">Dispatch</span>
                </div>
                <div className="font-mono text-2xl font-black text-ink">24-48h</div>
                <p className="text-xs font-sans text-ink/65 mt-1">Standard turnaround</p>
              </div>
            </div>

            {/* CTA Link */}
            <div>
              <Link
                href="/about"
                className="inline-flex items-center gap-3 border-2 border-ink bg-violet text-white font-mono text-sm font-bold px-6 py-3.5 shadow-[4px_4px_0_0_#15101F] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_#15101F] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all"
              >
                <span>Read Our Manufacturing Story</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

