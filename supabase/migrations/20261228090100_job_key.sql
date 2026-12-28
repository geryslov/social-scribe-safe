-- Run by a person in the SQL editor: Lovable's agent may not touch the vault.
-- Apply this BEFORE deploying the functions the scheduled jobs and the reaction trigger call.

BEGIN;

-- A private key for the scheduled jobs and the reaction trigger. They used the public key, so an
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

COMMIT;
