import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
// import { ProductStatus, ReviewStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { CACHE_TAGS, categoryTag, collectionTag, productTag } from "@/lib/cache";
import type { CatalogPageResult, StoreProduct, StoreProductCard } from "@/lib/types";
import { ProductStatus, ReviewStatus } from "@prisma/client";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80";

const PRODUCT_CARD_SELECT = {
  id: true,
  name: true,
  slug: true,
  sku: true,
  sellingPrice: true,
  originalPrice: true,
  stockQuantity: true,
  isFeatured: true,
  isBestSeller: true,
  isNewArrival: true,
  isDemoData: true,
  shipsIn2Days: true,
  brand: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true } },
  images: {
    orderBy: [{ isPrimary: "desc" as const }, { displayOrder: "asc" as const }],
    take: 2,
    select: { url: true, isPrimary: true },
  },
  _count: {
    select: {
      variants: { where: { isActive: true } },
    },
  },
};

const PRODUCT_DETAIL_SELECT = {
  id: true,
  name: true,
  slug: true,
  sku: true,
  shortDescription: true,
  description: true,
  sellingPrice: true,
  originalPrice: true,
  stockQuantity: true,
  status: true,
  isFeatured: true,
  isBestSeller: true,
  isNewArrival: true,
  isDemoData: true,
  shipsIn2Days: true,
  dispatchTime: true,
  specs: true,
  updatedAt: true,
  brand: { select: { name: true, slug: true } },
  category: { select: { name: true, slug: true } },
  images: {
    orderBy: [{ isPrimary: "desc" as const }, { displayOrder: "asc" as const }],
    select: { id: true, url: true, altText: true, isPrimary: true },
  },
  variants: {
    where: { isActive: true },
    orderBy: { sellingPrice: "asc" as const },
    select: {
      id: true,
      label: true,
      sku: true,
      sellingPrice: true,
      originalPrice: true,
      stockQuantity: true,
      imageUrl: true,
      attributes: true,
    },
  },
};

function mapProductCard(p: {
  id: string;
  name: string;
  slug: string;
  sku: string;
  sellingPrice: bigint;
  originalPrice: bigint;
  stockQuantity: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isDemoData: boolean;
  shipsIn2Days: boolean;
  brand: { name: string; slug: string };
  category: { name: string; slug: string };
  images: { url: string; isPrimary: boolean }[];
  _count: { variants: number };
}): StoreProductCard {
  const primary = p.images[0];
  const secondary = p.images[1] ?? null;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    brandName: p.brand.name,
    brandSlug: p.brand.slug,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    sellingPricePaise: p.sellingPrice.toString(),
    originalPricePaise: p.originalPrice.toString(),
    stockQuantity: p.stockQuantity,
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    isNewArrival: p.isNewArrival,
    isDemoData: p.isDemoData,
    shipsIn2Days: p.shipsIn2Days,
    primaryImageUrl: primary?.url ?? FALLBACK_IMAGE,
    secondaryImageUrl: secondary?.url ?? null,
    hasVariants: p._count.variants > 0,
  };
}

function mapProductDetail(p: {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string | null;
  description: string;
  sellingPrice: bigint;
  originalPrice: bigint;
  stockQuantity: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isDemoData: boolean;
  shipsIn2Days: boolean;
  dispatchTime: string | null;
  specs: unknown;
  brand: { name: string; slug: string };
  category: { name: string; slug: string };
  images: { id: string; url: string; altText: string | null; isPrimary: boolean }[];
  variants: {
    id: string;
    label: string;
    sku: string;
    sellingPrice: bigint;
    originalPrice: bigint;
    stockQuantity: number;
    imageUrl: string | null;
    attributes: unknown;
  }[];
}): StoreProduct {
  const primary = p.images.find((i) => i.isPrimary) ?? p.images[0];
  const secondary = p.images.find((i) => i.id !== primary?.id) ?? null;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    brandName: p.brand.name,
    brandSlug: p.brand.slug,
    categoryName: p.category.name,
    categorySlug: p.category.slug,
    shortDescription: p.shortDescription,
    description: p.description,
    sellingPricePaise: p.sellingPrice.toString(),
    originalPricePaise: p.originalPrice.toString(),
    stockQuantity: p.stockQuantity,
    isFeatured: p.isFeatured,
    isBestSeller: p.isBestSeller,
    isNewArrival: p.isNewArrival,
    isDemoData: p.isDemoData,
    shipsIn2Days: p.shipsIn2Days,
    dispatchTime: p.dispatchTime,
    primaryImageUrl: primary?.url ?? FALLBACK_IMAGE,
    secondaryImageUrl: secondary?.url ?? null,
    images: p.images,
    variants: p.variants.map((v) => ({
      id: v.id,
      label: v.label,
      sku: v.sku,
      sellingPricePaise: v.sellingPrice.toString(),
      originalPricePaise: v.originalPrice.toString(),
      stockQuantity: v.stockQuantity,
      imageUrl: v.imageUrl,
      attributes:
        v.attributes && typeof v.attributes === "object"
          ? (v.attributes as Record<string, string>)
          : null,
    })),
    specs: (p.specs as Record<string, string> | null) ?? null,
  };
}

