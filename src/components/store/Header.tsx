"use client";

import { Heart, Menu, Search, ShoppingBag, UserRound, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart, useCartUI, useWishlist } from "@/components/providers/StoreProvider";
import { formatINR } from "@/lib/format";
import type { StoreProductCard } from "@/lib/types";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Shop All", href: "/shop" },
  { label: "Sneakers", href: "/sneakers" },
  { label: "Perfumes", href: "/perfumes" },
  { label: "Watches", href: "/watches" },
  { label: "Best Sellers", href: "/best-sellers" },
  { label: "New Arrivals", href: "/new-arrivals" },
  { label: "Bespoke", href: "/custom-design" },
];

export function Header({
  siteName,
  isAdmin = false,
}: {
  siteName: string;
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { cartCount } = useCart();
  const { setCartOpen } = useCartUI();
  const { wishlistCount } = useWishlist();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<StoreProductCard[]>([]);
  const [searching, setSearching] = useState(false);
  const searchCacheRef = useRef<Map<string, StoreProductCard[]>>(new Map());

  // Close mobile drawer when navigating to a new route
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Prevent background scrolling and support Escape key while mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!searchOpen || trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    const cacheKey = trimmed.toLowerCase();
    const cached = searchCacheRef.current.get(cacheKey);
    if (cached) {
      setResults(cached);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data.results) ? data.results : [];
          if (searchCacheRef.current.size > 40) {
            searchCacheRef.current.clear();
          }
          searchCacheRef.current.set(cacheKey, list);
          setResults(list);
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, searchOpen]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const isActiveLink = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#fbf9f5]/95 backdrop-blur-md border-b border-[#e5ded2]">
      <div className="luxury-container flex h-[72px] items-center justify-between gap-4">
        {/* Left: Mobile hamburger + Brand wordmark */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            aria-controls="customer-mobile-drawer"
            className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg text-[#0e0e10] hover:text-[#c5a25d] transition cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link
            href="/"
            className="font-serif text-[22px] sm:text-[26px] font-semibold tracking-[0.08em] uppercase text-[#0e0e10] whitespace-nowrap"
          >
            {siteName}
          </Link>
        </div>

        {/* Center: Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-7 text-[13px] font-medium tracking-wide uppercase text-[#2a2a2e]"
        >
          {NAV_LINKS.map((item) => {
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`hover:text-[#c5a25d] transition whitespace-nowrap ${
                  active ? "text-[#c5a25d]" : ""
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              href="/admin"
              prefetch={false}
              className="rounded-full border border-[#c5a25d]/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0e0e10] hover:bg-[#c5a25d] hover:text-[#0e0e10] transition whitespace-nowrap"
            >
              Admin Portal
            </Link>
          )}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-3 sm:gap-4 px-4 text-[#0e0e10]">
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            aria-label="Search catalog"
            className="p-1.5 hover:text-[#c5a25d] transition cursor-pointer"
          >
            <Search className="h-5 w-5" strokeWidth={1.7} />
          </button>
          <Link
            href="/account"
            prefetch={false}
            aria-label="Customer account"
            className="hidden sm:inline-flex p-1.5 hover:text-[#c5a25d] transition"
          >
            <UserRound className="h-5 w-5" strokeWidth={1.7} />
          </Link>
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="relative p-1.5 hover:text-[#c5a25d] transition"
          >
            <Heart className="h-5 w-5" strokeWidth={1.7} />
            {wishlistCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c5a25d] px-1 text-[10px] font-semibold text-[#0e0e10]">
                {wishlistCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label="Shopping bag"
            className="relative p-1.5 hover:text-[#c5a25d] transition cursor-pointer"
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.7} />
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0e0e10] px-1 text-[10px] font-semibold text-[#fbf9f5]">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Expandable Search Autocomplete */}
      {searchOpen && (
        <div className="border-t border-[#e5ded2] bg-[#fbf9f5] py-4">
          <div className="luxury-container max-w-2xl">
            <form onSubmit={submitSearch} className="relative flex items-center">
              <Search className="h-4 w-4 text-[#6b655c] absolute left-4" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search sneakers, perfumes, watches, brands..."
                autoFocus
                className="w-full rounded-full border border-[#d6ccbc] bg-white py-2.5 pl-11 pr-10 text-[14px] text-[#0e0e10] outline-none focus:border-[#c5a25d]"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="absolute right-3 p-1 text-[#6b655c] hover:text-[#0e0e10] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
            {searching && results.length === 0 && (
              <p className="mt-3 text-center text-[12px] text-[#6b655c]">Searching catalog…</p>
            )}
            {results.length > 0 && (
              <div className="mt-3 rounded-xl border border-[#e5ded2] bg-white divide-y divide-[#f4efe6] overflow-hidden shadow-lg">
                {results.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-3 p-3 hover:bg-[#fbf9f5] transition"
                  >
                    <Image
                      src={p.primaryImageUrl}
                      alt={p.name}
                      width={48}
                      height={48}
                      sizes="48px"
                      className="h-12 w-12 rounded-lg object-cover bg-[#f4efe6] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-[#0e0e10] truncate">
                        {p.name}
                      </p>
                      <p className="text-[11px] uppercase tracking-wider text-[#6b655c]">
                        {p.brandName} · {p.categoryName}
                      </p>
                    </div>
                    <span className="text-[13px] font-semibold text-[#0e0e10]">
                      {formatINR(p.sellingPricePaise)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden flex transition-opacity duration-300 ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
        <aside
          id="customer-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className={`relative z-10 flex h-dvh min-h-dvh w-72 max-w-[85vw] flex-col bg-[#fcfcfc] shadow-2xl transition-transform duration-300 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-[#e5ded2] bg-[#0e0e10] px-5 py-4 text-[#fbf9f5]">
            <span className="font-serif text-[20px] font-semibold tracking-[0.08em] uppercase">
              {siteName}
            </span>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2c2a27] text-[#fbf9f5] hover:border-[#c5a25d] hover:text-[#d9be83] transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <nav aria-label="Mobile navigation" className="flex-1 bg-[#fcfcfc] overflow-y-auto px-5 py-4 space-y-1">
            
            {NAV_LINKS.map((item) => {
              const active = isActiveLink(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileOpen(false)}
                  className={`flex min-h-[44px] items-center border-b border-[#eae2d3] py-2.5 text-[15px] font-medium transition ${
                    active
                      ? "text-[#c5a25d]"
                      : "text-[#0e0e10] hover:text-[#c5a25d]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/account"
              prefetch={false}
              aria-current={isActiveLink("/account") ? "page" : undefined}
              onClick={() => setMobileOpen(false)}
              className={`flex min-h-[44px] items-center border-b border-[#eae2d3] py-2.5 text-[15px] font-medium transition ${
                isActiveLink("/account")
                  ? "text-[#c5a25d]"
                  : "text-[#0e0e10] hover:text-[#c5a25d]"
              }`}
            >
              My Account
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                prefetch={false}
                onClick={() => setMobileOpen(false)}
                className="mt-3 flex min-h-[44px] items-center justify-center rounded-full bg-[#0e0e10] px-4 py-2.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-[#c5a25d] hover:bg-[#1c1b19] hover:text-[#d9be83] transition"
              >
                Admin Portal
              </Link>
            )}
          </nav>
        </aside>
      </div>
    </header>
  );
}
