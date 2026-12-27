import { NextResponse } from "next/server";
import { prisma, serializeBigInt } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { logAdminAction } from "@/lib/auth/audit";
import { revalidateCatalogProducts } from "@/lib/cache";
import { rupeesToPaise } from "@/lib/format";
import { slugify } from "@/lib/utils";

export async function GET() {
  try {
    await requireAdmin();
    const products = await prisma.product.findMany({
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }] },
        variants: { orderBy: { label: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(serializeBigInt({ products }));
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load products" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    const name = String(body.name || "").trim();
    const sku = String(body.sku || "").trim();
    const categoryId = String(body.categoryId || "").trim();
    const subcategoryId = body.subcategoryId ? String(body.subcategoryId).trim() : null;
    const brandId = String(body.brandId || "").trim();
    const shortDescription = body.shortDescription ? String(body.shortDescription).trim() : undefined;
    const description = String(body.description || name).trim();
    const sellingPriceRupees = Number(body.sellingPriceRupees);
    const originalPriceRupees = Number(body.originalPriceRupees) || sellingPriceRupees;
    const stockQuantity = Math.max(0, Math.floor(Number(body.stockQuantity) || 0));
    const status = ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(body.status) ? body.status : "PUBLISHED";

    if (!name || !sku || !categoryId || !brandId || !(sellingPriceRupees > 0)) {
      return NextResponse.json(
        { error: "Name, SKU, category, brand, and a valid selling price are required." },
        { status: 400 }
      );
    }

    const baseSlug = body.slug ? slugify(String(body.slug)) : slugify(name);
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const imageUrls: string[] = Array.isArray(body.imageUrls)
      ? (body.imageUrls as string[]).map((u) => u.trim()).filter(Boolean)
      : body.primaryImageUrl
        ? [String(body.primaryImageUrl).trim()]
        : [];

    const variants = Array.isArray(body.variants)
      ? (body.variants as Array<{
          label: string;
          sku: string;
          sellingPriceRupees: number;
          originalPriceRupees: number;
          stockQuantity: number;
          size?: string;
          color?: string;
        }>).filter((v) => v.label?.trim() && v.sku?.trim())
      : [];

    const product = await prisma.product.create({
      data: {
        name,
        slug: uniqueSlug,
        sku,
        categoryId,
        subcategoryId,
        brandId,
        shortDescription,
        description,
        sellingPrice: rupeesToPaise(sellingPriceRupees),
        originalPrice: rupeesToPaise(originalPriceRupees),
        stockQuantity,
        status,
        isFeatured: Boolean(body.isFeatured),
        isBestSeller: Boolean(body.isBestSeller),
        isNewArrival: Boolean(body.isNewArrival),
        isDemoData: false,
        inventory: { create: { quantityOnHand: stockQuantity } },
        ...(imageUrls.length > 0
          ? {
              images: {
                create: imageUrls.map((url, idx) => ({
                  url,
                  altText: name,
                  isPrimary: idx === 0,
                  displayOrder: idx,
                })),
              },
            }
          : {}),
        ...(variants.length > 0
          ? {
              variants: {
                create: variants.map((v) => ({
                  label: v.label.trim(),
                  sku: v.sku.trim(),
                  sellingPrice: rupeesToPaise(Number(v.sellingPriceRupees) || sellingPriceRupees),
                  originalPrice: rupeesToPaise(Number(v.originalPriceRupees) || Number(v.sellingPriceRupees) || originalPriceRupees),
                  stockQuantity: Math.max(0, Math.floor(Number(v.stockQuantity) || 0)),
                  attributes: {
                    ...(v.size ? { size: v.size } : {}),
                    ...(v.color ? { color: v.color } : {}),
                  },
                  isActive: true,
                })),
              },
            }
          : {}),
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        images: { orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }] },
        variants: { orderBy: { label: "asc" } },
      },
    });

    await logAdminAction({
      actorId: admin.id,
      action: "PRODUCT_CREATE",
      entityType: "Product",
      entityId: product.id,
      metadata: { name: product.name, sku: product.sku, status: product.status },
    });

    revalidateCatalogProducts({
      slug: product.slug,
      categorySlug: product.category.slug,
      includeSitemap: true,
    });

    return NextResponse.json(serializeBigInt({ product }), { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Failed to create product";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
