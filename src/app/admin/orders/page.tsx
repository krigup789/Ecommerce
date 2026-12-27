import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { getAdminOrderCounts, getAdminOrdersBySection } from "@/lib/data/admin-orders";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/admin/login");

  const [orders, counts] = await Promise.all([
    getAdminOrdersBySection("active"),
    getAdminOrderCounts(),
  ]);

  return (
    <AdminShell adminName={user.fullName} adminEmail={user.email}>
      <AdminOrdersClient
        initialOrders={orders}
        section="active"
        initialCounts={counts}
      />
    </AdminShell>
  );
}
