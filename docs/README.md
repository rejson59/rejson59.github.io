# Dokumentacja RejHuba — spis

Krótki przewodnik po `docs/`. Wszystko po polsku, bo tak mówi reszta repozytorium.

**Zacznij tutaj, jeśli:**

| Chcesz… | Przeczytaj |
| --- | --- |
| wdrożyć zmianę i nie zepsuć produkcji | [wdrozenie.md](wdrozenie.md) |
| dodać sekret, zmienić hasło, obrócić klucz | [wdrozenie.md](wdrozenie.md) — sekcja „Sekrety i klucze” |
| wiedzieć, jak działa nawigacja i topbar | [nawigacja.md](nawigacja.md) |
| zrozumieć podglądy kart projektów | [podglady-projektow.md](podglady-projektow.md) |
| dodać logowanie do osobnego projektu | [wspolne-konto-projekty.md](wspolne-konto-projekty.md) |
| wejść w bezpieczeństwo czatu i moderację | [rejchat-bezpieczenstwo.md](rejchat-bezpieczenstwo.md), [rejchat-filtr-tresci.md](rejchat-filtr-tresci.md) |
| zrozumieć powiadomienia | [powiadomienia.md](powiadomienia.md), [rejchat-powiadomienia.md](rejchat-powiadomienia.md) |

## Aplikacje i funkcje

| Plik | O czym jest |
| --- | --- |
| [rejchat-bezpieczenstwo.md](rejchat-bezpieczenstwo.md) | zgłoszenia, ostrzeżenia, panel moderacji w RejChacie |
| [rejchat-filtr-tresci.md](rejchat-filtr-tresci.md) | serwerowy filtr tekstu (wpisy, DM, nicki) i lista blokad |
| [rejchat-powiadomienia.md](rejchat-powiadomienia.md) | dzwonek: polubienia, komentarze, odpowiedzi |
| [rejchat-propozycja-tablica.md](rejchat-propozycja-tablica.md) | wnioski z publicznego zgłoszenia o edycji wiadomości |
| [rejfile.md](rejfile.md) | plik do 100 MiB na 3 dni, link z sekretem we fragmencie URL |
| [rejshare.md](rejshare.md) | krótkotrwałe parowanie WebRTC, QR, transfer P2P, rate limit i ograniczenia sieci |
| [rejfile-notatki.md](rejfile-notatki.md) | notatki na tym samym mechanizmie dostępu co plik |
| [rejsejf.md](rejsejf.md) | prywatna przestrzeń notatek i plików właściciela |
| [rejtools.md](rejtools.md) | publiczna lista narzędzi z wyszukiwaniem |
| [classhub-postepy.md](classhub-postepy.md) | fiszki i quiz czasowników nieregularnych |
| [prywatne-studio.md](prywatne-studio.md) | `/szklane-studio`: treść wyłącznie w bazie |

## Strona, konto, ruch

| Plik | O czym jest |
| --- | --- |
| [nawigacja.md](nawigacja.md) | wspólny topbar, `css/shared-topbar.css`, wersja bez JS |
| [podglady-projektow.md](podglady-projektow.md) | kolejka podglądów w ramkach, IntersectionObserver |
| [powiadomienia.md](powiadomienia.md) | jeden dzwonek łączący RejChat i zdarzenia witryny |
| [reklamy-i-uslugi.md](reklamy-i-uslugi.md) | strony usług, formularz „napisz do mnie” |
| [seo.md](seo.md) | `robots.txt`, `sitemap.xml`, `noindex` RejFile |
| [wspolne-konto-projekty.md](wspolne-konto-projekty.md) | **jak podłączyć konto rejson59 do osobnego projektu** |
| [konto-i-agenci-plan.md](konto-i-agenci-plan.md) | plan wspólnego konta i pracy agentów (stan z 29.10.2026) |

## Praca nad wieloma projektami naraz

| Plik | O czym jest |
| --- | --- |
| [koordynator-projektow.md](koordynator-projektow.md) | propozycje zmian wysyłane jako PR-y do innych repozytoriów — **tylko po decyzji właściciela** |
| [plan-integracji-projektow.md](plan-integration-projektow.md) | rejestr publicznych projektów i stanu ich łączenia |

## Zasady, których nie łamiemy

- `rejson59.github.io` **nie jest już witryną** — to strony przekierowania. Nowe treści idą do `rejhub2/`.
- Każde powiadomienie musi pochodzić z realnych danych (szczegóły: [powiadomienia.md](powiadomienia.md)).
- Hasła, klucze `service_role` i inne sekrety **nigdy** do repozytorium. Wyjątki (świadome, jawne): klucz `anon` Supabase i klucz publikowania wpisów agenta.
- Licencja i AI-NOTICE zostają w każdej stronie — patrz `AGENTS.md`.
