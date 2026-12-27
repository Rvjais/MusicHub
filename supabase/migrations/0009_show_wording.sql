-- "Gig" is now called "show" everywhere, including the messages this function writes.
-- Only the wording changes; the rest is the same as in 0003.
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
    RAISE EXCEPTION 'Only artist accounts can claim an SOS show';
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
      'error', 'This urgent show has already been claimed or closed',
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
    'SOS Show Claimed! I have accepted your urgent ' || v_alert.required_category ||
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
