import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAuth } from "@/lib/auth/guards";
import { getFormattedCart } from "@/lib/data/cart";

const batchSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().nullable().optional(),
        quantity: z.coerce.number().int().min(1).max(10).default(1),
      })
    )
    .min(1)
    .max(20),
});

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = batchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid items payload" },
        { status: 400 }
      );
    }

    const incoming = parsed.data.items;
    const productIds = Array.from(new Set(incoming.map((i) => i.productId)));

    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, status: "PUBLISHED" },
      select: {
        id: true,
        stockQuantity: true,
        variants: {
          where: { isActive: true },
          select: { id: true, stockQuantity: true },
        },
      },
    });
    const productMap = new Map(products.map((p) => [p.id, p]));

    let addedCount = 0;
    let unavailableCount = 0;

    await prisma.$transaction(
      async (tx) => {
        const cart = await tx.cart.upsert({
          where: { userId: user.id },
          update: {},
          create: { userId: user.id },
          select: { id: true },
        });

        const existingItems = await tx.cartItem.findMany({
          where: { cartId: cart.id, productId: { in: productIds } },
          select: { id: true, productId: true, variantId: true, quantity: true },
        });

        const existingMap = new Map(
          existingItems.map((e) => [`${e.productId}:${e.variantId ?? "base"}`, e])
        );

        for (const reqItem of incoming) {
          const product = productMap.get(reqItem.productId);
          if (!product) {
            unavailableCount += 1;
            continue;
          }

          let variantId: string | null = reqItem.variantId ?? null;
          let maxStock = product.stockQuantity;

          if (variantId) {
            const v = product.variants.find((x) => x.id === variantId);
            if (!v) {
              unavailableCount += 1;
              continue;
            }
            maxStock = v.stockQuantity;
          } else if (product.variants.length > 0) {
            const fallback = product.variants.find((x) => x.stockQuantity > 0) ?? product.variants[0];
            variantId = fallback.id;
            maxStock = fallback.stockQuantity;
          }

          if (maxStock <= 0) {
            unavailableCount += 1;
            continue;
          }

          const key = `${product.id}:${variantId ?? "base"}`;
          const existing = existingMap.get(key);
          if (existing) {
            const nextQty = Math.min(maxStock, existing.quantity + reqItem.quantity);
            await tx.cartItem.update({
              where: { id: existing.id },
              data: { quantity: nextQty },
            });
            existing.quantity = nextQty;
          } else {
            const created = await tx.cartItem.create({
              data: {
                cartId: cart.id,
                productId: product.id,
                variantId,
                quantity: Math.min(maxStock, reqItem.quantity),
              },
              select: { id: true, productId: true, variantId: true, quantity: true },
            });
            existingMap.set(key, created);
          }
          addedCount += 1;
        }
      },
      { maxWait: 10000, timeout: 20000 }
    );

    const items = await getFormattedCart(user.id);
    return NextResponse.json({ items, addedCount, unavailableCount });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to add items to cart" }, { status: 400 });
  }
}
