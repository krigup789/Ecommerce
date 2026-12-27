import type { Metadata } from "next";
import { WishlistClient } from "@/components/store/WishlistClient";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "Your saved luxury sneakers, niche perfumes, and fine watches at Maison Aurele.",
  robots: { index: false, follow: false },
};

export default function WishlistPage() {
  return <WishlistClient />;
}
