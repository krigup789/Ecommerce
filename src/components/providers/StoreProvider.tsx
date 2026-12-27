"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import type { CartClientItem, WishlistClientItem } from "@/lib/types";
import {
  buildAuthRedirectUrl,
  clearPendingAction,
  readPendingAction,
  savePendingAction,
} from "@/lib/pending-action";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80";

export interface AddToCartInput {
  key?: string;
  productId: string;
  variantId?: string | null;
  slug?: string;
  name: string;
  brandName?: string;
  variantLabel?: string | null;
  size?: string | null;
  color?: string | null;
  imageUrl?: string;
  unitPricePaise?: string;
  quantity: number;
  maxStock: number;
  openDrawer?: boolean;
}

export interface WishlistToggleMeta {
  name?: string;
  slug?: string;
  variantId?: string | null;
  variantLabel?: string | null;
  size?: string | null;
  color?: string | null;
}

interface CartUIContextValue {
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
}

interface CartContextValue {
  cart: CartClientItem[];
  cartCount: number;
  subtotalPaise: bigint;
  loadingCart: boolean;
  isAuthLoaded: boolean;
  isSignedIn: boolean;
  addToCart: (item: AddToCartInput) => Promise<boolean>;
  updateQty: (keyOrId: string, delta: number) => Promise<void>;
  removeFromCart: (keyOrId: string) => Promise<void>;
  clearCart: (syncServer?: boolean) => Promise<void>;
  batchAddToCart: (
    items: { productId: string; variantId?: string | null; quantity: number }[]
  ) => Promise<{ ok: boolean; addedCount: number; unavailableCount: number }>;
  refreshCart: () => Promise<void>;
  setCartFromServer: (items: CartClientItem[]) => void;
}

interface WishlistContextValue {
  wishlistItems: WishlistClientItem[];
  wishlistIds: Set<string>;
  wishlistCount: number;
  loadingWishlist: boolean;
  wishlistError: string | null;
  isAuthLoaded: boolean;
  isSignedIn: boolean;
  toggleWishlist: (
    productId: string,
    nameOrMeta?: string | WishlistToggleMeta
  ) => Promise<boolean>;
  removeFromWishlist: (productId: string, name?: string) => Promise<boolean>;
  moveWishlistToCart: (opts: {
    productId: string;
    variantId?: string | null;
    quantity?: number;
    productName?: string;
    removeFromWishlist?: boolean;
    openDrawer?: boolean;
  }) => Promise<boolean>;
  refreshWishlist: () => Promise<void>;
  setWishlistFromServer: (items: WishlistClientItem[]) => void;
}

