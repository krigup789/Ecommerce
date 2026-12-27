import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  AdminCustomDesignsClient,
  type AdminCustomDesignItem,
} from "@/components/admin/AdminCustomDesignsClient";
import { getCurrentUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import { createPrivateSignedUrl } from "@/lib/storage/upload";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Custom Design Requests | Admin",
  robots: { index: false, follow: false },
};

export default async function AdminCustomDesignsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (user.role !== "ADMIN") {
    return (
      <div className="py-20 luxury-container max-w-lg text-center">
        <h1 className="font-serif text-[32px] font-bold uppercase text-[#0e0e10]">
          Access Denied
        </h1>
        <p className="mt-2 text-[14px] text-[#6b655c]">
          Your account ({user.email}) does not have administrator privileges.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex bg-[#0e0e10] px-7 py-2.5 text-[12px] font-bold uppercase tracking-wider text-white"
        >
          Return to Store
        </Link>
      </div>
    );
  }

  const rows = await prisma.customDesignRequest.findMany({
    orderBy: { createdAt: "desc" },
  });

  const requests: AdminCustomDesignItem[] = await Promise.all(
    rows.map(async (r) => {
      let referenceSignedUrl: string | null = null;
      if (r.referenceImgKey) {
        try {
          referenceSignedUrl = await createPrivateSignedUrl(
            "custom-design-references",
            r.referenceImgKey,
            600
          );
        } catch {
          referenceSignedUrl = null;
        }
      }

      return {
        id: r.id,
        fullName: r.fullName,
        email: r.email,
        phone: r.phone,
        sneakerModel: r.sneakerModel,
        shoeSize: r.shoeSize,
        designTheme: r.designTheme,
        budget: r.budget,
        requirements: r.requirements,
        referenceImgKey: r.referenceImgKey,
        referenceSignedUrl,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      };
    })
  );

  return (
    <AdminShell adminName={user.fullName} adminEmail={user.email}>
      <AdminCustomDesignsClient initialRequests={requests} />
    </AdminShell>
  );
}
