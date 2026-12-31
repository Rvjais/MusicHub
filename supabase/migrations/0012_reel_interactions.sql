-- ============================================================================
-- MehfilAdda: Migration 0012 - Likes, comments and saves on reels and photos,
-- a separate switch for showing reels, and event manager profiles
-- Safe to run more than once. Run after 0011.
-- ============================================================================
BEGIN;

-- 1. REELS SWITCH ------------------------------------------------------------
-- Separate from is_available, which only says whether new bookings are welcome.
ALTER TABLE public.artist_portfolios
  ADD COLUMN IF NOT EXISTS show_reels BOOLEAN NOT NULL DEFAULT true;

-- 2. LIKES, SAVES AND COMMENTS -----------------------------------------------
-- A reel or photo is known by its address in the artist's media_urls.
CREATE OR REPLACE FUNCTION public.media_exists(p_artist UUID, p_url TEXT)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.artist_portfolios
    WHERE artist_id = p_artist
      AND media_urls @> jsonb_build_array(jsonb_build_object('url', p_url))
  );
$$;
REVOKE ALL ON FUNCTION public.media_exists(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.media_exists(UUID, TEXT) TO authenticated;

CREATE TABLE IF NOT EXISTS public.media_likes (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL CHECK (char_length(media_url) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, artist_id, media_url)
);
CREATE INDEX IF NOT EXISTS idx_media_likes_media ON public.media_likes(artist_id, media_url);

CREATE TABLE IF NOT EXISTS public.media_saves (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL CHECK (char_length(media_url) <= 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, artist_id, media_url)
);
CREATE INDEX IF NOT EXISTS idx_media_saves_media ON public.media_saves(artist_id, media_url);

CREATE TABLE IF NOT EXISTS public.media_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  artist_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL CHECK (char_length(media_url) <= 2000),
  content TEXT NOT NULL CHECK (char_length(trim(content)) BETWEEN 1 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_media_comments_media
  ON public.media_comments(artist_id, media_url, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_comments_user
  ON public.media_comments(user_id, created_at DESC);

ALTER TABLE public.media_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_comments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.media_likes, public.media_saves, public.media_comments FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.media_likes, public.media_saves TO authenticated;
GRANT SELECT, DELETE ON public.media_comments TO authenticated;
GRANT INSERT (user_id, artist_id, media_url, content) ON public.media_comments TO authenticated;

-- Who liked or saved something is private; get_media_stats() gives the totals.
DROP POLICY IF EXISTS "Users see own likes" ON public.media_likes;
CREATE POLICY "Users see own likes"
  ON public.media_likes FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users like as themselves" ON public.media_likes;
CREATE POLICY "Users like as themselves"
  ON public.media_likes FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND public.media_exists(artist_id, media_url)
    AND NOT public.is_blocked_with(artist_id)
  );
DROP POLICY IF EXISTS "Users remove own likes" ON public.media_likes;
CREATE POLICY "Users remove own likes"
  ON public.media_likes FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users see own saves" ON public.media_saves;
CREATE POLICY "Users see own saves"
  ON public.media_saves FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users save as themselves" ON public.media_saves;
CREATE POLICY "Users save as themselves"
  ON public.media_saves FOR INSERT
  WITH CHECK (auth.uid() = user_id AND public.media_exists(artist_id, media_url));
DROP POLICY IF EXISTS "Users remove own saves" ON public.media_saves;
CREATE POLICY "Users remove own saves"
  ON public.media_saves FOR DELETE USING (auth.uid() = user_id);

-- Others read comments through get_media_comments(), which adds the names.
DROP POLICY IF EXISTS "Authors and artists see comments" ON public.media_comments;
CREATE POLICY "Authors and artists see comments"
  ON public.media_comments FOR SELECT
  USING (auth.uid() IN (user_id, artist_id));
DROP POLICY IF EXISTS "Users comment as themselves" ON public.media_comments;
CREATE POLICY "Users comment as themselves"
  ON public.media_comments FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND public.media_exists(artist_id, media_url)
    AND NOT public.is_blocked_with(artist_id)
  );
DROP POLICY IF EXISTS "Authors and artists remove comments" ON public.media_comments;
CREATE POLICY "Authors and artists remove comments"
  ON public.media_comments FOR DELETE
  USING (auth.uid() IN (user_id, artist_id));

CREATE OR REPLACE FUNCTION public.limit_media_comments()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF (SELECT count(*) FROM public.media_comments
      WHERE user_id = NEW.user_id AND created_at > now() - interval '10 minutes') >= 20 THEN
    RAISE EXCEPTION 'You are commenting too fast. Please wait a few minutes.';
  END IF;
  NEW.content := trim(NEW.content);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_media_comments_limit ON public.media_comments;
CREATE TRIGGER trg_media_comments_limit
  BEFORE INSERT ON public.media_comments
  FOR EACH ROW EXECUTE FUNCTION public.limit_media_comments();

-- When an artist removes a reel or photo, its likes and comments go too.
CREATE OR REPLACE FUNCTION public.forget_removed_media()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_kept TEXT[] := ARRAY(
    SELECT m->>'url' FROM jsonb_array_elements(COALESCE(NEW.media_urls, '[]'::jsonb)) m
    WHERE m->>'url' IS NOT NULL
  );
BEGIN
  DELETE FROM public.media_likes WHERE artist_id = NEW.artist_id AND media_url <> ALL (v_kept);
  DELETE FROM public.media_saves WHERE artist_id = NEW.artist_id AND media_url <> ALL (v_kept);
  DELETE FROM public.media_comments WHERE artist_id = NEW.artist_id AND media_url <> ALL (v_kept);
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS trg_portfolio_forget_media ON public.artist_portfolios;
CREATE TRIGGER trg_portfolio_forget_media
  AFTER UPDATE OF media_urls ON public.artist_portfolios
  FOR EACH ROW WHEN (OLD.media_urls IS DISTINCT FROM NEW.media_urls)
  EXECUTE FUNCTION public.forget_removed_media();

-- Totals for these reels and photos, and what the person asking did.
-- [{"artist_id", "url", "likes", "comments", "liked", "saved"}]; ones with nothing are left out.
CREATE OR REPLACE FUNCTION public.get_media_stats(p_urls TEXT[])
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(s)), '[]'::jsonb)
  FROM (
    SELECT x.artist_id, x.url,
           sum(x.likes)::int AS likes,
           sum(x.comments)::int AS comments,
           bool_or(x.liked) AS liked,
           bool_or(x.saved) AS saved
    FROM (
      SELECT artist_id, media_url AS url, count(*) AS likes, 0 AS comments,
             COALESCE(bool_or(user_id = auth.uid()), false) AS liked, false AS saved
      FROM public.media_likes WHERE media_url = ANY (p_urls[1:500]) GROUP BY artist_id, media_url
      UNION ALL
      SELECT artist_id, media_url, 0, count(*), false, false
      FROM public.media_comments WHERE media_url = ANY (p_urls[1:500]) GROUP BY artist_id, media_url
      UNION ALL
      SELECT artist_id, media_url, 0, 0, false, true
      FROM public.media_saves WHERE media_url = ANY (p_urls[1:500]) AND user_id = auth.uid()
    ) x
    GROUP BY x.artist_id, x.url
  ) s;
