/* Zasady szybkiego startu RejHuba:
   1. loader nie blokuje treści ani nawigacji,
   2. linki pozostają natywne (bez sztucznego opóźnienia),
   3. ciężkie intro jest pomijane,
   4. brak backdrop-filter na awaryjnej nakładce. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const HUB = read('rejhub2/hub/loader.js');
const HUB_CSS = read('rejhub2/hub/loader.css');
const PAGES = [];
(function walk(dir) {
  for (const name of fs.readdirSync(path.join(root, 'rejhub2', dir))) {
    if (name === 'node_modules') continue;
    const rel = dir ? dir + '/' + name : name;
    if (name.endsWith('.html')) PAGES.push(rel);
    else if (fs.statSync(path.join(root, 'rejhub2', rel)).isDirectory()) walk(rel);
  }
})('');
const LEGACY = read('js/loader.js');
const LEGACY_CSS = read('hub/loader.css');
const REVEAL = read('js/page-reveal.js');
const NAV_CSS = read('css/platform-navigation.css');

function checkSources() {
  /* --- treść od razu, bez sztucznego minimum i bez click-interceptu --- */
  assert.match(LEGACY, /document\.documentElement\.classList\.add\("rj-fast-boot"\)/);
  assert.match(LEGACY, /function revealImmediately\(\)/);
  assert.match(HUB, /var MIN_MS = 0;/);
  assert.match(HUB, /document\.documentElement\.classList\.add\("rj-fast-boot"\)/);
  assert.match(HUB, /overlay\.style\.display = "none"/);
  assert.doesNotMatch(LEGACY, /setTimeout\(function \(\) \{\s*location\.href/,
    'legacy loader nie może opóźniać przejścia');
  assert.doesNotMatch(HUB, /document\.addEventListener\("click"/,
    'wspólny loader nie przechwytuje natywnych linków');
  assert.doesNotMatch(NAV_CSS, /@view-transition|::view-transition/,
    'zmiana dokumentu nie może uruchamiać przejścia ekranowego');
  assert.ok(!/MARKS|pickRotation|startRotation|stageTimer|swapMark|STAGE_MS|DIP_MS/.test(HUB),
    'rotacja znaczników musi zniknąć (jeden: orbit)');
  assert.match(HUB, /mark-orbit/, 'znacznik orbit nie istnieje w skrypcie');

  /* --- strony legacy używają tego samego szybkiego startu --- */
  ['index.html', 'rejchat.html'].forEach((file) => {
    const html = read('rejhub2/' + file);
    assert.match(html, /js\/loader\.js\?v=\d+/, file + ': brak wspólnego szybkiego loadera');
  });

  /* --- nakładka: bez rozmywania, pełne krycie --- */
  /* komentarze precz — sprawdzamy tylko realne deklaracje */
  /* Nakładka żyje w hub/loader.css — wspólny, blokujący arkusz 25 stron.
     index/rejchat mają kopię inline (legacy js/loader.js); reszta stron nie ma
     żadnego innego źródła, więc bez tej reguły nakładka byłaby niewidoczna-nie-stała. */
  const overlay = HUB_CSS.slice(HUB_CSS.indexOf('#rj-page-loader:not'), HUB_CSS.indexOf('#rj-page-loader:not([data-legacy]) .rj-loader-box'))
    .replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/backdrop-filter/.test(overlay), 'nakładka nie może rozmywać tła (to powodowało lagi)');
  assert.match(overlay, /background:\s*var\(--rj-loader-bg\)/, 'nakładka ma pełne tło');
  assert.match(overlay, /transition: opacity \.34s/, 'czas zanikania musi być stały');
  assert.match(HUB_CSS, /#rj-page-loader:not\(\[data-legacy\]\)\.is-hidden/, 'brak stanu ukrycia nakładki');
  assert.match(HUB_CSS, /rj-loader-failsafe/, 'brak bezpiecznika bez JS');
  assert.match(HUB_CSS, /\.rj-loader-word/, 'brak adresu marki');
  assert.match(HUB_CSS, /\.rj-progress\.is-indeterminate|\.rj-progress-fill/, 'brak paska postępu');
  assert.match(HUB_CSS, /prefers-reduced-motion/, 'ograniczony ruch nie zdejmuje animacji');
  PAGES.forEach((file) => {
    const page = read('rejhub2/' + file);
    if (!page.includes('id="rj-page-loader"')) return;
    assert.match(page, /#rj-page-loader\{display:none!important\}/,
      file + ': bez JavaScriptu nakładka zostanie na zawsze');
  });

  /* --- wejście strony startuje w klatce zanikania nakładki --- */
  assert.ok(!/LOADER_FADE_MS/.test(REVEAL), 'page-reveal nie może czekać dodatkowych 340 ms po loaderze');
  assert.match(REVEAL, /function whenReady\(callback\)/, 'page-reveal ma wspólną bramę startu');
  assert.match(REVEAL, /observer\.disconnect\(\);\s*fire\(\)/, 'start następuje od razu po is-hidden');
  /* --- ciężkie wejście jest omijane w szybkim trybie --- */
  assert.match(REVEAL, /classList\.contains\("rj-fast-boot"\)/);
  assert.match(REVEAL, /classList\.contains\("rj-potato"\)/,
    'tryb wydajnościowy pomija intro na słabszym sprzęcie');

  /* --- znacznik: tylko orbit (jeden, płynna podmiana, reszta usunięta) --- */
  ['.mark-dots', '.mark-bounce', '.mark-bubbles', '.mark-numbers', 'mark-dots', 'mark-bounce', 'mark-bubbles',
   'mark-numbers', '@keyframes loader-bounce'].forEach((gone) => {
    assert.ok(!HUB_CSS.includes(gone), 'stary znacznik wrócił: ' + gone);
    assert.ok(!HUB.includes(gone) && !LEGACY.includes(gone), 'skrypt znacznika wrócił: ' + gone);
  });
  assert.match(HUB_CSS, /\.mark-orbit/, 'znacznik orbit nie istnieje');
  assert.match(HUB_CSS, /@keyframes loader-spin/, 'orbita nie ma ruchu');
  [LEGACY, HUB].forEach((source, i) => {
    assert.ok(source.includes('rj-page-loader'), (i ? 'hub/loader.js' : 'js/loader.js') + ' nie zna nakładki');
  });
  assert.match(HUB_CSS, /\.loader-mark\s*\{[^}]*transition: opacity 0\.14s/, 'znacznik przygasa przy podmianie');
  /* Logo HTML jest pierwszym dzieckiem znacznika — pozycje liczone od span:nth-of-type. */
  const noComments = HUB_CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(noComments, /span:nth-child/, 'pozycje nie mogą liczyć logo jako dziecka numer 1');
  assert.match(noComments, /span:nth-of-type/, 'pozycje znacznika liczone przez nth-of-type');
}

const overlayMarkup =
  '<div id="rj-page-loader" aria-hidden="true"><div class="rj-loader-box">' +
  '<div class="loader-mark mark-orbit"><b><img src="/hub/brand-mark.svg" alt=""></b>' +
  '<span></span><span></span><span></span><span></span></div>' +
  '<div class="rj-loader-labels"><p class="rj-loader-caption">RejHub</p>' +
  '<div class="rj-progress"><span class="rj-progress-fill"></span></div>' +
  '<p class="rj-loader-stage">uruchamianie</p></div></div></div>';

/* Skrócone czasy, żeby test trwał sekundy, a nie minuty. */
function fast(source) {
  return source
    .replace('var MIN_MS = 3000;', 'var MIN_MS = 250;')
    .replace('var FADE_MS = 320;', 'var FADE_MS = 40;')
    .replace('setTimeout(hide, 9000);', 'setTimeout(hide, 3000);');
}

function build(legacy) {
  const html = '<!doctype html><html class="rj-booting"><head><meta charset="utf-8"></head><body>' +
    overlayMarkup.replace('id="rj-page-loader"', legacy ? 'id="rj-page-loader" data-legacy="1"' : 'id="rj-page-loader"') +
    '<main>treść</main></body></html>';
  const virtualConsole = new VirtualConsole();
  const dom = new JSDOM(html, { url: 'https://rejhub.vercel.app/licencja', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole });
  dom.window.eval(fast(HUB));
  return dom;
}

async function checkRotation() {
  const dom = build(false);
  const w = dom.window;
  const d = w.document;
  const mark = d.querySelector('.loader-mark');
  assert.ok(mark.classList.contains('mark-orbit'), 'znacznik na starcie to orbit');
  assert.equal(d.querySelectorAll('.loader-mark').length, 1, 'w DOM jest tylko jeden znacznik — animacje nie nachodzą');

  /* nakładka chowa się po minimum (fast: 250 ms), a treść odsłania dopiero po zaniknięciu */
  await wait(420);
  const overlay = d.getElementById('rj-page-loader');
  assert.ok(overlay.classList.contains('is-hidden'), 'nakładka schowana po minimum');
  await wait(120);
  assert.ok(!d.documentElement.classList.contains('rj-booting'), 'treść odsłonięta po zaniknięciu nakładki');

  /* znacznik zostaje orbit — nic nie podlega podmianie po schowaniu */
  await wait(200);
  assert.ok(mark.classList.contains('mark-orbit'), 'po schowaniu znacznik nadal jest orbit');

  dom.window.close();
}

async function checkHandoff() {
  const dom = build(false);
  const d = dom.window.document;
  await wait(0);
  assert.ok(d.getElementById('rj-page-loader').classList.contains('is-hidden'), 'nakładka schowana natychmiast');
  assert.ok(d.documentElement.classList.contains('rj-fast-boot'), 'szybki tryb przekazany do page-reveal');
  assert.ok(!d.documentElement.classList.contains('rj-booting'), 'treść nie czeka na animację wejścia');
  dom.window.close();
}

async function checkLegacy() {
  const dom = build(true);
  const w = dom.window;
  const d = w.document;
  const overlay = d.getElementById('rj-page-loader');
  const mark = d.querySelector('.loader-mark');

  /* stara strona sama prowadzi chowanie (js/loader.js) — hub nie może jej chować */
  await wait(200);
  assert.ok(!overlay.classList.contains('is-hidden'), 'przy data-legacy hub nie chowa nakładki');
  assert.ok(!!Array.from(mark.classList).find((name) => name.startsWith('mark-')), 'rotacja znacznika działa też na starych stronach');

  /* a gdy stary loader schowa nakładkę, rotacja ma się zatrzymać */
  overlay.classList.add('is-hidden');
  await wait(40);
  const stopped = Array.from(mark.classList).find((name) => name.startsWith('mark-'));
  await wait(200);
  assert.equal(Array.from(mark.classList).find((name) => name.startsWith('mark-')), stopped, 'rotacja stopuje po schowaniu');

  dom.window.close();
}

/* Znacznik ma w HTML logo (<b>) jako PIERWSZE dziecko, a dopiero potem cztery
   <span>. Każdy selektor `span:nth-child(N)` trafiał więc o jedno miejsce obok
   (albo w nic), a wszystkie elementy animacji zostawały w jednym punkcie. */
function checkMarkLayout() {
  const dom = new JSDOM('<!doctype html><div class="loader-mark mark-dots"><b><img alt=""></b>' +
    '<span></span><span></span><span></span><span></span></div>');
  const d = dom.window.document;
  assert.equal(d.querySelectorAll('.loader-mark > span').length, 4, 'znacznik ma cztery elementy animacji');
  assert.equal(d.querySelectorAll('.loader-mark span:nth-child(1)').length, 0,
    'pierwszym dzieckiem jest logo, więc span:nth-child(1) nie istnieje');
  assert.equal(d.querySelectorAll('.loader-mark span:nth-of-type(1)').length, 1,
    'pozycje elementów animacji liczymy po spanach (nth-of-type)');
  const spans = d.querySelectorAll('.loader-mark > span');
  assert.ok(spans[0].matches('.mark-dots span:nth-of-type(1)'), 'pierwszy span to pierwsza kropka');
  assert.ok(spans[2].matches('.mark-dots span:nth-of-type(3)'), 'trzeci span to trzecia kropka');
  dom.window.close();

  const css = HUB_CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal(/span:(?:nth-child|first-child|last-child)/.test(css), false,
    'żaden selektor nie może liczyć pozycji razem z logo (nth-child)');

  fs.readdirSync(path.join(root, 'rejhub2')).filter((file) => file.endsWith('.html')).forEach((file) => {
    const html = read('rejhub2/' + file);
    const start = html.indexOf('class="loader-mark');
    if (start === -1) return; /* strony bez nakładki ładowania */
    const mark = html.slice(start, start + 260);
    assert.match(mark, /<b>[\s\S]*?<\/b>\s*<span><\/span>/, file + ': logo musi stać przed elementami animacji');
  });
}

(async function main() {
  checkSources();
  checkMarkLayout();
  await checkRotation();
  await checkHandoff();
  await checkLegacy();
  console.log('loader-rules: wszystkie sprawdzenia przeszły');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
