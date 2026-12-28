// =============================================================================
// auto-like-target-posts
//
// Server-side auto-like loop. For a single target with auto_like=true, iterates
// unliked engagement_posts and calls like-linkedin-post (auto:true) with a
// jittered spacing so it doesn't look bot-y. Stops on daily cap or auth error.
// Every attempt is logged into engagement_auto_like_runs so the Activity tab
// can show what happened, per day, per target.
//
// Input:  { workspace_id, target_id, trigger? }
// Output: { success, attempted, liked, skipped_already, cap_reached, failed }
// =============================================================================

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MIN_DELAY_MS = 6_000;
const MAX_DELAY_MS = 12_000;
// Per-run cap: like at most ONE post and ONE comment per target per run.
// Keeps the auto-liker deliberate and low-volume.
const MAX_POSTS_PER_RUN = 1;
const MAX_COMMENTS_PER_RUN = 1;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const jitter = () => MIN_DELAY_MS + Math.floor(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS));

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
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { workspace_id, target_id } = await req.json();
    if (!workspace_id || !target_id) {
      return new Response(JSON.stringify({ success: false, error: 'workspace_id + target_id required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    if (!(await callerMay(req, 'publish', workspace_id))) return notAllowed();

    const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2.45.0');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

    const { data: target } = await supabase
      .from('engagement_targets')
      .select('id, name, publisher_id, workspace_id, auto_like')
      .eq('id', target_id).eq('workspace_id', workspace_id).maybeSingle();

    if (!target) {
      return new Response(JSON.stringify({ success: false, error: 'target not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    if (!target.auto_like) {
      return new Response(JSON.stringify({ success: true, skipped: 'auto_like_off' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Per target per day: at most ONE post like and ONE comment like.
    // The workspace sync can re-trigger itself (time budget) and would otherwise
    // fire this function several times in a row, stacking likes on one person.
    // Post likes log with post_id set; comment likes log with post_id null.
    const dayStart = new Date();
    dayStart.setUTCHours(0, 0, 0, 0);
    const { data: todayRuns } = await supabase
      .from('engagement_auto_like_runs')
      .select('post_id, status')
      .eq('target_id', target_id)
      .in('status', ['liked', 'skipped_already'])
      .gte('run_at', dayStart.toISOString());

    const runsToday = (todayRuns || []) as Array<{ post_id: string | null }>;
    const postLikedToday = runsToday.some((r) => r.post_id !== null);
    const commentLikedToday = runsToday.some((r) => r.post_id === null);

    if (postLikedToday && commentLikedToday) {
      return new Response(JSON.stringify({ success: true, skipped: 'daily_quota_done' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }


    const { data: posts } = postLikedToday ? { data: [] as any[] } : await supabase
      .from('engagement_posts')
      .select('id, linkedin_post_url, content, is_liked, published_at')
      .eq('target_id', target_id)
      .eq('is_liked', false)
      .order('published_at', { ascending: false })
      .limit(MAX_POSTS_PER_RUN);

    const queue = (posts || []) as Array<{ id: string; linkedin_post_url: string; content: string | null }>;
    let attempted = 0, liked = 0, skipped_already = 0, failed = 0;
    let capReached = false;

    for (let i = 0; i < queue.length; i++) {
      if (capReached) break;
      const p = queue[i];
      attempted++;


      try {
        const res = await fetch(`${SUPABASE_URL}/functions/v1/like-linkedin-post`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${SERVICE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            workspace_id, publisher_id: target.publisher_id, post_id: p.id, auto: true,
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (body?.cap_reached) {
          capReached = true;
        } else if (body?.success) {
          if (body?.already_liked) skipped_already++; else liked++;
        } else {
          failed++;
        }
      } catch (err) {
        failed++;
        console.error('like invoke failed:', err);
      }

      if (i < queue.length - 1 && !capReached) {
        await sleep(jitter());
      }
    }

    // Also auto-like the target's outbound comments (comments they left on
    // other people's posts). Skips ones already liked (tracked in
    // comment_metadata.is_liked).
    let comments_attempted = 0, comments_liked = 0, comments_skipped_already = 0, comments_failed = 0;
    if (!capReached && !commentLikedToday) {
      const { data: comments } = await supabase
        .from('engagement_target_comments')
        .select('id, comment_metadata, commented_at')
        .eq('target_id', target_id)
        .order('commented_at', { ascending: false })
        .limit(MAX_COMMENTS_PER_RUN + 5);

      const cqueue = ((comments || []) as Array<{ id: string; comment_metadata: any }>)
        .filter((c) => !c?.comment_metadata?.is_liked)
        .slice(0, MAX_COMMENTS_PER_RUN);

      for (let i = 0; i < cqueue.length; i++) {
        if (capReached) break;
        const c = cqueue[i];
        comments_attempted++;
        try {
          const res = await fetch(`${SUPABASE_URL}/functions/v1/like-linkedin-comment`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${SERVICE_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              workspace_id, publisher_id: target.publisher_id, comment_id: c.id, auto: true,
            }),
          });
          const body = await res.json().catch(() => ({}));
          if (body?.cap_reached) {
            capReached = true;
          } else if (body?.success) {
            if (body?.already_liked) comments_skipped_already++; else comments_liked++;
          } else {
            comments_failed++;
          }
        } catch (err) {
          comments_failed++;
          console.error('like-comment invoke failed:', err);
        }

        if (i < cqueue.length - 1 && !capReached) {
          await sleep(jitter());
        }
      }
    }

    return new Response(JSON.stringify({
      success: true, attempted, liked, skipped_already, cap_reached: capReached, failed,
      comments_attempted, comments_liked, comments_skipped_already, comments_failed,
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (e) {
    console.error('auto-like-target-posts error:', e);
    return new Response(JSON.stringify({ success: false, error: e instanceof Error ? e.message : 'failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
