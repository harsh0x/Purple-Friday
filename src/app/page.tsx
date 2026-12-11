import React from "react";
import dynamic from "next/dynamic";
import { HeroSection } from "@/components/home/HeroSection";
import { LogoPreviewSection } from "@/components/home/LogoPreviewSection";
import { SectionSkeleton } from "@/components/ui/skeleton";
import { getCachedProducts, getHeroOfferingProducts } from "@/lib/catalogue";
import { ProductCardData } from "@/components/product/ProductCard";
import { getPublishedCms } from "@/server/cms/cms-service";
import { getAllApprovedReviews } from "@/server/reviews/review-service";

export async function generateMetadata() {
  const cms = await getPublishedCms();
  const homeSeo = cms.seo.find((s) => s.path === "/");
  return {
    title: homeSeo?.title || "Purple Friday | Custom Merchandise & Corporate Gifting",
    description: homeSeo?.description || "Industrial print shop for Indian startups and enterprises.",
  };
}

// 2. Trust Strip (Lazy loaded)
const TrustStrip = dynamic(
  () => import("@/components/home/TrustStrip").then((m) => m.TrustStrip),
  { loading: () => <SectionSkeleton height="h-28" title="Loading Verification Strip..." /> }
);

// 3. Best Sellers Carousel (Lazy loaded)
const BestSellersCarousel = dynamic(
  () => import("@/components/home/BestSellersCarousel").then((m) => m.BestSellersCarousel),
  { loading: () => <SectionSkeleton height="h-[520px]" title="Loading Curated Best Sellers..." /> }
);

// 5. How It Works (Lazy loaded)
const HowItWorksSequence = dynamic(
  () => import("@/components/home/HowItWorksSequence").then((m) => m.HowItWorksSequence),
  { loading: () => <SectionSkeleton height="h-[500px]" title="Loading Production Workflow..." /> }
);

// 6. Customer Review Marquee (Lazy loaded)
const CustomerReviewMarquee = dynamic(
  () => import("@/components/home/CustomerReviewMarquee").then((m) => m.CustomerReviewMarquee),
  { loading: () => <SectionSkeleton height="h-[400px]" title="Loading Customer Proof Wall..." /> }
);

// 7. Order Process Timeline (Lazy loaded)
const OrderProcessTimeline = dynamic(
  () => import("@/components/home/OrderProcessTimeline").then((m) => m.OrderProcessTimeline),
  { loading: () => <SectionSkeleton height="h-96" title="Loading Order Timeline..." /> }
);

// 9. Factory & Team (Lazy loaded)
const FactoryTeamSection = dynamic(
  () => import("@/components/home/FactoryTeamSection").then((m) => m.FactoryTeamSection),
  { loading: () => <SectionSkeleton height="h-[480px]" title="Loading Factory Overview..." /> }
);

// 10. FAQ (Lazy loaded)
const FaqSection = dynamic(
  () => import("@/components/home/FaqSection").then((m) => m.FaqSection),
  { loading: () => <SectionSkeleton height="h-[500px]" title="Loading Frequently Asked Questions..." /> }
);

// 11. Closing CTA Band (Lazy loaded)
const ClosingCtaBand = dynamic(
  () => import("@/components/home/ClosingCtaBand").then((m) => m.ClosingCtaBand),
  { loading: () => <SectionSkeleton height="h-80" title="Loading Dispatch Call..." /> }
);

export default async function HomePage(props: {
  searchParams?: Promise<{ previewToken?: string }>;
}) {
  const searchParams = props.searchParams ? await props.searchParams : {};
  const [rawProducts, cms] = await Promise.all([
    getCachedProducts(),
    getPublishedCms(searchParams.previewToken),
  ]);

  const offeringProducts = getHeroOfferingProducts(rawProducts);

  const products: ProductCardData[] = rawProducts.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    shortName: p.shortName,
    description: p.description,
    basePrice: p.basePrice,
    mrp: p.mrp,
    minQty: p.minQty,
    qtyStep: p.qtyStep,
    rating: p.rating || 0,
    reviewCount: p.reviewCount || 0,
    badges: p.badges || ["Best Seller"],
    template: p.slug,
    color: "#FFFFFF",
  }));

  const approvedReviews = getAllApprovedReviews().map((r) => ({
    id: r.id,
    name: (() => {
      const parts = r.authorName.trim().split(/\s+/).filter(Boolean);
      if (parts.length === 0) return "Verified Customer";
      if (parts.length === 1) return parts[0];
      return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
    })(),
    city: r.city,
    title: r.title,
    body: r.body,
    rating: r.rating,
    product: r.productTitle || r.productId,
  }));

  // Sort sections by sortOrder dynamically
  const sortedSections = [...cms.sections].sort((a, b) => a.sortOrder - b.sortOrder);

  const sectionRenderers: Record<string, React.ReactNode> = {
    hero: (
      <>
        <HeroSection cmsHero={cms.hero} offeringProducts={offeringProducts} />
        <LogoPreviewSection />
      </>
    ),
    trust: <TrustStrip />,
    best_sellers: (
      <div className="py-16 md:py-20 border-b-2 border-ink bg-paper">
        <BestSellersCarousel products={products} />
      </div>
    ),
    how_it_works: <HowItWorksSequence />,
    reviews: (
      <div className="py-16 md:py-20 border-b-2 border-ink bg-white">
        <CustomerReviewMarquee reviews={approvedReviews} />
      </div>
    ),
    process: <OrderProcessTimeline />,
    factory: <FactoryTeamSection />,
    faq: <FaqSection cmsFaqs={cms.faqs} />,
    cta: <ClosingCtaBand />,
  };

  const renderedIds = new Set<string>();

  return (
    <div className="flex flex-col w-full bg-paper">
      {sortedSections.map((sec) => {
        if (!sec.visible || renderedIds.has(sec.id)) return null;
        renderedIds.add(sec.id);
        const comp = sectionRenderers[sec.id];
        return comp ? <React.Fragment key={sec.id}>{comp}</React.Fragment> : null;
      })}
    </div>
  );
}
