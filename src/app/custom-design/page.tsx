import type { Metadata } from "next";
import { CustomDesignForm } from "@/components/store/CustomDesignForm";

export const metadata: Metadata = {
  title: "Bespoke Custom Sneaker Studio",
  description:
    "Commission one-of-a-kind hand-painted luxury sneakers with Maison Aurele artists. Share your silhouette, size, theme, and reference imagery.",
  alternates: { canonical: "/custom-design" },
  openGraph: {
    title: "Bespoke Custom Sneaker Studio | Maison Aurele",
    description:
      "Commission one-of-a-kind hand-painted luxury sneakers with Maison Aurele artists.",
    url: "/custom-design",
  },
};

export default function CustomDesignPage() {
  return (
    <div className="py-12 lg:py-16">
      <div className="luxury-container max-w-2xl">
        <div className="text-center mb-10">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#c5a25d] mb-2">
            Bespoke Footwear Studio
          </p>
          <h1 className="font-serif text-[36px] lg:text-[46px] font-semibold text-[#0e0e10]">
            Create Your Own Design
          </h1>
          <p className="mt-2 text-[14px] text-[#6b655c]">
            Bring your unique sneaker vision to life. Upload a reference image and tell us your silhouette, size, and theme.
          </p>
        </div>
        <CustomDesignForm />
      </div>
    </div>
  );
}
