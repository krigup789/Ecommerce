
"use client";

import { useRef } from "react";

export interface CustomerReview {
  id: string;
  name: string;
  comment: string;
  rating: number;
  productName?: string;
  productImage?: string;
  verified?: boolean;
}

interface ReviewSectionProps {
  reviews?: CustomerReview[];
  averageRating?: number;
  totalReviews?: number;
  title?: string;
}

// ==========================================
// 10 CUSTOMER REVIEWS
// ==========================================

export const customerReviews: CustomerReview[] = [
  {
    id: "review-1",
    name: "Aarav Sharma",
    comment:
      "Absolutely loved the quality and design. The product looks even better in person. Premium feel and excellent finishing!",
    rating: 5,
    productName: "Premium Sneakers",
    verified: true,
  },
  {
    id: "review-2",
    name: "Ananya Mehta",
    comment:
      "Beautiful packaging and outstanding quality. Everything feels elegant and luxurious. Definitely shopping again!",
    rating: 5,
    productName: "Luxury Handbag",
    verified: true,
  },
  {
    id: "review-3",
    name: "Rohan Kapoor",
    comment:
      "The fit, comfort and overall design are impressive. Exactly what I was looking for. Highly recommended!",
    rating: 5,
    productName: "Classic Streetwear",
    verified: true,
  },
  {
    id: "review-4",
    name: "Priya Verma",
    comment:
      "Such a beautiful piece! The detailing is amazing, and the quality exceeded my expectations.",
    rating: 5,
    productName: "Premium Accessories",
    verified: true,
  },
  {
    id: "review-5",
    name: "Kabir Malhotra",
    comment:
      "Great product with a premium finish. The entire shopping experience was smooth and hassle-free.",
    rating: 5,
    productName: "Luxury Collection",
    verified: true,
  },
  {
    id: "review-6",
    name: "Ishita Khanna",
    comment:
      "I love the minimal yet stylish design. It looks elegant and is perfect for everyday use.",
    rating: 5,
    productName: "Everyday Essentials",
    verified: true,
  },
  {
    id: "review-7",
    name: "Devansh Singh",
    comment:
      "Really impressed with the craftsmanship. The product feels premium and looks exactly like the pictures.",
    rating: 5,
    productName: "Designer Sneakers",
    verified: true,
  },
  {
    id: "review-8",
    name: "Meera Arora",
    comment:
      "From packaging to product quality, everything was wonderful. The attention to detail is exceptional.",
    rating: 5,
    productName: "Luxury Fashion",
    verified: true,
  },
  {
    id: "review-9",
    name: "Vihaan Joshi",
    comment:
      "Stylish, comfortable and worth the purchase. I received several compliments after wearing it!",
    rating: 5,
    productName: "Premium Footwear",
    verified: true,
  },
  {
    id: "review-10",
    name: "Saanvi Gupta",
    comment:
      "A wonderful shopping experience. The product has a beautiful finish and truly gives a luxury feel.",
    rating: 5,
    productName: "Signature Collection",
    verified: true,
  },
];

// ==========================================
// REVIEW SECTION COMPONENT
// ==========================================

export default function ReviewSection({
  reviews = customerReviews,
  averageRating,
  totalReviews,
  title = "Customers are saying",
}: ReviewSectionProps) {
  const sliderRef = useRef<HTMLDivElement>(null);

  const calculatedAverage =
    reviews.length > 0
      ? reviews.reduce((sum, review) => sum + review.rating, 0) /
        reviews.length
      : 0;

  const displayRating = averageRating ?? calculatedAverage;
  const displayTotal = totalReviews ?? reviews.length;

  const scroll = (direction: "left" | "right") => {
    sliderRef.current?.scrollBy({
      left: direction === "left" ? -340 : 340,
      behavior: "smooth",
    });
  };

  if (!reviews.length) return null;

  return (
    <section className="w-full bg-white py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4">

        {/* HEADING */}
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-medium tracking-tight text-black md:text-4xl">
            {title}
          </h2>

          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="text-xl tracking-wide text-black">
              ★★★★★
            </span>

            <span className="text-sm text-black">
              {displayRating.toFixed(2)}
            </span>

            <span className="text-sm text-black">
              ★ ({displayTotal})
            </span>
          </div>
        </div>

        {/* REVIEW CAROUSEL */}
        <div className="relative">

          {/* LEFT ARROW */}
          <button
            type="button"
            onClick={() => scroll("left")}
            aria-label="Previous reviews"
            className="absolute -left-2 top-1/2 z-10 hidden -translate-y-1/2 text-4xl text-black transition hover:scale-110 md:block"
          >
            ‹
          </button>

          {/* REVIEW CARDS */}
          <div
            ref={sliderRef}
            className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-1 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {reviews.map((review) => (
              <article
                key={review.id}
                className="flex min-h-[440px] w-[270px] shrink-0 snap-start flex-col overflow-hidden rounded-lg bg-[#f8f8f8] text-center shadow-sm md:w-[260px]"
              >
                {/* REVIEW IMAGE OR TEXT */}
                {review.productImage ? (
                  <div className="h-[210px] w-full overflow-hidden bg-gray-100">
                    <img
                      src={review.productImage}
                      alt={review.productName || "Customer review"}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="flex flex-1 items-center justify-center px-6 py-8">
                    <p className="line-clamp-7 text-[16px] leading-[1.4] text-gray-900">
                      {review.comment}
                    </p>
                  </div>
                )}

                {/* REVIEW TEXT WHEN IMAGE EXISTS */}
                {review.productImage && (
                  <div className="px-5 py-5">
                    <p className="line-clamp-5 text-[15px] leading-relaxed text-gray-900">
                      {review.comment}
                    </p>
                  </div>
                )}

                {/* CUSTOMER DETAILS */}
                <div className="mt-auto px-4 pb-5 pt-3">

                  {/* STARS */}
                  <div
                    className="mb-3 text-3xl tracking-[2px] text-[#168577]"
                    aria-label={`${review.rating} out of 5 stars`}
                  >
                    {"★".repeat(
                      Math.max(0, Math.min(5, review.rating))
                    )}
                    <span className="text-gray-300">
                      {"★".repeat(
                        5 - Math.max(0, Math.min(5, review.rating))
                      )}
                    </span>
                  </div>

                  {/* CUSTOMER NAME */}
                  <div className="flex items-center justify-center gap-1">
                    <p className="font-semibold text-gray-950">
                      {review.name}
                    </p>

                    {review.verified && (
                      <span
                        title="Verified purchase"
                        className="flex h-4 w-4 items-center justify-center rounded-full bg-black text-[10px] text-white"
                      >
                        ✓
                      </span>
                    )}
                  </div>

                  {/* PRODUCT NAME */}
                  {review.productName && (
                    <p className="mt-3 line-clamp-1 text-sm text-gray-500">
                      {review.productName}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>

          {/* RIGHT ARROW */}
          <button
            type="button"
            onClick={() => scroll("right")}
            aria-label="Next reviews"
            className="absolute -right-2 top-1/2 z-10 hidden -translate-y-1/2 text-4xl text-black transition hover:scale-110 md:block"
          >
            ›
          </button>
        </div>
      </div>
    </section>
  );
}
