import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Package,
  ShoppingBag,
  Clock,
  RotateCcw,
  XCircle,
  ArrowRight,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/guards";
import { getAdminDashboardStats } from "@/lib/data/admin-orders";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN") {
    return (
      <div className="py-20 luxury-container max-w-lg text-center">
        <h1 className="font-serif text-[32px] font-semibold text-[#0e0e10]">
          Access Denied
        </h1>
        <p className="mt-2 text-[14px] text-[#6b655c]">
          Your account ({user.email}) does not have administrator privileges.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-[#0e0e10] px-7 py-2.5 text-[12px] uppercase tracking-wider text-white"
        >
          Return to Store
        </Link>
      </div>
    );
  }

  const {
    totalProducts,
    active: activeOrders,
    pendingOrders,
    returned: returnedOrders,
    cancelled: cancelledOrders,
  } = await getAdminDashboardStats();

  const stats = [
    {
      label: "Total Products",
      value: totalProducts,
      icon: Package,
      accent: "text-[#0e0e10]",
    },
    {
      label: "Active Orders",
      value: activeOrders,
      icon: ShoppingBag,
      accent: "text-[#0e0e10]",
    },
    {
      label: "Pending Orders",
      value: pendingOrders,
      icon: Clock,
      accent: "text-[#b07d2b]",
    },
    {
      label: "Returned Orders",
      value: returnedOrders,
      icon: RotateCcw,
      accent: "text-[#1a56db]",
    },
    {
      label: "Cancelled Orders",
      value: cancelledOrders,
      icon: XCircle,
      accent: "text-[#9b2c2c]",
    },
  ];

  return (
    <AdminShell adminName={user.fullName} adminEmail={user.email}>
      <div className="max-w-5xl">
        <div className="pb-6 border-b border-[#e5ded2] mb-8">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#c5a25d]">
            Maison Aurele Operations
          </p>
          <h1 className="font-serif text-[34px] font-semibold text-[#0e0e10] mt-1">
            Dashboard
          </h1>
          <p className="text-[13px] text-[#6b655c] mt-1">
            Live overview from the PostgreSQL database.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-10">
          {stats.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className="rounded-xl border border-[#e5ded2] bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] uppercase tracking-wider text-[#6b655c]">
                    {s.label}
                  </p>
                  <Icon className="h-4 w-4 text-[#c5a25d] shrink-0" />
                </div>
                <p
                  className={`mt-3 font-serif text-[34px] font-semibold leading-none ${s.accent}`}
                >
                  {s.value}
                </p>
              </div>
            );
          })}
        </div>

        <h2 className="font-serif text-[22px] font-semibold text-[#0e0e10] mb-4">
          Quick Navigation
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/admin/products"
            className="group flex items-center justify-between rounded-xl border border-[#e5ded2] bg-white p-6 hover:border-[#c5a25d] transition-colors"
          >
            <div>
              <p className="font-serif text-[22px] font-semibold text-[#0e0e10]">
                Products
              </p>
              <p className="text-[13px] text-[#6b655c] mt-1">
                Add, edit, delete products, upload images, and manage variants & categories.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-[#c5a25d] group-hover:translate-x-1 transition-transform shrink-0 ml-4" />
          </Link>

          <Link
            href="/admin/orders"
            className="group flex items-center justify-between rounded-xl border border-[#e5ded2] bg-white p-6 hover:border-[#c5a25d] transition-colors"
          >
            <div>
              <p className="font-serif text-[22px] font-semibold text-[#0e0e10]">
                Active Orders
              </p>
              <p className="text-[13px] text-[#6b655c] mt-1">
                Track active orders, update fulfillment statuses, tracking numbers, and payment verification.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-[#c5a25d] group-hover:translate-x-1 transition-transform shrink-0 ml-4" />
          </Link>

          <Link
            href="/admin/orders/returned"
            className="group flex items-center justify-between rounded-xl border border-[#e5ded2] bg-white p-6 hover:border-[#c5a25d] transition-colors"
          >
            <div>
              <p className="font-serif text-[22px] font-semibold text-[#0e0e10]">
                Returned Orders
              </p>
              <p className="text-[13px] text-[#6b655c] mt-1">
                Review return requests, approve or reject returns, record notes, and confirm refunds.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-[#c5a25d] group-hover:translate-x-1 transition-transform shrink-0 ml-4" />
          </Link>

          <Link
            href="/admin/orders/cancelled"
            className="group flex items-center justify-between rounded-xl border border-[#e5ded2] bg-white p-6 hover:border-[#c5a25d] transition-colors"
          >
            <div>
              <p className="font-serif text-[22px] font-semibold text-[#0e0e10]">
                Cancelled Orders
              </p>
              <p className="text-[13px] text-[#6b655c] mt-1">
                Inspect cancelled orders, reasons, who initiated cancellation, and full history.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 text-[#c5a25d] group-hover:translate-x-1 transition-transform shrink-0 ml-4" />
          </Link>
        </div>
      </div>
    </AdminShell>
  );
}