export interface SafeSiteSettings {
  id: string;
  siteName: string;
  tagline: string;
  logoUrl: string | null;
  faviconUrl: string | null;
  announcements: string[];
  contactEmail: string;
  contactPhone: string;
  businessAddress: string;
  instagramUrl: string | null;
  shippingChargePaise: string;
  freeShippingThreshold: string;
  reservationHours: number;
}

const DEFAULT_SITE_SETTINGS: SafeSiteSettings = {
  id: "default",
  siteName: "Maison Aurele",
  tagline: "Bespoke Sneakers · Rare Fragrances · Fine Horology",
  logoUrl: null,
  faviconUrl: null,
  announcements: [
    "Exclusive Luxury Collections — Handcrafted to Order",
    "Complimentary Insured Shipping Across India on Orders Above ₹25,000",
    "Limited Edition Drops · Sneakers, Perfumes & Timepieces",
  ],
  contactEmail: "concierge@maisonaurele.in",
  contactPhone: "+91 98000 00000",
  businessAddress: "Kala Ghoda, Fort, Mumbai, Maharashtra 400001",
  instagramUrl: "https://instagram.com",
  shippingChargePaise: "50000",
  freeShippingThreshold: "2500000",
  reservationHours: 48,
};

const fetchSiteSettingsCached = unstable_cache(
  async (): Promise<SafeSiteSettings | null> => {
    const s = await prisma.siteSettings.findUnique({
      where: { id: "default" },
      select: {
        id: true,
        siteName: true,
        tagline: true,
        logoUrl: true,
        faviconUrl: true,
        announcements: true,
        contactEmail: true,
        contactPhone: true,
        businessAddress: true,
        instagramUrl: true,
        shippingChargePaise: true,
        freeShippingThreshold: true,
        reservationHours: true,
      },
    });
    if (!s) return null;
    return {
      id: s.id,
      siteName: s.siteName,
      tagline: s.tagline,
      logoUrl: s.logoUrl,
      faviconUrl: s.faviconUrl,
      announcements: Array.isArray(s.announcements)
        ? (s.announcements as string[])
        : DEFAULT_SITE_SETTINGS.announcements,
      contactEmail: s.contactEmail,
      contactPhone: s.contactPhone,
      businessAddress: s.businessAddress,
      instagramUrl: s.instagramUrl,
      shippingChargePaise: s.shippingChargePaise.toString(),
      freeShippingThreshold: s.freeShippingThreshold.toString(),
      reservationHours: s.reservationHours,
    };
  },
  ["site-settings-v1"],
  { revalidate: 600, tags: [CACHE_TAGS.settings] }
);

