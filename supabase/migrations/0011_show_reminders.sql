-- ============================================================================
-- MehfilAdda: Migration 0011 - Show reminders
-- Every 15 minutes the database calls the show-reminders function, which sends
-- whatever is due. Deploy that function first. Safe to run more than once.
-- ============================================================================
DO $$
BEGIN
  -- Not there on a plain local Postgres.
  IF NOT EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    RAISE NOTICE 'pg_cron is not available, so no reminders are scheduled';
    RETURN;
  END IF;
  CREATE EXTENSION IF NOT EXISTS pg_cron;
  CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;
  -- The same name replaces the earlier schedule.
  PERFORM cron.schedule('show-reminders', '*/15 * * * *', $job$
    SELECT net.http_post(
      url := 'https://tonkmqasvavwoxcaqwzu.supabase.co/functions/v1/show-reminders',
      headers := '{"Content-Type": "application/json"}'::jsonb,
      body := '{}'::jsonb
    );
  $job$);
END $$;
