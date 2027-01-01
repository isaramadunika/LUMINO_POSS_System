# LUMINO POS — Smart Retail Cloud POS (Version 1.0)

**LUMINO POS** is a production-oriented, multi-tenant cloud SaaS Point of Sale (POS) platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase PostgreSQL + Auth + Storage + RLS**, **next-intl** (English, Sinhala, Tamil), **@zxing/browser**, **bwip-js**, **Recharts**, and **React Three Fiber**.

---

## Key Features (v1.0 MVP)

- **Multi-Tenant Store Isolation:** Store registration, login, password reset, logo upload, and strict tenant data isolation enforced via Supabase PostgreSQL Row Level Security (`current_store_id()`).
- **Trilingual Internationalization:** Full switching between **English**, **Sinhala (සිංහල)**, and **Tamil (தமிழ்)** with Unicode fonts (`Plus Jakarta Sans`, `Noto Sans Sinhala`, `Noto Sans Tamil`).
- **Product, Category & Inventory Management:** Full CRUD, Supabase Storage image uploads, live percentage discount auto-calculation, low-stock alerts, and atomic stock adjustment ledger (`inventory_transactions`).
- **Smart Barcode Ecosystem:**
  - Real-time smartphone camera & webcam scanning (`@zxing/browser` + MediaDevices API)
  - Automatic USB/Bluetooth HID keyboard-wedge scanner support
  - Barcode generation & printable PNG/label export (`bwip-js`) for `EAN-13`, `EAN-8`, `UPC-A`, `UPC-E`, `Code 128`, `Code 39`, and `QR Code`
- **Smart POS Billing:** Interactive cart with per-item discount breakdowns displayed directly beneath each product, auto-increment on repeat scans, multi-method payments (Cash with change calculator, Card, Bank Transfer, Custom store methods), server-side ACID checkout (`complete_sale` RPC), and printable thermal/A4 invoices.
- **Utility Bill Payment Recording & Authorization (v1.0 Internal):** Record electricity/utility bill payments, manage `pending -> paid -> authorized / cancelled` status workflow, and issue authorized internal receipts with explicit internal-recording disclosure.
- **Live Business Analytics & CSV Reports:** Real database-calculated Revenue, Estimated Gross Profit (strictly separated from revenue using recorded cost prices), Discounts, Category sales, Top/Slow-moving products, date range filters, and CSV exports.

---

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your Supabase project credentials:
```bash
cp .env.example .env.local
```

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase `anon` / public key (never expose service-role keys in frontend code) |
| `NEXT_PUBLIC_APP_URL` | Application URL (`http://localhost:3000` locally or your Vercel production URL) |

### 3. Run Supabase Database Migrations
Execute the three SQL migration files in order inside the **Supabase SQL Editor** (or via Supabase CLI `supabase db push`):

1. `supabase/migrations/0001_initial_schema.sql` — All 12 tables, constraints, indexes, and triggers
2. `supabase/migrations/0002_rls_policies.sql` — Multi-tenant RLS policies and Storage buckets (`store-logos`, `product-images`)
3. `supabase/migrations/0003_rpc_functions.sql` — Atomic RPCs (`register_store_and_owner`, `complete_sale`, `adjust_product_stock`)

### 4. Start the Development Server
```bash
npm run dev
```

---

## Quality & Validation Commands

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint Next.js check
npm run test        # Vitest unit tests (financial & discount math)
npm run build       # Production Next.js build verification
```

---

## Deploying to Vercel

1. Push your repository to GitHub (`https://github.com/isaramadunika/LUMINO_POSS_System.git`).
2. Import the repository in [Vercel](https://vercel.com).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_APP_URL` in **Project Settings -> Environment Variables**.
4. In Supabase **Authentication -> URL Configuration**, add your Vercel domain to **Site URL** and **Redirect URLs** (`https://your-app.vercel.app/reset-password`).
5. Deploy! Every subsequent push to `main` triggers an automatic Vercel deployment.
