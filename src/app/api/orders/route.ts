import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma, serializeBigInt } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/guards";
import { revalidateCatalogProducts } from "@/lib/cache";
import { checkoutSchema } from "@/lib/validators";
import { getActivePaymentProvider } from "@/lib/payments/types";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const user = await getCurrentUser();
    const data = parsed.data;

    // Pre-fetch settings, products, variants, and coupon outside the transaction
    // to keep the interactive transaction fast and prevent PgBouncer pooler timeouts.
    const productIds = Array.from(new Set(data.items.map((i) => i.productId)));
    const variantIds = Array.from(
      new Set(data.items.map((i) => i.variantId).filter((v): v is string => Boolean(v)))
    );

    const [settings, products, variants, coupon] = await Promise.all([
      prisma.siteSettings.findUnique({ where: { id: "default" } }),
      prisma.product.findMany({
        where: { id: { in: productIds } },
        include: {
          brand: { select: { name: true } },
          images: { orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }], take: 1 },
        },
      }),
      variantIds.length > 0
        ? prisma.productVariant.findMany({
            where: { id: { in: variantIds }, isActive: true },
          })
        : Promise.resolve([]),
      data.couponCode
        ? prisma.coupon.findUnique({
            where: { code: data.couponCode.toUpperCase() },
          })
        : Promise.resolve(null),
    ]);

    const shippingCharge = settings?.shippingChargePaise ?? BigInt(50000);
    const freeThreshold = settings?.freeShippingThreshold ?? BigInt(2500000);
    const reservationHours = settings?.reservationHours ?? 48;

    const productMap = new Map(products.map((p) => [p.id, p]));
    const variantMap = new Map(variants.map((v) => [v.id, v]));

    let subtotal = BigInt(0);
    const snapshotItems: {
      productId: string;
      variantId: string | null;
      productName: string;
      brandName: string;
      variantLabel: string | null;
      sku: string;
      imageUrl: string | null;
      unitPricePaise: bigint;
      quantity: number;
      lineTotalPaise: bigint;
    }[] = [];

    for (const reqItem of data.items) {
      const product = productMap.get(reqItem.productId);
      if (!product || product.status !== "PUBLISHED") {
        return NextResponse.json(
          { error: "One or more products are no longer available." },
          { status: 400 }
        );
      }

      let unitPrice = product.sellingPrice;
      let sku = product.sku;
      let variantLabel: string | null = null;
      let variantId: string | null = null;

      if (reqItem.variantId) {
        const variant = variantMap.get(reqItem.variantId);
        if (!variant || variant.productId !== product.id) {
          return NextResponse.json(
            { error: `Selected option for ${product.name} is unavailable.` },
            { status: 400 }
          );
        }
        if (variant.stockQuantity < reqItem.quantity) {
          return NextResponse.json(
            { error: `Insufficient stock for ${product.name} (${variant.label}).` },
            { status: 400 }
          );
        }
        unitPrice = variant.sellingPrice;
        sku = variant.sku;
        variantLabel = variant.label;
        variantId = variant.id;
      } else if (product.stockQuantity < reqItem.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.name}.` },
          { status: 400 }
        );
      }

      const lineTotal = unitPrice * BigInt(reqItem.quantity);
      subtotal += lineTotal;

      snapshotItems.push({
        productId: product.id,
        variantId,
        productName: product.name,
        brandName: product.brand.name,
        variantLabel,
        sku,
        imageUrl: product.images[0]?.url ?? null,
        unitPricePaise: unitPrice,
        quantity: reqItem.quantity,
        lineTotalPaise: lineTotal,
      });
    }

    // Server-side coupon validation (never trust client discount)
    let discount = BigInt(0);
    let couponId: string | null = null;
    let couponCode: string | null = null;
    const now = new Date();
    if (
      coupon &&
      coupon.isActive &&
      (!coupon.startsAt || coupon.startsAt <= now) &&
      (!coupon.expiresAt || coupon.expiresAt >= now) &&
      (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit) &&
      subtotal >= coupon.minOrderValue
    ) {
      couponId = coupon.id;
      couponCode = coupon.code;
      discount =
        coupon.discountType === "FIXED"
          ? coupon.discountValue
          : (subtotal * coupon.discountValue) / BigInt(100);
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
      if (discount > subtotal) discount = subtotal;
    }

    const discountedSubtotal = subtotal - discount;
    const shipping = discountedSubtotal >= freeThreshold ? BigInt(0) : shippingCharge;
    const total = discountedSubtotal + shipping;
    const expiresAt = new Date(Date.now() + reservationHours * 60 * 60 * 1000);
    const orderNumber = `MA-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString("hex")
      .toUpperCase()}`;

    const createdOrder = await prisma.$transaction(
      async (tx) => {
        // Atomic conditional stock decrements to prevent overselling
        for (const item of snapshotItems) {
          if (item.variantId) {
            const res = await tx.productVariant.updateMany({
              where: {
                id: item.variantId,
                isActive: true,
                stockQuantity: { gte: item.quantity },
              },
              data: {
                stockQuantity: { decrement: item.quantity },
                reservedStock: { increment: item.quantity },
              },
            });
            if (res.count === 0) {
              throw new Error(
                `Insufficient stock for ${item.productName}${item.variantLabel ? ` (${item.variantLabel})` : ""}.`
              );
            }
          } else {
            const res = await tx.product.updateMany({
              where: {
                id: item.productId,
                status: "PUBLISHED",
                stockQuantity: { gte: item.quantity },
              },
              data: { stockQuantity: { decrement: item.quantity } },
            });
            if (res.count === 0) {
              throw new Error(`Insufficient stock for ${item.productName}.`);
            }
          }
        }

        if (couponId) {
          await tx.coupon.update({
            where: { id: couponId },
            data: { usedCount: { increment: 1 } },
          });
        }

        const order = await tx.order.create({
          data: {
            orderNumber,
            userId: user?.id ?? null,
            customerEmail: data.email.toLowerCase(),
            customerName: data.fullName,
            customerPhone: data.phone,
            shippingAddress: {
              line1: data.line1,
              line2: data.line2 ?? "",
              city: data.city,
              state: data.state,
              pinCode: data.pinCode,
              country: data.country,
            },
            orderStatus: "PENDING",
            paymentStatus: "PENDING",
            couponId,
            couponCode,
            subtotalPaise: subtotal,
            discountPaise: discount,
            shippingPaise: shipping,
            totalPaise: total,
            reservationExpiresAt: expiresAt,
            items: { create: snapshotItems },
            payments: {
              create: {
                provider: "PENDING_MANUAL",
                status: "PENDING",
                amountPaise: total,
              },
            },
          },
          include: { items: true, payments: true },
        });

        await tx.inventoryLog.createMany({
          data: snapshotItems.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            actorId: user?.id ?? null,
            type: "RESERVATION",
            delta: -item.quantity,
            reason: `Order request ${orderNumber}`,
            referenceId: order.id,
          })),
        });

        // Clear authenticated user's persisted cart after order is placed
        if (user) {
          const userCart = await tx.cart.findUnique({ where: { userId: user.id } });
          if (userCart) {
            await tx.cartItem.deleteMany({ where: { cartId: userCart.id } });
          }
        }

        return order;
      },
      { maxWait: 10000, timeout: 30000 }
    );

    const provider = getActivePaymentProvider();
    const paymentInit = await provider.initiatePayment({
      orderId: createdOrder.id,
      orderNumber: createdOrder.orderNumber,
      amountPaise: createdOrder.totalPaise,
      customerEmail: createdOrder.customerEmail,
    });

    // Stock changed — invalidate cached product availability immediately
    revalidateCatalogProducts();

    return NextResponse.json(
      serializeBigInt({
        order: createdOrder,
        payment: paymentInit,
      }),
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to submit order request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
