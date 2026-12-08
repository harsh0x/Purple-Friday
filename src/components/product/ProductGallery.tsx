"use client";

import React, { useState, useEffect, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Maximize2, X, ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import { ProductMockup } from "@/components/mockup/ProductMockup";
import { getMerchPhotoMeta, isRealMerchPhoto } from "@/lib/merch-photos";

interface ProductGalleryProps {
  template: string;
  slug?: string;
  selectedColor?: string;
  selectedImage?: string;
  selectedImages?: string[];
  initialView?: "front" | "back";
  onViewChange?: (view: "front" | "back") => void;
  productName: string;
  isApparel?: boolean;
}

export function ProductGallery({
  template,
  slug,
  selectedColor = "#FFFFFF",
  selectedImage,
  selectedImages,
  initialView = "front",
  onViewChange,
  productName,
  isApparel = false,
}: ProductGalleryProps) {
  const hasRealPhoto = isRealMerchPhoto(selectedImage);
  const hasMultipleViews = !hasRealPhoto || (selectedImages ? selectedImages.length > 1 : false);
  const photoMeta = getMerchPhotoMeta(selectedImage);
  const isSmallPhoto = Boolean(hasRealPhoto && photoMeta && photoMeta.width < 800);
  const canZoom = !isSmallPhoto;
  const imgClass = photoMeta?.isLifestyle
    ? "w-full h-full object-cover transition-opacity duration-200"
    : isSmallPhoto
      ? `w-auto h-auto max-w-full max-h-full object-contain ${photoMeta?.isNearWhite ? "mix-blend-multiply" : ""} drop-shadow-sm transition-opacity duration-200`
      : `w-full h-full max-h-[460px] max-w-[460px] object-contain ${photoMeta?.isNearWhite ? "mix-blend-multiply" : ""} drop-shadow-sm transition-opacity duration-200`;
  const [activeView, setActiveView] = useState<"front" | "back">(hasMultipleViews ? initialView : "front");
  const updateView = (next: "front" | "back") => {
    setActiveView(next);
    onViewChange?.(next);
  };
  const [isZooming, setIsZooming] = useState<boolean>(false);
  const [zoomState, setZoomState] = useState({ px: 0, py: 0, w: 0, h: 0 });
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const LENS_SIZE = 140;
  const LENS_RADIUS = LENS_SIZE / 2;
  const ZOOM_SCALE = 2.5;

  // Keep stage dimensions accurate on resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setZoomState((prev) => ({ ...prev, w: rect.width, h: rect.height }));
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Mouse move for desktop zoom lens (exact pixel coordinates relative to stage)
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const px = Math.min(Math.max(e.clientX - rect.left, 0), rect.width);
    const py = Math.min(Math.max(e.clientY - rect.top, 0), rect.height);
    setZoomState({ px, py, w: rect.width, h: rect.height });
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        setActiveView((prev) => (prev === "front" ? "back" : "front"));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="flex flex-col gap-3 select-none">
      {/* Main Photographic Stage */}
      <div
        ref={containerRef}
        onMouseEnter={() => canZoom && setIsZooming(true)}
        onMouseLeave={() => setIsZooming(false)}
        onMouseMove={(e) => canZoom && handleMouseMove(e)}
        className={`relative aspect-[4/5] w-full border-2 border-ink overflow-hidden shadow-stamp group ${canZoom ? "cursor-crosshair" : "cursor-default"} ${!photoMeta || photoMeta.isNearWhite ? "bg-[#F5F3EF]" : ""}`}
        style={photoMeta && !photoMeta.isNearWhite ? { backgroundColor: photoMeta.bgColor } : undefined}
      >
        {/* Registration Marks Motif */}
        <span className="absolute top-2 left-2 font-mono text-[10px] text-ink/30 z-10 pointer-events-none">
          + PROOF_FRAME
        </span>
        <span className="absolute top-2 right-2 font-mono text-[10px] text-ink/30 z-10 pointer-events-none">
          {activeView === "front" ? "VIEW: FRONT" : "VIEW: REAR"} +
        </span>

        {/* Real Product Photo with Logo Compositing */}
        <div className={`h-full w-full flex items-center justify-center relative ${photoMeta?.isLifestyle ? "p-0" : "p-4"}`}>
          {hasRealPhoto && selectedImage && activeView === "front" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={selectedImage}
              alt={productName}
              className={imgClass}
            />
          ) : (
            <ProductMockup
              slug={slug}
              template={template}
              color={selectedColor}
              view={activeView}
              size="gallery"
              showBadge
              className="w-full h-full max-h-[460px] max-w-[460px]"
            />
          )}

            {/* Desktop Hover Zoom Lens (Magnifies 2.5x centered at exact cursor position) */ }
          {canZoom && isZooming && zoomState.w > 0 && zoomState.h > 0 && (
            <div
              className={`hidden lg:block absolute pointer-events-none rounded-full border-2 border-ink shadow-2xl overflow-hidden z-30 ${!photoMeta || photoMeta.isNearWhite ? "bg-[#F5F3EF]" : ""}`}
              style={{
                width: LENS_SIZE,
                height: LENS_SIZE,
                left: zoomState.px - LENS_RADIUS,
                top: zoomState.py - LENS_RADIUS,
                ...(photoMeta && !photoMeta.isNearWhite ? { backgroundColor: photoMeta.bgColor } : {}),
              }}
            >
              <div
                className={`flex items-center justify-center relative ${photoMeta?.isLifestyle ? "p-0" : "p-4"}`}
                style={{
                  width: zoomState.w,
                  height: zoomState.h,
                  transform: `translate(${LENS_RADIUS - zoomState.px * ZOOM_SCALE}px, ${LENS_RADIUS - zoomState.py * ZOOM_SCALE}px) scale(${ZOOM_SCALE})`,
                  transformOrigin: "0 0",
                }}
              >
                {hasRealPhoto && selectedImage && activeView === "front" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedImage}
                    alt=""
                    aria-hidden="true"
                    className={imgClass}
                  />
                ) : (
                  <ProductMockup
                    slug={slug}
                    template={template}
                    color={selectedColor}
                    view={activeView}
                    size="gallery"
                    showBadge
                    className="w-full h-full max-h-[460px] max-w-[460px]"
                  />
                )}
              </div>
            </div>
          )}

          {/* Fabric Macro Inset Bubble ("Real image" lens) */}
          <div className="absolute bottom-4 left-4 z-20 flex items-center gap-2">
            <div className="h-16 w-16 rounded-full border-2 border-ink overflow-hidden shadow-stamp-sm bg-white/90 backdrop-blur-xs relative group/lens">
              <div className="w-full h-full scale-[2.2] origin-center flex items-center justify-center">
                {hasRealPhoto && selectedImage && activeView === "front" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedImage}
                    alt=""
                    aria-hidden="true"
                    className={`w-full h-full object-contain ${photoMeta?.isNearWhite ? "mix-blend-multiply" : ""}`}
                  />
                ) : (
                  <ProductMockup
                    slug={slug}
                    template={template}
                    color={selectedColor}
                    view={activeView}
                    size="thumb"
                    className="w-full h-full"
                  />
                )}
              </div>
              <div className="absolute inset-0 bg-ink/10 flex items-center justify-center opacity-0 group-hover/lens:opacity-100 transition-opacity">
                <ZoomIn className="h-4 w-4 text-white" />
              </div>
            </div>
            <span className="font-mono text-[10px] uppercase font-bold text-ink/70 bg-white/80 px-1.5 py-0.5 rounded-xs border border-ink/20 shadow-xs">
              Fabric Weave 2.5x
            </span>
          </div>
        </div>

        {/* Left & Right Switcher Arrows for Multi-View Products */}
        {hasMultipleViews && (
          <>
            <button
              type="button"
              onClick={() => updateView(activeView === "front" ? "back" : "front")}
              aria-label="Previous View"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full border-2 border-ink bg-white/90 text-ink hover:bg-violet hover:text-white flex items-center justify-center shadow-stamp-sm transition-all"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => updateView(activeView === "front" ? "back" : "front")}
              aria-label="Next View"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full border-2 border-ink bg-white/90 text-ink hover:bg-violet hover:text-white flex items-center justify-center shadow-stamp-sm transition-all"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Fullscreen Expand Action */}
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Open Fullscreen Lightbox"
          className="absolute bottom-3 right-3 z-20 h-8 w-8 rounded-xs border-2 border-ink bg-white text-ink hover:bg-spot-lime flex items-center justify-center shadow-stamp-sm transition-colors"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>

      {/* Available Sizes Strip under the photo (Matches reference screenshot) */}
      {isApparel && (
        <div className="flex items-center justify-center gap-2 py-1.5 px-3 bg-paper-pure border border-ink/20 rounded-xs font-mono text-xs text-ink/80">
          <span className="font-bold text-[11px] text-ink uppercase">Available Sizes:</span>
          {["S", "M", "L", "XL", "2XL", "3XL", "4XL"].map((sz) => (
            <span
              key={sz}
              className="px-2 py-0.5 bg-paper rounded-xs border border-ink/20 font-bold text-[11px]"
            >
              {sz}
            </span>
          ))}
        </div>
      )}

      {/* View Switcher Thumbnails (hidden when single view) */}
      {hasMultipleViews && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => updateView("front")}
            className={`py-2 px-3 border-2 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${activeView === "front"
              ? "border-violet bg-violet text-white shadow-stamp-sm"
              : "border-ink/20 bg-white text-ink hover:border-ink"
              }`}
          >
            <span>Front View (Chest)</span>
          </button>
          <button
            type="button"
            onClick={() => updateView("back")}
            className={`py-2 px-3 border-2 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${activeView === "back"
              ? "border-violet bg-violet text-white shadow-stamp-sm"
              : "border-ink/20 bg-white text-ink hover:border-ink"
              }`}
          >
            <span>Rear View (Upper Back)</span>
          </button>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      <Dialog.Root open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-sm" />
          <Dialog.Content className="fixed inset-4 sm:inset-12 z-50 bg-paper-pure border-2 border-ink p-6 rounded-sm shadow-2xl flex flex-col items-center justify-center max-w-4xl mx-auto my-auto overflow-hidden">
            <div className="w-full flex items-center justify-between pb-3 border-b border-ink/20 mb-4">
              <span className="font-display font-black text-lg text-ink">
                {productName} — 1:1 Scale Inspection
              </span>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close Lightbox"
                  className="p-1 border border-ink rounded-xs hover:bg-paper"
                >
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>

            <div className="flex-1 w-full flex items-center justify-center max-h-[70vh]">
              <ProductMockup
                slug={slug}
                template={template}
                color={selectedColor}
                view={activeView}
                size="gallery"
                showBadge
                className="w-full h-full max-w-2xl max-h-full"
              />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
