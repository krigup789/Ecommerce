import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAuth } from "@/lib/auth/guards";
import { getFormattedCart } from "@/lib/data/cart";
import { getFormattedWishlist } from "@/lib/data/wishlist";
import { moveToCartSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = moveToCartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const { productId, quantity, removeFromWishlist } = parsed.data;
    const requestedVariantId = parsed.data.variantId ?? null;

    await prisma.$transaction(
      async (tx) => {
        const product = await tx.product.findUnique({
          where: { id: productId },
          include: {
            variants: {
              where: { isActive: true },
              orderBy: { sellingPrice: "asc" },
            },
          },
        });

        if (!product || product.status !== "PUBLISHED") {
          throw new Error("This product is currently unavailable.");
        }

        let targetVariantId: string | null = requestedVariantId;
        let maxStock = product.stockQuantity;

        if (product.variants.length > 0) {
          const variant = targetVariantId
            ? product.variants.find((v) => v.id === targetVariantId)
            : product.variants.find((v) => v.stockQuantity > 0) ?? product.variants[0];

          if (!variant) {
            throw new Error("Selected option is no longer available.");
          }
          targetVariantId = variant.id;
          maxStock = variant.stockQuantity;
        } else if (targetVariantId) {
          throw new Error("Selected option is no longer available.");
        }

        if (maxStock <= 0) {
          throw new Error("This item is currently out of stock.");
        }

        const cart = await tx.cart.upsert({
          where: { userId: user.id },
          update: {},
          create: { userId: user.id },
        });

        const existingCartItem = await tx.cartItem.findFirst({
          where: {
            cartId: cart.id,
            productId: product.id,
            variantId: targetVariantId,
          },
        });

        if (existingCartItem) {
          const nextQty = Math.min(maxStock, existingCartItem.quantity + quantity);
          await tx.cartItem.update({
            where: { id: existingCartItem.id },
            data: { quantity: nextQty },
          });
        } else {
          await tx.cartItem.create({
            data: {
              cartId: cart.id,
              productId: product.id,
              variantId: targetVariantId,
              quantity: Math.min(maxStock, quantity),
            },
          });
        }

        if (removeFromWishlist) {
          const wishlist = await tx.wishlist.findUnique({ where: { userId: user.id } });
          if (wishlist) {
            await tx.wishlistItem.deleteMany({
              where: { wishlistId: wishlist.id, productId: product.id },
            });
          }
        }
      },
      { maxWait: 10000, timeout: 20000 }
    );

    const [cartItems, wishlistItems] = await Promise.all([
      getFormattedCart(user.id),
      getFormattedWishlist(user.id),
    ]);

    return NextResponse.json({
      moved: true,
      cartItems,
      wishlistItems,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Failed to move item to cart";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
