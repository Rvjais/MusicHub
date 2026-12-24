// Supabase Edge Function: call-ice
// Gives the two people in a live call the servers that connect their devices. The
// relay (needed on networks that block direct connections) is Cloudflare Realtime
// TURN, free up to 1,000 GB a month.
//
// Secrets: TURN_KEY_ID and TURN_KEY_API_TOKEN, from Cloudflare > Realtime > TURN.
// Without them only direct connections work.

import { reply, serveSignedIn } from '../_shared/http.ts';

const DIRECT = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];

serveSignedIn(async ({ admin, userId, body }) => {
  const { data: call } = await admin
    .from('calls')
    .select('caller_id, callee_id, status')
    .eq('id', String(body.call_id ?? ''))
    .maybeSingle();
  if (
    !call ||
    (call.caller_id !== userId && call.callee_id !== userId) ||
    (call.status !== 'ringing' && call.status !== 'accepted')
  ) {
    return reply({ error: 'No live call' }, 403);
  }

  const keyId = Deno.env.get('TURN_KEY_ID');
  const apiToken = Deno.env.get('TURN_KEY_API_TOKEN');
  if (!keyId || !apiToken) return reply({ iceServers: DIRECT, relay: false });

  const res = await fetch(
    `https://rtc.live.cloudflare.com/v1/turn/keys/${keyId}/credentials/generate-ice-servers`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ttl: 4 * 3600 }),
    }
  );
  if (!res.ok) {
    console.error('Cloudflare TURN failed', res.status);
    return reply({ iceServers: DIRECT, relay: false });
  }
  const { iceServers } = (await res.json()) as {
    iceServers: { urls: string | string[]; username?: string; credential?: string }[];
  };
  // Browsers block port 53 and would wait for it to time out.
  const usable = [iceServers].flat().map((server) => ({
    ...server,
    urls: [server.urls].flat().filter((url) => !/:53(\?|$)/.test(url)),
  }));
  return reply({ iceServers: usable, relay: true });
});
