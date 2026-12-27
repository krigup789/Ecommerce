import type { Metadata } from "next";
import { CatalogView } from "@/components/store/CatalogView";
import { getCatalogPageSafe, getCollectionBySlugSafe } from "@/lib/data/catalog";

export const revalidate = 300;

function formatTitle(slug: string) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const col = await getCollectionBySlugSafe(slug);
  const title = col?.name ?? formatTitle(slug);
  const description =
    col?.description ??
    `Explore the curated ${title} luxury collection at Maison Aurele.`;

  return {
    title,
    description,
    alternates: { canonical: `/collections/${slug}` },
    openGraph: {
      title: `${title} | Maison Aurele`,
      description,
      url: `/collections/${slug}`,
      ...(col?.imageUrl ? { images: [{ url: col.imageUrl, alt: title }] } : {}),
    },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [col, catalog] = await Promise.all([
    getCollectionBySlugSafe(slug),
    getCatalogPageSafe({
      collectionSlug: slug,
      sort: sp.sort,
      page: Math.max(1, Number(sp.page) || 1),
      pageSize: 12,
    }),
  ]);

  return (
    <CatalogView
      title={col?.name ?? formatTitle(slug)}
      eyebrow="Collection"
      description={col?.description ?? undefined}
      products={catalog.items}
      total={catalog.total}
      page={catalog.page}
      totalPages={catalog.totalPages}
      activeSort={sp.sort}
      basePath={`/collections/${slug}`}
    />
  );
}
