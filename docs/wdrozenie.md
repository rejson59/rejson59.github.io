# Wdrożenie, sekrety i kontrole

Praktyczny dokument: co gdzie się wdraża, jakie zmienne muszą być ustawione, jak
obrócić klucz i jak sprawdzić, że nic nie jest zepsute **przed** wypchnięciem zmian.

---

## 1. Co gdzie się wdraża

| Adres | Źródło | Co tam jest |
| --- | --- | --- |
| `https://rejhub.vercel.app` | **Vercel**, Root Directory = `rejhub2/`, bez kroku budowania | cały serwis RejHub 2.0 |
| `https://rejson59.github.io` | **GitHub Pages**, gałąź `main`, katalog `/` | strony przekierowania + arkusz `js/`, `css/`, `assets/` |

Dwie rzeczy, które łatwo pomylić:

1. **Pliki z `js/`, `css/`, `assets/`, `data/`, `vendor/` nie są kopiowane do
   Vercela.** Vercel przepisuje te ścieżki na `rejson59.github.io`
   (`rejhub2/vercel.json` → `rewrites`). Efekt: HTML z Vercela, a skrypty
   i style z GitHuba. Zmiana w `js/` jest więc na produkcji dopiero wtedy, gdy
   Pages zdąży ją opublikować. Po każdej zmianie w `js/`/`css/` sprawdzaj
   `https://rejson59.github.io/js/<plik>` — jeśli tam jest staro, Vercel też
   pokaże staro.
2. **`/OffChat/`, `/RejSearch/`, `/RejStream/`… nie ma w tym repozytorium.**
   To osobne projekty (własne repozytoria) publikowane przez GitHub Pages jako
   *project pages* — dlatego działają pod `rejson59.github.io/<Projekt>/`.
   Dlatego `sitemap.xml` starej domeny wymienia je, choć nie leżą w tym repo.
   Nie szukaj ich w `git ls-files` i nie usuwaj z mapy strony.

Powłoka `hub/` (wyspa, tła, motywy) istnieje **w dwóch kopiach** i obie są żywe:

- `hub/` — dla GitHub Pages (service worker `sw.js` wstrzykuje `/hub/island.js`
  do samodzielnych projektów),
- `rejhub2/hub/` — dla Vercela.

Zgodność pilnuje `npm run sync:hub:check` i test `scripts/jsdom/hub-copies.test.js`.
Po edycji jednej kopii: `npm run sync:hub`.

**Wyspa w pełnym ekranie projektu (pigułka na mconline, 2026-12-10).** Projekty
wchodzą w pełny ekran na **własnym kontenerze**, nie na `documentElement` —
mconline robi to na `#root` (`src/utils/screen.ts`, `requestFullscreen()`),
a na telefonie automatycznie przy starcie rozgrywki. Przeglądarka rysuje wtedy
wyłącznie zawartość elementu pełnoekranowego, więc host wyspy dopisany przez
`sw.js` do `<body>` przestawał być widoczny: „pigułka znika na mconline”.
`hub/island.js` przenosi teraz host do środka `document.fullscreenElement`
(także `webkitFullscreenElement`) i wraca z nim do `<body>` po wyjściu;
`watchdog` robi to samo co 2,5 s, bo część przeglądarek gubi zdarzenie przy
zmianie orientacji. Ten sam `watchdog` odbudowuje wyspę, gdy aplikacja projektu
skasuje drzewo (`#root.innerHTML = …` na ekranie błędu). Pilnuje tego
`scripts/jsdom/island-fullscreen.test.js`; wersja wyspy to `?v=24`.

---

## 2. Zmienne środowiskowe (Vercel → Project → Settings → Environment Variables)

