import type { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { getCatalogPageSafe, getFeaturedBrandsSafe } from "@/lib/data/catalog";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Luxury Watches & Fine Horology",
  description:
    "Automatic chronographs, Swiss dress watches, and heritage timepieces curated at Maison Aurele.",
  alternates: { canonical: "/watches" },
};

function parseNum(v?: string) {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function WatchesPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; page?: string; brand?: string; minPrice?: string; maxPrice?: string }>;
}) {
  const sp = await searchParams;
  const minPrice = parseNum(sp.minPrice);
  const maxPrice = parseNum(sp.maxPrice);

  const [catalog, brands] = await Promise.all([
    getCatalogPageSafe({
      categorySlug: "watches",
      brandSlug: sp.brand || undefined,
      sort: sp.sort,
      minPrice,
      maxPrice,
      page: Math.max(1, Number(sp.page) || 1),
      pageSize: 12,
    }),
    getFeaturedBrandsSafe(),
  ]);

  return (
    <CatalogView
      title="Luxury Watches"
      eyebrow="Fine Horology · Demo Data"
      description="Automatic chronographs and heritage timepieces. Demonstration listings & sample pricing."
      products={catalog.items}
      total={catalog.total}
      page={catalog.page}
      totalPages={catalog.totalPages}
      activeSort={sp.sort}
      activeBrand={sp.brand}
      minPrice={minPrice}
      maxPrice={maxPrice}
      brands={brands}
      basePath="/watches"
    />
  );
}
