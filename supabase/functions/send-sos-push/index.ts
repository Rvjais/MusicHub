// Supabase Edge Function: send-sos-push
// Dispatches high-priority Expo Push + Android FCM alerts to available Punjab artists
// matching the SOS category when an Event Manager triggers an Emergency SOS Broadcast.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { sendToDevices, type PushDevice } from '../_shared/push.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SosBroadcastPayload {
  sos_alert_id: string;
}

interface MatchedPortfolioRow {
  artist_id: string;
  stage_name: string;
  category: string;
  cities_covered: string[] | null;
  profiles:
    | {
        id: string;
        city: string;
        expo_push_token: string | null;
        fcm_token: string | null;
      }
    | {
        id: string;
        city: string;
        expo_push_token: string | null;
        fcm_token: string | null;
      }[]
    | null;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const expoAccessToken = Deno.env.get('EXPO_ACCESS_TOKEN');

    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const userClient = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid user token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body: SosBroadcastPayload = await req.json();
    if (!body?.sos_alert_id) {
      return new Response(
        JSON.stringify({ error: 'sos_alert_id is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: sosAlert, error: alertErr } = await adminClient
      .from('sos_alerts')
      .select('*')
      .eq('id', body.sos_alert_id)
      .single();

    if (alertErr || !sosAlert) {
      return new Response(
        JSON.stringify({ error: 'SOS alert not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (sosAlert.manager_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Only the alert owner can trigger push broadcast' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (sosAlert.status !== 'open') {
      return new Response(
        JSON.stringify({ skipped: true, reason: `Alert status is ${sosAlert.status}` }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: matchingArtists, error: artistErr } = await adminClient
      .from('artist_portfolios')
      .select(`
        artist_id,
        stage_name,
        category,
        cities_covered,
        profiles!artist_id!inner (
          id,
          city,
          expo_push_token,
          fcm_token
        )
      `)
      .ilike('category', sosAlert.required_category);

    if (artistErr) {
      throw artistErr;
    }

    const rows = (matchingArtists ?? []) as MatchedPortfolioRow[];
    // Prioritize artists whose home city or cities_covered matches the alert city
    const prioritized = [...rows].sort((a, b) => {
      const aProfile = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles;
      const bProfile = Array.isArray(b.profiles) ? b.profiles[0] : b.profiles;
      const aCityMatch =
        aProfile?.city === sosAlert.city ||
        (a.cities_covered ?? []).includes(sosAlert.city)
          ? 1
          : 0;
      const bCityMatch =
        bProfile?.city === sosAlert.city ||
        (b.cities_covered ?? []).includes(sosAlert.city)
          ? 1
          : 0;
      return bCityMatch - aCityMatch;
    });

    // Phones and browsers registered since migration 0007 are reached directly.
    const { data: deviceRows } = await adminClient
      .from('push_devices')
      .select('id, user_id, kind, token, p256dh, auth_secret')
      .in('user_id', prioritized.map((row) => row.artist_id));
    const devices = (deviceRows ?? []) as (PushDevice & { user_id: string })[];
    const direct = await sendToDevices(devices, {
      type: 'sos_alert',
      title: `🚨 URGENT SOS (${sosAlert.city}): ₹${Number(sosAlert.offered_price).toLocaleString('en-IN')}`,
      body: `${sosAlert.required_category} needed now at ${sosAlert.venue_address}. First to tap claims the gig!`,
      url: '/performer',
      tag: `sos-${sosAlert.id}`,
      data: { sos_id: sosAlert.id },
      ttlSeconds: 3600,
    });
    if (direct.gone.length) {
      await adminClient.from('push_devices').delete().in('id', direct.gone);
    }
    // Older app versions only have an Expo token; don't tell the same phone twice.
    const reachedDirectly = new Set(devices.filter((d) => d.kind === 'fcm').map((d) => d.user_id));

    const tokenSet = new Set<string>();
    for (const row of prioritized) {
      if (reachedDirectly.has(row.artist_id)) continue;
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      const pushToken = profile?.expo_push_token;
      if (
        pushToken &&
        typeof pushToken === 'string' &&
        (pushToken.startsWith('ExponentPushToken[') || pushToken.startsWith('ExpoPushToken['))
      ) {
        tokenSet.add(pushToken);
      }
    }

    const tokens = Array.from(tokenSet);
    if (tokens.length === 0) {
      return new Response(
        JSON.stringify({
          dispatched: direct.sent,
          matched_artists: rows.length,
          message: 'Alert live via Supabase Realtime; no older app installs to reach through Expo.',
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const formattedPrice = Number(sosAlert.offered_price).toLocaleString('en-IN');
    const messages = tokens.map((to) => ({
      to,
      sound: 'default',
      priority: 'high',
      channelId: 'sos-urgent-alerts',
      title: `🚨 URGENT SOS (${sosAlert.city}): ₹${formattedPrice}`,
      body: `${sosAlert.required_category} needed now at ${sosAlert.venue_address}. First to tap claims the gig!`,
      data: {
        type: 'sos_alert',
        sos_id: sosAlert.id,
        city: sosAlert.city,
        required_category: sosAlert.required_category,
        offered_price: sosAlert.offered_price,
      },
    }));

    const headers: Record<string, string> = {
      'Accept': 'application/json',
      'Accept-encoding': 'gzip, deflate',
      'Content-Type': 'application/json',
    };
    if (expoAccessToken) {
      headers['Authorization'] = `Bearer ${expoAccessToken}`;
    }

    // Expo Push API accepts up to 100 messages per HTTP request
    const expoTickets: unknown[] = [];
    const invalidTokens: string[] = [];
    for (let i = 0; i < messages.length; i += 100) {
      const chunk = messages.slice(i, i + 100);
      const expoRes = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers,
        body: JSON.stringify(chunk),
      });
      const expoJson = (await expoRes.json()) as {
        data?: { status?: string; details?: { error?: string } }[];
      };
      expoTickets.push(expoJson);

      if (Array.isArray(expoJson?.data)) {
        expoJson.data.forEach((ticket, ticketIdx) => {
          if (
            ticket?.status === 'error' &&
            ticket?.details?.error === 'DeviceNotRegistered' &&
            chunk[ticketIdx]?.to
          ) {
            invalidTokens.push(chunk[ticketIdx].to);
          }
        });
      }
    }

    if (invalidTokens.length > 0) {
      await adminClient
        .from('profiles')
        .update({ expo_push_token: null })
        .in('expo_push_token', invalidTokens);
    }

    return new Response(
      JSON.stringify({
        dispatched: tokens.length + direct.sent,
        matched_artists: rows.length,
        pruned_tokens: invalidTokens.length,
        expo_tickets: expoTickets,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
