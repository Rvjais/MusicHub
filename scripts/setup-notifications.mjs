// Turns on call and message notifications on the live Supabase project: saves the
// keys as secrets and deploys the Edge Functions. Safe to run again.
//
//   npx supabase login
//   node scripts/setup-notifications.mjs "C:\path\to\firebase-key.json"
//
// The file is Firebase > Project settings > Service accounts > Generate new
// private key. Keep it out of this repository.

import { spawnSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT = 'tonkmqasvavwoxcaqwzu';
const FUNCTIONS = ['notify', 'call-ice', 'send-sos-push', 'show-reminders'];
const PACKAGE = 'in.showwale.app';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Add --yes at the end to skip Supabase's own "are you sure" questions.
const confirmed = process.argv.includes('--yes') ? ' --yes' : '';

const stop = (message) => {
  console.error(`\n${message}`);
  process.exit(1);
};

function supabase(args, { capture = false } = {}) {
  const result = spawnSync(`npx --yes supabase@3 ${args} --project-ref ${PROJECT}${confirmed}`, {
    cwd: root,
    shell: true,
    encoding: 'utf8',
    stdio: capture ? ['inherit', 'pipe', 'inherit'] : 'inherit',
  });
  if (result.status !== 0) {
    if (result.stdout) console.error(result.stdout);
    stop('Supabase refused that; the reason is above. Not logged in? Run: npx supabase login');
  }
  return result.stdout ?? '';
}

const keyFile = process.argv[2];
if (!keyFile) stop('Add the path of the Firebase private key file after the command.');

let account;
try {
  account = JSON.parse(readFileSync(resolve(keyFile), 'utf8'));
} catch {
  stop(`Couldn't read ${keyFile} as a JSON file.`);
}
if (account.type !== 'service_account' || !account.private_key) {
  stop('That is not the private key file. google-services.json goes in apps/app instead.');
}

const appFile = join(root, 'apps/app/google-services.json');
if (!existsSync(appFile)) {
  console.warn('\nNote: apps/app/google-services.json is missing. Phones need it too.');
} else {
  const app = JSON.parse(readFileSync(appFile, 'utf8'));
  if (app.project_info?.project_id !== account.project_id) {
    stop('The two Firebase files come from different Firebase projects.');
  }
  const names = app.client?.map((c) => c.client_info?.android_client_info?.package_name) ?? [];
  if (!names.includes(PACKAGE)) stop(`google-services.json is not for the app ${PACKAGE}.`);
}

const secrets = { FIREBASE_SERVICE_ACCOUNT: JSON.stringify(account) };

// New browser keys would sign every browser out of notifications, so only once.
const existing = supabase('secrets list', { capture: true });
if (!existing.includes('VAPID_PUBLIC_KEY') || !existing.includes('VAPID_PRIVATE_KEY')) {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const { x, y, d } = privateKey.export({ format: 'jwk' });
  secrets.VAPID_PUBLIC_KEY = Buffer.concat([
    Buffer.from([4]),
    Buffer.from(x, 'base64url'),
    Buffer.from(y, 'base64url'),
  ]).toString('base64url');
  secrets.VAPID_PRIVATE_KEY = d;
}

const folder = mkdtempSync(join(tmpdir(), 'mehfiladda-'));
process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
const envFile = join(folder, 'secrets.env');
writeFileSync(
  envFile,
  Object.entries(secrets)
    .map(([name, value]) => `${name}='${value}'`)
    .join('\n')
);

console.log('\nSaving the keys...');
supabase(`secrets set --env-file "${envFile}"`);
console.log('\nPublishing the functions...');
supabase(`functions deploy ${FUNCTIONS.join(' ')}`);
console.log('\nDone. Browsers can be notified now; phones need an APK built with google-services.json.');
