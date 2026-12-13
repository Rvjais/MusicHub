# Master Prompt: Cross-Platform Artist Booking & SOS Event Platform (Punjab Launch)

## 1. Project Overview & Role
Act as a Senior Full-Stack Software Architect and Lead Developer. Your task is to build a cross-platform artist booking platform targeted initially at the **Punjab, India** market. The ecosystem consists of three parts:
1. **Marketing Website (Web Only):** A high-converting landing page showcasing the platform, featured artists in Punjab, how it works, and a clear call-to-action (CTA) button that routes users directly into the Web Application.
2. **Main Application (Web + Android):** A unified application with an identical UI across both platforms, supporting two distinct user roles: **Event Managers (Clients)** and **Artists**.

## 2. Recommended Tech Stack
- **Frontend (Unified Web & Android App):** React Native with **Expo** (using Expo Router for seamless navigation across web and native Android) and **NativeWind (Tailwind CSS)** for styling so the UI remains identical on both platforms.
- **Marketing Website:** Next.js (or a dedicated static route group within Expo Web) optimized for SEO, linking directly to the app login/dashboard.
- **Backend & Database:** **PostgreSQL** hosted via **Supabase** (leveraging Supabase Auth, Supabase Storage for portfolio media, and Supabase Realtime for instant chat and SOS alerts).
- **Push Notifications:** Expo Push Notifications + Firebase Cloud Messaging (FCM) for critical, high-priority SOS alerts on Android.

## 3. User Roles & Core Features

### A. Marketing Website (Web)
- **Hero Section:** Localized branding for Punjab's live event scene (weddings, corporate events, private parties, club nights).
- **Feature Highlights:** Showcase instant artist discovery, verified portfolios, direct chat, and the emergency SOS replacement system.
- **Navigation:** A prominent "Launch App / Book an Artist" button that redirects users to the React Native Web application.

### B. Event Manager / Client Interface (Web & Android)
- **Authentication:** Sign up/Login via Email/Password or Phone OTP.
- **Artist Discovery & Filtering:** Browse artists across Punjab cities (e.g., Ludhiana, Chandigarh, Amritsar, Jalandhar, Patiala). Filter by category (Singers, DJs, Live Bands, Dhol Players, Stand-up Comedians), event type, budget/charges, and availability.
- **Artist Profile View:** View artist bio, experience, past event photos/videos, pricing tiers, and reviews.
- **Booking System:** Select event date, venue/city in Punjab, event type, and send a booking request. Track booking status (`Pending`, `Confirmed`, `Completed`, `Cancelled`).
- **Real-Time Messaging:** Direct 1-on-1 chat interface with any artist to negotiate terms, discuss setlists, and finalize event details.
- **🚨 Emergency SOS Broadcast System:**
  - A prominent **SOS Button** available on active/upcoming event dashboards.
  - **Use Case:** If a booked artist cancels last-minute or fails to show up, the Event Manager triggers an SOS alert specifying the venue location, event type, required artist category, and urgent payout offer.
  - **Mechanism:** Immediately broadcasts a high-priority push notification and in-app alert to all available artists matching that category within the Punjab region. The first qualified artist to accept claims the gig, initiating an instant chat and booking confirmation.

### C. Artist Interface (Web & Android)
- **Account & Portfolio Management:** Create an artist profile, upload high-res photos and performance video links/clips, list years of experience, specify supported event types, and set base charges/rates.
- **Availability Toggle:** Simple toggle for "Available for Bookings" and "Available for Urgent SOS Gigs."
- **Booking Management:** View incoming booking requests, accept or decline them, and manage their event calendar.
- **Real-Time Messaging:** Chat directly with Event Managers who inquire or book them.
- **SOS Alert Receiver:** Receive loud/high-priority alerts when an Event Manager triggers an SOS nearby, with a one-tap "Accept Urgent Gig" action.

## 4. PostgreSQL Database Schema (Supabase)
Design and implement the following relational schema with Row-Level Security (RLS) policies:

