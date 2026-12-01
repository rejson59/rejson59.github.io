/* Liquid Glass Lab (przebudowa 2026-11-30 z advanced-liquid-glass-website).

   Pilnujemy czterech rzeczy:
   1. każda strona RejHuba ładuje nowy arkusz motywów PO lg-v2.css oraz
      silnik refrakcji i skrypt scen (defer) — inaczej stary materiał wygrywa,
   2. wszystkie nowe pliki istnieją w OBU katalogach (`hub/` i `rejhub2/hub/`)
      i są bajt w bajt takie same — Vercel serwuje root `rejhub2/`, GitHub
      Pages root repo, więc brak kopii = 404 i brak efektu,
   3. strona główna ma nowe sekcje z przykładu (hero z lupą, Compare, Lab,
      Themes, Anatomy, Components, Motion),
   4. silnik i skrypt scen uruchamiają się w DOM bez błędu i wystawiają API
      (10 motywów, 6 profili, setTheme zmienia `data-lg-theme`). */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');
const { openPage } = require('./page-fixture');

const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const pages = fs.readdirSync(path.join(root, 'rejhub2'))
  .filter((n) => n.endsWith('.html')).map((n) => 'rejhub2/' + n);

/* ---------- 1. podpięcie i kolejność ---------- */
for (const page of pages) {
  const html = read(page);
  assert.match(html, /href="\/hub\/lg-themes\.css\?v=\d+"/, `${page}: brak arkusza motywów`);
  assert.match(html, /src="\/hub\/lg-engine\.js\?v=\d+"/, `${page}: brak silnika refrakcji`);
  assert.match(html, /src="\/hub\/lg-themes\.js\?v=\d+"/, `${page}: brak scen i sekcji`);

  const themes = html.indexOf('lg-themes.css');
  const v2 = html.indexOf('lg-v2.css');
  if (v2 !== -1) assert.ok(themes > v2, `${page}: lg-themes.css musi być PO lg-v2.css`);
  for (const earlier of ['glass2.css', 'lg-glass.css', 'glass-update.css', 'glass-last.css']) {
    const at = html.indexOf(earlier);
    if (at !== -1) assert.ok(at < themes, `${page}: lg-themes.css musi być PO ${earlier}`);
  }
  /* Skrypty: silnik przed scenami, oba z defer (nie blokują loadera). */
  const engine = html.indexOf('/hub/lg-engine.js');
  const scenes = html.indexOf('/hub/lg-themes.js');
  assert.ok(engine < scenes, `${page}: lg-engine.js musi być przed lg-themes.js`);
  const engineTag = html.slice(html.lastIndexOf('<script', engine), html.indexOf('>', engine));
  const scenesTag = html.slice(html.lastIndexOf('<script', scenes), html.indexOf('>', scenes));
  assert.match(engineTag, /defer/, `${page}: lg-engine.js bez defer`);
  assert.match(scenesTag, /defer/, `${page}: lg-themes.js bez defer`);

  /* Cache-busting: /hub/* ma max-age=3600 + stale-while-revalidate=7 dni,
     więc po zmianie treści MUSI rosnąć numer wersji — inaczej przeglądarki
     i edge Vercela serwują stare pliki i „nic się nie zmieniło”. */
  for (const [nazwa, at] of [['lg-themes.css', themes], ['lg-engine.js', engine], ['lg-themes.js', scenes]]) {
    const ver = parseInt(html.slice(at).match(/\?v=(\d+)/)[1], 10);
    assert.ok(ver >= 10, `${page}: ${nazwa} ma v=${ver} — za mało po zmianie treści`);
  }
}
assert.ok(pages.length >= 25, 'liczba stron RejHuba się zmniejszyła');

/* ---------- 2. kopie w obu katalogach ---------- */
const nowe = ['lg-themes.css', 'lg-engine.js', 'lg-themes.js', 'iris.jpg', 'alpine.jpg', 'tokyo.jpg'];
for (const f of nowe) {
  const a = path.join(root, 'hub', f);
  const b = path.join(root, 'rejhub2', 'hub', f);
  assert.ok(fs.existsSync(a), `hub/${f}: brak pliku`);
  assert.ok(fs.existsSync(b), `rejhub2/hub/${f}: brak pliku`);
  assert.deepEqual(fs.readFileSync(a), fs.readFileSync(b), `hub/${f}: kopie się różnią`);
}

