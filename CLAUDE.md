# CLAUDE.md — Social-Scribe-Safe (ThoughtOS)

## What This Is
Multi-tenant LinkedIn thought leadership platform. Agency operators manage publishers (clients), generate AI-written posts, publish to LinkedIn, track analytics, and engage with other people's content.

## Stack
- **Frontend:** React + TypeScript + Vite + Tailwind + shadcn/ui
- **Backend:** Supabase (PostgreSQL + Edge Functions + RLS + Auth)
- **AI:** Claude Sonnet 5.5 (`claude-sonnet-5-5`) via Anthropic API (post generation, voice profiles, comment classification + generation). Sonnet 4.5 was retired 2026-11-30; when a model is retired, swap the ID in every function. Read replies by joining all `type: "text"` content blocks, never `content[0].text`.
- **External APIs:** Apify (LinkedIn post scraping, profile enrichment), Firecrawl (LinkedIn profile scraping), LinkedIn Community Management API (posting, commenting, liking, reactions)
- **Deployment:** Lovable (auto-deploys from GitHub). Edge Functions must be redeployed via Lovable sync or Supabase dashboard after changes.
- **Fonts:** DM Sans (body), Bricolage Grotesque (display), JetBrains Mono (mono)
- **Primary color:** Violet (#7C3AED), workspace-customizable via theme

## GitHub
`https://github.com/geryslov/social-scribe-safe`

## Supabase
- Project ID: `vstuoqlvakfvrowpxsae`
- URL: `https://vstuoqlvakfvrowpxsae.supabase.co`
- CLI not linked locally — deploy Edge Functions via Lovable or Supabase dashboard

## Key Architecture

### Multi-tenancy
- `workspaces` table with `workspace_id` FK on all data tables
- RLS via `user_has_workspace_access()` (SELECT) and `user_can_create_in_workspace()` (INSERT/UPDATE)
- Legacy data has `workspace_id = NULL`: platform admins only
- Child tables (sections, comments, reactors, history) read through their parent row. Reactors, post comments and analytics/follower history are written by edge functions only: never add an `Anyone can…` policy
- Roles: **owner** (full access) / **admin** (manage members + workspace, generate, publish) / **creator** (generate AI, assign posts, publish to LinkedIn) / **member** (read-only)
- Per-role SQL helpers: `user_workspace_role()`, `user_can_generate_ai()`, `user_can_assign()`, `user_can_publish_linkedin()`, `user_can_manage_workspace()` — use these in new RLS policies instead of hardcoding role checks
- Client-side: `useWorkspacePermissions()` returns `{role, can: {generateAi, assign, publishLinkedIn, manageWorkspace, invite}}`. Global admin (`isAdmin` from `useAuth`) gets every permission
- `workspace_members.email` is denormalized for display (backfilled from `auth.users`); `sync_workspace_member_email()` keeps it fresh
- Invite tokens live in `workspace_invites` (owners/admins only). The old `workspaces.invite_token` column is unused. The join page and `linkedin-auth` look one up with `get_workspace_by_invite(token)`
- Posts UPDATE needs `user_can_assign()`; view-only members cannot change posts
- Workspace UPDATE and member writes are restricted to owner/admin only — creators cannot change roles or edit workspace settings

### Edge Functions (supabase/functions/)
**Every function checks its caller** (`verify_jwt = false`, or a gateway check the public key passes, protects nothing). Each carries the same `callerMay(req, need, workspaceId)` block: `'job'` = service key or `x-job-key` only; `'member'` = signed in and in any workspace (AI helpers with no workspace); `'workspace'` = in that workspace; `'publish'` = may act on LinkedIn there. Rules live in SQL: `caller_may()`, `caller_may_connect()` (disconnect/refresh in `linkedin-auth`). Derive the workspace from the row when the request has only an id. New function = paste the block; new cron job = send `x-job-key` from `vault.decrypted_secrets` (`job_key`), or it gets 403. Not checked: `linkedin-auth/start` takes a publisher id from a plain popup link.

| Function | Purpose |
|---|---|
| `create-document` | AI post generation with 690-line system prompt, multi-publisher voice profiles. WRITER ANALYSIS section uses voice profiles when available. Multi-publisher docs get per-voice labeling. |
| `generate-comment` | **Post classification agent** — classifies post type (announcement, opinion, educational, etc.), then generates comment using type-specific strategy + publisher voice profile. Dedicated function, does NOT route through create-document. max_tokens: 100. |
| `generate-voice-profile` | Scrapes LinkedIn (Firecrawl → Apify fallback) + analyzes existing posts → generates structured voice profile per publisher. Bans LinkedIn influencer phrases from vocabulary. |
| `fetch-comment-engagement` | Queries LinkedIn Social Metadata API for reactions + replies on posted comments. Batch support (10 at a time). |
| `run-research` | Intelligence layer: Reddit + HN + Brave search → engagement-ranked feed |
| `fetch-target-posts` | Apify: fetches LinkedIn posts from engagement targets (async run + poll). Filters out reposts. Also extracts profile data (avatar, title, company) from author info. |
| `fetch-target-comments` | Apify (`harvestapi/linkedin-profile-comments`): fetches a single target's comments on OTHER people's posts (their outbound comment activity). Stores comment + parent post into `engagement_target_comments`. Runs on target-add and via the manual "Fetch comments" button. |
| `fetch-target-comments-batch` | Batched version: one Apify comments run per 40 profiles, attributes comments back to targets by commenter username. Invoked by `sync-all-engagement-targets` so comment activity refreshes on the same daily cadence as posts. |
| `post-linkedin-comment` | Posts comments via LinkedIn Community Management API. Tries multiple URN variants. Updates engagement_comment status with dual-write (server + client fallback). |
| `like-linkedin-post` | Likes posts via LinkedIn Reactions API |
| `enrich-engagement-target` | Apify: enriches engagement target with profile data (name, title, company, avatar) |
| `linkedin-post` | Publishes posts to LinkedIn. Checks the caller itself: the service key (scheduler), or `user_can_publish_linkedin()` in both the writer's and the post's workspace. With `action: 'edit' \| 'delete'` it changes the text of a post it published, or deletes it from LinkedIn and sets `posts.linkedin_deleted_at`; the row and its results stay. Signed-in people only |
| `linkedin-auth` | LinkedIn OAuth flow |
| `fetch-linkedin-posts` | Fetches publisher's own post analytics. A post LinkedIn fails to answer for keeps its last numbers (`failedCount` in the answer). LinkedIn closes API versions yearly: override with the `LINKEDIN_API_VERSION` secret |
| `parse-document` | PDF/DOCX/CSV file parsing |
| `split-document` | Splits documents into sections |
| `rewrite-section` | AI section rewriting |
| `scrape-linkedin` | Firecrawl profile scraping (avatar) |
| `notify-slack` / `notify-slack-reaction` | Slack webhook notifications |

### Core Tables
- `publishers` — LinkedIn profiles/clients with `voice_profile` TEXT + `voice_profile_generated_at`, OAuth tokens
- `documents` / `document_sections` — AI-generated content with sections
- `posts` — LinkedIn posts with full analytics tracking
- `workspaces` / `workspace_members` — Multi-tenant workspaces

### Intelligence Layer Tables
- `monitoring_topics` — Per-publisher research keywords (company/product/category)
- `intelligence_items` — Research results ranked by engagement score
- `research_runs` — Research execution history
- `workspace_research_settings` — Schedule config
- `workspace_api_keys` — Per-workspace API keys (Brave, Apify, etc.)

### Engagement Layer Tables
- `engagement_folders` — Per-publisher folders for organizing targets. Fields: workspace_id, publisher_id, name, position. Targets reference via nullable `engagement_targets.folder_id` (ON DELETE SET NULL = falls back to "Unfiled" when a folder is removed).
- `engagement_targets` — People to monitor. Fields: name, linkedin_url, linkedin_username, headline, title, company_name, avatar_url, first_name, last_name, enrichment_status, enriched_at, last_seen_at, last_fetched_at, auto_like, is_active, folder_id (nullable FK to engagement_folders)
- `engagement_posts` — Fetched LinkedIn posts from targets. Fields: linkedin_post_urn, linkedin_post_url, content, published_at, likes/comments/shares_count, is_commented, is_liked, liked_at, post_metadata JSONB
- `engagement_comments` — Comments drafted/posted on target posts. Fields: comment_text, status (draft/posted/failed), linkedin_comment_urn, posted_at, error_message, reaction_count, reply_count, reactions_breakdown JSONB, engagement_fetched_at
- `engagement_target_comments` — Comments a target left on OTHER people's posts (their outbound activity, distinct from `engagement_comments` which is what WE post). Fields: target_id, dedup_key (unique per target), comment_urn/comment_url/comment_text/commented_at, reactions_count, parent_post_url/urn/author_name/author_headline/author_url/content/published_at, comment_metadata JSONB. Surfaced in the Engagement review drawer as a merged post+comment activity feed. `engagement_targets.last_comments_fetched_at` tracks incremental fetches.

### Comment Classification Agent
Two Edge Functions, one shared classification schema:

- **`classify-post`** — Runs automatically when `CommentComposer` mounts (unless a cached classification exists on `engagement_posts.post_metadata.classification`). Small, fast Claude call (max_tokens 200) that returns `{ post_type, subject, notable_angle }` and writes it back to `post_metadata.classification` so every subsequent composer open reads from DB. Uses the same 11 known post types as `generate-comment`.
- **`generate-comment`** — Runs on "AI Suggest" click. Accepts optional `classification` in the body. When provided, skips phases 1-2 and jumps straight to strategy → draft → critique. When absent, runs the full 4-phase pipeline (backwards compatible).

Phases inside `generate-comment` (single Claude call; phases are prompt-side, not separate API calls):
1. **Phase 1 — Classify** (silent, skipped if classification supplied): Identifies post_type + subject. 11 known types + dynamic creation for unknown types.
2. **Phase 2 — Notable angle** (silent, skipped if classification supplied): Names the ONE specific thing worth reacting to on this particular post, then derives `comment_strategy` from it. Prevents the bucket-driven "every funding comment is about size/stage" flattening.
3. **Phase 3 — Draft**: Uses strategy + publisher voice profile (including any "Positions & Beliefs" section) to write a first draft.
4. **Phase 4 — Critique & revise**: Silently checks the draft against a 6-item checklist (restates the post? assistant-toned? formulaic first name? bloated? hedged praise? ignored a relevant position?) and revises once. Only the revised version is returned.

The classification strip in `CommentComposer` surfaces `post_type · notable_angle` (falls back to `comment_strategy` if angle is missing) and shows "reading post…" during the auto-classify.

Known types: announcement_funding, announcement_launch, announcement_hire, announcement_milestone, opinion_hot_take, opinion_lesson, data_insight, story_personal, educational, question, promotion.

Global banned language (enforced in comments AND voice profiles): "changes everything", "game changer", "keeps me up at night", "let that sink in", "couldn't agree more", "spot on", em dashes, all LinkedIn influencer phrases.

### Voice Profiles
Stored on `publishers.voice_profile` TEXT column. Generated by `generate-voice-profile` Edge Function. Used in:
- `create-document` — injected per-publisher for post generation
- `generate-comment` — shapes comment tone/vocabulary
- `CommentComposer` — passes voice_profile to generate-comment

Voice profile structure: Professional Identity, Writing Voice, Content Themes, Vocabulary & Phrasing (with banned phrases), Perspective & Worldview, **Positions & Beliefs** (6-10 concrete `[topic]: [take]` lines — the actual POV `generate-comment` echoes when reacting). Existing profiles generated before this section was added will lack it — regenerate to get position-aware comments.

## UI Pages
- `/` — Posts (main feed, publisher sidebar)
- `/analytics` — Workspace analytics
- `/documents` — Document library + AI generation
- `/documents/:id` — Document editor with sections
- `/intelligence` — Research feed (Feed, Topics, Settings tabs)
- `/engagement` — Master-detail CRM layout: contact list (left 320px) + post panel (right). Per-publisher folder strip scopes the entire view (queue, watching list, day counter). Bulk import, unseen badges, profile auto-enrichment, post classification agent for comments. Auto-like has jittered spacing (first like 400-800ms for responsiveness, subsequent 6-12s) and a hard 30/day server-side cap per publisher.
- `/admin` — Admin dashboard
- `WorkspaceEditModal` → **Members tab** (`WorkspaceMembersTab.tsx`) — invite link copy, per-member role select (owner/admin/creator/member), remove member. Gated by `can.manageWorkspace` / `can.invite`. Includes a role legend explaining each role's permissions.

## Conventions
- Edge Functions: self-contained, no shared utils, CORS headers, `Deno.serve()`, service role client
- Hooks: React Query with workspace-scoped query keys, `(supabase as any)` for new tables not in generated types
- Components: shadcn/ui patterns, `cn()` for className merging
- New tables: always add RLS policies using existing security functions
- For role-gated actions, prefer `useWorkspacePermissions().can.*` on the client and the `user_can_*` SQL helpers in RLS — never hardcode role lists
- Migrations: `YYYYMMDDHHMMSS_name.sql` in `supabase/migrations/`
- After building a major feature, update this CLAUDE.md

## Preferences
- Be concise and direct
- Prefer editing existing files over creating new ones
- Don't over-engineer — ship working code
- Use `as any` cast for Supabase queries on tables not yet in generated types
- No dramatic/hyperbolic language in AI outputs
- Comments should sound human, not AI — short, casual, specific to the post
