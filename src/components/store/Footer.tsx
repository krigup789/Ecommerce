import Link from "next/link";

export function Footer({
  siteName,
  contactEmail,
  contactPhone,
  businessAddress,
  isAdmin = false,
}: {
  siteName: string;
  contactEmail: string;
  contactPhone: string;
  businessAddress: string;
  isAdmin?: boolean;
}) {
  return (
    <footer className="bg-[#0e0e10] text-[#eae2d3] pt-14 pb-24 lg:pb-10">
      <div className="luxury-container">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-[#2a2a2e]">
          <div className="md:col-span-1">
            <h3 className="font-serif text-[26px] font-semibold tracking-[0.08em] uppercase text-[#fbf9f5]">
              {siteName}
            </h3>
            <p className="mt-3 text-[13px] leading-relaxed text-[#a8a095]">
              Curated luxury lifestyle boutique offering bespoke custom sneakers, rare niche fragrances, and fine horology.
            </p>
            <p className="mt-3 text-[11px] uppercase tracking-wider text-[#c5a25d]">
              Payment Gateway: Pending · Order Requests Only
            </p>
          </div>

          <div>
            <h4 className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#c5a25d] mb-4">
              Categories
            </h4>
            <ul className="space-y-2.5 text-[13px]">
              <li><Link href="/sneakers" className="hover:text-white transition">Luxury Custom Sneakers</Link></li>
              <li><Link href="/perfumes" className="hover:text-white transition">Luxury Perfumes</Link></li>
              <li><Link href="/watches" className="hover:text-white transition">Luxury Watches</Link></li>
              <li><Link href="/best-sellers" className="hover:text-white transition">Best Sellers</Link></li>
              <li><Link href="/new-arrivals" className="hover:text-white transition">New Arrivals</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#c5a25d] mb-4">
              Client Services
            </h4>
            <ul className="space-y-2.5 text-[13px]">
              <li><Link href="/custom-design" className="hover:text-white transition">Request Custom Design</Link></li>
              <li><Link href="/account" prefetch={false} className="hover:text-white transition">My Account & Orders</Link></li>
              <li><Link href="/wishlist" className="hover:text-white transition">Wishlist</Link></li>
              {isAdmin && (
                <li><Link href="/admin" prefetch={false} className="hover:text-white transition">Admin Portal</Link></li>
              )}
            </ul>
          </div>

          <div>
            <h4 className="text-[12px] font-semibold uppercase tracking-[0.18em] text-[#c5a25d] mb-4">
              Concierge
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#a8a095]">
              <li>{contactEmail}</li>
              <li>{contactPhone}</li>
              <li>{businessAddress}</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[12px] text-[#8a8275]">
          <p>© {new Date().getUTCFullYear()} {siteName}. Demonstration catalog — sample products & prices.</p>
          <p>Prices shown in Indian Rupees (INR ₹)</p>
        </div>
      </div>
    </footer>
  );
}