export const getSiteSettingsSafe = cache(async (): Promise<SafeSiteSettings> => {
  try {
    const cached = await fetchSiteSettingsCached();
    return cached ?? DEFAULT_SITE_SETTINGS;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
});

const DEFAULT_HERO_BANNERS = [
  {
    id: "default-hero-1",
    eyebrow: "Atelier Collection 2026",
    title: "Beyond Ordinary",
    subtitle:
      "Exclusive custom sneakers, rare niche fragrances, and timeless fine horology curated for collectors.",
    imageUrl:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1800&q=85",
    mobileImageUrl: null,
    ctaLabel: "Shop Now",
    ctaHref: "/shop",
    secondaryLabel: "Explore Collections",
    secondaryHref: "/sneakers",
  },
  {
    id: "default-hero-2",
    eyebrow: "Bespoke Footwear Studio",
    title: "Discover the Art of Luxury",
    subtitle:
      "Hand-painted motifs on iconic silhouettes, sealed with weather-resistant archival finishes.",
    imageUrl:
      "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=1800&q=85",
    mobileImageUrl: null,
    ctaLabel: "Explore Sneakers",
    ctaHref: "/sneakers",
    secondaryLabel: "Request Custom Design",
    secondaryHref: "/custom-design",
  },
];

const fetchHeroBannersCached = unstable_cache(
  async () => {
    return prisma.banner.findMany({
      where: { placement: "HERO", isActive: true },
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        eyebrow: true,
        title: true,
        subtitle: true,
        imageUrl: true,
        mobileImageUrl: true,
        ctaLabel: true,
        ctaHref: true,
        secondaryLabel: true,
        secondaryHref: true,
      },
    });
  },
  ["hero-banners-v1"],
  { revalidate: 600, tags: [CACHE_TAGS.banners] }
);

export async function getHeroBannersSafe() {
  try {
    const rows = await fetchHeroBannersCached();
    return rows.length > 0 ? rows : DEFAULT_HERO_BANNERS;
  } catch {
    return DEFAULT_HERO_BANNERS;
  }
}

export interface ProductQueryOptions {
  categorySlug?: string;
  brandSlug?: string;
  collectionSlug?: string;
  bestSellers?: boolean;
  newArrivals?: boolean;
  featured?: boolean;
  search?: string;
  sort?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  pageSize?: number;
  take?: number;
}

function buildProductWhere(opts?: ProductQueryOptions) {
  const where: Record<string, unknown> = {
    status: ProductStatus.PUBLISHED,
  };
  if (opts?.categorySlug) {
    where.category = { slug: opts.categorySlug };
  }
  if (opts?.brandSlug) {
    where.brand = { slug: opts.brandSlug };
  }
  if (opts?.collectionSlug) {
    where.collectionProducts = {
      some: { collection: { slug: opts.collectionSlug } },
    };
  }
  if (opts?.bestSellers) where.isBestSeller = true;
  if (opts?.newArrivals) where.isNewArrival = true;
  if (opts?.featured) where.isFeatured = true;
  if (opts?.minPrice !== undefined || opts?.maxPrice !== undefined) {
    const priceFilter: Record<string, bigint> = {};
    if (opts.minPrice !== undefined && Number.isFinite(opts.minPrice) && opts.minPrice >= 0) {
      priceFilter.gte = BigInt(Math.round(opts.minPrice * 100));
    }
    if (opts.maxPrice !== undefined && Number.isFinite(opts.maxPrice) && opts.maxPrice > 0) {
      priceFilter.lte = BigInt(Math.round(opts.maxPrice * 100));
    }
    if (Object.keys(priceFilter).length > 0) {
      where.sellingPrice = priceFilter;
    }
  }
  if (opts?.search) {
    where.OR = [
      { name: { contains: opts.search, mode: "insensitive" } },
      { brand: { name: { contains: opts.search, mode: "insensitive" } } },
      { description: { contains: opts.search, mode: "insensitive" } },
    ];
  }
  return where;
}

function buildProductOrderBy(
  sort?: string,
  bestSellers = false
): Prisma.ProductOrderByWithRelationInput[] {

  const productSort: Prisma.ProductOrderByWithRelationInput =
    sort === "price-asc"
      ? { sellingPrice: "asc" }
      : sort === "price-desc"
        ? { sellingPrice: "desc" }
        : { createdAt: "desc" };

  // Best Sellers: category priority first,
  // then sort products within each category.
  if (bestSellers) {
    return [
      { category: { displayOrder: "asc" } },
      productSort,
    ];
  }

  return [productSort];
}

