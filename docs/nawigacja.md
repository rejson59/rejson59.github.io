# Wspólny topbar

Strona główna i podstrony używają tej samej nawigacji oraz `css/shared-topbar.css`: te same pozycje, rozmiar logo, kolory, układ i menu dla danego rozmiaru okna i motywu. Oznaczenie `rj-shared-header` i `rj-shared-inner` pozwala odizolować wygląd od starszych arkuszy poszczególnych stron. Odnośniki do profilu w zalogowanej sesji korzystają z `js/rejchat-profiles.js`. Przy braku JavaScriptu `css/shared-topbar-nojs.css` odsłania menu.

**Ustawień wyglądu nie ma w topbarze.** Motyw i animacje przełącza się w wyspie (pigułka na dole, widok „Ustawienia” z kołem zębatym) — topbar został samą nawigacją. Dzięki temu na telefonie nie ma trzech przycisków obok logo, a menu mieści się w całości.

Na ekranach do 1200 px menu (`#site-nav`) liczy szerokość od całego topbaru — `.header-right` ma `position: static`, więc kafle nie są ściskane do szerokości grupki ikon. Pozycje główne układają się w dwie kolumny, „Więcej” zajmuje cały wiersz, a podmenu ma dwie równe kolumny na pełnej szerokości. Wiersze mają min. 46 px, a lista ma limit wysokości, żeby nie wchodziła pod wyspę.

Powiadomienia oraz liczniki strony głównej są nadal dostępne w oddzielnym wierszu poniżej topbaru (ich dane i logika nie zmieniły się). Status tablicy i wylogowanie admina również pozostają poza wspólnym topbarem jako funkcje konkretnych podstron. Strony przekierowań i tymczasowa plansza podróży nie zastępują nawigacji docelowych stron.

Porównanie topbaru strony głównej i podstron, stanów zalogowanych, jasnego/ciemnego motywu, rozwiniętego menu, fallbacku bez JS i kolizji z reklamą:

```sh
cd scripts/jsdom && npm install
node home-link.test.js
CHROME_BIN=/ścieżka/do/chromium node home-link.browser.js
CHROME_BIN=/ścieżka/do/chromium node topbar-consistency.browser.js
CHROME_BIN=/ścieżka/do/chromium node responsive.browser.js
CHROME_BIN=/ścieżka/do/chromium node account-sidebar.browser.js
```

Ikona domku ma własny kształt SVG w HTML (nie zależy od pobrania zewnętrznego pliku ikon), prowadzi na `/` i jest widoczna na wszystkich stronach ze wspólnym topbarem, poza zwijanym menu; działa też bez JavaScriptu. Ta sama ikona pozostaje na stronie głównej, by nie zmieniać geometrii nawigacji między stronami.

Na starszych stronach przekierowujących i awaryjnych ekranach podróży domek jest osobnym odnośnikiem, bo te krótkotrwałe strony nie używają topbaru.

## ClassHub zamiast RejClass (grudzień 2026)

- Aplikacja do nauki nazywa się **ClassHub**. Nowa nazwa jest w topbarze, w wyszukiwarce wyspy,
  w tytułach i opisach stron, na kartach `/aplikacje` i strony głównej, w skrótach Androida
  oraz w dokumentacji.
- **Aktualnie (2026-12-16):** ClassHub przeniósł się do samodzielnego projektu pod
  **<https://rejson59.github.io/classhub/>**. Adresy `/classhub`, `/classhub.html`,
  `/rejclass` i `/rejclass.html` na Vercelu trwale przekierowują tam (308), a stuby
  na GitHub Pages (`classhub.html`, `rejclass.html`) prowadzą bezpośrednio — zapisane
  linki i udostępnione notatki dalej działają. Pliki aplikacji (`rejhub2/classhub.html`
  i skrypty) tymczasowo zostają w repo, ale strona nie jest już serwowana.
- **Wcześniej:** adres strony to **`/classhub`** (`rejhub2/classhub.html`). Stary `/rejclass`
  (a także `/rejclass.html` i kopia na GitHub Pages) przekierowywał trwale na nowy adres,
  więc zapisane linki i udostępnione notatki dalej działały.
- Pliki aplikacji: `css/classhub.css`, `js/classhub.js`, `js/classhub-progress.js`,
  `js/classhub-biology.js`, `js/classhub-biology-progress.js`, `js/classhub-countdown.js`,
  `data/classhub-*.js`, `assets/classhub-biology/`.
