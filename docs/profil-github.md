<!-- © 2026 rejson59 — wszystkie prawa zastrzeżone. -->
# Profil GitHub — lista wdrożenia (do kliknięcia ręcznie)

Token, którym dysponuje agent (integracja GitHub), ma tylko odczyt:
`PATCH /user` (bio/strona/lokalizacja) i `PUT /topics` zwracają
`403 Resource not accessible by integration`, a przypinanie repozytoriów
nie istnieje w GraphQL API (jest tylko w interfejsie strony). Poniżej
dokładne wartości do wpisania — to razem kilka minut w przeglądarce.

## 1. Dane profilu (github.com → avatar → Your profile → Edit profile)

- **Bio:** `Robię gry, strony i AI — RejHub • Rust / TypeScript`
- **Strona (Website):** `https://rejhub.vercel.app`
- **Lokalizacja:** `Polska`

## 2. Przypięte repozytoria (profil → „Popular repositories” → zakładka z pinezką)

Przypnij te 6 (kolejność jak poniżej):

1. `voice-typer` — flagowiec Rust + Whisper, ma MIT, tematy i release’y
2. `LimeClip` — Rust, nagrywanie klawiszem
3. `JoyPad` — konsola przeglądarkowa z telefonem jako padem
4. `mconline` — Minecraft w przeglądarce (TypeScript/Three)
5. `OffChat` — lokalne AI w przeglądarce, MIT
6. `VibeAnimations` — galeria stylów UI

## 3. Tematy (topics) — każde repo → ⚙️ przy „About”

| Repozytorium | Tematy do wpisania |
| --- | --- |
| `JoyPad` | `gamepad`, `multiplayer`, `threejs`, `typescript`, `web-app` |
| `LimeClip` | `rust`, `clipboard`, `desktop-app`, `screen-recorder`, `windows` |
| `LQ-mode` | `rust`, `liquid-glass`, `desktop-app`, `windows` |
| `mconline` | `minecraft`, `voxel`, `threejs`, `typescript`, `game` |
| `OffChat` | `ai`, `llm`, `offline-first`, `typescript`, `browser` |
| `VibeAnimations` | `ui`, `animation`, `tailwindcss`, `typescript` |

(`voice-typer` ma już 20 tematów — wzór dla reszty.)

## 4. Profilowe README (jednorazowo)

Utwórz repozytorium o nazwie **`rejson59`** (publiczne, bez plików poza
README) i wklej treść z sekcji „Gotowe README profilowe” poniżej.
GitHub pokaże je na górze profilu.

## 5. Decyzje do podjęcia (nie da się ich zgadnąć za Ciebie)

- **Licencje:** `voice-typer` i `OffChat` mają MIT, reszta repozytoriów
  nie ma licencji (formalnie „wszystkie prawa zastrzeżone”). Wybierz:
  albo dodaj plik `LICENSE` (MIT) do flagowców, żeby ludzie mogli ich
  używać zgodnie z prawem, albo świadomie zostaw brak licencji.
- **Puste repozytoria-stubby:** `path`, `everything-in-rust`,
  `custom-rom`, `YouCut` (0 KB) — zarchiwizuj (Settings → Archive) albo
  dopisz do nich README z planem. Puste repo przykleja się do sekcji
  „popularnych” na profilu.
- **Opisy repozytoriów:** 9 repo bez opisu (reszta ma). Najszybciej
  uzupełnić przy okazji wizyty w punktach 2–3 powyżej.

---

## Gotowe README profilowe (treść do wklejenia 1:1)

````markdown
# Cześć, jestem Rejson 👋

Robię gry, strony i AI. Wszystko mam w jednym miejscu:
**[RejHub](https://rejhub.vercel.app)** — aplikacje web i Android, gry
przeglądarkowe, czat, pliki i asystenci AI, budowane od pierwszej linijki
po deploy.

## Wybrane projekty

- 🎙️ **[voice-typer](https://github.com/rejson59/voice-typer)** — dyktowanie
  głosowe po polsku w Rust (Whisper), działa lokalnie na Windows.
- 🎮 **[JoyPad](https://github.com/rejson59/JoyPad)** — konsola w
  przeglądarce: telewizor/komputer wyświetla grę, telefony są bezprzewodowymi
  padami (kod QR).
- ⛏️ **[mconline](https://github.com/rejson59/mconline)** — Minecraft 3D
  w przeglądarce: budowanie, crafting i gra na telefonie, bez instalacji.
- 💬 **[OffChat](https://github.com/rejson59/OffChat)** — modele AI działające
  lokalnie w przeglądarce, także offline po pobraniu modelu.
- ✂️ **[LimeClip](https://github.com/rejson59/LimeClip)** — nagrywanie akcji
  z gier jednym klawiszem, natywnie w Rust.
- ✨ **[VibeAnimations](https://github.com/rejson59/VibeAnimations)** —
  galeria stylów UI, animacji i gotowych promptów.

## Stack

Rust • TypeScript • JavaScript • Three.js • Supabase • Vercel • GitHub Pages

Więcej: **[rejhub.vercel.app](https://rejhub.vercel.app)**
````
