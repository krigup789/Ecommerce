"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { useCart } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";

export function CheckoutClient() {
  const { cart, subtotalPaise, clearCart } = useCart();
  const [loading, setLoading] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    orderNumber: string;
    message: string;
  } | null>(null);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const fd = new FormData(e.currentTarget);
      const payload = {
        fullName: String(fd.get("fullName") ?? ""),
        email: String(fd.get("email") ?? ""),
        phone: String(fd.get("phone") ?? ""),
        line1: String(fd.get("line1") ?? ""),
        line2: String(fd.get("line2") ?? ""),
        city: String(fd.get("city") ?? ""),
        state: String(fd.get("state") ?? ""),
        pinCode: String(fd.get("pinCode") ?? ""),
        country: "India",
        couponCode: String(fd.get("couponCode") ?? "") || undefined,
        items: cart.map((i) => ({
          productId: i.productId,
          variantId: i.variantId ?? null,
          quantity: i.quantity,
        })),
      };

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Order request failed");

      await clearCart(false);
      setConfirmation({
        orderNumber: data.order.orderNumber,
        message: data.payment.message,
      });
      toast.success("Order request submitted!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit order");
    } finally {
      setLoading(false);
    }
  };

  if (confirmation) {
    return (
      <div className="py-20 luxury-container max-w-xl text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#c5a25d] mb-2">
          Reference: {confirmation.orderNumber}
        </p>
        <h1 className="font-serif text-[36px] font-semibold text-[#0e0e10]">
          Order Request Received
        </h1>
        <p className="mt-4 text-[14px] leading-relaxed text-[#4a453e]">
          {confirmation.message}
        </p>
        <p className="mt-3 text-[12px] font-semibold uppercase tracking-wider text-[#6b655c]">
          Payment Status: PENDING
        </p>
        <Link
          href="/shop"
          className="mt-8 inline-flex rounded-full bg-[#0e0e10] px-8 py-3 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5]"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="py-12 lg:py-16">
      <div className="luxury-container max-w-5xl">
        <h1 className="font-serif text-[36px] font-semibold text-[#0e0e10] mb-2">
          Order Request Checkout
        </h1>
        <div className="mb-8 rounded-xl border border-[#c5a25d]/50 bg-[#eae2d3]/60 p-4 text-[13px] text-[#0e0e10]">
          <strong>Important Notice:</strong> Online payment is currently unavailable (payment gateway selection pending). Do not enter card or UPI credentials. Submitting this form creates a reserved order request with status <strong>PENDING</strong>, and our team will contact you to finalize payment.
        </div>

        {cart.length === 0 ? (
          <div className="rounded-2xl border border-[#e5ded2] bg-white p-12 text-center">
            <p className="font-serif text-[22px]">Your bag is empty.</p>
            <Link href="/shop" className="mt-4 inline-flex rounded-full bg-[#0e0e10] px-7 py-2.5 text-[12px] uppercase tracking-wider text-white">
              Browse Catalog
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 rounded-2xl border border-[#e5ded2] bg-white p-6 space-y-4">
              <h2 className="font-serif text-[22px] font-semibold">Shipping Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input name="fullName" placeholder="Full Name" required className="rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]" />
                <input name="email" type="email" placeholder="Email Address" required className="rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]" />
                <input name="phone" placeholder="Phone Number" required className="rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]" />
                <input name="pinCode" placeholder="6-digit PIN Code" required className="rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]" />
              </div>
              <input name="line1" placeholder="Address Line 1" required className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]" />
              <input name="line2" placeholder="Apartment, Suite, Landmark (optional)" className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input name="city" placeholder="City" required className="rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]" />
                <input name="state" placeholder="State" required className="rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]" />
              </div>
              <input name="couponCode" placeholder="Coupon Code (optional)" className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]" />
            </div>

            <div className="rounded-2xl border border-[#e5ded2] bg-white p-6 space-y-4 h-fit">
              <h2 className="font-serif text-[22px] font-semibold">Order Summary</h2>
              <ul className="space-y-3 border-b border-[#eae2d3] pb-4">
                {cart.map((i) => (
                  <li key={i.key} className="flex justify-between gap-3 text-[13px]">
                    <span className="text-[#4a453e]">
                      {i.name} {i.variantLabel ? `(${i.variantLabel})` : ""} × {i.quantity}
                    </span>
                    <span className="font-medium shrink-0">
                      {formatINR(BigInt(i.unitPricePaise) * BigInt(i.quantity))}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between text-[16px] font-semibold">
                <span>Estimated Total</span>
                <span>{formatINR(subtotalPaise)}</span>
              </div>
              <p className="text-[11px] text-[#6b655c]">
                Server validates exact stock, coupon eligibility, and shipping upon submission.
              </p>
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#0e0e10] py-3.5 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#2a2a2e] disabled:opacity-60 transition cursor-pointer"
              >
                {loading ? "Submitting..." : "Submit Order Request"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
