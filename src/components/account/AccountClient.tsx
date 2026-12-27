"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Package,
  Heart,
  ShoppingBag,
  LogOut,
  MapPin,
  Trash2,
  Printer,
  RotateCcw,
  Plus,
  Minus,
  ExternalLink,
  ChevronDown,
  AlertCircle,
  Palette,
} from "lucide-react";
import { toast } from "sonner";
import { useClerk, useUser } from "@clerk/nextjs";
import { formatDateIN, formatDateTimeIN, formatINR } from "@/lib/format";
import {
  RETURN_STATUS_BADGE_CLASSES,
  RETURN_STATUS_LABELS,
  canCustomerCancel,
  canCustomerRequestReturn,
  type CancelledByValue,
  type OrderStatusValue,
  type PaymentStatusValue,
  type ReturnStatusValue,
} from "@/lib/orders";
import { useCart, useCartUI, useWishlist } from "@/components/providers/StoreProvider";
import type { CartClientItem, WishlistClientItem } from "@/lib/types";

export interface AccountProfile {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  role: string;
}

export interface AccountAddress {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pinCode: string;
  country: string;
  isDefault: boolean;
}

export interface AccountOrderItem {
  id: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  brandName: string;
  variantLabel: string | null;
  sku: string;
  imageUrl: string | null;
  unitPricePaise: string;
  quantity: number;
  lineTotalPaise: string;
  product?: {
    id: string;
    slug: string;
    status: string;
    name: string;
    stockQuantity?: number;
  } | null;
}

export interface AccountOrder {
  id: string;
  orderNumber: string;
  orderStatus: OrderStatusValue;
  paymentStatus: PaymentStatusValue;
  subtotalPaise: string;
  discountPaise: string;
  shippingPaise: string;
  totalPaise: string;
  trackingNumber: string | null;
  shippingCarrier: string | null;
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
  shippingAddress: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pinCode?: string;
    country?: string;
  };
  createdAt: string;
  items: AccountOrderItem[];
  payments: {
    id: string;
    provider: string;
    status: string;
    amountPaise: string;
    providerReference: string | null;
    createdAt: string;
  }[];
}

export type AccountWishlistItem = WishlistClientItem;
export type AccountCartItem = CartClientItem;

export interface AccountCustomDesign {
  id: string;
  sneakerModel: string;
  status: string;
  createdAt: string;
}

type Tab = "profile" | "orders" | "custom-designs" | "wishlist" | "cart";

function getCustomDesignStatusBadge(status: string): {
  label: string;
  className: string;
  message: string;
} {
  switch (status) {
    case "APPROVED":
    case "COMPLETED":
      return {
        label: status === "COMPLETED" ? "Completed" : "Approved",
        className:
          status === "COMPLETED"
            ? "bg-[#eae2d3] text-[#0e0e10]"
            : "bg-[#c5a25d] text-white",
        message:
          "Great news! Your custom design request has been approved. Our team will contact you shortly to discuss the design details and next steps.",
      };
    case "REJECTED":
      return {
        label: "Rejected",
        className: "bg-[#e5a8a0] text-white",
        message:
          "We're sorry, but this custom design facility is not available at this time. Thank you for your interest in Maison Aurele.",
      };
    case "DESIGN_IN_PROGRESS":
    case "UNDER_REVIEW":
    case "CONTACTED":
      return {
        label: "In Progress",
        className: "bg-[#eae2d3] text-[#0e0e10]",
        message:
          "Your custom design request has been received. Our team is reviewing it. We'll update you once a decision has been made.",
      };
    case "NEW":
    default:
      return {
        label: "New",
        className: "bg-[#eae2d3] text-[#0e0e10]",
        message:
          "Your custom design request has been received. Our team is reviewing it. We'll update you once a decision has been made.",
      };
  }
}

const PROGRESS_STEPS: OrderStatusValue[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
];

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80";

function getOrderedProductHref(item: AccountOrderItem): string | null {
  if (!item.product || item.product.status !== "PUBLISHED" || !item.product.slug) {
    return null;
  }
  const base = `/product/${item.product.slug}`;
  return item.variantId ? `${base}?variant=${encodeURIComponent(item.variantId)}` : base;
}

