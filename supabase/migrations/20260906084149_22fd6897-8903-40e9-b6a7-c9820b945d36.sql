ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS schedule_status text,
  ADD COLUMN IF NOT EXISTS schedule_error text,
  ADD COLUMN IF NOT EXISTS scheduled_publisher_id uuid REFERENCES public.publishers(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS posts_schedule_due_idx
  ON public.posts (schedule_status, scheduled_at)
  WHERE schedule_status = 'scheduled';