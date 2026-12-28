-- Closes what anyone holding the public key could read, change or run.
-- Apply this BEFORE deploying the edge functions that call caller_may() / is_job_key().

-- 1. A private key for the scheduled jobs and the reaction trigger. They used the public key, so an
--    edge function could not tell them from a stranger. Generated here, stored only in the vault.
SELECT vault.create_secret(
  replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  'job_key', 'Sent as x-job-key by pg_cron jobs and notify_slack_on_reaction');

CREATE FUNCTION public.is_job_key(_key text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM vault.decrypted_secrets WHERE name = 'job_key' AND decrypted_secret = _key)
$$;
REVOKE ALL ON FUNCTION public.is_job_key(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_job_key(text) TO service_role;

-- The Authorization header stays: some functions still need a valid JWT at the gateway.
SELECT cron.alter_job(
  jobid,
  command := regexp_replace(
    command,
    $re$(headers\s*:=\s*'[^']*'::jsonb)$re$,
    $new$\1 || jsonb_build_object('x-job-key', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'job_key'))$new$))
FROM cron.job WHERE command LIKE '%/functions/v1/%';

DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE command LIKE '%/functions/v1/%' AND command NOT LIKE '%x-job-key%') THEN
    RAISE EXCEPTION 'A scheduled job did not get the job key';
  END IF;
END $$;

DO $$
DECLARE src text := pg_get_functiondef('public.notify_slack_on_reaction()'::regprocedure);
DECLARE changed text := replace(src, $a$'Authorization', 'Bearer ' || anon_key$a$,
  $b$'Authorization', 'Bearer ' || anon_key,
      'x-job-key', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'job_key')$b$);
BEGIN
  IF changed = src THEN RAISE EXCEPTION 'notify_slack_on_reaction did not get the job key'; END IF;
  EXECUTE changed;
END $$;

-- 2. What an edge function asks about the signed-in person who called it.
--    member: belongs to any workspace. workspace: to this one. publish: may act on LinkedIn there.
CREATE FUNCTION public.caller_may(_need text, _workspace_id uuid DEFAULT NULL) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND coalesce(CASE _need
    WHEN 'member' THEN public.has_role(auth.uid(), 'admin'::app_role)
      OR EXISTS (SELECT 1 FROM public.workspace_members WHERE user_id = auth.uid())
    WHEN 'workspace' THEN public.user_has_workspace_access(_workspace_id)
    WHEN 'publish' THEN public.user_can_publish_linkedin(_workspace_id)
  END, false)
$$;

-- A writer may disconnect their own LinkedIn; otherwise it takes a publishing role.
CREATE FUNCTION public.caller_may_connect(_publisher_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.publishers
    WHERE id = _publisher_id
      AND (user_id = auth.uid() OR public.user_can_publish_linkedin(workspace_id)))
$$;

-- 3. Reading. The parent row (document, post, publisher) decides. Rows with no workspace: platform admins only.
DROP POLICY "Users see documents in their workspaces" ON public.documents;
CREATE POLICY "Users see documents in their workspaces" ON public.documents
  FOR SELECT TO authenticated USING (public.user_has_workspace_access(workspace_id));
DROP POLICY "Users see posts in their workspaces" ON public.posts;
CREATE POLICY "Users see posts in their workspaces" ON public.posts
  FOR SELECT TO authenticated USING (public.user_has_workspace_access(workspace_id));

DROP POLICY "Anyone can view document sections" ON public.document_sections;
CREATE POLICY "Members view document sections" ON public.document_sections
  FOR SELECT TO authenticated USING (document_id IN (SELECT id FROM public.documents));
DROP POLICY "Authenticated users can view comments in their workspaces" ON public.document_comments;
CREATE POLICY "Members view document comments" ON public.document_comments
  FOR SELECT TO authenticated USING (document_id IN (SELECT id FROM public.documents));

DROP POLICY "Anyone can view post reactors" ON public.post_reactors;
CREATE POLICY "Members view post reactors" ON public.post_reactors
  FOR SELECT TO authenticated USING (post_id IN (SELECT id FROM public.posts));
DROP POLICY "Anyone can view post comments" ON public.post_comments;
CREATE POLICY "Members view post comments" ON public.post_comments
  FOR SELECT TO authenticated USING (post_id IN (SELECT id FROM public.posts));
DROP POLICY "Anyone can view analytics history" ON public.post_analytics_history;
CREATE POLICY "Members view analytics history" ON public.post_analytics_history
  FOR SELECT TO authenticated USING (post_id IN (SELECT id FROM public.posts));
DROP POLICY "Anyone can view follower history" ON public.follower_history;
CREATE POLICY "Members view follower history" ON public.follower_history
  FOR SELECT TO authenticated USING (publisher_id IN (SELECT id FROM public.publishers));
DROP POLICY "Anyone can view linkedin posts" ON public.linkedin_posts;
CREATE POLICY "Members view linkedin posts" ON public.linkedin_posts
  FOR SELECT TO authenticated USING (publisher_id IN (SELECT id FROM public.publishers));

-- 4. Writing. Only edge functions write these, with the service key, which needs no policy.
DROP POLICY "Anyone can insert post reactors" ON public.post_reactors;
DROP POLICY "Anyone can update post reactors" ON public.post_reactors;
DROP POLICY "Anyone can insert post comments" ON public.post_comments;
DROP POLICY "Anyone can insert analytics history" ON public.post_analytics_history;
DROP POLICY "Anyone can update analytics history" ON public.post_analytics_history;
DROP POLICY "Anyone can insert follower history" ON public.follower_history;
DROP POLICY "Anyone can update follower history" ON public.follower_history;

-- Edit history: only as yourself, only for something you can see.
DROP POLICY "Anyone can insert document edit history" ON public.document_edit_history;
CREATE POLICY "Members record document edits" ON public.document_edit_history
  FOR INSERT TO authenticated
  WITH CHECK (edited_by = auth.uid() AND document_id IN (SELECT id FROM public.documents));
DROP POLICY "Anyone can insert section edit history" ON public.section_edit_history;
CREATE POLICY "Members record section edits" ON public.section_edit_history
  FOR INSERT TO authenticated
  WITH CHECK (edited_by = auth.uid() AND document_id IN (SELECT id FROM public.documents));
DROP POLICY "Anyone can insert edit history" ON public.post_edit_history;
CREATE POLICY "Members record post edits" ON public.post_edit_history
  FOR INSERT TO authenticated
  WITH CHECK (edited_by = auth.uid() AND post_id IN (SELECT id FROM public.posts));

-- 5. Uploaded files. Strangers could list every file name. Links to a single file keep working.
DROP POLICY "Anyone can view documents files" ON storage.objects;
CREATE POLICY "Admins list documents files" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'documents' AND public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY "Anyone can view publisher avatars" ON storage.objects;
CREATE POLICY "Signed-in people list publisher avatars" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'publisher-avatars');
DROP POLICY "Anyone can view post media" ON storage.objects;
CREATE POLICY "Signed-in people list post media" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'post-media');
