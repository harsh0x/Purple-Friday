"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, ShieldCheck, ShoppingCart, Heart, Share2, AlertCircle, Zap } from "lucide-react";
import { CATALOGUE_SEED_PRODUCTS } from "@/server/products/catalogue-seed-data";
import { toast } from "sonner";
import { ProductGallery } from "./ProductGallery";
import { OptionSelectors, ColorOption, ShapeOption } from "./OptionSelectors";
import { QuantityPriceTiers, PriceTier } from "./QuantityPriceTiers";
import { ApparelSizePicker } from "./ApparelSizePicker";
import { LogoUploadBox, UploadedLogoData } from "./LogoUploadBox";
import { DeliveryEstimator } from "./DeliveryEstimator";
import { ProductAccordionTabs } from "./ProductAccordionTabs";
import { ProductReviewsSection } from "./ProductReviewsSection";
import { StickyMobileBar } from "./StickyMobileBar";
import { ProductCard, ProductCardData } from "./ProductCard";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { formatINR, calculateDiscountPercent } from "@/lib/utils";
import { isRealMerchPhoto } from "@/lib/merch-photos";
import { categoryHref } from "@/lib/urls";

// Complete 15-color studio palette as specified by user
const STORE_PALETTE: ColorOption[] = [
  { name: "Black", hex: "#15101F" },
  { name: "Navy", hex: "#1B2A4A" },
  { name: "Red", hex: "#C81E1E" },
  { name: "Grey", hex: "#9E9E9E" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Maroon", hex: "#800020" },
  { name: "Royal Blue", hex: "#2B4C7E" },
  { name: "Orange", hex: "#F97316" },
  { name: "Purple", hex: "#6A2CFF" },
  { name: "Pink", hex: "#EC4899" },
  { name: "Yellow", hex: "#EAB308" },
  { name: "Sky Blue", hex: "#38BDF8" },
  { name: "Dark Green", hex: "#14532D" },
  { name: "Lime", hex: "#A3E635" },
  { name: "Green", hex: "#16A34A" },
];

export interface ProductDetailProps {
  product: {
    id: string;
    slug: string;
    name: string;
    shortName: string;
    categorySlug?: string;
    description: string;
    badges: string[];
    specChips: string[];
    audience: string;
    minQty: number;
    qtyStep: number;
    mrp: number;
    basePrice: number;
    printMethod: string;
    template: string;
    rating: number;
    reviewCount: number;
    colors: ColorOption[];
    priceTiers: PriceTier[];
  };
  relatedProducts: ProductCardData[];
  initialColor?: string;
  initialView?: "front" | "back";
}

  function resolveColorHex(colors: ColorOption[], target?: string): string {
    if (!colors || colors.length === 0) return "#FFFFFF";
    if (!target) return colors[0].hex;
    const norm = target.trim().toLowerCase();
    const exact = colors.find(
      (c) => c.name.toLowerCase() === norm || c.hex.toLowerCase() === norm
    );
    if (exact) return exact.hex;
    const partial = colors.find((c) => c.name.toLowerCase().includes(norm));
    return partial ? partial.hex : colors[0].hex;
  }

  export function ProductDetailView({
    product,
    relatedProducts,
    initialColor,
    initialView = "front",
  }: ProductDetailProps) {
    const router = useRouter();
    const { addItem, openCart } = useCart();
    const { isInWishlist, toggleWishlist } = useWishlist();

    // Category Flags
    const isBadge =
      product.template.includes("badge") ||
      product.categorySlug === "magnetic-badges";
    const isTshirt =
      product.template.includes("tee") ||
      product.template.includes("polo") ||
      product.categorySlug === "t-shirts" ||
      product.categorySlug === "round-neck-t-shirts" ||
      product.categorySlug === "polo-shirts";
    const isApparel =
      isTshirt ||
      product.template.includes("hoodie") ||
      product.categorySlug === "hoodies";
    const isCap =
      product.template.includes("cap") || product.categorySlug === "caps";
    const isCorporateGift =
      product.categorySlug === "corporate-gifts" ||
      product.template.includes("bottle") ||
      product.template.includes("notebook") ||
      product.template.includes("pen") ||
      product.template.includes("keychain");

    // Color options: use product's real color photos if present; for single-color apparel/cap variants,
    // expose the full category colour palette so users can switch colours right on the product page.
    const hasRealColorPhotos = isRealMerchPhoto(
      product.colors?.[0]?.images?.[0]
    );
    const effectiveColors: ColorOption[] = useMemo(() => {
      const baseColors =
        hasRealColorPhotos || !isApparel ? product.colors : STORE_PALETTE;
      if ((isApparel || isCap) && baseColors.length <= 1) {
        const masterSlug =
          product.categorySlug === "polo-shirts" || product.template.includes("polo")
            ? "executive-pique-polo"
            : product.categorySlug === "hoodies" || product.template.includes("hoodie")
            ? "classic-pullover-hoodie"
            : product.categorySlug === "caps" || product.template.includes("cap")
            ? "structured-cotton-twill-cap"
            : "classic-crewneck-tshirt";
        const master = CATALOGUE_SEED_PRODUCTS.find((p) => p.slug === masterSlug);
        if (master?.colors?.length) {
          const first = baseColors[0];
          const masterMatch = first
            ? master.colors.find(
                (c) =>
                  c.name.toLowerCase() === first.name.toLowerCase() ||
                  c.hex.toLowerCase() === first.hex.toLowerCase()
              )
            : undefined;
          const ordered = masterMatch
            ? [masterMatch, ...master.colors.filter((c) => c !== masterMatch)]
            : first
            ? [first, ...master.colors.filter((c) => c.hex.toLowerCase() !== first.hex.toLowerCase())]
            : master.colors;
          return ordered;
        }
      }
      return baseColors;
    }, [hasRealColorPhotos, isApparel, isCap, product.colors, product.categorySlug, product.template]);

    // State
    const [quantity, setQuantity] = useState<number>(product.minQty);
  const [selectedColor, setSelectedColor] = useState<string>(() =>
        resolveColorHex(effectiveColors, initialColor)
      );

    useEffect(() => {
      if (initialColor) {
        setSelectedColor(resolveColorHex(effectiveColors, initialColor));
      }
    }, [initialColor, effectiveColors]);

    // Preload other colour photos on idle
    useEffect(() => {
      if (typeof window === "undefined") return;
      const run = () => {
        for (const c of effectiveColors) {
          for (const src of c.images || []) {
            const img = new window.Image();
            img.src = src;
          }
        }
      };
      const timer = setTimeout(run, 400);
      return () => clearTimeout(timer);
    }, [effectiveColors]);

    // Sync ?colour= & ?view= in URL on change
    const [activeGalleryView, setActiveGalleryView] = useState<"front" | "back">(initialView);
    useEffect(() => {
      if (typeof window === "undefined") return;
      const activeColorObj = effectiveColors.find(
        (c) => c.hex.toLowerCase() === selectedColor.toLowerCase()
      );
      if (!activeColorObj) return;
      const url = new URL(window.location.href);
      url.searchParams.set("colour", activeColorObj.name);
      url.searchParams.set("view", activeGalleryView);
      window.history.replaceState({}, "", url.toString());
    }, [selectedColor, activeGalleryView, effectiveColors]);
    const [selectedShape, setSelectedShape] = useState<string>(() => {
      if (product.slug === "matte-rectangle-name-badge") return "rect";
      if (product.slug === "metallic-gold-lapel-badge") return "contour";
      if (product.slug === "clear-acrylic-conference-badge") return "square";
      return "circle";
    });
    const [selectedSize, setSelectedSize] = useState<string>("L");
    const [selectedFinish, setSelectedFinish] = useState<string>("gloss");
    const [selectedEngraving, setSelectedEngraving] = useState<string>("laser-mirror");

    // Apparel Size-Wise Distribution State
    const [sizeSplit, setSizeSplit] = useState<Record<string, number>>({
      L: product.minQty,
    });
    const [uploadedLogo, setUploadedLogo] = useState<UploadedLogoData | null>(null);
    const [specialInstructions, setSpecialInstructions] = useState<string>("");

    const totalSizeSelected = Object.values(sizeSplit).reduce((sum, n) => sum + (n || 0), 0);
    const sizeSplitMatches = !isApparel || totalSizeSelected === quantity;

    // Handle Quantity Change from Tier Stepper
    const handleQuantityChange = (newQty: number) => {
      setQuantity(newQty);
      if (isApparel) {
        // Re-allocate remaining or default to L
        setSizeSplit({ L: newQty });
      }
    };

    // Sync Order Quantity up when user allocates more pieces across sizes
    const handleSizeSplitChange = (newSplit: Record<string, number>) => {
      setSizeSplit(newSplit);
      const newTotal = Object.values(newSplit).reduce((sum, n) => sum + (n || 0), 0);
      if (newTotal >= product.minQty && newTotal !== quantity) {
        setQuantity(newTotal);
      }
    };

    const isFavorited = isInWishlist(product.slug);

    // Compute active unit price based on quantity
    const activeTier =
      product.priceTiers.find((t) => {
        if (t.maxQty === null) return quantity >= t.minQty;
        return quantity >= t.minQty && quantity <= t.maxQty;
      }) || product.priceTiers[0];

    const unitPrice = activeTier ? activeTier.unitPrice : product.basePrice;
    const lineTotal = quantity * unitPrice;
    const discountPercent = calculateDiscountPercent(product.mrp, unitPrice);

    // Dynamic Options: Badge Shapes
    const shapes: ShapeOption[] = isBadge
      ? [
        { id: "contour", name: "Logo Cutout", description: "Contour Die Cut", icon: "contour" },
        { id: "circle", name: "Circle", description: "58mm Standard", icon: "circle" },
        { id: "square", name: "Square", description: "50x50mm Edge", icon: "square" },
        { id: "rect", name: "Rectangle", description: "70x25mm Name", icon: "rect" },
      ]
      : [];

    // Determine effective photo slug (Badges switch photo based on shape card!)
    let effectivePhotoSlug = product.slug;
    if (isBadge) {
      if (selectedShape === "rect") effectivePhotoSlug = "matte-rectangle-name-badge";
      else if (selectedShape === "contour") effectivePhotoSlug = "metallic-gold-lapel-badge";
      else if (selectedShape === "square") effectivePhotoSlug = "clear-acrylic-conference-badge";
      else effectivePhotoSlug = "round-gloss-badge-58mm";
    }

    const nonApparelSizes = isBadge ? ["44mm", "58mm", "70x25mm"] : [];

    // Direct Add to Cart / Buy Now helper
    const addConfiguredItemToCart = (): boolean => {
      if (isApparel && !sizeSplitMatches) {
        toast.error(`Please allocate sizes to match your quantity of ${quantity} pcs!`);
        return false;
      }

      const activeColorObj = effectiveColors.find(
        (c) => c.hex.toLowerCase() === selectedColor.toLowerCase()
      );
      const selectedColorName = activeColorObj?.name || "Standard";
      const resolvedImage = activeColorObj?.images?.[0] || effectiveColors[0]?.images?.[0];

      const sizeSummary = isApparel
        ? Object.entries(sizeSplit)
          .filter(([, count]) => count > 0)
          .map(([s, count]) => `${s}: ${count}`)
          .join(", ")
        : selectedSize;

      const optionKey = `${product.slug}-${selectedColorName}-${sizeSummary}-${selectedShape}-${selectedFinish}-${selectedEngraving}-${uploadedLogo?.uploadId || "no-logo"}`;

      addItem({
        productId: product.id,
        optionKey,
        qty: quantity,
        name: product.name,
        slug: product.slug,
        unitPrice,
        template: product.template,
        image: resolvedImage,
        designId: uploadedLogo?.uploadId,
        options: {
          Colour: selectedColorName,
          ...(isApparel ? { "Size Distribution": sizeSummary } : {}),
          ...(isBadge ? { Shape: selectedShape, Finish: selectedFinish, Size: selectedSize } : {}),
          ...(isCorporateGift ? { Engraving: selectedEngraving } : {}),
          ...(uploadedLogo
            ? { "Logo File": uploadedLogo.filename, artworkUrl: uploadedLogo.url }
            : {}),
          ...(specialInstructions.trim()
            ? { "Special Instructions": specialInstructions.trim() }
            : {}),
        },
      });
      return true;
    };

    const handleAddToCart = () => {
      if (!addConfiguredItemToCart()) return;
      toast.success(`Added ${quantity}x ${product.shortName} to your cart!`);
      openCart();
    };

    const handleBuyNow = () => {
      if (!addConfiguredItemToCart()) return;
      router.push("/checkout");
    };

    // Web Share API
    const handleShare = async () => {
      if (typeof window !== "undefined" && navigator.share) {
        try {
          await navigator.share({
            title: product.name,
            text: `Check out ${product.name} on Purple Friday:`,
            url: window.location.href,
          });
        } catch {
          // Ignored
        }
      } else if (typeof window !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("Product URL copied to clipboard!");
      }
    };

    return (
      <div className="bg-paper min-h-screen pb-24 lg:pb-0">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="border-b border-ink/20 bg-paper-pure px-4 md:px-8 py-3 text-xs font-mono text-ink/70"
        >
          <div className="mx-auto max-w-7xl flex items-center gap-2">
            <Link href="/" className="hover:text-violet transition-colors">
              Home
            </Link>
            <span>/</span>
            {product.categorySlug && (
              <>
                <Link
                  href={categoryHref(product.categorySlug)}
                  className="hover:text-violet transition-colors capitalize"
                >
                  {product.categorySlug.replace(/-/g, " ")}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="text-ink font-bold truncate">{product.name}</span>
          </div>
        </nav>

        {/* Main Viewport Grid */}
        <div className="mx-auto max-w-7xl px-4 md:px-8 py-8 md:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Column: Real Photographic Gallery & Zoom Stage (6 cols) */}
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              <ProductGallery
                template={product.template}
                slug={effectivePhotoSlug}
                selectedColor={selectedColor}
                selectedImage={
                  isBadge && hasRealColorPhotos
                    ? `/products/badges/magnetic/${selectedShape}-front-800.webp`
                    : effectiveColors.find(
                        (c) => c.hex.toLowerCase() === selectedColor.toLowerCase()
                      )?.images?.[0]
                }
                selectedImages={
                  isBadge && hasRealColorPhotos
                    ? [`/products/badges/magnetic/${selectedShape}-front-800.webp`]
                    : effectiveColors.find(
                        (c) => c.hex.toLowerCase() === selectedColor.toLowerCase()
                      )?.images
                }
                initialView={initialView}
                onViewChange={setActiveGalleryView}
                productName={product.name}
                isApparel={isApparel}
              />
            </div>

            {/* Right Column: Product Info & Purchase Controls (6 cols) */}
            <div className="lg:col-span-6 space-y-6">
              {/* Header info */}
              <div>
                {/* Badges & Trust Chips */}
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  {product.badges.map((b) => (
                    <span
                      key={b}
                      className="font-mono text-[10px] font-bold uppercase tracking-wider bg-spot-lime text-ink px-2.5 py-0.5 border border-ink/30 rounded-xs"
                    >
                      {b}
                    </span>
                  ))}
                  <span className="font-mono text-[10px] text-ink/70 bg-ink/5 px-2.5 py-0.5 border border-ink/10 rounded-xs">
                    100% Studio Proof Included
                  </span>
                </div>

                {/* Product Title */}
                <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-extrabold text-ink leading-tight">
                  {product.name}
                </h1>

                {/* Rating & Orders Count (Rating shown only when real reviews exist) */}
                {(product.reviewCount > 0 || true) && (
                <div className="mt-2.5 flex items-center gap-3">
                  {product.reviewCount > 0 && product.rating > 0 && (
                    <>
                      <div className="flex items-center gap-1 text-violet">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`h-3.5 w-3.5 ${i < Math.round(product.rating) ? "fill-violet text-violet" : "text-ink/20"}`} />
                        ))}
                        <span className="font-mono text-xs font-bold text-ink ml-1.5">
                          {product.rating.toFixed(1)}
                        </span>
                      </div>
                      <span className="text-ink/30">•</span>
                      <span className="font-mono text-xs text-ink/70">
                        {product.reviewCount} Verified {product.reviewCount === 1 ? "Review" : "Reviews"}
                      </span>
                      <span className="text-ink/30">•</span>
                    </>
                  )}
                  <span className="font-mono text-xs text-emerald-700 font-bold flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    1,200+ runs delivered
                  </span>
                </div>
                )}
              </div>

              {/* Price Block */}
              < div className="border-2 border-ink bg-white p-4 shadow-stamp">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-3xl font-black text-ink">
                    {formatINR(unitPrice)}
                  </span>
                  <span className="font-mono text-base text-ink/40 line-through">
                    {formatINR(product.mrp)}
                  </span>
                  {discountPercent > 0 && (
                    <span className="font-mono text-xs font-bold text-ink bg-spot-lime px-2 py-0.5 border border-ink/20 rounded">
                      Save {discountPercent}%
                    </span>
                  )}
                  <span className="font-mono text-xs text-ink/60">/ piece</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs font-mono text-ink/70">
                  <span>Inclusive of all taxes (18% GST input credit eligible)</span>
                  <span>Min Order: {product.minQty} pcs</span>
                </div>
              </div>

              {/* Option Selectors: Shapes, Colours */}
              {(shapes.length > 0 || nonApparelSizes.length > 0 || isBadge || isCorporateGift || effectiveColors.length > 0) && (
              <div className="border-2 border-ink bg-white p-5 shadow-stamp space-y-6">
                <OptionSelectors
                  shapes={shapes}
                  selectedShape={selectedShape}
                  onSelectShape={setSelectedShape}
                  colors={effectiveColors}
                  selectedColor={selectedColor}
                  onSelectColor={setSelectedColor}
                  sizes={nonApparelSizes}
                  selectedSize={selectedSize}
                  onSelectSize={setSelectedSize}
                />

                {/* Custom Badges Finish Selector */}
                {isBadge && (
                  <div className="space-y-2 pt-2 border-t border-ink/10">
                    <label className="block font-mono text-xs font-bold text-ink uppercase tracking-wider">
                      Surface Finish
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "gloss", label: "Artisan Gloss" },
                        { id: "matte", label: "Anti-Glare Matte" },
                        { id: "brushed", label: "Metallic Brushed" },
                      ].map((fin) => (
                        <button
                          key={fin.id}
                          type="button"
                          onClick={() => setSelectedFinish(fin.id)}
                          className={`p-2 font-mono text-xs font-bold border-2 transition-all ${selectedFinish === fin.id
                            ? "border-ink bg-violet text-white shadow-stamp-sm"
                            : "border-ink/20 bg-white text-ink hover:border-ink"
                            }`}
                        >
                          {fin.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Corporate Gifts Engraving Selector */}
                {isCorporateGift && (
                  <div className="space-y-2 pt-2 border-t border-ink/10">
                    <label className="block font-mono text-xs font-bold text-ink uppercase tracking-wider">
                      Custom Marking Technique
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {[
                        { id: "laser-mirror", label: "Mirror Gold Laser" },
                        { id: "fiber-matte", label: "Fiber Matte Etch" },
                        { id: "blind-deboss", label: "Blind Debossing" },
                      ].map((eng) => (
                        <button
                          key={eng.id}
                          type="button"
                          onClick={() => setSelectedEngraving(eng.id)}
                          className={`p-2 font-mono text-xs font-bold border-2 transition-all ${selectedEngraving === eng.id
                            ? "border-ink bg-violet text-white shadow-stamp-sm"
                            : "border-ink/20 bg-white text-ink hover:border-ink"
                            }`}
                        >
                          {eng.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              )}

              {/* Quantity Price Tier Selector with Stepper */}
              <div className="border-2 border-ink bg-white p-5 shadow-[4px_4px_0_0_#15101F]">
                <QuantityPriceTiers
                  tiers={product.priceTiers}
                  quantity={quantity}
                  minQty={product.minQty}
                  qtyStep={product.qtyStep}
                  basePrice={product.basePrice}
                  mrp={product.mrp}
                  onQuantityChange={handleQuantityChange}
                />
              </div>

              {/* Apparel Size-Wise Quantity Picker */}
              {isApparel && (
                <ApparelSizePicker
                  targetQuantity={quantity}
                  sizeSplit={sizeSplit}
                  onChange={handleSizeSplitChange}
                  sizeChartType={
                    product.categorySlug === "hoodies" || product.template.includes("hoodie")
                      ? "hoodie"
                      : product.categorySlug === "polo-shirts" || product.template.includes("polo")
                      ? "polo"
                      : "round-neck"
                  }
                />
              )}

              {/* Logo Upload & Special Instructions */}
              <LogoUploadBox
                uploadedLogo={uploadedLogo}
                onLogoChange={setUploadedLogo}
                instructions={specialInstructions}
                onInstructionsChange={setSpecialInstructions}
              />

              {/* CTAs Block: Add to Cart & Buy Now */}
              <div className="space-y-3 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={isApparel && !sizeSplitMatches}
                    className={`w-full flex items-center justify-center gap-2 border-2 border-ink font-mono text-sm font-bold uppercase tracking-wider py-3.5 shadow-stamp-sm transition-all ${
                      isApparel && !sizeSplitMatches
                        ? "bg-paper text-ink/40 border-ink/40 cursor-not-allowed shadow-none"
                        : "bg-white text-ink hover:bg-paper hover:translate-x-[1px] hover:translate-y-[1px]"
                    }`}
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>
                      {isApparel && !sizeSplitMatches
                        ? `Select Sizes (${totalSizeSelected}/${quantity})`
                        : `Add to Cart (${quantity})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBuyNow}
                    disabled={isApparel && !sizeSplitMatches}
                    className={`w-full flex items-center justify-center gap-2 border-2 border-ink font-mono text-sm font-extrabold uppercase tracking-wider py-3.5 shadow-stamp transition-all ${
                      isApparel && !sizeSplitMatches
                        ? "bg-violet/40 text-white/70 border-ink/40 cursor-not-allowed shadow-none"
                        : "bg-violet text-white hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-stamp-hover active:translate-x-[4px] active:translate-y-[4px] active:shadow-stamp-active"
                    }`}
                  >
                    <Zap className="h-4 w-4 text-spot-lime" />
                    <span>Buy Now</span>
                  </button>
                </div>

                {/* Wishlist & Share */}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.slug)}
                    aria-label={isFavorited ? "Remove from wishlist" : "Add to wishlist"}
                    className={`h-10 px-3 rounded-sm border-2 border-ink flex items-center gap-1.5 font-mono text-xs font-bold shadow-stamp-sm hover:bg-paper transition-all ${
                      isFavorited
                        ? "bg-rose-50 text-rose-600 border-rose-600"
                        : "bg-white text-ink"
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isFavorited ? "fill-rose-600" : ""}`} />
                    <span>{isFavorited ? "Saved" : "Save"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShare}
                    aria-label="Share product"
                    className="h-10 px-3 rounded-sm border-2 border-ink bg-white text-ink hover:bg-paper flex items-center gap-1.5 font-mono text-xs font-bold shadow-stamp-sm transition-all"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>Share</span>
                  </button>
                </div>

                {/* Size mismatch helper warning */}
                {isApparel && !sizeSplitMatches && (
                  <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-violet font-semibold pt-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Please allocate all {quantity} pieces across sizes above before ordering</span>
                  </div>
                )}
              </div>

              {/* Delivery Estimator */}
              <DeliveryEstimator subtotal={lineTotal} />

              {/* Technical Specifications Accordion Tabs */}
              <ProductAccordionTabs
                specs={product.specChips.map((s) => ({ label: "Feature", value: s }))}
                printMethod={product.printMethod}
                minQty={product.minQty}
              />
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="mt-20">
          <ProductReviewsSection
            productId={product.id}
            productName={product.name}
          />
        </div>

        {/* Related Products Carousel */}
        {relatedProducts && relatedProducts.length > 0 && (
          <section className="border-t-2 border-ink bg-paper py-16 px-4 md:px-8">
            <div className="mx-auto max-w-7xl">
              <div className="mb-8">
                <span className="font-mono text-xs uppercase font-bold text-violet tracking-wider">
                  Explore More Blanks
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink mt-1">
                  Related custom merchandise
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {relatedProducts.slice(0, 4).map((rel) => (
                  <ProductCard key={rel.id} product={rel} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Sticky Mobile Bar */}
        <StickyMobileBar
          productName={product.shortName}
          unitPrice={unitPrice}
          quantity={quantity}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
        />
      </div >
    );
  }
