-- ============================================================================
-- ShowWale: Migration 0002 - Auth Signup Trigger, Review Stats, Storage Buckets
-- ============================================================================

-- 1. Automatically create profile (and default portfolio for artists) on signup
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

    INSERT INTO public.artist_portfolios (
      artist_id,
      stage_name,
      category,
      cities_covered
    )
    VALUES (
      NEW.id,
      v_stage_name,
      v_category,
      ARRAY[v_city]
    )
    ON CONFLICT (artist_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Recompute artist rating_avg & review_count on review insert/delete
CREATE OR REPLACE FUNCTION public.sync_artist_rating_stats()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_artist_id UUID;
BEGIN
  v_artist_id := COALESCE(NEW.artist_id, OLD.artist_id);
  UPDATE public.artist_portfolios
  SET
    rating_avg = COALESCE((SELECT ROUND(AVG(rating)::numeric, 2) FROM public.reviews WHERE artist_id = v_artist_id), 4.90),
    review_count = (SELECT COUNT(*)::int FROM public.reviews WHERE artist_id = v_artist_id)
  WHERE artist_id = v_artist_id;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_sync_stats ON public.reviews;
CREATE TRIGGER trg_reviews_sync_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.sync_artist_rating_stats();

-- 3. Storage Buckets for portfolio media and user avatars
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('portfolios', 'portfolios', true, 52428800, ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime']),
  ('avatars', 'avatars', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
DROP POLICY IF EXISTS "Public read portfolios bucket" ON storage.objects;
CREATE POLICY "Public read portfolios bucket"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('portfolios', 'avatars'));

DROP POLICY IF EXISTS "Users upload to own folder in portfolios/avatars" ON storage.objects;
CREATE POLICY "Users upload to own folder in portfolios/avatars"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('portfolios', 'avatars')
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users update own objects in portfolios/avatars" ON storage.objects;
CREATE POLICY "Users update own objects in portfolios/avatars"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('portfolios', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users delete own objects in portfolios/avatars" ON storage.objects;
CREATE POLICY "Users delete own objects in portfolios/avatars"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('portfolios', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
