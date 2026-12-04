-- © 2026 rejson59 — wszystkie prawa zastrzeżone. Licencja: /LICENSE
--
-- 2026-12-04 — cicha rola moderatora społeczności (RejChat/Community).
--
-- Co się zmienia i dlaczego:
--
-- 1. Nowa, domyślna BRAK widoczność: rola NIE jest oznaczana publicznie.
--    Bez odznaki, bez wpisu w profilu, bez badge'a w czacie. Rola żyje
--    wyłącznie w ukrytej tabeli `rejchat_moderators` i w działaniach,
--    które moderator wykonuje (jak właściciel): usuwanie wiadomości,
--    ostrzeżenia, blokady pisania.
--
-- 2. `community_login` i `community_whoami` zwracają flagę `is_moderator`
--    TYLKO dla samego zalogowanego użytkownika (self). Klient używa jej,
--    żeby pokazywać przyciski moderacji wyłącznie moderatorowi. Flaga
--    nigdy nie trafia do list publicznych (`community_chat_list`, profil
--    publiczny, odznaki) — odznaki dalej renderują się wyłącznie z
--    `is_owner`/`is_bot`.
--
-- 3. Uprawnienia moderatora (pełny moderator):
--      * usuwanie cudzych wiadomości publicznych — `community_chat_delete`
--        teraz pozwala też moderatorom;
--      * ostrzeżenia (Warn) — nowa funkcja `rejchat_mod_warn(p_token, …)`;
--      * blokady pisania (Write Blocks) — nowa funkcja
--        `rejchat_mod_mute(p_token, …)` (0 = zdejmij blokadę).
--    Moderator nie może ostrzec ani wyciszyć konta właściciela, bota
--    ani drugiego moderatora.
--
-- 4. Token moderatora to zwykły token społeczności (PIN/sesja) — nie ma
--  dostępu do panelu admina (`is_widget_admin()`), zgłoszeń, fraz filtra,
--  banów IP ani ustawień. To celowo węższy zakres niż panel.
--
-- Wszystko idempotentne — można uruchomić ponownie bez szkody.
-- Grant dla konkretnego konta wykonano osobnym, jednorazowym krokiem
-- (celowo NIE tutaj: ta migracja nie może nikogo wdrażać na stałe).

/* ------------------------------------------------------------------ */
/* 1. Ukryta tabela moderatorów                                        */
/* ------------------------------------------------------------------ */

create table if not exists public.rejchat_moderators (
  user_id    uuid primary key references public.community_users(id) on delete cascade,
  granted_by uuid,
  note       text,
  created_at timestamptz not null default now()
);

alter table public.rejchat_moderators enable row level security;
-- Brak polityk RLS → brak odczytu/zapisu z anon/authenticated.
-- Dostęp wyłącznie przez funkcje SECURITY DEFINER poniżej.

