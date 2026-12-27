export type OrderStatusValue =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type PaymentStatusValue = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type ReturnStatusValue =
  | "RETURN_REQUESTED"
  | "RETURN_APPROVED"
  | "RETURN_REJECTED"
  | "RETURN_PICKUP_SCHEDULED"
  | "RETURNED"
  | "REFUND_PENDING"
  | "REFUNDED";

export type CancelledByValue = "CUSTOMER" | "ADMIN";

export const ORDER_STATUS_VALUES: readonly OrderStatusValue[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export const RETURN_STATUS_VALUES: readonly ReturnStatusValue[] = [
  "RETURN_REQUESTED",
  "RETURN_APPROVED",
  "RETURN_REJECTED",
  "RETURN_PICKUP_SCHEDULED",
  "RETURNED",
  "REFUND_PENDING",
  "REFUNDED",
];

export const RETURN_STATUS_LABELS: Record<ReturnStatusValue, string> = {
  RETURN_REQUESTED: "Return Requested",
  RETURN_APPROVED: "Return Approved",
  RETURN_REJECTED: "Return Rejected",
  RETURN_PICKUP_SCHEDULED: "Return Pickup Scheduled",
  RETURNED: "Returned",
  REFUND_PENDING: "Refund Pending",
  REFUNDED: "Refunded",
};

export const RETURN_STATUS_BADGE_CLASSES: Record<ReturnStatusValue, string> = {
  RETURN_REQUESTED: "bg-[#fbf5e8] text-[#8a6016] border border-[#e5d5b0]",
  RETURN_APPROVED: "bg-[#e8f0fe] text-[#1a56db] border border-[#c3d9fb]",
  RETURN_REJECTED: "bg-[#f5e1df] text-[#9b2c2c] border border-[#ecc4bf]",
  RETURN_PICKUP_SCHEDULED: "bg-[#efe9fe] text-[#5b21b6] border border-[#d6c7fc]",
  RETURNED: "bg-[#e3f1e8] text-[#2d6a4f] border border-[#b8dcc5]",
  REFUND_PENDING: "bg-[#fef3c7] text-[#92400e] border border-[#f6d97e]",
  REFUNDED: "bg-[#dcfce7] text-[#166534] border border-[#a7f3c0]",
};

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatusValue, readonly OrderStatusValue[]> = {
  PENDING: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"],
  PROCESSING: ["SHIPPED", "DELIVERED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const ALLOWED_RETURN_TRANSITIONS: Record<ReturnStatusValue, readonly ReturnStatusValue[]> = {
  RETURN_REQUESTED: ["RETURN_APPROVED", "RETURN_REJECTED"],
  RETURN_APPROVED: ["RETURN_PICKUP_SCHEDULED", "RETURNED", "RETURN_REJECTED"],
  RETURN_PICKUP_SCHEDULED: ["RETURNED"],
  RETURNED: ["REFUND_PENDING"],
  REFUND_PENDING: ["REFUNDED"],
  RETURN_REJECTED: [],
  REFUNDED: [],
};

export function canCustomerCancel(orderStatus: OrderStatusValue): boolean {
  return orderStatus === "PENDING" || orderStatus === "CONFIRMED";
}

export function canCustomerRequestReturn(
  orderStatus: OrderStatusValue,
  returnStatus?: ReturnStatusValue | null
): boolean {
  return orderStatus === "DELIVERED" && !returnStatus;
}

/**
 * Only restore inventory automatically when cancelling an unshipped order.
 * Shipped/delivered orders must go through the return inspection workflow.
 */
export function canRestoreStockOnCancel(orderStatus: OrderStatusValue): boolean {
  return (
    orderStatus === "PENDING" ||
    orderStatus === "CONFIRMED" ||
    orderStatus === "PROCESSING"
  );
}

export function formatReturnStatus(status?: ReturnStatusValue | null): string {
  if (!status) return "";
  return RETURN_STATUS_LABELS[status] ?? status;
}

export function formatOrderActionLabel(action: string): string {
  return action.replace(/_/g, " ");
}