function queryProductCardsCached(opts: ProductQueryOptions) {
  const tags: string[] = [CACHE_TAGS.products];
  if (opts.categorySlug) tags.push(categoryTag(opts.categorySlug));
  if (opts.collectionSlug) tags.push(collectionTag(opts.collectionSlug));

  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const pageSize = Math.min(48, Math.max(1, Math.floor(opts.pageSize ?? opts.take ?? 12)));
  const cacheKey = JSON.stringify({
    c: opts.categorySlug ?? "",
    b: opts.brandSlug ?? "",
    col: opts.collectionSlug ?? "",
    bs: Boolean(opts.bestSellers),
    na: Boolean(opts.newArrivals),
    f: Boolean(opts.featured),
    s: opts.sort ?? "",
    min: opts.minPrice ?? "",
    max: opts.maxPrice ?? "",
    p: page,
    ps: pageSize,
  });

  return unstable_cache(
    async (): Promise<CatalogPageResult> => {
      const where = buildProductWhere(opts);
      const orderBy = buildProductOrderBy(
  opts.sort,
  opts.bestSellers
);
      const skip = (page - 1) * pageSize;

      const [rows, total] = await Promise.all([
        prisma.product.findMany({
          where,
          select: PRODUCT_CARD_SELECT,
          orderBy,
          skip,
          take: pageSize,
        }),
        prisma.product.count({ where }),
      ]);

      return {
        items: rows.map(mapProductCard),
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      };
    },
    ["catalog-cards-v1", cacheKey],
    { revalidate: 300, tags }
  )();
}

/**
 * Lightweight, cached, paginated product card listing query.
 * Search queries bypass persistent cache to avoid unbounded cache keys.
 */
export async function getCatalogPageSafe(
  opts?: ProductQueryOptions
): Promise<CatalogPageResult> {
  const page = Math.max(1, Math.floor(opts?.page ?? 1));
  const pageSize = Math.min(48, Math.max(1, Math.floor(opts?.pageSize ?? opts?.take ?? 12)));
  try {
    if (opts?.search) {
      const where = buildProductWhere(opts);
      const orderBy = buildProductOrderBy(
  opts.sort,
  opts.bestSellers
);
      const skip = (page - 1) * pageSize;
      const [rows, total] = await Promise.all([
        prisma.product.findMany({
          where,
          select: PRODUCT_CARD_SELECT,
          orderBy,
          skip,
          take: pageSize,
        }),
        prisma.product.count({ where }),
      ]);
      return {
        items: rows.map(mapProductCard),
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      };
    }

    return await queryProductCardsCached({ ...opts, page, pageSize });
  } catch {
    return { items: [], total: 0, page, pageSize, totalPages: 1 };
  }
}

export async function getProductCardsSafe(
  opts?: ProductQueryOptions
): Promise<StoreProductCard[]> {
  const page = await getCatalogPageSafe({
    ...opts,
    page: 1,
    pageSize: opts?.take ?? opts?.pageSize ?? 12,
  });
  return page.items;
}

/**
 * Lightweight search autocomplete query for Header and /api/search.
 */
export async function searchProductsSafe(
  query: string,
  take = 6
): Promise<StoreProductCard[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const limit = Math.min(12, Math.max(1, take));
  const normalized = trimmed.toLowerCase().slice(0, 64);

  try {
    return await unstable_cache(
      async (): Promise<StoreProductCard[]> => {
        const rows = await prisma.product.findMany({
          where: buildProductWhere({ search: normalized }),
          select: PRODUCT_CARD_SELECT,
          orderBy: [{ isBestSeller: "desc" }, { createdAt: "desc" }],
          take: limit,
        });
        return rows.map(mapProductCard);
      },
      ["search-autocomplete-v1", normalized, String(limit)],
      { revalidate: 60, tags: [CACHE_TAGS.products] }
    )();
  } catch {
    return [];
  }
}

/**
 * Cached single product detail lookup (deduplicated per request via React cache()).
 */
export const getProductBySlugSafe = cache(
  async (slug: string): Promise<StoreProduct | null> => {
    try {
      return await unstable_cache(
        async (): Promise<StoreProduct | null> => {
          const row = await prisma.product.findUnique({
            where: { slug },
            select: PRODUCT_DETAIL_SELECT,
          });
          if (!row || row.status !== ProductStatus.PUBLISHED) return null;
          return mapProductDetail(row);
        },
        ["product-detail-v1", slug],
        { revalidate: 300, tags: [CACHE_TAGS.products, productTag(slug)] }
      )();
    } catch {
      return null;
    }
  }
);

/**
 * Genuine aggregate rating query — returns null when no approved reviews exist.
 */