| Zmienna | Wymagana | Do czego |
| --- | --- | --- |
| `REJHUB_SESSION_SECRET` | tak | podpis ciasteczka administratora (HMAC-SHA256) |
| `SUPABASE_URL` | tak | `https://hzbqzfimtroixnldzjeq.supabase.co` |
| `SUPABASE_ANON_KEY` | tak | logowanie administratora przez Supabase Auth, `push_auth` |
| `SUPABASE_SERVICE_ROLE_KEY` | tak | wysyłka powiadomień (`api/push-send.js`) i trwały limit logowania do panelu (`api/session.js` → RPC `admin_login_gate`); **nigdy do przeglądarki** |
| `PUSH_SEND_SECRET` | tak | klucz do `/api/push-send` (nagłówek `x-push-key`; **nie** w adresie) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | dla Web Push | powiadomienia w przeglądarce/PWA |
| `FIREBASE_SERVICE_ACCOUNT` | dla FCM | cały JSON konta usługi Firebase (albo base64) — powiadomienia w aplikacji Android |

Zasada: **nowy sekret to nowa zmienna w Vercelu, nie nowy plik w repo.**
Wzór nazw i opisów jest w `.env.example`.

Stan na 2026-12-01 (sprawdzony w projekcie `rejhub`): wszystkie zmienne z tabeli
poza `FIREBASE_SERVICE_ACCOUNT` **są już ustawione** dla `production` i `preview`
(`REJHUB_SESSION_SECRET`, `SUPABASE_*`, `PUSH_SEND_SECRET`, `VAPID_*`).
`FIREBASE_SERVICE_ACCOUNT` jest potrzebny tylko, jeśli powiadomienia mają iść
także do aplikacji Android przez FCM — bez niego działa Web Push.

### Sekrety GitHuba (Settings → Secrets and variables → Actions)

| Sekret | Do czego |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | klucz podpisujący APK (base64 z pliku `.p12`) |
| `ANDROID_KEYSTORE_PASSWORD` | hasło magazynu klucza |
| `ANDROID_KEY_PASSWORD` | hasło klucza (jeśli inne niż magazynu) |
| `ANDROID_KEY_ALIAS` | alias klucza (domyślnie `rejhub`) |
| `PROJECT_BRIDGE_APP_PRIVATE_KEY` | aplikacja GitHub do propozycji zmian w innych projektach |

---

## 3. Klucz podpisujący aplikację Android — stan i co zrobić

**Stan obecny:** `mobile/keystore/rejhub-release.p12` i `mobile/keystore/keystore.properties`
(hasto w środku) są **w repozytorium publicznym**. Każdy może podpisać dowolny
APK tym samym certyfikatem, a Android przyjmie go jako legalną aktualizację
zainstalowanej aplikacji. Ten sam odcisk jest w `rejhub2/assetlinks.json`
(App Links), więc zaufanie do domeny też na tym stoi.

**Co już zrobione:** workflow `.github/workflows/android.yml` najpierw szuka
klucza w sekretach (`ANDROID_KEYSTORE_BASE64`). Dopiero gdy sekretów nie ma,
używa pliku z repo i wypisuje ostrzeżenie.

**Co zostaje do zrobienia (właściciel, w tej kolejności):**

1. Wygeneruj **nowy** klucz poza repozytorium:

   ```bash
   keytool -genkeypair -v -storetype PKCS12 \
     -keystore rejhub-release-new.p12 -alias rejhub \
     -keyalg RSA -keysize 4096 -validity 10000
   base64 -w0 rejhub-release-new.p12 > keystore.b64   # zawartość → sekret
   ```

2. Dodaj sekrety z tabeli wyżej (`ANDROID_KEYSTORE_BASE64` = zawartość `keystore.b64`).
3. Uruchom workflow „Aplikacja Android (APK)” i sprawdź, że wydanie powstało
   (w logu kroku „Klucz podpisujący wydanie” ma być „klucz z sekretów GitHuba”).
4. Zaktualizuj odcisk certyfikatu w `rejhub2/assetlinks.json`
   (`keytool -list -v -keystore rejhub-release-new.p12` → SHA-256).
5. Usuń pliki z repozytorium i **z historii**, dopiero gdy powyższe działa:

   ```bash
   git rm mobile/keystore/rejhub-release.p12 mobile/keystore/keystore.properties
   # historia: git filter-repo --path mobile/keystore --invert-paths
   ```

6. Użytkownicy starej aplikacji muszą **raz** odinstalować i zainstalować nową
   (zmiana klucza = inna sygnatura). Zaplanuj to jako komunikowany „przełom”,
   nie jako cichą aktualizację.

