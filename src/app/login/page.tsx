import type { Metadata } from "next";
import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { AuthActionBanner } from "@/components/store/AuthActionBanner";
import { safeInternalPath } from "@/lib/pending-action";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string; intent?: string }>;
}) {
  const params = await searchParams;
  const returnTo = safeInternalPath(params.returnTo, "/account");
  const intentParam =
    params.intent === "cart" || params.intent === "wishlist"
      ? `&intent=${params.intent}`
      : "";
  const signUpUrl = `/register?returnTo=${encodeURIComponent(returnTo)}${intentParam}`;

  return (
    <div className="py-16 luxury-container flex flex-col items-center justify-center">
      <div className="text-center mb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#c5a25d]">
          Client Portal
        </p>
        <h1 className="font-serif text-[32px] font-semibold text-[#0e0e10]">
          Sign In
        </h1>
      </div>
      <AuthActionBanner mode="login" returnTo={returnTo} />
      <SignIn
        routing="hash"
        signUpUrl={signUpUrl}
        forceRedirectUrl={returnTo}
      />
      <p className="mt-5 text-[12px] text-[#6b655c]">
        New to Maison Aurele?{" "}
        <Link href={signUpUrl} className="font-semibold text-[#0e0e10] underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