const CartUIContext = createContext<CartUIContextValue | null>(null);
const CartContext = createContext<CartContextValue | null>(null);
const WishlistContext = createContext<WishlistContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();

  const [cart, setCart] = useState<CartClientItem[]>([]);
  const [wishlistItems, setWishlistItems] = useState<WishlistClientItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [loadingCart, setLoadingCart] = useState(false);
  const [loadingWishlist, setLoadingWishlist] = useState(false);
  const [wishlistError, setWishlistError] = useState<string | null>(null);

  // Refs keep callbacks referentially stable and guard against duplicate submissions
  const cartRef = useRef<CartClientItem[]>(cart);
  cartRef.current = cart;
  const wishlistItemsRef = useRef<WishlistClientItem[]>(wishlistItems);
  wishlistItemsRef.current = wishlistItems;
  const inFlightRef = useRef<Set<string>>(new Set());
  const executingPendingRef = useRef(false);
  const lastAuthStateRef = useRef<boolean | null>(null);
  const hydratedFromServerRef = useRef(false);
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  const wishlistIds = useMemo(
    () => new Set(wishlistItems.map((item) => item.productId)),
    [wishlistItems]
  );
  const wishlistIdsRef = useRef<Set<string>>(wishlistIds);
  wishlistIdsRef.current = wishlistIds;

  const currentReturnUrl = useCallback(() => {
    if (typeof window === "undefined") return pathnameRef.current || "/";
    return `${window.location.pathname}${window.location.search}`;
  }, []);

  const redirectForAuth = useCallback(
    (mode: "register" | "login", intent: "cart" | "wishlist") => {
      const target = buildAuthRedirectUrl(mode, currentReturnUrl(), intent);
      router.push(target);
    },
    [currentReturnUrl, router]
  );

  const refreshCart = useCallback(async () => {
    if (!isSignedIn) {
      setCart([]);
      return;
    }
    setLoadingCart(true);
    try {
      const res = await fetch("/api/account/cart", { cache: "no-store" });
      if (res.status === 401) {
        setCart([]);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.items)) {
        setCart(data.items);
      }
    } catch {
      // keep existing UI state on transient failure
    } finally {
      setLoadingCart(false);
    }
  }, [isSignedIn]);

  const refreshWishlist = useCallback(async () => {
    if (!isSignedIn) {
      setWishlistItems([]);
      setWishlistError(null);
      return;
    }
    setLoadingWishlist(true);
    setWishlistError(null);
    try {
      const res = await fetch("/api/account/wishlist", { cache: "no-store" });
      if (res.status === 401) {
        setWishlistItems([]);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load wishlist");
      }
      setWishlistItems(Array.isArray(data.items) ? data.items : []);
    } catch (err) {
      setWishlistError(err instanceof Error ? err.message : "Failed to load wishlist");
    } finally {
      setLoadingWishlist(false);
    }
  }, [isSignedIn]);

  // Single consolidated bootstrap sync (1 HTTP request + 1 auth check instead of 2)
  useEffect(() => {
    if (!isLoaded) return;

    const signedInBool = Boolean(isSignedIn);
    if (!signedInBool) {
      setCart([]);
      setWishlistItems([]);
      setWishlistError(null);
      setCartOpen(false);
      lastAuthStateRef.current = false;
      hydratedFromServerRef.current = false;
      return;
    }

    const shouldSync = lastAuthStateRef.current !== true && !hydratedFromServerRef.current;
    lastAuthStateRef.current = true;

    const syncAndCompletePending = async () => {
      if (shouldSync) {
        setLoadingCart(true);
        setLoadingWishlist(true);
        setWishlistError(null);
        try {
          const res = await fetch("/api/account/bootstrap", { cache: "no-store" });
          if (res.status === 401) {
            setCart([]);
            setWishlistItems([]);
          } else if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.cartItems)) setCart(data.cartItems);
            if (Array.isArray(data.wishlistItems)) setWishlistItems(data.wishlistItems);
          } else {
            setWishlistError("Failed to load account items");
          }
        } catch {
          // keep UI responsive on transient network hiccup
        } finally {
          setLoadingCart(false);
          setLoadingWishlist(false);
        }
      }

      if (executingPendingRef.current) return;
      const pending = readPendingAction();
      if (!pending) return;

      executingPendingRef.current = true;
      try {
        if (pending.type === "cart") {
          const res = await fetch("/api/account/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId: pending.productId,
              variantId: pending.variantId ?? null,
              quantity: pending.quantity || 1,
            }),
          });
          const data = await res.json();
          clearPendingAction();
          if (!res.ok) {
            toast.error(data.error || `Could not add ${pending.productName} to bag`);
          } else {
            if (Array.isArray(data.items)) setCart(data.items);
            toast.success(
              `Added ${pending.productName}${pending.variantLabel ? ` (${pending.variantLabel})` : ""} to your bag`
            );
            setCartOpen(true);
          }
        } else if (pending.type === "wishlist") {
          const res = await fetch("/api/account/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId: pending.productId }),
          });
          const data = await res.json();
          clearPendingAction();
          if (!res.ok) {
            toast.error(data.error || `Could not save ${pending.productName} to wishlist`);
          } else {
            if (Array.isArray(data.items)) setWishlistItems(data.items);
            toast.success(
              data.alreadyExists
                ? `${pending.productName} is already in your wishlist`
                : `Saved ${pending.productName} to your wishlist`
            );
          }
        }
      } catch {
        clearPendingAction();
        toast.error("We couldn't complete your saved action. Please try again.");
      } finally {
        executingPendingRef.current = false;
      }
    };

    void syncAndCompletePending();
  }, [isLoaded, isSignedIn]);

  const addToCart = useCallback(
    async (incoming: AddToCartInput): Promise<boolean> => {
      if (!isLoaded) {
        toast.info("Checking your account session… please try again.");
        return false;
      }

      if (!isSignedIn) {
        savePendingAction({
          type: "cart",
          productId: incoming.productId,
          variantId: incoming.variantId ?? null,
          variantLabel: incoming.variantLabel ?? null,
          size: incoming.size ?? null,
          color: incoming.color ?? null,
          quantity: Math.max(1, incoming.quantity || 1),
          productName: incoming.name,
          slug: incoming.slug,
          returnTo: currentReturnUrl(),
        });
        toast.info("Please create an account or sign in to add items to your bag.");
        redirectForAuth("register", "cart");
        return false;
      }

      if (incoming.maxStock <= 0) {
        toast.error("This option is currently out of stock.");
        return false;
      }

      const itemKey = `${incoming.productId}:${incoming.variantId ?? "base"}`;
      const lockKey = `cart:add:${itemKey}`;
      if (inFlightRef.current.has(lockKey)) return false;
      inFlightRef.current.add(lockKey);

      const qtyToAdd = Math.max(1, Math.min(10, incoming.quantity || 1));
      const previousCart = cartRef.current;

      // Optimistic immediate UI update
      setCart((prev) => {
        const existingIdx = prev.findIndex((i) => i.key === itemKey);
        if (existingIdx >= 0) {
          const copy = [...prev];
          const existing = copy[existingIdx];
          copy[existingIdx] = {
            ...existing,
            quantity: Math.min(existing.maxStock || incoming.maxStock, existing.quantity + qtyToAdd),
          };
          return copy;
        }
        return [
          {
            key: itemKey,
            productId: incoming.productId,
            variantId: incoming.variantId ?? null,
            quantity: Math.min(incoming.maxStock, qtyToAdd),
            name: incoming.name,
            slug: incoming.slug ?? "",
            brandName: incoming.brandName ?? "Maison Aurele",
            variantLabel: incoming.variantLabel ?? null,
            imageUrl: incoming.imageUrl ?? FALLBACK_IMAGE,
            unitPricePaise: incoming.unitPricePaise ?? "0",
            maxStock: incoming.maxStock,
            available: true,
          },
          ...prev,
        ];
      });

      toast.success(
        `Added ${incoming.name}${incoming.variantLabel ? ` (${incoming.variantLabel})` : ""} to bag`
      );
      if (incoming.openDrawer !== false) {
        setCartOpen(true);
      }

      try {
        const res = await fetch("/api/account/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: incoming.productId,
            variantId: incoming.variantId ?? null,
            quantity: qtyToAdd,
          }),
        });
        const data = await res.json();
        if (res.status === 401) {
          setCart(previousCart);
          savePendingAction({
            type: "cart",
            productId: incoming.productId,
            variantId: incoming.variantId ?? null,
            variantLabel: incoming.variantLabel ?? null,
            size: incoming.size ?? null,
            color: incoming.color ?? null,
            quantity: qtyToAdd,
            productName: incoming.name,
            slug: incoming.slug,
            returnTo: currentReturnUrl(),
          });
          toast.info("Please sign in to add items to your bag.");
          redirectForAuth("register", "cart");
          return false;
        }
        if (!res.ok) {
          setCart(previousCart);
          toast.error(data.error || "Could not add item to bag.");
          return false;
        }
        if (Array.isArray(data.items)) {
          setCart(data.items);
        }
        return true;
      } catch {
        setCart(previousCart);
        toast.error("Network error while adding to bag. Please try again.");
        return false;
      } finally {
        inFlightRef.current.delete(lockKey);
      }
    },
    [isLoaded, isSignedIn, currentReturnUrl, redirectForAuth]
  );

  const updateQty = useCallback(async (keyOrId: string, delta: number) => {
    const target = cartRef.current.find(
      (item) => item.id === keyOrId || item.key === keyOrId
    );
    if (!target) return;

    const nextQty = target.quantity + delta;
    if (nextQty > target.maxStock) {
      toast.error(`Only ${target.maxStock} available in stock`);
      return;
    }
    if (!target.id) return;

    const lockKey = `cart:qty:${target.id}`;
    if (inFlightRef.current.has(lockKey)) return;
    inFlightRef.current.add(lockKey);

    const previousCart = cartRef.current;

    // Optimistic update
    setCart((prev) =>
      nextQty <= 0
        ? prev.filter((item) => item.id !== target.id)
        : prev.map((item) =>
            item.id === target.id ? { ...item, quantity: nextQty } : item
          )
    );

    try {
      const res = await fetch("/api/account/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: target.id, quantity: Math.max(0, nextQty) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCart(previousCart);
        toast.error(data.error || "Could not update quantity.");
        return;
      }
      if (Array.isArray(data.items)) {
        setCart(data.items);
      }
    } catch {
      setCart(previousCart);
      toast.error("Failed to update bag quantity.");
    } finally {
      inFlightRef.current.delete(lockKey);
    }
  }, []);

  const removeFromCart = useCallback(async (keyOrId: string) => {
    const target = cartRef.current.find(
      (item) => item.id === keyOrId || item.key === keyOrId
    );
    if (!target || !target.id) return;

    const lockKey = `cart:rm:${target.id}`;
    if (inFlightRef.current.has(lockKey)) return;
    inFlightRef.current.add(lockKey);

    const previousCart = cartRef.current;
    setCart((prev) => prev.filter((item) => item.id !== target.id));
    toast.info(`Removed ${target.name} from bag`);

    try {
      const res = await fetch(
        `/api/account/cart?itemId=${encodeURIComponent(target.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) {
        setCart(previousCart);
        toast.error(data.error || "Could not remove item.");
        return;
      }
      if (Array.isArray(data.items)) {
        setCart(data.items);
      }
    } catch {
      setCart(previousCart);
      toast.error("Failed to remove item from bag.");
    } finally {
      inFlightRef.current.delete(lockKey);
    }
  }, []);

  const clearCart = useCallback(
    async (syncServer = true) => {
      setCart([]);
      if (!syncServer || !isSignedIn) return;
      try {
        await fetch("/api/account/cart?clear=true", { method: "DELETE" });
      } catch {
        // Order submission already clears DB cart transactionally
      }
    },
    [isSignedIn]
  );

  const batchAddToCart = useCallback(
    async (
      items: { productId: string; variantId?: string | null; quantity: number }[]
    ) => {
      if (!isSignedIn) {
        redirectForAuth("register", "cart");
        return { ok: false, addedCount: 0, unavailableCount: items.length };
      }
      try {
        const res = await fetch("/api/account/cart/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || "Could not add items to bag.");
          return { ok: false, addedCount: 0, unavailableCount: items.length };
        }
        if (Array.isArray(data.items)) {
          setCart(data.items);
        }
        return {
          ok: true,
          addedCount: Number(data.addedCount ?? 0),
          unavailableCount: Number(data.unavailableCount ?? 0),
        };
      } catch {
        toast.error("Network error while adding items to bag.");
        return { ok: false, addedCount: 0, unavailableCount: items.length };
      }
    },
    [isSignedIn, redirectForAuth]
  );

  const toggleWishlist = useCallback(
    async (
      productId: string,
      nameOrMeta?: string | WishlistToggleMeta
    ): Promise<boolean> => {
      const meta: WishlistToggleMeta =
        typeof nameOrMeta === "string" ? { name: nameOrMeta } : nameOrMeta ?? {};
      const displayName = meta.name || "this item";

      if (!isLoaded) {
        toast.info("Checking your account session… please try again.");
        return false;
      }

      if (!isSignedIn) {
        savePendingAction({
          type: "wishlist",
          productId,
          variantId: meta.variantId ?? null,
          variantLabel: meta.variantLabel ?? null,
          size: meta.size ?? null,
          color: meta.color ?? null,
          productName: displayName,
          slug: meta.slug,
          returnTo: currentReturnUrl(),
        });
        toast.info(
          "Please create an account or sign in to save items to your wishlist."
        );
        redirectForAuth("register", "wishlist");
        return false;
      }

      const lockKey = `wishlist:${productId}`;
      if (inFlightRef.current.has(lockKey)) return false;
      inFlightRef.current.add(lockKey);

      const alreadySaved = wishlistIdsRef.current.has(productId);
      const previousWishlist = wishlistItemsRef.current;

      // Optimistic immediate heart toggle
      if (alreadySaved) {
        setWishlistItems((prev) => prev.filter((w) => w.productId !== productId));
      } else {
        setWishlistItems((prev) => [
          {
            id: `optimistic-${productId}`,
            productId,
            createdAt: new Date().toISOString(),
            product: {
              id: productId,
              name: displayName,
              slug: meta.slug ?? "",
              sku: "",
              sellingPrice: "0",
              originalPrice: "0",
              stockQuantity: 1,
              status: "PUBLISHED",
              brand: { name: "Maison Aurele" },
              images: [],
              variants: [],
            },
          },
          ...prev,
        ]);
      }

      try {
        const res = alreadySaved
          ? await fetch(
              `/api/account/wishlist?productId=${encodeURIComponent(productId)}`,
              { method: "DELETE" }
            )
          : await fetch("/api/account/wishlist", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ productId }),
            });
        const data = await res.json();
        if (res.status === 401) {
          setWishlistItems(previousWishlist);
          savePendingAction({
            type: "wishlist",
            productId,
            variantId: meta.variantId ?? null,
            variantLabel: meta.variantLabel ?? null,
            size: meta.size ?? null,
            color: meta.color ?? null,
            productName: displayName,
            slug: meta.slug,
            returnTo: currentReturnUrl(),
          });
          toast.info("Please sign in to save items to your wishlist.");
          redirectForAuth("register", "wishlist");
          return false;
        }
        if (!res.ok) {
          setWishlistItems(previousWishlist);
          toast.error(data.error || "Could not update wishlist.");
          return false;
        }
        if (Array.isArray(data.items)) {
          setWishlistItems(data.items);
        }
        if (alreadySaved) {
          toast.info(
            meta.name ? `Removed ${meta.name} from wishlist` : "Removed from wishlist"
          );
        } else if (data.alreadyExists) {
          toast.info(
            meta.name
              ? `${meta.name} is already in your wishlist`
              : "Already in wishlist"
          );
        } else {
          toast.success(
            meta.name ? `Saved ${meta.name} to wishlist` : "Saved to wishlist"
          );
        }
        return true;
      } catch {
        setWishlistItems(previousWishlist);
        toast.error("Network error while updating wishlist. Please try again.");
        return false;
      } finally {
        inFlightRef.current.delete(lockKey);
      }
    },
    [isLoaded, isSignedIn, currentReturnUrl, redirectForAuth]
  );

  const removeFromWishlist = useCallback(
    async (productId: string, name?: string): Promise<boolean> => {
      if (!isSignedIn) {
        redirectForAuth("register", "wishlist");
        return false;
      }
      const lockKey = `wishlist:${productId}`;
      if (inFlightRef.current.has(lockKey)) return false;
      inFlightRef.current.add(lockKey);

      const previousWishlist = wishlistItemsRef.current;
      setWishlistItems((prev) => prev.filter((w) => w.productId !== productId));

      try {
        const res = await fetch(
          `/api/account/wishlist?productId=${encodeURIComponent(productId)}`,
          { method: "DELETE" }
        );
        const data = await res.json();
        if (!res.ok) {
          setWishlistItems(previousWishlist);
          toast.error(data.error || "Failed to remove item from wishlist.");
          return false;
        }
        if (Array.isArray(data.items)) {
          setWishlistItems(data.items);
        }
        toast.info(name ? `Removed ${name} from wishlist` : "Removed from wishlist");
        return true;
      } catch {
        setWishlistItems(previousWishlist);
        toast.error("Failed to remove item from wishlist.");
        return false;
      } finally {
        inFlightRef.current.delete(lockKey);
      }
    },
    [isSignedIn, redirectForAuth]
  );

  const moveWishlistToCart = useCallback(
    async (opts: {
      productId: string;
      variantId?: string | null;
      quantity?: number;
      productName?: string;
      removeFromWishlist?: boolean;
      openDrawer?: boolean;
    }): Promise<boolean> => {
      if (!isSignedIn) {
        redirectForAuth("register", "cart");
        return false;
      }
      const lockKey = `move:${opts.productId}`;
      if (inFlightRef.current.has(lockKey)) return false;
      inFlightRef.current.add(lockKey);

      const previousWishlist = wishlistItemsRef.current;
      const shouldRemove = opts.removeFromWishlist ?? true;
      if (shouldRemove) {
        setWishlistItems((prev) => prev.filter((w) => w.productId !== opts.productId));
      }

      try {
        const res = await fetch("/api/account/wishlist/move-to-cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: opts.productId,
            variantId: opts.variantId ?? null,
            quantity: opts.quantity ?? 1,
            removeFromWishlist: shouldRemove,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setWishlistItems(previousWishlist);
          toast.error(data.error || "Could not move item to bag.");
          return false;
        }
        if (Array.isArray(data.cartItems)) setCart(data.cartItems);
        if (Array.isArray(data.wishlistItems)) setWishlistItems(data.wishlistItems);
        toast.success(
          opts.productName
            ? `Moved ${opts.productName} to your bag`
            : "Moved item to your bag"
        );
        if (opts.openDrawer) setCartOpen(true);
        return true;
      } catch {
        setWishlistItems(previousWishlist);
        toast.error("Network error while moving item to bag.");
        return false;
      } finally {
        inFlightRef.current.delete(lockKey);
      }
    },
    [isSignedIn, redirectForAuth]
  );

  const setCartFromServer = useCallback((items: CartClientItem[]) => {
    hydratedFromServerRef.current = true;
    setCart(items);
  }, []);

  const setWishlistFromServer = useCallback((items: WishlistClientItem[]) => {
    hydratedFromServerRef.current = true;
    setWishlistItems(items);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );
  const wishlistCount = wishlistItems.length;
  const subtotalPaise = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + BigInt(item.unitPricePaise || "0") * BigInt(item.quantity),
        BigInt(0)
      ),
    [cart]
  );

  const cartUIValue = useMemo<CartUIContextValue>(
    () => ({ cartOpen, setCartOpen }),
    [cartOpen]
  );

  const cartValue = useMemo<CartContextValue>(
    () => ({
      cart,
      cartCount,
      subtotalPaise,
      loadingCart,
      isAuthLoaded: isLoaded,
      isSignedIn: Boolean(isSignedIn),
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      batchAddToCart,
      refreshCart,
      setCartFromServer,
    }),
    [
      cart,
      cartCount,
      subtotalPaise,
      loadingCart,
      isLoaded,
      isSignedIn,
      addToCart,
      updateQty,
      removeFromCart,
      clearCart,
      batchAddToCart,
      refreshCart,
      setCartFromServer,
    ]
  );

  const wishlistValue = useMemo<WishlistContextValue>(
    () => ({
      wishlistItems,
      wishlistIds,
      wishlistCount,
      loadingWishlist,
      wishlistError,
      isAuthLoaded: isLoaded,
      isSignedIn: Boolean(isSignedIn),
      toggleWishlist,
      removeFromWishlist,
      moveWishlistToCart,
      refreshWishlist,
      setWishlistFromServer,
    }),
    [
      wishlistItems,
      wishlistIds,
      wishlistCount,
      loadingWishlist,
      wishlistError,
      isLoaded,
      isSignedIn,
      toggleWishlist,
      removeFromWishlist,
      moveWishlistToCart,
      refreshWishlist,
      setWishlistFromServer,
    ]
  );

  return (
    <CartUIContext.Provider value={cartUIValue}>
      <CartContext.Provider value={cartValue}>
        <WishlistContext.Provider value={wishlistValue}>
          {children}
        </WishlistContext.Provider>
      </CartContext.Provider>
    </CartUIContext.Provider>
  );
}

export function useCartUI() {
  const ctx = useContext(CartUIContext);
  if (!ctx) throw new Error("useCartUI must be used inside StoreProvider");
  return ctx;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside StoreProvider");
  return ctx;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used inside StoreProvider");
  return ctx;
}

export function useStore() {
  const ui = useCartUI();
  const cart = useCart();
  const wishlist = useWishlist();
  return useMemo(
    () => ({
      ...cart,
      ...wishlist,
      cartOpen: ui.cartOpen,
      setCartOpen: ui.setCartOpen,
    }),
    [cart, wishlist, ui.cartOpen, ui.setCartOpen]
  );
}
