-- © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
-- 2026-12-23: porządki we współdzielonym projekcie Supabase. Nie usuwa danych projektów.
--
-- 1) Kopia danych Odlotka była bez RLS i z pełnymi prawami dla anon/authenticated.
--    Cofnięcie (niezalecane): disable row level security + grant.
alter table if exists public.odlotek_workspace_backup_20261210 enable row level security;
revoke all on table public.odlotek_workspace_backup_20261210 from anon, authenticated;

-- 2) Push: wywołuj Vercela tylko, gdy w kolejce jest coś do wysłania
--    (ten sam warunek co w rejhub2/api/push-send.js).
select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'rejhub-push-sender'),
  command := $cmd$
  select net.http_post(
    url := 'https://rejhub.vercel.app/api/push-send',
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type','application/json','x-push-key',(select send_secret from public.push_config where id = 1)),
    timeout_milliseconds := 15000
  )
  where exists (select 1 from public.push_outbox where sent_at is null and attempts < 5);
$cmd$
);

-- 3) Dziennik crona (wspólny dla projektów): trzymaj 7 dni.
select cron.schedule(
  'cron-run-details-retention',
  '53 3 * * *',
  $cmd$delete from cron.job_run_details where end_time < now() - interval '7 days'$cmd$
);
