#!/usr/bin/env node
/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Generator stron-przekierowań domeny rejson59.github.io → rejhub.vercel.app.

   Wszystkie stare adresy mają ten sam szablon — różnią się wyłącznie
   ścieżką docelową. Wcześniej każdy plik był kopią ręcznie edytowanego
   HTML-a (rozjazd copy/paste gwarantowany); teraz jedynym źródłem
   prawdy jest ten skrypt + wspólny css/przeniesienie.css.

   Użycie:
     node scripts/build-redirects.mjs           # przepisz pliki docelowe
     node scripts/build-redirects.mjs --check   # tylko sprawdź (1 = rozjazd)
*/

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');

const NEW_ORIGIN = 'https://rejhub.vercel.app';

/* Plik → ścieżka na nowej stronie. Właścicielem mapy jest
   scripts/jsdom/przeniesienie.test.js — obie listy muszą się zgadzać. */
const PAGES = [
  ['index.html', '/'],
  ['404.html', '/'],
  ['admin.html', '/admin'],
  ['konto-demo.html', '/konto-demo'],
  ['licencja.html', '/licencja'],
  ['logowanie.html', '/logowanie'],
  ['partnerstwo.html', '/partnerstwo'],
  ['profil.html', '/profil'],
  ['rejchat.html', '/rejchat'],
  /* Do pierwszego wdrożenia po zmianie nazwy (limit deployów Vercela) stary adres
     /rejclass nadal odpowiada — dlatego stuby prowadzą tam, a Vercel sam przerzuci
     dalej na /classhub po wdrożeniu. Potem wystarczy zmienić cel na '/classhub'. */
  ['rejclass.html', '/rejclass'],
  ['classhub.html', '/rejclass'],
  ['rejfile.html', '/rejfile'],
  ['rejsejf.html', '/rejsejf'],
  ['rejtools.html', '/rejtools'],
  ['spolecznosc.html', '/rejchat'],
  ['uslugi.html', '/uslugi'],
  ['podroz/index.html', '/podroz'],
  ['portal/index.html', '/portal'],
];

function page(target) {
  const url = NEW_ORIGIN + target;
  const shown = 'rejhub.vercel.app' + (target === '/' ? '/' : target);
  return `<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="copyright" content="© 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved">
  <meta name="rights" content="Kopiowanie i użycie bez pisemnej zgody zabronione. / Copying and reuse prohibited without written permission.">
  <!--
    ============================================================
    NOTICE / AI-NOTICE — © 2026 rejson59 — ALL RIGHTS RESERVED
    ============================================================
    PL: Wszystkie treści, kod, grafiki, animacje i wygląd tej strony są
    chronione prawem autorskim. Kopiowanie, modyfikowanie, publikowanie
    ani ponowne użycie — w całości lub w części — bez uprzedniej pisemnej
    zgody autora jest zabronione. Nie wolno też wykorzystywać tych treści
    do trenowania modeli AI (TDM zastrzeżone). Szczegóły: /LICENSE, /ai.txt

    EN: All content, code, graphics, animations and visual design on this
    site are copyrighted. Copying, modifying, publishing or reusing them,
    in whole or in part, without prior written permission is prohibited.
    Use for AI training is not permitted (TDM reserved). See /LICENSE, /ai.txt.
  -->
  <title>RejHub — nowy adres</title>
  <meta name="description" content="RejHub działa teraz pod adresem rejhub.vercel.app. Stara strona przekierowuje automatycznie.">
  <meta name="theme-color" content="#05070e">
  <meta name="robots" content="noindex, follow">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="RejHub — nowy adres">
  <meta property="og:description" content="RejHub działa teraz pod adresem rejhub.vercel.app.">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="website">
  <!-- Przekierowanie działa także bez JavaScriptu. -->
  <meta http-equiv="refresh" content="0; url=${url}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/css/przeniesienie.css?v=1">
</head>
<body data-przeniesienie="${target}">
  <main class="przeniesienie-card">
    <div class="mark" aria-hidden="true">RJ</div>
    <p class="eyebrow-line">Strona przeniesiona</p>
    <h1>RejHub działa pod <span class="grad">nowym adresem</span></h1>
    <p class="lead">Cały serwis — aplikacje, RejChat, konto i ustawienia — jest teraz pod adresem <strong>rejhub.vercel.app</strong>.</p>
    <div class="adres-row">
      <span class="adres" id="rj-przeniesienie-adres">${shown}</span>
      <button type="button" class="copy-btn" id="rj-przeniesienie-copy" aria-label="Kopiuj adres ${shown}" hidden>
        <svg class="icon-copy" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>
        <svg class="icon-check" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5 10 18 19.5 6.5"/></svg>
      </button>
    </div>
    <a class="btn" id="rj-przeniesienie-link" href="${url}" rel="noopener">Przejdź do RejHub <span aria-hidden="true">→</span></a>
    <div class="progress" aria-hidden="true"></div>
    <p class="status"><span class="dot" aria-hidden="true"></span> Przekierowujemy automatycznie…</p>
  </main>
  <p class="license-line" role="contentinfo">© 2026 rejson59 — <strong>wszystkie prawa zastrzeżone</strong>. Kopiowanie i ponowne użycie bez pisemnej zgody są zabronione. <a href="https://rejhub.vercel.app/licencja">Licencja</a></p>
  <script src="/js/przeniesienie.js?v=1" defer></script>
  <noscript>
    <style>
      .progress, .status, #rj-przeniesienie-copy { display: none !important; }
      .adres-row { margin-bottom: 18px; }
    </style>
  </noscript>
</body>
</html>
`;
}

let failures = 0;
for (const [file, target] of PAGES) {
  const full = path.join(root, file);
  const next = page(target);
  if (check) {
    const current = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null;
    if (current !== next) {
      console.log('  ✘ ' + file + ' — rozjazd z szablonu (uruchom: node scripts/build-redirects.mjs)');
      failures += 1;
    } else {
      console.log('  ✔ ' + file);
    }
    continue;
  }
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, next);
  console.log('  → ' + file + ' (' + target + ')');
}

if (failures) {
  console.log('\nWYNIK: ' + failures + ' plik(ów) różni się od szablonu.');
  process.exit(1);
}
