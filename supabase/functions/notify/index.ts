// Supabase Edge Function: notify
// The app calls this right after something happens ({ event, id }). The row in the
// database decides who is told and what it says, never the app, and each
// notification is sent once.

import { reply, serveSignedIn } from '../_shared/http.ts';
import { sendToDevices, type PushDevice, type PushMessage } from '../_shared/push.ts';

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

interface Outgoing {
  to: string;
  key: string;
  message: PushMessage;
}

serveSignedIn(async ({ admin, userId, body }) => {
  const event = String(body.event ?? '');
  const id = String(body.id ?? '');

  // Browsers need the public key before they can ask for notifications.
  if (event === 'config') return reply({ vapidPublicKey: Deno.env.get('VAPID_PUBLIC_KEY') ?? null });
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
      if (b.status === 'pending' && toArtist) {
        text = ['New booking request', `${name} wants to book you: ${what}`];
      } else if (b.status === 'confirmed' && b.advance_paid) {
        text = ['Advance marked as paid', `${name}: ${what}`];
      } else if (b.status === 'confirmed' && !toArtist) {
        text = ['Booking confirmed', `${name} accepted: ${what}`];
      } else if (b.status === 'cancelled') {
        text = ['Booking cancelled', `${name}: ${what}`];
      } else if (b.status === 'completed') {
        text = ['Event completed', `${name}: ${what}`];
      }
      if (text) {
        out = {
          to: toArtist ? b.artist_id : b.manager_id,
          key: `booking:${id}:${b.status}:${b.advance_paid}`,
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
            ttlSeconds: 40,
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

  const { data: devices } = await admin
    .from('push_devices')
    .select('id, kind, token, p256dh, auth_secret')
    .eq('user_id', out.to);
  const { sent, gone } = await sendToDevices((devices ?? []) as PushDevice[], out.message);
  if (gone.length) await admin.from('push_devices').delete().in('id', gone);
  return reply({ sent });
});
