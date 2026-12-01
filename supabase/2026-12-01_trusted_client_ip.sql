-- © 2026 rejson59 — wszystkie prawa zastrzeżone. Licencja: /LICENSE
--
-- 2026-12-01 — zaufany adres klienta (poprawka obejścia blokad IP).
--
-- Problem, który to naprawia
-- --------------------------
-- `community_request_ip()` brało pierwszy człon nagłówka `x-forwarded-for`:
--
--     split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1)
--
-- Pierwszy człon pochodzi od KLIENTA. Wystarczyło wysłać własny nagłówek
-- (`X-Forwarded-For: 1.2.3.4`), żeby `community_ip_hash()` policzył inny
-- skrót — a wtedy blokady sieci z `community_ip_bans` przestawały działać
-- i limity rejestracji/logowania „per sieć” można było obejść bez końca.
-- Brama Supabase (Kong) dokłada prawdziwy adres NA KOŃCU listy, a `x-real-ip`
-- i `cf-connecting-ip` ustawia sama — tych klient nie nadpisze.
--
-- Nowa kolejność: `x-real-ip` → `cf-connecting-ip` → OSTATNI człon
-- `x-forwarded-for`. Ta sama kolejność co w funkcji brzegowej RejFile
-- (`supabase/functions/rejfile/index.js` — `.pop()`), więc oba systemy widzą
-- wreszcie ten sam adres.
--
-- Co z istniejącymi blokadami?
-- ----------------------------
-- Klient, który nie podszywał się pod obcy adres, ma `x-forwarded-for`
-- jednoelementowy — skrót wychodzi identyczny, więc aktywne blokady działają
-- dalej. Zmieniają się wyłącznie skróty pochodzące z podszycia (czyli
-- dokładnie te, które i tak nie powinny były zadziałać). Jeśli po wdrożeniu
-- jakaś blokada przestanie łapać, dołóż ją ponownie z panelu —
-- `admin_ip_ban_user` liczy skrót już nową, poprawną metodą.
--
-- Uwaga (świadomie poza tą migracją): ten sam wzorzec siedzi w
-- `supabase/2026-10-28_visitor_days_rollup.sql` (funkcja
-- `heartbeat_page_presence`, ok. wiersza 139). To wyłącznie statystyki
-- odwiedzin — podmiana adresu pozwala „nabić” licznik obecności, ale nie
-- daje dostępu do danych. Poprawka wymaga odtworzenia całej funkcji, więc
-- jest osobnym krokiem (opis w `docs/wdrozenie.md`).

/* ------------------------------------------------------------------ */
/* Zaufany adres klienta                                              */
/* ------------------------------------------------------------------ */

create or replace function public.community_request_ip()
returns text
language plpgsql
stable
as $fn$
declare
  h jsonb;
  v text;
begin
  begin
    h := current_setting('request.headers', true)::jsonb;
  exception when others then
    h := null;
  end;
  if h is null then return null; end if;

  /* 1. Nagłówki ustawiane przez zaufaną bramę (nie da się ich podrobić). */
  v := nullif(btrim(coalesce(h ->> 'x-real-ip', '')), '');
  if v is null then
    v := nullif(btrim(coalesce(h ->> 'cf-connecting-ip', '')), '');
  end if;

  /* 2. Ostatni człon listy — to ten dopisany przez bramę, nie przez klienta. */
  if v is null then
    v := nullif(btrim(
      split_part(coalesce(h ->> 'x-forwarded-for', ''), ',',
                 array_length(string_to_array(coalesce(h ->> 'x-forwarded-for', ''), ','), 1))
    ), '');
  end if;

  /* 3. Tylko sensowne adresy; śmieci traktujemy jak brak adresu. */
  if v is not null and v !~ '^[0-9a-fA-F:.]{3,45}$' then
    v := null;
  end if;

  return v;
end;
$fn$;

revoke all on function public.community_request_ip() from public, anon, authenticated;

comment on function public.community_request_ip() is
  'Adres klienta z nagłówków ustawianych przez bramę (x-real-ip, cf-connecting-ip, ostatni x-forwarded-for). Pierwszy człon XFF jest podrabialny — nigdy go nie używaj.';