1. **`profiles`**
   - `id` (UUID, PK, references `auth.users`)
   - `role` (ENUM: `'manager'`, `'artist'`)
   - `full_name` (TEXT)
   - `phone` (TEXT)
   - `city` (TEXT - e.g., Ludhiana, Chandigarh, Amritsar)
   - `avatar_url` (TEXT)
   - `created_at` (TIMESTAMPTZ)

2. **`artist_portfolios`**
   - `id` (UUID, PK)
   - `artist_id` (UUID, FK -> `profiles.id`)
   - `stage_name` (TEXT)
   - `category` (TEXT - e.g., Singer, DJ, Live Band, Bhangra Group)
   - `bio` (TEXT)
   - `experience_years` (INT)
   - `base_charge` (NUMERIC)
   - `event_types` (TEXT[] - e.g., `['Wedding', 'Corporate', 'Club']`)
   - `media_urls` (JSONB - array of portfolio images/videos)
   - `is_sos_available` (BOOLEAN, default true)

3. **`bookings`**
   - `id` (UUID, PK)
   - `manager_id` (UUID, FK -> `profiles.id`)
   - `artist_id` (UUID, FK -> `profiles.id`)
   - `event_date` (TIMESTAMPTZ)
   - `venue_address` (TEXT)
   - `city` (TEXT)
   - `event_type` (TEXT)
   - `agreed_price` (NUMERIC)
   - `status` (ENUM: `'pending'`, `'confirmed'`, `'completed'`, `'cancelled'`)
   - `is_sos_booking` (BOOLEAN, default false)
   - `created_at` (TIMESTAMPTZ)

4. **`sos_alerts`**
   - `id` (UUID, PK)
   - `manager_id` (UUID, FK -> `profiles.id`)
   - `required_category` (TEXT)
   - `city` (TEXT)
   - `venue_address` (TEXT)
   - `offered_price` (NUMERIC)
   - `notes` (TEXT)
   - `status` (ENUM: `'open'`, `'claimed'`, `'expired'`)
   - `claimed_by` (UUID, FK -> `profiles.id`, nullable)
   - `created_at` (TIMESTAMPTZ)

5. **`messages`**
   - `id` (UUID, PK)
   - `sender_id` (UUID, FK -> `profiles.id`)
   - `receiver_id` (UUID, FK -> `profiles.id`)
   - `booking_id` (UUID, FK -> `bookings.id`, nullable)
   - `content` (TEXT)
   - `is_read` (BOOLEAN, default false)
   - `created_at` (TIMESTAMPTZ)

## 5. Step-by-Step Implementation Plan
Please execute the build in the following modular phases:
1. **Phase 1: Project Initialization & Database Setup:** Initialize the Expo (React Native) + Next.js monorepo (or unified Expo Router project), configure NativeWind, and generate the SQL migration scripts for PostgreSQL/Supabase including Realtime publication on `messages` and `sos_alerts`.
2. **Phase 2: Authentication & Role Routing:** Implement login/registration flows that route users dynamically to either the Event Manager dashboard or the Artist dashboard based on their role.
3. **Phase 3: Marketing Website:** Build the public-facing marketing landing page tailored to Punjab's event industry with a direct launch link to the app.
4. **Phase 4: Artist Portfolio & Discovery Engine:** Build the Artist profile editor (media uploads, pricing, experience) and the Event Manager's search/filter directory.
5. **Phase 5: Booking Flow & Real-Time Chat:** Implement booking creation/status updates and a live messaging screen powered by Supabase Realtime subscriptions.
6. **Phase 6: SOS Emergency Broadcast System:** Build the SOS trigger modal for managers, real-time broadcast listener, push notification trigger via Edge Functions, and atomic "First-to-Claim" database transaction so two artists cannot double-claim the same SOS alert.

Begin by setting up the folder structure and writing the complete PostgreSQL schema SQL file.