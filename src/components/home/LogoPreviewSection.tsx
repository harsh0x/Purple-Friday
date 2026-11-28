"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  UploadCloud,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Sparkles,
  Check,
  Plus,
} from "lucide-react";
import { RegistrationMark, CropCorners, HalftoneBackground } from "@/components/ui/decorative";
import { ProductMockup } from "@/components/mockup/ProductMockup";
import { useCustomerLogo } from "@/hooks/useCustomerLogo";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const PREVIEW_TEMPLATES = [
  { id: "badge", name: "Magnetic Badge", slug: "round-gloss-badge-58mm", template: "badge", color: "#FFFFFF", col: 0, row: 0 },
  { id: "tee", name: "Crewneck Tee", slug: "classic-crewneck-tshirt", template: "tee", color: "#FFFFFF", col: 1, row: 0 },
  { id: "hoodie", name: "Pullover Hoodie", slug: "classic-pullover-hoodie", template: "hoodie", color: "#FFFFFF", col: 0, row: 1 },
  { id: "cap", name: "Twill Cap", slug: "structured-cotton-twill-cap", template: "cap", color: "#FFFFFF", col: 1, row: 1 },
];

type PreviewPhase = "idle" | "uploading" | "scanning" | "ready";

export function LogoPreviewSection() {
  const { logoUrl, setLogoUrl } = useCustomerLogo();
  const [phase, setPhase] = useState<PreviewPhase>(logoUrl ? "ready" : "idle");
  const [fileName, setFileName] = useState<string>("");
  const [fileSizeFormatted, setFileSizeFormatted] = useState<string>("");
  const [fileThumbnail, setFileThumbnail] = useState<string | null>(logoUrl || null);
  const [uploadProgress, setUploadProgress] = useState<number>(logoUrl ? 100 : 0);
  const [processedTiles, setProcessedTiles] = useState<number[]>(logoUrl ? [0, 1, 2, 3] : []);
  const [isDragging, setIsDragging] = useState(false);
  const [isNearViewport, setIsNearViewport] = useState(false);
  const [isMobileGrid, setIsMobileGrid] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>("");

  const sectionRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timersRef = useRef<NodeJS.Timeout[]>([]);

  // Clear timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  // Detect viewport intersection for lazy loading (rootMargin 300px)
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }
    return () => observer.disconnect();
  }, []);

  // Track responsive 2-column (<480px) vs 3-column (>=480px) layout for scan direction
  useEffect(() => {
    const checkWidth = () => {
      setIsMobileGrid(window.innerWidth < 480);
    };
    checkWidth();
    window.addEventListener("resize", checkWidth, { passive: true });
    return () => window.removeEventListener("resize", checkWidth);
  }, []);

  const handleFileProcess = useCallback((file: File) => {
    setIsNearViewport(true);
    // Client-side validation: max 5 MB and valid image types
    const validTypes = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
    if (!validTypes.includes(file.type)) {
      toast.error("Invalid file type. Please upload a PNG, JPG, WebP, or SVG logo.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File is too large. Please upload an image under 5 MB.");
      return;
    }

    const name = file.name;
    const sizeStr = `${Math.max(1, Math.round(file.size / 1024))} KB`;
    setFileName(name);
    setFileSizeFormatted(sizeStr);

    const reader = new FileReader();
    reader.onerror = () => {
      toast.error("Failed to read image file. Please try again.");
      setPhase("idle");
    };

    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setFileThumbnail(dataUrl);

      // Check reduced motion preference
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        setLogoUrl(dataUrl);
        setPhase("ready");
        setUploadProgress(100);
        setProcessedTiles([0, 1, 2, 3]);
        setLiveAnnouncement("Preview ready: 4 of 4 products");
        toast.success("Logo calibrated! Viewing live 3D print projection.");
        return;
      }

      // Step 1: Uploading state (0 to 900ms)
      setPhase("uploading");
      setUploadProgress(15);
      setProcessedTiles([]);
      setLiveAnnouncement("Uploading your logo...");

      // Clear any prior timers
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];

      const t1 = setTimeout(() => setUploadProgress(65), 350);
      const t2 = setTimeout(() => setUploadProgress(100), 750);

      // Step 2: Placing / Scanning state (~1.2s sweep starting at 900ms)
      const t3 = setTimeout(() => {
        setPhase("scanning");
        setLiveAnnouncement("Placing your logo on every product...");
        // Render 4 logo versions in background
        setLogoUrl(dataUrl);

        const isMobile = window.innerWidth < 480;
        if (isMobile) {
          // 2-column mobile: sweep top to bottom, delay by row
          const s1 = setTimeout(() => setProcessedTiles((p) => [...p, 0, 1]), 350);
          const s2 = setTimeout(() => setProcessedTiles((p) => [...p, 2, 3]), 850);
          timersRef.current.push(s1, s2);
        } else {
          // 2-column desktop: sweep left to right, delay by column
          const s1 = setTimeout(() => setProcessedTiles((p) => [...p, 0, 2]), 350);
          const s2 = setTimeout(() => setProcessedTiles((p) => [...p, 1, 3]), 850);
          timersRef.current.push(s1, s2);
        }

        // Step 3: Final State (at ~2.2s total duration)
        const t4 = setTimeout(() => {
          setPhase("ready");
          setProcessedTiles([0, 1, 2, 3]);
          setLiveAnnouncement("Preview ready: 4 of 4 products");
          toast.success("Logo calibrated! Viewing live 3D print projection.");
        }, 1300);
        timersRef.current.push(t4);
      }, 900);

      timersRef.current.push(t1, t2, t3);
    };

    reader.readAsDataURL(file);
  }, [setLogoUrl]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleReset = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    setPhase("idle");
    setLogoUrl(null);
    setFileThumbnail(null);
    setFileName("");
    setFileSizeFormatted("");
    setUploadProgress(0);
    setProcessedTiles([]);
    setLiveAnnouncement("Preview reset to plain products");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <section
      id="logo-preview"
      ref={sectionRef}
      className="relative py-8 md:py-10 bg-paper scroll-mt-20 md:scroll-mt-24 border-b border-ink/20"
    >
      {/* Hidden ARIA Live region for screen readers */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {liveAnnouncement}
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Rounded dark ink card container */}
          <div className="relative rounded-[24px] sm:rounded-[28px] lg:rounded-[32px] bg-ink text-paper p-5 sm:p-6 lg:p-8 border-2 border-ink shadow-stamp-lg overflow-hidden">
            {/* Subtle Halftone Dots */}
            <HalftoneBackground variant="subtle" className="opacity-10" />

            {/* Registration Marks on Corners */}
              <div className="absolute top-3 left-3 pointer-events-none opacity-40">
                <RegistrationMark size={20} variant="paper" />
              </div>
                <div className="absolute top-3 right-3 pointer-events-none opacity-40">
                  <RegistrationMark size={20} variant="paper" />
                </div>
                  <div className="absolute bottom-3 left-3 pointer-events-none opacity-40">
                    <RegistrationMark size={20} variant="paper" />
                  </div>
                    <div className="absolute bottom-3 right-3 pointer-events-none opacity-40">
                      <RegistrationMark size={20} variant="paper" />
                    </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
                        {/* Left Column: Eyebrow, H2, 3 Numbered Steps, Primary CTA, Trust Row */}
                          <div className="lg:col-span-6 space-y-4 text-left">
                            <span className="font-mono text-xs uppercase font-bold tracking-widest text-spot-lime">
                              PREVIEW
                            </span>

                              <h2 className="heading-section text-2xl sm:text-3xl lg:text-[36px] font-extrabold text-paper tracking-tight leading-tight">
                                See your logo on our products in <span className="text-spot-lime">10 seconds</span>
                              </h2>

                                    {/* Three Numbered Steps as Compact Cards */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                      <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1.5">
                                        <span className="font-mono text-[11px] font-bold text-ink bg-spot-lime px-2 py-0.5 rounded-full w-fit">
                                          01
                                        </span>
                                        <div className="space-y-0.5">
                                          <p className="font-sans font-bold text-xs text-paper">Upload logo</p>
                                          <p className="font-mono text-[11px] text-paper/60 leading-snug">PNG, JPG, SVG up to 5 MB</p>
                                        </div>
                                      </div>

                                          <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1.5">
                                            <span className="font-mono text-[11px] font-bold text-ink bg-spot-lime px-2 py-0.5 rounded-full w-fit">
                                              02
                                            </span>
                                            <div className="space-y-0.5">
                                              <p className="font-sans font-bold text-xs text-paper">Auto design</p>
                                              <p className="font-mono text-[11px] text-paper/60 leading-snug">Best size &amp; placement</p>
                                            </div>
                                          </div>

                                              <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-1.5">
                                                <span className="font-mono text-[11px] font-bold text-ink bg-spot-lime px-2 py-0.5 rounded-full w-fit">
                                                  03
                                                </span>
                                                <div className="space-y-0.5">
                                                  <p className="font-sans font-bold text-xs text-paper">Preview &amp; order</p>
                                                  <p className="font-mono text-[11px] text-paper/60 leading-snug">Instant mockup &amp; proof</p>
                                                </div>
                                              </div>
                                          </div>

                                          {/* Primary Action Button */}
                                          <div>
                                            <button
                                              type="button"
                                              onClick={() => fileInputRef.current?.click()}
                                              className="w-full sm:w-auto min-h-[46px] px-7 py-3 rounded-sm bg-spot-lime text-ink font-mono text-sm font-bold uppercase shadow-stamp hover:shadow-stamp-hover active:translate-x-[2px] active:translate-y-[2px] transition-all flex items-center justify-center gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet"
                                            >
                                              <Sparkles className="h-4 w-4 text-violet" />
                                              <span>Generate my free preview</span>
                                              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                            </button>
                                          </div>

                                          {/* Small Trust Verification Row */}
                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono text-paper/70">
                                              <span className="inline-flex items-center gap-1.5">
                                                <Check className="w-3.5 h-3.5 text-spot-lime shrink-0" />
                                                <span>100% free</span>
                                              </span>
                                              <span className="inline-flex items-center gap-1.5">
                                                <Check className="w-3.5 h-3.5 text-spot-lime shrink-0" />
                                                <span>No design skills needed</span>
                                              </span>
                                              <span className="inline-flex items-center gap-1.5">
                                                <Check className="w-3.5 h-3.5 text-spot-lime shrink-0" />
                                                <span>Works on mobile</span>
                                              </span>
                                            </div>
                                          </div>

                                          {/* Right Column: Existing Preview Panel Moved Here with Sweeping Scan Line */}
                                              <div className="lg:col-span-6">
                                                <div className="p-4 sm:p-5 border-2 border-ink bg-paper-pure rounded-2xl shadow-stamp relative text-ink">
                                                  <CropCorners offset={6} length={12} />

                                                  {/* Panel Header */}
                                                    <div className="flex items-center justify-between border-b border-ink/15 pb-2.5 mb-3">
                                                      <div className="flex items-center gap-2">
                                                        <RegistrationMark size={16} variant="violet" />
                                                        <span className="font-mono text-xs uppercase font-bold text-ink">
                                                          10-Second Live Preview
                                                        </span>
                                                      </div>

                                                      {phase !== "idle" && (
                                                        <button
                                                          type="button"
                                                          onClick={handleReset}
                                                          className="px-2.5 py-1 rounded-sm border border-ink/30 text-[11px] font-mono uppercase font-bold text-ink hover:bg-ink/5 flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-violet"
                                                          title="Reset preview to plain products"
                                                        >
                                                          <RefreshCw className="h-3 w-3" />
                                                          <span>Reset</span>
                                                        </button>
                                                      )}
                                                    </div>

                                                    {/* Hidden File Input */}
                                                    <input
                                                      ref={fileInputRef}
                                                      type="file"
                                                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                                      onChange={(e) => {
                                                        if (e.target.files && e.target.files[0]) {
                                                          handleFileProcess(e.target.files[0]);
                                                        }
                                                      }}
                                                      className="hidden"
                                                    />

                                                    {/* Drop Zone: Switches between interactive drop zone and active file row */}
                                                    {phase === "idle" ? (
                                                      <div
                                                        role="button"
                                                        tabIndex={0}
                                                        aria-label="Upload brand logo file"
                                                        onKeyDown={(e) => {
                                                          if (e.key === "Enter" || e.key === " ") {
                                                            e.preventDefault();
                                                            fileInputRef.current?.click();
                                                          }
                                                        }}
                                                        onDragOver={(e) => {
                                                          e.preventDefault();
                                                          setIsDragging(true);
                                                          setIsNearViewport(true);
                                                        }}
                                                        onDragLeave={() => setIsDragging(false)}
                                                        onDrop={handleDrop}
                                                        onClick={() => fileInputRef.current?.click()}
                    className={`p-2.5 border-2 border-dashed rounded-sm text-center cursor-pointer transition-colors mb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet ${isDragging
                                                          ? "border-violet bg-violet/5"
                                                          : "border-ink/30 bg-paper hover:border-violet"
                                                          }`}
                                                      >
                                                        <div className="flex items-center justify-center gap-2 text-xs font-mono text-ink">
                                                          <UploadCloud className="h-4 w-4 text-violet" />
                                                          <span className="font-bold">
                                                            Drop your brand logo here (PNG, JPG, SVG up to 5MB)
                                                          </span>
                                                        </div>
                                                      </div>
                                                    ) : (
                                                        <div className="p-2.5 border border-ink/20 bg-paper rounded-lg mb-3">
                                                          <div className="flex items-center justify-between mb-2">
                                                            <div className="flex items-center gap-2.5 min-w-0">
                                                              {fileThumbnail && (
                                                                // eslint-disable-next-line @next/next/no-img-element
                                                                <img
                                                                  src={fileThumbnail}
                                                                  alt="Logo"
                                                                  className="w-8 h-8 rounded object-contain bg-white border border-ink/10 shrink-0 p-0.5"
                                                                />
                                                              )}
                                                              <div className="min-w-0">
                                                                <p className="font-mono text-xs font-bold text-ink truncate">
                                                                  {fileName || "logo-upload"}
                                                                </p>
                                                                <p className="font-mono text-[10px] text-ink/60">
                                                                  {fileSizeFormatted} · {phase === "uploading" ? "Uploading..." : "Uploaded"}
                                                                </p>
                                                              </div>
                                                            </div>

                                                            <button
                                                              type="button"
                                                              onClick={() => fileInputRef.current?.click()}
                                                              className="px-2 py-1 text-[11px] font-mono text-violet hover:underline shrink-0"
                                                            >
                                                              Change
                                                            </button>
                                                          </div>

                                                          {/* Progress Bar */}
                                                          <div className="w-full h-1.5 bg-ink/10 rounded-full overflow-hidden">
                                                            <div
                                                              className="h-full bg-gradient-to-r from-violet to-spot-lime transition-all duration-300 ease-out"
                                                              style={{ width: `${uploadProgress}%` }}
                                                            />
                                                          </div>
                                                        </div>
                )}

                                                        {/* Status Indicator Line Above Tiles */}
                                                          <div className="flex items-center justify-between text-xs font-mono text-ink mb-2 min-h-[20px]">
                                                            <div className="flex items-center gap-1.5">
                                                              {phase === "uploading" && (
                                                                <>
                                                                  <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                                                                  <span className="font-semibold text-ink">Uploading your logo...</span>
                                                                </>
                                                              )}
                                                              {phase === "scanning" && (
                                                                <>
                                                                  <div className="w-2 h-2 rounded-full bg-violet animate-ping" />
                                                                  <span className="font-semibold text-violet">Placing your logo on every product...</span>
                                                                </>
                                                              )}
                                                              {phase === "ready" && (
                                                                <>
                                                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                                                  <span className="font-bold text-ink">Preview ready: 4 of 4 products</span>
                                                                </>
                                                              )}
                                                              {phase === "idle" && (
                                                                <span className="text-ink/60 font-medium">These are plain products...</span>
                                                              )}
                                                            </div>

                                                            {phase === "ready" && (
                                                              <span className="text-[11px] text-ink/60">Carried to customizer</span>
                                                            )}
                                                          </div>

                                                          {/* 4 Product Tiles Grid with Sweeping Scan Line */}
                                                          <div className="relative overflow-hidden rounded-xs border border-ink/15 p-2 bg-paper">
                                                            {/* Single Sweeping Scan Line (Transforms only) */}
                                                            {phase === "scanning" && (
                                                              <div
                                                                aria-hidden="true"
                                                                className={cn(
                                                                  "pointer-events-none absolute inset-0 z-20 overflow-hidden",
                                                                  isMobileGrid ? "animate-scan-vertical" : "animate-scan-horizontal"
                                                                )}
                                                              >
                                                                {isMobileGrid ? (
                                                                  <div className="absolute left-0 right-0 bottom-0 h-[2px]">
                                                                    <div className="w-full h-full bg-gradient-to-r from-violet via-spot-lime to-violet shadow-[0_0_12px_#D8FF3F]" />
                                                                    <div className="absolute left-1/2 -translate-x-1/2 -bottom-2 w-4 h-4 rounded-full bg-violet border-2 border-spot-lime shadow-[0_0_8px_#D8FF3F] flex items-center justify-center">
                                                                      <Plus className="w-2.5 h-2.5 text-spot-lime stroke-[3]" />
                                                                    </div>
                                                                  </div>
                                                                ) : (
                                                                  <div className="absolute top-0 bottom-0 right-0 w-[2px]">
                                                                    <div className="w-full h-full bg-gradient-to-b from-violet via-spot-lime to-violet shadow-[0_0_12px_#D8FF3F]" />
                                                                    <div className="absolute top-1/2 -translate-y-1/2 -right-2 w-4 h-4 rounded-full bg-violet border-2 border-spot-lime shadow-[0_0_8px_#D8FF3F] flex items-center justify-center">
                                                                      <Plus className="w-2.5 h-2.5 text-spot-lime stroke-[3]" />
                                                                    </div>
                                                                  </div>
                                                                )}
                                                              </div>
                                                            )}

                                                            {/* Grid of 4 Tiles: 2 columns */}
                                                            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                                                              {PREVIEW_TEMPLATES.map((item, idx) => {
                                                                const isProcessed = processedTiles.includes(idx);

                                                                return (
                                                                  <Link
                                                                    key={item.id}
                                                                    href={`/design/${item.slug}`}
                                                                    className="p-2 border border-ink/20 bg-paper-pure rounded-xs flex flex-col items-center justify-between text-center relative group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet transition-shadow hover:shadow-stamp-sm"
                                                                    title={`Customise ${item.name}`}
                                                                  >
                                                                    {/* "BEFORE, PLAIN" Tag on the First Tile before upload */}
                                                                    {phase === "idle" && idx === 0 && (
                                                                      <span className="absolute top-1.5 left-1.5 z-10 px-1.5 py-0.5 rounded bg-ink text-white font-mono text-[9px] font-bold uppercase tracking-wider shadow-xs pointer-events-none">
                                                                        BEFORE, PLAIN
                                                                      </span>
                                                                    )}

                                                                    {/* Round Check Badge on processed tiles */}
                                                                    {isProcessed && (
                                                                      <div
                                                                        className="absolute top-1.5 right-1.5 z-10 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-md animate-in zoom-in-50 duration-200 pointer-events-none"
                                                                        aria-label="Logo placed"
                                                                      >
                                                                        <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 stroke-[3]" />
                                                                      </div>
                                                                    )}

                                                                      {/* Fixed Height Photo Container */}
                                                                      <div className="relative h-[110px] sm:h-[125px] w-full flex items-center justify-center p-1 overflow-hidden">
                                                                        {/* Layer 1: Plain Product Photo */}
                                                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                                                        <img
                                                                          src={`/products/${item.slug}/card.webp`}
                                                                          alt={item.name}
                                                                          className={cn(
                                                                            "w-full h-full object-contain transition-opacity duration-300",
                                                                            isProcessed && logoUrl ? "opacity-0" : "opacity-100"
                                                                          )}
                                                                          loading="lazy"
                                                                        />

                                                                        {/* Layer 2: Live Rendered Canvas Mockup with Visitor Logo */}
                                                                        {isNearViewport && (
                                                                          <div
                                                                            className={cn(
                                                                              "absolute inset-0 w-full h-full flex items-center justify-center transition-opacity duration-400 ease-out",
                                                                              isProcessed && logoUrl ? "opacity-100" : "opacity-0 pointer-events-none"
                                                                            )}
                                                                          >
                                                                            <ProductMockup
                                                                              slug={item.slug}
                                                                              template={item.template}
                                                                              color={item.color}
                                                                              logoUrl={logoUrl}
                                                                              className="max-h-full max-w-full drop-shadow-xs transition-transform group-hover:scale-105"
                                                                            />
                                                                          </div>
                                                                        )}
                                                                      </div>

                                                                      <span className="font-mono text-[10px] text-ink/80 uppercase font-semibold truncate w-full mt-1.5">
                                                                        {item.name}
                                                                      </span>
                                                                  </Link>
                                                                );
                                                              })}
                                                            </div>
                                                          </div>

                                                          {/* Footer Badges */}
                                                            <div className="mt-3 pt-2.5 border-t border-ink/10 flex items-center justify-between text-xs font-mono text-ink/80">
                                                              <span className="flex items-center gap-1.5 text-spot-lime-dark font-bold">
                                                                <CheckCircle2 className="h-4 w-4" />
                                                                <span>Clipped to vector print zone</span>
                                                              </span>
                                                              <span className="text-[11px] text-ink/60">Carried to customizer</span>
                                                            </div>
                                                          </div>
                                                        </div>
                                                      </div>
          </div>
                                                </div>
                                              </section>
                                              );
}
