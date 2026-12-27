import { PrismaClient, ProductStatus } from "@prisma/client";

const prisma = new PrismaClient();

const paise = (inr: number) => BigInt(Math.round(inr * 100));

async function main() {
  console.log("Seeding Maison Aurele demo catalog...");

  // 1. Default Site Settings
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      siteName: "Maison Aurele",
      tagline: "Bespoke Sneakers · Rare Fragrances · Fine Horology",
      announcements: [
        "Exclusive Luxury Collections — Handcrafted to Order",
        "Complimentary Insured Shipping Across India on Orders Above ₹25,000",
        "Limited Edition Drops · Sneakers, Perfumes & Timepieces (Demo Catalog)",
      ],
      contactEmail: "concierge@maisonaurele.in",
      contactPhone: "+91 98000 00000",
      businessAddress: "Kala Ghoda, Fort, Mumbai, Maharashtra 400001",
      shippingChargePaise: paise(500),
      freeShippingThreshold: paise(25000),
      reservationHours: 48,
      sectionConfig: {
        hero: true,
        bestSellers: true,
        shopByCategory: true,
        shopByCollection: true,
        customDesign: true,
        perfumeShowcase: true,
        watchShowcase: true,
        newArrivals: true,
        featuredBrands: true,
        customerShowcase: true,
        reviews: true,
        newsletter: true,
      },
    },
  });

  // 2. Categories
  const sneakersCat = await prisma.category.upsert({
    where: { slug: "sneakers" },
    update: {},
    create: {
      name: "Luxury Custom Sneakers",
      slug: "sneakers",
      description: "Bespoke hand-painted silhouettes and collector editions.",
      imageUrl: "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=900&q=80",
      displayOrder: 1,
    },
  });

  const perfumesCat = await prisma.category.upsert({
    where: { slug: "perfumes" },
    update: {},
    create: {
      name: "Luxury Perfumes",
      slug: "perfumes",
      description: "Rare niche extraits, oud reserves, and artisanal fragrances.",
      imageUrl: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=80",
      displayOrder: 2,
    },
  });

  const watchesCat = await prisma.category.upsert({
    where: { slug: "watches" },
    update: {},
    create: {
      name: "Luxury Watches",
      slug: "watches",
      description: "Iconic chronographs, Swiss automatics, and limited timepieces.",
      imageUrl: "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80",
      displayOrder: 3,
    },
  });

  // 3. Brands
  const brandDefs = [
    { name: "Maison Aurele Atelier", slug: "maison-aurele-atelier", isFeatured: true },
    { name: "Nike", slug: "nike", isFeatured: true },
    { name: "Adidas", slug: "adidas", isFeatured: false },
    { name: "Creed", slug: "creed", isFeatured: true },
    { name: "Tom Ford", slug: "tom-ford", isFeatured: true },
    { name: "Maison Francis Kurkdjian", slug: "mfk", isFeatured: true },
    { name: "Roja Parfums", slug: "roja-parfums", isFeatured: false },
    { name: "Amouage", slug: "amouage", isFeatured: false },
    { name: "Parfums de Marly", slug: "parfums-de-marly", isFeatured: false },
    { name: "Rolex", slug: "rolex", isFeatured: true },
    { name: "Patek Philippe", slug: "patek-philippe", isFeatured: true },
    { name: "Audemars Piguet", slug: "audemars-piguet", isFeatured: true },
    { name: "Omega", slug: "omega", isFeatured: false },
    { name: "Cartier", slug: "cartier", isFeatured: true },
    { name: "TAG Heuer", slug: "tag-heuer", isFeatured: false },
  ];

  const brands: Record<string, string> = {};
  for (const b of brandDefs) {
    const rec = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: {},
      create: b,
    });
    brands[b.slug] = rec.id;
  }

  // 4. Collections
  const collectionsDef = [
    { name: "Custom Sneakers", slug: "custom-sneakers", categoryHint: "sneakers", isFeatured: true, displayOrder: 1, imageUrl: "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?auto=format&fit=crop&w=600&q=80" },
    { name: "Limited Edition", slug: "limited-edition", categoryHint: "sneakers", isFeatured: true, displayOrder: 2, imageUrl: "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=600&q=80" },
    { name: "Niche Perfumes", slug: "niche-perfumes", categoryHint: "perfumes", isFeatured: true, displayOrder: 3, imageUrl: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=600&q=80" },
    { name: "Oud Collection", slug: "oud-collection", categoryHint: "perfumes", isFeatured: true, displayOrder: 4, imageUrl: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=600&q=80" },
    { name: "Swiss Watches", slug: "swiss-watches", categoryHint: "watches", isFeatured: true, displayOrder: 5, imageUrl: "https://images.unsplash.com/photo-1587836374828-4dbafa94cf0e?auto=format&fit=crop&w=600&q=80" },
    { name: "Chronograph Watches", slug: "chronograph-watches", categoryHint: "watches", isFeatured: true, displayOrder: 6, imageUrl: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=600&q=80" },
  ];
  for (const c of collectionsDef) {
    await prisma.collection.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }

  // 5. Hero Banners
  const existingBanners = await prisma.banner.count();
  if (existingBanners === 0) {
    await prisma.banner.createMany({
      data: [
        {
          eyebrow: "Atelier Collection 2026",
          title: "Beyond Ordinary",
          subtitle: "Exclusive custom sneakers, rare niche fragrances, and timeless fine horology curated for collectors.",
          imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1800&q=85",
          ctaLabel: "Shop Now",
          ctaHref: "/shop",
          secondaryLabel: "Explore Collections",
          secondaryHref: "/sneakers",
          placement: "HERO",
          displayOrder: 1,
        },
        {
          eyebrow: "Bespoke Footwear Studio",
          title: "Discover the Art of Luxury",
          subtitle: "Hand-painted motifs on iconic silhouettes. Sealed with weather-resistant museum finishes.",
          imageUrl: "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=1800&q=85",
          ctaLabel: "Explore Sneakers",
          ctaHref: "/sneakers",
          secondaryLabel: "Request Custom Design",
          secondaryHref: "/custom-design",
          placement: "HERO",
          displayOrder: 2,
        },
        {
          eyebrow: "Haute Parfumerie & Horology",
          title: "Rare Fragrances. Timeless Watches.",
          subtitle: "Demo showcase catalog featuring iconic extraits and mechanical masterpieces.",
          imageUrl: "https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1800&q=85",
          ctaLabel: "View Watches",
          ctaHref: "/watches",
          secondaryLabel: "View Perfumes",
          secondaryHref: "/perfumes",
          placement: "HERO",
          displayOrder: 3,
        },
      ],
    });
  }

  // 6. Demo Products (12 Sneakers, 12 Perfumes, 12 Watches)
  const sneakers = [
    { name: "Noir Gold Crest Air Force 1", slug: "noir-gold-crest-af1", brand: "maison-aurele-atelier", price: 18500, orig: 24000, img: "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=900&q=80", best: true, feat: true, fast: true },
    { name: "Ivory Marble Custom Low", slug: "ivory-marble-custom-low", brand: "nike", price: 16900, orig: 21500, img: "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?auto=format&fit=crop&w=900&q=80", best: true, newArr: true },
    { name: "Obsidian Drip Hand-Painted High", slug: "obsidian-drip-high", brand: "maison-aurele-atelier", price: 24500, orig: 31000, img: "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80", best: true, feat: true },
    { name: "Tokyo Midnight Anime Edition", slug: "tokyo-midnight-anime", brand: "nike", price: 22900, orig: 28000, img: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=900&q=80", best: true, newArr: true },
    { name: "Champagne Suede Bespoke Low", slug: "champagne-suede-low", brand: "adidas", price: 15400, orig: 19900, img: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=900&q=80", fast: true },
    { name: "Monza GT Automotive Custom", slug: "monza-gt-automotive", brand: "maison-aurele-atelier", price: 26500, orig: 34000, img: "https://images.unsplash.com/photo-1556906781-9a412961c28c?auto=format&fit=crop&w=900&q=80", feat: true },
    { name: "Crimson Shadow Collector Low", slug: "crimson-shadow-low", brand: "nike", price: 19900, orig: 25500, img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80", best: true },
    { name: "Kyoto Wave Artisan Court", slug: "kyoto-wave-artisan", brand: "adidas", price: 17500, orig: 22000, img: "https://images.unsplash.com/photo-1587563871167-1ee9c731aefb?auto=format&fit=crop&w=900&q=80", newArr: true },
    { name: "Espresso Leather Heritage Low", slug: "espresso-leather-low", brand: "maison-aurele-atelier", price: 21000, orig: 27000, img: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=80" },
    { name: "Cyber Ronin Limited High", slug: "cyber-ronin-high", brand: "nike", price: 28900, orig: 36000, img: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=900&q=80", feat: true },
    { name: "Alabaster Crest Wedding Edition", slug: "alabaster-crest-wedding", brand: "maison-aurele-atelier", price: 19500, orig: 24500, img: "https://images.unsplash.com/photo-1597045566677-8cf032ed6634?auto=format&fit=crop&w=900&q=80", fast: true },
    { name: "Slate Carbon Street Runner", slug: "slate-carbon-runner", brand: "adidas", price: 14900, orig: 18500, img: "https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=900&q=80", newArr: true },
  ];

  const perfumes = [
    { name: "Aventus Eau de Parfum (Demo)", slug: "creed-aventus-demo", brand: "creed", price: 32500, orig: 38000, img: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=80", best: true, feat: true },
    { name: "Baccarat Rouge 540 Extrait (Demo)", slug: "mfk-baccarat-540-demo", brand: "mfk", price: 42000, orig: 48500, img: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=80", best: true, feat: true },
    { name: "Oud Wood Private Blend (Demo)", slug: "tom-ford-oud-wood-demo", brand: "tom-ford", price: 29500, orig: 34000, img: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=900&q=80", best: true, newArr: true },
    { name: "Elysium Pour Homme Parfum (Demo)", slug: "roja-elysium-demo", brand: "roja-parfums", price: 46000, orig: 52000, img: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=900&q=80", feat: true },
    { name: "Interlude Man Extrait (Demo)", slug: "amouage-interlude-demo", brand: "amouage", price: 34000, orig: 39500, img: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=900&q=80", newArr: true },
    { name: "Layton Royal Essence (Demo)", slug: "pdm-layton-demo", brand: "parfums-de-marly", price: 26500, orig: 31000, img: "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=900&q=80", best: true },
    { name: "Santal Royal Reserve (Demo)", slug: "santal-royal-demo", brand: "creed", price: 36000, orig: 41500, img: "https://images.unsplash.com/photo-1563170351-be82bc888aa4?auto=format&fit=crop&w=900&q=80" },
    { name: "Amber Saffron Nocturne (Demo)", slug: "amber-saffron-demo", brand: "mfk", price: 39000, orig: 45000, img: "https://images.unsplash.com/photo-1587017539504-67cfbddac569?auto=format&fit=crop&w=900&q=80", newArr: true },
    { name: "Noir Extreme Parfum (Demo)", slug: "noir-extreme-demo", brand: "tom-ford", price: 24500, orig: 28500, img: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=900&q=80" },
    { name: "Velvet Oud Imperial (Demo)", slug: "velvet-oud-demo", brand: "roja-parfums", price: 78000, orig: 92000, img: "https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=900&q=80", feat: true },
    { name: "Reflection 45 Man (Demo)", slug: "reflection-45-demo", brand: "amouage", price: 48500, orig: 55000, img: "https://images.unsplash.com/photo-1615634260167-c8cdede054de?auto=format&fit=crop&w=900&q=80" },
    { name: "Haltane Oud Elixir (Demo)", slug: "haltane-oud-demo", brand: "parfums-de-marly", price: 31500, orig: 36500, img: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=80", newArr: true },
  ];

  const watches = [
    { name: "Submariner Date Obsidian (Demo)", slug: "rolex-submariner-demo", brand: "rolex", price: 1150000, orig: 1280000, img: "https://images.unsplash.com/photo-1522312346375-d1a52e2b99b3?auto=format&fit=crop&w=900&q=80", best: true, feat: true },
    { name: "Nautilus Steel Blue Dial (Demo)", slug: "patek-nautilus-demo", brand: "patek-philippe", price: 8900000, orig: 9800000, img: "https://images.unsplash.com/photo-1587836374828-4dbafa94cf0e?auto=format&fit=crop&w=900&q=80", feat: true },
    { name: "Royal Oak Selfwinding 41 (Demo)", slug: "ap-royal-oak-41-demo", brand: "audemars-piguet", price: 3450000, orig: 3800000, img: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80", best: true, feat: true },
    { name: "Speedmaster Moonwatch Pro (Demo)", slug: "omega-speedmaster-demo", brand: "omega", price: 685000, orig: 750000, img: "https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=900&q=80", best: true, newArr: true },
    { name: "Santos Medium Gold/Steel (Demo)", slug: "cartier-santos-demo", brand: "cartier", price: 790000, orig: 860000, img: "https://images.unsplash.com/photo-1539874754764-5a96559165b0?auto=format&fit=crop&w=900&q=80", newArr: true },
    { name: "Carrera Chronograph Glassbox (Demo)", slug: "tag-carrera-demo", brand: "tag-heuer", price: 545000, orig: 610000, img: "https://images.unsplash.com/photo-1509048191080-d2984bad6ae5?auto=format&fit=crop&w=900&q=80" },
    { name: "Datejust 41 Champagne (Demo)", slug: "rolex-datejust-41-demo", brand: "rolex", price: 985000, orig: 1090000, img: "https://images.unsplash.com/photo-1614164185128-e4ec99c436d7?auto=format&fit=crop&w=900&q=80", best: true },
    { name: "Calatrava Rose Gold Dress (Demo)", slug: "patek-calatrava-demo", brand: "patek-philippe", price: 3150000, orig: 3450000, img: "https://images.unsplash.com/photo-1523170335258-f5ed11844a49?auto=format&fit=crop&w=900&q=80" },
    { name: "Seamaster Diver 300M (Demo)", slug: "omega-seamaster-300m-demo", brand: "omega", price: 560000, orig: 625000, img: "https://images.unsplash.com/photo-1548169874-53e85f753f1e?auto=format&fit=crop&w=900&q=80", newArr: true },
    { name: "Tank Must Noir Edition (Demo)", slug: "cartier-tank-must-demo", brand: "cartier", price: 345000, orig: 390000, img: "https://images.unsplash.com/photo-1518131672697-613becd4fab5?auto=format&fit=crop&w=900&q=80" },
    { name: "Code 11.59 Automatic (Demo)", slug: "ap-code-1159-demo", brand: "audemars-piguet", price: 2850000, orig: 3150000, img: "https://images.unsplash.com/photo-1526045431048-f857369baa09?auto=format&fit=crop&w=900&q=80" },
    { name: "Monaco Calibre Heuer 02 (Demo)", slug: "tag-monaco-demo", brand: "tag-heuer", price: 695000, orig: 760000, img: "https://images.unsplash.com/photo-1533139502658-0198f920d8e8?auto=format&fit=crop&w=900&q=80", newArr: true },
  ];

  let skuCounter = 100;

  for (const s of sneakers) {
    skuCounter++;
    const prod = await prisma.product.upsert({
      where: { slug: s.slug },
      update: {},
      create: {
        name: s.name,
        slug: s.slug,
        sku: `MA-SNK-${skuCounter}`,
        categoryId: sneakersCat.id,
        brandId: brands[s.brand],
        shortDescription: "Hand-painted custom sneaker with weather-resistant atelier seal. Demo listing.",
        description: `${s.name} is part of our demonstration catalog showcasing custom hand-painted luxury sneakers. Crafted with archival pigments and a protective matte finisher.`,
        sellingPrice: paise(s.price),
        originalPrice: paise(s.orig),
        stockQuantity: 18,
        status: ProductStatus.PUBLISHED,
        isFeatured: Boolean(s.feat),
        isBestSeller: Boolean(s.best),
        isNewArrival: Boolean(s.newArr),
        isDemoData: true,
        shipsIn2Days: Boolean(s.fast),
        dispatchTime: s.fast ? "Ships in 2 business days" : "Made to order · 7–10 business days",
        specs: { material: "Full-grain leather", finish: "Water & scratch resistant", theme: "Atelier Custom" },
        images: { create: [{ url: s.img, altText: s.name, isPrimary: true, displayOrder: 0 }] },
        inventory: { create: { quantityOnHand: 18, lowStockThreshold: 3 } },
      },
    });
    for (const sz of ["UK 7", "UK 8", "UK 9", "UK 10", "UK 11"]) {
      const vSku = `MA-SNK-${skuCounter}-${sz.replace(/\s+/g, "")}`;
      await prisma.productVariant.upsert({
        where: { sku: vSku },
        update: {},
        create: {
          productId: prod.id,
          label: sz,
          sku: vSku,
          sellingPrice: paise(s.price),
          originalPrice: paise(s.orig),
          stockQuantity: 4,
          attributes: { size: sz },
        },
      });
    }
  }

  for (const p of perfumes) {
    skuCounter++;
    const prod = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        name: p.name,
        slug: p.slug,
        sku: `MA-PRF-${skuCounter}`,
        categoryId: perfumesCat.id,
        brandId: brands[p.brand],
        shortDescription: "Demonstration haute parfumerie listing. Sample pricing only.",
        description: `${p.name} is a demonstration product entry representing rare niche fragrance architecture with layered top, heart, and base notes.`,
        sellingPrice: paise(p.price),
        originalPrice: paise(p.orig),
        stockQuantity: 12,
        status: ProductStatus.PUBLISHED,
        isFeatured: Boolean(p.feat),
        isBestSeller: Boolean(p.best),
        isNewArrival: Boolean(p.newArr),
        isDemoData: true,
        dispatchTime: "Ships in 2–4 business days",
        specs: {
          concentration: "Extrait de Parfum",
          family: "Woody Amber / Niche",
          topNotes: "Bergamot, Pink Pepper, Saffron",
          middleNotes: "Oud Wood, Damask Rose, Jasmine",
          baseNotes: "Ambergris, Sandalwood, Musk",
          longevity: "10–14 hours",
          occasion: "Evening & Formal",
        },
        images: { create: [{ url: p.img, altText: p.name, isPrimary: true, displayOrder: 0 }] },
        inventory: { create: { quantityOnHand: 12, lowStockThreshold: 2 } },
      },
    });
    for (const [label, mult] of [["50ml", 0.72], ["75ml", 0.88], ["100ml", 1]] as const) {
      const vSku = `MA-PRF-${skuCounter}-${label}`;
      await prisma.productVariant.upsert({
        where: { sku: vSku },
        update: {},
        create: {
          productId: prod.id,
          label,
          sku: vSku,
          sellingPrice: paise(Math.round(p.price * mult)),
          originalPrice: paise(Math.round(p.orig * mult)),
          stockQuantity: 4,
          attributes: { volume: label },
        },
      });
    }
  }

  for (const w of watches) {
    skuCounter++;
    await prisma.product.upsert({
      where: { slug: w.slug },
      update: {},
      create: {
        name: w.name,
        slug: w.slug,
        sku: `MA-WTC-${skuCounter}`,
        categoryId: watchesCat.id,
        brandId: brands[w.brand],
        shortDescription: "Demonstration fine horology listing. Sample pricing only.",
        description: `${w.name} is a demonstration catalog entry illustrating luxury timepiece presentation, specifications, and editorial framing.`,
        sellingPrice: paise(w.price),
        originalPrice: paise(w.orig),
        stockQuantity: 3,
        status: ProductStatus.PUBLISHED,
        isFeatured: Boolean(w.feat),
        isBestSeller: Boolean(w.best),
        isNewArrival: Boolean(w.newArr),
        isDemoData: true,
        dispatchTime: "Insured white-glove dispatch · 3–5 business days",
        specs: {
          movement: "Swiss Automatic Mechanical",
          caseMaterial: "316L / 904L Steel & Gold Accent",
          caseDiameter: "40mm – 41mm",
          dialColor: "Obsidian / Sunray",
          strapMaterial: "Integrated Bracelet",
          waterResistance: "100m",
          warranty: "Demo Warranty Information",
        },
        images: { create: [{ url: w.img, altText: w.name, isPrimary: true, displayOrder: 0 }] },
        inventory: { create: { quantityOnHand: 3, lowStockThreshold: 1 } },
      },
    });
  }

  console.log("Seed completed: 12 sneakers, 12 perfumes, 12 watches (demo data).");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
