import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { formatINR } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/admin/login");

  const settings = await prisma.siteSettings.findUnique({ where: { id: "default" } });

  return (
    <div className="py-10 luxury-container max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-[32px] font-semibold">Website Settings</h1>
        <Link href="/admin" className="text-[12px] uppercase tracking-wider underline">
          ← Dashboard
        </Link>
      </div>
      <div className="rounded-xl border border-[#e5ded2] bg-white p-6 space-y-3 text-[14px]">
        <p><strong>Site Name:</strong> {settings?.siteName ?? "Maison Aurele"}</p>
        <p><strong>Contact Email:</strong> {settings?.contactEmail}</p>
        <p><strong>Contact Phone:</strong> {settings?.contactPhone}</p>
        <p><strong>Address:</strong> {settings?.businessAddress}</p>
        <p><strong>Shipping Charge:</strong> {formatINR(settings?.shippingChargePaise ?? BigInt(50000))}</p>
        <p><strong>Free Shipping Threshold:</strong> {formatINR(settings?.freeShippingThreshold ?? BigInt(2500000))}</p>
        <p><strong>Reservation Expiry:</strong> {settings?.reservationHours ?? 48} hours</p>
        <p><strong>Payment Gateway:</strong> PENDING (Manual review only)</p>
      </div>
    </div>
  );
}
