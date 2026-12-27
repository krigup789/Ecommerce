"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Search,
  Eye,
  X,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { formatDateIN, formatDateTimeIN, formatINR } from "@/lib/format";
import {
  ALLOWED_ORDER_TRANSITIONS,
  ALLOWED_RETURN_TRANSITIONS,
  RETURN_STATUS_BADGE_CLASSES,
  RETURN_STATUS_LABELS,
  RETURN_STATUS_VALUES,
  formatOrderActionLabel,
  type CancelledByValue,
  type OrderStatusValue,
  type PaymentStatusValue,
  type ReturnStatusValue,
} from "@/lib/orders";
import type { AdminOrderCounts, AdminOrderSection } from "@/lib/data/admin-orders";

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pinCode?: string;
    country?: string;
  };
  orderStatus: OrderStatusValue;
  paymentStatus: PaymentStatusValue;
  subtotalPaise: string;
  discountPaise: string;
  shippingPaise: string;
  totalPaise: string;
  trackingNumber: string | null;
  shippingCarrier: string | null;
  internalNotes: string | null;
  stockReleased?: boolean;
  cancelledAt: string | null;
  cancellationReason: string | null;
  cancelledBy: CancelledByValue | null;
  returnStatus: ReturnStatusValue | null;
  returnReason: string | null;
  returnRequestedAt: string | null;
  returnResolvedAt: string | null;
  returnAdminNotes: string | null;
  refundConfirmedAt: string | null;
  refundReference: string | null;
  createdAt: string;
  items: {
    id: string;
    productName: string;
    brandName: string;
    variantLabel: string | null;
    sku: string;
    quantity: number;
    unitPricePaise: string;
    lineTotalPaise: string;
    imageUrl: string | null;
    product?: {
      id: string;
      slug: string;
      status: string;
      name: string;
    } | null;
  }[];
  payments: {
    id: string;
    provider: string;
    status: string;
    amountPaise: string;
    providerReference: string | null;
    verificationNotes: string | null;
    createdAt: string;
  }[];
}

interface AuditHistoryEntry {
  id: string;
  action: string;
  createdAt: string;
  metadata: Record<string, unknown> | null;
  actor: { fullName: string | null; email: string; role: string } | null;
}

