import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { HeroSlideshow } from "@/components/store/HeroSlideshow";
import { ProductCard } from "@/components/store/ProductCard";
import { NewsletterSection } from "@/components/store/NewsletterSection";
import {
  getCollectionsSafe,
  getFeaturedBrandsSafe,
  getHeroBannersSafe,
  getProductCardsSafe,
  getSiteSettingsSafe,
} from "@/lib/data/catalog";
import ReviewSection, {
  CustomerReview,
} from "@/components/reviews/ReviewSection";

// ISR: Statically prerender and revalidate every 5 minutes (also invalidated immediately on admin/order changes)
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Maison Aurele — Luxury Custom Sneakers, Perfumes & Watches",
  description:
    "Discover bespoke hand-painted sneakers, rare niche extraits, and fine Swiss watches at Maison Aurele. Insured delivery across India.",
  alternates: { canonical: "/" },
};

const CATEGORY_CARDS = [
  {
    title: "Luxury Sneakers",
    slug: "/sneakers",
    description: "Bespoke hand-painted silhouettes & limited collector editions.",
    image:
      "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Luxury Perfumes",
    slug: "/perfumes",
    description: "Rare niche extraits, oud reserves, and haute parfumerie.",
    image:
      "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=80",
  },
  {
    title: "Luxury Watches",
    slug: "/watches",
    description: "Swiss automatics, chronographs, and heritage timepieces.",
    image:
      "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80",
  },
];

