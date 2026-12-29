import type { Metadata } from "next";
import type { Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Cormorant_Garamond, Instrument_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { StoreProvider } from "@/components/providers/StoreProvider";
// import { AnnouncementBar } from "@/components/store/AnnouncementBar";
import { Header } from "@/components/store/Header";
import { CartDrawerLazy } from "@/components/store/CartDrawerLazy";
import { Footer } from "@/components/store/Footer";
import { UserRole } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/guards";
import { getSiteSettingsSafe } from "@/lib/data/catalog";
import WhatsAppChat from "@/components/WhatsAppChat";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-instrument-sans",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-cormorant",
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "Maison Aurele — Luxury Custom Sneakers, Perfumes & Watches",
    template: "%s | Maison Aurele",
  },
  description:
    "Curated luxury boutique featuring bespoke hand-painted sneakers, rare niche perfumes, and fine watches with insured delivery across India. Prices in INR (₹).",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "Maison Aurele",
    title: "Maison Aurele — Luxury Custom Sneakers, Perfumes & Watches",
    description:
      "Curated luxury boutique featuring bespoke hand-painted sneakers, rare niche perfumes, and fine watches.",
    url: APP_URL,
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Maison Aurele — Luxury Custom Sneakers, Perfumes & Watches",
    description:
      "Bespoke hand-painted sneakers, rare niche perfumes, and fine watches curated for collectors.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, currentUser] = await Promise.all([
    getSiteSettingsSafe(),
    getCurrentUser(),
  ]);
  const isAdmin =
    currentUser?.role === UserRole.ADMIN && currentUser.isActive === true;
  const announcements = Array.isArray(settings.announcements)
    ? settings.announcements
    : [];

  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${cormorant.variable}`}
    >
      <body className="min-h-screen flex flex-col font-sans bg-[#fbf9f5] text-[#0e0e10]">
        <ClerkProvider>
          <StoreProvider>
            <WhatsAppChat />
            {/* <AnnouncementBar announcements={announcements} /> */}
            <Header siteName={settings.siteName} isAdmin={isAdmin} />
            <main className="flex-1">{children}</main>
            <Footer
              siteName={settings.siteName}
              contactEmail={settings.contactEmail}
              contactPhone={settings.contactPhone}
              businessAddress={settings.businessAddress}
              isAdmin={isAdmin}
            />
            <CartDrawerLazy />
            <Toaster position="bottom-right" richColors />
          </StoreProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