export const getProductReviewStatsSafe = cache(async (productId: string) => {
  try {
    return await unstable_cache(
      async () => {
        const agg = await prisma.review.aggregate({
          where: { productId, status: ReviewStatus.APPROVED },
          _avg: { rating: true },
          _count: { rating: true },
        });
        if (!agg._count.rating || agg._avg.rating === null) return null;
        return {
          averageRating: Number(agg._avg.rating.toFixed(1)),
          reviewCount: agg._count.rating,
        };
      },
      ["product-review-stats-v1", productId],
      { revalidate: 600, tags: [CACHE_TAGS.products] }
    )();
  } catch {
    return null;
  }
});

const fetchRelatedProductsCached = (categorySlug: string, excludeId: string) =>
  unstable_cache(
    async (): Promise<StoreProductCard[]> => {
      const rows = await prisma.product.findMany({
        where: {
          status: ProductStatus.PUBLISHED,
          category: { slug: categorySlug },
          id: { not: excludeId },
        },
        select: PRODUCT_CARD_SELECT,
        orderBy: [{ isBestSeller: "desc" }, { createdAt: "desc" }],
        take: 4,
      });
      return rows.map(mapProductCard);
    },
    ["related-products-v1", categorySlug, excludeId],
    { revalidate: 300, tags: [CACHE_TAGS.products, categoryTag(categorySlug)] }
  )();

export async function getRelatedProductsSafe(
  categorySlug: string,
  excludeId: string
): Promise<StoreProductCard[]> {
  try {
    return await fetchRelatedProductsCached(categorySlug, excludeId);
  } catch {
    return [];
  }
}

const fetchCollectionsCached = (take: number) =>
  unstable_cache(
    async () => {
      return prisma.collection.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: "asc" },
        take,
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          imageUrl: true,
          bannerUrl: true,
        },
      });
    },
    ["collections-v1", String(take)],
    { revalidate: 600, tags: [CACHE_TAGS.collections] }
  )();

export async function getCollectionsSafe(take = 6) {
  try {
    return await fetchCollectionsCached(take);
  } catch {
    return [];
  }
}

export const getCollectionBySlugSafe = cache(async (slug: string) => {
  try {
    return await unstable_cache(
      async () => {
        return prisma.collection.findUnique({
          where: { slug },
          select: {
            id: true,
            name: true,
            slug: true,
            description: true,
            imageUrl: true,
            bannerUrl: true,
            isActive: true,
          },
        });
      },
      ["collection-by-slug-v1", slug],
      { revalidate: 600, tags: [CACHE_TAGS.collections, collectionTag(slug)] }
    )();
  } catch {
    return null;
  }
});

const fetchFeaturedBrandsCached = unstable_cache(
  async () => {
    return prisma.brand.findMany({
      where: { isActive: true },
      orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, isFeatured: true },
    });
  },
  ["brands-v1"],
  { revalidate: 600, tags: [CACHE_TAGS.brands] }
);

export async function getFeaturedBrandsSafe() {
  try {
    return await fetchFeaturedBrandsCached();
  } catch {
    return [];
  }
}

const fetchCategoriesCached = unstable_cache(
  async () => {
    return prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    });
  },
  ["categories-v1"],
  { revalidate: 600, tags: [CACHE_TAGS.categories] }
);

export async function getActiveCategoriesSafe() {
  try {
    return await fetchCategoriesCached();
  } catch {
    return [];
  }
}

export async function getCatalogFilterOptionsSafe() {
  const [categories, brands] = await Promise.all([
    getActiveCategoriesSafe(),
    getFeaturedBrandsSafe(),
  ]);
  return { categories, brands };
}

/**
 * Fetches all published product & collection slugs for sitemap.xml and generateStaticParams().
 */
const fetchAllPublicSlugsCached = unstable_cache(
  async () => {
    const [products, collections] = await Promise.all([
      prisma.product.findMany({
        where: { status: ProductStatus.PUBLISHED },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.collection.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
        orderBy: { displayOrder: "asc" },
      }),
    ]);
    return {
      products: products.map((p) => ({
        slug: p.slug,
        updatedAt: p.updatedAt.toISOString(),
      })),
      collections: collections.map((c) => ({
        slug: c.slug,
        updatedAt: c.updatedAt.toISOString(),
      })),
    };
  },
  ["public-slugs-v1"],
  { revalidate: 3600, tags: [CACHE_TAGS.sitemap, CACHE_TAGS.products, CACHE_TAGS.collections] }
);

export async function getAllPublicSlugsSafe() {
  try {
    return await fetchAllPublicSlugsCached();
  } catch {
    return { products: [], collections: [] };
  }
}
