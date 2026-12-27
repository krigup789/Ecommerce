import type { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { getCatalogPageSafe, getFeaturedBrandsSafe } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Search Catalog",
  description: "Search Maison Aurele bespoke sneakers, niche perfumes, and fine watches.",
  robots: { index: false, follow: true },
};

function parseNum(v?: string) {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string; page?: string; brand?: string; minPrice?: string; maxPrice?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() || undefined;
  const minPrice = parseNum(sp.minPrice);
  const maxPrice = parseNum(sp.maxPrice);

  const [catalog, brands] = await Promise.all([
    getCatalogPageSafe({
      search: q,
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
      title={q ? `Results for "${q}"` : "Search Catalog"}
      eyebrow="Search"
      products={catalog.items}
      total={catalog.total}
      page={catalog.page}
      totalPages={catalog.totalPages}
      activeQuery={q}
      activeSort={sp.sort}
      activeBrand={sp.brand}
      minPrice={minPrice}
      maxPrice={maxPrice}
      brands={brands}
      basePath="/search"
    />
  );
}
