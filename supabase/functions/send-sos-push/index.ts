// Supabase Edge Function: send-sos-push
// Alerts everyone on MehfilAdda, except the sender, when an event manager
// broadcasts an SOS. Only artists can accept one, so only they get the details.

import { reply, serveSignedIn } from '../_shared/http.ts';
import { sendToDevices, type PushDevice, type PushMessage } from '../_shared/push.ts';

type Device = PushDevice & { user_id: string };
type Person = { id: string; role: string; expo_push_token: string | null };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** Supabase returns at most this many rows at a time. */
const PAGE = 1000;

serveSignedIn(async ({ admin, userId, body }) => {
  const id = String(body.sos_alert_id ?? '');
  if (!UUID.test(id)) return reply({ error: 'sos_alert_id is required' }, 400);

  const { data: alert } = await admin.from('sos_alerts').select('*').eq('id', id).maybeSingle();
  if (!alert) return reply({ error: 'SOS alert not found' }, 404);
  if (alert.manager_id !== userId) return reply({ error: 'Not your SOS alert' }, 403);
  if (alert.status !== 'open') return reply({ notified: 0 });

  // Each SOS goes out once, however often this is called.
  const { error: repeated } = await admin.from('notifications_sent').insert({ key: `sos:${id}` });
  if (repeated) return reply({ notified: 0 });

  const readAll = async <T>(
    page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>
  ): Promise<T[]> => {
    const rows: T[] = [];
    for (;;) {
      const { data, error } = await page(rows.length, rows.length + PAGE - 1);
      if (error) throw error;
      const next = (data ?? []) as T[];
      rows.push(...next);
      if (next.length < PAGE) return rows;
    }
  };

  const [devices, people] = await Promise.all([
    readAll<Device>((from, to) =>
      admin
        .from('push_devices')
        .select('id, user_id, kind, token, p256dh, auth_secret')
        .neq('user_id', userId)
        .order('id')
        .range(from, to)
    ),
    readAll<Person>((from, to) =>
      admin
        .from('profiles')
        .select('id, role, expo_push_token')
        .neq('id', userId)
        .order('id')
        .range(from, to)
    ),
  ]);
  const managerIds = new Set(people.filter((p) => p.role === 'manager').map((p) => p.id));

  const base = { type: 'sos_alert' as const, tag: `sos-${id}`, ttlSeconds: 3600 };
  const price = Number(alert.offered_price).toLocaleString('en-IN');
  const forArtists: PushMessage = {
    ...base,
    title: `🚨 URGENT SOS (${alert.city}): ₹${price}`,
    body: `${alert.required_category} needed now at ${alert.venue_address}. First to accept gets the show!`,
    url: '/performer',
    data: { sos_id: id },
  };
  // Other managers can't open the SOS, so they don't get the venue or the price.
  const forManagers: PushMessage = {
    ...base,
    title: `🚨 SOS in ${alert.city}`,
    body: `An event urgently needs this artist: ${alert.required_category}. Know someone? Tell them to open MehfilAdda.`,
    url: '/manager',
    data: { audience: 'manager' },
  };

  const isManager = (d: Device) => managerIds.has(d.user_id);
  const results = [
    // Artists first: speed matters most to them.
    await sendToDevices(devices.filter((d) => !isManager(d)), forArtists),
    await sendToDevices(devices.filter(isManager), forManagers),
  ];
  const gone = results.flatMap((r) => r.gone);
  if (gone.length) await admin.from('push_devices').delete().in('id', gone);

  const reached = new Set(results.flatMap((r) => r.reached));
  const notified = new Set(devices.filter((d) => reached.has(d.id)).map((d) => d.user_id));

  // Older installs only have an Expo token; don't tell the same phone twice.
  const hasPhone = new Set(devices.filter((d) => d.kind === 'fcm').map((d) => d.user_id));
  const older = people.filter(
    (p) => !hasPhone.has(p.id) && /^Expo(nent)?PushToken\[/.test(p.expo_push_token ?? '')
  );
  for (const p of await sendToExpo(older, (p) => (managerIds.has(p.id) ? forManagers : forArtists))) {
    notified.add(p.id);
  }

  return reply({ notified: notified.size });
});

/** Returns the people whose message Expo accepted. */
async function sendToExpo(people: Person[], messageFor: (p: Person) => PushMessage) {
  const accepted: Person[] = [];
  const key = Deno.env.get('EXPO_ACCESS_TOKEN');
  // Expo takes up to 100 messages per request.
  for (let i = 0; i < people.length; i += 100) {
    const batch = people.slice(i, i + 100);
    try {
      const res = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(key ? { Authorization: `Bearer ${key}` } : {}),
        },
        body: JSON.stringify(
          batch.map((p) => {
            const { type, title, body, data } = messageFor(p);
            return {
              to: p.expo_push_token,
              title,
              body,
              data: { type, ...data },
              sound: 'mehfil_sos.wav',
              priority: 'high',
              channelId: 'sos-2',
            };
          })
        ),
      });
      const tickets = ((await res.json()) as { data?: { status?: string }[] }).data ?? [];
      accepted.push(...batch.filter((_, n) => tickets[n]?.status === 'ok'));
    } catch (err) {
      console.error('expo push failed', err instanceof Error ? err.message : err);
    }
  }
  return accepted;
}
