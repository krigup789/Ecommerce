import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { getAdminOrderCounts, getAdminOrdersBySection } from "@/lib/data/admin-orders";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminReturnedOrdersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/admin/login");

  const [orders, counts] = await Promise.all([
    getAdminOrdersBySection("returned"),
    getAdminOrderCounts(),
  ]);

  return (
    <AdminShell adminName={user.fullName} adminEmail={user.email}>
      <AdminOrdersClient
        initialOrders={orders}
        section="returned"
        initialCounts={counts}
      />
    </AdminShell>
  );
}
