import "server-only";
import { prisma } from "@/lib/prisma";
import type { CartClientItem } from "@/lib/types";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80";

export async function getFormattedCart(userId: string): Promise<CartClientItem[]> {
  const cart = await prisma.cart.findUnique({
    where: { userId },
    select: {
      items: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          productId: true,
          variantId: true,
          quantity: true,
          product: {
            select: {
              name: true,
              slug: true,
              status: true,
              sellingPrice: true,
              stockQuantity: true,
              brand: { select: { name: true } },
              images: {
                orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }],
                take: 1,
                select: { url: true },
              },
            },
          },
          variant: {
            select: {
              label: true,
              sellingPrice: true,
              stockQuantity: true,
              imageUrl: true,
              isActive: true,
            },
          },
        },
      },
    },
  });

  if (!cart) return [];

  return cart.items.map((item) => {
    const unitPrice = item.variant?.sellingPrice ?? item.product.sellingPrice;
    const maxStock = item.variant?.stockQuantity ?? item.product.stockQuantity;
    const available =
      item.product.status === "PUBLISHED" &&
      (!item.variantId || Boolean(item.variant?.isActive)) &&
      maxStock > 0;
    const imageUrl =
      item.variant?.imageUrl ?? item.product.images[0]?.url ?? FALLBACK_IMAGE;

    return {
      id: item.id,
      key: `${item.productId}:${item.variantId ?? "base"}`,
      productId: item.productId,
      variantId: item.variantId,
      quantity: Math.max(0, Math.min(item.quantity, Math.max(0, maxStock))),
      name: item.product.name,
      slug: item.product.slug,
      brandName: item.product.brand.name,
      variantLabel: item.variant?.label ?? null,
      imageUrl,
      unitPricePaise: unitPrice.toString(),
      maxStock,
      available,
    };
  });
}