const ACTIVE_ORDER_STATUSES: OrderStatusValue[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

const PAYMENT_STATUSES: PaymentStatusValue[] = ["PENDING", "PAID", "FAILED", "REFUNDED"];

const SECTION_META: Record<
  AdminOrderSection,
  { eyebrow: string; title: string; subtitle: string }
> = {
  active: {
    eyebrow: "Fulfillment & Requests",
    title: "Active Orders",
    subtitle: "Manage pending, confirmed, processing, shipped, and delivered orders.",
  },
  returned: {
    eyebrow: "Return & Refund Workflow",
    title: "Returned Orders",
    subtitle: "Review return requests, approve or reject returns, record notes, and confirm refunds.",
  },
  cancelled: {
    eyebrow: "Cancellation Archive",
    title: "Cancelled Orders",
    subtitle: "Review cancelled orders, reasons, initiation source, payment state, and full history.",
  },
};

export function AdminOrdersClient({
  initialOrders,
  section = "active",
  initialCounts,
}: {
  initialOrders: AdminOrderRow[];
  section?: AdminOrderSection;
  initialCounts: AdminOrderCounts;
}) {
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [counts, setCounts] = useState<AdminOrderCounts>(initialCounts);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [initiatorFilter, setInitiatorFilter] = useState<"ALL" | "CUSTOMER" | "ADMIN">("ALL");
  const [dateFilter, setDateFilter] = useState("");

  const [selected, setSelected] = useState<AdminOrderRow | null>(null);
  const [history, setHistory] = useState<AuditHistoryEntry[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [saving, setSaving] = useState(false);

  // Active order edit fields
  const [orderStatus, setOrderStatus] = useState<OrderStatusValue>("PENDING");
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusValue>("PENDING");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [shippingCarrier, setShippingCarrier] = useState("");
  const [providerReference, setProviderReference] = useState("");
  const [verificationNotes, setVerificationNotes] = useState("");
  const [internalNotes, setInternalNotes] = useState("");
  const [cancellationReason, setCancellationReason] = useState("");

  // Return workflow fields
  const [returnStatus, setReturnStatus] = useState<ReturnStatusValue>("RETURN_REQUESTED");
  const [returnAdminNotes, setReturnAdminNotes] = useState("");
  const [refundReference, setRefundReference] = useState("");
  const [restockReturnedItems, setRestockReturnedItems] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (section === "active" && statusFilter !== "ALL" && o.orderStatus !== statusFilter) {
        return false;
      }
      if (section === "returned" && statusFilter !== "ALL" && o.returnStatus !== statusFilter) {
        return false;
      }
      if (section === "cancelled" && initiatorFilter !== "ALL" && o.cancelledBy !== initiatorFilter) {
        return false;
      }
      if (dateFilter) {
        const targetDate =
          section === "cancelled"
            ? o.cancelledAt ?? o.createdAt
            : section === "returned"
              ? o.returnRequestedAt ?? o.createdAt
              : o.createdAt;
        if (!targetDate.startsWith(dateFilter)) return false;
      }
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.items.some((i) => i.productName.toLowerCase().includes(q))
      );
    });
  }, [orders, section, search, statusFilter, initiatorFilter, dateFilter]);

  const openDetail = async (o: AdminOrderRow) => {
    setSelected(o);
    setOrderStatus(o.orderStatus);
    setPaymentStatus(o.paymentStatus);
    setTrackingNumber(o.trackingNumber ?? "");
    setShippingCarrier(o.shippingCarrier ?? "");
    setProviderReference(o.payments[0]?.providerReference ?? "");
    setVerificationNotes(o.payments[0]?.verificationNotes ?? "");
    setInternalNotes(o.internalNotes ?? "");
    setCancellationReason(o.cancellationReason ?? "");
    setReturnStatus(o.returnStatus ?? "RETURN_REQUESTED");
    setReturnAdminNotes(o.returnAdminNotes ?? "");
    setRefundReference(o.refundReference ?? "");
    setRestockReturnedItems(false);
    setHistory([]);
    setLoadingDetail(true);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(o.id)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history || []);
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleSaveActiveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (paymentStatus === "PAID" && !verificationNotes.trim() && !providerReference.trim()) {
      toast.error("Provide a payment reference or verification note before marking PAID.");
      return;
    }
    if (paymentStatus === "REFUNDED" && !refundReference.trim()) {
      toast.error("Provide a refund confirmation reference before marking REFUNDED.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(selected.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderStatus,
          paymentStatus,
          trackingNumber: trackingNumber || undefined,
          shippingCarrier: shippingCarrier || undefined,
          providerReference: providerReference || undefined,
          verificationNotes: verificationNotes || undefined,
          internalNotes: internalNotes || undefined,
          cancellationReason:
            orderStatus === "CANCELLED" ? cancellationReason || undefined : undefined,
          refundReference: paymentStatus === "REFUNDED" ? refundReference.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update order");

      if (section === "active" && data.order.orderStatus === "CANCELLED") {
        setOrders((prev) => prev.filter((row) => row.id !== selected.id));
        setCounts((prev) => ({
          ...prev,
          active: Math.max(0, prev.active - 1),
          cancelled: prev.cancelled + 1,
        }));
        setSelected(null);
        toast.success("Order cancelled and moved to Cancelled Orders.");
      } else {
        setOrders((prev) => prev.map((row) => (row.id === selected.id ? data.order : row)));
        setSelected(data.order);
        setHistory(data.history || []);
        toast.success("Order updated successfully");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update order");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateReturn = async (
    targetStatus: ReturnStatusValue,
    customNotes?: string
  ) => {
    if (!selected) return;
    if (targetStatus === "REFUNDED" && !refundReference.trim()) {
      toast.error("Enter a refund confirmation reference before marking Refunded.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(selected.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          returnStatus: targetStatus,
          returnAdminNotes: (customNotes ?? returnAdminNotes) || undefined,
          refundReference:
            targetStatus === "REFUNDED" ? refundReference.trim() : undefined,
          restockReturnedItems:
            targetStatus === "RETURNED" ? restockReturnedItems : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update return status");
      setOrders((prev) => prev.map((row) => (row.id === selected.id ? data.order : row)));
      setSelected(data.order);
      setReturnStatus(data.order.returnStatus);
      setPaymentStatus(data.order.paymentStatus);
      setReturnAdminNotes(data.order.returnAdminNotes ?? "");
      setRefundReference(data.order.refundReference ?? "");
      setHistory(data.history || []);
      toast.success(`Return updated to ${RETURN_STATUS_LABELS[targetStatus]}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update return status");
    } finally {
      setSaving(false);
    }
  };

  const meta = SECTION_META[section];
  const allowedNextOrderStatuses = selected
    ? ([selected.orderStatus, ...(ALLOWED_ORDER_TRANSITIONS[selected.orderStatus] ?? [])] as OrderStatusValue[])
    : [];
  const allowedNextReturnStatuses = selected?.returnStatus
    ? ([selected.returnStatus, ...(ALLOWED_RETURN_TRANSITIONS[selected.returnStatus] ?? [])] as ReturnStatusValue[])
    : [];

  return (
    <div>
      {/* Header */}
      <div className="pb-5 border-b border-[#e5ded2] mb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#c5a25d]">
          {meta.eyebrow}
        </p>
        <h1 className="font-serif text-[32px] font-semibold text-[#0e0e10]">
          {meta.title} ({filtered.length})
        </h1>
        <p className="text-[13px] text-[#6b655c] mt-1">{meta.subtitle}</p>
      </div>

      {/* Order Management Section Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        <Link
          href="/admin/orders"
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-medium transition ${
            section === "active"
              ? "bg-[#0e0e10] text-white"
              : "border border-[#d6ccbc] bg-white text-[#0e0e10] hover:border-[#0e0e10]"
          }`}
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Active Orders
          <span className={section === "active" ? "text-[#c5a25d]" : "text-[#6b655c]"}>
            ({counts.active})
          </span>
        </Link>
        <Link
          href="/admin/orders/returned"
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-medium transition ${
            section === "returned"
              ? "bg-[#0e0e10] text-white"
              : "border border-[#d6ccbc] bg-white text-[#0e0e10] hover:border-[#0e0e10]"
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Returned Orders
          <span className={section === "returned" ? "text-[#c5a25d]" : "text-[#6b655c]"}>
            ({counts.returned})
          </span>
        </Link>
        <Link
          href="/admin/orders/cancelled"
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-medium transition ${
            section === "cancelled"
              ? "bg-[#0e0e10] text-white"
              : "border border-[#d6ccbc] bg-white text-[#0e0e10] hover:border-[#0e0e10]"
          }`}
        >
          <XCircle className="h-3.5 w-3.5" />
          Cancelled Orders
          <span className={section === "cancelled" ? "text-[#c5a25d]" : "text-[#6b655c]"}>
            ({counts.cancelled})
          </span>
        </Link>
      </div>

      {/* Payment Notice */}
      {section !== "cancelled" && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#e5d5b0] bg-[#fbf5e8] p-4 text-[13px] text-[#6b5323]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[#b07d2b]" />
          <p>
            <strong>Payment Gateway Integration: PENDING.</strong>{" "}
            {section === "returned"
              ? "Never mark a return as Refunded without entering an actual refund confirmation reference."
              : "Orders are recorded as manual requests. Never mark an order PAID without a verified payment reference or note."}
          </p>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <div className="relative">
          <Search className="h-4 w-4 text-[#6b655c] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, product…"
            className="w-full rounded-lg border border-[#d6ccbc] bg-white pl-9 pr-3 py-2 text-[13px] outline-none focus:border-[#c5a25d]"
          />
        </div>

        {section === "active" && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#d6ccbc] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#c5a25d]"
          >
            <option value="ALL">All Active Statuses</option>
            {ACTIVE_ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        )}

        {section === "returned" && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-[#d6ccbc] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#c5a25d]"
          >
            <option value="ALL">All Return Statuses</option>
            {RETURN_STATUS_VALUES.map((s) => (
              <option key={s} value={s}>
                {RETURN_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        )}

        {section === "cancelled" && (
          <select
            value={initiatorFilter}
            onChange={(e) =>
              setInitiatorFilter(e.target.value as "ALL" | "CUSTOMER" | "ADMIN")
            }
            className="rounded-lg border border-[#d6ccbc] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#c5a25d]"
          >
            <option value="ALL">Cancelled By: All</option>
            <option value="CUSTOMER">Customer</option>
            <option value="ADMIN">Administrator</option>
          </select>
        )}

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="rounded-lg border border-[#d6ccbc] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#c5a25d]"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#e5ded2] bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-[#f4efe6] text-[11px] uppercase tracking-wider text-[#6b655c]">
            <tr>
              <th className="p-3.5">Order #</th>
              <th className="p-3.5">
                {section === "returned"
                  ? "Requested"
                  : section === "cancelled"
                    ? "Cancelled"
                    : "Date"}
              </th>
              <th className="p-3.5">Customer</th>
              <th className="p-3.5">Products & Qty</th>
              <th className="p-3.5">Amount</th>
              {section === "returned" && <th className="p-3.5">Reason</th>}
              {section === "cancelled" && <th className="p-3.5">Reason</th>}
              {section === "cancelled" && <th className="p-3.5">Initiated By</th>}
              <th className="p-3.5">
                {section === "returned" ? "Return Status" : "Order Status"}
              </th>
              <th className="p-3.5">Payment</th>
              <th className="p-3.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f4efe6]">
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={section === "active" ? 8 : section === "returned" ? 9 : 10}
                  className="p-10 text-center text-[#6b655c]"
                >
                  {section === "returned"
                    ? "No return requests found."
                    : section === "cancelled"
                      ? "No cancelled orders found."
                      : "No active orders found."}
                </td>
              </tr>
            ) : (
              filtered.map((o) => {
                const totalQty = o.items.reduce((sum, i) => sum + i.quantity, 0);
                return (
                  <tr key={o.id} className="hover:bg-[#fbf9f5] align-top">
                    <td className="p-3.5 font-mono font-semibold whitespace-nowrap">
                      {o.orderNumber}
                    </td>
                    <td className="p-3.5 whitespace-nowrap text-[#6b655c]">
                      {section === "returned"
                        ? formatDateIN(o.returnRequestedAt ?? o.createdAt)
                        : section === "cancelled"
                          ? formatDateIN(o.cancelledAt ?? o.createdAt)
                          : formatDateIN(o.createdAt)}
                    </td>
                    <td className="p-3.5">
                      <p className="font-medium text-[#0e0e10]">{o.customerName}</p>
                      <p className="text-[11px] text-[#6b655c]">{o.customerEmail}</p>
                      <p className="text-[11px] text-[#6b655c]">{o.customerPhone}</p>
                    </td>
                    <td className="p-3.5 max-w-[220px]">
                      <p className="text-[12px] text-[#0e0e10] line-clamp-2">
                        {o.items
                          .map((i) => `${i.productName} (×${i.quantity})`)
                          .join(", ")}
                      </p>
                      <p className="text-[11px] text-[#6b655c] mt-0.5">
                        {o.items.length} line(s) · {totalQty} unit(s)
                      </p>
                    </td>
                    <td className="p-3.5 font-semibold whitespace-nowrap">
                      {formatINR(BigInt(o.totalPaise))}
                    </td>

                    {section === "returned" && (
                      <td className="p-3.5 max-w-[180px] text-[12px] text-[#4a453e]">
                        <p className="line-clamp-2">{o.returnReason || "—"}</p>
                      </td>
                    )}

                    {section === "cancelled" && (
                      <td className="p-3.5 max-w-[180px] text-[12px] text-[#4a453e]">
                        <p className="line-clamp-2">{o.cancellationReason || "—"}</p>
                      </td>
                    )}

                    {section === "cancelled" && (
                      <td className="p-3.5 whitespace-nowrap">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            o.cancelledBy === "CUSTOMER"
                              ? "bg-[#e8f0fe] text-[#1a56db]"
                              : "bg-[#eae2d3] text-[#4a3b1a]"
                          }`}
                        >
                          {o.cancelledBy === "CUSTOMER"
                            ? "Customer"
                            : o.cancelledBy === "ADMIN"
                              ? "Admin"
                              : "Unknown"}
                        </span>
                      </td>
                    )}

                    <td className="p-3.5 whitespace-nowrap">
                      {section === "returned" && o.returnStatus ? (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${RETURN_STATUS_BADGE_CLASSES[o.returnStatus]}`}
                        >
                          {RETURN_STATUS_LABELS[o.returnStatus]}
                        </span>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            o.orderStatus === "DELIVERED"
                              ? "bg-[#e3f1e8] text-[#2d6a4f]"
                              : o.orderStatus === "CANCELLED"
                                ? "bg-[#f5e1df] text-[#9b2c2c]"
                                : "bg-[#f4efe6] text-[#0e0e10]"
                          }`}
                        >
                          {o.orderStatus}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          o.paymentStatus === "PAID" || o.paymentStatus === "REFUNDED"
                            ? "bg-[#e3f1e8] text-[#2d6a4f]"
                            : o.paymentStatus === "FAILED"
                              ? "bg-[#f5e1df] text-[#9b2c2c]"
                              : "bg-[#eae2d3] text-[#6b5323]"
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="p-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => void openDetail(o)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#d6ccbc] px-3 py-1 text-[11px] font-medium hover:border-[#0e0e10] cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {section === "cancelled" ? "View" : "Manage"}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Order Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#e5ded2] mb-5">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-[#c5a25d]">
                  {section === "returned"
                    ? "Return Request Management"
                    : section === "cancelled"
                      ? "Cancelled Order Details"
                      : "Order Details"}
                </p>
                <h2 className="font-mono text-[22px] font-semibold">{selected.orderNumber}</h2>
                <p className="text-[12px] text-[#6b655c]">
                  Placed {formatDateTimeIN(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="p-1 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5 text-[13px]">
              <div className="rounded-xl border border-[#e5ded2] p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#6b655c] mb-1">Customer</p>
                <p className="font-semibold">{selected.customerName}</p>
                <p>{selected.customerEmail}</p>
                <p>{selected.customerPhone}</p>
              </div>
              <div className="rounded-xl border border-[#e5ded2] p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#6b655c] mb-1">Shipping Address</p>
                <p>{selected.shippingAddress.line1}</p>
                {selected.shippingAddress.line2 && <p>{selected.shippingAddress.line2}</p>}
                <p>
                  {selected.shippingAddress.city}, {selected.shippingAddress.state} –{" "}
                  {selected.shippingAddress.pinCode}
                </p>
                <p>{selected.shippingAddress.country}</p>
              </div>
            </div>

            {/* Cancellation Summary Card */}
            {selected.orderStatus === "CANCELLED" && (
              <div className="mb-5 rounded-xl border border-[#ecc4bf] bg-[#fdf2f2] p-4 text-[13px] text-[#7f1d1d]">
                <p className="font-semibold">
                  Cancelled{" "}
                  {selected.cancelledBy === "CUSTOMER"
                    ? "by Customer"
                    : selected.cancelledBy === "ADMIN"
                      ? "by Administrator"
                      : ""}
                  {selected.cancelledAt ? ` on ${formatDateTimeIN(selected.cancelledAt)}` : ""}
                </p>
                <p className="mt-1">
                  <strong>Reason:</strong> {selected.cancellationReason || "No reason recorded"}
                </p>
                <p className="mt-1 text-[12px]">
                  <strong>Inventory Status:</strong>{" "}
                  {selected.stockReleased ? "Stock restored to inventory" : "Stock not restored automatically"}
                </p>
              </div>
            )}

            {/* Return Summary Card */}
            {selected.returnStatus && (
              <div className="mb-5 rounded-xl border border-[#e5d5b0] bg-[#fbf5e8] p-4 text-[13px] text-[#4a3b1a]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">
                    Return Request · Requested{" "}
                    {formatDateTimeIN(selected.returnRequestedAt ?? selected.createdAt)}
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${RETURN_STATUS_BADGE_CLASSES[selected.returnStatus]}`}
                  >
                    {RETURN_STATUS_LABELS[selected.returnStatus]}
                  </span>
                </div>
                <p className="mt-2">
                  <strong>Customer Reason:</strong> {selected.returnReason || "No reason provided"}
                </p>
                {selected.returnResolvedAt && (
                  <p className="mt-1 text-[12px]">
                    <strong>Resolved At:</strong> {formatDateTimeIN(selected.returnResolvedAt)}
                  </p>
                )}
                {selected.refundReference && (
                  <p className="mt-1 text-[12px] text-[#166534] font-medium">
                    <strong>Refund Confirmed:</strong> {selected.refundReference}
                    {selected.refundConfirmedAt
                      ? ` (${formatDateTimeIN(selected.refundConfirmedAt)})`
                      : ""}
                  </p>
                )}
              </div>
            )}

            {/* Items */}
            <div className="rounded-xl border border-[#e5ded2] overflow-hidden mb-6">
              <div className="bg-[#f4efe6] px-4 py-2 text-[11px] uppercase tracking-wider text-[#6b655c]">
                Items ({selected.items.length})
              </div>
              <div className="divide-y divide-[#f4efe6]">
                {selected.items.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3.5 text-[13px]">
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-[11px] text-[#6b655c]">
                        {item.brandName}
                        {item.variantLabel ? ` · ${item.variantLabel}` : ""} · Qty: {item.quantity} · SKU: {item.sku}
                      </p>
                    </div>
                    <p className="font-semibold">{formatINR(BigInt(item.lineTotalPaise))}</p>
                  </div>
                ))}
              </div>
              <div className="bg-[#fbf9f5] px-4 py-3 text-[13px] space-y-1 border-t border-[#e5ded2]">
                <div className="flex justify-between">
                  <span className="text-[#6b655c]">Subtotal</span>
                  <span>{formatINR(BigInt(selected.subtotalPaise))}</span>
                </div>
                {BigInt(selected.discountPaise) > BigInt(0) && (
                  <div className="flex justify-between text-[#2d6a4f]">
                    <span>Discount</span>
                    <span>-{formatINR(BigInt(selected.discountPaise))}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#6b655c]">Shipping</span>
                  <span>{formatINR(BigInt(selected.shippingPaise))}</span>
                </div>
                <div className="flex justify-between font-semibold text-[15px] pt-1 border-t border-[#e5ded2]">
                  <span>Total</span>
                  <span>{formatINR(BigInt(selected.totalPaise))}</span>
                </div>
              </div>
            </div>

            {/* RETURN MANAGEMENT FORM */}
            {section === "returned" && selected.returnStatus && (
              <div className="space-y-4 text-[13px] mb-6 rounded-xl border border-[#e5ded2] p-4 bg-[#fbf9f5]">
                <h3 className="font-serif text-[20px] font-semibold">
                  Update Return Status
                </h3>

                {/* Quick Approve / Reject buttons for new return requests */}
                {selected.returnStatus === "RETURN_REQUESTED" && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleUpdateReturn("RETURN_APPROVED")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#2d6a4f] px-5 py-2 text-[12px] font-medium text-white disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve Return
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleUpdateReturn("RETURN_REJECTED")}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#9b2c2c] px-5 py-2 text-[12px] font-medium text-white disabled:opacity-50 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject Return
                    </button>
                  </div>
                )}

                {allowedNextReturnStatuses.length > 1 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">
                        Next Return Status
                      </span>
                      <select
                        value={returnStatus}
                        onChange={(e) => setReturnStatus(e.target.value as ReturnStatusValue)}
                        className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                      >
                        {allowedNextReturnStatuses.map((s) => (
                          <option key={s} value={s}>
                            {RETURN_STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">
                        Refund Confirmation Ref {returnStatus === "REFUNDED" ? "(required)" : "(if refunding)"}
                      </span>
                      <input
                        value={refundReference}
                        onChange={(e) => setRefundReference(e.target.value)}
                        placeholder="e.g. RFD-UTR-123456"
                        className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white font-mono"
                      />
                    </label>
                  </div>
                )}

                {returnStatus === "RETURNED" && !selected.stockReleased && (
                  <label className="flex items-center gap-2 text-[12px] text-[#0e0e10] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={restockReturnedItems}
                      onChange={(e) => setRestockReturnedItems(e.target.checked)}
                    />
                    Restock inspected returned items back into inventory
                  </label>
                )}

                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">
                    Admin Notes (visible to customer)
                  </span>
                  <textarea
                    rows={2}
                    value={returnAdminNotes}
                    onChange={(e) => setReturnAdminNotes(e.target.value)}
                    placeholder="Pickup details, inspection findings, rejection reason, or refund note…"
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                  />
                </label>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-full border border-[#d6ccbc] bg-white px-5 py-2 text-[12px] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleUpdateReturn(returnStatus)}
                    className="rounded-full bg-[#0e0e10] px-6 py-2 text-[12px] font-medium text-white disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? "Saving…" : "Save Return Update"}
                  </button>
                </div>
              </div>
            )}

            {/* ACTIVE ORDER UPDATE FORM */}
            {section === "active" && (
              <form onSubmit={handleSaveActiveOrder} className="space-y-4 text-[13px] mb-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Order Status</span>
                    <select
                      value={orderStatus}
                      onChange={(e) => setOrderStatus(e.target.value as OrderStatusValue)}
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                    >
                      {allowedNextOrderStatuses.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Payment Status</span>
                    <select
                      value={paymentStatus}
                      onChange={(e) => setPaymentStatus(e.target.value as PaymentStatusValue)}
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                    >
                      {PAYMENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {orderStatus === "CANCELLED" && (
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#9b2c2c]">
                      Cancellation Reason
                    </span>
                    <input
                      value={cancellationReason}
                      onChange={(e) => setCancellationReason(e.target.value)}
                      placeholder="Explain why this order is being cancelled"
                      className="mt-1 w-full rounded-lg border border-[#ecc4bf] px-3 py-2"
                    />
                  </label>
                )}

                {paymentStatus === "REFUNDED" && (
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#9b2c2c]">
                      Refund Confirmation Reference (required)
                    </span>
                    <input
                      value={refundReference}
                      onChange={(e) => setRefundReference(e.target.value)}
                      placeholder="e.g. RFD-UTR-123456"
                      className="mt-1 w-full rounded-lg border border-[#ecc4bf] px-3 py-2 font-mono"
                    />
                  </label>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Shipping Carrier</span>
                    <input
                      value={shippingCarrier}
                      onChange={(e) => setShippingCarrier(e.target.value)}
                      placeholder="e.g. BlueDart / Delhivery"
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Tracking Number</span>
                    <input
                      value={trackingNumber}
                      onChange={(e) => setTrackingNumber(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 font-mono"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">
                      Payment Reference (required for PAID)
                    </span>
                    <input
                      value={providerReference}
                      onChange={(e) => setProviderReference(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">
                      Verification Note
                    </span>
                    <input
                      value={verificationNotes}
                      onChange={(e) => setVerificationNotes(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">
                    Internal / Resolution Notes
                  </span>
                  <textarea
                    rows={2}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                  />
                </label>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="rounded-full border border-[#d6ccbc] px-5 py-2 text-[12px] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-full bg-[#0e0e10] px-6 py-2 text-[12px] font-medium text-white disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? "Saving…" : "Update Order"}
                  </button>
                </div>
              </form>
            )}

            {/* History */}
            <div className="border-t border-[#e5ded2] pt-4">
              <p className="text-[11px] uppercase tracking-wider text-[#6b655c] mb-3 flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {section === "cancelled"
                  ? "Cancellation & Order History"
                  : section === "returned"
                    ? "Return Request & Order History"
                    : "Order Status & Request History"}
              </p>
              {loadingDetail ? (
                <p className="text-[12px] text-[#6b655c]">Loading history…</p>
              ) : history.length === 0 ? (
                <p className="text-[12px] text-[#6b655c]">No status changes recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {history.map((h) => (
                    <div key={h.id} className="rounded-lg bg-[#fbf9f5] border border-[#eae2d3] p-3 text-[12px]">
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="font-semibold text-[#0e0e10]">
                          {formatOrderActionLabel(h.action)}
                        </span>
                        <span className="text-[#6b655c]">
                          {formatDateTimeIN(h.createdAt)}
                        </span>
                      </div>
                      {h.actor && (
                        <p className="text-[11px] text-[#6b655c] mt-0.5">
                          By: {h.actor.fullName || h.actor.email} ({h.actor.role})
                        </p>
                      )}
                      {h.metadata && (
                        <div className="mt-1 space-y-0.5 text-[#4a453e]">
                          {typeof h.metadata.reason === "string" && (
                            <p>Reason: {h.metadata.reason}</p>
                          )}
                          {typeof h.metadata.cancellationReason === "string" && (
                            <p>Reason: {h.metadata.cancellationReason}</p>
                          )}
                          {typeof h.metadata.returnAdminNotes === "string" && (
                            <p>Admin Note: {h.metadata.returnAdminNotes}</p>
                          )}
                          {typeof h.metadata.refundReference === "string" && (
                            <p className="text-[#166534] font-medium">
                              Refund Ref: {h.metadata.refundReference}
                            </p>
                          )}
                          {typeof h.metadata.note === "string" && (
                            <p>Note: {h.metadata.note}</p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {section === "cancelled" && (
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-full bg-[#0e0e10] px-6 py-2 text-[12px] font-medium text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
