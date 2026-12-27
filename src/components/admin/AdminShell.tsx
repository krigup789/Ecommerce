"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Palette,
  ShoppingBag,
  RotateCcw,
  XCircle,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useClerk } from "@clerk/nextjs";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package, exact: false },
  { href: "/admin/custom-designs", label: "Custom Design Requests", icon: Palette, exact: false },
];

const ORDER_NAV_ITEMS = [
  { href: "/admin/orders", label: "Active Orders", icon: ShoppingBag, exact: true },
  { href: "/admin/orders/returned", label: "Returned Orders", icon: RotateCcw, exact: false },
  { href: "/admin/orders/cancelled", label: "Cancelled Orders", icon: XCircle, exact: false },
];

export function AdminShell({
  adminName,
  adminEmail,
  children,
}: {
  adminName: string | null;
  adminEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { signOut } = useClerk();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll and listen for Escape while mobile drawer is open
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

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await signOut({ redirectUrl: "/admin/login" });
      toast.success("Signed out of Admin Console");
    } catch {
      toast.error("Failed to sign out");
      router.push("/admin/login");
    } finally {
      setLoggingOut(false);
    }
  };

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  };

  const renderSidebarContent = (showCloseButton: boolean) => (
    <div className="flex h-full flex-col justify-between bg-[#0e0e10] text-[#f7f4ee] p-5 overflow-y-auto">
      <div>
        <div className="flex items-start justify-between gap-3 pb-6 mb-6 border-b border-[#2c2a27]">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#c5a25d]">
              Maison Aurele
            </p>
            <p className="font-serif text-[22px] font-semibold mt-0.5 text-white">
              Admin Console
            </p>
          </div>
          {showCloseButton && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close admin menu"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#2c2a27] text-[#d6ccbc] hover:border-[#c5a25d] hover:text-[#d9be83] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label="Admin navigation" className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-[#c5a25d] text-[#0e0e10]"
                    : "text-[#d6ccbc] hover:bg-[#1c1b19] hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4 mt-4 border-t border-[#2c2a27]">
            <p className="px-3.5 mb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#9e9689]">
              Order Management
            </p>
            <div className="space-y-1">
              {ORDER_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13px] font-medium transition-colors ${
                      active
                        ? "bg-[#c5a25d] text-[#0e0e10]"
                        : "text-[#d6ccbc] hover:bg-[#1c1b19] hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      </div>

      <div className="pt-5 mt-6 border-t border-[#2c2a27]">
        <div className="mb-3 px-2">
          <p className="text-[12px] font-medium text-white truncate">
            {adminName || "Administrator"}
          </p>
          <p className="text-[11px] text-[#9e9689] truncate">{adminEmail}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-[13px] font-medium text-[#e5a8a0] hover:bg-[#1c1b19] transition-colors disabled:opacity-60 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{loggingOut ? "Signing out…" : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-110px)] flex flex-col lg:flex-row bg-[#fbf9f5] overflow-x-clip">
      {/* Mobile top bar */}
      <div className="lg:hidden flex items-center justify-between bg-[#0e0e10] text-white px-4 py-3 border-b border-[#2c2a27]">
        <div>
          <span className="text-[10px] uppercase tracking-[0.22em] text-[#c5a25d] block">
            Maison Aurele
          </span>
          <span className="font-serif text-[18px] font-semibold">Admin</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2c2a27] text-[#fbf9f5] hover:border-[#c5a25d] hover:text-[#d9be83] transition-colors cursor-pointer"
          aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
          aria-expanded={mobileOpen}
          aria-controls="admin-mobile-drawer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile slide-in drawer */}
      <div
        className={`lg:hidden fixed inset-0 z-50 flex transition-opacity duration-300 ${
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
          id="admin-mobile-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
          className={`relative z-10 w-72 max-w-[85vw] h-full shadow-2xl transition-transform duration-300 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {renderSidebarContent(true)}
        </aside>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#e5ded2]">
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10">{children}</div>
    </div>
  );
}
