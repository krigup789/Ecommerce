import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/store/ProductDetailClient";
import {
  getAllPublicSlugsSafe,
  getProductBySlugSafe,
  getProductReviewStatsSafe,
  getRelatedProductsSafe,
} from "@/lib/data/catalog";
import ReviewSection, {
  CustomerReview,
} from "@/components/reviews/ReviewSection";

// Pure ISR + SSG: prerender all published products and revalidate every 5 min
// (also revalidated immediately via revalidateTag/revalidatePath on admin & order changes)
export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  const { products } = await getAllPublicSlugsSafe();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlugSafe(slug);
  if (!product) {
    return {
      title: "Product Not Found",
      robots: { index: false, follow: false },
    };
  }

  const description = (product.shortDescription || product.description).slice(0, 155);
  const priceRupees = Math.round(Number(product.sellingPricePaise) / 100);
  const canonicalUrl = `/product/${product.slug}`;

  return {
    title: `${product.name} by ${product.brandName}`,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "website",
      title: `${product.name} — ${product.brandName} | Maison Aurele`,
      description,
      url: canonicalUrl,
      images: product.images.slice(0, 4).map((img) => ({
        url: img.url,
        alt: img.altText || product.name,
      })),
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} — ₹${priceRupees.toLocaleString("en-IN")}`,
      description,
      images: [product.primaryImageUrl],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlugSafe(slug);
  if (!product) notFound();

  const [relatedProducts, reviewStats] = await Promise.all([
    getRelatedProductsSafe(product.categorySlug, product.id),
    getProductReviewStatsSafe(product.id),
  ]);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const productUrl = `${baseUrl}/product/${product.slug}`;
  const priceRupees = (Number(product.sellingPricePaise) / 100).toFixed(2);
  const totalAvailable =
    product.variants.length > 0
      ? product.variants.reduce((sum, v) => sum + v.stockQuantity, 0)
      : product.stockQuantity;

  const productJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.shortDescription || product.description,
    image: product.images.map((i) => i.url),
    brand: {
      "@type": "Brand",
      name: product.brandName,
    },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "INR",
      price: priceRupees,
      availability:
        totalAvailable > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: "Maison Aurele",
      },
    },
  };

  // Only emit AggregateRating when backed by genuine approved reviews
  if (reviewStats && reviewStats.reviewCount > 0) {
    productJsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: reviewStats.averageRating,
      reviewCount: reviewStats.reviewCount,
    };
  }

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: product.categoryName,
        item: `${baseUrl}/${product.categorySlug}`,
      },
      { "@type": "ListItem", position: 3, name: product.name, item: productUrl },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <ProductDetailClient product={product} relatedProducts={relatedProducts} />
      <ReviewSection title="Customer Reviews" />
    </>
  );
}
