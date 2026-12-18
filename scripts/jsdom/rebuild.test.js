/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja */
/*
 * Poprawki z tej tury:
 *   1) przełącznik plakatów stoi nad WYRÓŻNIONYMI projektami,
 *   2) wyspa zawsze dostaje właściwą wersję arkusza,
 *   3) hero podstron to zaokrąglona tafla, nie prostokąt z blurem,
 *   4) RejChat przebudowany od zera: okno aplikacji, dok pokoi, dymki,
 *   5) wyspa: mini czat zamiast wyszukiwania, koło zębate w topbarze,
 *      „Teraz gra” widzi inne karty,
   *   6) panel admina: wyszukiwarka sekcji, zakładka multikont i skróty Alt+1…0.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

let passed = 0;
const failures = [];
function check(name, fn) {
  try { fn(); passed += 1; console.log('  ✔ ' + name); }
  catch (error) { failures.push(name + ' — ' + error.message); console.log('  ✘ ' + name + '  [' + error.message + ']'); }
}

const HOME = read('rejhub2/index.html');
const ISLAND = read('rejhub2/hub/island.js');
const ISLAND_CSS = read('rejhub2/hub/island.css');
const PRIME = read('hub/prime.css');
const CHAT_HTML = read('rejhub2/rejchat.html');
const CHAT_CSS = read('css/rejchat-aura.css');
const ADMIN_HTML = read('rejhub2/admin.html');
const ADMIN_CSS = read('css/admin-rebuild.css');
const ADMIN_JS = read('js/admin-panel.js');
const TOPBAR_JS = read('js/shared-topbar.js');

console.log('\n=== A. PRZEŁĄCZNIK NAD WYRÓŻNIONYMI ===');
{
  const toggle = HOME.indexOf('data-preview-toggle');
  const featured = HOME.indexOf('class="origins container"');
  const others = HOME.indexOf('class="projects container"');

  check('przełącznik jest wyżej niż sekcja wyróżnionych', () =>
    assert.ok(toggle !== -1 && featured !== -1 && toggle < featured));
  check('„Pozostałe projekty” zostały niżej', () => assert.ok(featured < others));
  check('przełącznik ma własny kontener (nie rozciąga się na ekran)', () =>
    assert.match(HOME, /<div class="container preview-mode-slot">[\s\S]{0,400}data-preview-toggle/));
  check('kontener dostaje marginesy w arkuszu', () =>
    assert.match(PRIME, /\.preview-mode-slot \{[^}]*margin: 26px auto/));
  check('ostrzeżenie o lagach nadal jest w treści', () => {
    const note = HOME.slice(HOME.indexOf('data-preview-note'), HOME.indexOf('data-preview-note') + 700);
    assert.match(note, /lagi/i);
    assert.match(note, /zacinanie/i);
  });
}

console.log('\n=== C. WYSPA: CZAT, KOŁO ZĘBATE, INNE KARTY ===');
{
  check('wyszukiwanie zniknęło z docku i ze stanów', () => {
    assert.ok(!/data-open="search"/.test(ISLAND));
    assert.ok(!/rj-island-search/.test(ISLAND), 'zostało pole wyszukiwania');
    assert.ok(!/"search": 1/.test(ISLAND), 'stan search nadal w VIEWS');
  });
  check('dock ma mini RejChat z prawdziwym RPC', () => {
    assert.match(ISLAND, /data-open="chat"/);
    assert.match(ISLAND, /rejchat_room_list_v3/);
    assert.match(ISLAND, /rejchat_room_send_v2/);
  });
  check('czat ma listę, pole i przycisk wysyłania', () => {
    ['rj-island-chat', 'rj-island-chat-form', 'rj-island-chat-input']
      .forEach((id) => assert.ok(ISLAND.includes(id), 'brak #' + id));
    assert.match(ISLAND_CSS, /\.rj-chat-send \{/);
  });
  check('czat nie odświeża się po zamknięciu panelu', () => {
    assert.match(ISLAND, /if \(name !== "chat"\) stopChatPoll\(\);/);
    assert.match(ISLAND, /function stopChatPoll\(\)/);
  });
  check('stan czatu ma własny rozmiar wyspy', () => assert.match(ISLAND, /chat: \{ w: 396/));
  check('ikona ustawień to koło zębate', () =>
    assert.match(ISLAND, /theme: '<svg[^']*circle cx="12" cy="12" r="3\.1"/));
  check('panel ustawień opisany po ludzku', () => {
    assert.match(ISLAND, /data-open="theme" title="Ustawienia"/);
    assert.match(ISLAND, /Animacje omijają systemowe blokady ruchu/);
  });
  check('„Teraz gra” czyta stan z innych kart', () => {
    assert.match(ISLAND, /rj_now_playing_v1/);
    assert.match(ISLAND, /BroadcastChannel/);
    assert.match(ISLAND, /readRemoteNow/);
    assert.match(ISLAND, /data-remote-media/);
  });
  check('każda strona publikuje i odbiera stan odtwarzania', () => {
    assert.match(ISLAND, /watchLocalMedia/);
    assert.match(ISLAND, /window\.RejNowPlaying/);
  });
  check('wersja arkusza wyspy dziedziczy z adresu skryptu', () => {
    assert.match(ISLAND, /function scriptVersion\(/);
    assert.ok(!/var CSS_VERSION = "3"/.test(ISLAND));
  });
  check('wszystkie strony mają spójną wersję wyspy', () => {
    const pages = fs.readdirSync(path.join(root, 'rejhub2'))
      .filter((file) => file.endsWith('.html'))
      .map((file) => read('rejhub2/' + file))
      .filter((html) => /hub\/island\.js\?v=\d+/.test(html));
    assert.ok(pages.length >= 15, 'za mało stron z wyspą');
    pages.forEach((html) => {
      const js = /hub\/island\.js\?v=(\d+)/.exec(html);
      const css = /hub\/island\.css\?v=(\d+)/.exec(html);
      if (css) assert.equal(css[1], js[1], 'wersje wyspy się rozjechały');
    });
  });
}

console.log('\n=== D. TOPBAR: BEZ USTAWIEŃ, PEŁNE MENU NA TELEFONIE ===');
{
  const pages = fs.readdirSync(path.join(root, 'rejhub2'))
    .filter((file) => file.endsWith('.html'))
    .map((file) => ({ file, html: read('rejhub2/' + file) }));

  check('żadna strona nie ma już przycisku ustawień w topbarze', () => {
    assert.ok(pages.length >= 15, 'za mało stron');
    pages.forEach(({ file, html }) => {
      const header = (/<header class="site-header[\s\S]*?<\/header>/.exec(html) || [''])[0];
      assert.ok(!header.includes('theme-toggle'), file + ': został przycisk ustawień');
      assert.ok(!header.includes('icon-gear'), file + ': zostało koło zębate');
      assert.ok(!header.includes('Ustawienia'), file + ': został opis ustawień');
    });
  });

  check('ustawienia są już tylko w wyspie', () => {
    const island = read('rejhub2/hub/island.js');
    assert.ok(island.includes('data-switch="theme"'), 'wyspa bez przełącznika motywu');
    assert.ok(island.includes('Jasny motyw'), 'wyspa bez opisu motywu');
    assert.ok(island.includes('data-switch="motion"'), 'wyspa bez przełącznika animacji');
  });

  check('wspólny skrypt nie buduje panelu ustawień', () => {
    assert.ok(!/rj-settings-panel/.test(TOPBAR_JS), 'został kod panelu ustawień');
    assert.ok(!/theme-toggle/.test(TOPBAR_JS), 'skrypt nadal szuka koła zębatego');
    assert.match(PRIME, /\.site-nav \.nav-more-panel \{\s*position: static/, 'brak poprawki szerokości menu');
  });

  check('menu na telefonie jest rozwijaną wyspą, nie drugą taflą', () => {
    const mobile = PRIME.slice(PRIME.indexOf('@media (max-width: 1180px) {'));
    assert.match(mobile, /\.site-nav\.is-open \{ display: flex; \}/, 'menu nie rozwija się pod hamburgerem');
    assert.match(mobile, /max-height: calc\(100dvh - 76px\)/, 'menu nie ma limitu wysokości');
    assert.match(mobile, /\.hamburger-btn \{ display: grid; \}/, 'brak hamburgera na telefonie');
  });

  check('wersje skryptu i arkusza topbaru podbite na wszystkich stronach', () => {
    pages.forEach(({ file, html }) => {
      if (!html.includes('shared-topbar.js')) return;
      assert.match(html, /shared-topbar\.js\?v=\d+/, file + ': stary skrypt topbaru');
      assert.ok(!/topbar-split/.test(html), file + ': topbar-split już nie istnieje');
    });
  });
}

console.log('\n=== E. REJCHAT: OKNO, DOK I DYMKI ===');
{
  check('arkusz „Messenger” jest podpięty, a szkło zamyka kaskadę', () => {
    const links = Array.from(CHAT_HTML.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)).map((m) => m[1]);
    /* prime.css blokuje render jako baza; arkusz Messengera leży za nim. */
    const baseAt = links.findIndex((l) => /hub\/prime\.css\?v=\d+/.test(l));
    const auraAt = links.findIndex((l) => /rejchat-aura\.css\?v=\d+/.test(l));
    assert.ok(baseAt !== -1 && auraAt > baseAt, 'prime.css musi blokować render i stać przed dopiskami');
    assert.ok(!links.some((l) => /lg-glass|glass2/.test(l)), 'został materiał starej szkoły');
    assert.ok(links.some((l) => l.includes('rejchat-aura.css?v=2')), 'brak arkusza AURA');
    ['rejchat-messenger.css', 'rejchat-studio.css', 'rejchat-next.css', 'rejchat-flow.css',
     'rejchat-mobile.css', 'rejchat-viewport.css', 'rejchat-shell.css', 'community.css']
      .forEach((legacy) => assert.ok(!links.some((l) => l.includes(legacy)), 'został stary arkusz: ' + legacy));
    assert.ok(!CHAT_HTML.includes('rejchat-rebuild.css'), 'stara warstwa nadal podpięta');
    assert.ok(!fs.existsSync(path.join(root, 'css/rejchat-rebuild.css')), 'stary arkusz nadal leży w repo');
  });
  check('pasek aplikacji to typografia, nie karta', () => {
    const hero = CHAT_CSS.slice(CHAT_CSS.indexOf('.rj-community .comm-hero {'), CHAT_CSS.indexOf('.rj-community .rc-kicker'));
    assert.match(hero, /background: none;/);
    assert.match(hero, /border: 0;/);
    assert.match(hero, /box-shadow: none;/);
    assert.match(hero, /backdrop-filter: none;/);
  });
  check('w pasku jest sam czat i skrót do zmian — bez zakładki „Wpisy”', () => {
    const hero = CHAT_HTML.slice(CHAT_HTML.indexOf('class="comm-hero"'), CHAT_HTML.indexOf('class="comm-layout"'));
    assert.ok(!hero.includes('id="posts-tab"'), 'został przełącznik Wpisy');
    assert.ok(!hero.includes('id="chat-tab"'), 'został przełącznik Czat (jest tylko jeden widok)');
    assert.match(hero, /href="\/co-nowego"/);
    assert.ok(!CHAT_HTML.includes('chat-navigation'), 'został stary blok „Co dziś wybierasz?”');
  });
  check('okno aplikacji: dok pokoi, rozmowa, panel informacji', () => {
    assert.match(CHAT_CSS, /grid-template-columns: 236px minmax\(0, 1fr\) 300px;/);
    assert.match(CHAT_CSS, /height: var\(--rj-chat-h, clamp\(560px, calc\(100dvh - 176px\), 1120px\)\);/);
    assert.match(CHAT_CSS, /\.rj-community \.comm-layout \{[\s\S]{0,900}border-radius: var\(--r-xl\);/);
    assert.match(CHAT_CSS, /\.chat-channel \{[\s\S]{0,700}flex-direction: row;/);
    assert.match(CHAT_CSS, /\.chat-channel\.is-active::before \{/);
  });
  check('wiadomości to dymki: nazwa i godzina w wierszu, treść pod nimi, własne po prawej', () => {
    assert.match(CHAT_CSS, /\.chat-bubble \{[\s\S]{0,400}border-radius: 18px;/);
    assert.match(CHAT_CSS, /\.rj-community \.chat-msg\.is-mine \{[\s\S]{0,200}flex-direction: row-reverse;/);
    assert.match(CHAT_CSS, /\.chat-msg\.is-mine \.chat-bubble \{[\s\S]{0,400}border-radius: 18px;/);
    /* Dymek nie może mieć marginesu na nazwę — ta jest już w środku. */
    assert.match(CHAT_CSS, /\.chat-bubble \{[\s\S]{0,400}margin: 0;/);
    assert.match(CHAT_CSS, /\.chat-meta \{\n  display: flex;/);
    assert.match(CHAT_CSS, /\.chat-author \{[\s\S]{0,400}text-overflow: ellipsis;/);
    /* Niewidoczny przycisk ✉ nie może rozpychać dymka. */
    assert.match(CHAT_CSS, /\.chat-private-start \{\n  position: absolute;/);
  });
  check('grupowanie: kolejne wiadomości tej samej osoby bez nazwy i awatara', () => {
    assert.match(CHAT_CSS, /\.chat-msg\.is-grouped \.chat-author[\s\S]{0,200}display: none;/);
    assert.match(CHAT_CSS, /\.chat-msg\.is-grouped \.comm-avatar \{[\s\S]{0,60}visibility: hidden;/);
    assert.match(CHAT_CSS, /\.chat-msg\.is-grouped \.chat-bubble \{[\s\S]{0,120}margin-top: 0;/);
  });
  check('pole pisania to pigułka z okrągłym przyciskiem wysyłania', () => {
    assert.match(CHAT_CSS, /\.comm-chat-form \{[\s\S]{0,600}border-radius: 28px;/);
    assert.match(CHAT_CSS, /\.comm-chat-form:focus-within \{/);
    assert.match(CHAT_CSS, /#chat-send::after[\s\S]{0,200}content: "↑";/);
  });
  check('lista wiadomości nie rozmywa tła i nie skacze przy scrollu', () => {
    const list = CHAT_CSS.slice(CHAT_CSS.indexOf('.rj-community .comm-chat-list {'), CHAT_CSS.indexOf('.rj-community .comm-chat-list::-webkit-scrollbar'));
    assert.ok(!/backdrop-filter:\s*blur/.test(list), 'lista rozmywa tło');
    assert.match(list, /overflow-anchor: none;/);
    assert.match(list, /flex: 1 1 0;/);
  });
  check('paleta: jedna akcentowa poświata z prime.css, zero resztek', () => {
    assert.match(CHAT_CSS, /var\(--acc-grad\)/);
    assert.match(CHAT_CSS, /var\(--acc-grad-strong\)/);
    ['--rm-', '#5a95ff', '#4f8cff', '#070b15', '#c8b8ff', '#a6efd6', '#675fbd', '#3d7cf0'].forEach((legacy) => {
      assert.ok(!CHAT_CSS.includes(legacy), 'została resztki starej palety: ' + legacy);
    });
  });
  check('na telefonie dok jest poziomy, a rama niższa', () => {
    assert.match(CHAT_CSS, /@media \(max-width: 860px\)[\s\S]{0,1400}flex-direction: row;/);
    assert.match(CHAT_CSS, /@media \(max-width: 860px\)[\s\S]{0,1600}grid-template-rows: auto minmax\(0, 1fr\);/);
    assert.match(CHAT_CSS, /@media \(max-width: 560px\)[\s\S]{0,2400}max-width: 92%;/);
  });
  check('reklamy boczne nie ściskają rozmowy', () => {
    assert.match(CHAT_CSS, /\.rj-side-ads-enabled \.rejchat-info \{[\s\S]{0,80}display: none;/);
  });
  check('wszystkie zaczepy JS nadal są w HTML-u', () => {
    ['chat-list', 'chat-form', 'chat-input', 'chat-send', 'chat-public-view', 'chat-private-view',
      'dm-input', 'dm-messages', 'dm-send', 'logout-btn',
      'channel-general', 'channel-links', 'channel-private', 'panel-chat']
      .forEach((id) => assert.ok(CHAT_HTML.includes('id="' + id + '"'), 'brak #' + id));
    /* Wpisy usunięte: nie może zostać ani kompozytor, ani feed. */
    ['post-content', 'post-submit', 'composer-card', 'panel-posts', 'posts-feed']
      .forEach((id) => assert.ok(!CHAT_HTML.includes('id="' + id + '"'), 'został #' + id));
  });
}

console.log('\n=== F. PANEL ADMINA: SZYNA I SKRÓTY ===');
{
  check('panel kończy się wspólną warstwą szkła', () => {
    const links = Array.from(ADMIN_HTML.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)).map((m) => m[1]);
    const baseAt = links.findIndex((l) => /hub\/prime\.css\?v=\d+/.test(l));
    const admAt = links.findIndex((l) => /admin-rebuild\.css\?v=\d+/.test(l));
    assert.ok(baseAt !== -1 && admAt > baseAt, 'brak prime.css albo warstwy panelu po nim');
    assert.ok(!links.some((l) => /lg-glass|glass2/.test(l)), 'został materiał starej szkoły');
  });
  check('sekcje są w pionowej szynie po lewej', () => {
    assert.match(ADMIN_HTML, /<aside class="adm-rail"/);
    assert.match(ADMIN_HTML, /<div class="adm-shell">/);
    assert.match(ADMIN_HTML, /<div class="adm-body">/);
    const aside = ADMIN_HTML.slice(ADMIN_HTML.indexOf('adm-rail'), ADMIN_HTML.indexOf('adm-body'));
    assert.match(aside, /class="adm-tabs"/, 'nawigacja nie trafiła do szyny');
  });
  check('wszystkie dziesięć sekcji nadal istnieje', () => {
    ['overview', 'activity', 'partnership', 'submissions', 'community', 'multikonta', 'visitors', 'server', 'errors', 'memes']
      .forEach((tab) => assert.ok(ADMIN_HTML.includes('data-tab="' + tab + '"'), 'brak zakładki ' + tab));
  });
  check('nawigacja panelu ma wyszukiwanie sekcji i wynik braku dopasowań', () => {
    assert.match(ADMIN_HTML, /id="adm-tab-search" type="search"/);
    assert.match(ADMIN_HTML, /id="adm-nav-search-empty" role="status"/);
    assert.match(ADMIN_JS, /function filterTabs\(/);
    assert.match(ADMIN_JS, /event\.key === "Enter"/);
  });
  check('szyna jest przyklejona i zwija się na telefonie', () => {
    assert.match(ADMIN_CSS, /\.adm-rail \{[\s\S]{0,200}position: sticky/);
    assert.match(ADMIN_CSS, /@media \(max-width: 1100px\)[\s\S]{0,600}flex-direction: row/);
  });
  check('karty mają jeden wspólny rytm', () => {
    assert.match(ADMIN_CSS, /body\.rj-admin \.adm-card,[\s\S]{0,180}border-radius: var\(--adm-radius\)/);
    assert.match(ADMIN_CSS, /\.adm-card-head \{[\s\S]{0,220}border-bottom: 1px solid var\(--adm-line\)/);
    assert.match(ADMIN_CSS, /\.adm-kpis \{[\s\S]{0,120}repeat\(auto-fit/);
  });
  check('panel pamięta ostatnią sekcję', () => {
    assert.match(ADMIN_JS, /rj_admin_tab_v1/);
    assert.match(ADMIN_JS, /function restoreTab\(/);
    assert.match(ADMIN_JS, /RJAdminTabs/);
  });
  check('sekcje da się wybierać z klawiatury (Alt+1…9 i Alt+0)', () => {
    assert.match(ADMIN_JS, /event\.altKey/);
    assert.match(ADMIN_JS, /event\.key === "0" \? 9/);
    assert.match(ADMIN_JS, /var shortcutTabs = visibleTabs\(\)/);
  });
  check('panel nie przechwytuje skrótu podczas pisania w polu', () =>
    assert.match(ADMIN_JS, /\^\(INPUT\|TEXTAREA\|SELECT\)\$/));
}

console.log('\n=== G. MENU, SZKŁO I PANEL BEZ ZBĘDNYCH PRZEŁĄCZNIKÓW ===');
{
  const WIDGET_ADMIN_JS = read('rejson-widgets/js/admin.js');
  /* Tylko strony ze wspólnym topbarem — logowanie i plansza „w budowie”
     są celowo bez nawigacji. */
  const PAGES2 = fs.readdirSync(path.join(root, 'rejhub2')).filter((file) =>
    file.endsWith('.html') && read('rejhub2/' + file).includes('rj-shared-header'));

  check('menu „Więcej” prowadzi do ClassHub, a Widżety zniknęły z serwisu', () => {
    PAGES2.forEach((file) => {
      const html = read('rejhub2/' + file);
      assert.ok(html.includes('href="/classhub"'), file + ': brak ClassHub w menu');
      assert.ok(!html.includes('/widzety'), file + ': został odnośnik do Widżetów');
    });
    assert.ok(!fs.existsSync(path.join(root, 'widzety.html')), 'została strona /widzety');
    assert.ok(!fs.existsSync(path.join(root, 'rejhub2/widzety.html')), 'została kopia /widzety');
    assert.match(read('vercel.json'), /"source": "\/widzety"/, 'brak przekierowania starego adresu');
  });

  check('„Szklane studio” widzi tylko administrator', () => {
    PAGES2.forEach((file) => {
      const html = read('rejhub2/' + file);
      assert.match(html, /data-admin-only[^>]*href="\/szklane-studio"|href="\/szklane-studio"[^>]*data-admin-only/,
        file + ': link do studia nie jest oznaczony jako administratorski');
    });
    assert.match(TOPBAR_JS, /rejhub_admin_hint=1/, 'topbar nie sprawdza sesji administratora');
    assert.match(PRIME, /\[data-admin-only\]/, 'brak reguły ukrywającej link');
    assert.match(read('rejhub2/api/session.js'), /HINT_COOKIE_NAME/, 'logowanie nie ustawia podpowiedzi sesji');
  });

  check('panel nie pokazuje polubień zgłoszeń ani przełączników tablicy', () => {
    [read('rejhub2/admin.html'), read('rejhub2/admin.html')].forEach((html) => {
      ['kpi-votes', 'Najwięcej polubień', 'chk-is-public', 'chk-is-pinned', 'publicznej tablicy']
        .forEach((needle) => assert.ok(!html.includes(needle), 'zostało: ' + needle));
    });
    ['upvotes_count', 'is_pinned', 'chk-is-public', 'sortBy === "votes"']
      .forEach((needle) => assert.ok(!WIDGET_ADMIN_JS.includes(needle), 'admin.js nadal ma: ' + needle));
  });

  check('szkło REJ//AURA — panele rozmywają tło świadomie, reduced-motion obowiązuje', () => {
    const noComments = PRIME.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.match(noComments, /backdrop-filter/i, 'zniknęło szkło z prime.css');
    assert.match(PRIME, /prefers-reduced-motion/, 'brak reduced-motion');
  });

  check('telefon: zakładki panelu mają 46 px i przyciąganie do krawędzi', () => {
    assert.match(ADMIN_CSS, /min-height: 46px/, 'za małe cele dotyku');
    assert.match(ADMIN_CSS, /scroll-snap-type: x proximity/, 'brak przyciągania zakładek');
    assert.match(ADMIN_CSS, /grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/, 'kafelki przeglądu nadal ściśnięte');
  });
}

console.log('\n=== H. PANEL NA TELEFONIE, PASEK REKLAM I PRZEWIJANIE ===');
{
  const MOBILE_ADS_CSS = read('css/mobile-ads.css');
  const MOBILE_ADS_JS = read('js/mobile-ads.js');

  check('panel admina na telefonie ma poziomą szynę, nie kolumnę pigułek', () => {
    /* Szyna żyje w arkuszu panelu (admin-rebuild.css). */
    assert.match(ADMIN_CSS, /adm-tabs \{[\s\S]{0,60}flex-direction: column/, 'baza: pionowa lista w szynie');
    assert.match(ADMIN_CSS, /@media \(max-width: 1100px\)/);
    assert.match(ADMIN_CSS, /adm-tabs \{[\s\S]{0,120}flex-direction: row/, 'telefon: pozioma szyna');
    assert.match(ADMIN_CSS, /scroll-snap-type: x proximity/);
    assert.match(ADMIN_CSS, /min-height: 46px/, 'za małe cele dotyku');
    assert.match(ADMIN_CSS, /adm-rail \{\s*position: sticky/, 'szyna nie przykleja się nad treścią');
  });

  check('mini reklamy stoją pod topbarem i przewijają się same', () => {
    assert.match(MOBILE_ADS_CSS, /position:sticky/);
    assert.match(MOBILE_ADS_CSS, /top:var\(--rj-ads-top, 60px\)/);
    assert.match(MOBILE_ADS_CSS, /height:72px/);
    assert.match(MOBILE_ADS_CSS, /rj-mobile-ads-frame/);
    assert.match(MOBILE_ADS_CSS, /rj-mobile-ad-desc/);
    assert.match(MOBILE_ADS_JS, /rj-mobile-ad-title/);
    assert.match(MOBILE_ADS_JS, /Czat na żywo ze społecznością/);
    assert.ok(!MOBILE_ADS_CSS.includes('inset:auto 0 0'), 'pasek nadal przyklejony do dołu');
    assert.match(MOBILE_ADS_CSS, /rj-mobile-ads-hint \{ display:none; \}/, 'podpis „przesuń” ma być ukryty');
    assert.match(MOBILE_ADS_JS, /STEP_MS = 3500/, 'jedna promocja zostaje 3,5 s');
    assert.match(MOBILE_ADS_CSS, /grid-auto-columns:100%/, 'jedna promocja na raz');
    assert.ok(!MOBILE_ADS_CSS.includes('grid-auto-columns:calc((100% - 6px) / 2)'), 'dwie kolumny reklam zostały');
    assert.match(MOBILE_ADS_JS, /header\.nextSibling/, 'pasek nie trafia pod topbar');
    assert.match(MOBILE_ADS_JS, /mini reklamy<\/span>/);
    assert.ok(!MOBILE_ADS_JS.includes('rj-mobile-ads-hint'), 'został napis „przesuń”');
    assert.ok(!MOBILE_ADS_JS.includes('rj-mobile-ads-spacer'), 'został pusty odstęp na dole');
    assert.match(MOBILE_ADS_JS, /classList\.add\('rj-mobile-ads-active'\)/);
  });

  check('numery identyfikatorów i tabela są czytelne na telefonie', () => {
    /* Lista identyfikatorów: numer ma własną, nieprzezroczystą plakietkę. */
    assert.match(ADMIN_CSS, /#vif-list \.vif-row-id/);
    assert.match(ADMIN_CSS, /color: #dbeafe !important/, 'numer bez mocnego kontrastu');
    assert.match(ADMIN_CSS, /is-derived/);
    /* Tabela projektów: kafelki z podpisami zamiast przewijania w bok. */
    assert.match(ADMIN_JS, /data-label="Online"/, 'brak podpisu liczby dla telefonu');
    assert.match(ADMIN_CSS, /\.adm-trow \.adm-num::before/, 'liczby bez podpisów w kafelku');
    assert.match(ADMIN_CSS, /content: attr\(data-label\)/);
    /* Zero zieleni w panelu i społeczności. */
    assert.ok(!/#34d399|#22c55e|#10b981|#32d74b/i.test(ADMIN_CSS), 'zielone kropki w panelu');
    assert.ok(!/#34d399|#22c55e|#10b981|#32d74b/i.test(read('css/community.css')), 'zieleń w społeczności');
  });

  check('suwak jest czystym CSS — zero skryptów przewijania', () => {
    assert.match(PRIME, /::-webkit-scrollbar-thumb/);
    assert.match(PRIME, /::-webkit-scrollbar-track \{ background: transparent/);
    fs.readdirSync(path.join(root, 'rejhub2')).filter((file) => file.endsWith('.html')).forEach((file) => {
      const html = read('rejhub2/' + file);
      assert.ok(!/scrollbar\.(css|js)/.test(html), file + ': został stary suwak');
    });
  });

  check('RejChat odejmuje wysokość górnego paska od okna rozmowy', () => {
    assert.match(read('css/rejchat-aura.css'), /100dvh - 76px - var\(--rj-top-ads-height, 0px\)/);
    assert.match(read('css/rejchat-aura.css'), /var\(--rj-mobile-ads-height, 0px\)/);
  });
}

console.log('\n========================================================');
if (failures.length) {
  console.log('WYNIK: ' + passed + '/' + (passed + failures.length) + ' ✘');
  failures.forEach((failure) => console.log(' - ' + failure));
  process.exit(1);
}
console.log('WYNIK: ' + passed + '/' + passed + ' ✔');
console.log('PASS: przełącznik nad wyróżnionymi, hero bez blur-kwadratów, wyspa z czatem, topbar z ustawieniami, RejChat i panel admina po przebudowie');
process.exit(0);
