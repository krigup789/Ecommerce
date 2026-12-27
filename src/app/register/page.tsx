import type { Metadata } from "next";
import Link from "next/link";
import { SignUp } from "@clerk/nextjs";
import { AuthActionBanner } from "@/components/store/AuthActionBanner";
import { safeInternalPath } from "@/lib/pending-action";

export const metadata: Metadata = {
  title: "Create Account",
  robots: { index: false, follow: false },
};

export default async function RegisterPage({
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
  const signInUrl = `/login?returnTo=${encodeURIComponent(returnTo)}${intentParam}`;

  return (
    <div className="py-16 luxury-container flex flex-col items-center justify-center">
      <div className="text-center mb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#c5a25d]">
          Client Portal
        </p>
        <h1 className="font-serif text-[32px] font-semibold text-[#0e0e10]">
          Create Account
        </h1>
      </div>
      <AuthActionBanner mode="register" returnTo={returnTo} />
      <SignUp
        routing="hash"
        signInUrl={signInUrl}
        forceRedirectUrl={returnTo}
      />
      <p className="mt-5 text-[12px] text-[#6b655c]">
        Already have an account?{" "}
        <Link href={signInUrl} className="font-semibold text-[#0e0e10] underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
