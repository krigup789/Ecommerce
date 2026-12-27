import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/guards";
import { prisma, serializeBigInt } from "@/lib/prisma";
import { getFormattedCart } from "@/lib/data/cart";
import { getFormattedWishlist } from "@/lib/data/wishlist";
import {
  AccountClient,
  type AccountAddress,
  type AccountCustomDesign,
  type AccountOrder,
} from "@/components/account/AccountClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Account",
  description: "Manage your Maison Aurele profile, orders, wishlist, and bag.",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?returnTo=%2Faccount");

  const [addresses, orders, wishlistItems, formattedCart, customDesigns] =
    await Promise.all([
      prisma.address.findMany({
        where: { userId: user.id },
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
        select: {
          id: true,
          fullName: true,
          phone: true,
          line1: true,
          line2: true,
          city: true,
          state: true,
          pinCode: true,
          country: true,
          isDefault: true,
        },
      }),
      prisma.order.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 30,
        select: {
          id: true,
          orderNumber: true,
          orderStatus: true,
          paymentStatus: true,
          subtotalPaise: true,
          discountPaise: true,
          shippingPaise: true,
          totalPaise: true,
          trackingNumber: true,
          shippingCarrier: true,
          cancelledAt: true,
          cancellationReason: true,
          cancelledBy: true,
          returnStatus: true,
          returnReason: true,
          returnRequestedAt: true,
          returnResolvedAt: true,
          returnAdminNotes: true,
          refundConfirmedAt: true,
          refundReference: true,
          shippingAddress: true,
          createdAt: true,
          items: {
            select: {
              id: true,
              productId: true,
              variantId: true,
              productName: true,
              brandName: true,
              variantLabel: true,
              sku: true,
              imageUrl: true,
              unitPricePaise: true,
              quantity: true,
              lineTotalPaise: true,
              product: {
                select: {
                  id: true,
                  slug: true,
                  status: true,
                  name: true,
                  stockQuantity: true,
                },
              },
            },
          },
          payments: {
            orderBy: { createdAt: "desc" },
            select: {
              id: true,
              provider: true,
              status: true,
              amountPaise: true,
              providerReference: true,
              createdAt: true,
            },
          },
        },
      }),
      getFormattedWishlist(user.id),
      getFormattedCart(user.id),
      prisma.customDesignRequest.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          sneakerModel: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

  const initialCustomDesigns: AccountCustomDesign[] = customDesigns.map((r) => ({
    id: r.id,
    sneakerModel: r.sneakerModel,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <AccountClient
      initialProfile={user}
      initialAddresses={addresses as unknown as AccountAddress[]}
      initialOrders={serializeBigInt(orders) as unknown as AccountOrder[]}
      initialWishlist={wishlistItems}
      initialCart={formattedCart}
      initialCustomDesigns={initialCustomDesigns}
    />
  );
}
