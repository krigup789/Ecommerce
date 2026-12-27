import { NextResponse } from "next/server";
import { prisma, serializeBigInt } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { logAdminAction } from "@/lib/auth/audit";
import { revalidateCatalogProducts } from "@/lib/cache";
import { rupeesToPaise } from "@/lib/format";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await req.json();

    const data: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) data.name = body.name.trim();
    if (typeof body.sku === "string" && body.sku.trim()) data.sku = body.sku.trim();
    if (typeof body.shortDescription === "string") data.shortDescription = body.shortDescription.trim();
    if (typeof body.description === "string" && body.description.trim()) data.description = body.description.trim();
    if (typeof body.categoryId === "string" && body.categoryId) data.categoryId = body.categoryId;
    if (body.subcategoryId !== undefined) data.subcategoryId = body.subcategoryId || null;
    if (typeof body.brandId === "string" && body.brandId) data.brandId = body.brandId;
    if (typeof body.status === "string") data.status = body.status;
    if (typeof body.stockQuantity === "number") data.stockQuantity = body.stockQuantity;
    if (typeof body.isFeatured === "boolean") data.isFeatured = body.isFeatured;
    if (typeof body.isBestSeller === "boolean") data.isBestSeller = body.isBestSeller;
    if (typeof body.isNewArrival === "boolean") data.isNewArrival = body.isNewArrival;
    if (typeof body.sellingPriceRupees === "number" && body.sellingPriceRupees > 0) {
      data.sellingPrice = rupeesToPaise(body.sellingPriceRupees);
    }
    if (typeof body.originalPriceRupees === "number" && body.originalPriceRupees > 0) {
      data.originalPrice = rupeesToPaise(body.originalPriceRupees);
    }

    const updated = await prisma.$transaction(
      async (tx) => {
        const product = await tx.product.update({
          where: { id },
          data,
        });

        // Sync multiple product images if provided
        if (Array.isArray(body.imageUrls)) {
          const urls = (body.imageUrls as string[]).map((u) => u.trim()).filter(Boolean);
          await tx.productImage.deleteMany({ where: { productId: id } });
          if (urls.length > 0) {
            await tx.productImage.createMany({
              data: urls.map((url, idx) => ({
                productId: id,
                url,
                altText: product.name,
                isPrimary: idx === 0,
                displayOrder: idx,
              })),
            });
          }
        }

        // Sync variants if provided
        if (Array.isArray(body.variants)) {
          const incoming = body.variants as Array<{
            id?: string;
            label: string;
            sku: string;
            sellingPriceRupees: number;
            originalPriceRupees: number;
            stockQuantity: number;
            color?: string;
            size?: string;
          }>;
          const keepIds = incoming.map((v) => v.id).filter((v): v is string => Boolean(v));
          await tx.productVariant.deleteMany({
            where: { productId: id, ...(keepIds.length > 0 ? { id: { notIn: keepIds } } : {}) },
          });
          for (const v of incoming) {
            const payload = {
              label: v.label.trim(),
              sku: v.sku.trim(),
              sellingPrice: rupeesToPaise(Number(v.sellingPriceRupees) || 0),
              originalPrice: rupeesToPaise(Number(v.originalPriceRupees) || Number(v.sellingPriceRupees) || 0),
              stockQuantity: Math.max(0, Math.floor(Number(v.stockQuantity) || 0)),
              attributes: {
                ...(v.size ? { size: v.size } : {}),
                ...(v.color ? { color: v.color } : {}),
              },
              isActive: true,
            };
            if (v.id) {
              await tx.productVariant.update({ where: { id: v.id }, data: payload });
            } else {
              await tx.productVariant.create({ data: { productId: id, ...payload } });
            }
          }
        }

        return tx.product.findUniqueOrThrow({
          where: { id },
          include: {
            category: { select: { id: true, name: true, slug: true } },
            subcategory: { select: { id: true, name: true, slug: true } },
            brand: { select: { id: true, name: true, slug: true } },
            images: { orderBy: [{ isPrimary: "desc" }, { displayOrder: "asc" }] },
            variants: { orderBy: { label: "asc" } },
          },
        });
      },
      { maxWait: 10000, timeout: 30000 }
    );

    await logAdminAction({
      actorId: admin.id,
      action: "PRODUCT_UPDATE",
      entityType: "Product",
      entityId: id,
      metadata: { fields: Object.keys(data) },
    });

    revalidateCatalogProducts({
      slug: updated.slug,
      categorySlug: updated.category.slug,
      includeSitemap: true,
    });

    return NextResponse.json(serializeBigInt({ product: updated }));
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : "Failed to update product";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const deleted = await prisma.product.delete({
      where: { id },
      select: { slug: true, category: { select: { slug: true } } },
    });

    await logAdminAction({
      actorId: admin.id,
      action: "PRODUCT_DELETE",
      entityType: "Product",
      entityId: id,
    });

    revalidateCatalogProducts({
      slug: deleted.slug,
      categorySlug: deleted.category.slug,
      includeSitemap: true,
    });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to delete product" }, { status: 400 });
  }
}
