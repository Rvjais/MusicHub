-- ============================================================================
-- ShowWale: Cross-Platform Artist Booking & SOS Event Platform (Punjab Launch)
-- Migration 0001: Core Relational Schema, Enums, Indexes, RLS, Realtime & RPC
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom Enums
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('manager', 'artist');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE public.booking_status AS ENUM ('pending', 'confirmed', 'completed', 'cancelled');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE public.sos_status AS ENUM ('open', 'claimed', 'expired');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'manager',
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  city TEXT NOT NULL DEFAULT 'Ludhiana',
  avatar_url TEXT,
  expo_push_token TEXT,
  fcm_token TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_city ON public.profiles(city);

-- ============================================================================
-- 2. ARTIST PORTFOLIOS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.artist_portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  stage_name TEXT NOT NULL,
  category TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  experience_years INT NOT NULL DEFAULT 1 CHECK (experience_years >= 0),
  base_charge NUMERIC(12, 2) NOT NULL DEFAULT 15000 CHECK (base_charge >= 0),
  pricing_tiers JSONB NOT NULL DEFAULT '[]'::jsonb,
  event_types TEXT[] NOT NULL DEFAULT ARRAY['Wedding']::TEXT[],
  cities_covered TEXT[] NOT NULL DEFAULT ARRAY['Ludhiana', 'Chandigarh']::TEXT[],
  media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_available BOOLEAN NOT NULL DEFAULT true,
  is_sos_available BOOLEAN NOT NULL DEFAULT true,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  rating_avg NUMERIC(3, 2) NOT NULL DEFAULT 4.90,
  review_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_artist_portfolios_category ON public.artist_portfolios(category);
CREATE INDEX IF NOT EXISTS idx_artist_portfolios_sos ON public.artist_portfolios(is_sos_available, category);
CREATE INDEX IF NOT EXISTS idx_artist_portfolios_base_charge ON public.artist_portfolios(base_charge);
CREATE INDEX IF NOT EXISTS idx_artist_portfolios_event_types ON public.artist_portfolios USING GIN(event_types);
CREATE INDEX IF NOT EXISTS idx_artist_portfolios_cities ON public.artist_portfolios USING GIN(cities_covered);

-- ============================================================================
-- 3. SOS ALERTS (defined before bookings FK reference)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.sos_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  required_category TEXT NOT NULL,
  city TEXT NOT NULL,
  venue_address TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'Wedding',
  event_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  offered_price NUMERIC(12, 2) NOT NULL CHECK (offered_price > 0),
  notes TEXT DEFAULT '',
  status public.sos_status NOT NULL DEFAULT 'open',
  claimed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  claimed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '6 hours'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sos_alerts_status_cat_city ON public.sos_alerts(status, required_category, city);
CREATE INDEX IF NOT EXISTS idx_sos_alerts_manager ON public.sos_alerts(manager_id, created_at DESC);

