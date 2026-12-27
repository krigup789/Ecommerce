"use client";

import { Heart, ShieldCheck, Truck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useCart, useWishlist } from "@/components/providers/StoreProvider";
import { ProductCard } from "@/components/store/ProductCard";
import { calcDiscountPercent, formatINR } from "@/lib/format";
import type { StoreProduct, StoreProductCard } from "@/lib/types";

function VariantQuerySync({
  product,
  onMatch,
}: {
  product: StoreProduct;
  onMatch: (variantId: string, imageUrl?: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const variantParam = searchParams.get("variant");

  useEffect(() => {
    if (!variantParam) return;
    const match = product.variants.find((v) => v.id === variantParam);
    if (match) {
      onMatch(match.id, match.imageUrl);
    }
  }, [variantParam, product.variants, onMatch]);

  return null;
}

export function ProductDetailClient({
  product,
  relatedProducts = [],
}: {
  product: StoreProduct;
  relatedProducts?: StoreProductCard[];
}) {
  const { addToCart } = useCart();
  const { wishlistIds, toggleWishlist } = useWishlist();

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.variants[0]?.id ?? null
  );
  const [activeImage, setActiveImage] = useState(product.primaryImageUrl);
  const [quantity, setQuantity] = useState(1);

  const handleVariantMatch = (id: string, img?: string | null) => {
    setSelectedVariantId(id);
    if (img) setActiveImage(img);
  };

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? null;

  const displayPrice = activeVariant?.sellingPricePaise ?? product.sellingPricePaise;
  const displayOriginal = activeVariant?.originalPricePaise ?? product.originalPricePaise;
  const maxStock = activeVariant ? activeVariant.stockQuantity : product.stockQuantity;
  const discount = calcDiscountPercent(displayPrice, displayOriginal);
  const isWishlisted = wishlistIds.has(product.id);

  const handleAdd = () => {
    void addToCart({
      key: `${product.id}:${activeVariant?.id ?? "base"}`,
      productId: product.id,
      variantId: activeVariant?.id ?? null,
      slug: product.slug,
      name: product.name,
      brandName: product.brandName,
      variantLabel: activeVariant?.label ?? null,
      size: activeVariant?.attributes?.size ?? null,
      color: activeVariant?.attributes?.color ?? null,
      imageUrl: activeVariant?.imageUrl ?? product.primaryImageUrl,
      unitPricePaise: displayPrice,
      quantity,
      maxStock,
    });
  };

  return (
    <div className="py-10 lg:py-16">
      <Suspense fallback={null}>
        <VariantQuerySync product={product} onMatch={handleVariantMatch} />
      </Suspense>

      <div className="luxury-container">
        <nav aria-label="Breadcrumb" className="text-[12px] text-[#6b655c] mb-8 flex items-center gap-2">
          <Link href="/" className="hover:text-[#0e0e10]">Home</Link>
          <span>/</span>
          <Link href={`/${product.categorySlug}`} className="hover:text-[#0e0e10]">
            {product.categoryName}
          </Link>
          <span>/</span>
          <span className="text-[#0e0e10]">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16">
          {/* Gallery */}
          <div className="space-y-4">
            <div className="relative aspect-square overflow-hidden rounded-2xl border border-[#e5ded2] bg-[#f4efe6]">
              <Image
                src={activeImage}
                alt={product.name}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto no-scrollbar">
                {product.images.map((img) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveImage(img.url)}
                    className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2 cursor-pointer ${
                      activeImage === img.url ? "border-[#c5a25d]" : "border-transparent"
                    }`}
                  >
                    <Image
                      src={img.url}
                      alt={img.altText || `${product.name} view`}
                      width={80}
                      height={80}
                      sizes="80px"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Buy Box */}
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#c5a25d]">
              {product.brandName}
            </p>
            <h1 className="mt-2 font-serif text-[34px] lg:text-[44px] font-semibold text-[#0e0e10] leading-tight">
              {product.name}
            </h1>
            {product.isDemoData && (
              <span className="mt-2 inline-block rounded-full bg-[#eae2d3] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#2a2a2e]">
                Demonstration Listing · Sample Pricing
              </span>
            )}

            <div className="mt-5 flex items-baseline gap-3">
              <span className="text-[28px] font-semibold text-[#0e0e10]">
                {formatINR(displayPrice)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-[16px] text-[#8a8275] line-through">
                    {formatINR(displayOriginal)}
                  </span>
                  <span className="rounded-full bg-[#0e0e10] px-2.5 py-0.5 text-[11px] font-semibold text-[#c5a25d]">
                    Save {discount}%
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-[12px] text-[#6b655c]">
              SKU: {activeVariant?.sku ?? product.sku} ·{" "}
              {maxStock > 0 ? `${maxStock} in stock` : "Out of stock"}
            </p>

            {/* Variants */}
            {product.variants.length > 0 && (
              <div className="mt-7">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] mb-3">
                  Select Option
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      disabled={v.stockQuantity <= 0}
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setQuantity(1);
                        if (v.imageUrl) setActiveImage(v.imageUrl);
                      }}
                      className={`rounded-full border px-5 py-2 text-[13px] font-medium transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        selectedVariantId === v.id
                          ? "border-[#0e0e10] bg-[#0e0e10] text-[#fbf9f5]"
                          : "border-[#d6ccbc] bg-white text-[#0e0e10] hover:border-[#0e0e10]"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Qty + Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-[#d6ccbc] bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-4 py-3 text-[16px] cursor-pointer"
                >
                  −
                </button>
                <span className="px-3 text-[14px] font-semibold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, maxStock), q + 1))}
                  className="px-4 py-3 text-[16px] cursor-pointer"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                disabled={maxStock <= 0}
                onClick={handleAdd}
                className="flex-1 min-w-[200px] rounded-full bg-[#0e0e10] py-3.5 px-8 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#2a2a2e] disabled:opacity-40 transition cursor-pointer"
              >
                {maxStock <= 0 ? "Out of Stock" : "Add to Bag"}
              </button>
              <button
                type="button"
                onClick={() =>
                  void toggleWishlist(product.id, {
                    name: product.name,
                    slug: product.slug,
                    variantId: activeVariant?.id ?? null,
                    variantLabel: activeVariant?.label ?? null,
                    size: activeVariant?.attributes?.size ?? null,
                    color: activeVariant?.attributes?.color ?? null,
                  })
                }
                aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#d6ccbc] bg-white hover:border-[#c5a25d] cursor-pointer"
              >
                <Heart
                  className={`h-5 w-5 ${isWishlisted ? "fill-[#c5a25d] text-[#c5a25d]" : ""}`}
                />
              </button>
            </div>

            <div className="mt-6 rounded-xl border border-[#e5ded2] bg-[#f4efe6]/60 p-4 space-y-2 text-[12px] text-[#4a453e]">
              <p className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#c5a25d]" />
                {product.dispatchTime ?? "Insured delivery across India"}
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#c5a25d]" />
                Online payment is currently pending — submit as an order request.
              </p>
            </div>

            <div className="mt-8 border-t border-[#e5ded2] pt-6">
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] mb-2">
                Description
              </h2>
              <p className="text-[14px] leading-relaxed text-[#4a453e]">
                {product.description}
              </p>
            </div>

            {product.specs && Object.keys(product.specs).length > 0 && (
              <div className="mt-8 border-t border-[#e5ded2] pt-6">
                <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] mb-4">
                  Specifications
                </h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
                  {Object.entries(product.specs).map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-white border border-[#eae2d3] p-3">
                      <dt className="text-[10px] uppercase tracking-wider text-[#6b655c]">
                        {k.replace(/([A-Z])/g, " $1")}
                      </dt>
                      <dd className="mt-0.5 font-medium text-[#0e0e10]">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>

        {/* Related Products (internal linking + discovery) */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#e5ded2]">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#c5a25d]">
                  Curated Pairing
                </p>
                <h2 className="font-serif text-[28px] lg:text-[34px] font-semibold text-[#0e0e10]">
                  More in {product.categoryName}
                </h2>
              </div>
              <Link
                href={`/${product.categorySlug}`}
                className="text-[12px] font-semibold uppercase tracking-wider border-b border-[#0e0e10] pb-0.5 hover:text-[#c5a25d] hover:border-[#c5a25d] transition"
              >
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
              {relatedProducts.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
