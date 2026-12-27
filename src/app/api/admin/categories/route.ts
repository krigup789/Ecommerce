import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { logAdminAction } from "@/lib/auth/audit";
import { revalidateCatalogCategories } from "@/lib/cache";
import { slugify } from "@/lib/utils";
import { z } from "zod";

const categorySchema = z.object({
  type: z.enum(["category", "subcategory"]).default("category"),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional(),
  categoryId: z.string().uuid().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const [categories, brands] = await Promise.all([
      prisma.category.findMany({
        include: { subcategories: { orderBy: { name: "asc" } } },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      }),
      prisma.brand.findMany({ orderBy: { name: "asc" } }),
    ]);
    return NextResponse.json({ categories, brands });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load categories" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid category data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { type, name, description, categoryId } = parsed.data;
    const baseSlug = slugify(name);
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    if (type === "subcategory") {
      if (!categoryId) {
        return NextResponse.json({ error: "Parent category is required" }, { status: 400 });
      }
      const subcategory = await prisma.subcategory.create({
        data: { name, slug, description, categoryId, isActive: true },
      });
      await logAdminAction({
        actorId: admin.id,
        action: "SUBCATEGORY_CREATE",
        entityType: "Subcategory",
        entityId: subcategory.id,
        metadata: { name, categoryId },
      });
      revalidateCatalogCategories();
      return NextResponse.json({ subcategory }, { status: 201 });
    }

    const category = await prisma.category.create({
      data: { name, slug, description, isActive: true },
      include: { subcategories: true },
    });
    await logAdminAction({
      actorId: admin.id,
      action: "CATEGORY_CREATE",
      entityType: "Category",
      entityId: category.id,
      metadata: { name },
    });
    revalidateCatalogCategories();
    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to create category" }, { status: 400 });
  }
}
