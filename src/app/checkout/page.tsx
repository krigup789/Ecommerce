import type { Metadata } from "next";
import { CheckoutClient } from "@/components/store/CheckoutClient";

export const metadata: Metadata = {
  title: "Order Request Checkout",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