-- ============================================================================
-- 4. BOOKINGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_date TIMESTAMPTZ NOT NULL,
  venue_address TEXT NOT NULL,
  city TEXT NOT NULL,
  event_type TEXT NOT NULL,
  agreed_price NUMERIC(12, 2) NOT NULL CHECK (agreed_price >= 0),
  notes TEXT DEFAULT '',
  status public.booking_status NOT NULL DEFAULT 'pending',
  is_sos_booking BOOLEAN NOT NULL DEFAULT false,
  sos_alert_id UUID REFERENCES public.sos_alerts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_manager ON public.bookings(manager_id, event_date DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_artist ON public.bookings(artist_id, event_date DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings(status);

-- ============================================================================
-- 5. MESSAGES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES public.bookings(id) ON DELETE SET NULL,
  content TEXT NOT NULL CHECK (char_length(trim(content)) > 0),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_participants ON public.messages(sender_id, receiver_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_receiver_unread ON public.messages(receiver_id, is_read) WHERE is_read = false;

-- ============================================================================
-- 6. REVIEWS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  manager_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_artist ON public.reviews(artist_id, created_at DESC);

-- ============================================================================
-- UPDATED_AT & IMMUTABILITY TRIGGER HELPERS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_artist_portfolios_updated_at ON public.artist_portfolios;
CREATE TRIGGER trg_artist_portfolios_updated_at
  BEFORE UPDATE ON public.artist_portfolios
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent managers from self-confirming pending bookings or tampering with core booking terms
CREATE OR REPLACE FUNCTION public.enforce_booking_update_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  -- Allow privileged SQL / SECURITY DEFINER functions (when auth.uid() is null)
  IF v_uid IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.manager_id IS DISTINCT FROM OLD.manager_id
     OR NEW.artist_id IS DISTINCT FROM OLD.artist_id
     OR NEW.agreed_price IS DISTINCT FROM OLD.agreed_price
     OR NEW.is_sos_booking IS DISTINCT FROM OLD.is_sos_booking
     OR NEW.sos_alert_id IS DISTINCT FROM OLD.sos_alert_id THEN
    RAISE EXCEPTION 'Core booking terms cannot be modified after creation';
  END IF;

  IF v_uid = OLD.manager_id AND OLD.status = 'pending' AND NEW.status = 'confirmed' THEN
    RAISE EXCEPTION 'Only the assigned artist can confirm a pending booking';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_update_rules ON public.bookings;
CREATE TRIGGER trg_bookings_update_rules
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_booking_update_rules();

-- ============================================================================
-- NON-RECURSIVE SECURITY DEFINER RLS HELPERS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_open_sos_manager(p_manager_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.sos_alerts s
    WHERE s.status = 'open' AND s.manager_id = p_manager_id
  );
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.artist_portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sos_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- PROFILES policies (zero self/mutual RLS recursion)
DROP POLICY IF EXISTS "Public can view artist profiles" ON public.profiles;
CREATE POLICY "Public can view artist profiles"
  ON public.profiles FOR SELECT
  USING (
    role = 'artist'
    OR auth.uid() = id
    OR EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE (b.manager_id = auth.uid() AND b.artist_id = profiles.id)
         OR (b.artist_id = auth.uid() AND b.manager_id = profiles.id)
    )
    OR EXISTS (
      SELECT 1 FROM public.messages m
      WHERE (m.sender_id = auth.uid() AND m.receiver_id = profiles.id)
         OR (m.receiver_id = auth.uid() AND m.sender_id = profiles.id)
    )
    OR EXISTS (
      SELECT 1 FROM public.reviews r
      WHERE r.manager_id = profiles.id
    )
    OR (
      public.current_user_role() = 'artist'
      AND public.is_open_sos_manager(profiles.id)
    )
  );

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = public.current_user_role()
  );

-- ARTIST PORTFOLIOS policies
DROP POLICY IF EXISTS "Anyone can view artist portfolios" ON public.artist_portfolios;
CREATE POLICY "Anyone can view artist portfolios"
  ON public.artist_portfolios FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Artists can create own portfolio" ON public.artist_portfolios;
CREATE POLICY "Artists can create own portfolio"
  ON public.artist_portfolios FOR INSERT
  WITH CHECK (
    auth.uid() = artist_id
    AND public.current_user_role() = 'artist'
  );

DROP POLICY IF EXISTS "Artists can update own portfolio" ON public.artist_portfolios;
CREATE POLICY "Artists can update own portfolio"
  ON public.artist_portfolios FOR UPDATE
  USING (auth.uid() = artist_id)
  WITH CHECK (auth.uid() = artist_id);

DROP POLICY IF EXISTS "Artists can delete own portfolio" ON public.artist_portfolios;
CREATE POLICY "Artists can delete own portfolio"
  ON public.artist_portfolios FOR DELETE
  USING (auth.uid() = artist_id);

-- BOOKINGS policies
DROP POLICY IF EXISTS "Participants can view bookings" ON public.bookings;
CREATE POLICY "Participants can view bookings"
  ON public.bookings FOR SELECT
  USING (auth.uid() = manager_id OR auth.uid() = artist_id);

DROP POLICY IF EXISTS "Managers can create booking requests" ON public.bookings;
CREATE POLICY "Managers can create booking requests"
  ON public.bookings FOR INSERT
  WITH CHECK (
    auth.uid() = manager_id
    AND public.current_user_role() = 'manager'
  );

DROP POLICY IF EXISTS "Participants can update booking status" ON public.bookings;
CREATE POLICY "Participants can update booking status"
  ON public.bookings FOR UPDATE
  USING (auth.uid() = manager_id OR auth.uid() = artist_id)
  WITH CHECK (auth.uid() = manager_id OR auth.uid() = artist_id);

-- SOS ALERTS policies
DROP POLICY IF EXISTS "Managers and eligible artists can view SOS alerts" ON public.sos_alerts;
CREATE POLICY "Managers and eligible artists can view SOS alerts"
  ON public.sos_alerts FOR SELECT
  USING (
    auth.uid() = manager_id
    OR auth.uid() = claimed_by
    OR (
      status = 'open'
      AND public.current_user_role() = 'artist'
    )
  );

DROP POLICY IF EXISTS "Managers can create SOS alerts" ON public.sos_alerts;
CREATE POLICY "Managers can create SOS alerts"
  ON public.sos_alerts FOR INSERT
  WITH CHECK (
    auth.uid() = manager_id
    AND public.current_user_role() = 'manager'
  );

DROP POLICY IF EXISTS "Managers can expire own SOS alerts" ON public.sos_alerts;
CREATE POLICY "Managers can expire own SOS alerts"
  ON public.sos_alerts FOR UPDATE
  USING (auth.uid() = manager_id)
  WITH CHECK (auth.uid() = manager_id);

-- MESSAGES policies
DROP POLICY IF EXISTS "Participants can view messages" ON public.messages;
CREATE POLICY "Participants can view messages"
  ON public.messages FOR SELECT
  USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

DROP POLICY IF EXISTS "Users can send messages as themselves" ON public.messages;
CREATE POLICY "Users can send messages as themselves"
  ON public.messages FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

DROP POLICY IF EXISTS "Receivers can mark messages as read" ON public.messages;
CREATE POLICY "Receivers can mark messages as read"
  ON public.messages FOR UPDATE
  USING (auth.uid() = receiver_id)
  WITH CHECK (auth.uid() = receiver_id);

-- REVIEWS policies
DROP POLICY IF EXISTS "Anyone can read reviews" ON public.reviews;
CREATE POLICY "Anyone can read reviews"
  ON public.reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Managers can create reviews for completed bookings" ON public.reviews;
CREATE POLICY "Managers can create reviews for completed bookings"
  ON public.reviews FOR INSERT
  WITH CHECK (
    auth.uid() = manager_id
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = reviews.booking_id
        AND b.manager_id = auth.uid()
        AND b.artist_id = reviews.artist_id
        AND b.status = 'completed'
    )
  );

