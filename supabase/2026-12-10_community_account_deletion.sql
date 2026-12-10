-- © 2026 rejson59 — wszystkie prawa zastrzeżone. Licencja: /LICENSE
--
-- 2026-12-10 — samoobsługowe usunięcie konta (RODO, art. 17).
--
-- Problem, który to naprawia
-- --------------------------
-- Konto RejChata/profile można było założyć w 10 sekund, ale usunąć już nie:
-- jedyna droga prowadziła przez właściciela i ręczne SQL-e. To niezgodne
-- z informacją, że dane są przetwarzane na podstawie zgody (art. 7 ust. 3
-- RODO — zgodę trzeba móc wycofać tak samo łatwo, jak się ją dało).
--
-- Co robi funkcja
-- ---------------
--   * sprawdza token sesji (`community_session_user`, ten sam mechanizm co
--     reszta funkcji konta),
--   * wymaga wpisania potwierdzenia `USUŃ KONTO` (przypadkowe kliknięcie
--     nie kasuje konta),
--   * usuwa wiersz z `community_users`; wszystkie powiązania mają
--     `on delete cascade`, więc giną też wiadomości, posty, reakcje, sesje
--     i pliki powiązane z kontem,
--   * nie rusza konta bota (`is_bot = true`) — inaczej zniknęłaby tożsamość
--     wpisów agenta; panel administracyjny używa osobnego konta Supabase Auth,
--     więc usunięcie konta społeczności nie odbiera dostępu do panelu.
--
-- Czego NIE usuwa (świadomie)
-- ---------------------------
--   * rekordów, w których kolumna użytkownika ma `on delete set null`
--     (m.in. historia blokad IP, zgłoszenia błędów) — zostają bez powiązania
--     z osobą, bo są potrzebne do bezpieczeństwa serwisu,
--   * zanonimizowanych statystyk odwiedzin (nie wskazują osoby).
--
-- Wycofanie: `drop function public.community_delete_account(text, text);`

create or replace function public.community_delete_account(p_token text, p_confirm text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $fn$
declare
  v_session record;
  v_user record;
begin
  if coalesce(trim(p_confirm), '') <> 'USUŃ KONTO' then
    return jsonb_build_object('ok', false, 'error', 'confirmation_required');
  end if;

  select * into v_session from public.community_session_user(p_token);
  if v_session.user_id is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_session');
  end if;

  select id, username, is_bot into v_user
    from public.community_users
   where id = v_session.user_id;

  if v_user.id is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_session');
  end if;
  if v_user.is_bot then
    return jsonb_build_object('ok', false, 'error', 'bot_account');
  end if;

  /* Panel administracyjny loguje się osobnym kontem Supabase Auth
     (`api/session.js`), więc usunięcie konta społeczności nie może odebrać
     nikomu dostępu do panelu — nie ma tu czego dodatkowo chronić. */

  delete from public.community_users where id = v_user.id;

  return jsonb_build_object('ok', true, 'username', v_user.username);
end;
$fn$;

revoke all on function public.community_delete_account(text, text) from public;
grant execute on function public.community_delete_account(text, text) to anon, authenticated;

comment on function public.community_delete_account(text, text) is
  'Samoobsługowe usunięcie konta: token sesji + wpisane potwierdzenie „USUŃ KONTO”. Kaskady usuwają treści.';
