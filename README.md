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
│       ├── _shared/                      # Push sending (Firebase + Web Push), sign-in check
│       ├── call-ice/index.ts             # Edge Function: relay access for a live call
│       ├── notify/index.ts               # Edge Function: message, booking and call notifications
│       ├── show-reminders/index.ts       # Edge Function: reminders a day and a few hours before a show
│       └── send-sos-push/index.ts        # Edge Function: Expo Push + Android FCM SOS dispatch
├── tests/
│   └── domain.test.mjs          # Schema, domain constants & SOS atomicity verification tests
└── .env.example                 # Environment variable template
```

## Key Features Implemented

### 1. Marketing Website (`apps/web`)
- Photo-led landing page with a short curtain-opening animation (once per tab, skipped for reduced motion).
- About, Contact and policy pages (`/legal/terms`, `privacy`, `cancellations`, `artist-terms`, `guidelines`), SEO metadata, `sitemap.xml` and `robots.txt`.
- **Business details live in `apps/web/src/lib/site.ts`.** Blank fields are hidden. The contact form appears once `email` or `whatsapp` is set.
- The artist spotlight appears once the database has at least three artists. Browsing and booking stay in the app.

### 2. Unified Web & Android Application (`apps/app`)
- **Authentication & Role Routing:** Email + password sign-up and sign-in (with an optional confirmation email, controlled by Supabase's "Confirm email" setting), routing dynamically to `/manager` or `/performer`. Phone/SMS OTP was removed from the UI; the old helpers are still in `ShowWaleContext` but nothing calls them. There is no demo mode: every screen uses the live Supabase project.
- **Event Manager Interface:**
  - Discover Punjab artists by city, category, event type, INR budget range, and SOS availability.
  - Artist Profile view with gallery, performance video reels, pricing tiers, reviews, direct chat, and booking request modal.
  - Reels and photos can be liked, commented on, saved and shared by managers and artists (`media_likes`, `media_comments`, `media_saves`).
  - Uploading a reel asks for a title and lets the artist trim it. The clip is cut to 1 minute and 720p at most on the device before upload (`modules/reel-trim` on Android, `mediabunny` in the browser).
  - Artists can find other artists (`/artists`), open their profile, chat with them and call them.
  - An outgoing call shows "Calling" until the other phone reports that it rings, then "Ringing" (`calls.ringing_at`).
  - Bookings tracker (`pending`, `confirmed`, `completed`, `cancelled`) with **Emergency SOS Backup** trigger directly on active events.
  - Emergency SOS Command Center (`/manager/sos`) broadcasting urgent shows via Supabase Realtime + `send-sos-push` Edge Function, which alerts every other account (only artists can accept).
- **Artist Interface:**
  - Instant availability toggles (`Available for Bookings` and `Available for Urgent SOS Shows`).
  - Live **Urgent SOS Radar** + full-screen urgent alert overlay with Android `MAX`-priority notification channel (`sos-2`, own alarm sound) and 1-tap **"Accept Urgent Show"** calling the atomic PostgreSQL `claim_sos_alert()` transaction (`FOR UPDATE` row lock).
  - Own notification sounds (`apps/app/assets/sounds`, copied to `apps/app/public` for the web). Android fixes a channel's sound when it is created, so changing one needs a new channel id in `src/lib/push/channelIds.ts` and `supabase/functions/_shared/push.ts`, plus a new APK. Browsers always use their own sound while the site is closed.
  - Portfolio & media editor (`expo-image-picker` uploads to Supabase Storage `portfolios` bucket, video links, pricing tiers, Punjab cities).
  - Booking calendar management & real-time 1-on-1 chat.
  - Calendar of busy days (nobody can send a request for those), and counter-offers on price.
- **Languages:** English, Punjabi and Hindi, chosen on the sign-in pages or in Profile. Wrap on-screen text in `tr('English text')` and add it to `src/lib/translations.ts`; `npm test` fails if one is missing. Push notifications and the website are in English.

## Quick Start

### 1. Environment Configuration
Copy `.env.example` to `.env.local` in `apps/web` and `.env` in `apps/app`, then fill in your Supabase project URL and anon key. Both are required: without them nobody can sign in and no artists are shown.

### 2. Supabase Database & Edge Functions
Run the migrations in order via Supabase SQL Editor or Supabase CLI:
1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_storage_and_triggers.sql`
3. `supabase/migrations/0003_…` to `0014_…` (never re-run an older file after 0006)
4. Deploy the Edge Functions: `supabase functions deploy send-sos-push notify call-ice show-reminders`. Do this before running `0011`, which calls `show-reminders` every 15 minutes
5. Set up calls and notifications (below)