- **Świadomie bez zmian:** tabele i funkcje RPC w Supabase (`rejclass_progress`,
  `rejclass_topic_progress`, `rejclass_progress_*`, `rejclass_topics_*`) oraz klucze
  `localStorage` (`rejclass-irregular-hard-v1`, `rejclass-irregular-known-v1`,
  `rejclass-biology-topics-guest-v1`…). Dzięki temu postępy zapisane na kontach
  i w przeglądarkach nie giną; zmiana tych nazw wymagałaby migracji danych.
- Nazwa klasy CSS `rj-class` / prefiks `rjc-` też zostaje (to wygląd, nie marka).
- **Przejściowo (stan sprzed 2026-12):** konto Vercel Hobby miało limit
  100 wdrożeń na dobę i merge zmiany nazwy nie doczekał się deployu. Dopóki na Vercelu
  stała budowa sprzed zmiany, stare pliki (`css/rejclass.css`, `js/rejclass*.js`,
  `data/rejclass-*.js`, `assets/rejclass-biology/`) leżały w repo jako **kopie zgodności** —
  bez nich działająca jeszcze strona `/rejclass` straciłaby style i skrypty. Strony
  przekierowań na GitHub Pages prowadziły tymczasowo na `/rejclass` (Vercel przerzucał
  dalej na `/classhub`).
- **Zrobione (2026-12-16):** stuby (`scripts/build-redirects.mjs` +
  `scripts/jsdom/przeniesienie.test.js`) prowadzą wprost na
  `https://rejson59.github.io/classhub/`; `/rejclass(.html)` i `/classhub(.html)` na Vercelu
  przekierowują tam trwale (308); `/classhub` zniknął z `rejhub2/sitemap.xml`.
- **Nadal do zrobienia:** usunąć kopie zgodności (`css/rejclass.css`, `js/rejclass*.js`,
  `data/rejclass-*.js`, `assets/rejclass-biology/`) oraz odnośniki do ClassHuba z topbaru,
  wyspy i kart aplikacji — teraz prowadzą na `/classhub`, czyli na przekierowanie.
  To osobny krok; testy nadal pinują linki `/classhub` w nawigacji.

## Wyspa — schowana wyspa to kulka z logo (grudzień 2026)

- Schowana wyspa (strzałka w dół albo przesunięcie palcem w dół) nie wkleja się już do dolnej
  krawędzi jako wąski uchwyt. Kurczy się do **kulki 46 × 46 px z samym logo** — tyle samo, co
  wysokość pigułki — i unosi się nad krawędzią jak zwykła wyspa. Klik w kulkę rozwija wyspę.
- Kulka pokazuje **licznik nieprzeczytanych** (czerwony, w prawym górnym rogu) i **kropkę stanu
  sieci** (niebieska = online, szara = offline, żółta = kolejka) w prawym dolnym rogu.
- Gdy gra muzyka, schowana wyspa zostaje szerszym uchwytem jak wcześniej (tytuł, pauza, pasek
  postępu) i tylko wtedy klei się do dolnej krawędzi — klasa `is-min-play` na wyspie
  (`syncMinMode()` w `island.js`). Pauza/koniec utworu przywraca kulkę.
- `SIZES.min` = `{ w: 46, h: 46, r: 23 }`; `minPlay` bez zmian. Stan zostaje zapamiętywany
  jak wcześniej (`rj_island_collapsed_v1`). Dotyczy obu kopii powłoki (`hub/` i `rejhub2/hub/`,
  `npm run sync:hub`).

## Pozycje menu i szkło (październik 2026)

- Pozycje główne (ikony): Konto, RejFile, RejSejf, RejChat, RejTools.
- Panel „Więcej”: Tworzenie stron, Partnerstwo, **ClassHub**, Licencja, „Szklane studio” (tylko administrator), GitHub.
- Strona `/widzety` została usunięta razem z kopią w `rejhub2/`. Stare adresy (`/widzety`, `/widzety.html`, `/board`, `/rejson-widgets/board`) przekierowują trwale (301) na `/`, a odnośnik zniknął z menu, stopki reklam i `sitemap.xml`.
- „Szklane studio” ma w topbarze atrybut `data-admin-only`. Domyślnie jest schowane (`css/shared-topbar.css`), a pokazuje je `html.rj-admin-session` ustawiana przez `js/shared-topbar.js` na podstawie czytelnej podpowiedzi `rejhub_admin_hint`. To wyłącznie warstwa wygody — dostęp do strony nadal chroni podpisane, HttpOnly ciasteczko `rejhub_admin` i `middleware.js` (brama obejmuje tylko panel: `/admin`, `/panel`, `/studio-source`, `/szklane-studio` i `/api/*`).
- Szkło jest bardziej przezroczyste: mocniejszy obiektyw (`blur(26px) saturate(175%)`), jaśniejsze refleksy i wyraźniejsza krawędź, a tapeta pod spodem ma mniejsze przyciemnienie (`brightness(1)` i lżejsza zasłona). Czytelność tekstu zapewnia kontrast tokenów `--hub-ink`/`--hub-muted`, nie ciężka mgła.
- Panel admina na telefonie: zakładki to jedna przyklejona, przewijana linia z celami 46 px i przyciąganiem (`scroll-snap`), a kafelki przeglądu układają się w dwie kolumny.

