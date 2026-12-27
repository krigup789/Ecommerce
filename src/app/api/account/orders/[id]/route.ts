import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, serializeBigInt } from "@/lib/prisma";
import { AuthError, requireAuth } from "@/lib/auth/guards";
import { revalidateCatalogProducts } from "@/lib/cache";
import {
  canCustomerCancel,
  canCustomerRequestReturn,
  canRestoreStockOnCancel,
} from "@/lib/orders";

const uuidSchema = z.string().uuid("Invalid order ID");

const actionSchema = z.object({
  action: z.enum(["cancel", "return"]),
  reason: z.string().trim().min(3, "Please provide a brief reason (min 3 characters)").max(500),
});

const ORDER_DETAIL_INCLUDE = {
  items: {
    include: {
      product: { select: { id: true, slug: true, status: true, name: true, stockQuantity: true } },
    },
  },
  payments: { orderBy: { createdAt: "desc" as const } },
};

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const order = await prisma.order.findFirst({
      where: { id: idCheck.data, userId: user.id },
      include: { items: true, payments: true },
    });
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (parsed.data.action === "cancel") {
      if (!canCustomerCancel(order.orderStatus)) {
        return NextResponse.json(
          { error: "Only Pending or Confirmed orders can be cancelled." },
          { status: 400 }
        );
      }

      const now = new Date();
      const shouldRestoreStock =
        !order.stockReleased && canRestoreStockOnCancel(order.orderStatus);

      const updated = await prisma.$transaction(
        async (tx) => {
          if (shouldRestoreStock) {
            for (const item of order.items) {
              if (item.variantId) {
                const variant = await tx.productVariant.findUnique({
                  where: { id: item.variantId },
                  select: { id: true, reservedStock: true },
                });
                if (variant) {
                  const releaseReserved = Math.min(variant.reservedStock, item.quantity);
                  await tx.productVariant.update({
                    where: { id: variant.id },
                    data: {
                      stockQuantity: { increment: item.quantity },
                      reservedStock: { decrement: releaseReserved },
                    },
                  });
                }
              } else if (item.productId) {
                await tx.product.updateMany({
                  where: { id: item.productId },
                  data: { stockQuantity: { increment: item.quantity } },
                });
              }
            }
            const logRows = order.items
              .filter((i) => Boolean(i.productId))
              .map((i) => ({
                productId: i.productId!,
                variantId: i.variantId,
                actorId: user.id,
                type: "RELEASE" as const,
                delta: i.quantity,
                reason: `Customer cancelled: ${order.orderNumber}`,
                referenceId: order.id,
              }));
            if (logRows.length > 0) {
              await tx.inventoryLog.createMany({ data: logRows });
            }
          }

          const ord = await tx.order.update({
            where: { id: order.id },
            data: {
              orderStatus: "CANCELLED",
              cancelledAt: now,
              cancellationReason: parsed.data.reason,
              cancelledBy: "CUSTOMER",
              ...(shouldRestoreStock ? { stockReleased: true } : {}),
            },
            include: ORDER_DETAIL_INCLUDE,
          });

          await tx.adminAuditLog.create({
            data: {
              actorId: user.id,
              action: "CUSTOMER_CANCEL_ORDER",
              entityType: "Order",
              entityId: order.id,
              metadata: {
                orderNumber: order.orderNumber,
                reason: parsed.data.reason,
                cancelledBy: "CUSTOMER",
                previousStatus: order.orderStatus,
                stockRestored: shouldRestoreStock,
              },
            },
          });

          return ord;
        },
        { maxWait: 10000, timeout: 30000 }
      );

      if (shouldRestoreStock) {
        revalidateCatalogProducts();
      }

      return NextResponse.json(
        serializeBigInt({ order: updated, message: "Order cancelled successfully." })
      );
    }

    // Return request (eligible only for DELIVERED orders without an existing return request)
    if (!canCustomerRequestReturn(order.orderStatus, order.returnStatus)) {
      const msg = order.returnStatus
        ? "A return request has already been submitted for this order."
        : "Return requests are only eligible for Delivered orders.";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const now = new Date();
    const updated = await prisma.$transaction(
      async (tx) => {
        const ord = await tx.order.update({
          where: { id: order.id },
          data: {
            returnStatus: "RETURN_REQUESTED",
            returnReason: parsed.data.reason,
            returnRequestedAt: now,
          },
          include: ORDER_DETAIL_INCLUDE,
        });

        await tx.adminAuditLog.create({
          data: {
            actorId: user.id,
            action: "CUSTOMER_RETURN_REQUEST",
            entityType: "Order",
            entityId: order.id,
            metadata: {
              orderNumber: order.orderNumber,
              reason: parsed.data.reason,
              returnStatus: "RETURN_REQUESTED",
            },
          },
        });

        return ord;
      },
      { maxWait: 10000, timeout: 20000 }
    );

    return NextResponse.json(
      serializeBigInt({
        requested: true,
        order: updated,
        message: "Return request submitted for review.",
      })
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to process order request" }, { status: 400 });
  }
}
