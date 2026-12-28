import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const MAX_PER_RUN = 15;

/** Who is calling. The same block in every function that checks its caller; the rules are in caller_may() in the database.
 *  job: only our own servers (service key) or a scheduled job (x-job-key). member / workspace / publish: a signed-in person too. */
async function callerMay(req: Request, need: 'job' | 'member' | 'workspace' | 'publish', workspaceId?: string | null): Promise<boolean> {
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const authorization = req.headers.get('Authorization') ?? '';
  if (authorization === `Bearer ${service}`) return true;
  const ask = async (fn: string, key: string, bearer: string, args: unknown) => {
    const res = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/${fn}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: bearer, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) console.error(`${fn} failed:`, res.status, body);
    return res.ok && body === true;
  };
  const jobKey = req.headers.get('x-job-key');
  if (jobKey) return ask('is_job_key', service, `Bearer ${service}`, { _key: jobKey });
  if (need === 'job' || !authorization) return false;
  return ask('caller_may', Deno.env.get('SUPABASE_ANON_KEY')!, authorization, { _need: need, _workspace_id: workspaceId ?? null });
}
const notAllowed = () => new Response(
  JSON.stringify({ success: false, error: 'You do not have permission to do this' }),
  { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (!(await callerMay(req, 'job'))) return notAllowed();

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  try {
    const nowIso = new Date().toISOString();

    const { data: due, error } = await supabase
      .from('posts')
      .select('id, content, media_url, publisher_name, workspace_id, scheduled_publisher_id, scheduled_at')
      .eq('schedule_status', 'scheduled')
      .lte('scheduled_at', nowIso)
      .order('scheduled_at', { ascending: true })
      .limit(MAX_PER_RUN);

    if (error) throw error;

    const results: Array<Record<string, unknown>> = [];

    for (const post of due ?? []) {
      // Claim the row so parallel runs cannot double-publish.
      const { data: claimed, error: claimErr } = await supabase
        .from('posts')
        .update({ schedule_status: 'publishing' })
        .eq('id', post.id)
        .eq('schedule_status', 'scheduled')
        .select('id')
        .maybeSingle();

      if (claimErr || !claimed) continue;

      let publisherId: string | null = post.scheduled_publisher_id ?? null;

      if (!publisherId) {
        const { data: pub } = await supabase
          .from('publishers')
          .select('id')
          .eq('name', post.publisher_name)
          .eq('workspace_id', post.workspace_id)
          .maybeSingle();
        publisherId = pub?.id ?? null;
      }

      if (!publisherId) {
        await supabase
          .from('posts')
          .update({ schedule_status: 'failed', schedule_error: 'No connected publisher found for this post' })
          .eq('id', post.id);
        results.push({ id: post.id, ok: false, error: 'no_publisher' });
        continue;
      }

      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/linkedin-post`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          },
          body: JSON.stringify({
            publisherId,
            content: post.content,
            postId: post.id,
            mediaUrl: post.media_url ?? null,
          }),
        });

        const payload = await res.json().catch(() => ({}));

        if (res.ok && payload?.success) {
          await supabase
            .from('posts')
            .update({ schedule_status: 'published', schedule_error: null })
            .eq('id', post.id);
          results.push({ id: post.id, ok: true });
        } else {
          const message = payload?.error || `LinkedIn publish failed (${res.status})`;
          await supabase
            .from('posts')
            .update({ schedule_status: 'failed', schedule_error: String(message).slice(0, 500) })
            .eq('id', post.id);
          results.push({ id: post.id, ok: false, error: message });
        }
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Unknown error';
        await supabase
          .from('posts')
          .update({ schedule_status: 'failed', schedule_error: message.slice(0, 500) })
          .eq('id', post.id);
        results.push({ id: post.id, ok: false, error: message });
      }
    }

    return new Response(JSON.stringify({ success: true, processed: results.length, results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(
      JSON.stringify({ success: false, error: e instanceof Error ? e.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
