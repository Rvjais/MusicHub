// Supabase Edge Function: show-reminders
// Called every 15 minutes by the database (migration 0011). Tells the artist and
// the event manager about a confirmed show one day before and three hours before.
// It takes no input and sends each reminder once, so extra calls do nothing.

import { adminClient, reply } from '../_shared/http.ts';
import { sendToPerson } from '../_shared/push.ts';

const HOUR = 3_600_000;
const time = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
});
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' });

interface Show {
  id: string;
  manager_id: string;
  artist_id: string;
  event_date: string;
  event_type: string;
  city: string;
  venue_address: string;
  updated_at: string;
}

Deno.serve(async () => {
  try {
    const admin = adminClient();
    const now = Date.now();
    const { data, error } = await admin
      .from('bookings')
      .select('id, manager_id, artist_id, event_date, event_type, city, venue_address, updated_at')
      .eq('status', 'confirmed')
      .gt('event_date', new Date(now + HOUR / 4).toISOString())
      .lt('event_date', new Date(now + 24 * HOUR).toISOString());
    if (error) throw error;

    let sent = 0;
    for (const show of (data ?? []) as Show[]) {
      const at = new Date(show.event_date);
      const left = at.getTime() - now;
      // Four hours of slack in case the timer misses a few turns.
      const kind = left > 20 * HOUR ? 'day' : left <= 3 * HOUR ? 'soon' : null;
      // Someone who confirmed just now doesn't need reminding yet.
      if (!kind || now - new Date(show.updated_at).getTime() < HOUR / 2) continue;

      const when = day.format(at) === day.format(new Date(now)) ? 'today' : 'tomorrow';
      for (const person of [show.artist_id, show.manager_id]) {
        const key = `reminder:${show.id}:${kind}:${person}`;
        const { error: repeated } = await admin.from('notifications_sent').insert({ key });
        if (repeated) continue;
        sent += await sendToPerson(admin, person, {
          type: 'booking',
          title: `Show ${when} at ${time.format(at)}`,
          body: `${show.event_type} at ${show.venue_address}, ${show.city}`,
          url: person === show.artist_id ? '/performer/bookings' : '/manager/bookings',
          tag: `reminder-${show.id}`,
          // The open app has no pop-up of its own for this.
          data: { always: '1' },
          ttlSeconds: kind === 'day' ? 12 * 3600 : 2 * 3600,
        });
      }
    }
    return reply({ sent });
  } catch (err) {
    console.error(err);
    return reply({ error: 'Something went wrong' }, 500);
  }
});
