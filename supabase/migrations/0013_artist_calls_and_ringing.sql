-- 0013: artists can call each other, and the caller sees when the phone rings.

BEGIN;

-- 1. WHO CAN CALL ---------------------------------------------------------------
-- Two artists can always call each other. An event manager and an artist need a
-- shared booking, or must both have written. Never after either blocked the other.
CREATE OR REPLACE FUNCTION public.can_call(p_peer UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND p_peer <> auth.uid()
    AND NOT public.is_blocked_with(p_peer)
    AND EXISTS (
      SELECT 1 FROM public.profiles me JOIN public.profiles peer ON peer.id = p_peer
      WHERE me.id = auth.uid()
        AND (
          (me.role = 'artist' AND peer.role = 'artist')
          OR (
            me.role <> peer.role
            AND (
              EXISTS (
                SELECT 1 FROM public.bookings b
                WHERE (b.manager_id = auth.uid() AND b.artist_id = p_peer)
                   OR (b.artist_id = auth.uid() AND b.manager_id = p_peer)
              )
              OR (
                EXISTS (SELECT 1 FROM public.messages
                        WHERE sender_id = auth.uid() AND receiver_id = p_peer)
                AND EXISTS (SELECT 1 FROM public.messages
                            WHERE sender_id = p_peer AND receiver_id = auth.uid())
              )
            )
          )
        )
    );
$$;

-- 2. CALLING, THEN RINGING --------------------------------------------------------
-- Set by the other person's phone once it really rings. Until then it has no
-- internet or is switched off.
ALTER TABLE public.calls ADD COLUMN IF NOT EXISTS ringing_at TIMESTAMPTZ;

-- The random call id is known only to the two people in the call. A browser that
-- rings while MehfilAdda is closed has no sign-in to show, so none is asked for.
CREATE OR REPLACE FUNCTION public.call_ringing(p_call UUID)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.calls SET ringing_at = now()
  WHERE id = p_call AND status = 'ringing' AND ringing_at IS NULL
    AND created_at > now() - interval '70 seconds'
    AND auth.uid() IS DISTINCT FROM caller_id;
$$;
REVOKE ALL ON FUNCTION public.call_ringing(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.call_ringing(UUID) TO anon, authenticated;

-- A phone that comes online late still gets its full ringing time.
CREATE OR REPLACE FUNCTION public.close_stale_calls(p_a UUID, p_b UUID)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.calls
  SET status = CASE WHEN status = 'ringing' THEN 'missed' ELSE 'ended' END, ended_at = now()
  WHERE (caller_id IN (p_a, p_b) OR callee_id IN (p_a, p_b))
    AND ((status = 'ringing' AND COALESCE(ringing_at + interval '50 seconds',
                                          created_at + interval '70 seconds') < now())
      OR (status = 'accepted' AND last_seen_at < now() - interval '75 seconds'));
$$;

CREATE OR REPLACE FUNCTION public.answer_call(p_call UUID, p_device TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_call public.calls;
BEGIN
  UPDATE public.calls
  SET status = 'accepted', answered_at = now(), last_seen_at = now(), answer_device = left(p_device, 64)
  WHERE id = p_call AND callee_id = auth.uid() AND status = 'ringing'
    AND COALESCE(ringing_at, created_at) > now() - interval '70 seconds'
  RETURNING * INTO v_call;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  RETURN to_jsonb(v_call);
END;
$$;

COMMIT;
