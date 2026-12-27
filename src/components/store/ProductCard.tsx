"use client";

import { Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { memo, useState } from "react";
import { useCart, useWishlist } from "@/components/providers/StoreProvider";
import { calcDiscountPercent, formatINR } from "@/lib/format";
import type { StoreProductCard } from "@/lib/types";

export const ProductCard = memo(function ProductCard({
  product,
  priority = false,
}: {
  product: StoreProductCard;
  priority?: boolean;
}) {
  const { addToCart } = useCart();
  const { wishlistIds, toggleWishlist } = useWishlist();
  const [hovered, setHovered] = useState(false);

  const isWishlisted = wishlistIds.has(product.id);
  const discount = calcDiscountPercent(
    product.sellingPricePaise,
    product.originalPricePaise
  );
  const isOutOfStock = product.stockQuantity <= 0;

  return (
    <article
      className="group flex flex-col h-full"
      onMouseEnter={() => {
        if (product.secondaryImageUrl && !hovered) setHovered(true);
      }}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#f4efe6] border border-[#eae2d3]">
        <Link
          href={`/product/${product.slug}`}
          aria-label={product.name}
          className="relative block h-full w-full"
        >
          <Image
            src={product.primaryImageUrl}
            alt={product.name}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
          {product.secondaryImageUrl && hovered && (
            <Image
              src={product.secondaryImageUrl}
              alt={`${product.name} alternate view`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
          )}
        </Link>

        {/* Discount or Out-of-stock badge */}
        {isOutOfStock ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#2a2a2e] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
            Sold Out
          </span>
        ) : discount > 0 ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#0e0e10] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#c5a25d]">
            -{discount}%
          </span>
        ) : null}

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={() =>
            void toggleWishlist(product.id, {
              name: product.name,
              slug: product.slug,
            })
          }
          aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#fbf9f5]/95 text-[#0e0e10] shadow-sm hover:bg-white transition cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 ${
              isWishlisted ? "fill-[#c5a25d] text-[#c5a25d]" : ""
            }`}
          />
        </button>

        {product.shipsIn2Days && !isOutOfStock && (
          <div className="absolute inset-x-0 bottom-0 bg-[#0e0e10]/90 text-[#c5a25d] py-1 overflow-hidden pointer-events-none">
            <div className="animate-ribbon text-[10px] font-semibold uppercase tracking-widest whitespace-nowrap">
              {Array.from({ length: 8 }).map((_, idx) => (
                <span key={idx} className="mx-3">
                  Express Dispatch · 48 Hours ✦
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center text-center pt-3.5 px-1">
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#6b655c]">
          {product.brandName}
        </p>
        <Link
          href={`/product/${product.slug}`}
          className="mt-1 text-[14px] sm:text-[15px] font-medium text-[#0e0e10] hover:text-[#c5a25d] transition line-clamp-1"
        >
          {product.name}
        </Link>

        <div className="mt-1.5 flex items-center justify-center gap-2">
          <span className="text-[14px] sm:text-[15px] font-semibold text-[#0e0e10]">
            {formatINR(product.sellingPricePaise)}
          </span>
          {discount > 0 && (
            <span className="text-[12px] text-[#8a8275] line-through">
              {formatINR(product.originalPricePaise)}
            </span>
          )}
        </div>

        <div className="mt-3 w-full pt-1 mt-auto">
          {product.hasVariants ? (
            <Link
              href={`/product/${product.slug}`}
              className="block w-full rounded-full border border-[#0e0e10] py-2.5 text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] hover:bg-[#0e0e10] hover:text-[#fbf9f5] transition"
            >
              Select Options
            </Link>
          ) : (
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() =>
                void addToCart({
                  key: `${product.id}:base`,
                  productId: product.id,
                  variantId: null,
                  slug: product.slug,
                  name: product.name,
                  brandName: product.brandName,
                  imageUrl: product.primaryImageUrl,
                  unitPricePaise: product.sellingPricePaise,
                  quantity: 1,
                  maxStock: product.stockQuantity,
                })
              }
              className="w-full rounded-full border border-[#0e0e10] py-2.5 text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] hover:bg-[#0e0e10] hover:text-[#fbf9f5] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {isOutOfStock ? "Out of Stock" : "Add to Bag"}
            </button>
          )}
        </div>
      </div>
    </article>
  );
});