`supabase/seed.sql` creates sample accounts for local testing. Never run it on the live project.

#### Verified badge

Artists send an ID photo and a video from Portfolio. Admins check them in the app under
Profile > Check artists, and the files are deleted after the answer. Make someone an admin in the SQL editor:

```sql
insert into public.app_admins (user_id)
select id from auth.users where email = 'person@example.com';
```

#### Voice calls and notifications

Voice travels directly between the two devices (WebRTC). Everything here has a free tier.
Set the secrets with `supabase secrets set NAME=value`, or in the dashboard under
Edge Functions > Secrets. Whatever is missing is skipped, not broken.

| Secret | Where it comes from | Without it |
| --- | --- | --- |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` (once; changing them signs every browser out of notifications) | Browsers only notify while MehfilAdda is open |
| `VAPID_SUBJECT` | `mailto:` your support address | The Supabase address is used |
| `FIREBASE_SERVICE_ACCOUNT` | Firebase > Project settings > Service accounts > Generate new private key; paste the whole file | Phones only ring while the app is open |
| `TURN_KEY_ID`, `TURN_KEY_API_TOKEN` | Cloudflare dashboard > Realtime > TURN Server > Create | Calls fail on networks that block direct connections, common on mobile data |

The first four can be set, and the functions deployed, in one go: `npx supabase login`, then
`node scripts/setup-notifications.mjs "<path to the Firebase private key file>"`.

Android also needs `google-services.json` (Firebase > Add Android app, package
`in.showwale.app`) in `apps/app`, then a new build. Never commit the service account file.

`npm run build:apk` in `apps/app` updates the `android` folder and builds the APK. If you ever run
`expo prebuild` yourself, add `--no-clean`, or Expo deletes the folder with its manual edits.

#### Account emails

Verification and password links open `/email-verification` and `/reset-password` in the web
app. The address is in `apps/app/src/lib/site.ts` (or `EXPO_PUBLIC_APP_WEB_URL`). It must also
be listed in Supabase under Authentication > URL Configuration, or Supabase ignores it and
uses the Site URL. For `https://music-hub-swart.vercel.app`:

- Site URL: `https://music-hub-swart.vercel.app/app`
- Redirect URLs: `https://music-hub-swart.vercel.app/**` and `showwale://**`

When the domain changes, update all three.

#### App updates

Every push to `main` makes Vercel build the website, the web app and an update for the
Android app. Installed apps look for it when they open, download it in the background and use
it the next time they start, or straight away from the "A new version is ready" pop-up.

An update can change screens, text, images and logic. It can't change native code: a new or
upgraded Expo / React Native package, Android permissions, plugins, the app icon or name, or
`apps/app/modules`. Those need a new APK. `apps/app/native-version.js` fingerprints the native
part, and a phone only takes updates that match the APK it has, so older APKs keep working but
stop getting updates until the new one is installed.

Always build the APK with `npm run build:apk` in `apps/app`; it stores the fingerprint. Build it
from the code that is pushed.

The address phones ask is built into the APK (`updates.url` in `apps/app/app.json`). After
moving to a real domain, keep the vercel.app address working for the people who have older APKs.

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
