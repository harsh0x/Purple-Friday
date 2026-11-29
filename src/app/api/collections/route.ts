import { NextRequest, NextResponse } from "next/server";
import { getCachedProducts } from "@/lib/catalogue";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const category = searchParams.get("category") || "all";
    const type = searchParams.get("type")?.toLowerCase() || "all"; // "all" | "polo" | "round-neck"
    const audience = searchParams.get("audience") || "all"; // "all" | "team" | "gifting"
    const minPrice = searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : null;
    const maxPrice = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : null;
    const moq = searchParams.get("moq") ? Number(searchParams.get("moq")) : null;
    const color = searchParams.get("color")?.toLowerCase() || null;
    const sort = searchParams.get("sort") || "popularity";
    const cursor = searchParams.get("cursor") || null;
    const limit = Math.min(Number(searchParams.get("limit")) || 12, 48);

    // Get all products for category and deduplicate by id
    const rawProducts = await getCachedProducts(category);
    const seenIds = new Set<string>();
    const allProducts = rawProducts.filter((p) => {
      if (seenIds.has(p.id)) return false;
      seenIds.add(p.id);
      return true;
    });

    // Apply style, price, MOQ, and colour filters BEFORE computing audience counts
    let filtered = allProducts.filter((p) => {
      if (type === "polo" && p.template !== "polo" && !p.slug.includes("polo")) return false;
      if (type === "round-neck" && (p.template === "polo" || p.slug.includes("polo"))) return false;
      if (minPrice !== null && !isNaN(minPrice) && p.basePrice < minPrice) return false;
      if (maxPrice !== null && !isNaN(maxPrice) && p.basePrice > maxPrice) return false;
      if (moq !== null && !isNaN(moq) && p.minQty > moq) return false;
      if (color && color !== "all") {
        const hasColor = p.colors?.some((c) => c.name.toLowerCase().includes(color));
        if (!hasColor) return false;
      }
      return true;
    });

    // Sort before deduplicating by style + selectedColor so best/most popular variant wins
    filtered.sort((a, b) => {
      if (sort === "price-asc") return a.basePrice - b.basePrice;
      if (sort === "price-desc") return b.basePrice - a.basePrice;
      if (sort === "newest") return b.id.localeCompare(a.id);
      return (b.reviewCount || 0) - (a.reviewCount || 0);
    });

    // When a specific colour is selected, deduplicate identical style + colour image cards
    if (color && color !== "all") {
      const seenVariantKeys = new Set<string>();
      filtered = filtered.filter((p) => {
        const styleKey =
          p.template === "polo" || p.slug.includes("polo") ? "polo" : p.template || "item";
        const matchedColor = p.colors?.find((c) => c.name.toLowerCase().includes(color));
        const colorImg = matchedColor?.images?.[0] || matchedColor?.hex || color;
        const canonicalKey = `${styleKey}::${colorImg}`;
        if (seenVariantKeys.has(canonicalKey)) return false;
        seenVariantKeys.add(canonicalKey);
        return true;
      });
    }

    // Compute audience counts AFTER style/price/MOQ/color filters
    const totalCountAll = filtered.length;
    const totalCountTeam = filtered.filter(
      (p) => p.audience === "TEAM" || p.audience === "BOTH"
    ).length;
    const totalCountGifting = filtered.filter(
      (p) => p.audience === "GIFTING" || p.audience === "BOTH"
    ).length;

    // Filter by Audience tab
    filtered = filtered.filter((p) => {
      if (audience === "team") return p.audience === "TEAM" || p.audience === "BOTH";
      if (audience === "gifting") return p.audience === "GIFTING" || p.audience === "BOTH";
      return true;
    });

    // Cursor pagination
    let startIndex = 0;
    if (cursor) {
      const cursorIndex = filtered.findIndex((p) => p.slug === cursor || p.id === cursor);
      if (cursorIndex !== -1) {
        startIndex = cursorIndex + 1;
      }
    }

    const paginatedItems = filtered.slice(startIndex, startIndex + limit);
    const nextItem = filtered[startIndex + limit];
    const nextCursor = nextItem ? nextItem.slug : null;

    return NextResponse.json({
      items: paginatedItems,
      nextCursor,
      totalCount: filtered.length,
      counts: {
        all: totalCountAll,
        team: totalCountTeam,
        gifting: totalCountGifting,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

