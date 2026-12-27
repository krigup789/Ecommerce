"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

export function AnnouncementBar({ announcements }: { announcements: string[] }) {
  const items =
    announcements.length > 0
      ? announcements
      : ["Exclusive Luxury Collections — Crafted for Discerning Collectors"];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(
      () => setIndex((prev) => (prev + 1) % items.length),
      5000
    );
    return () => window.clearInterval(timer);
  }, [items.length]);

  return (
    <div className="bg-[#0e0e10] text-[#fbf9f5] text-[12px] border-b border-[#2a2a2e]">
      <div className="luxury-container flex h-[38px] items-center justify-between gap-4">
        <div className="flex flex-1 lg:flex-none lg:max-w-[600px] items-center justify-center lg:justify-start gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIndex((i) => (i - 1 + items.length) % items.length)}
            aria-label="Previous announcement"
            className="shrink-0 p-1 text-[#c5a25d] hover:text-white transition cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <p className="truncate text-center lg:text-left tracking-wide">
            {items[index]}
          </p>
          <button
            type="button"
            onClick={() => setIndex((i) => (i + 1) % items.length)}
            aria-label="Next announcement"
            className="shrink-0 p-1 text-[#c5a25d] hover:text-white transition cursor-pointer"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="hidden lg:flex items-center gap-6 text-[12px] text-[#eae2d3]">
          <Link href="/custom-design" className="hover:text-[#c5a25d] transition">
            Bespoke Studio
          </Link>
          <Link href="/account" prefetch={false} className="hover:text-[#c5a25d] transition">
            Track Order
          </Link>
          <span className="text-[#c5a25d] font-medium">India (INR ₹)</span>
        </div>
      </div>
    </div>
  );
}
