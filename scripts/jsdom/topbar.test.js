/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja */
/*
 * Jeden topbar w całym RejHubie 2.0.
 *
 * Sprawdza dwie rzeczy naraz:
 *   1) znaczniki są identyczne na każdej podstronie (jeden topbar, nie piętnaście),
 *   2) zachowanie jest wspólne — motyw, menu, Escape, klik poza, bieżąca strona —
 *      i nie podwaja się, gdy strona ma własną obsługę.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const PAGES = [
  '404.html', 'admin.html', 'aplikacje.html', 'co-nowego.html', 'index.html', 'konto-demo.html',
  'licencja.html', 'logowanie.html', 'panel.html', 'partnerstwo.html', 'pobierz.html', 'profil.html',
  'rejchat.html', 'classhub.html', 'rejfile.html', 'rejgames.html', 'rejstore.html',
  'rejmeme.html', 'rejmusic.html', 'rejplanner.html', 'rejsejf.html', 'rejtools.html',
  'uslugi.html', 'rejchat/regulamin.html'
];

const HEADER_CSS = [
  '/css/shared-topbar-nojs.css',
  '/css/rejchat-notifications.css',
  '/hub/prime.css',
  '/hub/loader.css',
  '/css/text-filter.css',
  '/css/push.css',
  '/css/page-reveal.css',
  '/hub/island.css'
];

let passed = 0;
const failures = [];
function check(name, fn) {
  try { fn(); passed += 1; console.log('  ✔ ' + name); }
  catch (error) { failures.push(name + ' — ' + error.message); console.log('  ✘ ' + name + '  [' + error.message + ']'); }
}
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function headerOf(html) {
  const match = /<header class="site-header[^"]*"[\s\S]*?<\/header>/.exec(html);
  return match ? match[0] : null;
}

(async function main() {
  console.log('\n=== A. JEDEN TOPBAR NA KAŻDEJ STRONIE ===');
  const headers = PAGES.map((file) => ({ file, header: headerOf(read('rejhub2/' + file)) }));

  check('każda podstrona ma topbar', () => {
    headers.forEach(({ file, header }) => assert.ok(header, file + ': brak topbara'));
  });

  check('wszystkie topbary są identyczne co do znaku', () => {
    const unique = new Set(headers.map((entry) => entry.header));
    assert.equal(unique.size, 1, 'różne topbary w: ' + headers
      .filter((entry, index, list) => list.findIndex((other) => other.header === entry.header) !== index)
      .map((entry) => entry.file).join(', '));
  });

  check('topbar nie ma już ustawień — są tylko w wyspie', () => {
    headers.forEach(({ file, header }) => {
      assert.ok(!header.includes('theme-toggle'), file + ': został przycisk ustawień');
      assert.ok(!header.includes('Ustawienia'), file + ': został opis ustawień');
      assert.ok(!/icon-gear/.test(header), file + ': zostało koło zębate');
    });
  });

  check('strona główna nie zwęża topbaru klasą .container', () => {
    headers.forEach(({ file, header }) => {
      assert.ok(!/class="container[^"]*rj-shared-inner/.test(header), file + ': topbar w węższym kontenerze');
    });
  });

  check('adresy w topbarze są bezwzględne (działają z każdej podstrony)', () => {
    const header = headers[0].header;
    assert.ok(header.includes('href="/rejfile"'));
    assert.ok(header.includes('href="/rejchat"'));
    assert.ok(!/href="rejfile"/.test(header), 'znalazł się adres względny');
  });

  check('menu „Więcej” prowadzi do strony zmian', () => {
    const header = headers[0].header;
    const more = header.slice(header.indexOf('<details class="nav-more"'));
    assert.ok(more.includes('href="/co-nowego"'), 'brak „Co nowego” w menu');
  });

  check('topbar ma zawsze ten sam zestaw elementów', () => {
    const header = headers[0].header;
    ['brand', 'rj-home-link', 'mobile-account', 'site-nav', 'nav-more', 'menu-toggle']
      .forEach((name) => assert.ok(header.includes(name), 'brak: ' + name));
    assert.ok(header.includes('data-shared-menu'), 'menu bez wspólnego znacznika');
  });

  check('topbar pokazuje wszystkie aplikacje RejHuba — nic nie chowa się w „Więcej”', () => {
    const header = headers[0].header;
    ['/rejchat', '/rejfile', '/rejshare', '/rejsejf', '/rejcode', '/rejtools', '/classhub', '/rejplanner', '/rejgames', '/rejmusic', '/rejmeme']
      .forEach((href) => assert.ok(header.includes('href="' + href + '"'), 'brak ' + href + ' w pasku'));
    assert.ok(!header.includes('data-island="assistant"'), 'RejAsystent nie powinien być w topbarze');
    assert.ok(!header.includes('href="/spolecznosc"'), 'menu nie powinno prowadzić przez przestarzały przekierowujący alias');
    assert.ok(!header.includes('SPOŁECZNOŚĆ I INFORMACJE'), 'nagłówek menu nie powinien sugerować osobnej, usuniętej sekcji');
    assert.ok(header.indexOf('href="/rejfile"') < header.indexOf('href="/rejshare"'), 'RejShare nie jest obok RejFile');
    assert.ok(header.indexOf('href="/rejcode"') < header.indexOf('href="/rejtools"'), 'RejCode nie jest obok narzędzi');
    assert.match(header, /href="\/rejfile" class="nav-icon-link nav-group-start"/, 'brak początku grupy transferu');
    assert.match(header, /href="\/rejcode" class="nav-icon-link nav-group-start"/, 'brak początku grupy tworzenia');
    const more = header.slice(header.indexOf('<details class="nav-more"'));
    ['/rejfile', '/rejshare', '/rejcode', '/rejplanner', '/rejgames', '/rejmusic', '/rejmeme'].forEach((href) => {
      assert.ok(more.indexOf('href="' + href + '"') < 0, href + ' nadal schowany w „Więcej”');
    });
  });

  check('nie ma resztek starych id topbaru', () => {
    PAGES.forEach((file) => {
      const header = headerOf(read('rejhub2/' + file));
      ['shared-nav', 'services-nav', 'partner-nav', 'account-nav', 'liquid-menu-toggle', 'shared-menu', 'shared-theme']
        .forEach((id) => assert.ok(!header.includes('id="' + id + '"'), file + ': stary id ' + id));
    });
  });

  check('każda strona ładuje ten sam arkusz i skrypt topbaru', () => {
    PAGES.forEach((file) => {
      const html = read('rejhub2/' + file);
      HEADER_CSS.forEach((href) => {
        assert.ok(html.includes('href="' + href), file + ': brak ' + href);
      });
      assert.match(html, /src="\/js\/shared-topbar\.js\?v=\d+"/, file + ': brak wspólnego skryptu');
      assert.ok(!/topbar-split/.test(html), file + ': topbar-split już nie istnieje');
    });
  });

  check('strona główna też ma wspólny skrypt topbaru', () => {
    assert.match(read('rejhub2/index.html'), /shared-topbar\.js\?v=\d+/);
  });

  check('stary topbar z /panel zniknął (nie ma dwóch różnych pasków)', () => {
    const panel = read('rejhub2/panel.html');
    assert.ok(!/<header class="topbar"/.test(panel), 'został stary pasek');
    assert.ok(!/class="logout"/.test(panel), 'został martwy przycisk wylogowania');
  });

  console.log('\n=== B. JEDNO ZACHOWANIE ===');
  const HEADER = headers[0].header;
  let AJS = read('js/shared-topbar.js');

  check('wspólny skrypt nie buduje panelu ustawień', () => {
    assert.ok(!/rj-settings-panel/.test(AJS), 'został kod panelu ustawień');
    assert.ok(!/data-rj-setting/.test(AJS), 'zostały wiersze ustawień');
    assert.ok(!/theme-toggle/.test(AJS), 'skrypt nadal szuka koła zębatego');
    assert.match(AJS, /ustawień wyglądu NIE ma już w topbarze/i, 'brak wyjaśnienia w komentarzu');
  });

  async function makePage(html, url) {
    const dom = new JSDOM(html, { url: url || 'https://rejhub.vercel.app/rejchat', runScripts: 'outside-only' });
    dom.window.eval(AJS);
    await new Promise((resolve) => {
      if (dom.window.document.readyState === 'complete') resolve();
      else dom.window.document.addEventListener('DOMContentLoaded', resolve);
    });
    await wait(10);
    return dom;
  }

  const SHELL = '<!doctype html><html lang="pl" data-theme="dark"><body>' + HEADER + '<main>test</main></body></html>';

  {
    const dom = await makePage(SHELL);
    const w = dom.window;
    const d = w.document;

    check('menu aplikacji pokazuje 12 kafelków w launcherze', () => {
      const grid = d.querySelector('.rj-app-launcher-grid');
      const mobileLauncher = d.querySelector('.site-nav > .rj-mobile-app-launcher');
      const desktopLauncher = d.querySelector('.nav-more-panel > .rj-app-launcher');
      assert.ok(grid, 'brak siatki aplikacji');
      assert.ok(mobileLauncher, 'hamburger nie zawiera siatki aplikacji');
      assert.ok(desktopLauncher, 'menu desktopowe nie zawiera siatki aplikacji');
      assert.equal(mobileLauncher.querySelectorAll('.rj-app-launcher-item').length, 12, 'menu mobilne zawiera 12 aplikacji');
      assert.equal(grid.querySelectorAll('.rj-app-launcher-item').length, 12, 'siatka zawiera 12 aplikacji');
      assert.equal(grid.querySelector('[data-island="assistant"] .rj-app-launcher-name').textContent, 'RejAsystent');
      const targets = Array.from(grid.querySelectorAll('a')).map((item) => item.getAttribute('href'));
      assert.deepEqual(targets, ['/rejchat', '/rejfile', '/rejshare', '/rejsejf', '/rejcode', '/rejtools', '/classhub', '/rejplanner', '/rejgames', '/rejmusic', '/rejmeme']);
      targets.forEach((href) => assert.ok(d.querySelector('.site-nav a[href="' + href + '"]'), 'brak prawdziwego celu ' + href));
      assert.equal(d.querySelector('.nav-more summary').firstChild.nodeValue.trim(), 'Aplikacje');
      assert.ok(d.querySelector('.rj-app-launcher-all[href="/rejstore"]'), 'brak linku do RejStore');
      assert.equal(d.querySelector('.rj-app-launcher-title').textContent, 'REJSTORE');
    });

    const menu = d.getElementById('menu-toggle');
    const nav = d.getElementById('site-nav');
    menu.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    check('menu otwiera się jednym kliknięciem', () => {
      assert.ok(nav.classList.contains('is-open'));
      assert.equal(menu.getAttribute('aria-expanded'), 'true');
      assert.equal(menu.getAttribute('aria-label'), 'Zamknij menu');
    });
    menu.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    check('to samo kliknięcie zamyka menu', () => {
      assert.ok(!nav.classList.contains('is-open'));
      assert.equal(menu.getAttribute('aria-expanded'), 'false');
    });

    menu.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
    check('Escape zamyka menu', () => assert.ok(!nav.classList.contains('is-open')));

    menu.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    d.querySelector('main').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    check('klik poza menu je zamyka', () => assert.ok(!nav.classList.contains('is-open')));

    check('bieżąca podstrona jest zaznaczona', () => {
      const active = d.querySelector('.site-nav a[aria-current="page"]');
      assert.ok(active, 'brak aria-current');
      assert.match(active.getAttribute('href'), /\/rejchat$/);
    });

    const home = await makePage(SHELL, 'https://rejhub.vercel.app/');
    check('strona główna podświetla ikonę domu', () => {
      const marked = home.window.document.querySelector('.rj-home-link[aria-current="page"]');
      assert.ok(marked, 'brak podświetlenia strony głównej');
    });

    const guest = await makePage(SHELL, 'https://rejhub.vercel.app/rejfile');
    check('gość nie widzi „Szklanego studia” w topbarze', () => {
      const link = guest.window.document.querySelector('[data-admin-only]');
      assert.ok(link, 'brak oznaczonego linku studia');
      assert.equal(link.getAttribute('aria-hidden'), 'true');
      assert.ok(!guest.window.document.documentElement.classList.contains('rj-admin-session'));
    });

    const admin = await makePage(SHELL, 'https://rejhub.vercel.app/rejfile');
    admin.window.document.cookie = 'rejhub_admin_hint=1; path=/';
    admin.window.RejTopbarPaint();
    check('administrator widzi „Szklane studio” w topbarze', () => {
      const link = admin.window.document.querySelector('[data-admin-only]');
      assert.ok(admin.window.document.documentElement.classList.contains('rj-admin-session'));
      assert.equal(link.hasAttribute('aria-hidden'), false);
    });

    check('panel „Więcej” da się zamknąć kliknięciem poza', () => {
      const more = d.querySelector('.nav-more');
      more.open = true;
      d.querySelector('main').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
      assert.equal(more.open, false);
    });
  }

  console.log('\n=== C. SPRZĄTANIE ===');
  const PRIME = read('rejhub2/hub/prime.css');
  check('pasek ma reguły media na zwężanie i ikony same na laptopie', () => {
    assert.match(PRIME, /\.nav-icon-link \{/, 'brak stylu ikon topbaru');
    assert.match(PRIME, /@media \(max-width: 1180px\)/, 'brak zamykania menu w hamburgerze');
  });
  check('launcher aplikacji ma trzy kolumny i przewijalny panel', () => {
    assert.match(PRIME, /\.rj-app-launcher-grid\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/s);
    assert.match(PRIME, /\.nav-more-panel\s*\{[^}]*max-height:\s*min\(78vh, 680px\)[^}]*overflow-y:\s*auto/s);
    assert.match(PRIME, /\.site-nav > \.nav-icon-link\s*\{\s*display:\s*none/);
    assert.match(PRIME, /\.site-nav \.rj-mobile-app-launcher\s*\{\s*display:\s*block/);
    assert.match(PRIME, /\.site-nav \.nav-more-panel > \.rj-app-launcher\s*\{\s*display:\s*none/);
  });

  check('wszystkie strony mają tę samą wersję arkusza REJ//ONE', () => {
    const versions = new Set(PAGES.map((file) => (/hub\/prime\.css\?v=(\d+)/.exec(read('rejhub2/' + file)) || [])[1]));
    assert.equal(versions.size, 1, 'różne wersje: ' + Array.from(versions).join(', '));
  });
  check('arkusz REJ//ONE jest ładowany przed resztą arkuszy lokalnych', () => {
    PAGES.forEach((file) => {
      const html = read('rejhub2/' + file);
      const head = html.slice(0, html.indexOf('</head>'));
      const hrefs = [...head.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)]
        .map((match) => /href="([^"]+)"/.exec(match[0])[1])
        .filter((href) => !/^https?:\/\//.test(href));
      assert.equal(hrefs.indexOf(hrefs.find((h) => h.startsWith('/hub/prime.css'))), 0, file + ': prime.css nie jest pierwszy');
    });
  });

  /* Sam HTML to za mało: pasek wygląda tak samo tylko wtedy, gdy każda strona
     ładuje ten sam zestaw arkuszy w tej samej kolejności. Wcześniej sześć stron
     aplikacji nie miało glass-update.css (brak --rju-vessel = pasek bez tła)
     i liquid.css (brak wspólnej warstwy szkła). */
  const SHELL_CSS = [
    '/css/side-ads.css',
    '/css/mobile-ads.css',
    '/css/shared-topbar-nojs.css',
    '/css/rejchat-notifications.css',
    '/hub/prime.css',
    '/hub/loader.css',
    '/css/text-filter.css',
    '/css/push.css',
    '/css/page-reveal.css',
    '/hub/island.css'
  ];

  /* Panel administratora nie wyświetla reklam i nie ładuje ich arkuszy —
     reszta stron musi mieć identyczny zestaw. */
  const AD_CSS = ['/css/side-ads.css', '/css/mobile-ads.css'];

  check('każda strona ładuje komplet arkuszy paska (w tej samej kolejności)', () => {
    const sequences = PAGES.map((file) => {
      const html = read('rejhub2/' + file);
      const hrefs = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/g)]
        .map((match) => /href="([^"]+)"/.exec(match[0])[1].split('?')[0]);
      /* Reklamy porównujemy osobno: panel ich nie ma, reszta stron musi. */
      const shell = hrefs.filter((href) => SHELL_CSS.indexOf(href) >= 0 && AD_CSS.indexOf(href) < 0);
      const missing = SHELL_CSS.filter((href) => AD_CSS.indexOf(href) < 0 && shell.indexOf(href) < 0);
      assert.deepEqual(missing, [], file + ': brak arkuszy ' + missing.join(', '));
      const duplicated = shell.filter((href, index) => shell.indexOf(href) !== index);
      assert.deepEqual(duplicated, [], file + ': zdublowane arkusze ' + duplicated.join(', '));
      const adsPresent = AD_CSS.filter((href) => hrefs.indexOf(href) >= 0);
      if (file === 'admin.html') {
        assert.deepEqual(adsPresent, [], 'panel nie ładuje arkuszy reklam');
      } else {
        assert.deepEqual(adsPresent, AD_CSS, file + ': brak arkuszy reklam');
      }
      return shell.join('|');
    });
    const unique = new Set(sequences);
    assert.equal(unique.size, 1, 'różne zestawy arkuszy paska na podstronach');
  });

  await wait(0);
  console.log('\n========================================================');
  if (failures.length) {
    console.log('WYNIK: ' + passed + '/' + (passed + failures.length) + ' ✘');
    failures.forEach((failure) => console.log(' - ' + failure));
    process.exit(1);
  }
  console.log('WYNIK: ' + passed + '/' + passed + ' ✔');
  console.log('PASS: jeden identyczny topbar na ' + PAGES.length + ' podstronach, jedno wspólne zachowanie');
  process.exit(0);
})();
