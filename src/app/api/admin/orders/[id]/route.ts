import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma, serializeBigInt } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { logAdminAction } from "@/lib/auth/audit";
import { revalidateCatalogProducts } from "@/lib/cache";
import { adminOrderUpdateSchema } from "@/lib/validators";
import {
  ALLOWED_ORDER_TRANSITIONS,
  ALLOWED_RETURN_TRANSITIONS,
  canRestoreStockOnCancel,
} from "@/lib/orders";

const uuidSchema = z.string().uuid("Invalid order ID");

const ADMIN_ORDER_INCLUDE = {
  items: {
    include: {
      product: { select: { id: true, slug: true, status: true, name: true } },
    },
  },
  payments: { orderBy: { createdAt: "desc" as const } },
};

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const [order, history] = await Promise.all([
      prisma.order.findUnique({
        where: { id: idCheck.data },
        include: ADMIN_ORDER_INCLUDE,
      }),
      prisma.adminAuditLog.findMany({
        where: { entityType: "Order", entityId: idCheck.data },
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { fullName: true, email: true, role: true } } },
      }),
    ]);

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    return NextResponse.json(serializeBigInt({ order, history }));
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const body = await req.json();
    const parsed = adminOrderUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const existing = await prisma.order.findUnique({
      where: { id: idCheck.data },
      include: { items: true, payments: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const isOrderStatusChanging =
      Boolean(d.orderStatus) && d.orderStatus !== existing.orderStatus;
    const isReturnStatusChanging =
      Boolean(d.returnStatus) && d.returnStatus !== existing.returnStatus;

    // Validate order status transition
    if (isOrderStatusChanging && d.orderStatus) {
      const allowed = ALLOWED_ORDER_TRANSITIONS[existing.orderStatus] ?? [];
      if (!allowed.includes(d.orderStatus)) {
        return NextResponse.json(
          {
            error: `Invalid order status transition from ${existing.orderStatus} to ${d.orderStatus}.`,
          },
          { status: 400 }
        );
      }
    }

    // Validate return status transition
    if (isReturnStatusChanging && d.returnStatus) {
      if (!existing.returnStatus) {
        if (existing.orderStatus !== "DELIVERED" || d.returnStatus !== "RETURN_REQUESTED") {
          return NextResponse.json(
            { error: "Return workflow can only begin on Delivered orders with Return Requested." },
            { status: 400 }
          );
        }
      } else {
        const allowed = ALLOWED_RETURN_TRANSITIONS[existing.returnStatus] ?? [];
        if (!allowed.includes(d.returnStatus)) {
          return NextResponse.json(
            {
              error: `Invalid return status transition from ${existing.returnStatus} to ${d.returnStatus}.`,
            },
            { status: 400 }
          );
        }
      }
    }

    // Payment confirmation guard
    if (d.paymentStatus === "PAID" && !d.verificationNotes && !d.providerReference) {
      return NextResponse.json(
        { error: "Verification note or payment reference is required to mark an order PAID." },
        { status: 400 }
      );
    }

    // Refund confirmation guard: never mark REFUNDED without a recorded refund reference
    const isCompletingRefund =
      d.returnStatus === "REFUNDED" || d.paymentStatus === "REFUNDED";
    const resolvedRefundRef = (d.refundReference ?? existing.refundReference ?? "").trim();
    if (isCompletingRefund && !resolvedRefundRef) {
      return NextResponse.json(
        {
          error:
            "A refund confirmation reference is required before marking a refund as completed.",
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const shouldCancel = isOrderStatusChanging && d.orderStatus === "CANCELLED";
    const shouldRestoreOnCancel =
      shouldCancel && !existing.stockReleased && canRestoreStockOnCancel(existing.orderStatus);
    const shouldRestockOnReturn =
      d.returnStatus === "RETURNED" &&
      Boolean(d.restockReturnedItems) &&
      !existing.stockReleased;

    const updated = await prisma.$transaction(
      async (tx) => {
        if (shouldRestoreOnCancel) {
          for (const item of existing.items) {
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
          const logRows = existing.items
            .filter((item) => Boolean(item.productId))
            .map((item) => ({
              productId: item.productId!,
              variantId: item.variantId,
              actorId: admin.id,
              type: "RELEASE" as const,
              delta: item.quantity,
              reason: `Admin cancelled: ${existing.orderNumber}`,
              referenceId: existing.id,
            }));
          if (logRows.length > 0) {
            await tx.inventoryLog.createMany({ data: logRows });
          }
        }

        if (shouldRestockOnReturn) {
          for (const item of existing.items) {
            if (item.variantId) {
              await tx.productVariant.updateMany({
                where: { id: item.variantId },
                data: { stockQuantity: { increment: item.quantity } },
              });
            } else if (item.productId) {
              await tx.product.updateMany({
                where: { id: item.productId },
                data: { stockQuantity: { increment: item.quantity } },
              });
            }
          }
          const logRows = existing.items
            .filter((item) => Boolean(item.productId))
            .map((item) => ({
              productId: item.productId!,
              variantId: item.variantId,
              actorId: admin.id,
              type: "RESTOCK" as const,
              delta: item.quantity,
              reason: `Returned order restocked: ${existing.orderNumber}`,
              referenceId: existing.id,
            }));
          if (logRows.length > 0) {
            await tx.inventoryLog.createMany({ data: logRows });
          }
        }

        const nextPaymentStatus =
          d.returnStatus === "REFUNDED"
            ? "REFUNDED"
            : d.paymentStatus ?? undefined;

        const order = await tx.order.update({
          where: { id: existing.id },
          data: {
            ...(d.orderStatus ? { orderStatus: d.orderStatus } : {}),
            ...(nextPaymentStatus ? { paymentStatus: nextPaymentStatus } : {}),
            ...(d.trackingNumber !== undefined ? { trackingNumber: d.trackingNumber || null } : {}),
            ...(d.shippingCarrier !== undefined ? { shippingCarrier: d.shippingCarrier || null } : {}),
            ...(d.internalNotes !== undefined ? { internalNotes: d.internalNotes || null } : {}),
            ...(shouldCancel
              ? {
                  cancelledAt: now,
                  cancellationReason:
                    d.cancellationReason || d.internalNotes || "Cancelled by administrator",
                  cancelledBy: "ADMIN",
                }
              : {}),
            ...(shouldRestoreOnCancel || shouldRestockOnReturn ? { stockReleased: true } : {}),
            ...(d.returnStatus ? { returnStatus: d.returnStatus } : {}),
            ...(d.returnAdminNotes !== undefined
              ? { returnAdminNotes: d.returnAdminNotes || null }
              : {}),
            ...(d.returnStatus === "RETURN_REQUESTED" && !existing.returnRequestedAt
              ? { returnRequestedAt: now }
              : {}),
            ...(d.returnStatus === "RETURN_REJECTED" || d.returnStatus === "REFUNDED"
              ? { returnResolvedAt: now }
              : {}),
            ...(isCompletingRefund
              ? {
                  refundConfirmedAt: existing.refundConfirmedAt ?? now,
                  refundReference: resolvedRefundRef,
                  refundConfirmedByAdminId: admin.id,
                }
              : {}),
          },
          include: ADMIN_ORDER_INCLUDE,
        });

        if (nextPaymentStatus) {
          await tx.payment.updateMany({
            where: { orderId: existing.id },
            data: {
              status: nextPaymentStatus,
              ...(d.providerReference !== undefined
                ? { providerReference: d.providerReference }
                : {}),
              ...(isCompletingRefund && resolvedRefundRef
                ? {
                    providerReference: resolvedRefundRef,
                    verificationNotes:
                      d.returnAdminNotes ||
                      d.verificationNotes ||
                      `Refund confirmed (${resolvedRefundRef})`,
                  }
                : d.verificationNotes !== undefined
                  ? { verificationNotes: d.verificationNotes }
                  : {}),
              verifiedByAdminId: admin.id,
              verifiedAt:
                nextPaymentStatus === "PAID" || nextPaymentStatus === "REFUNDED"
                  ? now
                  : undefined,
            },
          });
        }

        return order;
      },
      { maxWait: 10000, timeout: 30000 }
    );

    // Log descriptive audit event
    let actionName = "ORDER_UPDATE";
    if (shouldCancel) actionName = "ORDER_CANCELLED_BY_ADMIN";
    else if (d.returnStatus === "REFUNDED") actionName = "REFUND_CONFIRMED";
    else if (isReturnStatusChanging && d.returnStatus) actionName = `RETURN_STATUS_${d.returnStatus}`;

    await logAdminAction({
      actorId: admin.id,
      action: actionName,
      entityType: "Order",
      entityId: existing.id,
      metadata: {
        orderNumber: existing.orderNumber,
        previousOrderStatus: existing.orderStatus,
        orderStatus: d.orderStatus ?? existing.orderStatus,
        previousReturnStatus: existing.returnStatus,
        returnStatus: d.returnStatus ?? existing.returnStatus,
        paymentStatus: updated.paymentStatus,
        cancellationReason: shouldCancel
          ? d.cancellationReason || d.internalNotes || "Cancelled by administrator"
          : undefined,
        returnAdminNotes: d.returnAdminNotes || undefined,
        refundReference: isCompletingRefund ? resolvedRefundRef : undefined,
        restocked: shouldRestockOnReturn || shouldRestoreOnCancel || undefined,
        trackingNumber: d.trackingNumber || undefined,
        shippingCarrier: d.shippingCarrier || undefined,
        note: d.internalNotes || d.verificationNotes || undefined,
      },
    });

    const history = await prisma.adminAuditLog.findMany({
      where: { entityType: "Order", entityId: existing.id },
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { fullName: true, email: true, role: true } } },
    });

    if (shouldRestoreOnCancel || shouldRestockOnReturn) {
      revalidateCatalogProducts();
    }

    return NextResponse.json(serializeBigInt({ order: updated, history }));
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Failed to update order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
