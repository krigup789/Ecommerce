import type { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { getCatalogPageSafe, getFeaturedBrandsSafe } from "@/lib/data/catalog";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Luxury Perfumes & Niche Fragrances",
  description:
    "Rare niche extraits, artisanal oud reserves, and haute parfumerie with bottle volume variants.",
  alternates: { canonical: "/perfumes" },
};

function parseNum(v?: string) {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function PerfumesPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; page?: string; brand?: string; minPrice?: string; maxPrice?: string }>;
}) {
  const sp = await searchParams;
  const minPrice = parseNum(sp.minPrice);
  const maxPrice = parseNum(sp.maxPrice);

  const [catalog, brands] = await Promise.all([
    getCatalogPageSafe({
      categorySlug: "perfumes",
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
      title="Luxury Perfumes"
      eyebrow="Haute Parfumerie · Demo Data"
      description="Rare niche extraits, oud reserves, and artisanal fragrances with bottle size variants."
      products={catalog.items}
      total={catalog.total}
      page={catalog.page}
      totalPages={catalog.totalPages}
      activeSort={sp.sort}
      activeBrand={sp.brand}
      minPrice={minPrice}
      maxPrice={maxPrice}
      brands={brands}
      basePath="/perfumes"
    />
  );
}
