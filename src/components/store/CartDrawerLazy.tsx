"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useCartUI } from "@/components/providers/StoreProvider";

const DynamicCartDrawer = dynamic(
  () => import("@/components/store/CartDrawer").then((m) => m.CartDrawer),
  { ssr: false }
);

/**
 * Defers downloading and mounting CartDrawer JS until the user first opens their bag.
 */
export function CartDrawerLazy() {
  const { cartOpen } = useCartUI();
  const [hasOpened, setHasOpened] = useState(false);

  useEffect(() => {
    if (cartOpen && !hasOpened) {
      setHasOpened(true);
    }
  }, [cartOpen, hasOpened]);

  if (!hasOpened && !cartOpen) return null;
  return <DynamicCartDrawer />;
}
