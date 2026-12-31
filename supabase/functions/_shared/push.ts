// Sends notifications to phones (Firebase Cloud Messaging) and browsers
// (standard Web Push). Both are free and need no third-party service.
//
// Secrets (Supabase > Edge Functions > Secrets):
//   FIREBASE_SERVICE_ACCOUNT  the service account JSON file, as one value
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY  from `npx web-push generate-vapid-keys`
//   VAPID_SUBJECT             mailto: or https: address the push services can contact
// Whichever is missing is skipped.

import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

export interface PushDevice {
  id: string;
  kind: 'fcm' | 'web';
  token: string;
  p256dh: string | null;
  auth_secret: string | null;
}

export interface PushMessage {
  type: 'message' | 'booking' | 'call' | 'call_close' | 'sos_alert';
  title: string;
  body: string;
  /** Screen to open, e.g. /chat/<id>. */
  url: string;
  /** A newer notification with the same tag replaces the older one. */
  tag: string;
  /** Extra string values for the app. */
  data?: Record<string, string>;
  ttlSeconds?: number;
}

const encoder = new TextEncoder();

const toB64url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const fromB64 = (text: string): Uint8Array<ArrayBuffer> => {
  const raw = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
};

const concat = (...parts: Uint8Array[]): Uint8Array<ArrayBuffer> => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

const jwtPart = (value: unknown) => toB64url(encoder.encode(JSON.stringify(value)));

// --- Android: Firebase Cloud Messaging (HTTP v1) -----------------------------

interface ServiceAccount {
  project_id: string;
  client_email: string;
  private_key: string;
}

let googleToken: { value: string; expires: number } | null = null;

async function getGoogleToken(account: ServiceAccount): Promise<string> {
  if (googleToken && googleToken.expires > Date.now() + 60_000) return googleToken.value;
  const now = Math.floor(Date.now() / 1000);
  const unsigned = `${jwtPart({ alg: 'RS256', typ: 'JWT' })}.${jwtPart({
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    fromB64(account.private_key.replace(/-----[^-]+-----|\s/g, '')),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, encoder.encode(unsigned))
  );
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${toB64url(signature)}`,
    }),
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status})`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  googleToken = { value: json.access_token, expires: Date.now() + json.expires_in * 1000 };
  return googleToken.value;
}

// The ids in apps/app/src/lib/push/channelIds.ts, which also decide the sound.
// The file names are for Android 7, which has no channels.
const CHANNELS: Partial<Record<PushMessage['type'], { id: string; sound: string }>> = {
  message: { id: 'messages-2', sound: 'mehfil_notify' },
  booking: { id: 'bookings-2', sound: 'mehfil_notify' },
  sos_alert: { id: 'sos-2', sound: 'mehfil_sos' },
};

export function fcmBody(token: string, msg: PushMessage) {
  const channel = CHANNELS[msg.type];
  return {
    message: {
      token,
      // Calls carry data only, so the app itself draws the ringing screen. The
      // text keys are not called title/body: expo-notifications would show those.
      data: {
        ...msg.data,
        type: msg.type,
        url: msg.url,
        ...(channel ? {} : { call_title: msg.title, call_body: msg.body }),
      },
      android: {
        priority: 'HIGH',
        ttl: `${msg.ttlSeconds ?? 86400}s`,
        ...(channel
          ? {
              notification: {
                title: msg.title,
                body: msg.body,
                channel_id: channel.id,
                tag: msg.tag,
                sound: channel.sound,
              },
            }
          : {}),
      },
    },
  };
}

/** Why a notification couldn't be sent, for the logs and the test in the app. */
export type PushProblem = 'no_key' | 'bad_key' | 'other_project' | 'gone' | 'refused';

function readAccount(): { account: ServiceAccount | null; problem?: PushProblem } {
  const raw = Deno.env.get('FIREBASE_SERVICE_ACCOUNT');
  if (!raw) return { account: null, problem: 'no_key' };
  try {
    const account = JSON.parse(raw) as ServiceAccount;
    if (account.project_id && account.client_email && account.private_key) return { account };
  } catch {
    // Not the file's contents.
  }
  return { account: null, problem: 'bad_key' };
}

async function sendFcm(
  account: ServiceAccount,
  device: PushDevice,
  msg: PushMessage,
  onlyCheck = false
): Promise<{ ok: boolean; gone: boolean; problem?: PushProblem; detail?: string }> {
  const res = await fetch(
    `https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${await getGoogleToken(account)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ...fcmBody(device.token, msg), validate_only: onlyCheck }),
    }
  );
  const text = await res.text();
  if (res.ok) return { ok: true, gone: false };
  const code = text.match(/"errorCode":\s*"(\w+)"/)?.[1] ?? text.match(/"status":\s*"(\w+)"/)?.[1];
  // UNREGISTERED: the app was removed. Any other 404 is a setup mistake, and
  // must not make the server forget the phone.
  const gone = code === 'UNREGISTERED';
  return {
    ok: false,
    gone,
    problem: gone ? 'gone' : code === 'SENDER_ID_MISMATCH' ? 'other_project' : 'refused',
    detail: `${res.status} ${code ?? ''}`.trim(),
  };
}

