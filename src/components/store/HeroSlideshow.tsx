"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

export interface HeroBannerItem {
  id: string;
  eyebrow?: string | null;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
  secondaryLabel?: string | null;
  secondaryHref?: string | null;
}

export function HeroSlideshow({ banners }: { banners: HeroBannerItem[] }) {
  const [slide, setSlide] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlide((s) => {
        const next = (s + 1) % banners.length;
        setVisited((prev) => (prev.has(next) ? prev : new Set(prev).add(next)));
        return next;
      });
    }, 7000);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const goTo = (idx: number) => {
    setSlide(idx);
    setVisited((prev) => (prev.has(idx) ? prev : new Set(prev).add(idx)));
  };

  if (banners.length === 0) return null;

  return (
    <section>
      <div>
        <div className="group relative h-[520px] sm:h-[620px] lg:h-[580px] w-full overflow-hidden bg-[#0e0e10]">
          {banners.map((b, idx) => {
            const shouldMountImage = idx === 0 || visited.has(idx);
            return (
              <div
                key={b.id}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  idx === slide
                    ? "opacity-100 z-10"
                    : "opacity-0 z-0 pointer-events-none"
                }`}
              >
                {shouldMountImage && (
                  <>
                    {b.mobileImageUrl ? (
                      <>
                        <Image
                          src={b.mobileImageUrl}
                          alt={b.title}
                          fill
                          priority={idx === 0}
                          sizes="100vw"
                          className="object-cover sm:hidden"
                        />
                        <Image
                          src={b.imageUrl}
                          alt={b.title}
                          fill
                          priority={idx === 0}
                          sizes="(max-width: 1400px) 100vw, 1400px"
                          className="object-cover hidden sm:block"
                        />
                      </>
                    ) : (
                      <Image
                        src={b.imageUrl}
                        alt={b.title}
                        fill
                        priority={idx === 0}
                        sizes="(max-width: 1400px) 100vw, 1400px"
                        className="object-cover"
                      />
                    )}
                  </>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e10]/85 via-[#0e0e10]/35 to-transparent" />
                <div className="absolute inset-0 flex flex-col justify-end items-start p-6 sm:p-12 lg:p-16 text-[#fbf9f5] max-w-2xl">
                  {b.eyebrow && (
                    <p className="text-[12px] sm:text-[13px] font-medium uppercase tracking-[0.2em] text-[#c5a25d] mb-3">
                      {b.eyebrow}
                    </p>
                  )}
                  {idx === 0 ? (
                    <h1 className="font-serif text-[38px] sm:text-[54px] lg:text-[68px] font-semibold leading-[1.03] tracking-[-0.01em] mb-4">
                      {b.title}
                    </h1>
                  ) : (
                    <h2 className="font-serif text-[38px] sm:text-[54px] lg:text-[68px] font-semibold leading-[1.03] tracking-[-0.01em] mb-4">
                      {b.title}
                    </h2>
                  )}
                  {b.subtitle && (
                    <p className="text-[14px] sm:text-[16px] text-[#eae2d3] leading-relaxed mb-7 max-w-lg">
                      {b.subtitle}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-3">
                    {b.ctaLabel && (
                      <Link
                        href={b.ctaHref ?? "/shop"}
                        className="inline-flex items-center justify-center rounded-full bg-[#c5a25d] px-8 py-3.5 text-[13px] font-semibold uppercase tracking-wider text-[#0e0e10] hover:bg-[#d9be83] transition"
                      >
                        {b.ctaLabel}
                      </Link>
                    )}
                    {b.secondaryLabel && (
                      <Link
                        href={b.secondaryHref ?? "/sneakers"}
                        className="inline-flex items-center justify-center rounded-full border border-[#fbf9f5]/60 px-7 py-3.5 text-[13px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#fbf9f5] hover:text-[#0e0e10] transition"
                      >
                        {b.secondaryLabel}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {banners.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => goTo((slide - 1 + banners.length) % banners.length)}
                aria-label="Previous slide"
                className="hidden sm:flex absolute left-5 top-1/2 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full bg-[#0e0e10]/70 text-[#fbf9f5] border border-[#c5a25d]/40 opacity-0 group-hover:opacity-100 hover:bg-[#c5a25d] hover:text-[#0e0e10] transition cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => goTo((slide + 1) % banners.length)}
                aria-label="Next slide"
                className="hidden sm:flex absolute right-5 top-1/2 -translate-y-1/2 z-20 h-11 w-11 items-center justify-center rounded-full bg-[#0e0e10]/70 text-[#fbf9f5] border border-[#c5a25d]/40 opacity-0 group-hover:opacity-100 hover:bg-[#c5a25d] hover:text-[#0e0e10] transition cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <div className="absolute bottom-6 right-6 z-20 flex items-center gap-2">
                {banners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => goTo(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === slide ? "w-7 bg-[#c5a25d]" : "w-2 bg-white/45"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
