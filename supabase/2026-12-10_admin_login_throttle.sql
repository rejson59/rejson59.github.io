-- © 2026 rejson59 — wszystkie prawa zastrzeżone. Licencja: /LICENSE
--
-- 2026-12-10 — trwały licznik nieudanych logowań do panelu administracyjnego.
--
-- Problem, który to naprawia
-- --------------------------
-- `rejhub2/api/session.js` liczył nieudane próby hasła w mapie w pamięci
-- instancji funkcji. Vercel uruchamia kilka instancji i każdy deploy zaczyna
-- od zera, więc limit 10 prób / 10 minut obowiązywał **na instancję**, a nie
-- naprawdę. Przy zgadywaniu hasła rozproszonym po instancjach limit
-- praktycznie nie istniał.
--
-- Co dodaje ta migracja
-- ---------------------
--   * tabela `admin_login_attempts` (jeden wiersz na skrót adresu IP),
--   * funkcja `admin_login_gate(p_ip_hash, p_action)`:
--       'check' — czy adres jest zablokowany,
--       'fail'  — policz nieudaną próbę (10. blokuje na 10 minut),
--       'ok'    — zalogowano, wyczyść licznik.
--
-- Kod woła ją z kluczem `service_role` (tylko serwer). Klient nie ma dostępu
-- do tabeli ani do funkcji, więc nie może sobie „wyczyścić” blokady.
-- Skrót IP liczy `api/session.js` (SHA-256); baza nie widzi adresów jawnie.
--
-- Wdrożenie jest odporne na kolejność: dopóki migracja nie jest zastosowana,
-- `api/session.js` dostaje 404 z RPC i po cichu korzysta z licznika w pamięci.
-- Po zastosowaniu migracji limit działa globalnie, bez zmiany kodu.
--
-- Jak zastosować: SQL Editor w Supabase → wklej całość → Run.
-- Wycofanie: `drop function public.admin_login_gate(text, text); drop table public.admin_login_attempts;`

/* ------------------------------------------------------------------ */
/* Tabela licznika                                                     */
/* ------------------------------------------------------------------ */

create table if not exists public.admin_login_attempts (
  ip_hash text primary key,
  failures integer not null default 0,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  blocked_until timestamptz
);

comment on table public.admin_login_attempts is
  'Nieudane logowania do panelu (skrót IP, nie adres). Tylko service_role.';

alter table public.admin_login_attempts enable row level security;
revoke all on table public.admin_login_attempts from anon, authenticated;
grant all on table public.admin_login_attempts to service_role;

/* ------------------------------------------------------------------ */
/* Funkcja bramy                                                      */
/* ------------------------------------------------------------------ */

create or replace function public.admin_login_gate(
  p_ip_hash text,
  p_action text default 'check'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $fn$
declare
  lim constant integer := 10;                     -- tyle samo co w api/session.js
  win constant interval := interval '10 minutes'; -- okno liczenia
  block_for constant interval := interval '10 minutes';
  now_ts timestamptz := now();
  rec public.admin_login_attempts;
begin
  /* Zły lub pusty skrót: nie blokujemy, bo nie ma czego zapisać. Kod i tak
     liczy wtedy tylko w pamięci. */
  if p_ip_hash is null or length(p_ip_hash) < 16 then
    return jsonb_build_object('ok', false, 'blocked', false, 'retry_after', 0);
  end if;

  if p_action = 'ok' then
    delete from public.admin_login_attempts where ip_hash = p_ip_hash;
    return jsonb_build_object('ok', true, 'blocked', false, 'retry_after', 0);
  end if;

  /* Sprzątanie starych wpisów przy okazji zapisu — tabela nie rośnie w
     nieskończoność, a nie potrzebujemy do tego osobnego crona. */
  if p_action = 'fail' then
    delete from public.admin_login_attempts
     where last_seen < now_ts - interval '1 day'
       and (blocked_until is null or blocked_until <= now_ts);
  end if;

  select * into rec from public.admin_login_attempts where ip_hash = p_ip_hash;

  if rec.ip_hash is null then
    if p_action = 'fail' then
      insert into public.admin_login_attempts (ip_hash, failures)
      values (p_ip_hash, 1);
      return jsonb_build_object('ok', true, 'blocked', false, 'retry_after', 0, 'failures', 1);
    end if;
    return jsonb_build_object('ok', true, 'blocked', false, 'retry_after', 0, 'failures', 0);
  end if;

  /* Aktywna blokada — nie liczymy dalej, tylko mówimy kiedy spróbować. */
  if rec.blocked_until is not null and rec.blocked_until > now_ts then
    return jsonb_build_object(
      'ok', true,
      'blocked', true,
      'retry_after', ceil(extract(epoch from rec.blocked_until - now_ts))::integer
    );
  end if;

  /* Blokada minęła albo okno liczenia się skończyło — licznik od zera. */
  if (rec.blocked_until is not null and rec.blocked_until <= now_ts)
     or rec.first_seen < now_ts - win then
    if p_action = 'fail' then
      update public.admin_login_attempts
         set failures = 1,
             first_seen = now_ts,
             last_seen = now_ts,
             blocked_until = null
       where ip_hash = p_ip_hash;
      return jsonb_build_object('ok', true, 'blocked', false, 'retry_after', 0, 'failures', 1);
    end if;
    delete from public.admin_login_attempts where ip_hash = p_ip_hash;
    return jsonb_build_object('ok', true, 'blocked', false, 'retry_after', 0, 'failures', 0);
  end if;

  if p_action = 'fail' then
    update public.admin_login_attempts
       set failures = rec.failures + 1,
           last_seen = now_ts,
           blocked_until = case
             when rec.failures + 1 >= lim then now_ts + block_for
             else null
           end
     where ip_hash = p_ip_hash
     returning * into rec;

    return jsonb_build_object(
      'ok', true,
      'blocked', rec.blocked_until is not null,
      'retry_after', case
        when rec.blocked_until is null then 0
        else ceil(extract(epoch from rec.blocked_until - now_ts))::integer
      end,
      'failures', rec.failures
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'blocked', false,
    'retry_after', 0,
    'failures', rec.failures
  );
end;
$fn$;

revoke all on function public.admin_login_gate(text, text) from public, anon, authenticated;
grant execute on function public.admin_login_gate(text, text) to service_role;

comment on function public.admin_login_gate(text, text) is
  'Licznik nieudanych logowań do panelu: check/fail/ok. Tylko service_role.';
