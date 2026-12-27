"use client";

import { useState } from "react";
import { toast } from "sonner";

export function CustomDesignForm() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    try {
      const formData = new FormData(e.currentTarget);
      const res = await fetch("/api/custom-designs", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Submission failed");
      setSubmitted(true);
      toast.success("Custom design request received!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="py-20 luxury-container max-w-xl text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#c5a25d] mb-2">
          Bespoke Studio
        </p>
        <h1 className="font-serif text-[38px] font-semibold text-[#0e0e10]">
          Request Received
        </h1>
        <p className="mt-3 text-[14px] text-[#6b655c]">
          Thank you for sharing your vision. Our studio concierge will review your brief and contact you shortly.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-[#e5ded2] bg-white p-6 sm:p-8 space-y-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[12px] font-semibold uppercase tracking-wider mb-1.5">
            Full Name
          </label>
          <input
            name="fullName"
            required
            className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold uppercase tracking-wider mb-1.5">
            Email
          </label>
          <input
            name="email"
            type="email"
            required
            className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold uppercase tracking-wider mb-1.5">
            Phone Number
          </label>
          <input
            name="phone"
            required
            className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold uppercase tracking-wider mb-1.5">
            Preferred Sneaker Model
          </label>
          <input
            name="sneakerModel"
            placeholder="e.g., Air Force 1 Low"
            required
            className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]"
          />
        </div>
        <div>
          <label className="block text-[12px] font-semibold uppercase tracking-wider mb-1.5">
            Shoe Size (UK)
          </label>
          <select
            name="shoeSize"
            required
            className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px] bg-white"
          >
            {["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11", "UK 12"].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[12px] font-semibold uppercase tracking-wider mb-1.5">
            Budget (INR)
          </label>
          <input
            name="budget"
            placeholder="e.g., ₹20,000 – ₹30,000"
            required
            className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]"
          />
        </div>
      </div>

      <div>
        <label className="block text-[12px] font-semibold uppercase tracking-wider mb-1.5">
          Design Theme
        </label>
        <input
          name="designTheme"
          placeholder="Anime, Automotive, Minimal Luxury, Heritage..."
          required
          className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]"
        />
      </div>

      <div>
        <label className="block text-[12px] font-semibold uppercase tracking-wider mb-1.5">
          Reference Image (Optional, JPG/PNG/WebP, max 5MB)
        </label>
        <input
          name="referenceImage"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="w-full text-[13px]"
        />
      </div>

      <div>
        <label className="block text-[12px] font-semibold uppercase tracking-wider mb-1.5">
          Additional Requirements
        </label>
        <textarea
          name="requirements"
          rows={4}
          className="w-full rounded-lg border border-[#d6ccbc] px-4 py-2.5 text-[14px]"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-[#0e0e10] py-3.5 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#2a2a2e] disabled:opacity-60 transition cursor-pointer"
      >
        {loading ? "Submitting..." : "Submit Custom Design Request"}
      </button>
    </form>
  );
}
