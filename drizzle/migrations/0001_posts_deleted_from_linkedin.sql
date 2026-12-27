-- A post deleted from LinkedIn keeps its row, its results and the people who engaged.
ALTER TABLE public.posts
  ADD COLUMN linkedin_deleted_at timestamptz,
  ADD COLUMN linkedin_deleted_by uuid;
COMMENT ON COLUMN public.posts.linkedin_deleted_at IS 'When the post was deleted from LinkedIn through ThoughtOS. Its results stay as they were then.';
