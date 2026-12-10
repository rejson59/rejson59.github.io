# Wyszukiwarki i statyczne linki

`robots.txt` wskazuje `sitemap.xml`. Mapa zawiera wyłącznie publiczne, stabilne adresy **nowej domeny** (`https://rejhub.vercel.app`).

**Zasada nadrzędna: mapa i `noindex` nie mogą sobie przeczyć.** Strona z `noindex` w mapie to dla Google powód do ostrzeżenia „Wykluczona przez noindex” — i dokładnie tak było do 2026-12-10 z `/rejchat`, `/rejfile`, `/rejsejf`, `/konto-demo` i `/logowanie`. Dziś:

| Strona | Stan |
| --- | --- |
| `/rejchat` | w mapie, `index, follow` — publiczna strona aplikacji |
| `/rejfile`, `/rejsejf` | `noindex, nofollow`, **poza** mapą (prywatne linki i dane) |
| `/konto-demo`, `/logowanie` | `noindex, follow`, **poza** mapą (cienka treść, wejście do konta) |
| `/admin`, `/panel`, `/login`, `/szklane-studio` | `noindex` + `Disallow` w `robots.txt` |
| `/404` | `noindex`, bez `canonical` (nie ma czego indeksować) |

Nie wpisujemy wymyślonych dat `lastmod`.

Na stronie głównej sześć wyróżnionych projektów oraz kilka dodatkowych kart mają prawdziwe linki w HTML, dostępne również bez JavaScriptu. JS zastępuje te dodatkowe karty dynamiczną listą z GitHuba, a w razie niedostępności API korzysta z `js/projects-data.js`. Efekt 3D i daty dynamicznych kart pozostają bez zmian.

Statyczny wybór i mapa **nie aktualizują się automatycznie**. Aby odświeżyć statyczne opisy, daty i kopię danych z publicznego API GitHuba, uruchom z katalogu repozytorium:

```sh
python3 scripts/fetch-repos.py   # js/projects-data.js + karty w rejhub2/index.html
python3 scripts/test_seo.py      # mapa, robots, canonicale, zgodność kart
cd scripts/jsdom && npm install && node seo-meta.test.js
```

Skrypt pisze do `rejhub2/index.html` (katalog główny to już tylko przekierowania — do 2026-12-10 celował w nieistniejące znaczniki w starym pliku i kończył błędem).

Listę dodatkowych projektów określa `STATIC_PROJECTS` w skrypcie; po dodaniu/usunięciu lub zmianie adresu projektu zweryfikuj wdrożenie i ręcznie zaktualizuj `sitemap.xml`. Skrypt pobiera maksymalnie pierwszych 100 repozytoriów, dlatego przy większej liczbie należy go rozbudować o paginację. Nie wpisuj do mapy stron prywatnych, technicznych, przekierowań ani adresów z parametrami lub sekretami.

Właściciel może zweryfikować domenę i zgłosić `https://rejson59.github.io/sitemap.xml` w Google Search Console oraz Bing Webmaster Tools. Mapa i linki ułatwiają odkrywanie, lecz nie gwarantują indeksacji ani pojawienia się w odpowiedziach AI.
