import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAuth } from "@/lib/auth/guards";
import { getFormattedCart } from "@/lib/data/cart";
import { cartAddSchema, cartPatchSchema } from "@/lib/validators";

const uuidSchema = z.string().uuid("Invalid cart item ID");

export async function GET() {
  try {
    const user = await requireAuth();
    const items = await getFormattedCart(user.id);
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load cart" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = cartAddSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid cart payload" },
        { status: 400 }
      );
    }

    const { productId, quantity } = parsed.data;
    const requestedVariantId = parsed.data.variantId ?? null;

    await prisma.$transaction(
      async (tx) => {
        const product = await tx.product.findUnique({
          where: { id: productId },
          include: { variants: { where: { isActive: true } } },
        });
        if (!product || product.status !== "PUBLISHED") {
          throw new Error("Product is unavailable.");
        }

        let maxStock = product.stockQuantity;
        let variantId: string | null = requestedVariantId;

        if (variantId) {
          const variant = product.variants.find((v) => v.id === variantId);
          if (!variant) {
            throw new Error("Selected option is unavailable.");
          }
          maxStock = variant.stockQuantity;
        } else if (product.variants.length > 0) {
          const fallback =
            product.variants.find((v) => v.stockQuantity > 0) ?? product.variants[0];
          variantId = fallback.id;
          maxStock = fallback.stockQuantity;
        }

        if (maxStock <= 0) {
          throw new Error("This option is currently out of stock.");
        }

        const cart = await tx.cart.upsert({
          where: { userId: user.id },
          update: {},
          create: { userId: user.id },
        });

        const existing = await tx.cartItem.findFirst({
          where: { cartId: cart.id, productId: product.id, variantId },
        });

        if (existing) {
          await tx.cartItem.update({
            where: { id: existing.id },
            data: { quantity: Math.min(maxStock, existing.quantity + quantity) },
          });
        } else {
          await tx.cartItem.create({
            data: {
              cartId: cart.id,
              productId: product.id,
              variantId,
              quantity: Math.min(maxStock, quantity),
            },
          });
        }
      },
      { maxWait: 10000, timeout: 20000 }
    );

    const items = await getFormattedCart(user.id);
    return NextResponse.json({ items }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Failed to add to cart";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = cartPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid cart update" },
        { status: 400 }
      );
    }

    const { itemId, quantity } = parsed.data;
    const cart = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (!cart) return NextResponse.json({ items: [] });

    const item = await prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
      include: { product: true, variant: true },
    });
    if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });

    if (quantity <= 0) {
      await prisma.cartItem.delete({ where: { id: item.id } });
    } else {
      const maxStock = item.variant?.stockQuantity ?? item.product.stockQuantity;
      if (maxStock <= 0 || item.product.status !== "PUBLISHED") {
        return NextResponse.json({ error: "Product is out of stock" }, { status: 400 });
      }
      await prisma.cartItem.update({
        where: { id: item.id },
        data: { quantity: Math.min(maxStock, quantity) },
      });
    }

    const items = await getFormattedCart(user.id);
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update cart" }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get("itemId");
    const clearAll = searchParams.get("clear") === "true";

    const cart = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (cart) {
      if (clearAll) {
        await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
      } else if (itemId) {
        const parsed = uuidSchema.safeParse(itemId);
        if (!parsed.success) {
          return NextResponse.json({ error: "Invalid itemId" }, { status: 400 });
        }
        await prisma.cartItem.deleteMany({ where: { id: parsed.data, cartId: cart.id } });
      }
    }

    const items = await getFormattedCart(user.id);
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to remove item" }, { status: 400 });
  }
}
