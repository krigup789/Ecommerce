import type { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { getCatalogPageSafe } from "@/lib/data/catalog";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Best Sellers",
  description:
    "Discover the most coveted bespoke sneakers, niche perfumes, and fine watches at Maison Aurele.",
  alternates: { canonical: "/best-sellers" },
};

export default async function BestSellersPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const catalog = await getCatalogPageSafe({
    bestSellers: true,
    sort: sp.sort,
    page: Math.max(1, Number(sp.page) || 1),
    pageSize: 12,
  });

  return (
    <CatalogView
      title="Best Sellers"
      eyebrow="Most Coveted"
      products={catalog.items}
      total={catalog.total}
      page={catalog.page}
      totalPages={catalog.totalPages}
      activeSort={sp.sort}
      basePath="/best-sellers"
    />
  );
}
