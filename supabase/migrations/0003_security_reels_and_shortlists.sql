-- ============================================================================
-- ShowWale: Migration 0003 - Integrity Triggers, Tightened RLS, Safe Reviews,
-- Concurrent-Safe SOS Claims & Event Manager Shortlists
-- ============================================================================

-- 1. Advance tracking & safe review display metadata
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS advance_paid BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS reviewer_name TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS reviewer_city TEXT DEFAULT '';

CREATE OR REPLACE FUNCTION public.populate_review_display_meta()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name TEXT;
  v_city TEXT;
BEGIN
  SELECT full_name, city INTO v_name, v_city
  FROM public.profiles
  WHERE id = NEW.manager_id;

  IF COALESCE(NULLIF(trim(NEW.reviewer_name), ''), '') = '' THEN
    NEW.reviewer_name := COALESCE(NULLIF(trim(v_name), ''), 'Punjab Event Host');
  END IF;
  IF COALESCE(NULLIF(trim(NEW.reviewer_city), ''), '') = '' THEN
    NEW.reviewer_city := COALESCE(NULLIF(trim(v_city), ''), 'Punjab');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_populate_meta ON public.reviews;
CREATE TRIGGER trg_reviews_populate_meta
  BEFORE INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.populate_review_display_meta();

-- Backfill existing review metadata safely
UPDATE public.reviews r
SET
  reviewer_name = COALESCE(NULLIF(trim(p.full_name), ''), 'Punjab Event Host'),
  reviewer_city = COALESCE(NULLIF(trim(p.city), ''), 'Punjab')
FROM public.profiles p
WHERE p.id = r.manager_id
  AND (r.reviewer_name IS NULL OR r.reviewer_name = '');

-- 2. Tighten profiles RLS: remove global reviewer exposure while preserving active participant lookup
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
    OR (
      public.current_user_role() = 'artist'
      AND public.is_open_sos_manager(profiles.id)
    )
  );

-- 3. Protect artist_portfolios trust fields (is_verified, rating_avg, review_count) from client tampering
CREATE OR REPLACE FUNCTION public.enforce_portfolio_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow admin SQL or nested triggers (e.g., trg_reviews_sync_stats)
  IF auth.uid() IS NULL OR pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_verified := false;
    NEW.rating_avg := 4.90;
    NEW.review_count := 0;
    RETURN NEW;
  END IF;

  NEW.is_verified := OLD.is_verified;
  NEW.rating_avg := OLD.rating_avg;
  NEW.review_count := OLD.review_count;
  NEW.artist_id := OLD.artist_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_artist_portfolios_integrity ON public.artist_portfolios;
CREATE TRIGGER trg_artist_portfolios_integrity
  BEFORE INSERT OR UPDATE ON public.artist_portfolios
  FOR EACH ROW EXECUTE FUNCTION public.enforce_portfolio_integrity();

-- 4. Harden bookings state transitions & freeze confirmed event logistics
CREATE OR REPLACE FUNCTION public.enforce_booking_update_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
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

  IF OLD.status IN ('cancelled', 'completed') AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Closed bookings cannot transition to another status';
  END IF;

  IF NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'confirmed' THEN
    RAISE EXCEPTION 'Only confirmed bookings can be marked completed';
  END IF;

  IF OLD.status = 'confirmed' AND (
       NEW.event_date IS DISTINCT FROM OLD.event_date
       OR NEW.venue_address IS DISTINCT FROM OLD.venue_address
       OR NEW.city IS DISTINCT FROM OLD.city
       OR NEW.event_type IS DISTINCT FROM OLD.event_type
     ) THEN
    RAISE EXCEPTION 'Confirmed booking logistics cannot be modified';
  END IF;

  IF v_uid = OLD.manager_id AND OLD.status = 'pending' AND NEW.status = 'confirmed' THEN
    RAISE EXCEPTION 'Only the assigned artist can confirm a pending booking';
  END IF;

  IF NEW.advance_paid IS DISTINCT FROM OLD.advance_paid
     AND v_uid NOT IN (OLD.manager_id, OLD.artist_id) THEN
    RAISE EXCEPTION 'Only booking participants can update advance payment status';
  END IF;

  RETURN NEW;
END;
$$;

-- 5. Harden claim_sos_alert to prevent SOS self-claim and schedule overlaps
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

  SELECT * INTO v_alert
  FROM public.sos_alerts
  WHERE id = p_sos_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'SOS alert not found');
  END IF;

  IF v_alert.manager_id = v_artist_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Cannot claim your own SOS alert');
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

  IF EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.artist_id = v_artist_id
      AND b.status = 'confirmed'
      AND abs(extract(epoch FROM (b.event_date - v_alert.event_date))) < 14400
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'You already have a confirmed booking around this time'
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

-- 6. Event Manager Shortlists (Saved Artists)
CREATE TABLE IF NOT EXISTS public.shortlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (manager_id, artist_id)
);

CREATE INDEX IF NOT EXISTS idx_shortlists_manager ON public.shortlists(manager_id, created_at DESC);

ALTER TABLE public.shortlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Managers manage own shortlist" ON public.shortlists;
CREATE POLICY "Managers manage own shortlist"
  ON public.shortlists FOR ALL
  USING (auth.uid() = manager_id)
  WITH CHECK (auth.uid() = manager_id AND public.current_user_role() = 'manager');
