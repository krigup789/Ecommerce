"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag, Heart } from "lucide-react";
import { readPendingAction } from "@/lib/pending-action";
import type { PendingAuthAction } from "@/lib/types";

export function AuthActionBanner({
  mode,
  returnTo,
}: {
  mode: "login" | "register";
  returnTo: string;
}) {
  const [action, setAction] = useState<PendingAuthAction | null>(null);

  useEffect(() => {
    setAction(readPendingAction());
  }, []);

  if (!action) return null;

  const isCart = action.type === "cart";
  const alternateHref =
    mode === "register"
      ? `/login?returnTo=${encodeURIComponent(returnTo)}&intent=${action.type}`
      : `/register?returnTo=${encodeURIComponent(returnTo)}&intent=${action.type}`;

  return (
    <div className="mb-6 w-full max-w-md rounded-xl border border-[#e5d5b0] bg-[#fbf5e8] px-4 py-3.5 text-[13px] text-[#4a3b1a]">
      <div className="flex items-start gap-3">
        {isCart ? (
          <ShoppingBag className="h-4 w-4 text-[#c5a25d] shrink-0 mt-0.5" />
        ) : (
          <Heart className="h-4 w-4 text-[#c5a25d] shrink-0 mt-0.5" />
        )}
        <div className="min-w-0">
          <p className="font-medium text-[#0e0e10]">
            {mode === "register" ? "Create an account" : "Sign in"} to save{" "}
            <span className="font-semibold">{action.productName}</span>
            {action.variantLabel ? ` (${action.variantLabel})` : ""}
            {isCart ? ` × ${action.quantity} to your bag.` : " to your wishlist."}
          </p>
          <p className="mt-1 text-[12px] text-[#6b5323]">
            Your selection is preserved and will be added automatically right after you{" "}
            {mode === "register" ? "sign up." : "sign in."}{" "}
            <Link href={alternateHref} className="font-semibold underline text-[#0e0e10]">
              {mode === "register" ? "Already have an account? Sign in" : "New here? Create an account"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
