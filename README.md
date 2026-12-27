
# Maison Aurele — Luxury E-Commerce Platform

Full-stack luxury lifestyle e-commerce platform built with **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS v4**, **Prisma ORM 6**, **Supabase PostgreSQL**, **Supabase Auth (`@supabase/ssr`)**, and **Supabase Storage**.

> **Payment Gateway Status:** Strictly **PENDING**. Zero live payment SDKs are installed. Checkout submits validated order requests with `paymentStatus = PENDING`.

## Quick Setup (Supabase Project: `ecommerce` / `xnkipcsrhtqfxbstbfvk`)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `.env.local` using your Supabase Dashboard (`xnkipcsrhtqfxbstbfvk`):
   - `NEXT_PUBLIC_SUPABASE_URL`: `https://xnkipcsrhtqfxbstbfvk.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: Dashboard → Project Settings → API Keys → Publishable key
   - `SUPABASE_SERVICE_ROLE_KEY`: Dashboard → Project Settings → API Keys → Secret key (server-only, never commit!)
   - `DATABASE_URL`: Connect → URI → Transaction Pooler (port `6543`) + `?pgbouncer=true&connection_limit=1`
   - `DIRECT_URL`: Connect → URI → Session Pooler (port `5432`, no `pgbouncer` flag)
3. **Generate Prisma client & run migrations:**
   ```bash
   npm run db:generate
   npm run db:migrate
   ```
4. **Apply Row Level Security & Storage policies:**
   In Supabase Dashboard → **SQL Editor**, run:
   - `supabase/sql/01_rls_policies.sql`
   - `supabase/sql/02_storage_policies.sql`
5. **Seed demonstration catalog (12 sneakers, 12 perfumes, 12 watches):**
   ```bash
   npm run db:seed
   ```
6. **Create your first Admin account securely:**
   ```bash
   npm run admin:create
   ```
7. **Start local dev server:**
   ```bash
   npm run dev
   ```

## Security Highlights
- `BigInt` paise pricing prevents 32-bit integer overflow on high-value watches.
- Server-only `SUPABASE_SERVICE_ROLE_KEY` guarded by `import "server-only"`.
- `requireAdmin()` & `requireAuth()` enforce RBAC on every protected route & API handler.
- PostgreSQL RLS enabled across all 27 tables + role-escalation prevention trigger.
- 7 Supabase Storage buckets (5 public-read/admin-write, 2 private owner/admin) with MIME & magic-byte validation.
- All admin mutations logged to `admin_audit_logs`.
- Manual `PAID` order transitions require verification notes or a payment reference.




<!-- setup commands -->

npm install
npm run db:generate
npm run dev
