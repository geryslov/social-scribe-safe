-- 1. Invite links. The token sat on workspaces, which anyone could read while the invite was on.
--    It moves to its own table that only workspace owners and admins can read. Every workspace
--    gets a new token, so links handed out (or read) before this stop working.
CREATE TABLE public.workspace_invites (
  workspace_id UUID PRIMARY KEY REFERENCES public.workspaces(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL DEFAULT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
ALTER TABLE public.workspace_invites ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.workspace_invites FROM anon, authenticated;
GRANT SELECT, UPDATE ON public.workspace_invites TO authenticated;
GRANT ALL ON public.workspace_invites TO service_role;

CREATE POLICY "Managers can view invites" ON public.workspace_invites
  FOR SELECT TO authenticated USING (public.user_can_manage_workspace(workspace_id));
CREATE POLICY "Managers can update invites" ON public.workspace_invites
  FOR UPDATE TO authenticated
  USING (public.user_can_manage_workspace(workspace_id))
  WITH CHECK (public.user_can_manage_workspace(workspace_id));

INSERT INTO public.workspace_invites (workspace_id) SELECT id FROM public.workspaces;

CREATE FUNCTION public.create_workspace_invite() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.workspace_invites (workspace_id) VALUES (NEW.id);
  RETURN NEW;
END $$;
CREATE TRIGGER create_workspace_invite AFTER INSERT ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION public.create_workspace_invite();

-- Kept so clients still on the old code keep loading. Its old values open nothing any more.
COMMENT ON COLUMN public.workspaces.invite_token IS 'Unused since 2026-12-27. Invite tokens live in workspace_invites.';

-- The join page is open to people without an account: they get one workspace, for its exact token.
CREATE FUNCTION public.get_workspace_by_invite(_token text)
RETURNS TABLE (id uuid, name text, slug text, company_name text, logo_url text, description text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT w.id, w.name, w.slug, w.company_name, w.logo_url, w.description
  FROM public.workspace_invites i JOIN public.workspaces w ON w.id = i.workspace_id
  WHERE i.token = _token AND w.invite_enabled
$$;
GRANT EXECUTE ON FUNCTION public.get_workspace_by_invite(text) TO anon, authenticated;

DROP POLICY "Users see their workspaces" ON public.workspaces;
CREATE POLICY "Users see their workspaces" ON public.workspaces
  FOR SELECT TO authenticated USING (public.user_has_workspace_access(id));

-- 2. Posts. Any member, view-only ones included, could change every post of their workspace.
DROP POLICY "Anyone can update posts" ON public.posts;
CREATE POLICY "Workspace editors can update posts" ON public.posts
  FOR UPDATE TO authenticated
  USING (public.user_can_assign(workspace_id))
  WITH CHECK (public.user_can_assign(workspace_id));
