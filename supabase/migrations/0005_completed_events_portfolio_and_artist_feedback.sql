-- ============================================================================
-- ShowWale: Migration 0005 - Completed Events Portfolio & Artist Feedback
-- ============================================================================

-- 1. Publicly visible completed-events track record stored on artist_portfolios
ALTER TABLE public.artist_portfolios
  ADD COLUMN IF NOT EXISTS completed_events JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 2. Extend enforce_portfolio_integrity so clients cannot forge completed_events directly
CREATE OR REPLACE FUNCTION public.enforce_portfolio_integrity()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL
     OR pg_trigger_depth() > 1
     OR current_setting('showwale.system_portfolio_write', true) = 'true' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_verified := false;
    NEW.rating_avg := 4.90;
    NEW.review_count := 0;
    NEW.completed_events := '[]'::jsonb;
    RETURN NEW;
  END IF;

  NEW.is_verified := OLD.is_verified;
  NEW.rating_avg := OLD.rating_avg;
  NEW.review_count := OLD.review_count;
  NEW.completed_events := COALESCE(OLD.completed_events, '[]'::jsonb);
  NEW.artist_id := OLD.artist_id;
  RETURN NEW;
END;
$$;

-- 3. Internal helper to upsert a booking record into artist_portfolios.completed_events
CREATE OR REPLACE FUNCTION public.upsert_completed_event_entry(
  p_artist_id UUID,
  p_entry JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking_id TEXT := p_entry->>'booking_id';
  v_existing JSONB;
  v_merged JSONB;
  v_updated JSONB := '[]'::jsonb;
  v_item JSONB;
  v_found BOOLEAN := false;
BEGIN
  SELECT COALESCE(completed_events, '[]'::jsonb)
  INTO v_existing
  FROM public.artist_portfolios
  WHERE artist_id = p_artist_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(v_existing)
  LOOP
    IF v_item->>'booking_id' = v_booking_id THEN
      v_merged := v_item || p_entry;
      v_updated := v_updated || jsonb_build_array(v_merged);
      v_found := true;
    ELSE
      v_updated := v_updated || jsonb_build_array(v_item);
    END IF;
  END LOOP;

  IF NOT v_found THEN
    v_updated := jsonb_build_array(p_entry) || v_existing;
  END IF;

  PERFORM set_config('showwale.system_portfolio_write', 'true', true);
  UPDATE public.artist_portfolios
  SET completed_events = v_updated
  WHERE artist_id = p_artist_id;
  PERFORM set_config('showwale.system_portfolio_write', 'false', true);
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_completed_event_entry(UUID, JSONB) FROM PUBLIC;

-- 4. Automatically append completed bookings to the artist's portfolio
CREATE OR REPLACE FUNCTION public.sync_completed_booking_to_portfolio()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_manager_name TEXT;
  v_entry JSONB;
BEGIN
  IF NEW.status <> 'completed' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status = 'completed' THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(NULLIF(trim(full_name), ''), 'Event Organizer')
  INTO v_manager_name
  FROM public.profiles
  WHERE id = NEW.manager_id;

  v_entry := jsonb_build_object(
    'booking_id', NEW.id::text,
    'event_type', NEW.event_type,
    'city', NEW.city,
    'venue_address', NEW.venue_address,
    'event_date', NEW.event_date,
    'agreed_price', NEW.agreed_price,
    'is_sos_booking', NEW.is_sos_booking,
    'manager_name', COALESCE(v_manager_name, 'Event Organizer'),
    'completed_at', now()
  );

  PERFORM public.upsert_completed_event_entry(NEW.artist_id, v_entry);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_sync_completed_portfolio ON public.bookings;
CREATE TRIGGER trg_bookings_sync_completed_portfolio
  AFTER INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.sync_completed_booking_to_portfolio();

-- 5. Sync Event Manager reviews onto the matching completed portfolio entry
CREATE OR REPLACE FUNCTION public.sync_review_to_completed_portfolio()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking public.bookings%ROWTYPE;
  v_manager_name TEXT;
  v_entry JSONB;
BEGIN
  SELECT * INTO v_booking
  FROM public.bookings
  WHERE id = NEW.booking_id;

  SELECT COALESCE(NULLIF(trim(full_name), ''), NULLIF(trim(NEW.reviewer_name), ''), 'Event Organizer')
  INTO v_manager_name
  FROM public.profiles
  WHERE id = NEW.manager_id;

  v_entry := jsonb_strip_nulls(jsonb_build_object(
    'booking_id', NEW.booking_id::text,
    'event_type', v_booking.event_type,
    'city', v_booking.city,
    'venue_address', v_booking.venue_address,
    'event_date', v_booking.event_date,
    'agreed_price', v_booking.agreed_price,
    'is_sos_booking', v_booking.is_sos_booking,
    'manager_name', COALESCE(v_manager_name, 'Event Organizer'),
    'completed_at', COALESCE(v_booking.updated_at, now()),
    'manager_rating', NEW.rating,
    'manager_feedback', NEW.comment
  ));

  PERFORM public.upsert_completed_event_entry(NEW.artist_id, v_entry);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_sync_completed_portfolio ON public.reviews;
CREATE TRIGGER trg_reviews_sync_completed_portfolio
  AFTER INSERT OR UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.sync_review_to_completed_portfolio();

-- 6. RPC for artists to rate service & log performance feedback after completing an event
CREATE OR REPLACE FUNCTION public.submit_artist_service_feedback(
  p_booking_id UUID,
  p_rating INT,
  p_feedback TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_booking public.bookings%ROWTYPE;
  v_manager_name TEXT;
  v_clean_feedback TEXT := trim(COALESCE(p_feedback, ''));
  v_entry JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_rating < 1 OR p_rating > 5 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Rating must be between 1 and 5 stars');
  END IF;

  SELECT * INTO v_booking
  FROM public.bookings
  WHERE id = p_booking_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found');
  END IF;

  IF v_booking.artist_id <> v_uid THEN
    RETURN jsonb_build_object('success', false, 'error', 'Only the assigned artist can submit feedback');
  END IF;

  IF v_booking.status <> 'completed' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Complete the event before rating the service');
  END IF;

  SELECT COALESCE(NULLIF(trim(full_name), ''), 'Event Organizer')
  INTO v_manager_name
  FROM public.profiles
  WHERE id = v_booking.manager_id;

  v_entry := jsonb_build_object(
    'booking_id', v_booking.id::text,
    'event_type', v_booking.event_type,
    'city', v_booking.city,
    'venue_address', v_booking.venue_address,
    'event_date', v_booking.event_date,
    'agreed_price', v_booking.agreed_price,
    'is_sos_booking', v_booking.is_sos_booking,
    'manager_name', COALESCE(v_manager_name, 'Event Organizer'),
    'completed_at', COALESCE(v_booking.updated_at, now()),
    'artist_rating', p_rating,
    'artist_feedback', v_clean_feedback
  );

  PERFORM public.upsert_completed_event_entry(v_uid, v_entry);

  RETURN jsonb_build_object('success', true);
END;
$$;

REVOKE ALL ON FUNCTION public.submit_artist_service_feedback(UUID, INT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_artist_service_feedback(UUID, INT, TEXT) TO authenticated;

-- 7. Backfill already-completed bookings and reviews into artist_portfolios.completed_events
DO $$
DECLARE
  r_bk RECORD;
  r_rev RECORD;
  v_mgr_name TEXT;
BEGIN
  FOR r_bk IN
    SELECT * FROM public.bookings WHERE status = 'completed' ORDER BY event_date ASC
  LOOP
    SELECT COALESCE(NULLIF(trim(full_name), ''), 'Event Organizer')
    INTO v_mgr_name
    FROM public.profiles
    WHERE id = r_bk.manager_id;

    PERFORM public.upsert_completed_event_entry(
      r_bk.artist_id,
      jsonb_build_object(
        'booking_id', r_bk.id::text,
        'event_type', r_bk.event_type,
        'city', r_bk.city,
        'venue_address', r_bk.venue_address,
        'event_date', r_bk.event_date,
        'agreed_price', r_bk.agreed_price,
        'is_sos_booking', r_bk.is_sos_booking,
        'manager_name', COALESCE(v_mgr_name, 'Event Organizer'),
        'completed_at', COALESCE(r_bk.updated_at, now())
      )
    );
  END LOOP;

  FOR r_rev IN
    SELECT * FROM public.reviews ORDER BY created_at ASC
  LOOP
    PERFORM public.upsert_completed_event_entry(
      r_rev.artist_id,
      jsonb_build_object(
        'booking_id', r_rev.booking_id::text,
        'manager_rating', r_rev.rating,
        'manager_feedback', r_rev.comment
      )
    );
  END LOOP;
END $$;
