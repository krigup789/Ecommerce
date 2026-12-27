"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingBag, Trash2, ExternalLink, RefreshCw, AlertCircle } from "lucide-react";
import { useWishlist } from "@/components/providers/StoreProvider";
import { calcDiscountPercent, formatINR } from "@/lib/format";
import type { WishlistClientItem } from "@/lib/types";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80";

function WishlistCard({ item }: { item: WishlistClientItem }) {
  const { removeFromWishlist, moveWishlistToCart } = useWishlist();
  const product = item.product;
  const activeVariants = product.variants ?? [];
  const defaultVariant =
    activeVariants.find((v) => v.stockQuantity > 0) ?? activeVariants[0] ?? null;

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    defaultVariant?.id ?? null
  );
  const [moving, setMoving] = useState(false);

  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ?? null;

  const imageUrl =
    selectedVariant?.imageUrl ?? product.images?.[0]?.url ?? FALLBACK_IMAGE;
  const sellingPrice = selectedVariant?.sellingPrice ?? product.sellingPrice;
  const originalPrice = selectedVariant?.originalPrice ?? product.originalPrice;
  const discount = calcDiscountPercent(sellingPrice, originalPrice);
  const stockQty = selectedVariant
    ? selectedVariant.stockQuantity
    : product.stockQuantity;
  const isPublished = product.status === "PUBLISHED";
  const isAvailable = isPublished && stockQty > 0;
  const isLowStock = isAvailable && stockQty <= 3;

  const sizes = Array.from(
    new Set(
      activeVariants
        .map((v) => v.attributes?.size)
        .filter((s): s is string => Boolean(s))
    )
  );
  const colors = Array.from(
    new Set(
      activeVariants
        .map((v) => v.attributes?.color)
        .filter((c): c is string => Boolean(c))
    )
  );

  const productHref = selectedVariant
    ? `/product/${product.slug}?variant=${encodeURIComponent(selectedVariant.id)}`
    : `/product/${product.slug}`;

  const handleMove = async () => {
    setMoving(true);
    try {
      await moveWishlistToCart({
        productId: product.id,
        variantId: selectedVariant?.id ?? null,
        quantity: 1,
        productName: product.name,
        removeFromWishlist: true,
        openDrawer: true,
      });
    } finally {
      setMoving(false);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#e5ded2] bg-white transition hover:border-[#c5a25d]">
      <div className="relative aspect-square w-full overflow-hidden bg-[#f4efe6]">
        <Link href={productHref} className="relative block h-full w-full">
          <Image
            src={imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {!isAvailable ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#2a2a2e] px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
            {!isPublished ? "Unavailable" : "Out of Stock"}
          </span>
        ) : discount > 0 ? (
          <span className="absolute left-3 top-3 rounded-full bg-[#0e0e10] px-3 py-1 text-[10px] font-semibold tracking-wider text-[#c5a25d]">
            -{discount}%
          </span>
        ) : null}

        <button
          type="button"
          onClick={() => void removeFromWishlist(product.id, product.name)}
          aria-label={`Remove ${product.name} from wishlist`}
          title="Remove from Wishlist"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-[#fbf9f5]/95 text-[#9b2c2c] shadow-sm hover:bg-white transition cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[11px] uppercase tracking-[0.16em] text-[#6b655c]">
          {product.brand?.name || "Maison Aurele"}
        </p>
        <Link
          href={productHref}
          className="mt-1 font-serif text-[20px] font-semibold leading-snug text-[#0e0e10] hover:text-[#c5a25d] transition line-clamp-2"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <span className="text-[17px] font-semibold text-[#0e0e10]">
            {formatINR(sellingPrice)}
          </span>
          {discount > 0 && (
            <>
              <span className="text-[13px] text-[#8a8275] line-through">
                {formatINR(originalPrice)}
              </span>
              <span className="text-[11px] font-semibold text-[#2d6a4f]">
                Save {discount}%
              </span>
            </>
          )}
        </div>

        <p
          className={`mt-1.5 text-[12px] font-medium ${
            !isAvailable
              ? "text-[#9b2c2c]"
              : isLowStock
                ? "text-[#b07d2b]"
                : "text-[#2d6a4f]"
          }`}
        >
          {!isPublished
            ? "Currently unavailable"
            : stockQty <= 0
              ? "Out of stock"
              : isLowStock
                ? `Low stock · Only ${stockQty} left`
                : "In stock"}
        </p>

        {activeVariants.length > 0 && (
          <div className="mt-3.5 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {activeVariants.map((variant) => {
                const selected = selectedVariantId === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={variant.stockQuantity <= 0}
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      selected
                        ? "border-[#0e0e10] bg-[#0e0e10] text-white"
                        : "border-[#d6ccbc] bg-[#fbf9f5] text-[#0e0e10] hover:border-[#0e0e10]"
                    }`}
                  >
                    {variant.label}
                  </button>
                );
              })}
            </div>
            {(sizes.length > 0 || colors.length > 0) && (
              <p className="text-[11px] text-[#6b655c]">
                {sizes.length > 0 && <span>Sizes: {sizes.join(", ")}</span>}
                {sizes.length > 0 && colors.length > 0 && <span> · </span>}
                {colors.length > 0 && <span>Colors: {colors.join(", ")}</span>}
              </p>
            )}
          </div>
        )}

        <div className="mt-auto pt-5 flex flex-col gap-2">
          <button
            type="button"
            disabled={!isAvailable || moving}
            onClick={() => void handleMove()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0e0e10] px-5 py-2.5 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#2a2a2e] disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {moving ? "Moving to Bag…" : !isAvailable ? "Unavailable" : "Add to Cart"}
          </button>

          <div className="flex items-center justify-between gap-2">
            <Link
              href={productHref}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-[#d6ccbc] px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-[#0e0e10] hover:border-[#0e0e10] transition"
            >
              <ExternalLink className="h-3 w-3" />
              View Product
            </Link>
            <button
              type="button"
              disabled={moving}
              onClick={() => void removeFromWishlist(product.id, product.name)}
              className="inline-flex items-center justify-center rounded-full border border-[#ecc4bf] px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-[#9b2c2c] hover:bg-[#fdf2f2] disabled:opacity-50 transition cursor-pointer"
            >
              Remove
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function WishlistClient() {
  const {
    wishlistItems,
    isAuthLoaded,
    isSignedIn,
    loadingWishlist,
    wishlistError,
    refreshWishlist,
  } = useWishlist();

  return (
    <div className="py-12 lg:py-16 luxury-container">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#e5ded2] mb-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#c5a25d]">
            Saved Curations
          </p>
          <h1 className="font-serif text-[34px] lg:text-[42px] font-semibold text-[#0e0e10] mt-1">
            Your Wishlist
            {isSignedIn && (
              <span className="ml-2 text-[#6b655c] font-normal text-[24px]">
                ({wishlistItems.length})
              </span>
            )}
          </h1>
        </div>
        {isSignedIn && (
          <button
            type="button"
            disabled={loadingWishlist}
            onClick={() => void refreshWishlist()}
            className="inline-flex items-center gap-2 rounded-full border border-[#d6ccbc] bg-white px-4 py-2 text-[12px] font-medium text-[#0e0e10] hover:border-[#0e0e10] disabled:opacity-50 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingWishlist ? "animate-spin" : ""}`} />
            Refresh
          </button>
        )}
      </div>

      {!isAuthLoaded || (loadingWishlist && wishlistItems.length === 0) ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="rounded-2xl border border-[#e5ded2] bg-white overflow-hidden animate-pulse">
              <div className="aspect-square bg-[#f4efe6]" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-20 rounded bg-[#eae2d3]" />
                <div className="h-5 w-3/4 rounded bg-[#eae2d3]" />
                <div className="h-4 w-1/3 rounded bg-[#eae2d3]" />
                <div className="h-10 w-full rounded-full bg-[#eae2d3] mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : !isSignedIn ? (
        <div className="rounded-2xl border border-[#e5ded2] bg-white p-12 text-center max-w-xl mx-auto">
          <Heart className="h-10 w-10 text-[#c5a25d] mx-auto mb-4" strokeWidth={1.5} />
          <h2 className="font-serif text-[26px] font-semibold text-[#0e0e10]">
            Sign in to view your wishlist
          </h2>
          <p className="mt-2 text-[14px] text-[#6b655c]">
            Your saved pieces are securely linked to your Maison Aurele account and stay synchronized across all your devices.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register?returnTo=%2Fwishlist&intent=wishlist"
              className="inline-flex rounded-full bg-[#0e0e10] px-7 py-2.5 text-[12px] font-semibold uppercase tracking-wider text-white hover:bg-[#2a2a2e] transition"
            >
              Create Account
            </Link>
            <Link
              href="/login?returnTo=%2Fwishlist&intent=wishlist"
              className="inline-flex rounded-full border border-[#0e0e10] px-7 py-2.5 text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] hover:bg-[#0e0e10] hover:text-white transition"
            >
              Sign In
            </Link>
          </div>
        </div>
      ) : wishlistError ? (
        <div className="rounded-2xl border border-[#ecc4bf] bg-[#fdf2f2] p-10 text-center max-w-xl mx-auto">
          <AlertCircle className="h-8 w-8 text-[#9b2c2c] mx-auto mb-3" />
          <p className="font-serif text-[22px] font-semibold text-[#0e0e10]">
            Could not load your wishlist
          </p>
          <p className="mt-1 text-[13px] text-[#9b2c2c]">{wishlistError}</p>
          <button
            type="button"
            onClick={() => void refreshWishlist()}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0e0e10] px-6 py-2.5 text-[12px] uppercase tracking-wider text-white cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try Again
          </button>
        </div>
      ) : wishlistItems.length === 0 ? (
        <div className="rounded-2xl border border-[#e5ded2] bg-white p-12 text-center max-w-xl mx-auto">
          <Heart className="h-10 w-10 text-[#d6ccbc] mx-auto mb-4" strokeWidth={1.5} />
          <h2 className="font-serif text-[26px] font-semibold text-[#0e0e10]">
            Your wishlist is empty
          </h2>
          <p className="mt-2 text-[14px] text-[#6b655c]">
            Save bespoke sneakers, rare fragrances, and fine watches to revisit or move to your bag anytime.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex rounded-full bg-[#0e0e10] px-8 py-3 text-[12px] font-semibold uppercase tracking-wider text-white hover:bg-[#2a2a2e] transition"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {wishlistItems.map((item) => (
            <WishlistCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