-- ============================================================================
-- ATOMIC FIRST-TO-CLAIM SOS RPC TRANSACTION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.claim_sos_alert(p_sos_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_artist_id UUID := auth.uid();
  v_artist_role public.user_role;
  v_alert public.sos_alerts%ROWTYPE;
  v_booking_id UUID;
BEGIN
  IF v_artist_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT role INTO v_artist_role FROM public.profiles WHERE id = v_artist_id;
  IF v_artist_role IS DISTINCT FROM 'artist' THEN
    RAISE EXCEPTION 'Only artist accounts can claim an SOS gig';
  END IF;

  -- Lock the SOS row exclusively so concurrent claims serialize cleanly
  SELECT * INTO v_alert
  FROM public.sos_alerts
  WHERE id = p_sos_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'SOS alert not found');
  END IF;

  IF v_alert.status <> 'open' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'This urgent gig has already been claimed or closed',
      'status', v_alert.status
    );
  END IF;

  IF v_alert.expires_at < now() THEN
    UPDATE public.sos_alerts SET status = 'expired' WHERE id = p_sos_id;
    RETURN jsonb_build_object(
      'success', false,
      'error', 'This SOS alert has expired',
      'status', 'expired'
    );
  END IF;

  UPDATE public.sos_alerts
  SET status = 'claimed',
      claimed_by = v_artist_id,
      claimed_at = now()
  WHERE id = p_sos_id;

  INSERT INTO public.bookings (
    manager_id,
    artist_id,
    event_date,
    venue_address,
    city,
    event_type,
    agreed_price,
    notes,
    status,
    is_sos_booking,
    sos_alert_id
  ) VALUES (
    v_alert.manager_id,
    v_artist_id,
    v_alert.event_date,
    v_alert.venue_address,
    v_alert.city,
    v_alert.event_type,
    v_alert.offered_price,
    v_alert.notes,
    'confirmed',
    true,
    v_alert.id
  )
  RETURNING id INTO v_booking_id;

  INSERT INTO public.messages (sender_id, receiver_id, booking_id, content)
  VALUES (
    v_artist_id,
    v_alert.manager_id,
    v_booking_id,
    'SOS Gig Claimed! I have accepted your urgent ' || v_alert.required_category ||
    ' alert for ' || v_alert.venue_address || ', ' || v_alert.city ||
    '. Booking confirmed — please share venue entry and soundcheck contact here.'
  );

  RETURN jsonb_build_object(
    'success', true,
    'sos_id', v_alert.id,
    'booking_id', v_booking_id,
    'manager_id', v_alert.manager_id
  );
END;
$$;

-- ============================================================================
-- REALTIME PUBLICATION
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'sos_alerts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.sos_alerts;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'bookings'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
  END IF;
END $$;
