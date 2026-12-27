import { z } from "zod";

export const checkoutSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Valid email is required"),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{8,16}$/, "Valid phone number is required"),
  line1: z.string().trim().min(4, "Street address is required").max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, "City is required").max(100),
  state: z.string().trim().min(2, "State is required").max(100),
  pinCode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code"),
  country: z.string().trim().default("India"),
  couponCode: z.string().trim().max(40).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().nullable().optional(),
        quantity: z.number().int().min(1).max(10),
      })
    )
    .min(1, "Your cart is empty"),
});

export const customDesignSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().min(8).max(20),
  sneakerModel: z.string().trim().min(2).max(120),
  shoeSize: z.string().trim().min(1).max(20),
  designTheme: z.string().trim().min(2).max(120),
  budget: z.string().trim().min(2).max(60),
  requirements: z.string().trim().max(1500).optional(),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Consent is required to subscribe" }),
  }),
});

export const adminProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(180).optional(),
  sku: z.string().trim().min(2).max(64),
  categoryId: z.string().uuid(),
  brandId: z.string().uuid(),
  shortDescription: z.string().trim().max(300).optional(),
  description: z.string().trim().min(5).max(5000),
  sellingPriceRupees: z.coerce.number().positive(),
  originalPriceRupees: z.coerce.number().positive(),
  stockQuantity: z.coerce.number().int().min(0),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  isFeatured: z.boolean().optional(),
  isBestSeller: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  primaryImageUrl: z.string().url().optional(),
});

export const adminOrderUpdateSchema = z.object({
  orderStatus: z
    .enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"])
    .optional(),
  paymentStatus: z.enum(["PENDING", "PAID", "FAILED", "REFUNDED"]).optional(),
  returnStatus: z
    .enum([
      "RETURN_REQUESTED",
      "RETURN_APPROVED",
      "RETURN_REJECTED",
      "RETURN_PICKUP_SCHEDULED",
      "RETURNED",
      "REFUND_PENDING",
      "REFUNDED",
    ])
    .optional(),
  cancellationReason: z.string().trim().max(500).optional(),
  returnAdminNotes: z.string().trim().max(1000).optional(),
  refundReference: z.string().trim().max(120).optional(),
  restockReturnedItems: z.boolean().optional(),
  verificationNotes: z.string().trim().max(500).optional(),
  providerReference: z.string().trim().max(120).optional(),
  trackingNumber: z.string().trim().max(120).optional(),
  shippingCarrier: z.string().trim().max(100).optional(),
  internalNotes: z.string().trim().max(1000).optional(),
});

export const wishlistAddSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
});

export const cartAddSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  variantId: z.string().uuid("Invalid variant ID").nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export const cartPatchSchema = z.object({
  itemId: z.string().uuid("Invalid cart item ID"),
  quantity: z.coerce.number().int().min(0).max(10),
});

export const moveToCartSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  variantId: z.string().uuid("Invalid variant ID").nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
  removeFromWishlist: z.boolean().optional().default(true),
});
