import { NextResponse } from "next/server";
import { AuthError, requireAuth } from "@/lib/auth/guards";
import { getFormattedCart } from "@/lib/data/cart";
import { getFormattedWishlist } from "@/lib/data/wishlist";

export async function GET() {
  try {
    const user = await requireAuth();
    const [cartItems, wishlistItems] = await Promise.all([
      getFormattedCart(user.id),
      getFormattedWishlist(user.id),
    ]);
    return NextResponse.json(
      { cartItems, wishlistItems },
      {
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed to sync account state" }, { status: 500 });
  }
}