Do punktu 5 plik zostaje, bo inaczej wydania przestałyby się budować.

---

## 4. Migracje bazy (SQL)

Pliki leżą w `supabase/` i mają datę w nazwie — to **dziennik zmian**, nie
powtarzalny zestaw migracji. Kolejność stosowania = kolejność alfabetyczna nazw.

- Nową zmianę dodaj jako `supabase/RRRR-MM-DD_krotki-opis.sql` z komentarzem
  „co to naprawia i dlaczego” (wzór: `2026-12-01_trusted_client_ip.sql`).
- Każdą funkcję `security definer` pisz z `set search_path`. Pilnuje tego
  `npm run lint:sql` (CI), a baza i tak stosuje hurtowe `revoke` w
  `2026-11-17_security_hardening.sql`.
- Testy SQL z `supabase/tests/` **nie są uruchamiane automatycznie** — wymagają
  lokalnego środowiska Supabase (`supabase start`, `supabase test db`).
  Uruchomienie na żądanie: workflow „Testy SQL (pgTAP)” (`.github/workflows/pgtap.yml`).

### Migracje z 2026-12-10 (wdrożenie z tego przeglądu)

Trzy pliki, każdy niezależny — można je zastosować w dowolnej kolejności, ale
**kod jest odporny tylko na brak dwóch pierwszych**:

| Plik | Co dodaje | Co się dzieje bez niego |
| --- | --- | --- |
| `2026-12-10_admin_login_throttle.sql` | tabela `admin_login_attempts` + RPC `admin_login_gate` | `api/session.js` łapie 404 z RPC i po cichu wraca do licznika w pamięci (limit działa per instancja) |
| `2026-12-10_community_account_deletion.sql` | RPC `community_delete_account` | przycisk „Usuń konto” na `/logowanie` zwróci „Nie udało się usunąć konta” — najpierw migracja, potem wdrożenie strony |
| `2026-12-10_agent_secret_rotate.sql` | nowy losowy klucz agenta (`post_secret`) | publikowanie wpisów agenta przestaje działać, dopóki nie podasz nowej wartości agentowi **prywatnie** (szczegóły: `AGENTS.md`) |

---

## 5. Kontrole przed wypchnięciem zmian

```bash
npm run check            # składnia każdego pliku JS w repo (~290 plików)
npm run lint:sql         # migracje: search_path, domknięte $$, parzystość
npm run sync:hub:check   # obie kopie hub/ identyczne
npm test                 # 88 plików testów jsdom (pełna lista na końcu)
npm run kontrola         # wszystko powyżej po kolei
```

E2E (prawdziwa strona w jsdom) potrzebuje serwera podglądu:

```bash
npm run podglad          # python3 scripts/preview-server.py 8000
npm test                 # w drugim terminalu
```

Bez serwera testy wypisują „pominięte” i przechodzą dalej — dlatego w CI serwer
startuje zawsze (`.github/workflows/testy.yml`).

Pojedynczy plik: `npm test -- rejchat` (albo `node scripts/jsdom/run-tests.mjs rejchat`).

Nowe testy: dodaj plik `*.test.js` w `scripts/jsdom/` — runner bierze wszystkie
sam, nie trzeba nic dopisywać do `package.json` (to była przyczyna, dla której
7 plików nigdy się nie uruchamiało).

---

## 6. Co jeszcze warto domknąć (świadome zaległości)

1. ~~Limit logowania administratora~~ **zrobione 2026-12-10.** `api/session.js`
   woła RPC `admin_login_gate` (migracja `2026-12-10_admin_login_throttle.sql`),
   więc licznik jest wspólny dla wszystkich instancji. Licznik w pamięci został
   jako awaryjny (brak klucza serwera albo brak migracji). Otwarte zostaje
   tylko to, że klucz w mapie pamięci nie przetrwa deployu — bez znaczenia,
   gdy baza odpowiada.
2. **Sesji administratora nie da się unieważnić.** Podpisane ciasteczko żyje 12 h;
   odebranie uprawnień działa dopiero po tym czasie. Docelowo: identyfikator
   sesji w bazie + sprawdzenie `is_widget_admin` przy każdym żądaniu do `/api/*`.
