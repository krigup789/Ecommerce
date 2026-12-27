import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { prisma, serializeBigInt } from "@/lib/prisma";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  AdminProductsClient,
  type AdminProductRow,
  type AdminCategoryItem,
  type AdminBrandItem,
} from "@/components/admin/AdminProductsClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Products",
  robots: { index: false, follow: false },
};

export default async function AdminProductsPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/admin/login");

  const [products, categories, brands] = await Promise.all([
    prisma.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        shortDescription: true,
        description: true,
        sellingPrice: true,
        originalPrice: true,
        stockQuantity: true,
        status: true,
        isFeatured: true,
        isBestSeller: true,
        isNewArrival: true,
        createdAt: true,
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: {
          orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }],
          select: { id: true, url: true, isPrimary: true },
        },
        variants: {
          orderBy: { label: "asc" },
          select: {
            id: true,
            label: true,
            sku: true,
            sellingPrice: true,
            originalPrice: true,
            stockQuantity: true,
            attributes: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.category.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        subcategories: {
          orderBy: { name: "asc" },
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
    prisma.brand.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  ]);

  const serializedProducts = serializeBigInt(products) as unknown as AdminProductRow[];
  const serializedCategories = categories as unknown as AdminCategoryItem[];
  const serializedBrands = brands as unknown as AdminBrandItem[];

  return (
    <AdminShell adminName={user.fullName} adminEmail={user.email}>
      <AdminProductsClient
        initialProducts={serializedProducts}
        initialCategories={serializedCategories}
        brands={serializedBrands}
      />
    </AdminShell>
  );
}
