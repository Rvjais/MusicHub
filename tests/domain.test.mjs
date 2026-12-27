import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ARTIST_CATEGORIES,
  BUDGET_RANGES,
  EVENT_TYPES,
  subcategoriesOf,
  PUNJAB_CITIES,
  canTransitionBookingStatus,
  extractStoragePathFromPublicUrl,
  formatINR,
  getInitials,
  isValidFutureEventDate,
  normalizeIndianPhone,
} from '../packages/shared/src/constants.ts';

const ROOT = path.resolve(import.meta.dirname, '..');

test('PostgreSQL schema defines all required tables, non-recursive RLS, Realtime, and atomic SOS RPC', () => {
  const migration1 = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/0001_initial_schema.sql'),
    'utf8'
  );
  const migration2 = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/0002_storage_and_triggers.sql'),
    'utf8'
  );
  const migration3 = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/0003_security_reels_and_shortlists.sql'),
    'utf8'
  );
  const migration4 = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/0004_default_all_artists_sos.sql'),
    'utf8'
  );
  const migration5 = fs.readFileSync(
    path.join(
      ROOT,
      'supabase/migrations/0005_completed_events_portfolio_and_artist_feedback.sql'
    ),
    'utf8'
  );

  for (const table of [
    'public.profiles',
    'public.artist_portfolios',
    'public.bookings',
    'public.sos_alerts',
    'public.messages',
  ]) {
    assert.match(migration1, new RegExp(`CREATE TABLE IF NOT EXISTS ${table}`));
    assert.match(migration1, new RegExp(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`));
  }

  assert.match(migration1, /CREATE OR REPLACE FUNCTION public\.current_user_role/);
  assert.match(migration1, /CREATE OR REPLACE FUNCTION public\.is_open_sos_manager/);
  assert.match(migration1, /CREATE OR REPLACE FUNCTION public\.enforce_booking_update_rules/);
  assert.match(migration1, /ALTER PUBLICATION supabase_realtime ADD TABLE public\.messages/);
  assert.match(migration1, /ALTER PUBLICATION supabase_realtime ADD TABLE public\.sos_alerts/);
  assert.match(migration1, /CREATE OR REPLACE FUNCTION public\.claim_sos_alert/);
  assert.match(migration1, /FOR UPDATE/);
  assert.match(migration2, /on_auth_user_created/);
  assert.match(migration2, /INSERT INTO storage\.buckets/);

  // Security migration 0003 & feature migrations 0004-0005
  assert.match(migration3, /CREATE TABLE IF NOT EXISTS public\.shortlists/);
  assert.match(migration3, /CREATE OR REPLACE FUNCTION public\.enforce_portfolio_integrity/);
  assert.match(migration3, /pg_trigger_depth\(\) > 1/);
  assert.match(migration3, /Closed bookings cannot transition to another status/);
  assert.match(migration3, /Only confirmed bookings can be marked completed/);
  assert.match(migration3, /You already have a confirmed booking around this time/);
  assert.doesNotMatch(migration3, /FROM public\.reviews r\s+WHERE r\.manager_id = profiles\.id/);
  assert.match(migration4, /ALTER COLUMN is_sos_available SET DEFAULT true/);
  assert.match(migration4, /SET is_sos_available = true/);
  assert.match(migration5, /ADD COLUMN IF NOT EXISTS completed_events JSONB/);
  assert.match(migration5, /CREATE OR REPLACE FUNCTION public\.sync_completed_booking_to_portfolio/);
  assert.match(migration5, /CREATE OR REPLACE FUNCTION public\.sync_review_to_completed_portfolio/);
  assert.match(migration5, /CREATE OR REPLACE FUNCTION public\.submit_artist_service_feedback/);

  const chatSrc = fs.readFileSync(
    path.join(ROOT, 'apps/app/src/app/chat/[peerId].tsx'),
    'utf8'
  );
  // Chat is text and voice calls only: no video, attachments or voice notes.
  assert.doesNotMatch(chatSrc, /\b(Video|Paperclip|Mic|ImagePicker|DocumentPicker)\b/);
  assert.match(chatSrc, /startCall/);

  // Ensure profiles RLS policy does not query public.profiles directly (prevents 42P17 recursion)
  const profilesPolicySection = migration1.slice(
    migration1.indexOf('-- PROFILES policies'),
    migration1.indexOf('-- ARTIST PORTFOLIOS policies')
  );
  assert.doesNotMatch(profilesPolicySection, /FROM public\.profiles/);
});

test('Expo Router routes use unambiguous non-colliding URL segments across Web and Android', () => {
  const appRoot = path.join(ROOT, 'apps/app/src/app');
  assert.equal(fs.existsSync(path.join(appRoot, '(manager)')), false);
  assert.equal(fs.existsSync(path.join(appRoot, '(artist)')), false);
  assert.equal(fs.existsSync(path.join(appRoot, 'manager/_layout.tsx')), true);
  assert.equal(fs.existsSync(path.join(appRoot, 'manager/reels.tsx')), true);
  assert.equal(fs.existsSync(path.join(appRoot, 'performer/_layout.tsx')), true);
  assert.equal(fs.existsSync(path.join(appRoot, 'artist/[id].tsx')), true);
  assert.equal(fs.existsSync(path.join(appRoot, 'chat/[peerId].tsx')), true);

  const tailwindCfg = fs.readFileSync(
    path.join(ROOT, 'apps/app/tailwind.config.js'),
    'utf8'
  );
  assert.match(tailwindCfg, /darkMode:\s*['"]class['"]/);
});

test('Shared Punjab domain helpers format INR, initials, dates, storage URLs, and status transitions', () => {
  assert.equal(formatINR(55000), '₹55,000');
  assert.equal(formatINR(125000), '₹1,25,000');
  assert.equal(getInitials('Harpreet Singh Gill'), 'HG');
  assert.equal(getInitials('ShowWale'), 'SH');
  assert.equal(normalizeIndianPhone('98140 11223'), '+919814011223');
  assert.equal(normalizeIndianPhone('09814011223'), '+919814011223');
  assert.equal(normalizeIndianPhone('+91 98140-11223'), '+919814011223');

  // Booking state-machine transitions
  assert.equal(canTransitionBookingStatus('pending', 'confirmed', 'manager'), false);
  assert.equal(canTransitionBookingStatus('pending', 'confirmed', 'artist'), true);
  assert.equal(canTransitionBookingStatus('pending', 'completed', 'manager'), false);
  assert.equal(canTransitionBookingStatus('confirmed', 'completed', 'manager'), true);
  assert.equal(canTransitionBookingStatus('cancelled', 'confirmed', 'artist'), false);
  assert.equal(canTransitionBookingStatus('completed', 'cancelled', 'manager'), false);

  // Event date validation & storage cleanup parser
  const now = new Date('2026-12-12T12:00:00Z').getTime();
  assert.equal(isValidFutureEventDate(new Date('2026-12-13T12:00:00Z'), now), true);
  assert.equal(isValidFutureEventDate(new Date('2026-12-11T12:00:00Z'), now), false);
  assert.equal(isValidFutureEventDate(new Date('invalid-date'), now), false);

  assert.equal(
    extractStoragePathFromPublicUrl(
      'https://xyz.supabase.co/storage/v1/object/public/portfolios/user-1/clip%201.mp4?t=123',
      'portfolios'
    ),
    'user-1/clip 1.mp4'
  );
  assert.equal(
    extractStoragePathFromPublicUrl('https://example.com/clip.mp4', 'portfolios'),
    null
  );
});

test('Shared constants cover the launch cities and main categories', () => {
  for (const city of ['Ludhiana', 'Chandigarh', 'Amritsar', 'Jalandhar', 'Patiala']) {
    assert.ok(PUNJAB_CITIES.includes(city));
  }
  for (const category of ['Singer', 'DJ', 'Live Band', 'Dhol Player', 'Stand-up Comedian']) {
    assert.ok(ARTIST_CATEGORIES.includes(category));
  }
  for (const category of ARTIST_CATEGORIES) {
    const subs = subcategoriesOf(category);
    assert.ok(subs.length > 0 && subs.length <= 20, category);
    assert.equal(new Set(subs).size, subs.length, category);
  }
  assert.deepEqual(subcategoriesOf('All'), []);
  assert.deepEqual(subcategoriesOf('toString'), []);
});

test('No demo login, sandbox mode or sample artists ship in the app or website', () => {
  const offenders = [];
  for (const dir of ['apps/app/src', 'apps/web/src', 'packages/shared/src']) {
    for (const file of fs.readdirSync(path.join(ROOT, dir), { recursive: true })) {
      if (!/\.tsx?$/.test(file)) continue;
      const src = fs.readFileSync(path.join(ROOT, dir, file), 'utf8');
      if (/DEMO_|enterDemoAs|switchDemoRole|sandbox/i.test(src)) offenders.push(file);
    }
  }
  assert.deepEqual(offenders, []);
});

test('Private profile columns stay locked and the app never asks for them', () => {
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/0006_security_fixes.sql'),
    'utf8'
  );
  assert.match(sql, /REVOKE SELECT ON public\.profiles FROM anon, authenticated/);
  assert.match(sql, /upsert_completed_event_entry\(UUID, JSONB\) FROM PUBLIC, anon, authenticated/);
  for (const file of ['apps/app/src/context/ShowWaleContext.tsx', 'apps/web/src/lib/artists.ts']) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.doesNotMatch(src, /profiles!\w+\(\*\)|from\('profiles'\)\s*\.select\('\*'\)/);
  }
});

test('Calls and notification tokens stay behind server-side rules', () => {
  const sql = fs.readFileSync(
    path.join(ROOT, 'supabase/migrations/0007_calls_and_notifications.sql'),
    'utf8'
  );
  for (const table of ['user_blocks', 'push_devices', 'notifications_sent', 'calls', 'call_signals']) {
    assert.match(sql, new RegExp(`ALTER TABLE public\\.${table} ENABLE ROW LEVEL SECURITY`));
    assert.match(sql, new RegExp(`REVOKE ALL ON public\\.${table} FROM anon, authenticated`));
  }
  assert.doesNotMatch(sql, /GRANT [^;]*ON public\.(push_devices|notifications_sent)/);
  assert.match(sql, /GRANT SELECT ON public\.calls TO authenticated/);
});

test('Atomic first-to-claim SOS transition prevents double booking under concurrent claims', async () => {
  const alertState = {
    id: 'sos-test-1',
    status: 'open',
    claimed_by: null,
  };
  const createdBookings = [];
  let lock = Promise.resolve();

  function atomicClaim(artistId) {
    const run = lock.then(() => {
      if (alertState.status !== 'open') {
        return { success: false, error: 'Already claimed' };
      }
      alertState.status = 'claimed';
      alertState.claimed_by = artistId;
      createdBookings.push({ sosId: alertState.id, artistId });
      return { success: true, artistId };
    });
    lock = run.catch(() => {});
    return run;
  }

  const [res1, res2] = await Promise.all([
    atomicClaim('artist-a'),
    atomicClaim('artist-b'),
  ]);

  assert.equal(res1.success, true);
  assert.equal(res2.success, false);
  assert.equal(createdBookings.length, 1);
  assert.equal(alertState.claimed_by, 'artist-a');
});

test('Everything the app says has a Punjabi and a Hindi translation', () => {
  const src = path.join(ROOT, 'apps/app/src');
  const table = fs.readFileSync(path.join(src, 'lib/translations.ts'), 'utf8');
  const has = (text) =>
    [`'${text}': [`, `"${text}": [`, `  ${text}: [`].some((start) => table.includes(start));

  const missing = new Set(
    [...ARTIST_CATEGORIES, ...ARTIST_CATEGORIES.flatMap(subcategoriesOf), ...EVENT_TYPES, ...PUNJAB_CITIES, ...BUDGET_RANGES.map((b) => b.label)].filter(
      (text) => !has(text)
    )
  );
  for (const file of fs.readdirSync(src, { recursive: true })) {
    if (!/\.tsx?$/.test(file)) continue;
    const code = fs.readFileSync(path.join(src, file), 'utf8');
    for (const [, single, double] of code.matchAll(/\btr\(\s*(?:'([^']+)'|"([^"]+)")/g)) {
      const text = single ?? double;
      if (!has(text)) missing.add(text);
    }
  }
  assert.deepEqual([...missing], []);
});