## Mini reklamy na telefonie i pasek przewijania (listopad 2026)

- Pasek mini reklam **nie leży już na dole ekranu** — stoi tuż pod topbarem (`position: sticky`, `top` mierzone skryptem z dolnej krawędzi nagłówka i aktualizowane przy przewijaniu). Dzięki temu nie koliduje z wyspą, formularzami ani stopką, a pod nim zostaje cała wysokość na treść. Pusty „spacer” na dole strony zniknął.
- **Widać dokładnie jedną promocję naraz** — kafel zajmuje całą szerokość paska (bez drugiej kolumny), a zmiana następuje **co 3,5 sekundy** i wraca do pierwszej po ostatniej. Gdy ktoś dotknie paska, kafelka albo użyje kółka, jazda zatrzymuje się na 6 sekund; w tle karty i przy `prefers-reduced-motion` nie startuje. Podpis „przesuń →” został usunięty.
- Kropki po prawej pokazują, która promocja jest na ekranie (chowają się poniżej 420 px). Na wąskim telefonie (≤560 px) etykieta „mini reklamy” również chowa się, oddając miejsce treści; pasek ma 60 px wysokości.
- **Pasek przewijania** (`css/scrollbar.css` + `js/scrollbar.js`) jest wspólny dla całego serwisu: zaokrąglona „kropla” na desktopie, na telefonie 4 px i prawie przezroczysta, dopóki strona stoi. Klasa `rj-scrolling` (dodawana na 700 ms po ruchu) rozjaśnia suwak tylko wtedy, gdy naprawdę się przewija.
- Panel admina na telefonie: pozioma, przyklejona szyna zakładek (46 px, `scroll-snap`), a nie kolumna pigułek. Wcześniejsza reguła `grid` + `width: 100%` w `css/glass-last.css` działa teraz wyłącznie od 1101 px — na telefonie to ona rozdmuchiwała listę sekcji na cały ekran.

## Profil 2.0, ikony RejTools i ClassHub (listopad 2026)

- **Nawigacja:** RejTools dostał ikonę narzędzi (`#tools` w `assets/ui-icons.svg`), a ClassHub — książkę
  (`#book`). ClassHub wyszedł z panelu „Odkryj więcej” i stoi teraz w głównym pasku, zaraz po RejTools,
  czyli z resztą podstron zaczynających się na „Rej”. Kolejność na każdej stronie:
  Konto · RejFile · RejSejf · RejChat · RejTools · ClassHub · Więcej.
- **Adresy:** pozycja ClassHub w pasku ma być zawsze `/classhub` (bezwzględny) — pilnuje tego
  `scripts/jsdom/profile-studio.test.js`.
- **Profil (`/profil`)** to teraz dwie zakładki: *Profil* (to, co widzą inni) i *Edytuj* (ten sam
  ekran, w którym podgląd na żywo zmienia się razem z wyborami). Nowy arkusz `css/profile-studio.css`
  ma własny, ciemniejszy tint szkła (`--pf-glass`), bo wspólne warstwy `glass-update.css` i
  `glass-last.css` rozjaśniały kartę na tyle, że na tęczowej tapecie ginął tekst. Karta profilu jest
  teraz wyjęta z obu tych list — nie dokładaj jej tam ponownie.
- **Galeria awatarów:** 24 wzory w czterech kategoriach (Kosmos, Zwierzęta, Natura, Klimat) plus
  wyszukiwarka i przycisk „Zaskocz mnie”. Katalog jest jedno źródło: `js/rejchat-profiles.js`
  (`avatarCatalog`), pliki leżą w `assets/avatars/`.
