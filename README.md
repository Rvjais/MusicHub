# MehfilAdda — Cross-Platform Artist Booking & SOS Event Platform (Punjab Launch)

MehfilAdda connects **Event Managers (Clients)** and **Performing Artists** across **Punjab, India** (Ludhiana, Chandigarh, Amritsar, Jalandhar, Patiala, Mohali, Bathinda) with instant artist discovery, verified stage portfolios, real-time 1-on-1 chat, and an atomic **Emergency SOS Artist Replacement** broadcast system.

## Monorepo Architecture

```text
ShowWale/
├── apps/
│   ├── web/                     # Next.js 16 Marketing Website (Web SEO Landing Page)
│   └── app/                     # Expo Router + NativeWind Unified App (Web + Android)
├── packages/
│   └── shared/                  # Shared TypeScript schema types, Punjab constants & helpers
├── supabase/
│   ├── config.toml              # Supabase local dev configuration
│   ├── seed.sql                 # Punjab launch sample profiles, portfolios, bookings & SOS
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql       # Tables, enums, RLS, Realtime, claim_sos_alert() RPC
│   │   └── 0002_storage_and_triggers.sql # Auth signup trigger, review stats, Storage buckets
│   └── functions/
│       └── send-sos-push/index.ts        # Edge Function: Expo Push + Android FCM SOS dispatch
├── tests/
│   └── domain.test.mjs          # Schema, domain constants & SOS atomicity verification tests
└── .env.example                 # Environment variable template
```

## Key Features Implemented

### 1. Marketing Website (`apps/web`)
- Photo-led landing page with a scroll-driven 3D stage and a short curtain-opening animation (once per tab, skipped for reduced motion).
- About, Contact and policy pages (`/legal/terms`, `privacy`, `cancellations`, `artist-terms`, `guidelines`), SEO metadata, `sitemap.xml` and `robots.txt`.
- **Business details live in `apps/web/src/lib/site.ts`.** Blank fields are hidden. The contact form appears once `email` or `whatsapp` is set.
- The artist spotlight appears once the database has at least three artists. Browsing and booking stay in the app.

### 2. Unified Web & Android Application (`apps/app`)
- **Authentication & Role Routing:** Email + password sign-up and sign-in (with an optional confirmation email, controlled by Supabase's "Confirm email" setting), routing dynamically to `/manager` or `/performer`. Phone/SMS OTP was removed from the UI; the old helpers are still in `ShowWaleContext` but nothing calls them. There is no demo mode: every screen uses the live Supabase project.
- **Event Manager Interface:**
  - Discover Punjab artists by city, category, event type, INR budget range, and SOS availability.
  - Artist Profile view with gallery, performance video reels, pricing tiers, reviews, direct chat, and booking request modal.
  - Bookings tracker (`pending`, `confirmed`, `completed`, `cancelled`) with **Emergency SOS Backup** trigger directly on active events.
  - Emergency SOS Command Center (`/manager/sos`) broadcasting urgent gigs via Supabase Realtime + `send-sos-push` Edge Function.
- **Artist Interface:**
  - Instant availability toggles (`Available for Bookings` and `Available for Urgent SOS Gigs`).
  - Live **Urgent SOS Radar** + full-screen urgent alert overlay with Android `MAX`-priority notification channel (`sos-urgent-alerts`) and 1-tap **"Accept Urgent Gig"** calling the atomic PostgreSQL `claim_sos_alert()` transaction (`FOR UPDATE` row lock).
  - Portfolio & media editor (`expo-image-picker` uploads to Supabase Storage `portfolios` bucket, video links, pricing tiers, Punjab cities).
  - Booking calendar management & real-time 1-on-1 chat.

## Quick Start

### 1. Environment Configuration
Copy `.env.example` to `.env.local` in `apps/web` and `.env` in `apps/app`, then fill in your Supabase project URL and anon key. Both are required: without them nobody can sign in and no artists are shown.

### 2. Supabase Database & Edge Functions
Run the migrations in order via Supabase SQL Editor or Supabase CLI:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_storage_and_triggers.sql`
3. `supabase/migrations/0003_…` to `0006_…` (0006 must always run last)
4. Deploy Edge Function: `supabase functions deploy send-sos-push`

`supabase/seed.sql` creates sample accounts for local testing. Never run it on the live project.

### 3. Run Locally
```bash
# Start Marketing Website (http://localhost:3000)
npm run dev:web

# Start Unified Web + Android App in Browser (http://localhost:8081)
npm run dev:app

# Run Android native dev build / emulator
npm run android
```

### 4. Verification Commands
```bash
npm run typecheck
npm run build:web
npm run export:app
npm test
```
