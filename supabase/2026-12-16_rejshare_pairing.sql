-- RejShare: krótkotrwałe, jednorazowe rendezvous dla połączeń WebRTC.
-- SDP jest przechowywane najwyżej 2 minuty; treść plików i wiadomości
-- pozostaje na urządzeniach i płynie zaszyfrowanym kanałem WebRTC.
create table if not exists public.rejshare_rooms (
  code text primary key check (code ~ '^[0-9]{4}$'),
  host_secret_hash text not null check (host_secret_hash ~ '^[0-9a-f]{64}$'),
  guest_secret_hash text check (guest_secret_hash is null or guest_secret_hash ~ '^[0-9a-f]{64}$'),
  offer text not null check (octet_length(offer) <= 65536),
  answer text check (answer is null or octet_length(answer) <= 65536),
  device_name text check (device_name is null or char_length(device_name) <= 40),
  state text not null default 'waiting' check (state in ('waiting','requested','approved','answered','rejected')),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default (clock_timestamp() + interval '2 minutes')
);
create index if not exists rejshare_rooms_expiry_idx on public.rejshare_rooms(expires_at);
alter table public.rejshare_rooms enable row level security;
revoke all on public.rejshare_rooms from public, anon, authenticated;

grant usage on schema public to service_role;

create table if not exists public.rejshare_rate_limits (
  ip_hash text not null check (ip_hash ~ '^[0-9a-f]{64}$'),
  action text not null check (action in ('create','request','poll','answer','decide','close')),
  bucket bigint not null,
  hits integer not null default 0,
  primary key (ip_hash, action, bucket)
);
create index if not exists rejshare_rate_bucket_idx on public.rejshare_rate_limits(bucket);
alter table public.rejshare_rate_limits enable row level security;
revoke all on public.rejshare_rate_limits from public, anon, authenticated;

create or replace function public.rejshare_rate_limit(p_ip_hash text, p_action text, p_limit integer)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare current_bucket bigint; used integer;
begin
  if p_ip_hash !~ '^[0-9a-f]{64}$' or p_action not in ('create','request','poll','answer','decide','close') or p_limit < 1 or p_limit > 120 then
    raise exception 'Nieprawidłowe żądanie.';
  end if;
  current_bucket := floor(extract(epoch from clock_timestamp()) / 60)::bigint;
  insert into public.rejshare_rate_limits(ip_hash, action, bucket, hits)
    values (p_ip_hash, p_action, current_bucket, 1)
  on conflict (ip_hash, action, bucket) do update set hits = public.rejshare_rate_limits.hits + 1
  returning hits into used;
  delete from public.rejshare_rate_limits where bucket < current_bucket - 2;
  return jsonb_build_object('allowed', used <= p_limit, 'retry_after', 60 - mod(floor(extract(epoch from clock_timestamp()))::integer, 60));
end;
$$;

