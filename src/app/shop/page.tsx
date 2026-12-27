import type { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { getCatalogFilterOptionsSafe, getCatalogPageSafe } from "@/lib/data/catalog";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Shop All Luxury Collections",
  description:
    "Explore our complete luxury catalog of bespoke hand-painted sneakers, rare niche perfumes, and fine watches with server-side filtering and insured India delivery.",
  alternates: { canonical: "/shop" },
};

function parseNum(v?: string) {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    sort?: string;
    page?: string;
    brand?: string;
    category?: string;
    minPrice?: string;
    maxPrice?: string;
  }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const minPrice = parseNum(sp.minPrice);
  const maxPrice = parseNum(sp.maxPrice);

  const [catalog, filters] = await Promise.all([
    getCatalogPageSafe({
      categorySlug: sp.category || undefined,
      brandSlug: sp.brand || undefined,
      sort: sp.sort,
      minPrice,
      maxPrice,
      page,
      pageSize: 12,
    }),
    getCatalogFilterOptionsSafe(),
  ]);

  return (
    <CatalogView
      title="Shop All"
      eyebrow="Complete Boutique"
      description="Explore our full demonstration catalog of bespoke sneakers, rare fragrances, and luxury watches."
      products={catalog.items}
      total={catalog.total}
      page={catalog.page}
      totalPages={catalog.totalPages}
      activeSort={sp.sort}
      activeBrand={sp.brand}
      activeCategory={sp.category}
      minPrice={minPrice}
      maxPrice={maxPrice}
      categories={filters.categories}
      brands={filters.brands}
      basePath="/shop"
    />
  );
}
