-- ============================================================================
-- ShowWale: Migration 0004 - Enable Urgent SOS Gigs by Default for All Artists
-- ============================================================================

ALTER TABLE public.artist_portfolios
  ALTER COLUMN is_sos_available SET DEFAULT true;

UPDATE public.artist_portfolios
SET is_sos_available = true
WHERE is_sos_available IS DISTINCT FROM true;
