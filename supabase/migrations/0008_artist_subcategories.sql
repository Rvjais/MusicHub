-- ============================================================================
-- MehfilAdda: Migration 0008 - What exactly an artist does
-- Adds subcategories to portfolios, and saves the ones picked at sign-up along
-- with the event types.
-- ============================================================================

ALTER TABLE public.artist_portfolios
  ADD COLUMN IF NOT EXISTS subcategories TEXT[] NOT NULL DEFAULT '{}'::TEXT[];

ALTER TABLE public.artist_portfolios
  DROP CONSTRAINT IF EXISTS artist_portfolios_subcategories_check;
ALTER TABLE public.artist_portfolios
  ADD CONSTRAINT artist_portfolios_subcategories_check CHECK (cardinality(subcategories) <= 20);

-- Sign-up details come from the person's device, so anything that isn't a short
-- list of short texts is ignored instead of making the sign-up fail.
CREATE OR REPLACE FUNCTION public.signup_list(p_value JSONB)
RETURNS TEXT[]
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT COALESCE(array_agg(item), '{}'::TEXT[])
  FROM (
    SELECT DISTINCT btrim(value) AS item
    FROM jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(p_value) = 'array' THEN p_value ELSE '[]'::JSONB END
    )
    WHERE char_length(btrim(value)) BETWEEN 1 AND 60
    LIMIT 20
  ) items;
$$;
REVOKE ALL ON FUNCTION public.signup_list(JSONB) FROM PUBLIC, anon, authenticated;

-- Same as in 0002, plus subcategories and event types for artists.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_full_name TEXT;
  v_phone TEXT;
  v_city TEXT;
  v_stage_name TEXT;
  v_category TEXT;
  v_event_types TEXT[];
BEGIN
  v_role := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'role', '')::public.user_role,
    'manager'::public.user_role
  );
  v_full_name := COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(COALESCE(NEW.email, 'User'), '@', 1));
  v_phone := COALESCE(NEW.phone, NULLIF(NEW.raw_user_meta_data->>'phone', ''));
  v_city := COALESCE(NULLIF(NEW.raw_user_meta_data->>'city', ''), 'Ludhiana');

  INSERT INTO public.profiles (id, role, full_name, phone, city, avatar_url)
  VALUES (
    NEW.id,
    v_role,
    v_full_name,
    v_phone,
    v_city,
    NULLIF(NEW.raw_user_meta_data->>'avatar_url', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    role = EXCLUDED.role,
    full_name = COALESCE(NULLIF(EXCLUDED.full_name, ''), public.profiles.full_name),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
    city = COALESCE(NULLIF(EXCLUDED.city, ''), public.profiles.city);

  IF v_role = 'artist' THEN
    v_stage_name := COALESCE(NULLIF(NEW.raw_user_meta_data->>'stage_name', ''), v_full_name);
    v_category := COALESCE(NULLIF(NEW.raw_user_meta_data->>'category', ''), 'Singer');
    v_event_types := public.signup_list(NEW.raw_user_meta_data->'event_types');
    IF cardinality(v_event_types) = 0 THEN
      v_event_types := ARRAY['Wedding'];
    END IF;

    INSERT INTO public.artist_portfolios (
      artist_id,
      stage_name,
      category,
      subcategories,
      event_types,
      cities_covered
    )
    VALUES (
      NEW.id,
      v_stage_name,
      v_category,
      public.signup_list(NEW.raw_user_meta_data->'subcategories'),
      v_event_types,
      ARRAY[v_city]
    )
    ON CONFLICT (artist_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;