$$;
REVOKE ALL ON FUNCTION public.get_media_stats(TEXT[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_media_stats(TEXT[]) TO anon, authenticated;

-- The newest 200 comments with their writers' names, without people the person
-- asking has blocked or been blocked by.
CREATE OR REPLACE FUNCTION public.get_media_comments(p_artist UUID, p_url TEXT)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(c) ORDER BY c.created_at DESC), '[]'::jsonb)
  FROM (
    SELECT mc.id, mc.user_id, mc.content, mc.created_at, p.role,
           COALESCE(ap.stage_name, p.full_name) AS name, p.avatar_url
    FROM public.media_comments mc
    JOIN public.profiles p ON p.id = mc.user_id
    LEFT JOIN public.artist_portfolios ap ON ap.artist_id = mc.user_id
    WHERE mc.artist_id = p_artist AND mc.media_url = p_url
      AND auth.uid() IS NOT NULL
      AND NOT public.is_blocked_with(mc.user_id)
    ORDER BY mc.created_at DESC
    LIMIT 200
  ) c;
$$;
REVOKE ALL ON FUNCTION public.get_media_comments(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_media_comments(UUID, TEXT) TO authenticated;

-- 3. EVENT MANAGER PROFILES --------------------------------------------------
-- Only for people who share a booking or a chat with this event manager, and
-- only totals: never who was booked, where, or for how much.
CREATE OR REPLACE FUNCTION public.get_manager_summary(p_manager UUID)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'completed', (SELECT count(*) FROM public.bookings
                  WHERE manager_id = p_manager AND status = 'completed'),
    'upcoming', (SELECT count(*) FROM public.bookings
                 WHERE manager_id = p_manager AND status = 'confirmed' AND event_date > now())
  )
  WHERE auth.uid() = p_manager
     OR EXISTS (SELECT 1 FROM public.bookings b
                WHERE b.manager_id = p_manager AND b.artist_id = auth.uid())
     OR EXISTS (SELECT 1 FROM public.messages m
                WHERE (m.sender_id = p_manager AND m.receiver_id = auth.uid())
                   OR (m.sender_id = auth.uid() AND m.receiver_id = p_manager));
$$;
REVOKE ALL ON FUNCTION public.get_manager_summary(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_manager_summary(UUID) TO authenticated;

COMMIT;