- **Nowe rzeczy w profilu:** ramka awatara (6 wariantów), tło nagłówka (6 wariantów), kompletność
  profilu, licznik znaków bio z podpowiedziami, oznaczanie niezapisanych zmian i przycisk
  „Przywróć”. Wszystko zapisuje się jednym RPC `rejchat_update_profile`.
- **Baza:** migracja `supabase/2026-11-12_rejchat_profile_studio.sql` dodaje kolumny `frame` i
  `banner`, poszerza listę awatarów i przekazuje je w `rejchat_get_profiles` (razem z `updated_at`).
  Stare wywołanie z czterema argumentami dalej działa, bo nowe parametry mają wartości domyślne.

## Wyspa, mini RejChat i panel admina na telefonie (listopad 2026)

- **Wyspa zawsze przy dolnej krawędzi.** `syncAdsOffset()` w `rejhub2/hub/island.js` liczył samą
  wysokość paska mini reklam, nie patrząc, gdzie pasek stoi. Odkąd reklamy przeniosły się pod topbar,
  wyspa dostawała `--rj-ads: 60px` i „lewitowała” nad dołem ekranu. Teraz odstęp liczy się tylko wtedy,
  gdy pasek naprawdę jest przyklejony do dołu (`rect.top > innerHeight / 2`).
- **Pionowa wyspa.** Nowa opcja w ustawieniach (`data-switch="vertical"`, klucz
  `rj_island_orientation_v1`) zamienia pigułkę w wąską kolumnę przy krawędzi: zwinięta wyspa to
  58 × 96 px z logo i strzałką, a dock układa dziewięć przycisków jeden pod drugim. Pionowa wyspa
  automatycznie wybiera prawą krawędź (na środku zasłaniałaby treść), a przy niskim ekranie kolumna
  staje się przewijana, więc żaden przycisk nie znika.
- **Przeciąganie pigułki.** Zamiast wybierać jedno z trzech miejsc (lewo/środek/prawo) pigułkę można
  złapać i przenieść w dowolne miejsce ekranu — myszką pod dowolnym kątem, palcem od ruchu w bok
  (pionowe przesunięcie po pigułce nadal chowa i rozwija wyspę). Upuszczone miejsce trafia do
  `rj_island_pos_v1`, a świadomy wybór „lewo/środek/prawo” je czyści i wraca do przypięcia.
- **Pozycja liczona raz na stan.** Klasa `is-free` obowiązuje pigułkę, uchwyt, dock i wszystkie panele
  — wyspa stoi w jednym miejscu, więc kliknięcie nie przenosi jej w inny róg ekranu. JS wylicza
  **gotową skrzynkę** `--rj-l` / `--rj-t` / `--rj-r` / `--rj-b` z docelowych wymiarów danego stanu
  i kotwiczy ją do tej krawędzi, która wypada bliżej (prawa połowa → `right`, dolna → `bottom`).
  Dzięki temu panel rośnie w głąb ekranu i nie wyjeżdża za widok, a pozycja nie jest poprawiana
  w każdej klatce animacji rozmiaru — wcześniej to właśnie powodowało, że panel „skakał i uciekał”.
- **Schowana wyspa zostaje schowana.** Klik w treść strony zamyka tylko OTWARTY panel; wcześniej
  `close()` sprowadzał schowany uchwyt z powrotem do pigułki, więc chowanie działało do pierwszego
  kliknięcia gdziekolwiek.
- **Więcej ustawień:** pionowa wyspa, „Zaczynaj schowana”, wibracje (zapamiętywane w
  `rj_island_haptics_v1`), dotychczasowa pozycja lewo/środek/prawo, jasny motyw, animacje, cisza oraz
  „Przywróć domyślne”. Panel ustawień ma własne przewijanie i rośnie razem z treścią (`fit()`).
- **Mini RejChat pokazuje każdy czat:** zakładki *Ogólny*, *Linki* i *Prywatne*. Prywatne to skrzynka
  `rejchat_dm_inbox` z licznikiem nieprzeczytanych; kliknięcie rozmowy otwiera `rejchat_dm_list_v2`
  (każda rozmowa, nie tylko główna), a wysyłka idzie do `rejchat_dm_send_v2`. Strzałka w nagłówku
  wraca do listy rozmów, a „Otwórz ↗” prowadzi wtedy do `/rejchat#rozmowy`. Kropka na przycisku czatu
  w docku uwzględnia teraz również nieprzeczytane wiadomości prywatne.
