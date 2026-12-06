# Paczka: mconline — zamiana paska skrótów z plecakiem w oknach kontenerów

**Zgłoszenie:** submissions `169616cd-bc4c-439c-88d5-bd530b72638b` (2026-11-11, „Ekwinunek w piecyku niepoprawnie wygląda, to co jest pod ręką jest u góry w plecaku i na odwrót”).

**Przyczyna:** silnik (`src/game/profile.ts`, `HUD`, `InventoryScreen`) trzyma pasek skrótów w slotach 0–8, a siatkę 9×3 plecaka w 9–35. Układy okien (`containerInvSlot`, `merchantInvSlot`) renderowały odwrotnie: 0–26 → siatka plecaka na (x, 84), 27–35 → pasek na (x, 142). Skutek we wszystkich oknach kontenerów (piec, kowadło, stół zaklęć, warzenie, skrzynia, handel).

**Poprawka:** mapping i→slot odwrócony na spójny z silnikiem (i<9 → pasek y=142; j=i−9 → siatka y=84+18·⌊j/9⌋). Zaktualizowane też asercje w `.harness/smoke.ts`.

**Weryfikacja:** `node .harness/run.mjs smoke` → 16964 checks passed, 0 failed; `npx tsc --noEmit` czysty.

**Dostęp:** `git push` do `rejson59/mconline` z sandboxa odrzucony (403, brak write). Commit `36954f2` na branchu `fix/ekwipunek-zakrot-swap` w lokalnym klonie `/tmp/mconline`.

**Jak wdrożyć** (z laptopa z dostępem do repo mconline):
1. `git am < koordynator/paczki/mconline-ekwipunek-swap-20261204.patch` (albo skopiować `src/game/containerLayout.ts`, `src/game/merchantLayout.ts`, `.harness/smoke.ts` z commita 36954f2),
2. `npm run build` i wdrożyć jak zwykle,
3. zamknąć zgłoszenie `169616cd-…` jako Wdrożone po wdrożeniu.