// --- Browsers: Web Push (RFC 8291 encryption, RFC 8292 VAPID) -----------------

// The address comes from the browser, so only ever call known push services.
const PUSH_HOSTS =
  /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com|([\w-]+\.)*push\.apple\.com)$/;

async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, length: number) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8)
  );
}

export async function encryptWebPush(
  payload: string,
  p256dh: string,
  authSecret: string
): Promise<Uint8Array<ArrayBuffer>> {
  const clientKey = fromB64(p256dh);
  const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, [
    'deriveBits',
  ])) as CryptoKeyPair;
  const serverKey = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const shared = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: 'ECDH',
        public: await crypto.subtle.importKey(
          'raw',
          clientKey,
          { name: 'ECDH', namedCurve: 'P-256' },
          false,
          []
        ),
      },
      pair.privateKey,
      256
    )
  );
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const ikm = await hkdf(
    fromB64(authSecret),
    shared,
    concat(encoder.encode('WebPush: info\0'), clientKey, serverKey),
    32
  );
  const key = await hkdf(salt, ikm, concat(encoder.encode('Content-Encoding: aes128gcm\0')), 16);
  const nonce = await hkdf(salt, ikm, concat(encoder.encode('Content-Encoding: nonce\0')), 12);
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: nonce },
      await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']),
      concat(encoder.encode(payload), new Uint8Array([2]))
    )
  );
  // Header: salt, record size 4096, key length, key.
  return concat(salt, new Uint8Array([0, 0, 16, 0, serverKey.length]), serverKey, sealed);
}

export async function vapidHeader(
  endpoint: string,
  publicKey: string,
  privateKey: string,
  subject: string
): Promise<string> {
  const pub = fromB64(publicKey);
  const key = await crypto.subtle.importKey(
    'jwk',
    {
      kty: 'EC',
      crv: 'P-256',
      x: toB64url(pub.slice(1, 33)),
      y: toB64url(pub.slice(33, 65)),
      d: toB64url(fromB64(privateKey)),
    },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign']
  );
  const unsigned = `${jwtPart({ typ: 'JWT', alg: 'ES256' })}.${jwtPart({
    aud: new URL(endpoint).origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    sub: subject,
  })}`;
  const signature = new Uint8Array(
    await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, encoder.encode(unsigned))
  );
  return `vapid t=${unsigned}.${toB64url(signature)}, k=${toB64url(pub)}`;
}