- **Panel admina na telefonie:** tabela projektów nie ma już `min-width: 720px`. Poniżej 760 px każdy
  wiersz jest kafelkiem — nazwa projektu u góry, a pod nią wszystkie liczby z podpisami
  (`data-label`), więc online, kliknięcia, wejścia i unikalne osoby są widoczne bez przewijania w bok.
  Numery identyfikatorów (`#4821`) w liście identyfikatorów i liście odwiedzających dostały własne,
  nieprzezroczyste plakietki z mocnym kontrastem w obu motywach — wcześniej numery „pochodne”
  (IP + przeglądarka, sesja) miały kolor `--muted` i ginęły na jasnej tapecie.
- **Zero zieleni:** kropki stanu (online, sieć, statusy) w `island.css`, `admin-panel.css`,
  `community.css` i `rejson-widgets/css/admin.css` używają błękitu (`#6ea8ff` / `#4d8df6`) zamiast
  zieleni.

## Reklamy z opisami i nowe aplikacje (listopad 2026)

### Mini reklamy mobilne — wersja 10

- Pasek ma teraz **72 px** (`--rj-top-ads-height`), bo każda promocja dostała drugą, mniejszą linię:
  tytuł (`13 px`, mocny) i krótki opis (`10,5 px`, przygaszony). Opisy są krótkie celowo — mieszczą się
  w jednej linii i kończą wielokropkiem, więc na 320 px nic się nie ucina w połowie słowa.
- Cały zestaw promocji leży w **zaokrąglonej ramce** (`20 px`, cienka krawędź, delikatne wypełnienie),
  a pojedynczy kafel ma własny promień `15 px`. Pasek czyta się jak karta szkła, nie jak taśma napisów.
- Treść promocji jest w jednym miejscu: tablica `ADS` w `js/mobile-ads.js`. Ten sam układ jest
  w `<noscript>` na 24 stronach — bez JavaScriptu widać identyczne tytuły i opisy.
- Wersje: `mobile-ads.css?v=10`, `mobile-ads.js?v=10`. Test `mobile-ads.test.js` pilnuje liczby
  tytułów i opisów, a `mobile-ads.browser.js` — wysokości 72 px i tego, że kafel nie wychodzi za ramkę.

### Aplikacje RejHuba: `css/rejapps.css` + `/aplikacje`

- **Strona `/aplikacje`** zbiera **wszystkie** aplikacje RejHuba w jednej siatce — czat, pliki,
  sejf, narzędzia, lekcje, planer, gry, muzykę, memy i asystenta. Nie ma podziału na „nowe
  aplikacje” i „stare podstrony”: to jedna rodzina, ten sam kafel i ten sam styl. W menu „Więcej”
  (na każdej podstronie) jest link **Aplikacje**, a strona główna ma tę samą, dziesięcioelementową
  listę w sekcji „Aplikacje RejHuba".
- Wspólny arkusz `css/rejapps.css`: szkło, jeden błękitny akcent, promienie 22–26 px, przyciski
  min. 46 px, siatki zwijające się do jednej kolumny poniżej 980 px. Zero zieleni.
- **RejPlanner** (`js/rejplanner.js`): miesiąc od poniedziałku, 42 dni, wydarzenia i zadania,
  odhaczanie, wyszukiwanie w całym planie, przypomnienia `Notification` (tylko przy otwartej karcie),
  eksport `.ics` i kopia JSON. Dane w `localStorage` pod `rj_planner_v1`; daty jako `YYYY-MM-DD`
  w czasie lokalnym (bez `toISOString()`, które przesuwałoby dzień przy zmianie strefy).
- **RejGames** (`js/rejgames.js`): stała lista gier z kategoriami i wyszukiwaniem. Pozycje, które nie
  mają działającej wersji online (AbsurdalneGry, roblox-online), są oznaczone „W przygotowaniu”
  i prowadzą do repozytorium — lepiej pokazać prawdę niż martwy link.
- **RejMusic** (`js/rejmusic.js`): pliki z dysku przez `URL.createObjectURL`, playlista linków
  ze Spotify/YouTube/SoundCloud/Deezer przez oficjalne osadzenia (`iframe`). Świadomie **nie ma**
  „przesyłania utworów ze Spotify” — te serwisy nie pozwalają na pobieranie ani kopiowanie utworów.
