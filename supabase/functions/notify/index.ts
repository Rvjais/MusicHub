// Supabase Edge Function: notify
// The app calls this right after something happens ({ event, id }). The row in the
// database decides who is told and what it says, never the app, and each
// notification is sent once.

import { reply, serveSignedIn } from '../_shared/http.ts';
import {
  checkDevice,
  sendToDevices,
  sendToPerson,
  type PushDevice,
  type PushMessage,
} from '../_shared/push.ts';

// Keeps the function alive after it has answered.
declare const EdgeRuntime: { waitUntil(work: Promise<unknown>): void } | undefined;

/** Long enough to close the app before the test notification arrives. */
const TEST_DELAY_MS = 10_000;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

interface Outgoing {
  to: string | string[];
  key: string;
  message: PushMessage;
}

serveSignedIn(async ({ admin, userId, body }) => {
  const event = String(body.event ?? '');
  const id = String(body.id ?? '');

  // Browsers need the public key before they can ask for notifications.
  if (event === 'config') return reply({ vapidPublicKey: Deno.env.get('VAPID_PUBLIC_KEY') ?? null });

  // "Send a test notification": says what is wrong, or sends one to this device.
  if (event === 'test') {
    const { data: device } = await admin
      .from('push_devices')
      .select('id, kind, token, p256dh, auth_secret')
      .eq('user_id', userId)
      .eq('token', String(body.token ?? ''))
      .maybeSingle();
    if (!device) return reply({ problem: 'not_registered' });
    const test: PushMessage = {
      type: 'message',
      title: 'Notifications are working',
      body: 'You will hear about messages, bookings and calls even when MehfilAdda is closed.',
      url: '/',
      tag: 'test',
      data: { always: '1' },
      ttlSeconds: 300,
    };
    const { problem, detail } = await checkDevice(device as PushDevice, test);
    if (problem === 'gone') await admin.from('push_devices').delete().eq('id', device.id);
    if (problem) return reply({ problem, detail });
    const { error: tooSoon } = await admin
      .from('notifications_sent')
      .insert({ key: `test:${userId}:${Math.floor(Date.now() / 20_000)}` });
    if (!tooSoon) {
      const work = new Promise((done) => setTimeout(done, TEST_DELAY_MS)).then(() =>
        sendToDevices([device as PushDevice], test)
      );
      if (typeof EdgeRuntime === 'undefined') void work;
      else EdgeRuntime.waitUntil(work);
    }
    return reply({ seconds: TEST_DELAY_MS / 1000 });
  }

  if (!UUID.test(id)) return reply({ error: 'Bad request' }, 400);

  const nameOf = async (person: string): Promise<string> => {
    const [{ data: portfolio }, { data: profile }] = await Promise.all([
      admin.from('artist_portfolios').select('stage_name').eq('artist_id', person).maybeSingle(),
      admin.from('profiles').select('full_name').eq('id', person).maybeSingle(),
    ]);
    return portfolio?.stage_name || profile?.full_name || 'MehfilAdda';
  };
  const isRecent = (at: string, minutes: number) =>
    Date.now() - new Date(at).getTime() < minutes * 60_000;

  let out: Outgoing | null = null;

  if (event === 'message') {
    const { data: m } = await admin.from('messages').select('*').eq('id', id).maybeSingle();
    if (m && m.sender_id === userId && isRecent(m.created_at, 5)) {
      out = {
        to: m.receiver_id,
        key: `message:${id}`,
        message: {
          type: 'message',
          title: await nameOf(userId),
          body: m.content.length > 140 ? `${m.content.slice(0, 137)}...` : m.content,
          url: `/chat/${userId}`,
          tag: `chat-${userId}`,
        },
      };
    }
  }

  if (event === 'booking') {
    const { data: b } = await admin.from('bookings').select('*').eq('id', id).maybeSingle();
    if (b && (b.manager_id === userId || b.artist_id === userId) && isRecent(b.updated_at, 5)) {
      const toArtist = b.manager_id === userId;
      const name = await nameOf(userId);
      const what = `${b.event_type} in ${b.city}`;
      let text: [string, string] | null = null;
      let change = `${b.status}:${b.advance_paid}`;
      if (body.offer === 'declined') {
        if (b.status === 'pending' && toArtist && !b.artist_offer) {
          text = ['Price not accepted', `${name} kept the first price: ${what}`];
          change = `offer-declined:${b.updated_at}`;
        }
      } else if (b.status === 'pending' && b.artist_offer) {
        if (!toArtist) {
          text = ['New price offer', `${name} asks ₹${Number(b.artist_offer).toLocaleString('en-IN')}: ${what}`];
          change = `offer:${b.updated_at}`;
        }
      } else if (b.status === 'pending' && toArtist) {
        text = ['New booking request', `${name} wants to book you: ${what}`];
      } else if (b.status === 'confirmed' && b.advance_paid) {
        text = ['Advance marked as paid', `${name}: ${what}`];
      } else if (b.status === 'confirmed') {
        text = [
          'Booking confirmed',
          toArtist ? `${name} accepted your price: ${what}` : `${name} accepted: ${what}`,
        ];
      } else if (b.status === 'cancelled') {
        text = ['Booking cancelled', `${name}: ${what}`];
      } else if (b.status === 'completed') {
        text = ['Event completed', `${name}: ${what}`];
      }
      if (text) {
        out = {
          to: toArtist ? b.artist_id : b.manager_id,
          key: `booking:${id}:${change}`,
          message: {
            type: 'booking',
            title: text[0],
            body: text[1],
            url: toArtist ? '/performer/bookings' : '/manager/bookings',
            tag: `booking-${id}`,
          },
        };
      }
    }
  }

  if (event === 'comment') {
    const { data: c } = await admin.from('media_comments').select('*').eq('id', id).maybeSingle();
    if (c && c.user_id === userId && c.artist_id !== userId && isRecent(c.created_at, 5)) {
      out = {
        to: c.artist_id,
        key: `comment:${id}`,
        message: {
          type: 'message',
          title: `${await nameOf(userId)} commented`,
          body: c.content.length > 140 ? `${c.content.slice(0, 137)}...` : c.content,
          url: `/media/${c.artist_id}?url=${encodeURIComponent(c.media_url)}&comments=1`,
          tag: `comment-${id}`,
          data: { always: '1' },
        },
      };
    }
  }

  if (event === 'verification') {
    const { data: v } = await admin
      .from('verification_requests')
      .select('artist_id, status, reason, created_at, reviewed_at')
      .eq('id', id)
      .maybeSingle();
    const { data: admins } = await admin.from('app_admins').select('user_id');
    const adminIds = (admins ?? []).map((a) => a.user_id as string);
    const base = { type: 'booking' as const, tag: `verification-${id}`, data: { always: '1' } };
    if (v?.status === 'pending' && v.artist_id === userId && isRecent(v.created_at, 5)) {
      out = {
        to: adminIds,
        key: `verification:${id}:new`,
        message: {
          ...base,
          title: 'New verification request',
          body: `${await nameOf(userId)} wants the verified badge`,
          url: '/review-artists',
        },
      };
    } else if (v?.reviewed_at && adminIds.includes(userId) && isRecent(v.reviewed_at, 5)) {
      const approved = v.status === 'approved';
      out = {
        to: v.artist_id,
        key: `verification:${id}:${v.status}`,
        message: {
          ...base,
          title: approved ? 'You are verified' : 'Verification not approved',
          body: approved
            ? 'The verified badge is now on your profile.'
            : v.reason || 'Open MehfilAdda to try again.',
          url: '/performer/portfolio',
        },
      };
    }
  }

  if (event === 'call' || event === 'call_close') {
    const { data: c } = await admin.from('calls').select('*').eq('id', id).maybeSingle();
    if (c && (c.caller_id === userId || c.callee_id === userId) && isRecent(c.created_at, 180)) {
      const caller = await nameOf(c.caller_id);
      const base = {
        url: `/chat/${c.caller_id}`,
        tag: `call-${id}`,
        data: { call_id: id, caller_id: c.caller_id, caller_name: caller },
      };
      if (event === 'call' && c.caller_id === userId && c.status === 'ringing') {
        out = {
          to: c.callee_id,
          key: `call:${id}`,
          message: {
            ...base,
            type: 'call',
            title: `${caller} is calling`,
            body: 'MehfilAdda voice call',
            // A closed browser reports here that it is ringing. This key is public.
            data: {
              ...base.data,
              ack_url: `${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/call_ringing`,
              ack_key: Deno.env.get('SUPABASE_ANON_KEY') ?? '',
            },
            // As long as the caller keeps trying a phone that is offline.
            ttlSeconds: 60,
          },
        };
      } else if (event === 'call_close' && c.status !== 'ringing' && c.status !== 'ended') {
        // Stops every other device ringing, and leaves a missed-call notice.
        const missed = c.status === 'missed' || c.status === 'cancelled';
        out = {
          to: c.callee_id,
          key: `call_close:${id}`,
          message: {
            ...base,
            type: 'call_close',
            title: 'Missed call',
            body: `${caller} called you. Tap to call back.`,
            data: { ...base.data, missed: missed ? '1' : '' },
          },
        };
      }
    }
  }

  if (!out) return reply({ sent: 0 });

  // First one in sends; repeats stop here.
  const { error: repeated } = await admin.from('notifications_sent').insert({ key: out.key });
  if (repeated) return reply({ sent: 0 });
  if (Math.random() < 0.01) {
    await admin
      .from('notifications_sent')
      .delete()
      .lt('created_at', new Date(Date.now() - 30 * 86_400_000).toISOString());
  }

  let sent = 0;
  for (const person of [out.to].flat()) sent += await sendToPerson(admin, person, out.message);
  return reply({ sent });
});