create or replace function public.rejshare_create(p_code text, p_host_secret_hash text, p_offer text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  delete from public.rejshare_rooms where expires_at <= clock_timestamp();
  if p_code !~ '^[0-9]{4}$' or p_host_secret_hash !~ '^[0-9a-f]{64}$' or p_offer is null or octet_length(p_offer) > 65536 then
    raise exception 'Nieprawidłowe dane parowania.';
  end if;
  insert into public.rejshare_rooms(code, host_secret_hash, offer)
    values (p_code, p_host_secret_hash, p_offer);
  return jsonb_build_object('ok', true, 'expires_in', 120);
end;
$$;

create or replace function public.rejshare_request(p_code text, p_guest_secret_hash text, p_device_name text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare room public.rejshare_rooms;
begin
  if p_code !~ '^[0-9]{4}$' or p_guest_secret_hash !~ '^[0-9a-f]{64}$' or p_device_name is null or char_length(p_device_name) > 40 then
    raise exception 'Nieprawidłowy kod lub wygasła sesja.';
  end if;
  select * into room from public.rejshare_rooms where code = p_code and expires_at > clock_timestamp() for update;
  if not found then raise exception 'Nieprawidłowy kod lub wygasła sesja.'; end if;
  if room.guest_secret_hash is null then
    update public.rejshare_rooms set guest_secret_hash = p_guest_secret_hash, device_name = p_device_name, state = 'requested'
      where code = p_code returning * into room;
  elsif room.guest_secret_hash <> p_guest_secret_hash then
    raise exception 'To połączenie ma już oczekujące urządzenie.';
  end if;
  return jsonb_build_object('state', room.state, 'device_name', room.device_name,
    'offer', case when room.state in ('approved','answered') then room.offer else null end);
end;
$$;

create or replace function public.rejshare_host_status(p_code text, p_host_secret_hash text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare room public.rejshare_rooms;
begin
  if p_code !~ '^[0-9]{4}$' or p_host_secret_hash !~ '^[0-9a-f]{64}$' then raise exception 'Sesja RejShare wygasła.'; end if;
  select * into room from public.rejshare_rooms where code = p_code and host_secret_hash = p_host_secret_hash and expires_at > clock_timestamp();
  if not found then raise exception 'Sesja RejShare wygasła.'; end if;
  return jsonb_build_object('state', room.state, 'device_name', room.device_name, 'answer', room.answer,
    'expires_at', room.expires_at);
end;
$$;

create or replace function public.rejshare_guest_status(p_code text, p_guest_secret_hash text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare room public.rejshare_rooms;
begin
  if p_code !~ '^[0-9]{4}$' or p_guest_secret_hash !~ '^[0-9a-f]{64}$' then raise exception 'Sesja RejShare wygasła.'; end if;
  select * into room from public.rejshare_rooms where code = p_code and guest_secret_hash = p_guest_secret_hash and expires_at > clock_timestamp();
  if not found then raise exception 'Sesja RejShare wygasła.'; end if;
  return jsonb_build_object('state', room.state, 'offer', case when room.state in ('approved','answered') then room.offer else null end);
end;
$$;

create or replace function public.rejshare_decide(p_code text, p_host_secret_hash text, p_allow boolean)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare changed integer;
begin
  if p_code !~ '^[0-9]{4}$' or p_host_secret_hash !~ '^[0-9a-f]{64}$' or p_allow is null then raise exception 'Nieprawidłowa decyzja.'; end if;
  update public.rejshare_rooms set state = case when p_allow then 'approved' else 'rejected' end
    where code = p_code and host_secret_hash = p_host_secret_hash and state = 'requested' and expires_at > clock_timestamp();
  get diagnostics changed = row_count;
  if changed <> 1 then raise exception 'Nie ma oczekującego urządzenia.'; end if;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.rejshare_answer(p_code text, p_guest_secret_hash text, p_answer text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare changed integer;
begin
  if p_code !~ '^[0-9]{4}$' or p_guest_secret_hash !~ '^[0-9a-f]{64}$' or p_answer is null or octet_length(p_answer) > 65536 then
    raise exception 'Nieprawidłowa odpowiedź parowania.';
  end if;
  update public.rejshare_rooms set answer = p_answer, state = 'answered'
    where code = p_code and guest_secret_hash = p_guest_secret_hash and state = 'approved' and answer is null and expires_at > clock_timestamp();
  get diagnostics changed = row_count;
  if changed <> 1 then raise exception 'Połączenie nie zostało zaakceptowane lub wygasło.'; end if;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.rejshare_close(p_code text, p_host_secret_hash text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare changed integer;
begin
  delete from public.rejshare_rooms where code = p_code and host_secret_hash = p_host_secret_hash;
  get diagnostics changed = row_count;
  return jsonb_build_object('ok', changed = 1);
end;
$$;

create or replace function public.rejshare_cancel(p_code text, p_guest_secret_hash text)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public as $$
declare changed integer;
begin
  update public.rejshare_rooms set state = 'rejected'
    where code = p_code and guest_secret_hash = p_guest_secret_hash and expires_at > clock_timestamp();
  get diagnostics changed = row_count;
  return jsonb_build_object('ok', changed = 1);
end;
$$;

create or replace function public.rejshare_cleanup_expired()
returns integer language plpgsql security definer set search_path = pg_catalog, public as $$
declare removed integer;
begin
  delete from public.rejshare_rooms where expires_at <= clock_timestamp();
  get diagnostics removed = row_count;
  delete from public.rejshare_rate_limits where bucket < floor(extract(epoch from clock_timestamp()) / 60)::bigint - 2;
  return removed;
end;
$$;

revoke all on function public.rejshare_rate_limit(text,text,integer) from public, anon, authenticated;
revoke all on function public.rejshare_create(text,text,text) from public, anon, authenticated;
revoke all on function public.rejshare_request(text,text,text) from public, anon, authenticated;
revoke all on function public.rejshare_host_status(text,text) from public, anon, authenticated;
revoke all on function public.rejshare_guest_status(text,text) from public, anon, authenticated;
revoke all on function public.rejshare_decide(text,text,boolean) from public, anon, authenticated;
revoke all on function public.rejshare_answer(text,text,text) from public, anon, authenticated;
revoke all on function public.rejshare_close(text,text) from public, anon, authenticated;
revoke all on function public.rejshare_cancel(text,text) from public, anon, authenticated;
revoke all on function public.rejshare_cleanup_expired() from public, anon, authenticated;
grant execute on function public.rejshare_rate_limit(text,text,integer) to service_role;
grant execute on function public.rejshare_create(text,text,text) to service_role;
grant execute on function public.rejshare_request(text,text,text) to service_role;
grant execute on function public.rejshare_host_status(text,text) to service_role;
grant execute on function public.rejshare_guest_status(text,text) to service_role;
grant execute on function public.rejshare_decide(text,text,boolean) to service_role;
grant execute on function public.rejshare_answer(text,text,text) to service_role;
grant execute on function public.rejshare_close(text,text) to service_role;
grant execute on function public.rejshare_cancel(text,text) to service_role;
grant execute on function public.rejshare_cleanup_expired() to service_role;

-- Usuń poprzednią wersję zadania przy ponownym zastosowaniu migracji.
do $$
declare existing_job record;
begin
  for existing_job in select jobid from cron.job where jobname = 'rejshare-cleanup' loop
    perform cron.unschedule(existing_job.jobid);
  end loop;
end;
$$;
select cron.schedule('rejshare-cleanup', '* * * * *', 'select public.rejshare_cleanup_expired()');