- **RejMeme** (`js/rejmeme.js`): od rundy 2026-11-15 to **galeria memów społeczności + kolejka
  moderacji** (szczegóły niżej), a nie generator canvas. Stara wysyłka do RejChatu została zastąpiona
  wgrywaniem do galerii z zatwierdzaniem przez admina.
- **RejAsystent** — **w wyspie**, nie na osobnej podstronie. Iskra w docku otwiera panel
  `#rj-island-ai` z polem `#rj-island-ai-input`; logika (otwieranie stron, motyw, „dodaj zadanie
  … na jutro”, wyszukiwanie) siedzi w `rejhub2/hub/island.js` (`aiLocalReply`) i liczy się
  w przeglądarce — nic nie wychodzi na serwer. Stare `/rejasystent` przekierowuje na `/aplikacje`
  (`rejhub2/vercel.json`), a `rejhub2/rejasystent.html` i `js/rejassistant.js` zostały usunięte.
  Karty asystenta na `/aplikacje` i stronie głównej to przyciski `data-island="assistant"`,
  które otwierają widok wyspy (`window.RejIsland.open('assistant')` też działa).

### Instalacja jako aplikacja (PWA)

- `rejhub2/manifest.webmanifest` + ikony `assets/app/icon-192.png`, `icon-512.png`,
  `icon-maskable-512.png` (wygenerowane lokalnie, bez zewnętrznych źródeł).
- `js/install-prompt.js` pokazuje na telefonie zachętę „Dodaj do ekranu”: na Androidzie/Chrome używa
  `beforeinstallprompt`, na iPhonie tłumaczy kroki Safari. „Później” chowa baner na 30 dni,
  a w zainstalowanej aplikacji ( `display-mode: standalone` ) baner nie wraca. W aplikacji
  z APK (`RejHubApp/` w User-Agencie) zachęta nie pokazuje się wcale — RejHub jest już zainstalowany.

### Aplikacja Android (APK) — `mobile/` + `/pobierz`

- **Powłoka, nie kopia strony.** `mobile/capacitor.config.json` ustawia
  `server.url = https://rejhub.vercel.app`, więc aplikacja przy każdym otwarciu ładuje aktualny
  serwis. Zmiany treści i funkcji nie wymagają nowego APK. `server.errorPath` wskazuje na
  `mobile/www/offline.html` — ekran „Brak połączenia” z ponowieniem.
- **Co robi `MainActivity`:** dopisuje `RejHubApp/<wersja> (<kod>)` do User-Agenta, obsługuje
  Wstecz (historia → wyjście), otwiera linki `https://rejhub.vercel.app/...` (App Links) oraz
  `rejhub://...`, a pliki (np. nowy APK) pobiera przez `DownloadManager`.
- **Wydania:** `.github/workflows/android.yml` uruchamia się przy zmianie w `mobile/**` lub ręcznie.
  Buduje `assembleRelease`, sprawdza podpis (`apksigner verify`), publikuje GitHub Release
  z plikiem **`RejHub.apk`** (stały adres `/releases/latest/download/RejHub.apk`), a następnie
  zapisuje `rejhub2/app/latest.json` (wersja, rozmiar, data, SHA-256, linki) i commituje go na `main`.
- **Podpis:** `mobile/keystore/rejhub-release.p12` (+ `keystore.properties`) leży w repozytorium,
  żeby każde wydanie miało tę samą sygnaturę i instalowało się na poprzednie. To klucz do sideloadu,
  nie do Google Play; odcisk SHA-256 musi zgadzać się z `rejhub2/assetlinks.json`.
- **Baner aktualizacji:** `js/app-update.js` czyta `latest.json`, porównuje `versionCode`
  z wersją z User-Agenta i pokazuje dyskretny baner „Nowa wersja RejHuba” („Później” = 24 h ciszy).
  Baner jest w shadow DOM i nie pokazuje się w zwykłej przeglądarce ani na `/pobierz`.
- **`/pobierz`** (`rejhub2/pobierz.html`, `css/pobierz.css`): wersja, rozmiar, data, SHA-256,
  instrukcja instalacji i wyjaśnienie, co aktualizuje się samo. Wejścia: menu „Więcej” →
  **Aplikacja** (na każdej stronie), karta na `/aplikacje` i sekcja „Co dalej”.
- **Testy:** `scripts/jsdom/android.test.js` pilnuje konfiguracji powłoki, manifestu, podpisu,
  workflow, `assetlinks.json`, strony pobierania i logiki banera (także „Później” i brak banera
  przy aktualnej wersji).

### Powiadomienia — wersja 3

