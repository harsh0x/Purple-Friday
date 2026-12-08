import { NextResponse } from "next/server";
import { z } from "zod";
import { createApiHandler } from "@/lib/api";
import prisma from "@/lib/prisma";
import { getCachedProducts } from "@/lib/catalogue";

const searchQuerySchema = z.object({
  q: z.string().default(""),
});

export const GET = createApiHandler(
  {
    querySchema: searchQuerySchema,
    rateLimit: { limit: 100, windowMs: 60000 },
  },
  async ({ query }) => {
    const rawQuery = (query.q || "").trim().toLowerCase();

    if (!rawQuery) {
      return NextResponse.json({
        success: true,
        results: [],
      });
    }

    let results: Array<{
      id: string;
      slug: string;
      name: string;
      shortName: string;
      mrp: number;
      basePrice: number;
      categoryName: string;
      template: string;
      image?: string;
      matchedColor?: string;
    }> = [];

    // Check database if live credentials exist
    if (
      process.env.DATABASE_URL &&
      !process.env.DATABASE_URL.includes("sample-project") &&
      !process.env.DATABASE_URL.includes("user:password")
    ) {
      try {
        const dbProducts = await prisma.product.findMany({
          where: {
            active: true,
            OR: [
              { name: { contains: rawQuery, mode: "insensitive" } },
              { shortName: { contains: rawQuery, mode: "insensitive" } },
              { description: { contains: rawQuery, mode: "insensitive" } },
              { category: { name: { contains: rawQuery, mode: "insensitive" } } },
            ],
          },
          include: {
            category: true,
          },
          take: 8,
          orderBy: { sortOrder: "asc" },
        });

        results = dbProducts.map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          shortName: p.shortName,
          mrp: p.mrp,
          basePrice: p.basePrice,
          categoryName: p.category.name,
          template: p.slug.split("-")[0] || "tee",
        }));
      } catch {
        // Fallback to in-memory catalogue
      }
    }

    // In-memory fallback search if DB was empty or unavailable (also supports multi-word + colour queries)
    if (results.length === 0) {
      const tokens = rawQuery.split(/\s+/).filter(Boolean);
      const activeProducts = await getCachedProducts();
      results = activeProducts
        .filter((p) => {
          const colorNames = (p.colors || []).map((c) => c.name.toLowerCase()).join(" ");
          const badgeNames = (p.badges || []).join(" ");
          const haystack = `${p.name} ${p.shortName} ${p.slug} ${p.description} ${p.categorySlug} ${badgeNames} ${colorNames}`.toLowerCase();
          return tokens.every((t) => haystack.includes(t));
        })
        .slice(0, 16)
        .map((p) => {
          const matchedColorObj = (p.colors || []).find((c) =>
            tokens.some((t) => c.name.toLowerCase().includes(t))
          );
          return {
            id: p.id,
            slug: p.slug,
            name: p.name,
            shortName: p.shortName,
            mrp: p.mrp,
            basePrice: p.basePrice,
            categoryName: p.categorySlug.replace(/-/g, " "),
            template: p.template,
            image: matchedColorObj?.images?.[0] || p.colors?.[0]?.images?.[0],
            matchedColor: matchedColorObj?.name,
          };
        });
    }

    return NextResponse.json({
      success: true,
      query: rawQuery,
      count: results.length,
      results,
    });
  }
);

