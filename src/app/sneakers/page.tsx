import type { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { getCatalogPageSafe, getFeaturedBrandsSafe } from "@/lib/data/catalog";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Luxury Custom Sneakers",
  description:
    "Hand-painted bespoke sneakers and limited collector footwear silhouettes with size-wise inventory.",
  alternates: { canonical: "/sneakers" },
};

function parseNum(v?: string) {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function SneakersPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; page?: string; brand?: string; minPrice?: string; maxPrice?: string }>;
}) {
  const sp = await searchParams;
  const minPrice = parseNum(sp.minPrice);
  const maxPrice = parseNum(sp.maxPrice);

  const [catalog, brands] = await Promise.all([
    getCatalogPageSafe({
      categorySlug: "sneakers",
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
      title="Luxury Custom Sneakers"
      eyebrow="Bespoke Footwear Studio"
      description="Hand-painted silhouettes and collector editions with size-wise inventory."
      products={catalog.items}
      total={catalog.total}
      page={catalog.page}
      totalPages={catalog.totalPages}
      activeSort={sp.sort}
      activeBrand={sp.brand}
      minPrice={minPrice}
      maxPrice={maxPrice}
      brands={brands}
      basePath="/sneakers"
    />
  );
}
