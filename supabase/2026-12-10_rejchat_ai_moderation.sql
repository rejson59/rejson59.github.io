-- Druga opinia AI działa po blokadzie regułowej i jest jednorazowa.
-- Przeglądarka nie może sama nadać sobie zgody: Edge Function weryfikuje sesję,
-- pyta model i zapisuje decyzję oraz (tylko dla pewnego „allow”) krótką zgodę.
-- Trigger nadal blokuje zwykły tekst; zgoda jest wiązjąca tylko dla tego konta,
-- dokładnie tej treści i jednego użycia. AI nie może przepuścić treści, której
-- reguły przepuściły, ani złagodzić innych blokad poza treścią wiadomości.

create table if not exists public.rejchat_ai_decisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.community_users(id) on delete set null,
  feature text not null check (feature in ('filter','report_triage')),
  input_sha256 text not null check (char_length(input_sha256)=64),
  excerpt text not null default '' check (char_length(excerpt)<=160),
  rule_matches jsonb not null default '[]'::jsonb,
  verdict text not null check (verdict in ('allow','block','triage')),
  confidence numeric(3,2) not null default 0 check (confidence between 0 and 1),
  category text not null default 'other' check (char_length(category)<=40),
  reason text not null default '' check (char_length(reason)<=240),
  model text not null default '' check (char_length(model)<=80),
  created_at timestamptz not null default clock_timestamp()
);
create index if not exists rejchat_ai_decisions_created_idx on public.rejchat_ai_decisions(created_at desc);
create index if not exists rejchat_ai_decisions_user_idx on public.rejchat_ai_decisions(user_id, created_at desc) where user_id is not null;
alter table public.rejchat_ai_decisions enable row level security;
revoke all on public.rejchat_ai_decisions from public,anon,authenticated;

create table if not exists public.rejchat_ai_allowances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.community_users(id) on delete cascade,
  content_sha256 text not null check (char_length(content_sha256)=64),
  decision_id uuid not null references public.rejchat_ai_decisions(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default clock_timestamp()
);
create unique index if not exists rejchat_ai_allowances_decision_idx on public.rejchat_ai_allowances(decision_id);
create index if not exists rejchat_ai_allowances_lookup_idx on public.rejchat_ai_allowances(user_id, content_sha256, expires_at) where used_at is null;
alter table public.rejchat_ai_allowances enable row level security;
revoke all on public.rejchat_ai_allowances from public,anon,authenticated;

-- Triage zgłoszeń jest rekomendacją, nie decyzją: AI podpowiada kolejność i
-- streszcza dowód, ale nie zamyka zgłoszenia i nie nakłada kary.
create table if not exists public.rejchat_report_ai_triage (
  report_id uuid primary key references public.rejchat_reports(id) on delete cascade,
  priority text not null check (priority in ('high','normal','low')),
  category text not null check (category in ('spam','abuse','sexual','threat','other')),
  summary text not null check (char_length(summary) between 1 and 300),
  recommendation text not null check (char_length(recommendation) between 1 and 300),
  model text not null default '' check (char_length(model)<=80),
  created_at timestamptz not null default clock_timestamp(),
  refreshed_at timestamptz not null default clock_timestamp()
);
create index if not exists rejchat_report_ai_triage_refreshed_idx on public.rejchat_report_ai_triage(refreshed_at desc);
alter table public.rejchat_report_ai_triage enable row level security;
revoke all on public.rejchat_report_ai_triage from public,anon,authenticated;

create or replace function public.rejchat_ai_allowance_ok(p_user uuid,p_content text) returns boolean
language plpgsql
security definer
set search_path = public,extensions,pg_temp
as $$
declare
  hash text := encode(extensions.digest(coalesce(p_content,''),'sha256'),'hex');
  picked uuid;
begin
  if p_user is null then
    return false;
  end if;

  update public.rejchat_ai_allowances
     set used_at = clock_timestamp()
   where id = (
     select id
       from public.rejchat_ai_allowances
      where user_id = p_user
        and content_sha256 = hash
        and used_at is null
        and expires_at > clock_timestamp()
      order by created_at desc
      limit 1
      for update skip locked
   )
  returning id into picked;

  return picked is not null;
end $$;
revoke all on function public.rejchat_ai_allowance_ok(uuid,text) from public,anon,authenticated;

-- Triggiery filtrowania biorą tę funkcję pod uwagę wyłącznie przy pełnym
-- dopasowaniu treści. Zwykły tekst (bez zgody AI) nadal kończy się wyjątkiem.
create or replace function public.rejchat_enforce_moderation() returns trigger
language plpgsql
security definer
set search_path = public,pg_temp
as $$
begin
  if exists(select 1 from public.rejchat_write_blocks b where b.user_id=new.author_id and (b.until_at is null or b.until_at>now())) then
    raise exception 'Twoje konto ma zablokowaną możliwość pisania w RejChat.';
  end if;
  if public.rejchat_text_blocked(new.content) and not public.rejchat_ai_allowance_ok(new.author_id,new.content) then
    raise exception 'Treść zawiera niedozwoloną frazę. Zmień wiadomość i spróbuj ponownie.';
  end if;
  return new;
end $$;
revoke all on function public.rejchat_enforce_moderation() from public,anon,authenticated;

create or replace function public.admin_rejchat_ai_overview(p_limit integer default 40) returns jsonb
language plpgsql
security definer
set search_path = public,pg_temp
as $$
declare
  lim integer := greatest(1,least(coalesce(p_limit,40),100));
begin
  if not coalesce(public.is_widget_admin(),false) then
    raise exception 'Brak uprawnień administratora.';
  end if;

  return coalesce((
    select jsonb_agg(to_jsonb(q) order by q.created_at desc, q.id desc)
      from (
        select d.id,d.user_id,u.username as author_name,d.feature,d.verdict,d.confidence,d.category,d.reason,d.excerpt,d.rule_matches,d.model,d.created_at
          from public.rejchat_ai_decisions d
          left join public.community_users u on u.id=d.user_id
         order by d.created_at desc,d.id desc
         limit lim
      ) q
  ),'[]'::jsonb);
end $$;
revoke all on function public.admin_rejchat_ai_overview(integer) from public,anon,authenticated;
grant execute on function public.admin_rejchat_ai_overview(integer) to authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'rejchat-ai-moderation-cleanup';
select cron.schedule('rejchat-ai-moderation-cleanup','37 * * * *',$cron$
  delete from public.rejchat_ai_allowances
   where (expires_at < clock_timestamp() - interval '1 day') or (used_at is not null and used_at < clock_timestamp() - interval '7 days');
  delete from public.rejchat_ai_decisions
   where created_at < clock_timestamp() - interval '90 days';
  delete from public.rejchat_report_ai_triage
   where refreshed_at < clock_timestamp() - interval '90 days';
$cron$);
