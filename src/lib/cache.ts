import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  settings: "site-settings",
  banners: "banners",
  products: "products",
  categories: "categories",
  collections: "collections",
  brands: "brands",
  sitemap: "sitemap",
} as const;

export function productTag(slug: string) {
  return `product:${slug}`;
}

export function categoryTag(slug: string) {
  return `category:${slug}`;
}

export function collectionTag(slug: string) {
  return `collection:${slug}`;
}

/**
 * Targeted cache invalidation after product mutations (create/update/delete/stock change).
 */
export function revalidateCatalogProducts(opts?: {
  slug?: string;
  categorySlug?: string;
  includeSitemap?: boolean;
}) {
  try {
    revalidateTag(CACHE_TAGS.products);
    if (opts?.slug) {
      revalidateTag(productTag(opts.slug));
      revalidatePath(`/product/${opts.slug}`);
    }
    if (opts?.categorySlug) {
      revalidateTag(categoryTag(opts.categorySlug));
      revalidatePath(`/${opts.categorySlug}`);
    }
    if (opts?.includeSitemap) {
      revalidateTag(CACHE_TAGS.sitemap);
      revalidatePath("/sitemap.xml");
    }
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/best-sellers");
    revalidatePath("/new-arrivals");
  } catch {
    // No-op when called outside Next.js request context (e.g. scripts)
  }
}

/**
 * Targeted cache invalidation after category/subcategory mutations.
 */
export function revalidateCatalogCategories() {
  try {
    revalidateTag(CACHE_TAGS.categories);
    revalidateTag(CACHE_TAGS.products);
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/sneakers");
    revalidatePath("/perfumes");
    revalidatePath("/watches");
  } catch {
    // No-op outside Next.js request context
  }
}
