-- ============================================================================
-- MehfilAdda: Migration 0007 - Voice calls, notifications and blocking
-- Safe to run more than once. Run after 0006.
-- ============================================================================
BEGIN;

-- 1. BLOCKING ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_blocks FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;

DROP POLICY IF EXISTS "Users manage own blocks" ON public.user_blocks;
CREATE POLICY "Users manage own blocks"
  ON public.user_blocks FOR ALL
  USING (auth.uid() = blocker_id)
  WITH CHECK (auth.uid() = blocker_id);

-- Only answers about the person asking, so nobody can look up who blocked whom
-- between two other people.
CREATE OR REPLACE FUNCTION public.is_blocked_with(p_peer UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_blocks
    WHERE (blocker_id = auth.uid() AND blocked_id = p_peer)
       OR (blocker_id = p_peer AND blocked_id = auth.uid())
  );
$$;
REVOKE ALL ON FUNCTION public.is_blocked_with(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_blocked_with(UUID) TO authenticated;

DROP POLICY IF EXISTS "Users can send messages as themselves" ON public.messages;
CREATE POLICY "Users can send messages as themselves"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = sender_id AND NOT public.is_blocked_with(receiver_id));

-- 2. NOTIFICATION DEVICES ----------------------------------------------------
-- One row per phone or browser. Never readable through the API.
CREATE TABLE IF NOT EXISTS public.push_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('fcm', 'web')),
  token TEXT NOT NULL UNIQUE CHECK (char_length(token) BETWEEN 20 AND 2048),
  p256dh TEXT CHECK (char_length(p256dh) <= 200),
  auth_secret TEXT CHECK (char_length(auth_secret) <= 100),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (kind = 'fcm' OR (p256dh IS NOT NULL AND auth_secret IS NOT NULL AND token LIKE 'https://%'))
);
CREATE INDEX IF NOT EXISTS idx_push_devices_user ON public.push_devices(user_id);
ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.push_devices FROM anon, authenticated;

