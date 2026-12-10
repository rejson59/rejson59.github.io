# RejHub — rejhub.vercel.app

**Serwis działa pod [https://rejhub.vercel.app](https://rejhub.vercel.app).**

Repozytorium `rejson59/rejson59.github.io` jest od teraz **hostem treści**
dla RejHub 2.0 (Vercel, Root Directory `rejhub2/`) oraz domem samodzielnych
projektów w podkatalogach (`/OffChat/`, `/RejSearch/`, `/RejClass/` itd.).

## Co się stało ze starą stroną

Stara witryna RejHuba (`rejson59.github.io/…`) została **wyłączona**.
Każdy jej adres odpowiada teraz lekką stroną przekierowania, która przenosi
odwiedzającego na ten sam adres w nowym serwisie — razem z parametrami
(`?…`) i kotwicą (`#…`):

| Stary adres | Nowy adres |
| --- | --- |
| `rejson59.github.io/` | `rejhub.vercel.app/` |
| `rejson59.github.io/rejchat` · `.html` | `rejhub.vercel.app/rejchat` |
| `rejson59.github.io/profil` | `rejhub.vercel.app/profil` |
| `rejson59.github.io/uslugi` | `rejhub.vercel.app/uslugi` |
| `rejson59.github.io/podroz/` | `rejhub.vercel.app/podroz` |
| … | … (pełna lista w `js/przeniesienie.js` i `scripts/jsdom/przeniesienie.test.js`) |

Przekierowanie działa bez JavaScriptu (`<meta http-equiv="refresh">`),
a dla wyszukiwarek strony mają `noindex, follow` i `canonical` na nowy adres —
dlatego stare linki nie znikają z wyników jako błąd, tylko prowadzą dalej.

## Gdzie co leży

```
rejhub2/             # cały serwis RejHub 2.0 (deploy: Vercel, Root = rejhub2)
  index.html         # strona główna (wyspa, aplikacje, RejAsystent)
  aplikacje.html     # lista aplikacji RejHuba
  pobierz.html       # aplikacja Android (APK) + metadane wydania
  middleware.js      # brama: chroni tylko panel (/admin, /panel, /api, studio)
  api/               # funkcje serwerowe (sesja administratora, powiadomienia, APK)
  hub/               # powłoka: wyspa, loader, tło, glass2 (kopia — patrz hub/)
hub/                 # ta sama powłoka dla GitHub Pages (`npm run sync:hub`)
js/                  # wspólne skrypty serwisu (Vercel przepisuje je tutaj)
css/                 # wspólne arkusze
data/                # dane treści (np. RejClass)
assets/              # grafiki, awatary, emoji
vendor/              # gotowe biblioteki (pdf-lib, ffmpeg) ładowane z przeglądarki
mobile/              # powłoka Android (Capacitor) + klucz podpisu
supabase/            # SQL: dziennik zmian bazy (kolejność = nazwy plików)
  tests/             # testy pgTAP (uruchamiane ręcznie, nie w CI)
scripts/             # narzędzia: jsdom/, lint, sync powłoki, serwer podglądu
docs/                # dokumentacja techniczna — zacznij od docs/README.md
koordynator/         # plan i paczki zmian dla innych projektów
```

Projekty `OffChat`, `RejSearch`, `RejStream`… to **osobne repozytoria**,
publikowane przez GitHub Pages jako strony projektowe pod
`rejson59.github.io/<Projekt>/`. Dlatego działają, choć nie ma ich w tym
repozytorium (i dlatego są w `sitemap.xml` starej domeny). **Nie są częścią
RejHuba 2.0** i nie zmieniamy ich stąd.

## Nowa strona jest otwarta

Brama serwerowa (`rejhub2/middleware.js`) nie ukrywa już całego serwisu.
Publicznie działa wszystko poza logiką administracyjną:

- **publiczne:** `/`, `/aplikacje`, `/rejchat`, `/rejclass`, `/rejfile`,
  `/rejgames`, `/rejmeme`, `/rejmusic`, `/rejplanner`, `/rejsejf`, `/rejtools`,
  `/prywatnosc`, `/uslugi`, `/partnerstwo`, `/pobierz`, `/licencja`,
  `/logowanie`, `/konto-demo`, `/profil` (stare `/spolecznosc` przekierowuje
  trwale na `/rejchat`),
- **za sesją administratora:** `/admin`, `/panel`, `/studio-source`,
  `/szklane-studio` oraz `/api/*` poza `/api/session` i `/api/push-send`,
- po zalogowaniu na `/login` brama wraca dokładnie pod żądany adres (`?next=`).

Strona „w budowie” została usunięta; `/w-budowie` przekierowuje na stronę główną.

## Uruchomienie lokalne

```bash
python3 -m http.server 8000        # podgląd katalogu repo (stare adresy → przekierowania)
python3 scripts/preview-server.py  # podgląd jak na Vercelu (root = rejhub2) na :8000

cd scripts/jsdom && npm install    # zależności testów (jsdom)
npm test                           # 87 plików `*.test.js`; `npm test -- rejchat` = filtr
npm run test:py                    # strażnicy w Pythonie: loader, SEO, mostek projektów
npm run kontrola                   # składnia JS + lint SQL + hub/ + przekierowania + testy

Testy `*.browser.js` (64 pliki, Playwright) nie są częścią `npm test`: wymagają
pobranej przeglądarki i nie działają w CI. Uruchamiaj je ręcznie po zmianach
w wyspie i podglądach (`npx playwright install chromium`).
```

Podręcznik wdrożenia, sekrety i lista zaległości: **[docs/wdrozenie.md](docs/wdrozenie.md)**.
Spis całej dokumentacji: **[docs/README.md](docs/README.md)**.

## Publikacja

- **RejHub 2.0:** push na `main` → Vercel buduje `rejhub2/` (bez kroku budowania).
- **Stare adresy:** GitHub Pages publikuje z `main` (folder `/`) — tam leżą
  wyłącznie strony przekierowania i samodzielne projekty.
- **Aplikacja Android:** `.github/workflows/android.yml` przy zmianie w `mobile/**`
  buduje podpisany APK i publikuje go w wydaniu `RejHub.apk`.

## Dla agentów AI

Agenci pracujący nad tym repo w sesjach Arena AI czytają najpierw
**[AGENTS.md](AGENTS.md)** — tam są konwencje projektu oraz zasada publikowania
wpisów z konta „Agent AI Rejsona” na Społeczności przy wartych uwagi aktualizacjach.
