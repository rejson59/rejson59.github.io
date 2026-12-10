/* Wyspa (pigułka) w pełnym ekranie projektu — regresja z mconline.

   Gra wchodzi w pełny ekran na własnym kontenerze (`#root`), a nie na
   `documentElement`. Przeglądarka rysuje wtedy wyłącznie zawartość tego
   kontenera, więc host wyspy dopisany do `<body>` przestawał być widoczny —
   „pigułka znika na mconline”. Test pilnuje, że host przenosi się do środka
   elementu pełnoekranowego (także wariant `webkit`) i wraca do `<body>`,
   a po skasowaniu drzewa przez aplikację wyspa wstaje ponownie. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const islandJs = path.join(root, 'rejhub2/hub/island.js');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function buildPage() {
  /* Strona projektu w stylu mconline: cały interfejs siedzi w `#root`. */
  return '<!doctype html><html lang="pl" data-theme="dark"><head><meta charset="utf-8">' +
    '<script src="/hub/island.js?v=24" data-project="mconline" data-project-name="mconline" ' +
    'data-hub-base="https://rejhub.vercel.app"></script>' +
    '</head><body><div id="root"><canvas id="gra"></canvas></div></body></html>';
}

async function checkBehaviour() {
  const virtualConsole = new VirtualConsole();
  const errors = [];
  virtualConsole.on('jsdomError', (error) => {
    if (!/Could not (load|parse) img|Not implemented/.test(String(error && error.message))) {
      errors.push(error.message);
    }
  });

  const dom = new JSDOM(buildPage(), {
    url: 'https://rejson59.github.io/mconline/',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const w = dom.window;
  const d = w.document;
  const shell = d.getElementById('root');

  /* jsdom nie zna Fullscreen API — podstawiamy to, co robi przeglądarka:
     `document.fullscreenElement` i zdarzenie `fullscreenchange`. */
  let full = null;
  Object.defineProperty(d, 'fullscreenElement', { configurable: true, get: () => full });
  let webkitFull = null;
  Object.defineProperty(d, 'webkitFullscreenElement', { configurable: true, get: () => webkitFull });
  const enterFullscreen = async (el, legacy) => {
    full = legacy ? null : el;
    webkitFull = legacy ? el : null;
    d.dispatchEvent(new w.Event(legacy ? 'webkitfullscreenchange' : 'fullscreenchange'));
    await wait(30);
  };

  w.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve(null) });
  w.eval(fs.readFileSync(islandJs, 'utf8'));
  await wait(180);

  const host = d.getElementById('rj-island-root');
  assert.ok(host && host.shadowRoot, 'wyspa zamontowała się na stronie projektu');
  assert.equal(host.parentNode, d.body, 'poza pełnym ekranem host siedzi w <body>');
  assert.ok(host.shadowRoot.querySelector('.rj-island.rj-view--idle, .rj-island'),
    'pigułka ma swoje wnętrze');

  /* 1. Gra wchodzi w pełny ekran na `#root` — host musi wejść do środka. */
  await enterFullscreen(shell);
  assert.equal(host.parentNode, shell, 'w pełnym ekranie host jest w #root (inaczej jest niewidoczny)');
  assert.ok(host.isConnected, 'host nie wypadł z drzewa');
  assert.ok(host.shadowRoot.querySelector('.rj-island'), 'wyspa nie została przebudowana');

  /* 2. Wyjście z pełnego ekranu wraca do <body>. */
  await enterFullscreen(null);
  assert.equal(host.parentNode, d.body, 'po wyjściu host wraca do <body>');
  assert.equal(d.querySelectorAll('#rj-island-root').length, 1, 'nie ma dwóch hostów');

  /* 3. Wariant `webkit` (starsze Safari) działa tak samo. */
  await enterFullscreen(shell, true);
  assert.equal(host.parentNode, shell, 'wariant webkit też przenosi hosta');
  await enterFullscreen(null, true);
  assert.equal(host.parentNode, d.body, 'po wyjściu z webkit host wraca do <body>');

  /* 4. Aplikacja kasuje zawartość `#root` (ekran błędu w mconline) — wyspa
        musi wstać sama, inaczej zostaje pusta strona bez pigułki. */
  await enterFullscreen(shell);
  shell.innerHTML = '<div>Ups, coś poszło nie tak</div>';
  assert.equal(host.isConnected, false, 'kasowanie #root zabiera hosta ze sobą');
  await wait(2700); // watchdog sprawdza stan co 2,5 s
  const revived = d.getElementById('rj-island-root');
  assert.ok(revived, 'wyspa wróciła po skasowaniu drzewa');
  assert.equal(revived.parentNode, shell, 'wróciła do pełnoekranowego #root');
  assert.ok(revived.shadowRoot && revived.shadowRoot.querySelector('.rj-island'),
    'wróciła z działającym wnętrzem');

  /* 5. Ponowne wejście nie tworzy drugiej wyspy. */
  await enterFullscreen(null);
  assert.equal(d.querySelectorAll('#rj-island-root').length, 1, 'nadal jeden host');
  assert.equal(d.getElementById('rj-island-root').parentNode, d.body, 'i nadal w <body>');

  assert.deepEqual(errors, [], 'brak błędów JS');
  dom.window.close();
}

(async function main() {
  await checkBehaviour();
  console.log('island-fullscreen: wszystkie sprawdzenia przeszły');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
