/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   REJ//AURA «Liquid Glass» — system wizualny (grudzień 2026).
   Pilnuje kontraktu, na którym stoją wszystkie strony:

   1. każda strona RejHuba ładuje /hub/prime.css BLOCKUJĄCO (nie preload) —
      inaczej pierwsza klatka byłaby bez stylu,
   2. pliki mają jedną, wspólną wersję pinowaną na wszystkich stronach,
   3. szkło: panele używają backdrop-filter + warunek @supports bez rozmycia,
   4. JEDEN wygląd: dokładnie 2 motywy (dark domyślny + light) — palety
      aurora/ember/matcha/sakura/nord/mono/paper/matrix zostały USUNIĘTE,
   5. strażnik `[hidden]` wygrywa z każdą regułą display, a linki
      `data-admin-only` bez sesji nigdy się nie pokazują,
   6. przełącznik motywu (prime.js) — togglowanie dark↔light, zapis w
      localStorage ("theme"), przycisk montowany raz,
   7. strony z własnym #theme-toggle (rejson-widgets) nie dostają drugiego,
   8. żadna strona nie odwołuje się do usuniętych arkuszy starej szkoły. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const pages = fs.readdirSync(path.join(root, 'rejhub2'))
  .filter((n) => n.endsWith('.html')).map((n) => 'rejhub2/' + n);
const ALL = [...pages, 'rejhub2/rejchat/regulamin.html', 'rejson-widgets/index.html', 'rejson-widgets/admin.html'];

