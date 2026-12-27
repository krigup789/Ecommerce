"use client";

import { useState } from "react";
import { toast } from "sonner";

export function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(true);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Subscription failed");
      toast.success(data.message ?? "Subscribed!");
      setEmail("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not subscribe");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-[#eae2d3] border-y border-[#e5ded2] py-14">
      <div className="luxury-container max-w-2xl text-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#6b655c] mb-2">
          Private Client List
        </p>
        <h2 className="font-serif text-[32px] sm:text-[40px] font-semibold text-[#0e0e10]">
          Early Access to Rare Drops
        </h2>
        <p className="mt-2 text-[14px] text-[#4a453e]">
          Receive invitations to limited-edition sneaker releases, private perfume reserves, and collector timepieces.
        </p>
        <form onSubmit={onSubmit} className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="flex-1 rounded-full border border-[#c9bfa9] bg-[#fbf9f5] px-5 py-3 text-[14px] text-[#0e0e10] outline-none focus:border-[#0e0e10]"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-[#0e0e10] px-8 py-3 text-[12px] font-semibold uppercase tracking-wider text-[#fbf9f5] hover:bg-[#2a2a2e] disabled:opacity-60 transition cursor-pointer"
          >
            {loading ? "Joining..." : "Subscribe"}
          </button>
        </form>
        <label className="mt-3 inline-flex items-center gap-2 text-[11px] text-[#6b655c] cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="accent-[#0e0e10]"
          />
          I consent to receive occasional updates and can unsubscribe anytime.
        </label>
      </div>
    </section>
  );
}