- Po włączeniu powiadomień od razu leci **powiadomienie testowe**, a przy włączonych powiadomieniach
  jest przycisk „Wyślij powiadomienie testowe”.
- `push-sw.js` (v4) obsługuje `RJ_NOTIFY_TEST` i odpowiada `RJ_NOTIFY_TEST_DONE`, więc panel wie,
  czy system naprawdę pokazał powiadomienie.
- Komunikaty mówią wprost, co zawiodło: brak zgody, zablokowana witryna, brak klucza VAPID, brak sesji.
- iPhone: push wymaga dodania RejHub do ekranu głównego (iOS 16.4+) — panel mówi o tym od razu.

### Bezpieczeństwo

- `rejhub2/vercel.json`: HSTS, `nosniff`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`,
  `COOP` oraz **CSP w trybie raportowania** (na start, żeby nie zablokować istniejących skryptów).
- `api/session.js`: limit 10 nieudanych logowań na 10 minut z jednego IP (`Retry-After`), sprawdzanie
  `Origin` (ochrona przed CSRF) i czyszczenie licznika po udanym logowaniu.

### RejHub 2.0 — runda „jeden pasek, muzyka i memy” (2026-11-15)

#### 1. Jeden topbar na każdej podstronie

- Znaczniki `<header class="site-header rj-shared-header rj-alerts-header">` są **identyczne co do
  znaku** na wszystkich 21 stronach z paskiem (`scripts/jsdom/topbar.test.js` pilnuje tego testem).
  Asystent nie ma już własnej strony — mieszka w wyspie, więc liczba zmalała z 22.
- Sam HTML nie wystarczał: strony aplikacji (`/aplikacje`, `/rejmusic`, `/rejmeme`, `/rejgames`,
  `/rejplanner`) nie ładowały `css/glass-update.css`, więc pasek nie miał
  `--rju-vessel` (czyli tła), a osiem stron nie miało `css/liquid.css`. Teraz **każda** strona
  ładuje ten sam zestaw 18 arkuszy w tej samej kolejności:

  `style.css` → `liquid.css` → `responsive.css` → (arkusze strony) → `side-ads` → `mobile-ads` →
  `shared-topbar` + `<noscript>` `shared-topbar-nojs` → `rejchat-notifications` → `glass-update` →
  `glass2` → `loader` → `text-filter` → `push` → `topbar-split` → `page-reveal` → `island` →
  `scrollbar` → `glass-last`.

- Ujednolicono też wersje: `style.css?v=2026-11-12-posters-1`, `responsive.css?v=3` oraz jeden
  adres fontów (Inter / Space Grotesk / JetBrains Mono) — wcześniej część stron renderowała
  fallback systemowy, co samo w sobie zmieniało wygląd paska i treści.

#### 2. RejMusic — wyszukiwarka utworów (`js/rejmusic.js` v2)

- Jedno pole szuka w **dwóch oficjalnych katalogach**: Deezer (`api.deezer.com/search`, JSONP)
  i Apple Music (`itunes.apple.com/search`, JSONP). Wyniki są scalane i deduplikowane.
- Odsłuch to **oficjalna 30-sekundowa zapowiedź** (`preview` / `previewUrl`) — bez pobierania i bez
  obchodzenia zabezpieczeń. Przy każdym wyniku jest też „Otwórz ↗” do platformy.
- Utwory z Deezer można dodać do playlisty jako **oficjalny osadzony odtwarzacz**
  (`widget.deezer.com`), tak samo jak linki Spotify/YouTube/SoundCloud wklejane ręcznie.
- Nowe widoki playlisty: **Playlista / Ulubione / Historia** (`rj_music_favs_v1`,
  `rj_music_history_v1`). Dalej działa wrzucanie plików z dysku (zostają na urządzeniu).
- Przyciski platform (Spotify, YouTube, SoundCloud, Deezer) przenoszą to samo zapytanie na stronę
  serwisu — bez scrapowania i bez proxy.

#### 3. RejMeme — galeria i kolejka moderacji (`js/rejmeme.js` v2)

- Generator canvas zniknął. Są cztery zakładki: **Galeria**, **Szablony (na czasie)**,
  **Wgraj mem**, **Moje zgłoszenia**.
- Galeria pokazuje wyłącznie memy ze statusem `approved`, z filtrem tagów, sortowaniem
  (najnowsze / najczęściej oglądane) i podglądem w lightboxie.
- Zakładka „Szablony” opisuje 12 najpopularniejszych formatów memów i linkuje do Know Your Meme —
  nie kopiujemy cudzych obrazków.
- Wgranie: JPG/PNG/GIF/WebP do 2 MiB + tytuł, tagi i **potwierdzenie etyki**. Plik leci przez
  `rejmeme_submit` do kolejki `pending`; autor widzi status i powód ewentualnego odrzucenia.
- Pliki trzymamy w `bytea` (bez publicznego Storage) i wydajemy przez RPC.

#### 4. Baza: `supabase/2026-11-15_rejmeme_gallery.sql`

- Tabele: `rejmeme_memes` (status `pending|approved|rejected`, autor, tagi, `bytea`, licznik
  wyświetleń) oraz `rejmeme_usage` (limit 10 plików / 20 MiB na dobę).
- Funkcje: `rejmeme_submit`, `rejmeme_gallery`, `rejmeme_image`, `rejmeme_mine`,
  `rejmeme_own_image`, `rejmeme_withdraw` oraz administracyjne `rejmeme_admin_queue`,
  `rejmeme_admin_image`, `rejmeme_moderate`.
- Bezpieczeństwo: `security definer`, `search_path`, magic bytes, limit 2 MiB na plik, globalny
  sufit 128 MiB, RLS bez polityk dla `anon`/`authenticated` (dostęp tylko przez RPC), a moderacja
  wymaga `public.is_widget_admin()` (konto z tabeli `widget_admins`).

#### 5. Panel admina — zakładka „Memy”

- Nowa zakładka `#tab-memes` (`js/admin-memes.js`, `css/admin-memes.css`) z licznikami
  (oczekujące / zatwierdzone / odrzucone), filtrem statusu i kartami memów.