const PRIME = read('hub/prime.css');
const PRIME_HEAD = PRIME.replace(/\/\*[\s\S]*?\*\//g, '');

let failures = 0;
const check = (name, fn) => {
  try { fn(); console.log('  ✔ ' + name); }
  catch (error) { failures++; console.log('  ✘ ' + name + '  [' + error.message + ']'); }
};

console.log('=== REJ//AURA «Liquid Glass» — kontrakt systemu ===');

check('każda strona RejHuba ładuje prime.css blokująco', () => {
  const missing = ALL.filter((f) => !/<link rel="stylesheet" href="\/hub\/prime\.css\?v=\d+">/.test(read(f)));
  assert.deepEqual(missing, [], 'brak prime.css: ' + missing.join(', '));
});

check('prime.css nigdy nie idzie na preload', () => {
  const offenders = ALL.filter((f) => /rel="preload"[^>]*prime\.css/.test(read(f)));
  assert.deepEqual(offenders, [], offenders.join(', '));
});

check('wszystkie strony pinują tę samą wersję prime.css', () => {
  const versions = new Set(ALL.map((f) => (/prime\.css\?v=(\d+)/.exec(read(f)) || [])[1]));
  assert.equal(versions.size, 1, 'rozjazd wersji: ' + [...versions].join(', '));
});

check('prime.css ma szkło (backdrop-filter + @supports fallback)', () => {
  assert.match(PRIME_HEAD, /backdrop-filter:\s*blur\(var\(--glass-blur\)\)/, 'brak rozmycia szkła');
  assert.match(PRIME_HEAD, /@supports not \(\(backdrop-filter: blur\(1px\)\)/, 'brak satynowego fallbacku');
});

check('prime.css ma dokładnie 2 motywy (dark + light), bez palet-resztek', () => {
  const themes = new Set([...PRIME_HEAD.matchAll(/html\[data-theme="([a-z-]+)"\]/g)].map((m) => m[1]));
  assert.deepEqual([...themes].sort(), ['dark', 'light'], 'motywy: ' + [...themes].join(', '));
  for (const t of ['aurora', 'ember', 'matcha', 'sakura', 'nord', 'mono', 'paper', 'matrix']) {
    assert.ok(!themes.has(t), 'wrócił motyw ' + t);
  }
});

check('prime.css obsługuje ograniczenie ruchu', () => {
  assert.match(PRIME, /prefers-reduced-motion:\s*reduce/);
  assert.match(PRIME, /animation-duration:\s*\.01ms !important/);
});

check('strażnik [hidden] wygrywa z każdą regułą display', () => {
  assert.match(PRIME, /\[hidden\]:not\(\[hidden="until-found"\]\)\s*\{\s*display: none !important/);
});

check('linki data-admin-only bez sesji pozostają niewidoczne', () => {
  assert.match(PRIME, /\.rj-shared-header \[data-admin-only\]\s*\{\s*display: none !important/);
  assert.match(PRIME, /html\.rj-admin-session \.rj-shared-header \[data-admin-only\]\s*\{\s*display: flex !important/);
});

check('suwak jest czystym CSS — zero JS na przewijanie', () => {
  assert.match(PRIME, /::-webkit-scrollbar \{ width: 10px/);
  assert.match(PRIME, /::-webkit-scrollbar-thumb/);
});

check('każda strona ustawia motyw przed malowaniem (anti-flash)', () => {
  const missing = ALL.filter((f) => !/localStorage\.getItem\(["']theme["']\)/.test(read(f)));
  assert.deepEqual(missing, [], 'bez anti-flash: ' + missing.join(', '));
});

check('anti-flash akceptuje tylko dark/light (żadna strona nie zapisuje palet)', () => {
  const offenders = ALL.filter((f) => /aurora\|ember|matcha\|sakura|sakura\|nord|nord\|mono|paper\|matrix/.test(read(f)));
  assert.deepEqual(offenders, [], offenders.join(', '));
});

check('żadna strona nie odwołuje się do usuniętych arkuszy starej szkoły', () => {
  const banned = /glass2|lg-glass|lg-panels|lg-v2|lg-themes|lg-engine|\/css\/liquid\.css|\/css\/style\.css|\/css\/premium\.css|\/css\/responsive\.css|\/css\/scrollbar\.css|topbar-split|social-links\.css|glass-update|glass-last|refresh\.css|project-cards|partner-home|home-universe|\/css\/performance\.css|\/css\/shared-topbar\.css|\/css\/loader\.css/;
  const offenders = ALL.filter((f) => banned.test(read(f)));
  assert.deepEqual(offenders, [], offenders.join(', '));
});

check('przełącznik motywu montuje się raz i togglowuje dark↔light', () => {
  const dom = new JSDOM('<!doctype html><html lang="pl" data-theme="dark"><body><nav class="site-nav"></nav></body></html>',
    { url: 'https://rejson59.github.io/', runScripts: 'outside-only' });
  const w = dom.window;
  w.eval(read('hub/prime.js'));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  const btn = w.document.getElementById('rj-theme-btn');
  assert.ok(btn, 'brak #rj-theme-btn po init');
  assert.equal(btn.getAttribute('aria-pressed'), 'false');
  btn.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(w.document.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(w.localStorage.getItem('theme'), 'light');
  assert.equal(btn.getAttribute('aria-pressed'), 'true');
  btn.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  assert.equal(w.document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(w.localStorage.getItem('theme'), 'dark');
});

check('stary zapis „sakura” nie psuje pierwszego paintu (spada do dark)', () => {
  const dom = new JSDOM('<!doctype html><html lang="pl" data-theme="sakura"><body><nav class="site-nav"></nav></body></html>',
    { url: 'https://rejson59.github.io/', runScripts: 'outside-only' });
  const w = dom.window;
  w.localStorage.setItem('theme', 'sakura');
  w.eval(read('hub/prime.js'));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  assert.equal(w.document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(w.localStorage.getItem('theme'), 'sakura', 'zapis użytkownika nie może być nadpisany bez kliknięcia');
});

check('strona z własnym #theme-toggle nie dostaje drugiego przełącznika', () => {
  const dom = new JSDOM('<!doctype html><html lang="pl" data-theme="dark"><body><button id="theme-toggle"></button><nav class="site-nav"></nav></body></html>',
    { url: 'https://rejson59.github.io/', runScripts: 'outside-only' });
  const w = dom.window;
  w.eval(read('hub/prime.js'));
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  assert.equal(w.document.getElementById('rj-theme-btn'), null, 'dodano duplikat przełącznika');
});

check('prime.js nie generuje panelu palet (jeden wygląd)', () => {
  assert.ok(!/theme-panel|theme-item|theme-swatch/.test(read('hub/prime.js')), 'prime.js nadal buduje paletę');
  assert.ok(!/theme-panel|theme-item|theme-swatch/.test(PRIME_HEAD), 'prime.css nadal stylizuje panel palet');
});

console.log('\n' + '='.repeat(56));
if (failures) { console.log('WYNIK: ' + failures + ' niepowodzeń'); process.exit(1); }
console.log('PASS: REJ//AURA «Liquid Glass» — kontrakt dotrzymany');
