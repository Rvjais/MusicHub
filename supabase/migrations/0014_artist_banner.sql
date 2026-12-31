-- ============================================================================
-- MehfilAdda: Migration 0014 - The banner at the top of an artist's profile
-- Safe to run more than once. Run after 0013.
-- ============================================================================
BEGIN;

-- The picture itself is in the "portfolios" bucket, in the artist's own folder.
-- Empty means the profile shows the artist's first stage photo, as before.
ALTER TABLE public.artist_portfolios
  ADD COLUMN IF NOT EXISTS cover_url TEXT
  CHECK (cover_url IS NULL OR char_length(cover_url) <= 2000);

COMMIT;