export function AccountClient({
  initialProfile,
  initialAddresses,
  initialOrders,
  initialWishlist,
  initialCart,
  initialCustomDesigns,
}: {
  initialProfile: AccountProfile;
  initialAddresses: AccountAddress[];
  initialOrders: AccountOrder[];
  initialWishlist: AccountWishlistItem[];
  initialCart: AccountCartItem[];
  initialCustomDesigns: AccountCustomDesign[];
}) {
  const router = useRouter();
  const { signOut } = useClerk();
  const { user: clerkUser } = useUser();
  const {
    cart: cartItems,
    setCartFromServer,
    updateQty,
    removeFromCart,
    batchAddToCart,
  } = useCart();
  const { setCartOpen } = useCartUI();
  const {
    wishlistItems: wishlist,
    setWishlistFromServer,
    moveWishlistToCart,
    removeFromWishlist,
  } = useWishlist();

  const [tab, setTab] = useState<Tab>("profile");
  const [profile, setProfile] = useState(initialProfile);
  const [addresses, setAddresses] = useState(initialAddresses);
  const [orders, setOrders] = useState(initialOrders);

  // Sync SSR initial cart & wishlist into global StoreProvider once (avoids extra client bootstrap fetch)
  useEffect(() => {
    setCartFromServer(initialCart);
    setWishlistFromServer(initialWishlist);
  }, [initialCart, initialWishlist, setCartFromServer, setWishlistFromServer]);

  // Profile edit state (consistent string initial values to avoid hydration mismatches)
  const [fullName, setFullName] = useState(initialProfile.fullName ?? "");
  const [phone, setPhone] = useState(initialProfile.phone ?? "");
  const [newEmail, setNewEmail] = useState(initialProfile.email ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Address form state
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLine1, setAddrLine1] = useState("");
  const [addrCity, setAddrCity] = useState("");
  const [addrState, setAddrState] = useState("");
  const [addrPin, setAddrPin] = useState("");
  const [addrPhone, setAddrPhone] = useState(initialProfile.phone ?? "");

  // Order detail & multi-item view state
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [productPickerOrderId, setProductPickerOrderId] = useState<string | null>(null);
  const [reasonsByOrder, setReasonsByOrder] = useState<Record<string, string>>({});
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [buyingAgainOrderId, setBuyingAgainOrderId] = useState<string | null>(null);

  const handleLogout = async () => {
    await signOut({ redirectUrl: "/login" });
    toast.success("Signed out");
    router.refresh();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile");
      setProfile(data.profile);

      if (clerkUser && newEmail.trim().toLowerCase() !== profile.email.toLowerCase()) {
        const added = await clerkUser.createEmailAddress({ email: newEmail.trim() });
        await added.prepareVerification({ strategy: "email_code" });
        toast.success("Profile updated. Check your new email for the verification code.");
      } else {
        toast.success("Profile updated");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setSavingPassword(true);
    try {
      if (!clerkUser) throw new Error("Not signed in");
      await clerkUser.updatePassword({ newPassword });
      setNewPassword("");
      toast.success("Password updated successfully");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/account/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profile.fullName || profile.email,
          phone: addrPhone,
          line1: addrLine1,
          city: addrCity,
          state: addrState,
          pinCode: addrPin,
          country: "India",
          isDefault: addresses.length === 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid address");
      setAddresses((prev) => [data.address, ...prev]);
      setAddrLine1("");
      setAddrCity("");
      setAddrState("");
      setAddrPin("");
      setShowAddrForm(false);
      toast.success("Address saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add address");
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      toast.success("Address removed");
    } else {
      toast.error("Failed to remove address");
    }
  };

  const handleOrderAction = async (orderId: string, action: "cancel" | "return") => {
    const rawReason = (reasonsByOrder[orderId] ?? "").trim();
    const reason =
      rawReason || (action === "cancel" ? "Cancelled by customer" : "Return requested by customer");
    setBusyOrderId(orderId);
    try {
      const res = await fetch(`/api/account/orders/${encodeURIComponent(orderId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      if (data.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      }
      setReasonsByOrder((prev) => {
        const next = { ...prev };
        delete next[orderId];
        return next;
      });
      toast.success(
        data.message || (action === "cancel" ? "Order cancelled" : "Return request submitted")
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleRemoveWishlist = async (productId: string, name?: string) => {
    await removeFromWishlist(productId, name);
  };

  const handleMoveToCart = async (item: AccountWishlistItem) => {
    const firstAvailableVariant =
      item.product.variants?.find((v) => v.stockQuantity > 0) ??
      item.product.variants?.[0] ??
      null;

    await moveWishlistToCart({
      productId: item.productId,
      variantId: firstAvailableVariant?.id ?? null,
      quantity: 1,
      productName: item.product.name,
      removeFromWishlist: true,
      openDrawer: false,
    });
  };

  const handleUpdateCartQty = async (itemId: string, delta: number) => {
    await updateQty(itemId, delta);
  };

  const handleRemoveCartItem = async (itemId: string) => {
    await removeFromCart(itemId);
  };

  const handleBuyAgain = async (order: AccountOrder) => {
    const eligibleItems = order.items
      .filter((item) => Boolean(item.productId && item.product && item.product.status === "PUBLISHED"))
      .map((item) => ({
        productId: item.productId!,
        variantId: item.variantId ?? null,
        quantity: item.quantity,
      }));

    if (eligibleItems.length === 0) {
      toast.error("These ordered items are no longer available to buy again.");
      return;
    }

    setBuyingAgainOrderId(order.id);
    try {
      const result = await batchAddToCart(eligibleItems);
      const skipped = order.items.length - eligibleItems.length + result.unavailableCount;

      if (result.addedCount > 0) {
        toast.success(`Added ${result.addedCount} item(s) to your bag`);
        setCartOpen(true);
      }
      if (skipped > 0 && result.addedCount > 0) {
        toast.info(`${skipped} item(s) could not be added because they are unavailable.`);
      } else if (result.ok && result.addedCount === 0) {
        toast.error("These ordered items are no longer available to buy again.");
      }
    } finally {
      setBuyingAgainOrderId(null);
    }
  };

  const navItems: { id: Tab; label: string; icon: typeof User; count?: number }[] = [
    { id: "profile", label: "My Profile", icon: User },
    { id: "orders", label: "My Orders", icon: Package, count: orders.length },
    {
      id: "custom-designs",
      label: "My Custom Design Requests",
      icon: Palette,
      count: initialCustomDesigns.length,
    },
    { id: "wishlist", label: "My Wishlist", icon: Heart, count: wishlist.length },
    { id: "cart", label: "My Cart", icon: ShoppingBag, count: cartItems.length },
  ];

  const cartSubtotal = cartItems.reduce(
    (sum, i) => sum + BigInt(i.unitPricePaise || "0") * BigInt(i.quantity),
    BigInt(0)
  );

  return (
    <div className="py-10 lg:py-14 luxury-container max-w-6xl">
      <div className="pb-6 border-b border-[#e5ded2] mb-8">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#c5a25d]">
          Client Portal
        </p>
        <h1 className="font-serif text-[36px] font-semibold text-[#0e0e10] mt-1">
          Welcome, {profile.fullName || profile.email}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Navigation (4 sections + Logout) */}
        <aside className="lg:col-span-1">
          <nav className="rounded-xl border border-[#e5ded2] bg-white p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0e0e10] text-white"
                      : "text-[#0e0e10] hover:bg-[#f4efe6]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.count !== undefined && (
                    <span className={`text-[11px] ${active ? "text-[#c5a25d]" : "text-[#6b655c]"}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
            <div className="pt-2 mt-2 border-t border-[#f4efe6]">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-[13px] font-medium text-[#9b2c2c] hover:bg-[#fdf2f2] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <section className="lg:col-span-3 min-w-0">
          {/* MY PROFILE */}
          {tab === "profile" && (
            <div className="space-y-6">
              <div className="rounded-xl border border-[#e5ded2] bg-white p-6">
                <h2 className="font-serif text-[24px] font-semibold mb-4">Profile Details</h2>
                <form onSubmit={handleSaveProfile} className="space-y-4 text-[13px] max-w-lg">
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Full Name</span>
                    <input
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Email Address</span>
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                    />
                    <span className="text-[11px] text-[#6b655c]">
                      Changing your email requires verification via link sent to the new address.
                    </span>
                  </label>
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">Phone Number</span>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98000 00000"
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="rounded-full bg-[#0e0e10] px-6 py-2 text-[12px] font-medium text-white disabled:opacity-50 cursor-pointer"
                  >
                    {savingProfile ? "Saving…" : "Save Profile"}
                  </button>
                </form>
              </div>

              {/* <div className="rounded-xl border border-[#e5ded2] bg-white p-6">
                <h2 className="font-serif text-[24px] font-semibold mb-4">Change Password</h2>
                <form onSubmit={handleChangePassword} className="space-y-4 text-[13px] max-w-lg">
                  <label className="block">
                    <span className="text-[11px] uppercase tracking-wider text-[#6b655c]">New Password</span>
                    <input
                      type="password"
                      minLength={8}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="mt-1 w-full rounded-lg border border-[#d6ccbc] px-3 py-2"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="rounded-full border border-[#0e0e10] px-6 py-2 text-[12px] font-medium hover:bg-[#0e0e10] hover:text-white transition-colors cursor-pointer"
                  >
                    {savingPassword ? "Updating…" : "Update Password"}
                  </button>
                </form>
              </div> */}

              {/* <div className="rounded-xl border border-[#e5ded2] bg-white p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-serif text-[24px] font-semibold flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-[#c5a25d]" />
                    Saved Addresses
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm((v) => !v)}
                    className="text-[12px] font-medium underline cursor-pointer"
                  >
                    {showAddrForm ? "Cancel" : "+ Add Address"}
                  </button>
                </div>

                {showAddrForm && (
                  <form onSubmit={handleAddAddress} className="mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px] bg-[#fbf9f5] p-4 rounded-lg">
                    <input
                      required
                      placeholder="Street Address"
                      value={addrLine1}
                      onChange={(e) => setAddrLine1(e.target.value)}
                      className="sm:col-span-2 rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                    />
                    <input
                      required
                      placeholder="City"
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      className="rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                    />
                    <input
                      required
                      placeholder="State"
                      value={addrState}
                      onChange={(e) => setAddrState(e.target.value)}
                      className="rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                    />
                    <input
                      required
                      placeholder="6-digit PIN Code"
                      value={addrPin}
                      onChange={(e) => setAddrPin(e.target.value)}
                      className="rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                    />
                    <input
                      required
                      placeholder="Phone"
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      className="rounded-lg border border-[#d6ccbc] px-3 py-2 bg-white"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 justify-self-start rounded-full bg-[#0e0e10] px-5 py-2 text-[12px] text-white cursor-pointer"
                    >
                      Save Address
                    </button>
                  </form>
                )}

                {addresses.length === 0 ? (
                  <p className="text-[13px] text-[#6b655c]">No saved addresses yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {addresses.map((a) => (
                      <div key={a.id} className="rounded-lg border border-[#e5ded2] p-4 text-[13px] relative">
                        <button
                          type="button"
                          onClick={() => void handleDeleteAddress(a.id)}
                          className="absolute top-3 right-3 text-[#9b2c2c] hover:opacity-70 cursor-pointer"
                          title="Delete address"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <p className="font-semibold">{a.fullName}</p>
                        <p className="text-[#6b655c]">{a.line1}</p>
                        <p className="text-[#6b655c]">
                          {a.city}, {a.state} – {a.pinCode}
                        </p>
                        <p className="text-[#6b655c]">{a.phone}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div> */}
            </div>
          )}

          {/* MY ORDERS */}
          {tab === "orders" && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="rounded-xl border border-[#e5ded2] bg-white p-10 text-center text-[14px] text-[#6b655c]">
                  <p>You have not placed any order requests yet.</p>
                  <Link href="/shop" className="mt-4 inline-flex rounded-full bg-[#0e0e10] px-6 py-2 text-[12px] text-white">
                    Explore Collection
                  </Link>
                </div>
              ) : (
                orders.map((o) => {
                  const stepIdx = PROGRESS_STEPS.indexOf(o.orderStatus);
                  const singleItem = o.items.length === 1 ? o.items[0] : null;
                  const singleHref = singleItem ? getOrderedProductHref(singleItem) : null;
                  const isDetailsOpen = activeOrderId === o.id;
                  const isPickerOpen = productPickerOrderId === o.id;
                  const eligibleToCancel = canCustomerCancel(o.orderStatus);
                  const eligibleToReturn = canCustomerRequestReturn(o.orderStatus, o.returnStatus);

                  return (
                    <div key={o.id} className="rounded-xl border border-[#e5ded2] bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#f4efe6]">
                        <div>
                          <span className="font-mono text-[14px] font-semibold">{o.orderNumber}</span>
                          <span className="ml-2 text-[12px] text-[#6b655c]">
                            {formatDateIN(o.createdAt)}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase">
                          <span
                            className={`rounded-full px-2.5 py-0.5 ${
                              o.orderStatus === "CANCELLED"
                                ? "bg-[#f5e1df] text-[#9b2c2c]"
                                : o.orderStatus === "DELIVERED"
                                  ? "bg-[#e3f1e8] text-[#2d6a4f]"
                                  : "bg-[#f4efe6] text-[#0e0e10]"
                            }`}
                          >
                            {o.orderStatus}
                          </span>
                          {o.returnStatus && (
                            <span
                              className={`rounded-full px-2.5 py-0.5 ${RETURN_STATUS_BADGE_CLASSES[o.returnStatus]}`}
                            >
                              {RETURN_STATUS_LABELS[o.returnStatus]}
                            </span>
                          )}
                          <span className="rounded-full bg-[#eae2d3] px-2.5 py-0.5 text-[#0e0e10]">
                            Payment: {o.paymentStatus}
                          </span>
                        </div>
                      </div>

                      {/* Order Progress Bar */}
                      {o.orderStatus !== "CANCELLED" && (
                        <div className="mt-4 flex items-center gap-1">
                          {PROGRESS_STEPS.map((st, idx) => (
                            <div key={st} className="flex-1">
                              <div
                                className={`h-1.5 rounded-full ${
                                  idx <= stepIdx ? "bg-[#c5a25d]" : "bg-[#eae2d3]"
                                }`}
                              />
                              <p className="text-[9px] uppercase tracking-wider text-[#6b655c] mt-1 hidden sm:block">
                                {st}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Cancellation Notice */}
                      {o.orderStatus === "CANCELLED" && (
                        <div className="mt-3 rounded-lg border border-[#ecc4bf] bg-[#fdf2f2] px-3.5 py-2.5 text-[12px] text-[#7f1d1d]">
                          <p className="font-semibold">
                            Order Cancelled
                            {o.cancelledBy ? ` by ${o.cancelledBy === "CUSTOMER" ? "You" : "Administrator"}` : ""}
                            {o.cancelledAt ? ` · ${formatDateTimeIN(o.cancelledAt)}` : ""}
                          </p>
                          {o.cancellationReason && (
                            <p className="mt-0.5">Reason: {o.cancellationReason}</p>
                          )}
                        </div>
                      )}

                      {/* Return Status Notice */}
                      {o.returnStatus && (
                        <div className="mt-3 rounded-lg border border-[#e5d5b0] bg-[#fbf5e8] px-3.5 py-2.5 text-[12px] text-[#4a3b1a]">
                          <p className="font-semibold">
                            Return Status: {RETURN_STATUS_LABELS[o.returnStatus]}
                            {o.returnRequestedAt ? ` · Requested ${formatDateIN(o.returnRequestedAt)}` : ""}
                          </p>
                          {o.returnReason && (
                            <p className="mt-0.5">Your Reason: {o.returnReason}</p>
                          )}
                          {o.returnAdminNotes && (
                            <p className="mt-0.5">Store Note: {o.returnAdminNotes}</p>
                          )}
                          {o.returnStatus === "REFUNDED" && o.refundReference && (
                            <p className="mt-0.5 text-[#166534] font-medium">
                              Refund Confirmed ({o.refundReference})
                              {o.refundConfirmedAt ? ` · ${formatDateTimeIN(o.refundConfirmedAt)}` : ""}
                            </p>
                          )}
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[13px]">
                        <span className="text-[#6b655c]">
                          {o.items.length} item(s) · Total:{" "}
                          <strong className="text-[#0e0e10]">{formatINR(BigInt(o.totalPaise))}</strong>
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {/* View Ordered Product — immediately adjacent to Buy Again */}
                          {singleItem ? (
                            singleHref ? (
                              <Link
                                href={singleHref}
                                className="inline-flex items-center gap-1 rounded-full border border-[#0e0e10] px-3 py-1 text-[11px] font-medium text-[#0e0e10] hover:bg-[#0e0e10] hover:text-white transition"
                              >
                                <ExternalLink className="h-3 w-3" />
                                View Ordered Product
                              </Link>
                            ) : (
                              <button
                                type="button"
                                disabled
                                title="This product is no longer available in the catalog"
                                className="inline-flex items-center gap-1 rounded-full border border-[#e5ded2] px-3 py-1 text-[11px] font-medium text-[#8a8275] cursor-not-allowed"
                              >
                                <AlertCircle className="h-3 w-3" />
                                Product Unavailable
                              </button>
                            )
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setProductPickerOrderId(isPickerOpen ? null : o.id)
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-[#0e0e10] px-3 py-1 text-[11px] font-medium text-[#0e0e10] hover:bg-[#0e0e10] hover:text-white transition cursor-pointer"
                            >
                              <ExternalLink className="h-3 w-3" />
                              View Ordered Product
                              <ChevronDown
                                className={`h-3 w-3 transition-transform ${isPickerOpen ? "rotate-180" : ""}`}
                              />
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={buyingAgainOrderId === o.id}
                            onClick={() => void handleBuyAgain(o)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#d6ccbc] px-3 py-1 text-[11px] font-medium hover:border-[#0e0e10] disabled:opacity-50 cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {buyingAgainOrderId === o.id ? "Adding…" : "Buy Again"}
                          </button>
                          <button
                            type="button"
                            onClick={() => window.print()}
                            className="inline-flex items-center gap-1 rounded-full border border-[#d6ccbc] px-3 py-1 text-[11px] font-medium hover:border-[#0e0e10] cursor-pointer"
                          >
                            <Printer className="h-3 w-3" />
                            Invoice
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveOrderId(isDetailsOpen ? null : o.id)}
                            className="rounded-full bg-[#0e0e10] px-3.5 py-1 text-[11px] font-medium text-white cursor-pointer"
                          >
                            {isDetailsOpen ? "Hide Details" : "View Details"}
                          </button>
                        </div>
                      </div>

                      {/* Multi-item Product Picker Panel */}
                      {isPickerOpen && o.items.length > 1 && (
                        <div className="mt-4 rounded-lg border border-[#e5ded2] bg-[#fbf9f5] p-3.5">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6b655c] mb-2.5">
                            Purchased Products ({o.items.length})
                          </p>
                          <div className="space-y-2">
                            {o.items.map((item) => {
                              const href = getOrderedProductHref(item);
                              return (
                                <div
                                  key={item.id}
                                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white border border-[#eae2d3] p-2.5 text-[12px]"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <Image
                                      src={item.imageUrl || FALLBACK_IMAGE}
                                      alt={item.productName}
                                      width={40}
                                      height={40}
                                      sizes="40px"
                                      className="h-10 w-10 rounded-md object-cover bg-[#f4efe6] shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p className="font-medium text-[#0e0e10] truncate">
                                        {item.productName}
                                      </p>
                                      <p className="text-[11px] text-[#6b655c]">
                                        {item.brandName}
                                        {item.variantLabel ? ` · ${item.variantLabel}` : ""} · Qty: {item.quantity}
                                      </p>
                                    </div>
                                  </div>
                                  {href ? (
                                    <Link
                                      href={href}
                                      className="inline-flex items-center gap-1 rounded-full bg-[#0e0e10] px-3 py-1 text-[11px] font-medium text-white hover:bg-[#2a2a2e] transition shrink-0"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                      View Product
                                    </Link>
                                  ) : (
                                    <span className="text-[11px] text-[#9b2c2c] font-medium shrink-0">
                                      No longer available
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {isDetailsOpen && (
                        <div className="mt-4 pt-4 border-t border-[#f4efe6] space-y-3 text-[13px]">
                          <div className="divide-y divide-[#f4efe6]">
                            {o.items.map((item) => {
                              const href = getOrderedProductHref(item);
                              return (
                                <div key={item.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    {href ? (
                                      <Link href={href} className="font-medium text-[#0e0e10] hover:underline">
                                        {item.productName}
                                      </Link>
                                    ) : (
                                      <span className="font-medium text-[#6b655c]">
                                        {item.productName}{" "}
                                        <span className="text-[11px] italic">(No longer available)</span>
                                      </span>
                                    )}{" "}
                                    <span className="text-[#6b655c]">
                                      {item.variantLabel ? `(${item.variantLabel})` : ""} × {item.quantity}
                                    </span>
                                  </div>
                                  <span className="font-medium">{formatINR(BigInt(item.lineTotalPaise))}</span>
                                </div>
                              );
                            })}
                          </div>
                          <div className="text-[12px] text-[#6b655c]">
                            <strong>Shipping:</strong> {o.shippingAddress.line1}, {o.shippingAddress.city}, {o.shippingAddress.state} – {o.shippingAddress.pinCode}
                            {o.trackingNumber && (
                              <span className="block mt-1">
                                <strong>Tracking:</strong> {o.shippingCarrier || "Courier"} — {o.trackingNumber}
                              </span>
                            )}
                          </div>
                          {(eligibleToCancel || eligibleToReturn) && (
                            <div className="flex flex-wrap gap-2 items-center pt-2">
                              <input
                                placeholder={
                                  eligibleToCancel
                                    ? "Reason for cancellation"
                                    : "Reason for return request"
                                }
                                value={reasonsByOrder[o.id] ?? ""}
                                onChange={(e) =>
                                  setReasonsByOrder((prev) => ({
                                    ...prev,
                                    [o.id]: e.target.value,
                                  }))
                                }
                                className="flex-1 min-w-[180px] rounded-lg border border-[#d6ccbc] px-3 py-1.5 text-[12px]"
                              />
                              {eligibleToCancel && (
                                <button
                                  type="button"
                                  disabled={busyOrderId === o.id}
                                  onClick={() => void handleOrderAction(o.id, "cancel")}
                                  className="rounded-full bg-[#9b2c2c] px-4 py-1.5 text-[11px] font-medium text-white disabled:opacity-50 cursor-pointer"
                                >
                                  {busyOrderId === o.id ? "Cancelling…" : "Cancel Order"}
                                </button>
                              )}
                              {eligibleToReturn && (
                                <button
                                  type="button"
                                  disabled={busyOrderId === o.id}
                                  onClick={() => void handleOrderAction(o.id, "return")}
                                  className="rounded-full border border-[#0e0e10] px-4 py-1.5 text-[11px] font-medium disabled:opacity-50 cursor-pointer"
                                >
                                  {busyOrderId === o.id ? "Submitting…" : "Request Return"}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* MY WISHLIST */}
          {tab === "wishlist" && (
            <div>
              {wishlist.length === 0 ? (
                <div className="rounded-xl border border-[#e5ded2] bg-white p-10 text-center text-[14px] text-[#6b655c]">
                  <p>Your wishlist is empty.</p>
                  <Link href="/shop" className="mt-4 inline-flex rounded-full bg-[#0e0e10] px-6 py-2 text-[12px] text-white">
                    Discover Pieces
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {wishlist.map((w) => {
                    const available =
                      w.product.status === "PUBLISHED" &&
                      (w.product.variants?.length
                        ? w.product.variants.some((v) => v.stockQuantity > 0)
                        : w.product.stockQuantity > 0);
                    return (
                      <div key={w.id} className="rounded-xl border border-[#e5ded2] bg-white p-4 flex gap-4">
                        <Link href={`/product/${w.product.slug}`} className="shrink-0">
                          <Image
                            src={w.product.images[0]?.url || FALLBACK_IMAGE}
                            alt={w.product.name}
                            width={80}
                            height={80}
                            sizes="80px"
                            className="h-20 w-20 rounded-lg object-cover bg-[#f4efe6]"
                          />
                        </Link>
                        <div className="flex-1 min-w-0">
                          <p className="text-[11px] uppercase text-[#6b655c]">{w.product.brand.name}</p>
                          <Link
                            href={`/product/${w.product.slug}`}
                            className="font-medium text-[14px] hover:underline block truncate"
                          >
                            {w.product.name}
                          </Link>
                          <p className="font-semibold text-[13px] mt-0.5">
                            {formatINR(BigInt(w.product.sellingPrice))}
                          </p>
                          <p
                            className={`text-[11px] mt-0.5 ${available ? "text-[#2d6a4f]" : "text-[#9b2c2c]"}`}
                          >
                            {available ? "In stock" : "Out of stock"}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={!available}
                              onClick={() => void handleMoveToCart(w)}
                              className="rounded-full bg-[#0e0e10] px-3 py-1 text-[11px] text-white disabled:opacity-40 cursor-pointer"
                            >
                              Move to Cart
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRemoveWishlist(w.productId, w.product.name)}
                              className="text-[11px] text-[#9b2c2c] hover:underline cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* MY CART */}
          {tab === "cart" && (
            <div className="rounded-xl border border-[#e5ded2] bg-white p-6">
              {cartItems.length === 0 ? (
                <div className="py-8 text-center text-[14px] text-[#6b655c]">
                  <p>Your saved cart is empty.</p>
                  <Link href="/shop" className="mt-4 inline-flex rounded-full bg-[#0e0e10] px-6 py-2 text-[12px] text-white">
                    Continue Shopping
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {cartItems.map((item) => (
                    <div key={item.id ?? item.key} className="flex items-center gap-4 pb-4 border-b border-[#f4efe6]">
                      <Image
                        src={item.imageUrl || FALLBACK_IMAGE}
                        alt={item.name}
                        width={64}
                        height={64}
                        sizes="64px"
                        className="h-16 w-16 rounded-lg object-cover bg-[#f4efe6] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <Link href={`/product/${item.slug}`} className="font-medium text-[14px] truncate block hover:underline">
                          {item.name}
                        </Link>
                        <p className="text-[11px] text-[#6b655c]">
                          {item.brandName} {item.variantLabel ? `· ${item.variantLabel}` : ""}
                        </p>
                        <p className="font-semibold text-[13px]">{formatINR(BigInt(item.unitPricePaise))}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => item.id && void handleUpdateCartQty(item.id, -1)}
                          className="p-1 rounded border border-[#d6ccbc] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-[13px] w-5 text-center">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.maxStock}
                          onClick={() => item.id && void handleUpdateCartQty(item.id, 1)}
                          className="p-1 rounded border border-[#d6ccbc] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => item.id && void handleRemoveCartItem(item.id)}
                        className="text-[#9b2c2c] p-1 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                    <span className="text-[15px] font-semibold">
                      Subtotal: {formatINR(cartSubtotal)}
                    </span>
                    <Link
                      href="/checkout"
                      className="rounded-full bg-[#0e0e10] px-7 py-2.5 text-[12px] uppercase tracking-wider text-white"
                    >
                      Proceed to Checkout
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "custom-designs" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif text-[22px] font-bold uppercase text-[#0e0e10]">
                  My Custom Design Requests
                </h2>
                <Link
                  href="/custom-design"
                  className="bg-[#0e0e10] px-5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white hover:bg-[#c5a25d] transition"
                >
                  New Request
                </Link>
              </div>

              {initialCustomDesigns.length === 0 ? (
                <div className="border border-[#e5ded2] bg-white p-10 text-center">
                  <Palette className="h-9 w-9 mx-auto text-[#c5a25d]/40 mb-3" />
                  <p className="font-semibold text-[#0e0e10]">
                    No custom design requests yet
                  </p>
                  <p className="mt-1 text-[13px] text-[#6b655c]">
                    Submit your bespoke sneaker concept to track its review status here.
                  </p>
                  <Link
                    href="/custom-design"
                    className="mt-5 inline-flex bg-[#c5a25d] px-6 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white hover:bg-[#b38f48] transition"
                  >
                    Request Custom Design
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {initialCustomDesigns.map((req) => {
                    const badge = getCustomDesignStatusBadge(req.status);
                    return (
                      <div
                        key={req.id}
                        className="border border-[#e5ded2] bg-white p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#6b655c]">
                              Request ID: {req.id}
                            </p>
                            <h3 className="font-serif text-[19px] font-bold text-[#0e0e10] mt-0.5">
                              {req.sneakerModel}
                            </h3>
                            <p className="text-[12px] text-[#6b655c] mt-0.5">
                              Submitted on {formatDateIN(req.createdAt)}
                            </p>
                          </div>
                          <span
                            className={`px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>

                        <div className="border-t border-[#f4efe6] pt-3 text-[13px] leading-relaxed text-[#0e0e10] bg-[#fbf9f5] p-3.5">
                          {badge.message}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
