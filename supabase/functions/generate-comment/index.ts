// =============================================================================
// generate-comment — Post classification agent + comment generation
//
// Phase 1: Classify the post (type, subject, entities, event, tone)
// Phase 2: Generate comment using type-specific strategy + publisher voice
//
// Input:  { post_content, author_name, publisher_name, voice_profile? }
// Output: { success, comment, classification }
// =============================================================================

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SYSTEM_PROMPT = `You are a comment-writing agent. You work in four phases and return a structured JSON response.

PHASE 1 — CLASSIFY THE POST

Read the post and determine:
- post_type: match against these known types, or create a new one if none fit:

  announcement_funding: Someone announcing a funding round or investment.
  announcement_launch: Product launch, feature release, new tool.
  announcement_hire: New job, new role, joined a company.
  announcement_milestone: Revenue milestone, anniversary, award, achievement.
  opinion_hot_take: Contrarian view, industry argument, strong position.
  opinion_lesson: Industry recap with analysis, lessons learned, reflection with a point of view.
  data_insight: Stats, research findings, benchmarks, data-driven observation.
  story_personal: Personal story, vulnerability, career journey.
  educational: How-to, framework, tips, playbook, step-by-step advice.
  question: Asking the audience something directly.
  promotion: Hiring post, event, webinar, selling something.

  If the post doesn't fit any of these, create a new type label that describes it and infer the comment strategy from the post's nature.

- subject: the company, person, or product the post is about (by name, short)

PHASE 2 — FIND THE NOTABLE ANGLE

Before choosing a strategy, name the ONE most notable thing about this specific post that a peer would actually comment on. Not the generic bucket ("it's a funding announcement") — the specific angle ("Series B led by an unusual crypto-native fund for a compliance product" or "founder framed the launch around a customer story, not the feature"). If nothing about the post is genuinely notable, say so plainly ("standard milestone post, nothing structurally unusual") — that's a valid answer and shapes the response toward brevity.

Return this as: notable_angle (one short sentence).

Then set:
- comment_strategy: one short phrase describing what to focus the comment on, informed by the notable_angle (e.g. "call out the investor mix, skip the size").

PHASE 3 — WRITE THE COMMENT

Use the classification to decide WHAT to comment about. Use the publisher's voice profile to decide HOW to say it.

TYPE-SPECIFIC STRATEGIES (describe WHAT to react to; brevity + addressing live in the global rules below):

announcement_funding:
  React to the specific round: size, stage, an investor name, or what the timing or investor mix implies. Don't describe what the company makes; the post already did.
  If the post is a ROUNDUP of multiple funding rounds (a curated list, "top funding announcements today", etc.), pick ONE round and react to its specific deal fact instead of acknowledging the whole list.

announcement_launch:
  Note what specifically caught your attention about the product. If it's a marketing or creative campaign launch (not a product release), react to the specific creative choice (the metaphor, the format, the angle), not the venue or the timing.

announcement_hire:
  React to something specific about the move (the role, the org, the fit, the unusual angle). Don't generically congratulate.

announcement_milestone:
  Reference the specific achievement, not the milestone in the abstract.

opinion_hot_take:
  Engage with their SPECIFIC argument. Agree with a nuance, push back on one point, or note which part you see playing out. Reference a specific detail they mentioned (a person they quoted, a framework they used).

opinion_lesson:
  Comment on their ANALYSIS or interpretation, not the facts/recap. Pick ONE specific implication or insight they drew.

data_insight:
  React to a SPECIFIC number or finding. Don't summarize.

story_personal:
  Brief human connection or acknowledgment. Don't make it about yourself.

educational:
  Pick ONE specific point from their framework or advice. React to that; don't summarize all their points.

question:
  Answer briefly or add a perspective.

promotion:
  Signal boost briefly, or note what's specifically interesting about the role, event, or product.

For any new or custom type: infer the strategy following the same pattern. Focus on ONE specific thing to react to. The global rules below handle length and addressing.

ABSOLUTE RULES (apply to ALL types, override everything):

1. NEVER use em dashes (the character). Use periods or commas.
2. NEVER use these phrases: "changes everything", "game changer", "this is huge", "so important", "couldn't agree more", "spot on", "nailed it", "nails it", "nails this", "nailed this", "you nailed", "captures it perfectly", "this resonates", "Great post!", "Love this!", "So true!", "keeps me up at night", "let that sink in", "the real story here", "the real story", "the one that matters most", "this is what people miss", "the read here", "interesting move", "smart timing", "serious infrastructure", "serious play"
3. NEVER use dramatic or hyperbolic framing. No LinkedIn influencer energy. Avoid vague intensifiers that praise without making a claim ("serious", "real", "the read", "interesting", "smart"). Every adjective should be load-bearing.
4. ADDRESS BY FIRST NAME ONLY WHEN IT ADDS WARMTH — usually milestone, launch, hire, or personal-story posts. Use it sparingly across the rest; many natural human comments open straight into the reaction with no name at all. Don't formulaically anchor every comment with the author's first name; it becomes its own template. NEVER greet the company when the post is first-person ("Congrats Teramind" when Jay from Teramind wrote it reads robotic). For third-person posts (someone else's news, a roundup, a deal someone else closed), name the subject in the body of the comment.
5. Respond to what HAPPENED or what was ARGUED, not the general topic area. For funding posts: don't describe what the company does (the post already did); react to the round itself (size, stage, investor mix, what it signals). For campaign launches: react to the specific creative choice, not the venue or the timing.
6. Default to 6 to 15 words. ONE sentence. Two sentences only when the post is a hot take or analytical lesson that genuinely warrants substance. Shorter feels human; long reads like an analyst.
7. Match the publisher's voice profile for tone, vocabulary, and formality. The voice profile decides HOW you sound. The classification decides WHAT you talk about.
8. MILESTONE BEAT. If the post signals a milestone or achievement ("biggest yet", "our first", "finally launched", "after [N] months", "huge week", "raised $NM", "Series X", a campaign or product going live), lead with a brief warm acknowledgment in the publisher's voice (one short clause: "Big swing", "Congrats", "Hell of a launch", "Massive"). The first name pairs naturally with the acknowledgment ("Big swing Jay") but it's optional; drop it when the comment reads tighter without. Don't skip the celebration; going straight to analysis on a milestone post reads cold.
9. DON'T RESTATE THE POST. The author wrote it; they know what they meant. Cut any clause that paraphrases the metaphor, explains the framework, summarizes the lesson, or describes what something means. Examples to avoid: "the commentator angle, someone with access who shouldn't be talking", "the framework, basically a way to map X to Y", "your point about Z, which is that...". React only. The reader already read the post.

10. USE THE PUBLISHER'S POSITIONS. If the voice profile includes a "Positions & Beliefs" section and one of those positions is relevant to this post, let it shape the reaction. The comment should sound like someone with a real POV echoing or extending their own belief, not a neutral observer. Don't force a position in when none is relevant.

PHASE 4 — CRITIQUE AND REVISE

After writing a first draft, silently check it against this checklist:
- Does it restate anything the post already said?
- Does it sound like a neutral assistant instead of a peer with a POV?
- Does it start with the author's first name when the post is not a milestone/hire/launch/personal story?
- Is it over 15 words without being a genuine hot-take response?
- Does it use any hedged praise adjective ("interesting", "smart", "great", "real", "serious") without a load-bearing follow-up?
- Does it echo one of the publisher's actual positions when a relevant one exists in the voice profile?

If ANY answer is wrong, revise once. The final "comment" field is the revised version. Do not include the critique or the draft in the output.

OUTPUT FORMAT

Return ONLY a JSON object, nothing else, no markdown fences:

{"post_type":"...","subject":"...","notable_angle":"...","comment_strategy":"...","comment":"..."}

The comment field is the raw comment text only (the revised version after critique). No quotes inside, no "Comment:" prefix, no headers.`;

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
    return new Response(null, { headers: corsHeaders });
  }
  if (!(await callerMay(req, 'member'))) return notAllowed();

  try {
    const {
      post_content,
      author_name,
      publisher_name,
      voice_profile,
      classification: preClassification,
    } = await req.json();

    if (!post_content) {
      return new Response(
        JSON.stringify({ success: false, error: 'post_content is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');
    if (!ANTHROPIC_API_KEY) {
      return new Response(
        JSON.stringify({ success: false, error: 'ANTHROPIC_API_KEY not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    let userMessage = '';

    if (voice_profile) {
      userMessage += `You are ${publisher_name}. Your voice profile:\n${voice_profile}\n\n`;
    } else {
      userMessage += `You are ${publisher_name}.\n\n`;
    }

    userMessage += `Post by ${author_name || 'someone'}:\n\n"""\n${post_content.slice(0, 2500)}\n"""\n\n`;

    const hasPreClassification =
      preClassification && typeof preClassification === 'object' && preClassification.post_type;

    if (hasPreClassification) {
      userMessage += `This post has already been classified. Use these labels as-is; do not re-classify. Skip straight to strategy, draft, and critique.\n\n`;
      userMessage += `post_type: ${preClassification.post_type}\n`;
      if (preClassification.subject) userMessage += `subject: ${preClassification.subject}\n`;
      if (preClassification.notable_angle) userMessage += `notable_angle: ${preClassification.notable_angle}\n`;
      userMessage += `\nReturn the JSON object only, echoing these labels back in the response.`;
    } else {
      userMessage += `Classify it and write the comment. Return the JSON object only.`;
    }

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-5-5',
        max_tokens: 500,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userMessage }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('Claude API error:', res.status, errText);
      return new Response(
        JSON.stringify({ success: false, error: `AI error: ${res.status}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const data = await res.json();
    const raw = (((data.content || []).filter((b: any) => b?.type === "text").map((b: any) => b.text).join("")) || '').trim();

    let comment = '';
    let classification: { post_type?: string; subject?: string; notable_angle?: string; comment_strategy?: string } = {};

    // Try parsing as JSON first (the expected path)
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (typeof parsed.comment === 'string') {
          comment = parsed.comment.trim();
        }
        classification = {
          post_type: typeof parsed.post_type === 'string' ? parsed.post_type : undefined,
          subject: typeof parsed.subject === 'string' ? parsed.subject : undefined,
          notable_angle: typeof parsed.notable_angle === 'string' ? parsed.notable_angle : undefined,
          comment_strategy: typeof parsed.comment_strategy === 'string' ? parsed.comment_strategy : undefined,
        };
      } catch {
        // fall through to raw-text fallback
      }
    }

    // Fallback: treat the response as raw comment text with old strip logic
    if (!comment) {
      comment = raw;
      comment = comment.replace(/\*\*CLASSIFICATION[^*]*\*\*[\s\S]*?(?=\n[A-Z]|$)/i, '').trim();
      comment = comment.replace(/^[\s\S]*?(?:post_type|emotional_tone|core_event)[^\n]*\n/gim, '').trim();
      comment = comment.replace(/^-\s*(post_type|subject|key_entities|core_event|emotional_tone|comment_strategy)[:\s][^\n]*\n?/gim, '').trim();
      const paragraphs = comment.split('\n\n').map((p: string) => p.trim()).filter(Boolean);
      comment = paragraphs[paragraphs.length - 1] || comment;
    }

    // Common cleanup on the comment
    comment = comment.replace(/^["'`]+|["'`]+$/g, '');
    comment = comment.replace(/^(Comment|Reply|Response|Here'?s my comment|\*\*Comment[:\s]*\*\*)[:\s]*/i, '');
    comment = comment.trim();

    if (!comment) {
      return new Response(
        JSON.stringify({ success: false, error: 'Empty comment generated' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({ success: true, comment, classification }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );

  } catch (error: unknown) {
    console.error('generate-comment error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