3. **Adres IP w statystykach.** `supabase/2026-10-28_visitor_days_rollup.sql`
   (`heartbeat_page_presence`) nadal bierze pierwszy człon `x-forwarded-for`.
   Naprawione już: blokady i limity (`community_request_ip()` w
   `2026-12-01_trusted_client_ip.sql`). Statystyki wymagają odtworzenia całej
   funkcji — osobny krok.
4. **Service workery.** `sw.js` (GitHub Pages) i `rejhub2/push-sw.js` (Vercel)
   mają ten sam scope `/` i są rejestrowane z pięciu miejsc (`js/loader.js`,
   `js/travel.js`, `js/view-tracker.js`, `js/push.js`, `js/shell-cache.js`).
   Docelowo: jeden moduł rejestracji, jeden worker na host.
5. **64 pliki `*.browser.js`** (Playwright) nie są uruchamiane nigdzie.
   Albo job w CI z Chromium, albo usunięcie — martwy test sugeruje pokrycie,
   którego nie ma. Do tego czasu traktuj je jako notatki, nie jako testy.
8. **Czcionki Google blokują pierwsze malowanie.** `rejhub2/*.html` ładują
   arkusz `fonts.googleapis.com` jako zwykły `<link rel="stylesheet">`
   (preconnect + `display=swap` łagodzą skutki, ale nie usuwają blokady).
   Docelowo: self-host WOFF2 w `assets/fonts/` — wymaga pobrania plików raz
   i podmiany `<link>`; nie da się tego zrobić bez sieci do `fonts.gstatic.com`.
9. **Brak minifikacji.** 663 KB JS + 141 KB CSS w ~42 żądaniach na stronę
   główną. Kolejny krok: build (esbuild) tylko dla plików z `js/` i `css/`,
   z zachowaniem `?v=` (hash w nazwie pliku zamiast ręcznych numerków).
10. **`vendor/ffmpeg/core/ffmpeg-core.wasm` (31 MB) leży w repozytorium.**
    Klon repo to 50 MB. Docelowo: pobieranie z CDN albo z Release przy
    pierwszym użyciu RejTools; na razie zostaje, bo RejTools działa offline.
11. **RejChat odświeża się odpytywaniem, nie przez Realtime.** `js/community.js`
    ma `CHAT_REFRESH_MS = 4500`, wiadomości prywatne 8 s, dzwonek 30 s.
    CSP już dopuszcza `wss://*.supabase.co`, więc kolejny krok to kanał
    Realtime zamiast `setInterval` — mniejsze obciążenie bazy i szybszy czat.
    Do tego czasu nie zwiększaj częstotliwości: 4,5 s to kompromis.
12. **Kanał publiczny pokazuje 60 ostatnich wiadomości i nie ma „wczytaj
    starsze”.** `CHAT_MAX_SHOWN = 60`; paginacja (`#dm-older`) istnieje tylko
    w wiadomościach prywatnych. Docelowo: kursor `before_created_at` w zapytaniu
    publicznym, taki sam jak w DM.
13. **Brak odzyskiwania hasła.** Świadoma decyzja (konto bez e-maila), ale
    oznacza, że zapomniane hasło = utrata konta. Plan: kody jednorazowe
    wysyłane na adres podany przy rejestracji (wtedy e-mail staje się danym
    osobowym — wymaga aktualizacji `/prywatnosc`).
14. **Tłumaczenie w RejChacie korzysta z publicznego MyMemory.** Od
    2026-12-10 przycisk mówi wprost, że tekst trafia do zewnętrznego serwisu
    (wcześniej wiedział o tym tylko czytelnik kodu). Docelowo: własny model
    albo serwer pośredniczący z limitem i bez logowania treści.
6. **CSP ma `script-src 'unsafe-inline'`.** Skoro HTML korzysta ze skryptów
   inline, pełne zaostrzenie wymaga nonce/hashy — zadanie na osobny przegląd.
7. **Testy SQL z `supabase/tests/`** — patrz sekcja 4.