create or replace function public.is_community_moderator(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $$
  select exists (
    select 1 from public.rejchat_moderators where user_id = p_user_id
  );
$$;

/* ------------------------------------------------------------------ */
/* 2. Usunięcie cudzych wiadomości publicznych również dla moderatorów */
/* ------------------------------------------------------------------ */

create or replace function public.community_chat_delete(p_token text, p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  v_user record;
  v_is_owner boolean := false;
  v_is_moderator boolean := false;
  v_deleted integer := 0;
begin
  select * into v_user from public.community_session_user(p_token);
  select coalesce(cu.is_owner, false),
         public.is_community_moderator(cu.id)
    into v_is_owner, v_is_moderator
    from public.community_users cu
   where cu.id = v_user.user_id;

  delete from public.community_chat m
   where m.id = p_id
     and (m.author_id = v_user.user_id or v_is_owner or v_is_moderator);
  get diagnostics v_deleted = row_count;

  return jsonb_build_object('deleted', v_deleted > 0);
end;
$$;

/* ------------------------------------------------------------------ */
/* 3. Self-flagi z logowania i whoami (tylko dla samego użytkownika)   */
/* ------------------------------------------------------------------ */

create or replace function public.community_whoami(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public', 'extensions'
as $function$
declare
  v_user record;
begin
  if p_token is null or char_length(trim(p_token)) < 16 then
    return jsonb_build_object('username', null);
  end if;
  select cu.id, cu.username, cu.is_owner into v_user
    from public.community_sessions cs
    join public.community_users cu on cu.id = cs.user_id
   where cs.token_hash = encode(extensions.digest('rejson_comm_sess_v1:' || trim(p_token), 'sha256'), 'hex');
  if v_user.id is null then
    return jsonb_build_object('username', null);
  end if;
  return jsonb_build_object(
    'username', v_user.username,
    'is_owner', coalesce(v_user.is_owner, false),
    'is_moderator', public.is_community_moderator(v_user.id)
  );
end;
$function$;

-- `community_login`: dokładamy wyłącznie is_moderator do odpowiedzi.
do $$
declare
  def text;
begin
  select pg_get_functiondef(p.oid) into def
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'community_login' and p.pronargs = 2;

  if def is null then
    raise exception 'Brak funkcji public.community_login(text, text).';
  end if;

  if def like '%''is_moderator''%' then
    raise notice 'community_login już zwraca is_moderator — pomijam.';
    return;
  end if;

  def := replace(def,
    'select id, username, pin_hash, is_owner into v_user from public.community_users',
    'select id, username, pin_hash, is_owner, public.is_community_moderator(id) as is_moderator into v_user from public.community_users');

  def := replace(def,
    '''is_owner'', coalesce(v_user.is_owner, false));',
    '''is_owner'', coalesce(v_user.is_owner, false), ''is_moderator'', coalesce(v_user.is_moderator, false));');

  if def not like '%is_moderator%' then
    raise exception 'Nie udało się dołożyć is_moderator do community_login — definicja funkcji się zmieniła. Sprawdź ją ręcznie.';
  end if;

  execute def;
end $$;

/* ------------------------------------------------------------------ */
/* 4. Moderator: ostrzeżenie (Warn)                                     */
/* ------------------------------------------------------------------ */

create or replace function public.rejchat_mod_warn(p_token text, p_username text, p_reason text)
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  me record;
  target record;
  reason_text text := btrim(coalesce(p_reason, ''));
begin
  select * into me from public.community_session_user(p_token);
  if not (select coalesce(cu.is_owner, false) from public.community_users cu where cu.id = me.user_id)
     and not public.is_community_moderator(me.user_id) then
    raise exception 'Brak uprawnień moderatora.';
  end if;

  if char_length(reason_text) < 3 or char_length(reason_text) > 300 then
    raise exception 'Powód musi mieć 3–300 znaków.';
  end if;

  select id, is_owner, is_bot into target
    from public.community_users
   where username_lower = lower(btrim(coalesce(p_username, '')));
  if target.id is null then
    raise exception 'Nie znaleziono konta.';
  end if;
  if target.is_owner or target.is_bot or public.is_community_moderator(target.id) then
    raise exception 'Nie można ostrzec tego konta.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('rejchat-warn:' || target.id::text, 0));
  if (select count(*) from public.rejchat_warnings where user_id = target.id and created_at > clock_timestamp() - interval '24 hours') >= 10 then
    raise exception 'Limit ostrzeżeń dla konta na 24 godziny.';
  end if;

  insert into public.rejchat_warnings(user_id, reason, issued_by)
  values (target.id, reason_text, me.user_id);
  return true;
end;
$$;

/* ------------------------------------------------------------------ */
/* 5. Moderator: blokada pisania (Write Blocks)                        */
/* ------------------------------------------------------------------ */

create or replace function public.rejchat_mod_mute(p_token text, p_username text, p_minutes integer, p_reason text default '')
returns boolean
language plpgsql
security definer
set search_path to 'public', 'pg_temp'
as $$
declare
  me record;
  target record;
  reason text := btrim(coalesce(p_reason, ''));
begin
  select * into me from public.community_session_user(p_token);
  if not (select coalesce(cu.is_owner, false) from public.community_users cu where cu.id = me.user_id)
     and not public.is_community_moderator(me.user_id) then
    raise exception 'Brak uprawnień moderatora.';
  end if;

  if p_minutes is null or p_minutes not in (-1, 0, 5, 15, 30, 60, 1440, 10080) then
    raise exception 'Nieprawidłowy czas wyciszenia.';
  end if;
  if char_length(reason) > 200 or reason ~ '[[:cntrl:]]' then
    raise exception 'Powód może mieć maksymalnie 200 znaków i nie może zawierać znaków sterujących.';
  end if;

  select id, is_owner, is_bot into target
    from public.community_users
   where username_lower = lower(btrim(coalesce(p_username, '')));
  if target.id is null then
    raise exception 'Nie znaleziono konta.';
  end if;
  if target.is_owner or target.is_bot or public.is_community_moderator(target.id) then
    raise exception 'Nie można wyciszyć tego konta.';
  end if;

  if p_minutes = 0 then
    delete from public.rejchat_write_blocks where user_id = target.id;
  else
    insert into public.rejchat_write_blocks(user_id, until_at, reason)
    values (target.id,
            case when p_minutes = -1 then null else now() + make_interval(mins => p_minutes) end,
            reason)
    on conflict (user_id) do update
      set until_at = excluded.until_at, created_at = now(), reason = excluded.reason;
  end if;
  return true;
end;
$$;
