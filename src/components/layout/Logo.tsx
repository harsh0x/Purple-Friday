"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  variant?: "dark" | "light" | "admin";
  size?: "sm" | "md" | "lg" | "xl";
  href?: string;
  showSubtitle?: boolean;
  subtitle?: string;
}

const SIZE_MAP = {
  sm: { height: 28, imgClass: "h-7 w-auto" },
  md: { height: 42, imgClass: "h-10 sm:h-11 w-auto" },
  lg: { height: 56, imgClass: "h-13 sm:h-14 w-auto" },
  xl: { height: 76, imgClass: "h-18 sm:h-20 w-auto" },
};

export function Logo({
  className,
  variant = "dark",
  size = "md",
  href = "/",
  showSubtitle = false,
  subtitle = "Print Shop India",
}: LogoProps) {
  const isLight = variant === "light";
  const isAdmin = variant === "admin";
  const { imgClass } = SIZE_MAP[size] || SIZE_MAP.md;

  return (
    <Link
      href={href}
      className={cn(
        "group relative inline-flex items-center gap-2.5 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet transition-transform py-0.5",
        className
      )}
      aria-label="Purple Friday Homepage"
    >
      {/* 3D Isometric Extruded Brand Logo with interactive floating & glow dynamics */}
      <div className="relative shrink-0 flex items-center justify-center p-0.5 overflow-visible">
        {/* Ambient luminous glow on hover */}
        <div
          className={cn(
            "absolute -inset-1 rounded-full blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none",
            isAdmin
              ? "bg-[#7C3AED]/30"
              : isLight
                ? "bg-violet/40"
                : "bg-violet/25"
          )}
          aria-hidden="true"
        />

        {/* 3D Extruded Logo Image with tactile tilt & zoom hover animation */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/purple-friday-logo.png"
          alt="Purple Friday"
          className={
            cn(
              imgClass,
              "object-contain filter drop-shadow-[0_2px_8px_rgba(106,44,255,0.22)]",
              "transition-all duration-300 ease-out transform-gpu",
              "group-hover:scale-105 group-hover:-translate-y-0.5 group-hover:-rotate-1 group-hover:drop-shadow-[0_10px_22px_rgba(106,44,255,0.5)]",
              "active:scale-95"
            )}
          loading="eager"
        />
      </div>

      {/* Optional Subtitle / Admin Badge */}
      {
        showSubtitle && (
          <span
            className={cn(
              "font-mono text-[9px] tracking-widest uppercase font-semibold transition-colors duration-200 shrink-0",
              isAdmin
                ? "text-[#CDB8FF] bg-[#6A2CFF]/20 px-2 py-0.5 rounded-full border border-[#6A2CFF]/30"
                : isLight
                  ? "text-paper/70 group-hover:text-spot-lime"
                  : "text-ink/60 group-hover:text-violet"
            )}
          >
            {subtitle}
          </span>
        )
      }
    </Link >
  );
}
