export interface ProductVariantAttributes {
  size?: string;
  color?: string;
  volume?: string;
  [key: string]: string | undefined;
}

export interface StoreProductVariant {
  id: string;
  label: string;
  sku: string;
  sellingPricePaise: string;
  originalPricePaise: string;
  stockQuantity: number;
  imageUrl?: string | null;
  attributes?: ProductVariantAttributes | null;
}

export interface StoreProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brandName: string;
  brandSlug: string;
  categoryName: string;
  categorySlug: string;
  shortDescription?: string | null;
  description: string;
  sellingPricePaise: string; // BigInt serialized as string
  originalPricePaise: string;
  stockQuantity: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isDemoData: boolean;
  shipsIn2Days: boolean;
  dispatchTime?: string | null;
  primaryImageUrl: string;
  secondaryImageUrl?: string | null;
  images: { id: string; url: string; altText?: string | null; isPrimary: boolean }[];
  variants: StoreProductVariant[];
  specs?: Record<string, string> | null;
}

export interface StoreProductCard {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brandName: string;
  brandSlug: string;
  categoryName: string;
  categorySlug: string;
  sellingPricePaise: string;
  originalPricePaise: string;
  stockQuantity: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isDemoData: boolean;
  shipsIn2Days: boolean;
  primaryImageUrl: string;
  secondaryImageUrl?: string | null;
  hasVariants: boolean;
}

export interface CatalogPageResult {
  items: StoreProductCard[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CartClientItem {
  id?: string; // Database CartItem ID when authenticated
  key: string; // `${productId}:${variantId ?? "base"}`
  productId: string;
  variantId?: string | null;
  slug: string;
  name: string;
  brandName: string;
  variantLabel?: string | null;
  imageUrl: string;
  unitPricePaise: string;
  quantity: number;
  maxStock: number;
  available?: boolean;
}

export interface WishlistClientItem {
  id: string; // WishlistItem ID
  productId: string;
  createdAt: string;
  product: {
    id: string;
    name: string;
    slug: string;
    sku: string;
    sellingPrice: string;
    originalPrice: string;
    stockQuantity: number;
    status: string;
    brand: { name: string };
    category?: { name: string; slug: string };
    images: { id?: string; url: string; altText?: string | null; isPrimary?: boolean }[];
    variants: {
      id: string;
      label: string;
      sku: string;
      sellingPrice: string;
      originalPrice: string;
      stockQuantity: number;
      imageUrl?: string | null;
      attributes?: ProductVariantAttributes | null;
      isActive?: boolean;
    }[];
  };
}

export type PendingAuthAction =
  | {
      type: "cart";
      productId: string;
      variantId: string | null;
      variantLabel?: string | null;
      size?: string | null;
      color?: string | null;
      quantity: number;
      productName: string;
      slug?: string;
      returnTo: string;
      createdAt: number;
    }
  | {
      type: "wishlist";
      productId: string;
      variantId?: string | null;
      variantLabel?: string | null;
      size?: string | null;
      color?: string | null;
      productName: string;
      slug?: string;
      returnTo: string;
      createdAt: number;
    };
