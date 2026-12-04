-- © 2026 rejson59 — wszystkie prawa zastrzeżone. Licencja: /LICENSE
--
-- 2026-12-04 — wzmocnienie filtra auto-moderacji (dowody: zgłoszenia i
-- wiadomości z 2026-12; m.in. „I hate Jews.” z 2026-12-04 08:39 UTC
-- przeszło przez filtr, bo lista nie miała żadnego wzorca pod Żydów
-- poza hasłami „antysemit.*").
--
-- Zasady doboru (zgodne z dotychczasowymi trybami):
--   substring — frazy jednoznacznie obraźliwe, wprost;
--   prefix    — rdzenie słów obraźliwych (odmiany);
--   word      — całe słowa obraźliwe.
-- Operacja jest idempotentna — można uruchomić ponownie.

insert into public.rejchat_blocked_phrases (phrase, match_mode)
select phrase, mode from (values
  ('i hate jews','substring'),
  ('hate jews','substring'),
  ('hate jew','substring'),
  ('jew lover','substring'),
  ('death to jews','substring'),
  ('kill all jews','substring'),
  ('gas the jews','substring'),
  ('nienawidzę żydów','substring'),
  ('nienawidze zydow','substring'),
  ('żydzi do gazu','substring'),
  ('zydzi do gazu','substring'),
  ('gazować żydów','substring'),
  ('gazowac zydow','substring'),
  ('juden raus','substring'),
  ('kike','substring'),
  ('k1ke','substring'),
  ('жид','substring'),
  ('coon','word'),
  ('forn','prefix')
) as add(phrase, mode)
where not exists (
  select 1 from public.rejchat_blocked_phrases f
  where lower(f.phrase) = lower(add.phrase) and f.match_mode = add.mode
);
