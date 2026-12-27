import "server-only";
import { prisma, serializeBigInt } from "@/lib/prisma";
import type { AdminOrderRow } from "@/components/admin/AdminOrdersClient";

export type AdminOrderSection = "active" | "returned" | "cancelled";

export interface AdminOrderCounts {
  active: number;
  returned: number;
  cancelled: number;
}

export interface AdminDashboardStats extends AdminOrderCounts {
  totalProducts: number;
  pendingOrders: number;
}

/**
 * Computes all admin order counts in a SINGLE SQL roundtrip instead of 3-4 separate COUNT queries.
 */
export async function getAdminOrderCounts(): Promise<AdminOrderCounts> {
  const rows = await prisma.$queryRaw<
    { active: bigint; returned: bigint; cancelled: bigint }[]
  >`
    SELECT
      COUNT(*) FILTER (WHERE order_status <> 'CANCELLED' AND return_status IS NULL) AS active,
      COUNT(*) FILTER (WHERE return_status IS NOT NULL) AS returned,
      COUNT(*) FILTER (WHERE order_status = 'CANCELLED') AS cancelled
    FROM orders
  `;
  const r = rows[0];
  return {
    active: Number(r?.active ?? 0),
    returned: Number(r?.returned ?? 0),
    cancelled: Number(r?.cancelled ?? 0),
  };
}

/**
 * Fetches all Admin Dashboard KPI counts in a single parallel roundtrip.
 */
export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const [totalProducts, orderStats] = await Promise.all([
    prisma.product.count(),
    prisma.$queryRaw<
      {
        active: bigint;
        pending: bigint;
        returned: bigint;
        cancelled: bigint;
      }[]
    >`
      SELECT
        COUNT(*) FILTER (WHERE order_status <> 'CANCELLED' AND return_status IS NULL) AS active,
        COUNT(*) FILTER (WHERE order_status = 'PENDING') AS pending,
        COUNT(*) FILTER (WHERE return_status IS NOT NULL) AS returned,
        COUNT(*) FILTER (WHERE order_status = 'CANCELLED') AS cancelled
      FROM orders
    `,
  ]);
  const r = orderStats[0];
  return {
    totalProducts,
    active: Number(r?.active ?? 0),
    pendingOrders: Number(r?.pending ?? 0),
    returned: Number(r?.returned ?? 0),
    cancelled: Number(r?.cancelled ?? 0),
  };
}

export async function getAdminOrdersBySection(
  section: AdminOrderSection,
  opts?: { page?: number; pageSize?: number }
): Promise<AdminOrderRow[]> {
  const where =
    section === "cancelled"
      ? { orderStatus: "CANCELLED" as const }
      : section === "returned"
        ? { returnStatus: { not: null } }
        : { orderStatus: { not: "CANCELLED" as const }, returnStatus: null };

  const orderBy =
    section === "cancelled"
      ? [{ cancelledAt: "desc" as const }, { createdAt: "desc" as const }]
      : section === "returned"
        ? [{ returnRequestedAt: "desc" as const }, { createdAt: "desc" as const }]
        : [{ createdAt: "desc" as const }];

  const page = Math.max(1, opts?.page ?? 1);
  const pageSize = Math.min(100, Math.max(10, opts?.pageSize ?? 50));

  const orders = await prisma.order.findMany({
    where,
    select: {
      id: true,
      orderNumber: true,
      customerName: true,
      customerEmail: true,
      customerPhone: true,
      shippingAddress: true,
      orderStatus: true,
      paymentStatus: true,
      subtotalPaise: true,
      discountPaise: true,
      shippingPaise: true,
      totalPaise: true,
      trackingNumber: true,
      shippingCarrier: true,
      internalNotes: true,
      stockReleased: true,
      cancelledAt: true,
      cancellationReason: true,
      cancelledBy: true,
      returnStatus: true,
      returnReason: true,
      returnRequestedAt: true,
      returnResolvedAt: true,
      returnAdminNotes: true,
      refundConfirmedAt: true,
      refundReference: true,
      createdAt: true,
      items: {
        select: {
          id: true,
          productName: true,
          brandName: true,
          variantLabel: true,
          sku: true,
          quantity: true,
          unitPricePaise: true,
          lineTotalPaise: true,
          imageUrl: true,
          product: { select: { id: true, slug: true, status: true, name: true } },
        },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          provider: true,
          status: true,
          amountPaise: true,
          providerReference: true,
          verificationNotes: true,
          createdAt: true,
        },
      },
    },
    orderBy,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return serializeBigInt(orders) as unknown as AdminOrderRow[];
}
