# HopeBridge Foundation — Transparent NGO Fundraising Platform

A full-stack, mobile-first Indian charitable fundraising platform built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Supabase** (PostgreSQL, Auth, Storage, Realtime, RLS), and **Razorpay**.

> **Compliance & Integrity Principle:** This application never fabricates donation statistics, beneficiary stories, or government registrations. Sample campaign templates start at `₹0` raised and live donation collection remains safeguarded until organization compliance and merchant verification are completed.

---

## 1. Local Installation

```bash
git clone <your-repo-url>
cd NGO
npm install
cp .env.example .env.local
```

Populate `.env.local` with your Supabase and Razorpay **test** credentials, then start the local development server:

```bash
npm run dev
```

---

## 2. Supabase Setup & Migrations

1. Create a new project at [supabase.com](https://supabase.com).
2. In **Project Settings → API**, copy:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (keep strictly server-side!)
3. In **Project Settings → Database**, copy `DATABASE_URL` and `DIRECT_URL` (used by `prisma/schema.prisma` if running Prisma CLI).
4. In the **Supabase SQL Editor**, execute these files in order:
   1. `supabase/migrations/0001_initial_schema.sql`
   2. `supabase/migrations/0002_rls_and_storage.sql`
   3. `supabase/migrations/0003_functions_and_realtime.sql`
   4. `supabase/seed.sql` (non-fabricated initial causes, roles, and sample campaign templates at ₹0 raised)
5. Confirm under **Storage → Buckets** that `campaign-images`, `ngo-documents`, `donation-receipts`, and `impact-reports` exist.
6. Confirm under **Authentication → URL Configuration** that `http://localhost:3000/auth/callback` (and your production URL `https://your-domain.org/auth/callback`) are added to **Redirect URLs**.

---

## 3. Admin Account Setup Guide

1. Sign up or sign in once via `/auth/login` using your admin email.
2. In the **Supabase SQL Editor**, promote your user profile to `SUPER_ADMIN`:

```sql
UPDATE public.profiles
SET role_id = (SELECT id FROM public.roles WHERE name = 'SUPER_ADMIN' LIMIT 1)
WHERE email = 'your-admin@example.org';
```

3. Enable TOTP Multi-Factor Authentication (MFA) in Supabase Auth settings for all administrator accounts.
4. Visit `/admin` to configure organization registration details, PAN, Darpan ID, 12A/80G/FCRA (only if applicable), impact metrics, and campaigns.

---

## 4. Razorpay Test-Mode & Webhook Configuration

1. In Razorpay Dashboard, switch to **Test Mode**.
2. Generate Test API keys (`rzp_test_...`) and put them in `.env.local`:
   - `RAZORPAY_KEY_ID`
   - `NEXT_PUBLIC_RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `PAYMENTS_ENABLED=true`
   - `PAYMENT_MODE=test`
3. Under **Account & Settings → Webhooks**, create a webhook pointing to:
   `https://<your-domain>/api/webhooks/razorpay`
4. Set a strong webhook secret (`RAZORPAY_WEBHOOK_SECRET`) and subscribe to:
   - `payment.captured`
   - `payment.failed`
   - `order.paid`
   - `refund.processed`
   - `payment.dispute.created`
   - `subscription.charged`, `subscription.cancelled`, `subscription.halted`
   - `settlement.processed`

---

## 5. Secure Live-Mode Activation Guide

Live-mode payments (`PAYMENT_MODE=live` or `rzp_live_...` keys) are intentionally gated by server-side compliance checks (`evaluatePaymentActivationSafeguard` in `src/lib/razorpay/server.ts`):

1. Complete Razorpay Merchant KYC and NGO bank account verification.
2. Sign in to `/admin` → **India Compliance** and enter your verified legal entity name, registration number, PAN, and authorized representative.
3. Update and legally review all draft policies in `src/app/legal/*`.
4. Mark **Razorpay Merchant KYC Verified** and **Legal Registration & Policy Review Completed** in `/admin`.
5. Set `RAZORPAY_KEY_ID`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PAYMENTS_ENABLED=true`, and `PAYMENT_MODE=live` in your hosting environment variables (never in source control).
6. Keep `FOREIGN_DONATIONS_ENABLED=false` and `TAX_DEDUCTION_RECEIPTS_ENABLED=false` unless valid FCRA and Section 80G approvals are active and verified.

---

## 6. Vercel Deployment & Custom Domain

1. Push your repository to GitHub (verify `.env*.local` is gitignored).
2. Import the repository in **Vercel** and add all environment variables from `.env.example`.
3. Deploy and verify `/api/health`.
4. Under **Vercel → Domains**, add your custom nonprofit domain (`hopebridgefoundation.org` or your verified legal domain), configure DNS `A`/`CNAME` records, and update `NEXT_PUBLIC_APP_URL` and Supabase Auth Redirect URLs.

---

## 7. Meta Advertising & Instagram Integration

- Landing URLs preserve `utm_source=instagram`, `utm_medium=paid_social`, `utm_campaign`, `utm_content`, and `fbclid` in session storage and save permitted attribution in `marketing_attribution`.
- Set `NEXT_PUBLIC_META_PIXEL_ID` and `META_CONVERSIONS_API_TOKEN` in Vercel/env.
- Browser Pixel and server-side Conversions API (`src/lib/analytics/meta-capi.ts`) fire **only** when the visitor grants analytics consent and deduplicate `Donate` events via `event_id`.
- Sensitive donor data (PAN, address) and beneficiary medical details are never transmitted to ad networks.

---

## 8. Environment Variables Reference

| Variable | Visibility | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anonymous key (RLS enforced) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Admin/webhook DB reconciliation |
| `DATABASE_URL` / `DIRECT_URL` | Server-only | Postgres connection strings for Prisma |
| `RAZORPAY_KEY_ID` / `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Server / Public | Razorpay Checkout public key ID |
| `RAZORPAY_KEY_SECRET` | Server-only | HMAC payment verification & API calls |
| `RAZORPAY_WEBHOOK_SECRET` | Server-only | Raw-body webhook signature verification |
| `PAYMENTS_ENABLED` | Server-only | Master toggle (`true`/`false`) |
| `PAYMENT_MODE` | Server-only | `test` or `live` |
| `FOREIGN_DONATIONS_ENABLED` | Server-only | FCRA gate (`false` by default) |
| `TAX_DEDUCTION_RECEIPTS_ENABLED` | Server-only | 80G certificate gate (`false` by default) |
| `RESEND_API_KEY` / `EMAIL_FROM` / `ADMIN_EMAIL` | Server-only | Transactional confirmation emails |
| `NEXT_PUBLIC_GA4_ID` / `NEXT_PUBLIC_META_PIXEL_ID` / `META_CONVERSIONS_API_TOKEN` | Public / Server | Consent-gated marketing analytics |

---

## 9. Security & NGO Compliance Checklists

### Security Checklist
- [x] `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY` never exposed to client bundles
- [x] Constant-time HMAC SHA-256 verification on payment callbacks & raw webhook bodies
- [x] Server-side amount, currency (`INR`), and order verification against Razorpay Payments API
- [x] Atomic idempotent Postgres RPC (`reconcile_verified_donation`) preventing duplicate totals
- [x] Row Level Security (RLS) enabled across all 31 tables + private Storage buckets
- [x] Strict Content Security Policy (CSP), `X-Frame-Options: DENY`, `noindex` on `/admin`, `/donor`, `/donate/success`
- [x] Zod schema validation, rate limiting, and honeypot anti-bot checks

### India NGO Compliance Checklist
- [ ] Replace temporary name (`HopeBridge Foundation`) if registering under another legal name
- [ ] Configure Trust Deed / Society / Section 8 registration number & PAN in `/admin`
- [ ] Review and finalize all draft policies under `/legal/*` with legal counsel
- [ ] Keep Section 80G receipts disabled until valid 80G certificate is verified
- [ ] Keep foreign contributions disabled until valid FCRA registration & FCRA bank account are verified

---

## 10. Verification Scripts

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
