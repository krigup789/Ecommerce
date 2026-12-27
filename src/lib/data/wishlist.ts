import "server-only";
import { prisma } from "@/lib/prisma";
import type { ProductVariantAttributes, WishlistClientItem } from "@/lib/types";

export async function getFormattedWishlist(userId: string): Promise<WishlistClientItem[]> {
  const wishlist = await prisma.wishlist.findUnique({
    where: { userId },
    select: {
      items: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          productId: true,
          createdAt: true,
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              sku: true,
              sellingPrice: true,
              originalPrice: true,
              stockQuantity: true,
              status: true,
              brand: { select: { name: true } },
              category: { select: { name: true, slug: true } },
              images: {
                orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }],
                take: 1,
                select: { id: true, url: true, altText: true, isPrimary: true },
              },
              variants: {
                where: { isActive: true },
                orderBy: { sellingPrice: "asc" },
                select: {
                  id: true,
                  label: true,
                  sku: true,
                  sellingPrice: true,
                  originalPrice: true,
                  stockQuantity: true,
                  imageUrl: true,
                  attributes: true,
                  isActive: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!wishlist) return [];

  return wishlist.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    createdAt: item.createdAt.toISOString(),
    product: {
      id: item.product.id,
      name: item.product.name,
      slug: item.product.slug,
      sku: item.product.sku,
      sellingPrice: item.product.sellingPrice.toString(),
      originalPrice: item.product.originalPrice.toString(),
      stockQuantity: item.product.stockQuantity,
      status: item.product.status,
      brand: item.product.brand,
      category: item.product.category,
      images: item.product.images,
      variants: item.product.variants.map((v) => ({
        id: v.id,
        label: v.label,
        sku: v.sku,
        sellingPrice: v.sellingPrice.toString(),
        originalPrice: v.originalPrice.toString(),
        stockQuantity: v.stockQuantity,
        imageUrl: v.imageUrl,
        attributes:
          v.attributes && typeof v.attributes === "object"
            ? (v.attributes as ProductVariantAttributes)
            : null,
        isActive: v.isActive,
      })),
    },
  }));
}