async function sendWeb(
  vapid: { publicKey: string; privateKey: string; subject: string },
  device: PushDevice,
  msg: PushMessage
) {
  const url = new URL(device.token);
  if (url.protocol !== 'https:' || !PUSH_HOSTS.test(url.hostname)) return { ok: false, gone: true };
  const { type, title, body, tag, data } = msg;
  const res = await fetch(device.token, {
    method: 'POST',
    redirect: 'error',
    headers: {
      TTL: String(msg.ttlSeconds ?? 86400),
      Urgency: 'high',
      'Content-Type': 'application/octet-stream',
      'Content-Encoding': 'aes128gcm',
      Authorization: await vapidHeader(
        device.token,
        vapid.publicKey,
        vapid.privateKey,
        vapid.subject
      ),
    },
    body: await encryptWebPush(
      JSON.stringify({ ...data, type, title, body, tag, url: msg.url }),
      device.p256dh ?? '',
      device.auth_secret ?? ''
    ),
  });
  await res.body?.cancel();
  return { ok: res.ok, gone: res.status === 404 || res.status === 410 };
}

// --- Both ----------------------------------------------------------------------

/** Sends to every device; returns which accepted it and which no longer exist. */
export async function sendToDevices(
  devices: PushDevice[],
  msg: PushMessage
): Promise<{ sent: number; reached: string[]; gone: string[] }> {
  const { account, problem } = readAccount();
  const publicKey = Deno.env.get('VAPID_PUBLIC_KEY');
  const privateKey = Deno.env.get('VAPID_PRIVATE_KEY');
  const subject = Deno.env.get('VAPID_SUBJECT') ?? Deno.env.get('SUPABASE_URL') ?? '';

  const reached: string[] = [];
  const gone: string[] = [];
  // Once up front, so a large batch doesn't sign in to Google many times over.
  // If it fails, browsers must still get theirs; phones report it one by one.
  if (devices.some((d) => d.kind === 'fcm')) {
    if (account) await getGoogleToken(account).catch(() => {});
    else console.error('phones skipped: FIREBASE_SERVICE_ACCOUNT', problem);
  }

  const send = async (device: PushDevice) => {
    try {
      let result: { ok: boolean; gone: boolean; detail?: string } = { ok: false, gone: false };
      if (device.kind === 'fcm' && account) result = await sendFcm(account, device, msg);
      if (device.kind === 'web' && publicKey && privateKey) {
        result = await sendWeb({ publicKey, privateKey, subject }, device, msg);
      }
      if (result.ok) reached.push(device.id);
      if (result.gone) gone.push(device.id);
      if (result.detail && !result.gone) console.error('push refused', device.kind, result.detail);
    } catch (err) {
      console.error('push failed', device.kind, err instanceof Error ? err.message : err);
    }
  };
  for (let i = 0; i < devices.length; i += 100) {
    await Promise.all(devices.slice(i, i + 100).map(send));
  }
  return { sent: reached.length, reached, gone };
}

/** Asks Google whether it would deliver to this phone, without sending anything. */
export async function checkDevice(
  device: PushDevice,
  msg: PushMessage
): Promise<{ problem?: PushProblem; detail?: string }> {
  if (device.kind === 'web') {
    return Deno.env.get('VAPID_PUBLIC_KEY') && Deno.env.get('VAPID_PRIVATE_KEY')
      ? {}
      : { problem: 'no_key' };
  }
  const { account, problem } = readAccount();
  if (!account) return { problem };
  try {
    await getGoogleToken(account);
  } catch (err) {
    return { problem: 'bad_key', detail: err instanceof Error ? err.message : undefined };
  }
  const result = await sendFcm(account, device, msg, true);
  return { problem: result.problem, detail: result.detail };
}

/** Sends to all of one person's devices and forgets the ones that no longer exist. */
export async function sendToPerson(
  admin: SupabaseClient,
  userId: string,
  msg: PushMessage
): Promise<number> {
  const { data } = await admin
    .from('push_devices')
    .select('id, kind, token, p256dh, auth_secret')
    .eq('user_id', userId);
  const { sent, gone } = await sendToDevices((data ?? []) as PushDevice[], msg);
  if (gone.length) await admin.from('push_devices').delete().in('id', gone);
  return sent;
}