-- A phone or browser belongs to whoever signed in on it last.
CREATE OR REPLACE FUNCTION public.register_push_device(
  p_kind TEXT, p_token TEXT, p_p256dh TEXT DEFAULT NULL, p_auth TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  INSERT INTO public.push_devices (user_id, kind, token, p256dh, auth_secret)
  VALUES (auth.uid(), p_kind, p_token, p_p256dh, p_auth)
  ON CONFLICT (token) DO UPDATE
    SET user_id = auth.uid(), kind = EXCLUDED.kind, p256dh = EXCLUDED.p256dh,
        auth_secret = EXCLUDED.auth_secret, updated_at = now();
  -- Keep the ten most recent devices.
  DELETE FROM public.push_devices
  WHERE user_id = auth.uid() AND id NOT IN (
    SELECT id FROM public.push_devices WHERE user_id = auth.uid()
    ORDER BY updated_at DESC LIMIT 10
  );
END;
$$;
REVOKE ALL ON FUNCTION public.register_push_device(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_push_device(TEXT, TEXT, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.remove_push_device(p_token TEXT)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  DELETE FROM public.push_devices WHERE token = p_token AND user_id = auth.uid();
$$;
REVOKE ALL ON FUNCTION public.remove_push_device(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remove_push_device(TEXT) TO authenticated;

-- Remembers what was already sent, so nobody can repeat a notification.
CREATE TABLE IF NOT EXISTS public.notifications_sent (
  key TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications_sent ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.notifications_sent FROM anon, authenticated;

-- 3. CALLS -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  caller_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  callee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'ringing'
    CHECK (status IN ('ringing', 'accepted', 'declined', 'cancelled', 'missed', 'ended')),
  answer_device TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  answered_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (caller_id <> callee_id)
);
CREATE INDEX IF NOT EXISTS idx_calls_caller ON public.calls(caller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_calls_callee ON public.calls(callee_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_calls_live ON public.calls(status) WHERE status IN ('ringing', 'accepted');
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.calls FROM anon, authenticated;
GRANT SELECT ON public.calls TO authenticated;

DROP POLICY IF EXISTS "Participants can view calls" ON public.calls;
CREATE POLICY "Participants can view calls"
  ON public.calls FOR SELECT
  USING (auth.uid() = caller_id OR auth.uid() = callee_id);

-- Connection details the two devices swap while a call is live.
CREATE TABLE IF NOT EXISTS public.call_signals (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  call_id UUID NOT NULL REFERENCES public.calls(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  payload JSONB NOT NULL CHECK (pg_column_size(payload) < 32768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_call_signals_call ON public.call_signals(call_id, id);
ALTER TABLE public.call_signals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.call_signals FROM anon, authenticated;
GRANT SELECT, INSERT ON public.call_signals TO authenticated;

DROP POLICY IF EXISTS "Participants can read call signals" ON public.call_signals;
CREATE POLICY "Participants can read call signals"
  ON public.call_signals FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.calls c
    WHERE c.id = call_id AND auth.uid() IN (c.caller_id, c.callee_id)
  ));
DROP POLICY IF EXISTS "Participants can signal in a live call" ON public.call_signals;
CREATE POLICY "Participants can signal in a live call"
  ON public.call_signals FOR INSERT
  WITH CHECK (auth.uid() = sender_id AND EXISTS (
    SELECT 1 FROM public.calls c
    WHERE c.id = call_id AND c.status = 'accepted'
      AND auth.uid() IN (c.caller_id, c.callee_id)
  ));

-- An event manager and an artist who share a booking, or who have both written
-- to each other, and have not blocked each other.
CREATE OR REPLACE FUNCTION public.can_call(p_peer UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM public.profiles me JOIN public.profiles peer ON peer.id = p_peer
      WHERE me.id = auth.uid() AND me.role <> peer.role
    )
    AND NOT public.is_blocked_with(p_peer)
    AND (
      EXISTS (
        SELECT 1 FROM public.bookings b
        WHERE (b.manager_id = auth.uid() AND b.artist_id = p_peer)
           OR (b.artist_id = auth.uid() AND b.manager_id = p_peer)
      )
      OR (
        EXISTS (SELECT 1 FROM public.messages WHERE sender_id = auth.uid() AND receiver_id = p_peer)
        AND EXISTS (SELECT 1 FROM public.messages WHERE sender_id = p_peer AND receiver_id = auth.uid())
      )
    );
$$;
REVOKE ALL ON FUNCTION public.can_call(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_call(UUID) TO authenticated;

-- Closes calls whose devices went away without hanging up.
CREATE OR REPLACE FUNCTION public.close_stale_calls(p_a UUID, p_b UUID)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.calls
  SET status = CASE WHEN status = 'ringing' THEN 'missed' ELSE 'ended' END, ended_at = now()
  WHERE (caller_id IN (p_a, p_b) OR callee_id IN (p_a, p_b))
    AND ((status = 'ringing' AND created_at < now() - interval '50 seconds')
      OR (status = 'accepted' AND last_seen_at < now() - interval '75 seconds'));
$$;
REVOKE ALL ON FUNCTION public.close_stale_calls(UUID, UUID) FROM PUBLIC, anon, authenticated;

-- Returns {call} or {error, call?}. A busy person gets a missed call instead.
CREATE OR REPLACE FUNCTION public.start_call(p_callee UUID)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_me UUID := auth.uid();
  v_call public.calls;
  v_busy BOOLEAN;
BEGIN
  IF v_me IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF NOT public.can_call(p_callee) THEN
    RETURN jsonb_build_object('error', 'not_allowed');
  END IF;

  -- Two people calling each other at the same moment wait for one another here.
  PERFORM pg_advisory_xact_lock(hashtext('call:' || LEAST(v_me, p_callee)::text));
  PERFORM pg_advisory_xact_lock(hashtext('call:' || GREATEST(v_me, p_callee)::text));
  PERFORM public.close_stale_calls(v_me, p_callee);

  IF (SELECT count(*) FROM public.calls
      WHERE caller_id = v_me AND created_at > now() - interval '1 hour') >= 40
     OR (SELECT count(*) FROM public.calls
      WHERE caller_id = v_me AND callee_id = p_callee AND answered_at IS NULL
        AND created_at > now() - interval '10 minutes') >= 5 THEN
    RETURN jsonb_build_object('error', 'too_many');
  END IF;

  IF EXISTS (SELECT 1 FROM public.calls
             WHERE status IN ('ringing', 'accepted') AND v_me IN (caller_id, callee_id)) THEN
    RETURN jsonb_build_object('error', 'already_in_call');
  END IF;

  v_busy := EXISTS (SELECT 1 FROM public.calls
                    WHERE status IN ('ringing', 'accepted') AND p_callee IN (caller_id, callee_id));
  INSERT INTO public.calls (caller_id, callee_id, status, ended_at)
  VALUES (v_me, p_callee,
          CASE WHEN v_busy THEN 'missed' ELSE 'ringing' END,
          CASE WHEN v_busy THEN now() END)
  RETURNING * INTO v_call;

  IF v_busy THEN
    RETURN jsonb_build_object('error', 'busy', 'call', to_jsonb(v_call));
  END IF;
  RETURN jsonb_build_object('call', to_jsonb(v_call));
END;
$$;
REVOKE ALL ON FUNCTION public.start_call(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_call(UUID) TO authenticated;

-- The first device to answer gets the call; the others get NULL.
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
    AND created_at > now() - interval '60 seconds'
  RETURNING * INTO v_call;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  RETURN to_jsonb(v_call);
END;
$$;
REVOKE ALL ON FUNCTION public.answer_call(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.answer_call(UUID, TEXT) TO authenticated;

-- Hang up, decline, cancel, or (p_timeout) give up on an unanswered call.
CREATE OR REPLACE FUNCTION public.end_call(p_call UUID, p_timeout BOOLEAN DEFAULT false)
RETURNS TEXT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_status TEXT;
BEGIN
  UPDATE public.calls
  SET status = CASE
        WHEN status = 'accepted' THEN 'ended'
        WHEN p_timeout THEN 'missed'
        WHEN callee_id = auth.uid() THEN 'declined'
        ELSE 'cancelled'
      END,
      ended_at = now()
  WHERE id = p_call AND auth.uid() IN (caller_id, callee_id)
    AND status IN ('ringing', 'accepted')
  RETURNING status INTO v_status;
  IF v_status IS NOT NULL THEN
    DELETE FROM public.call_signals WHERE call_id = p_call;
  END IF;
  RETURN v_status;
END;
$$;
REVOKE ALL ON FUNCTION public.end_call(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.end_call(UUID, BOOLEAN) TO authenticated;

-- Sent every 20 seconds during a call, so a crashed phone doesn't stay "busy".
CREATE OR REPLACE FUNCTION public.call_heartbeat(p_call UUID)
RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.calls SET last_seen_at = now()
  WHERE id = p_call AND status = 'accepted' AND auth.uid() IN (caller_id, callee_id);
$$;
REVOKE ALL ON FUNCTION public.call_heartbeat(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.call_heartbeat(UUID) TO authenticated;

-- 4. LIVE UPDATES --------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['calls', 'call_signals'] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

COMMIT;
