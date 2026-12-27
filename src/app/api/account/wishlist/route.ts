import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { AuthError, requireAuth } from "@/lib/auth/guards";
import { getFormattedWishlist } from "@/lib/data/wishlist";
import { wishlistAddSchema } from "@/lib/validators";

const uuidSchema = z.string().uuid("Invalid product ID");

export async function GET() {
  try {
    const user = await requireAuth();
    const items = await getFormattedWishlist(user.id);
    return NextResponse.json({ items });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to load wishlist" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = wishlistAddSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Valid productId is required" },
        { status: 400 }
      );
    }

    const { productId } = parsed.data;
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, status: true, name: true },
    });
    if (!product || product.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "Product is no longer available" },
        { status: 404 }
      );
    }

    const wishlist = await prisma.wishlist.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });

    const existing = await prisma.wishlistItem.findUnique({
      where: {
        wishlistId_productId: { wishlistId: wishlist.id, productId },
      },
      select: { id: true },
    });

    if (!existing) {
      await prisma.wishlistItem.create({
        data: { wishlistId: wishlist.id, productId },
      });
    }

    const items = await getFormattedWishlist(user.id);
    return NextResponse.json(
      {
        added: !existing,
        alreadyExists: Boolean(existing),
        items,
      },
      { status: existing ? 200 : 201 }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to update wishlist" }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");
    const parsed = uuidSchema.safeParse(productId);
    if (!parsed.success) {
      return NextResponse.json({ error: "Valid productId is required" }, { status: 400 });
    }

    const wishlist = await prisma.wishlist.findUnique({ where: { userId: user.id } });
    if (wishlist) {
      await prisma.wishlistItem.deleteMany({
        where: { wishlistId: wishlist.id, productId: parsed.data },
      });
    }

    const items = await getFormattedWishlist(user.id);
    return NextResponse.json({ removed: true, items });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to remove item" }, { status: 400 });
  }
}
