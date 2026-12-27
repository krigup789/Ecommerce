"use client";

import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { useCart, useCartUI } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";

export function CartDrawer() {
  const { cartOpen, setCartOpen } = useCartUI();
  const {
    cart,
    updateQty,
    removeFromCart,
    cartCount,
    subtotalPaise,
    isAuthLoaded,
    isSignedIn,
  } = useCart();

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCartOpen(false);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />
      <aside
        role="dialog"
        aria-label="Shopping bag"
        className="relative flex h-full w-full max-w-[420px] flex-col bg-[#fbf9f5] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#e5ded2] px-5 py-4">
          <h2 className="font-serif text-[22px] font-semibold text-[#0e0e10] flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#c5a25d]" />
            Your Bag ({cartCount})
          </h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="p-1 text-[#6b655c] hover:text-[#0e0e10] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {isAuthLoaded && !isSignedIn ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-12 w-12 text-[#c5a25d] mb-3" />
              <p className="font-serif text-[22px] text-[#0e0e10]">
                Sign in to view your bag
              </p>
              <p className="mt-1 text-[13px] text-[#6b655c] max-w-xs">
                Create an account or sign in to save luxury pieces to your bag and check out securely.
              </p>
              <div className="mt-6 flex flex-col w-full max-w-xs gap-2.5">
                <Link
                  href="/register?returnTo=%2F&intent=cart"
                  onClick={() => setCartOpen(false)}
                  className="rounded-full bg-[#0e0e10] px-8 py-3 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#2a2a2e] text-center"
                >
                  Create Account
                </Link>
                <Link
                  href="/login?returnTo=%2F&intent=cart"
                  onClick={() => setCartOpen(false)}
                  className="rounded-full border border-[#0e0e10] px-8 py-3 text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] hover:bg-[#0e0e10] hover:text-white transition text-center"
                >
                  Sign In
                </Link>
              </div>
            </div>
          ) : cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-12 w-12 text-[#d6ccbc] mb-3" />
              <p className="font-serif text-[22px] text-[#0e0e10]">
                Your bag is empty
              </p>
              <p className="mt-1 text-[13px] text-[#6b655c] max-w-xs">
                Explore bespoke sneakers, rare fragrances, and curated timepieces.
              </p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="mt-6 rounded-full bg-[#0e0e10] px-8 py-3 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#2a2a2e] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {cart.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-3.5 border-b border-[#eae2d3] pb-4"
                >
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    width={80}
                    height={80}
                    sizes="80px"
                    className="h-20 w-20 rounded-lg object-cover shrink-0 bg-[#f4efe6]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-[#6b655c]">
                      {item.brandName}
                    </p>
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={() => setCartOpen(false)}
                      className="text-[14px] font-medium text-[#0e0e10] hover:text-[#c5a25d] line-clamp-1"
                    >
                      {item.name}
                    </Link>
                    {item.variantLabel && (
                      <p className="text-[12px] text-[#6b655c] mt-0.5">
                        Option: {item.variantLabel}
                      </p>
                    )}
                    <p className="text-[14px] font-semibold text-[#0e0e10] mt-1">
                      {formatINR(item.unitPricePaise)}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-[#d6ccbc] bg-white">
                        <button
                          type="button"
                          onClick={() => void updateQty(item.key, -1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-[#0e0e10] hover:bg-[#f4efe6] rounded-l-full cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-3 text-[12px] font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => void updateQty(item.key, 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-[#0e0e10] hover:bg-[#f4efe6] rounded-r-full cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => void removeFromCart(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1 text-[#6b655c] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[#e5ded2] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] uppercase tracking-wider text-[#6b655c]">
                Estimated Subtotal
              </span>
              <span className="text-[18px] font-semibold text-[#0e0e10]">
                {formatINR(subtotalPaise)}
              </span>
            </div>
            <p className="text-[11px] text-[#6b655c]">
              Final prices and stock are validated on the server. Online payment is currently pending — submit as an order request.
            </p>
            <Link
              href="/checkout"
              onClick={() => setCartOpen(false)}
              className="block w-full rounded-full bg-[#0e0e10] py-3.5 text-center text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#2a2a2e] transition"
            >
              Proceed to Order Request
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
