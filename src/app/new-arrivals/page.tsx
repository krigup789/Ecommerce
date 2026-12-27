import type { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { getCatalogPageSafe } from "@/lib/data/catalog";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "New Arrivals",
  description:
    "Explore the latest luxury releases in custom sneakers, niche fragrances, and fine horology.",
  alternates: { canonical: "/new-arrivals" },
};

export default async function NewArrivalsPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const catalog = await getCatalogPageSafe({
    newArrivals: true,
    sort: sp.sort,
    page: Math.max(1, Number(sp.page) || 1),
    pageSize: 12,
  });

  return (
    <CatalogView
      title="New Arrivals"
      eyebrow="Just Landed"
      products={catalog.items}
      total={catalog.total}
      page={catalog.page}
      totalPages={catalog.totalPages}
      activeSort={sp.sort}
      basePath="/new-arrivals"
    />
  );
}