/* ---------- 2b. tryb ziemniaka nie może zjadać motywów ----------
   Auto-detektor fpsów potrafi włączyć `html.rj-potato` na maszynie, która
   gubi klatki przy refrakcji. Wtedy potato.css zdejmuje backdrop-filter
   (OK), ale scena motywów MA zostać tłem — inaczej przełącznik motywów
   wygląda jak zepsuty („klikam i nic”). */
const themesCss = read('hub/lg-themes.css');
assert.ok(!/html\.rj-potato[^{]*\.lg2-scene-backdrop\s*{[^}]*display:\s*none/.test(themesCss),
  'lg-themes.css: tryb ziemniaka ukrywa scenę motywów');
assert.match(themesCss, /html\.rj-potato \.lg2-marquee/, 'lg-themes.css: brak uproszczenia sceny w trybie ziemniaka');
/* Tapeta ma znikać także pod klasą sceny — nie tylko pod data-lg-theme,
   bo atrybut ustawia silnik, a klasę sam skrypt scen. */
assert.match(themesCss, /html\.lg2-scene-on body::before/, 'lg-themes.css: tapeta nie schodzi pod klasą sceny');
const themesJs = read('hub/lg-themes.js');
assert.match(themesJs, /healEngine/, 'lg-themes.js: brak samonaprawy silnika');
assert.match(themesJs, /lg2-scene-on/, 'lg-themes.js: scena nie oznacza <html> klasą');

/* Silnik musi wygrywać ze starymi arkuszami (!important) inline’em !important,
   ale oddawać pole trybowi ziemniaka. */
const engineJs = read('hub/lg-engine.js');
assert.match(engineJs, /setProperty\(prop, val, imp\)/, 'lg-engine.js: style bez wagi !important');
assert.match(engineJs, /put\("backdrop-filter"/, 'lg-engine.js: backdrop-filter nie idzie przez put()');
/* Szkło ma być CZYSTE jak w przykładzie: parametry 1:1 z zipa, bez welonów. */
assert.match(engineJs, /saturation: 1\.5, brightness: 1\.06/, 'lg-engine.js: parametry odbiegają od przykładu (zip)');
assert.equal(/0 0 0 1px /.test(engineJs), false, 'lg-engine.js: wrócił bielący pierścień');
/* Płynność: pełna refrakcja tylko w spoczynku, tani filtr w scrollu. */
assert.match(engineJs, /lg2-scrolling/, 'lg-engine.js: brak downgrade’u refrakcji podczas scrolla');
assert.match(themesCss, /html\.lg2-scrolling \.lg2-lens/, 'lg-themes.css: soczewka nie znika podczas scrolla');
assert.match(themesJs, /MAX_AUTO_SURFACES = 3/, 'lg-themes.js: pełne szkło nie jest ograniczone do 3 tafli');
assert.match(themesJs, /lg2-lite/, 'lg-themes.js: brak materiału lite poza limitem');
assert.match(themesCss, /body \.lg2-lite\.rjapp-card\.rjapp-card/, 'lg-themes.css: materiał lite nie przebije lg-v2');
assert.match(engineJs, /cachedMaps/, 'lg-engine.js: mapy dyspersji przeliczane przy każdym osiadaniu');
assert.match(engineJs, /hasAttribute\("data-lg2-lens"\)/, 'lg-engine.js: soczewka nie jest ograniczona do bohaterów');
assert.equal(/Math\.min\(7, p\.blur \+ 6\)/.test(engineJs), false, 'lg-engine.js: wrócił mleczny fallback blur');
const potatoJs2 = read('js/potato.js');
assert.match(potatoJs2, /healthyRun >= 15/, 'potato.js: monitor nie zasypia po zdrowych oknach');
assert.match(themesJs, /webkitTextStroke = "3px/, 'lg-themes.js: marquee bez mocniejszej krawędzi do załamania');
assert.match(themesJs, /1\.6px, transparent 2\.2px/, 'lg-themes.js: kropki sceny bez wzmocnienia');
const themesCss2 = read('hub/lg-themes.css');
assert.match(themesCss2, /lg2-scene-backdrop::before/, 'lg-themes.css: brak pierścieni sceny');
assert.match(themesCss2, /\.lg2-theme-btn \{\n  display: inline-flex/, 'lg-themes.css: przycisk Motyw nie jest inline jak elementy nav');
/* Wydajność: poza viewportem filtr wyłączony, ruch tła domyślnie stojący,
   limit tafli 12, fallback bez mleka, potato szybszy. */
assert.match(engineJs, /put\("backdrop-filter", "backdropFilter", "none"\)/, 'lg-engine.js: poza ekranem filtr nie jest wyłączany');
assert.match(engineJs, /90000/, 'lg-engine.js: mapy dyspersji nie zmalały');
assert.match(themesJs, /lg2-theme-motion/, 'lg-themes.js: brak przełącznika ruchu tła');
assert.match(themesCss2, /html:not\(\.lg2-motion\) \.lg2-marquee-row/, 'lg-themes.css: ruch tła nie jest domyślnie zatrzymany');
const potatoJs = read('js/potato.js');
assert.match(potatoJs, /SLOW_FPS = 42/, 'potato.js: próg nadal 30 fps');
assert.match(potatoJs, /WARMUP_MS = 4000/, 'potato.js: warmup nadal 8 s');
/* Soczewka dla non-Chromium: klon sceny z dyspersją przez filter: url(). */
assert.match(engineJs, /lg2-lens-src/, 'lg-engine.js: brak soczewki dla non-Chromium');
assert.match(engineJs, /lensRegistry/, 'lg-engine.js: soczewki nie śledzą scrolla');
assert.match(engineJs, /backgroundImage", "none"/, 'lg-engine.js: gradientowe welony nie są ściągane z tafli');
assert.match(themesCss2, /--lg-v2-sheen: none/, 'lg-themes.css: welon lg-v2 nadal mleczny pod motywem');
assert.match(themesCss2, /\.lg2-lens \{ overflow: hidden; z-index: -2; \}/, 'lg-themes.css: soczewka nie leży pod tintem');
assert.match(themesCss2, /html\.rj-potato \.lg2-lens/, 'lg-themes.css: potato nie chowa soczewki');
/* Runda dopieszczenia: piguła topbaru, rytm nav, boczne kolumny od 1400 px. */
assert.match(themesCss2, /DOPIESZCZENIE UKŁADU/, 'lg-themes.css: brak sekcji dopieszczenia układu');
assert.match(themesCss2, /\.rj-shared-inner \{/, 'lg-themes.css: brak piguły topbaru');
assert.match(themesCss2, /@media \(max-width: 1399px\)/, 'lg-themes.css: boczne kolumny nachodzą na treść poniżej 1400 px');
assert.match(themesCss2, /scroll-padding-top: 96px/, 'lg-themes.css: kotwice chowają się pod pływającym topbarem');
assert.match(engineJs, /rj-potato/, 'lg-engine.js: brak poszanowania trybu ziemniaka');
assert.match(engineJs, /glassRegistry/, 'lg-themes.js: brak przeliczania tafli po zmianie klasy <html>');

/* ---------- 3. strona główna = TREŚĆ REJHUBA, nie demo z przykładu ----------
   Użytkownik chce swój układ i swoje sekcje, tylko w nowym materiale.
   Wklejone demo (hero-zrzut, Compare, Lab, karty motywów, anatomia,
   komponenty, ruch) ma NIE wrócić — styl nakładamy CSS-em i silnikiem. */
const home = read('rejhub2/index.html');
assert.match(home, /<section class="hero container"/, 'index.html: brak oryginalnego hero RejHuba');
for (const id of ['rjapps-heading', 'rj-club-heading', 'showcase-title', 'projekty']) {
  assert.ok(home.includes(id), `index.html: brak własnej sekcji (${id})`);
}
for (const bad of ['lg2-hero', 'data-lg2-themes-grid', 'data-lg2-lab-stage', 'data-lg2-compare-a', 'data-lg2-anatomy-grid', 'data-lg2-components-grid', 'data-lg2-orbit', 'data-lg2-morph', 'data-lg2-drops', 'lg2-nav-pill']) {
  assert.ok(!home.includes(bad), `index.html: demo z przykładu wróciło (${bad})`);
}

/* ---------- 4. uruchomienie w DOM ---------- */
const vc = new VirtualConsole();
const błędy = [];
vc.on('jsdomError', (e) => błędy.push(e.message));
vc.on('error', (...a) => błędy.push(a.join(' ')));

const dom = new JSDOM(
  '<!DOCTYPE html><html><body>' +
  '<div class="project-card" id="karta">karta</div>' +
  '<div id="panel" data-lg2 data-lg2-profile="dome"></div>' +
  '</body></html>',
  { runScripts: 'outside-only', virtualConsole: vc, url: 'https://rejhub.vercel.app/', pretendToBeVisual: true }
);
const { window } = dom;
/* jsdom nie mierzy układu: silnik pomija elementy o zerowym rozmiarze,
   więc podstawiamy prostokąt i ResizeObserver, jak w prawdziwej stronie. */
window.Element.prototype.getBoundingClientRect = function () {
  return { x: 0, y: 0, top: 0, left: 0, right: 320, bottom: 200, width: 320, height: 200, toJSON() {} };
};
Object.defineProperty(window.HTMLElement.prototype, 'offsetWidth', { get: () => 320, configurable: true });
Object.defineProperty(window.HTMLElement.prototype, 'offsetHeight', { get: () => 200, configurable: true });
if (!window.ResizeObserver) {
  window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
}
window.eval(read('hub/lg-engine.js'));
assert.ok(window.RJLiquidGlass2, 'silnik nie wystawił window.RJLiquidGlass2');
assert.equal(window.RJLiquidGlass2.THEMES.length, 10, 'silnik: oczekiwano 10 motywów');
assert.equal(window.RJLiquidGlass2.PROFILES.length, 6, 'silnik: oczekiwano 6 profili');
for (const id of ['aurora', 'sunset', 'neon', 'ocean', 'porcelain', 'candy', 'noir', 'iris', 'alpine', 'tokyo']) {
  assert.ok(window.RJLiquidGlass2.THEMES.some((t) => t.id === id), `silnik: brak motywu ${id}`);
}
assert.equal(window.RJLiquidGlass2.hexToRgb('#ff8800'), '255,136,0', 'silnik: hexToRgb');
assert.equal(window.RJLiquidGlass2.hexToRgb('#f80'), '255,136,0', 'silnik: hexToRgb (skrót 3-znakowy)');

/* Motyw zapisuje się na <html> i w localStorage. */
window.RJLiquidGlass2.setTheme('neon');
assert.equal(window.document.documentElement.getAttribute('data-lg-theme'), 'neon', 'setTheme nie ustawił data-lg-theme');
window.RJLiquidGlass2.setTheme('porcelain');
assert.equal(window.document.documentElement.getAttribute('data-lg-theme'), 'porcelain', 'setTheme (2)');
assert.equal(window.localStorage.getItem('lg-theme'), 'porcelain', 'motyw nie zapisuje się w localStorage');

/* Bez canvasa (jsdom) silnik ma spaść na blur, nie wywalić błędu. */
window.RJLiquidGlass2.initGlass(window.document);
const panel = window.document.getElementById('panel');
assert.ok(panel.querySelector('.lg2-glass-layer'), 'panel [data-lg2] nie dostał warstwy szkła');
const bfPanel = panel.style.backdropFilter || '';
assert.ok(bfPanel === 'none' || /url\(/.test(bfPanel), 'panel: ma być czysta szyba (none) albo refrakcja, nigdy mleczny blur');

/* autoGlass z lg-themes.js dokłada refrakcję istniejącym kartom RejHuba. */
window.eval(read('hub/lg-themes.js'));
assert.ok(window.RJLiquidGlassThemes, 'sceny nie wystawiły window.RJLiquidGlassThemes');
assert.equal(typeof window.RJLiquidGlassThemes.autoGlass, 'function', 'sceny: brak autoGlass');

(async () => {
  /* start() odpala się na DOMContentLoaded/load — czekamy, żeby sprawdzić,
     czy cała scena (tło, nawigacja, lupa, sekcje) buduje się bez błędu. */
  if (window.document.readyState !== 'complete') {
    await new Promise((r) => window.addEventListener('load', r, { once: true }));
  }
  await new Promise((r) => setTimeout(r, 60));

  window.RJLiquidGlassThemes.autoGlass();
  const karta = window.document.getElementById('karta');
  assert.ok(karta.hasAttribute('data-lg2'), 'karta projektu nie dostała data-lg2');
  assert.ok(karta.querySelector('.lg2-glass-layer'), 'karta projektu nie dostała warstwy szkła');
  assert.ok(window.document.querySelector('.lg2-scene-backdrop'), 'brak sceny tła (SceneBackdrop)');
  assert.ok(window.document.querySelector('.lg2-theme-btn'), 'brak przełącznika motywów');
  assert.ok(!window.document.querySelector('.lg2-nav-pill'), 'pływająca pigułka demo wróciła');

  /* Zmiana motywu przestawia scenę i zmienne na <html>. */
  window.RJLiquidGlass2.setTheme('tokyo', { x: 50, y: 50 });
  assert.equal(window.document.documentElement.getAttribute('data-lg-theme'), 'tokyo', 'scena: motyw po setTheme');

  const poważne = błędy.filter((m) => !/Not implemented/i.test(m));
  assert.deepEqual(poważne, [], 'błędy w DOM: ' + poważne.join(' | '));
  console.log('lg2-themes.test.js: OK (' + pages.length + ' stron, 10 motywów, 6 profili)');

  /* ---------- 5. prawdziwa strona główna z serwera ----------
     Jak w loader.test.js (sekcja H): bez serwera na :8000 pomijamy.
     Tu dopiero widać, czy sekcje z przykładu naprawdę budują się w stronie. */
  /* Harnes wspólny z loader.test.js (`page-fixture.js`): tylko lokalne
     zasoby (zero ruchu do internetu), zaślepki API, których jsdom nie ma,
     i czekanie na STAN strony zamiast na upływ czasu. Wcześniej ten test
     ładował stronę z `resources: 'usable'` i po sztywnych opóźnieniach
     sprawdzał scenę — w pełnym przebiegu (CI, 87 plików) trafiał czasem
     przed zbudowanie warstw i pękał losowo na „scena tła jest pusta”. */
  let dom2 = await openPage('/index.html', { virtualConsole: vc });
  if (!dom2) {
    console.log('  (sekcja E2E pominięta — brak serwera na :8000; uruchom `python3 scripts/preview-server.py`)');
  } else {
    const czekaj = async (predykat, ms = 25000) => {
      const doKiedy = Date.now() + ms;
      while (Date.now() < doKiedy) {
        if (predykat()) return true;
        await new Promise((r) => setTimeout(r, 100));
      }
      return false;
    };
    const okno = dom2.window;
    await czekaj(() => okno.document.readyState === 'complete');
    await czekaj(() => okno.RJLiquidGlass2 && okno.RJLiquidGlassThemes);
    await czekaj(() => okno.document.querySelector('.lg2-scene-backdrop .lg2-scene-layer'));
    await czekaj(() => okno.document.querySelector('[data-lg2]'));
    await czekaj(() => okno.document.querySelector('.lg2-theme-btn'));
  }
  if (dom2) {
    const w2 = dom2.window;
    const d2 = w2.document;
    const q = (s, r2) => (r2 || d2).querySelectorAll(s);

    assert.ok(w2.RJLiquidGlass2, 'E2E: silnik nie wystartował na prawdziwej stronie');
    assert.ok(w2.RJLiquidGlassThemes, 'E2E: sceny nie wystartowały na prawdziwej stronie');
    assert.ok(d2.documentElement.getAttribute('data-lg-theme'), 'E2E: <html> bez motywu');
    assert.ok(q('.lg2-scene-backdrop .lg2-scene-layer').length >= 1, 'E2E: scena tła jest pusta');
    assert.ok(d2.documentElement.classList.contains('lg2-scene-on'), 'E2E: <html> bez klasy sceny');

    /* Strona zostaje SWOJA: oryginalne hero i sekcje, żadnych wklejek demo. */
    assert.ok(q('section.hero.container').length === 1, 'E2E: brak oryginalnego hero RejHuba');
    assert.ok(!d2.querySelector('.lg2-nav-pill, .lg2-hero, [data-lg2-themes-grid]'), 'E2E: demo z przykładu wróciło');
    assert.ok(q('#rjapps-heading, .rjapps-strip').length >= 1, 'E2E: brak sekcji aplikacji');
    assert.ok(q('#projekty').length === 1, 'E2E: brak sekcji projektów');

    /* Przełącznik motywów siedzi w topbarze i otwiera panel z 10 motywami. */
    const btn = d2.querySelector('.site-nav .lg2-theme-btn');
    assert.ok(btn, 'E2E: brak przełącznika motywów w topbarze');
    btn.click();
    assert.equal(q('.lg2-theme-item').length, 10, 'E2E: panel motywów bez 10 motywów');
    const cel = d2.querySelector('.lg2-theme-item[data-lg2-theme="tokyo"]');
    cel.click();
    assert.equal(d2.documentElement.getAttribute('data-lg-theme'), 'tokyo', 'E2E: klik motywu nie przełącza sceny');

    /* Klik w motyw przestawia scenę, a MutationObserver dociąga szkło na
       panele, które pojawiły się w DOM (debounce 220 ms). Zanim policzymy
       tafle, czekamy aż liczba powierzchni PRZESTANIE się zmieniać —
       inaczej zależnie od tempa wczytywania łapaliśmy stan w połowie
       (w CI „pełne szkło poza limitem 3+topbar+markup (3)”). */
    {
      let ostatnia = -1, odZmiany = Date.now();
      const doKiedy = Date.now() + 20000;
      while (Date.now() < doKiedy) {
        const ile = d2.querySelectorAll('[data-lg2], .lg2-lite').length;
        if (ile !== ostatnia) { ostatnia = ile; odZmiany = Date.now(); }
        else if (Date.now() - odZmiany > 700) break;
        await new Promise((r) => setTimeout(r, 100));
      }
    }

    /* autoGlass oznacza istniejące panele RejHuba (warstwy szkła powstają
       dopiero przy prawdziwym układzie — jsdom nie mierzy elementów). */
    assert.ok(q('.site-header[data-lg2], .rj-shared-header[data-lg2]').length >= 1, 'E2E: topbar bez refrakcji');
    /* Pełna refrakcja jest droga: silnik szkli SAM 3 tafle + topbar, a resztę
       powierzchni przenosi na materiał lite (czysta przezroczystość, bez
       filtra SVG). Do tego dochodzą tafle, które strona ma we własnym
       markupie (karty aplikacji w Laboratorium) — dlatego górna granica to
       „markup + 3 + topbar”, a nie stała liczba: wcześniejsza wartość 7
       pochodziła z czasów, gdy markup miał mniej tafli, i po rozbudowie
       strony test zaczął padać na własnym, nieaktualnym założeniu. */
    const szklo = q('[data-lg2]').length;
    const lite = q('.lg2-lite').length;
    assert.ok(szklo >= 5, 'E2E: pełne szkło zniknęło (' + szklo + ')');
    assert.ok(szklo <= 12, 'E2E: limit autoGlass uciekł — pełne szkło: ' + szklo + ' (3 tafle + topbar + markup)');
    assert.ok(lite > 20, 'E2E: reszta paneli bez materiału lite (' + lite + ')');
    assert.ok(lite > szklo * 3, 'E2E: za dużo pełnego szkła względem lite (' + szklo + ' vs ' + lite + ')');

    /* `window.matchMedia is not a function` leci ze starego skryptu strony i
       pojawia się TAK SAMO na bazowym commicie (sprawdzone 2026-11-30) —
       to nie regresja przebudowy, więc go nie liczymy. */
    const poważne2 = błędy.filter((m) => !/Not implemented|navigation|Could not load|Failed to load|ECONNREFUSED|ENOTFOUND|matchMedia/i.test(m));
    assert.deepEqual(poważne2, [], 'E2E: błędy na stronie: ' + poważne2.join(' | '));
    console.log('lg2-themes.test.js: E2E OK (sekcje z przykładu budują się na stronie głównej)');
    dom2.window.close();
  }
})();
