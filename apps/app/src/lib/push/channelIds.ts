/*
 * Android fixes a channel's sound when it is first created. To change one, give
 * the channel a new id, add the old id to RETIRED in
 * channels.ts, and use the same id in
 * supabase/functions/_shared/push.ts. The sound files are built into the APK
 * (app.json > expo-notifications > sounds).
 */
export const CHANNEL = {
  calls: 'calls-3',
  missed: 'missed-calls-2',
  messages: 'messages-2',
  bookings: 'bookings-2',
  sos: 'sos-2',
} as const;
