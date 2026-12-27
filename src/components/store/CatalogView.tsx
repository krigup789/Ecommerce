import Link from "next/link";
import { ProductCard } from "@/components/store/ProductCard";
import type { StoreProductCard } from "@/lib/types";

interface FilterOption {
  slug: string;
  name: string;
}

function buildUrl(
  basePath: string,
  params: Record<string, string | number | undefined>
) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== 1) {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function CatalogView({
  title,
  eyebrow,
  description,
  products,
  total,
  page = 1,
  totalPages = 1,
  activeSort,
  activeBrand,
  activeCategory,
  activeQuery,
  minPrice,
  maxPrice,
  brands,
  categories,
  basePath,
}: {
  title: string;
  eyebrow?: string;
  description?: string;
  products: StoreProductCard[];
  total?: number;
  page?: number;
  totalPages?: number;
  activeSort?: string;
  activeBrand?: string;
  activeCategory?: string;
  activeQuery?: string;
  minPrice?: number;
  maxPrice?: number;
  brands?: FilterOption[];
  categories?: FilterOption[];
  basePath: string;
}) {
  const itemCount = total ?? products.length;
  const currentParams = {
    q: activeQuery,
    sort: activeSort,
    brand: activeBrand,
    category: activeCategory,
    minPrice,
    maxPrice,
  };

  return (
    <div className="py-12 lg:py-16">
      <div className="luxury-container">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#e5ded2] mb-6">
          <div>
            {eyebrow && (
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#c5a25d] mb-2">
                {eyebrow}
              </p>
            )}
            <h1 className="font-serif text-[36px] lg:text-[48px] font-semibold text-[#0e0e10]">
              {title}
            </h1>
            {description && (
              <p className="mt-2 text-[14px] text-[#6b655c] max-w-2xl">
                {description}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[12px]">
            <span className="text-[#6b655c]">{itemCount} items</span>
            <div className="flex items-center gap-1.5 border border-[#d6ccbc] rounded-full p-1 bg-white">
              {[
                { label: "Newest", val: "" },
                { label: "Price ↑", val: "price-asc" },
                { label: "Price ↓", val: "price-desc" },
              ].map((s) => (
                <Link
                  key={s.label}
                  href={buildUrl(basePath, { ...currentParams, sort: s.val || undefined, page: 1 })}
                  className={`px-3 py-1 rounded-full font-medium transition ${
                    (activeSort ?? "") === s.val
                      ? "bg-[#0e0e10] text-[#fbf9f5]"
                      : "text-[#2a2a2e] hover:bg-[#f4efe6]"
                  }`}
                >
                  {s.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Optional Server-Side Filters (Category / Brand / Price Range) */}
        {(categories?.length || brands?.length) && (
          <div className="mb-8 flex flex-wrap items-center gap-2 text-[12px]">
            {categories && categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 mr-2">
                <Link
                  href={buildUrl(basePath, { ...currentParams, category: undefined, page: 1 })}
                  className={`rounded-full px-3 py-1 border transition ${
                    !activeCategory
                      ? "border-[#0e0e10] bg-[#0e0e10] text-white"
                      : "border-[#d6ccbc] bg-white text-[#2a2a2e] hover:border-[#0e0e10]"
                  }`}
                >
                  All
                </Link>
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={buildUrl(basePath, { ...currentParams, category: cat.slug, page: 1 })}
                    className={`rounded-full px-3 py-1 border transition ${
                      activeCategory === cat.slug
                        ? "border-[#0e0e10] bg-[#0e0e10] text-white"
                        : "border-[#d6ccbc] bg-white text-[#2a2a2e] hover:border-[#0e0e10]"
                    }`}
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}

            {brands && brands.length > 0 && (
              <form action={basePath} method="get" className="flex flex-wrap items-center gap-2 ml-auto">
                {activeSort && <input type="hidden" name="sort" value={activeSort} />}
                {activeCategory && <input type="hidden" name="category" value={activeCategory} />}
                {activeQuery && <input type="hidden" name="q" value={activeQuery} />}
                <select
                  name="brand"
                  defaultValue={activeBrand ?? ""}
                  aria-label="Filter by brand"
                  className="rounded-full border border-[#d6ccbc] bg-white px-3 py-1.5 text-[12px] outline-none focus:border-[#c5a25d]"
                >
                  <option value="">All Brands</option>
                  {brands.map((b) => (
                    <option key={b.slug} value={b.slug}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  name="minPrice"
                  min={0}
                  defaultValue={minPrice ?? ""}
                  placeholder="Min ₹"
                  aria-label="Minimum price"
                  className="w-24 rounded-full border border-[#d6ccbc] bg-white px-3 py-1.5 text-[12px] outline-none focus:border-[#c5a25d]"
                />
                <input
                  type="number"
                  name="maxPrice"
                  min={0}
                  defaultValue={maxPrice ?? ""}
                  placeholder="Max ₹"
                  aria-label="Maximum price"
                  className="w-24 rounded-full border border-[#d6ccbc] bg-white px-3 py-1.5 text-[12px] outline-none focus:border-[#c5a25d]"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#0e0e10] px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white hover:bg-[#2a2a2e] transition cursor-pointer"
                >
                  Apply
                </button>
                {(activeBrand || activeCategory || minPrice !== undefined || maxPrice !== undefined) && (
                  <Link
                    href={activeQuery ? `${basePath}?q=${encodeURIComponent(activeQuery)}` : basePath}
                    className="text-[11px] underline text-[#6b655c] hover:text-[#0e0e10]"
                  >
                    Clear
                  </Link>
                )}
              </form>
            )}
          </div>
        )}

        {products.length > 0 ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
              {products.map((p, idx) => (
                <ProductCard key={p.id} product={p} priority={idx < 4} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-12 flex items-center justify-center gap-2 text-[13px]"
              >
                <Link
                  href={buildUrl(basePath, { ...currentParams, page: Math.max(1, page - 1) })}
                  aria-disabled={page <= 1}
                  className={`rounded-full border px-4 py-2 transition ${
                    page <= 1
                      ? "pointer-events-none border-[#e5ded2] text-[#a8a095]"
                      : "border-[#d6ccbc] bg-white text-[#0e0e10] hover:border-[#0e0e10]"
                  }`}
                >
                  Previous
                </Link>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                  <Link
                    key={pNum}
                    href={buildUrl(basePath, { ...currentParams, page: pNum })}
                    aria-current={pNum === page ? "page" : undefined}
                    className={`h-9 w-9 flex items-center justify-center rounded-full border transition ${
                      pNum === page
                        ? "border-[#0e0e10] bg-[#0e0e10] text-white"
                        : "border-[#d6ccbc] bg-white text-[#0e0e10] hover:border-[#0e0e10]"
                    }`}
                  >
                    {pNum}
                  </Link>
                ))}
                <Link
                  href={buildUrl(basePath, { ...currentParams, page: Math.min(totalPages, page + 1) })}
                  aria-disabled={page >= totalPages}
                  className={`rounded-full border px-4 py-2 transition ${
                    page >= totalPages
                      ? "pointer-events-none border-[#e5ded2] text-[#a8a095]"
                      : "border-[#d6ccbc] bg-white text-[#0e0e10] hover:border-[#0e0e10]"
                  }`}
                >
                  Next
                </Link>
              </nav>
            )}
          </>
        ) : (
          <div className="rounded-2xl border border-[#e5ded2] bg-white p-12 text-center">
            <p className="font-serif text-[24px] text-[#0e0e10]">
              No products found
            </p>
            <p className="mt-2 text-[13px] text-[#6b655c]">
              Try adjusting your filters or browse our full collection.
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex rounded-full bg-[#0e0e10] px-7 py-2.5 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5]"
            >
              Browse All
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
