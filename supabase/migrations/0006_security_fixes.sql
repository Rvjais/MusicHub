-- ============================================================================
-- MehfilAdda: Migration 0006 - Security fixes & in-app account deletion
-- Safe to run more than once. Run after 0001-0005 (re-running 0001-0005 later
-- would undo parts of this file, so always finish with this one).
-- ============================================================================
BEGIN;

-- 1. Internal helper: Supabase grants EXECUTE to anon/authenticated directly, so
--    the earlier "REVOKE ... FROM PUBLIC" left it callable by anyone.
REVOKE ALL ON FUNCTION public.upsert_completed_event_entry(UUID, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.submit_artist_service_feedback(UUID, INT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.claim_sos_alert(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_artist_service_feedback(UUID, INT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.claim_sos_alert(UUID) TO authenticated;

-- 2. Phone numbers and notification tokens are private. Only these columns can be
--    read through the API; a new public column must be added to this list.
REVOKE SELECT ON public.profiles FROM anon, authenticated;
GRANT SELECT (id, role, full_name, city, avatar_url, created_at, updated_at)
  ON public.profiles TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_my_phone()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT phone FROM public.profiles WHERE id = auth.uid();
$$;
REVOKE ALL ON FUNCTION public.get_my_phone() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_phone() TO authenticated;

-- 3. Completed events are public, so never store the client's name, venue or fee.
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
  v_entry JSONB := p_entry - 'manager_name' - 'venue_address' - 'agreed_price';
  v_booking_id TEXT := p_entry->>'booking_id';
  v_existing JSONB;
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
      v_updated := v_updated || jsonb_build_array(v_item || v_entry);
      v_found := true;
    ELSE
      v_updated := v_updated || jsonb_build_array(v_item);
    END IF;
  END LOOP;

  IF NOT v_found THEN
    v_updated := jsonb_build_array(v_entry) || v_existing;
  END IF;

  PERFORM set_config('showwale.system_portfolio_write', 'true', true);
  UPDATE public.artist_portfolios
  SET completed_events = v_updated
  WHERE artist_id = p_artist_id;
  PERFORM set_config('showwale.system_portfolio_write', 'false', true);
END;
$$;

-- Remove those details from events that were already saved.
UPDATE public.artist_portfolios p
SET completed_events = (
  SELECT COALESCE(
    jsonb_agg(e.item - 'manager_name' - 'venue_address' - 'agreed_price' ORDER BY e.ord),
    '[]'::jsonb
  )
  FROM jsonb_array_elements(p.completed_events) WITH ORDINALITY AS e(item, ord)
)
WHERE jsonb_array_length(p.completed_events) > 0;

-- 4. New bookings always start as a pending request to a real artist.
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
    AND event_date > now()
    AND EXISTS (
      SELECT 1 FROM public.artist_portfolios ap
      WHERE ap.artist_id = bookings.artist_id
    )
  );

REVOKE UPDATE ON public.bookings FROM anon, authenticated;
GRANT UPDATE (status, advance_paid) ON public.bookings TO authenticated;

-- 5. One confirmed show per artist within any 4-hour window, even when two
--    requests are accepted at the same moment.
CREATE OR REPLACE FUNCTION public.enforce_no_double_booking()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status <> 'confirmed'
     OR (TG_OP = 'UPDATE' AND OLD.status = 'confirmed') THEN
    RETURN NEW;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext(NEW.artist_id::text));

  IF EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.artist_id = NEW.artist_id
      AND b.id <> NEW.id
      AND b.status = 'confirmed'
      AND abs(extract(epoch FROM (b.event_date - NEW.event_date))) < 14400
  ) THEN
    RAISE EXCEPTION 'You already have a confirmed booking around this time';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_no_double_booking ON public.bookings;
CREATE TRIGGER trg_bookings_no_double_booking
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_no_double_booking();

-- 6. The reviewer's name and city always come from their own profile.
REVOKE INSERT, UPDATE ON public.reviews FROM anon, authenticated;
GRANT INSERT (booking_id, manager_id, artist_id, rating, comment)
  ON public.reviews TO authenticated;

-- 7. Receivers can mark a message as read, never change its text.
REVOKE UPDATE ON public.messages FROM anon, authenticated;
GRANT UPDATE (is_read) ON public.messages TO authenticated;

-- 8. SOS alerts start open; the owner can only close an open one. Claims happen
--    through claim_sos_alert(), which records the artist who really accepted.
DROP POLICY IF EXISTS "Managers can create SOS alerts" ON public.sos_alerts;
CREATE POLICY "Managers can create SOS alerts"
  ON public.sos_alerts FOR INSERT
  WITH CHECK (
    auth.uid() = manager_id
    AND public.current_user_role() = 'manager'
    AND status = 'open'
    AND claimed_by IS NULL
    AND claimed_at IS NULL
    AND expires_at <= now() + interval '6 hours'
  );

DROP POLICY IF EXISTS "Managers can expire own SOS alerts" ON public.sos_alerts;
CREATE POLICY "Managers can expire own SOS alerts"
  ON public.sos_alerts FOR UPDATE
  USING (auth.uid() = manager_id AND status = 'open')
  WITH CHECK (auth.uid() = manager_id AND status = 'expired');

REVOKE UPDATE ON public.sos_alerts FROM anon, authenticated;
GRANT UPDATE (status) ON public.sos_alerts TO authenticated;

-- 9. In-app account deletion. Uploaded files are removed by the app through the
--    Storage API, because Supabase does not allow deleting them from SQL.
CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.bookings
    WHERE (manager_id = v_uid OR artist_id = v_uid)
      AND status = 'confirmed'
      AND event_date > now()
  ) THEN
    RAISE EXCEPTION 'Cancel your upcoming confirmed bookings before deleting your account';
  END IF;

  -- Bookings go first: removing an SOS alert would otherwise try to edit them.
  DELETE FROM public.bookings WHERE manager_id = v_uid OR artist_id = v_uid;
  DELETE FROM auth.users WHERE id = v_uid;
END;
$$;
REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

COMMIT;
