# NUSTStore — Live Smart. Share More.

A campus lifestyle & sharing marketplace for NUST students: **Stay · Rent · Swap · Buy & Sell · Donate · Care & Cleaning**, tied together by an inspection-based trust system.

Built with Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · shadcn-style components · Lucide · Supabase (Postgres, Auth, Storage, RLS).

## Run it

```bash
npm install
npm run dev          # http://localhost:3000
```

With no Supabase keys the app runs in **demo mode**: fictional sample listings are shown, a banner says so, and any requests you make are kept only in your browser (visible in `/dashboard`). Nothing pretends to reach a server.

## Go live with Supabase

1. Follow **SETUP-GUIDE.md** (plain-language, step by step). Summary:
   Create a Supabase project and copy `.env.example` → `.env.local`; fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Run `supabase/setup.sql` in the Supabase SQL editor (or `supabase db push` with the CLI).
3. **Confirm the accepted NUST e-mail domains with NUST IT**, then set them in both `NUSTSTORE_ALLOWED_EMAIL_DOMAINS` and `platform_settings.allowed_email_domains`. Registration is closed until you do — no domain is assumed.
4. Make yourself an admin: `insert into user_roles (user_id, role) values ('<your-uuid>', 'super_admin');`
5. In Supabase Auth settings, enable e-mail confirmation and set the redirect URL to `<site>/auth/callback`.

## What's where

| Path | Purpose |
|---|---|
| `src/app/page.tsx` | Editorial homepage (hero, six category banners, rails, impact, reviews, FAQ) |
| `src/app/{stay,rent,swap,shop,donate,care}` | Browse pages with URL-driven filters + detail pages with each workflow |
| `src/app/search` | Universal search across all six modules |
| `src/app/sell` | Create sale / rental / swap / donation listings (go to admin review) |
| `src/app/dashboard` | Student dashboard: listings, sent/received requests, accept/decline, disputes, favourites, notifications, profile |
| `src/app/admin` | Ops dashboard: stats, inspection builder with live weighted score, configurable weights, approvals, roles |
| `src/app/actions.ts` | All server actions (zod validation, server-side price recomputation, RLS-backed writes) |
| `src/lib/data/` | Data access: Supabase when configured, labelled sample data otherwise |
| `src/lib/inspection.ts` | Category-specific inspection templates and weighted scoring |
| `supabase/migrations/` | 24+ tables, enums, indexes, triggers, notifications, RLS policies, storage buckets, template seed |

## Trust & honesty rules built in

- Inspection badges render **only** for approved inspection reports; inspection score, student reviews and seller-stated condition are shown as three separate signals.
- "Verified visit" on accommodation is written only by staff (DB trigger blocks providers from setting it).
- Specialist cleaning services (e.g. internal electronics) are hidden and blocked by a DB constraint until a qualified provider is confirmed.
- Donation impact numbers are computed from completed donations (`donation_impact` view) — never hard-coded.
- No cart or payment gateway: purchases are request-to-buy; payments are coordinated between students (or the NUSTStore desk for managed rentals).
- Contact numbers stay private; `get_contact_for()` releases them only after a request is accepted.
- Rental double-booking is prevented by a Postgres exclusion constraint on confirmed date ranges, as well as in the calendar UI.

## Notes

- Photography is hot-linked from Unsplash as placeholder imagery; a branded fallback appears if an image fails. Replace with your own photos (Supabase Storage) before launch.
- Policies under `/policies/*` are drafts and need legal review.
