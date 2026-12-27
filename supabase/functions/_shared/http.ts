import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

/** A database client that bypasses row-level security. */
export const adminClient = (): SupabaseClient =>
  createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false, autoRefreshToken: false } }
  );

/** Serves POST requests from signed-in users. `admin` bypasses row-level security. */
export function serveSignedIn(
  handler: (ctx: {
    admin: SupabaseClient;
    userId: string;
    body: Record<string, unknown>;
  }) => Promise<Response>
) {
  Deno.serve(async (req: Request) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
    try {
      const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '');
      const admin = adminClient();
      const { data } = token ? await admin.auth.getUser(token) : { data: { user: null } };
      if (!data.user) return reply({ error: 'Sign in first' }, 401);
      const body = await req.json().catch(() => ({}));
      return await handler({ admin, userId: data.user.id, body: body ?? {} });
    } catch (err) {
      console.error(err);
      return reply({ error: 'Something went wrong' }, 500);
    }
  });
}
