import { SignIn } from "@clerk/nextjs";

export default function AdminLoginPage() {
  return (
    <div className="py-16 luxury-container flex flex-col items-center justify-center">
      <div className="text-center mb-6">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#c5a25d]">
          Maison Aurele Operations
        </p>
        <h1 className="font-serif text-[32px] font-semibold text-[#0e0e10]">
          Admin Sign In
        </h1>
        <p className="text-[13px] text-[#6b655c] mt-1">
          Administrator role is verified server-side.
        </p>
      </div>
      <SignIn
        routing="hash"
        forceRedirectUrl="/admin"
      />
    </div>
  );
}
