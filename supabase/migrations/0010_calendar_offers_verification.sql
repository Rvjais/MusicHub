-- ============================================================================
-- MehfilAdda: Migration 0010 - Artist calendar, price offers, verified badge
-- Safe to run more than once. Run after 0009.
-- ============================================================================
BEGIN;

-- 1. ARTIST CALENDAR ---------------------------------------------------------
-- Days an artist can't perform. Days with a confirmed show are added on the fly.
CREATE TABLE IF NOT EXISTS public.artist_busy_dates (
  artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  PRIMARY KEY (artist_id, day)
);
CREATE INDEX IF NOT EXISTS idx_artist_busy_dates_day ON public.artist_busy_dates(day);
ALTER TABLE public.artist_busy_dates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.artist_busy_dates FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.artist_busy_dates TO authenticated;

DROP POLICY IF EXISTS "Artists manage own busy dates" ON public.artist_busy_dates;
CREATE POLICY "Artists manage own busy dates"
  ON public.artist_busy_dates FOR ALL
  USING (auth.uid() = artist_id)
  WITH CHECK (
    auth.uid() = artist_id
    AND public.current_user_role() = 'artist'
    AND day BETWEEN current_date - 1 AND current_date + 730
  );

-- Only says that a day is taken, never by whom or where.
CREATE OR REPLACE FUNCTION public.artist_busy_days(p_from DATE, p_to DATE, p_artist UUID DEFAULT NULL)
RETURNS TABLE (artist_id UUID, day DATE, has_show BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT x.artist_id, x.day, bool_or(x.has_show)
  FROM (
    SELECT d.artist_id, d.day, false AS has_show
    FROM public.artist_busy_dates d
    WHERE d.day BETWEEN p_from AND LEAST(p_to, p_from + 400)
    UNION ALL
    SELECT b.artist_id, (b.event_date AT TIME ZONE 'Asia/Kolkata')::date, true
    FROM public.bookings b
    WHERE b.status = 'confirmed'
      AND (b.event_date AT TIME ZONE 'Asia/Kolkata')::date BETWEEN p_from AND LEAST(p_to, p_from + 400)
  ) x
  WHERE p_artist IS NULL OR x.artist_id = p_artist
  GROUP BY x.artist_id, x.day;
$$;
REVOKE ALL ON FUNCTION public.artist_busy_days(DATE, DATE, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.artist_busy_days(DATE, DATE, UUID) TO authenticated;

-- No requests for a day the artist has marked as busy.
CREATE OR REPLACE FUNCTION public.enforce_artist_not_busy()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT NEW.is_sos_booking AND EXISTS (
    SELECT 1 FROM public.artist_busy_dates d
    WHERE d.artist_id = NEW.artist_id
      AND d.day = (NEW.event_date AT TIME ZONE 'Asia/Kolkata')::date
  ) THEN
    RAISE EXCEPTION 'This artist is busy on that day. Please choose another date.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_bookings_artist_not_busy ON public.bookings;
CREATE TRIGGER trg_bookings_artist_not_busy
  BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_artist_not_busy();

-- 2. PRICE OFFERS ------------------------------------------------------------
-- The price an artist asks for instead of the one in the request.
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS artist_offer NUMERIC(12, 2)
  CHECK (artist_offer > 0);

DROP POLICY IF EXISTS "Managers can create booking requests" ON public.bookings;
CREATE POLICY "Managers can create booking requests"
  ON public.bookings FOR INSERT
  WITH CHECK (
    auth.uid() = manager_id
    AND public.current_user_role() = 'manager'
    AND status = 'pending'
    AND is_sos_booking = false
    AND sos_alert_id IS NULL
    AND advance_paid = false
    AND artist_offer IS NULL
    AND event_date > now()
    AND EXISTS (
      SELECT 1 FROM public.artist_portfolios ap
      WHERE ap.artist_id = bookings.artist_id
    )
  );

-- As in 0003, plus: answer_price_offer() may change the price, and an offer
-- ends once the booking is confirmed or cancelled.
CREATE OR REPLACE FUNCTION public.enforce_booking_update_rules()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF NEW.status <> 'pending' THEN
    NEW.artist_offer := NULL;
  END IF;

  IF v_uid IS NULL OR current_setting('showwale.system_booking_write', true) = 'true' THEN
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

CREATE OR REPLACE FUNCTION public.make_price_offer(p_booking UUID, p_price NUMERIC)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF p_price IS NULL OR p_price < 1 OR p_price > 99999999 THEN
    RAISE EXCEPTION 'Enter a valid price';
  END IF;
  UPDATE public.bookings SET artist_offer = round(p_price)
  WHERE id = p_booking AND artist_id = auth.uid() AND status = 'pending' AND event_date > now();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This request is no longer open';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.make_price_offer(UUID, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.make_price_offer(UUID, NUMERIC) TO authenticated;

-- Accepting confirms the booking, because the artist named the price. p_price is
-- the one the manager saw, so a newer offer is never accepted by accident.
CREATE OR REPLACE FUNCTION public.answer_price_offer(p_booking UUID, p_price NUMERIC, p_accept BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM set_config('showwale.system_booking_write', 'true', true);
  UPDATE public.bookings
  SET agreed_price = CASE WHEN p_accept THEN artist_offer ELSE agreed_price END,
      status = CASE WHEN p_accept THEN 'confirmed'::public.booking_status ELSE status END,
      artist_offer = NULL
  WHERE id = p_booking AND manager_id = auth.uid() AND status = 'pending'
    AND artist_offer = p_price AND (NOT p_accept OR event_date > now());
  IF NOT FOUND THEN
    RAISE EXCEPTION 'This offer has changed or is no longer open';
  END IF;
  PERFORM set_config('showwale.system_booking_write', 'false', true);
END;
$$;
REVOKE ALL ON FUNCTION public.answer_price_offer(UUID, NUMERIC, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.answer_price_offer(UUID, NUMERIC, BOOLEAN) TO authenticated;

-- 3. VERIFIED BADGE ----------------------------------------------------------
-- The people who check artists. Added by hand in the SQL editor (see README).
CREATE TABLE IF NOT EXISTS public.app_admins (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE
);
ALTER TABLE public.app_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_admins FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.is_app_admin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_admins WHERE user_id = auth.uid());
$$;
REVOKE ALL ON FUNCTION public.is_app_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_app_admin() TO authenticated;

CREATE TABLE IF NOT EXISTS public.verification_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  id_path TEXT NOT NULL,
  video_path TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
  reason TEXT CHECK (char_length(reason) <= 300),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_verification_one_pending
  ON public.verification_requests(artist_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_verification_artist
  ON public.verification_requests(artist_id, created_at DESC);
ALTER TABLE public.verification_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.verification_requests FROM anon, authenticated;
GRANT SELECT ON public.verification_requests TO authenticated;

DROP POLICY IF EXISTS "Artists and admins read verification requests" ON public.verification_requests;
CREATE POLICY "Artists and admins read verification requests"
  ON public.verification_requests FOR SELECT
  USING (auth.uid() = artist_id OR public.is_app_admin());

CREATE OR REPLACE FUNCTION public.request_verification(p_id_path TEXT, p_video_path TEXT)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_me UUID := auth.uid();
  v_id UUID;
BEGIN
  IF public.current_user_role() IS DISTINCT FROM 'artist' THEN
    RAISE EXCEPTION 'Artist account required';
  END IF;
  IF p_id_path NOT LIKE v_me || '/%' OR p_video_path NOT LIKE v_me || '/%'
     OR p_id_path IS NULL OR p_video_path IS NULL THEN
    RAISE EXCEPTION 'Add a photo of your ID and a video';
  END IF;
  IF EXISTS (SELECT 1 FROM public.artist_portfolios WHERE artist_id = v_me AND is_verified) THEN
    RAISE EXCEPTION 'You are already verified';
  END IF;
  IF EXISTS (SELECT 1 FROM public.verification_requests WHERE artist_id = v_me AND status = 'pending') THEN
    RAISE EXCEPTION 'Your request is already being checked';
  END IF;
  INSERT INTO public.verification_requests (artist_id, id_path, video_path)
  VALUES (v_me, p_id_path, p_video_path)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.request_verification(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_verification(TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_verification(p_request UUID, p_approve BOOLEAN, p_reason TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_artist UUID;
BEGIN
  IF NOT public.is_app_admin() THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  UPDATE public.verification_requests
  SET status = CASE WHEN p_approve THEN 'approved' ELSE 'declined' END,
      reason = CASE WHEN p_approve THEN NULL ELSE NULLIF(trim(left(p_reason, 300)), '') END,
      reviewed_at = now()
  WHERE id = p_request AND status = 'pending'
  RETURNING artist_id INTO v_artist;
  IF v_artist IS NULL THEN
    RAISE EXCEPTION 'This request was already answered';
  END IF;
  IF p_approve THEN
    PERFORM set_config('showwale.system_portfolio_write', 'true', true);
    UPDATE public.artist_portfolios SET is_verified = true WHERE artist_id = v_artist;
    PERFORM set_config('showwale.system_portfolio_write', 'false', true);
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.review_verification(UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_verification(UUID, BOOLEAN, TEXT) TO authenticated;

-- IDs are private: only the artist and the admins can open them, and the app
-- deletes them once the request is answered.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('verification', 'verification', false, 52428800,
        ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'])
ON CONFLICT (id) DO UPDATE
  SET public = false, file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Artists add own verification files" ON storage.objects;
CREATE POLICY "Artists add own verification files"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'verification' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "Artists and admins open verification files" ON storage.objects;
CREATE POLICY "Artists and admins open verification files"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'verification'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_app_admin()));
DROP POLICY IF EXISTS "Artists and admins delete verification files" ON storage.objects;
CREATE POLICY "Artists and admins delete verification files"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'verification'
    AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_app_admin()));

COMMIT;