export default async function HomePage() {
  const [settings, banners, bestSellers, perfumes, watches, newArrivals, collections, brands] =
    await Promise.all([
      getSiteSettingsSafe(),
      getHeroBannersSafe(),
      getProductCardsSafe({ bestSellers: true, take: 8 }),
      getProductCardsSafe({ categorySlug: "perfumes", take: 4 }),
      getProductCardsSafe({ categorySlug: "watches", take: 4 }),
      getProductCardsSafe({ newArrivals: true, take: 4 }),
      getCollectionsSafe(6),
      getFeaturedBrandsSafe(),
    ]);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: settings.siteName,
        url: baseUrl,
        email: settings.contactEmail,
        telephone: settings.contactPhone,
        address: {
          "@type": "PostalAddress",
          streetAddress: settings.businessAddress,
          addressCountry: "IN",
        },
      },
      {
        "@type": "WebSite",
        name: settings.siteName,
        url: baseUrl,
        potentialAction: {
          "@type": "SearchAction",
          target: `${baseUrl}/search?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <div>
      {/* <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      /> */}

      {/* 1. Hero Slider */}
      <HeroSlideshow banners={banners} />

      {/* Marquee Ticker */}
      <div className="bg-[#0e0e10] text-[#c5a25d] py-3 overflow-hidden border-y border-[#2a2a2e]">
        <div className="animate-marquee text-[11px] font-semibold uppercase tracking-[0.22em] whitespace-nowrap">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="mx-8">
              Bespoke Hand-Painted Sneakers ✦ Rare Niche Fragrances ✦ Fine Swiss Horology ✦ Insured Pan-India Delivery
            </span>
          ))}
        </div>
      </div>

      {/* 2. Best Sellers */}
      <section className="py-14 lg:py-20">
        <div className="luxury-container">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#c5a25d] mb-2">
              Signature Selection
            </p>
            <h2 className="font-serif text-[32px] lg:text-[42px] font-semibold text-[#0e0e10]">
              Best Sellers
            </h2>
          </div>
          {bestSellers.length > 0 ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
              {bestSellers.map((p, idx) => (
                <ProductCard key={p.id} product={p} priority={idx < 4} />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#e5ded2] bg-white p-10 text-center">
              <p className="font-serif text-[22px] text-[#0e0e10]">
                Catalog Ready to Connect
              </p>
              <p className="mt-2 text-[13px] text-[#6b655c] max-w-md mx-auto">
                Add your Supabase credentials to <code>.env.local</code>, run migrations, and run <code>npm run db:seed</code> to populate 36 demonstration luxury products.
              </p>
            </div>
          )}
          <div className="mt-10 text-center">
            <Link
              href="/best-sellers"
              className="inline-flex rounded-full bg-[#0e0e10] px-9 py-3 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#2a2a2e] transition"
            >
              Load More
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Shop by Category */}
      <section className="py-12 lg:py-16 bg-[#eae2d3]/50 border-y border-[#e5ded2]">
        <div className="luxury-container">
          <div className="text-center mb-10">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#6b655c] mb-2">
              Three Pillars of Craft
            </p>
            <h2 className="font-serif text-[32px] lg:text-[42px] font-semibold text-[#0e0e10]">
              Shop by Category
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CATEGORY_CARDS.map((c) => (
              <Link
                key={c.slug}
                href={c.slug}
                className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#0e0e10]"
              >
                <Image
                  src={c.image}
                  alt={c.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105 opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e10]/90 via-[#0e0e10]/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-7 text-[#fbf9f5]">
                  <h3 className="font-serif text-[28px] font-semibold">{c.title}</h3>
                  <p className="mt-1.5 text-[13px] text-[#eae2d3]">{c.description}</p>
                  <span className="mt-4 inline-block text-[11px] font-semibold uppercase tracking-[0.18em] text-[#c5a25d] border-b border-[#c5a25d] pb-0.5">
                    Explore Collection →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Shop by Collection */}
      {collections.length > 0 && (
        <section className="py-14 lg:py-18">
          <div className="luxury-container">
            <div className="text-center mb-10">
              <h2 className="font-serif text-[32px] lg:text-[40px] font-semibold text-[#0e0e10]">
                Shop by Collection
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {collections.map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className="group text-center"
                >
                  <div className="relative aspect-square overflow-hidden rounded-xl bg-[#f4efe6] border border-[#e5ded2]">
                    {col.imageUrl && (
                      <Image
                        src={col.imageUrl}
                        alt={col.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <p className="mt-2.5 text-[13px] font-medium text-[#0e0e10] group-hover:text-[#c5a25d] transition">
                    {col.name}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Custom Sneaker Design CTA */}
      <section className="py-16 bg-[#0e0e10] text-[#fbf9f5]">
        <div className="luxury-container grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="relative overflow-hidden rounded-2xl border border-[#2a2a2e] h-[380px]">
            <Image
              src="https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=1000&q=80"
              alt="Bespoke custom sneaker studio"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <div className="max-w-lg">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#c5a25d] mb-3">
              Bespoke Footwear Studio
            </p>
            <h2 className="font-serif text-[36px] lg:text-[48px] font-semibold leading-tight">
              Create Your Own Design
            </h2>
            <p className="mt-4 text-[15px] text-[#eae2d3] leading-relaxed">
              Bring your unique sneaker vision to life. Share your silhouette, size, theme, budget, and reference images directly with our studio artists.
            </p>
            <Link
              href="/custom-design"
              className="mt-7 inline-flex rounded-full bg-[#c5a25d] px-9 py-3.5 text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] hover:bg-[#d9be83] transition"
            >
              Request Custom Design
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Luxury Perfume Showcase */}
      {perfumes.length > 0 && (
        <section className="py-14 lg:py-20">
          <div className="luxury-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#c5a25d] mb-1">
                  Haute Parfumerie · Demo Data
                </p>
                <h2 className="font-serif text-[32px] lg:text-[42px] font-semibold text-[#0e0e10]">
                  Luxury Perfume Collection
                </h2>
              </div>
              <Link
                href="/perfumes"
                className="text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] border-b border-[#0e0e10] pb-1 hover:text-[#c5a25d] hover:border-[#c5a25d] transition"
              >
                View All Perfumes →
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
              {perfumes.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Luxury Watch Showcase */}
      {watches.length > 0 && (
        <section className="py-14 lg:py-20 bg-[#f4efe6]/60 border-y border-[#e5ded2]">
          <div className="luxury-container">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#c5a25d] mb-1">
                  Fine Horology · Demo Data
                </p>
                <h2 className="font-serif text-[32px] lg:text-[42px] font-semibold text-[#0e0e10]">
                  Luxury Watch Collection
                </h2>
              </div>
              <Link
                href="/watches"
                className="text-[12px] font-semibold uppercase tracking-wider text-[#0e0e10] border-b border-[#0e0e10] pb-1 hover:text-[#c5a25d] hover:border-[#c5a25d] transition"
              >
                View All Watches →
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
              {watches.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. New Arrivals */}
      {newArrivals.length > 0 && (
        <section className="py-14 lg:py-20">
          <div className="luxury-container">
            <div className="text-center mb-10">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#c5a25d] mb-2">
                Fresh Releases
              </p>
              <h2 className="font-serif text-[32px] lg:text-[40px] font-semibold text-[#0e0e10]">
                New Arrivals
              </h2>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-8 lg:gap-x-6">
              {newArrivals.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}
      <ReviewSection />

      {/* 9. Featured Brands */}
      {brands.length > 0 && (
        <section className="py-12 border-t border-[#e5ded2]">
          <div className="luxury-container">
            <p className="text-center text-[11px] uppercase tracking-[0.24em] text-[#6b655c] mb-6">
              Curated Houses & Brands
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
              {brands.slice(0, 10).map((b) => (
                <span
                  key={b.id}
                  className="font-serif text-[20px] text-[#2a2a2e]/80 tracking-wide"
                >
                  {b.name}
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 12. Newsletter */}
      <NewsletterSection />
    </div>
  );
}