- Zatwierdzenie publikuje mem w galerii, odrzucenie zapisuje powód widoczny dla autora,
  „Usuń” kasuje plik bezpowrotnie. Każda decyzja idzie przez RPC — nie da się jej wykonać z
  publicznej strony.

### RejHub 2.0 — runda „asystent w wyspie i jedna lista aplikacji”

#### 1. RejAsystent w wyspie
- Osobna podstrona `/rejasystent` zniknęła: `rejhub2/rejasystent.html` i `js/rejassistant.js` są
  usunięte, a stary adres przekierowuje (`301`) na `/aplikacje`.
- W docku wyspy jest dziewiąty przycisk — **iskra** (`data-open="assistant"`, `ICONS.assistant`).
  Panel `rj-view--assistant` ma powitanie, trzy podpowiedzi (`data-ask`), listę rozmowy
  (`#rj-island-ai`, `aria-live="polite"`) i pole `#rj-island-ai-input` z przyciskiem wysyłania.
- Cała logika jest lokalna (`aiLocalReply` w `island.js`): otwieranie stron, jasny/ciemny motyw,
  godzina i data, nowości, powiadomienia, „dodaj zadanie … na jutro” (zapis do `rj_planner_v1`
  albo `window.RejPlanner.add`), szukanie stron i odpowiedzi o RejHubie. Zero `fetch`, zero kluczy.
- Rozmowa zostaje w panelu do odświeżenia strony — kolejne otwarcie nie zaczyna od zera.
- Karty asystenta na `/aplikacje` i stronie głównej to przyciski `data-island="assistant"`;
  kliknięcie otwiera wyspę i ustawia fokus w polu pytania.

#### 2. Jedna lista aplikacji
- `/aplikacje`: dziesięć kart w jednej siatce (`rjapp-grid--apps`) — RejChat, RejFile, RejSejf,
  RejTools, ClassHub, RejPlanner, RejGames, RejMusic, RejMeme i RejAsystent (przycisk).
  Etykieta „NOWE W REJHUBIE” zniknęła; nagłówek mówi „Wszystkie aplikacje RejHuba”.
- Strona główna: ta sama dziesiątka w sekcji „Aplikacje RejHuba” („Wszystko w jednym miejscu”),
  zamiast pięciu kart obok osobnej listy starych podstron.
- Ikony kart to spójne SVG (czat, plik, sejf, narzędzia, książka, kalendarz, pad, nuta, obraz,
  iskra). Karta-przycisk dostaje `font: inherit; text-align: left` w `css/rejapps.css`.
- Wersje: `island.js?v=25`, `island.css?v=25`, `rejapps.css?v=5` (podbijaj `?v=` przy każdej
  zmianie pliku w `hub/`, inaczej przeglądarki trzymają starą kopię z cache).
