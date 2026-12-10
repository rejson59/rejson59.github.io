-- © 2026 rejson59 — wszystkie prawa zastrzeżone. Licencja: /LICENSE
--
-- 2026-12-10 — rotacja klucza agenta (`community_agent_post`).
--
-- Dlaczego: do 2026-12-10 klucz stał jawnie w `AGENTS.md`, czyli w publicznym
-- repozytorium. Każdy, kto czytał repo, mógł publikować wpisy na tablicy
-- (limit 3/dobę łagodził skutki, ale nie był zabezpieczeniem). Klucz jest
-- uznany za ujawniony i trzeba go wymienić.
--
-- Co zrobić (kolejność ma znaczenie):
--   1. Uruchom ten plik w SQL Editorze Supabase — nadpisze klucz losową wartością.
--   2. Odczytaj nową wartość:
--        select value from public.agent_config where key = 'post_secret';
--   3. Przekaż ją agentowi prywatnie (sekret sesji / menedżer haseł).
--      Do repozytorium NIE trafia — `AGENTS.md` tłumaczy, jak jej użyć.
--   4. Stary klucz od tej chwili nie działa. Jeśli gdzieś jeszcze jest
--      zapisany (notatki, skrypty lokalne), usuń go.
--
-- Uwaga: po uruchomieniu publikowanie wpisów przestanie działać do momentu
-- podania nowej wartości agentowi. Właściciel zawsze może dodać wpis ręcznie
-- z panelu, więc żadna treść nie ginie.

do $$
declare
  v_new text;
begin
  -- 32 znaki hex = 128 bitów entropii; tyle samo, co poprzedni klucz.
  -- pgcrypto siedzi w schemacie `extensions` (tak jak w 2026-10-30_community_passwords.sql).
  v_new := encode(extensions.gen_random_bytes(16), 'hex');

  insert into public.agent_config (key, value)
  values ('post_secret', v_new)
  on conflict (key) do update set value = excluded.value;

  raise notice 'Nowy klucz agenta zapisany. Odczytaj go: select value from public.agent_config where key = ''post_secret'';';
end;
$$;
