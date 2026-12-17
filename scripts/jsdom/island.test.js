/* Dynamiczna wyspa — wdrożenie na wszystkich podstronach RejHuba.
   Sprawdza montowanie, sprężynę, prawdziwe zgłoszenia (submit_feedback),
   powiadomienia RejChat, motyw i autodestrukcję. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const islandJs = path.join(root, 'rejhub2/hub/island.js');
const islandCss = path.join(root, 'rejhub2/hub/island.css');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PAGES = fs.readdirSync(path.join(root, 'rejhub2'))
  .filter((file) => file.endsWith('.html'))
  .map((file) => ({ file, html: fs.readFileSync(path.join(root, 'rejhub2', file), 'utf8') }));

const EXPECTED_WITH_ISLAND = PAGES.filter((page) => !['login.html', 'w-budowie.html'].includes(page.file));

function checkStructure() {
  const source = fs.readFileSync(islandJs, 'utf8');
  const css = fs.readFileSync(islandCss, 'utf8');

  /* 1. Każda zwykła podstrona RejHuba ma wyspę. */
  EXPECTED_WITH_ISLAND.forEach(({ file, html }) => {
    assert.ok(/\/hub\/island\.js\?v=\d+/.test(html), file + ': brak wyspy');
    assert.ok(/\/hub\/island\.css\?v=\d+/.test(html), file + ': brak arkusza wyspy');
    /* RejSejf trzyma wyłączony znacznik (type="application/json") — to nie ładowanie. */
    const widgets = html.match(/<script[^>]*src="[^"]*widget\.js[^"]*"[^>]*>/g) || [];
    const activeWidget = widgets.filter((tag) => !/application\/json/.test(tag));
    assert.equal(activeWidget.length, 0, file + ': stary widget nadal się ładuje');
  });

  /* 2. Stara pigułka awaryjna zniknęła razem z autodestrukcją w rogu —
        jedynym miejscem akcji jest wyspa. */
  const shell = fs.readFileSync(path.join(root, 'rejhub2/hub/hub-shell.js'), 'utf8');
  assert.equal(/\.rjhub-pill/.test(shell), false, 'hub-shell nie tworzy już pigułki');
  assert.equal(/data-rj-panic/.test(shell), false, 'hub-shell nie tworzy już przycisku awaryjnego');

  /* 3. Wyspa jest czarna i nie rozmazuje tła (to dawało zacinanie). */
  const islandRule = css.slice(css.indexOf('#rj-island-root .rj-island {'), css.indexOf('#rj-island-root .rj-island::before'));
  assert.ok(/background:\s*#000/.test(islandRule), 'tło wyspy to lita czerń');
  assert.ok(!/backdrop-filter/.test(islandRule), 'wyspa nie używa backdrop-filter');
  assert.ok(!/transition:[^;]*width/.test(islandRule), 'szerokości nie animuje CSS — robi to sprężyna');

  /* 4. Sprężyna i prawdziwe integracje. */
  assert.ok(/requestAnimationFrame\(tick\)/.test(source), 'sprężyna w rAF');
  assert.ok(/SPRING/.test(source) && /DAMP/.test(source), 'stałe sprężyny');
  assert.ok(/submit_feedback/.test(source), 'zgłoszenia idą do Supabase');
  assert.ok(/rejchat_notifications_list/.test(source), 'powiadomienia RejChat są prawdziwe');
  assert.ok(/rejfile_notifications_list/.test(source), 'powiadomienia RejFile są prawdziwe');
  assert.ok(/RejPanic/.test(source), 'autodestrukcja używa RejPanic');
  assert.ok(/RejPush/.test(source), 'push jest podłączony');
  assert.ok(/RJMedia/.test(source), 'załącznik używa RJMedia');
  assert.ok(/localStorage/.test(source) && /"theme"/.test(source), 'motyw zapisuje się tak jak w resztę strony');
  assert.ok(/rejhub_motion/.test(source), 'przełącznik animacji używa klucza strony');
  assert.ok(/data-feedback-project/.test(source), 'przyciski projektów otwierają wyspę');
  assert.ok(!/⌘|metaKey/.test(source), 'w wyspie nie ma już skrótu ⌘K');
  assert.ok(!/data-preview/.test(source), 'kod prototypu nie trafił do wdrożenia');

  /* 5. W docku nie ma wyszukiwania — jest mini czat, a motyw ma ikonę koła. */
  assert.ok(/data-open="chat"/.test(source), 'dock ma mini czat');
  assert.ok(!/data-open="search"/.test(source), 'wyszukiwanie zostało usunięte');
  assert.ok(/rejchat_room_list_v3/.test(source), 'mini czat czyta prawdziwe wiadomości');
  assert.ok(/rejchat_room_send_v2/.test(source), 'mini czat wysyła prawdziwe wiadomości');
  assert.ok(/rejchat_dm_inbox/.test(source), 'mini czat pokazuje listę prywatnych rozmów');
  assert.ok(/rejchat_dm_list_v2/.test(source), 'mini czat otwiera dowolną prywatną rozmowę');
  assert.ok(/rejchat_dm_send_v2/.test(source), 'mini czat wysyła wiadomość w prywatnej rozmowie');
  assert.ok(/data-chat-room="links"/.test(source), 'zakładka Linki jest w wyspie');
  assert.ok(/data-chat-room="dm"/.test(source), 'zakładka Prywatne jest w wyspie');
  assert.ok(/dockedBottom/.test(source), 'wyspa liczy reklamy tylko przyklejone do dołu (nie lewituje)');
  assert.ok(/ICONS\.send/.test(source), 'czat ma przycisk wysyłania');
  assert.ok(/data-open="assistant" title="RejAsystent"/.test(source), 'RejAsystent jest w docku');
  assert.ok(/data-ask="Co mam dzisiaj\?"/.test(source), 'w podpowiedziach jest szybki podgląd planu dnia');
  assert.ok(/ICONS\.assistant/.test(source), 'asystent ma własną ikonę (iskrę)');
  assert.ok(/id="rj-island-ai"/.test(source), 'panel asystenta ma listę rozmowy');
  assert.ok(/rj_planner_v1/.test(source), 'asystent dodaje zadania do planera');
  assert.equal(fs.existsSync(path.join(root, 'rejhub2/rejasystent.html')), false, 'osobna podstrona asystenta została usunięta');
  assert.equal(fs.existsSync(path.join(root, 'js/rejassistant.js')), false, 'stary skrypt podstrony asystenta został usunięty');
  assert.ok(!/href="\/rejasystent"/.test(fs.readFileSync(path.join(root, 'rejhub2/aplikacje.html'), 'utf8')), 'karta asystenta nie prowadzi do nieistniejącej podstrony');
  assert.ok(/data-island="assistant"/.test(fs.readFileSync(path.join(root, 'rejhub2/aplikacje.html'), 'utf8')), 'karta asystenta otwiera wyspę');
  assert.ok(/data-open="theme" title="Ustawienia"/.test(source), 'ustawienia opisane jako ustawienia');
  assert.match(source, /theme: '<svg[^']*circle cx="12" cy="12" r="3\.1"/, 'ikona motywu to koło zębate');

  /* 5b. Ustawienia wyspy: pionowa wyspa, start schowany, wibracje, reset. */
  assert.ok(/data-switch="vertical"/.test(source), 'ustawienia mają przełącznik pionowej wyspy');
  assert.ok(/data-switch="start"/.test(source), 'ustawienia mają start schowany');
  assert.ok(/data-switch="haptics"/.test(source), 'ustawienia mają przełącznik wibracji');
  assert.ok(/data-reset-island/.test(source), 'ustawienia mają powrót do domyślnych');
  assert.ok(/is-vertical/.test(source) && /is-vertical/.test(css), 'pionowa wyspa ma własny układ CSS');

  /* 6. „Teraz gra” widzi też inne karty tej samej witryny. */
  assert.ok(/rj_now_playing_v1/.test(source), 'wspólny klucz stanu odtwarzania');
  assert.ok(/BroadcastChannel/.test(source), 'karty rozmawiają przez BroadcastChannel');
  assert.ok(/readRemoteNow/.test(source), 'wyspa czyta stan z innej karty');
  assert.ok(/data-remote-media/.test(source), 'pauza działa też dla innej karty');
  assert.ok(/RejNowPlaying/.test(source), 'inne strony mogą publikować stan odtwarzania');
}

function buildPage() {
  return '<!doctype html><html lang="pl" data-theme="dark"><head><meta charset="utf-8">' +
    '<script src="/hub/island.js?v=10" data-project="rejhub" data-project-name="RejHub"></script>' +
    '</head><body>' +
    '<header class="rj-shared-header"><nav><a href="/rejchat">RejChat</a><a href="/rejfile">RejFile</a></nav></header>' +
    '<main><h1>Test</h1><button type="button" data-feedback-project="RejStream">Zgłoś</button>' +
    '<audio data-title="Nocne światła" src="/test.mp3"></audio></main>' +
    '<button class="rjhub-pill rjhub-pill--panic" data-rj-panic>Autodestrukcja</button>' +
    '</body></html>';
}

async function checkBehaviour() {
  const virtualConsole = new VirtualConsole();
  const errors = [];
  virtualConsole.on('jsdomError', (error) => {
    if (!/Could not (load|parse) img|Not implemented/.test(String(error && error.message))) errors.push(error.message);
  });

  const dom = new JSDOM(buildPage(), {
    url: 'https://rejhub.vercel.app/licencja',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const w = dom.window;
  const d = w.document;

  /* — zewnętrzne API strony — */
  const calls = [];
  w.fetch = (url, options) => {
    const body = options && options.body ? JSON.parse(options.body) : {};
    calls.push({ url: String(url), body });
    let payload = null;
    if (/submit_feedback/.test(url)) payload = { id: 'sub-1' };
    else if (/rejchat_room_list_v3/.test(url)) payload = [
      { id: 'm1', author_name: 'Lusi', content: 'Cześć z wyspy', created_at: new Date().toISOString() },
      { id: 'm2', author_name: 'rejson59', content: 'Działa?', created_at: new Date().toISOString() }
    ];
    else if (/rejchat_room_send_v2/.test(url)) payload = { id: 'm3', author_name: 'rejson59', content: body.p_content, created_at: new Date().toISOString() };
    else if (/rejchat_dm_inbox/.test(url)) payload = [
      { id: '11111111-2222-3333-4444-555555555555', username: 'Lusi', last_at: new Date().toISOString(), unread: 2 }
    ];
    else if (/rejchat_dm_list_v2/.test(url)) payload = {
      username: 'Lusi',
      messages: [
        { id: 'd2', author_name: 'Lusi', content: 'Widzisz mnie?', created_at: new Date().toISOString(), mine: false },
        { id: 'd1', author_name: 'rejson59', content: 'Widzę', created_at: new Date().toISOString(), mine: true }
      ]
    };
    else if (/rejchat_dm_send_v2/.test(url)) payload = { id: 'd3', created_at: new Date().toISOString() };
    else if (/rejchat_notifications_list/.test(url)) payload = {
      unread: 2,
      items: [
        { id: 'n1', kind: 'like', actor_name: 'Lusi', created_at: new Date().toISOString(), read_at: null },
        { id: 'n2', kind: 'reply', actor_name: 'Kuba', created_at: new Date().toISOString(), read_at: null }
      ]
    };
    else if (/rejfile_notifications_list/.test(url)) payload = [];
    else payload = [];
    return Promise.resolve({ ok: true, json: () => Promise.resolve(payload) });
  };
  w.RJProfiles = {
    session: () => ({ token: 't'.repeat(24), username: 'rejson59' }),
    /* RJProfiles.rpc zwraca już sparsowany JSON — tak samo robi mock. */
    rpc: (name, body) => w.fetch('https://x/rpc/' + name, { body: JSON.stringify(body) }).then((r) => r.json()),
    getMany: () => Promise.resolve([{ username: 'rejson59', avatar: 'comet' }])
  };
  w.RejPush = {
    status: () => ({ supported: true, subscribed: false }),
    enable: () => Promise.resolve(),
    refresh: () => Promise.resolve()
  };
  let panicked = false;
  w.RejPanic = { run: () => { panicked = true; }, mount: () => {} };
  let motion = 'on';
  w.RejMotion = {
    on: () => { motion = 'on'; return true; },
    off: () => { motion = 'off'; return false; },
    status: () => motion
  };

  w.eval(fs.readFileSync(islandJs, 'utf8'));
  /* wyspa montuje się po DOMContentLoaded, a sprężyna pisze style w rAF */
  await wait(180);

  /* Wyspa siedzi w shadow DOM — pytamy jej własne drzewo, nie dokument. */
  const host = d.getElementById('rj-island-root');
  assert.ok(host && host.shadowRoot, 'wyspa ma własne drzewo (shadow DOM)');
  const ui = (sel) => host.shadowRoot.querySelector(sel);
  const uiAll = (sel) => Array.from(host.shadowRoot.querySelectorAll(sel));
  const island = ui('.rj-island');
  assert.ok(island, 'wyspa się zamontowała');
  assert.equal(island.dataset.state, 'idle');
  assert.ok(/px$/.test(island.style.width), 'JS ustawia szerokość sprężyny');
  assert.equal(d.querySelectorAll('.rjhub-pill').length, 0, 'stara pigułka została usunięta');
  assert.ok(d.documentElement.classList.contains('has-rj-island'));

  /* — dock — */
  island.click();
  await wait(20);
  assert.equal(island.dataset.state, 'dock', 'klik rozwija dock');
  assert.equal(uiAll('.rj-dock-btn[data-open]').length, 9, 'dziewięć funkcji w docku');
  assert.ok(ui('.rj-dock-btn[data-collapse]'), 'dock ma też strzałkę schowania');

  /* — zgłoszenie: walidacja, potem prawdziwy RPC — */
  ui('.rj-dock-btn[data-open="report"]').click();
  await wait(20);
  assert.equal(island.dataset.state, 'report');
  assert.equal(ui('.rj-view--report').dataset.stage, 'choose', 'najpierw pytanie o rodzaj zgłoszenia');
  assert.ok(ui('.rj-choose-btn[data-kind="bug"]'), 'jest kafelek „Błąd”');
  assert.ok(ui('.rj-choose-btn[data-kind="idea"]'), 'jest kafelek „Pomysł”');
  ui('[data-send]').click();
  assert.ok(/wybierz/.test(ui('.rj-toast').textContent), 'bez wyboru rodzaju nic nie leci do bazy');
  ui('.rj-choose-btn[data-kind="bug"]').click();
  await wait(30);
  assert.equal(ui('.rj-view--report').dataset.stage, 'form', 'po wyborze pojawia się pole tekstowe');
  ui('[data-send]').click();
  assert.ok(/Napisz/.test(ui('.rj-toast').textContent), 'puste zgłoszenie nie leci do bazy');

  ui('#rj-island-text').value = 'Nie działa podgląd na telefonie';
  ui('[data-send]').click();
  await wait(60);
  const submit = calls.find((call) => /submit_feedback/.test(call.url));
  assert.ok(submit, 'zgłoszenie poszło do submit_feedback');
  assert.equal(submit.body.p_type, 'bug');
  assert.equal(submit.body.p_project_name, 'RejHub');
  assert.equal(submit.body.p_author_name, 'rejson59');
  assert.equal(submit.body.p_description, 'Nie działa podgląd na telefonie');
  assert.ok(submit.body.p_voter_key, 'zgłoszenie dostaje identyfikator gościa');
  assert.equal(island.dataset.state, 'idle', 'po wysłaniu wyspa wraca do spoczynku');

  /* — przycisk projektu otwiera zgłoszenie z nazwą projektu — */
  d.querySelector('[data-feedback-project="RejStream"]').click();
  await wait(20);
  assert.equal(island.dataset.state, 'report');
  assert.ok(/RejStream/.test(ui('[data-report-project]').textContent), 'projekt trafia do zgłoszenia');

  /* — mini RejChat: prawdziwe RPC, wysyłanie, brak wyszukiwania — */
  ui('[data-close]').click();
  await wait(10);
  island.click();
  await wait(10);
  assert.ok(!ui('.rj-dock-btn[data-open="search"]'), 'wyszukiwanie zniknęło z docku');
  ui('.rj-dock-btn[data-open="chat"]').click();
  await wait(60);
  assert.equal(island.dataset.state, 'chat');
  assert.ok(/Cześć z wyspy/.test(ui('#rj-island-chat').textContent), 'mini czat pokazuje ostatnie wiadomości');
  const chatForm = ui('#rj-island-chat-form');
  assert.equal(chatForm.hidden, false, 'zalogowany widzi pole pisania');
  ui('#rj-island-chat-input').value = 'Wiadomość z wyspy';
  chatForm.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(80);
  const sent = calls.find((call) => /rejchat_room_send_v2/.test(call.url));
  assert.ok(sent, 'wiadomość poszła do rejchat_room_send_v2');
  assert.equal(sent.body.p_content, 'Wiadomość z wyspy');
  assert.equal(sent.body.p_room, 'general');
  assert.equal(ui('#rj-island-chat-input').value, '', 'pole czyści się po wysłaniu');

  /* — każdy czat jest osiągalny z wyspy — */
  ui('[data-chat-room="links"]').click();
  await wait(60);
  assert.equal(ui('[data-chat-room="links"]').getAttribute('aria-selected'), 'true', 'zakładka Linki jest aktywna');
  const linksCall = calls.filter((call) => /rejchat_room_list_v3/.test(call.url)).pop();
  assert.equal(linksCall.body.p_room, 'links', 'czytamy pokój linków');
  ui('#rj-island-chat-input').value = 'Link z wyspy';
  ui('#rj-island-chat-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(80);
  const linkSent = calls.filter((call) => /rejchat_room_send_v2/.test(call.url)).pop();
  assert.equal(linkSent.body.p_room, 'links', 'wysyłka idzie do pokoju linków');

  ui('[data-chat-room="dm"]').click();
  await wait(80);
  assert.equal(ui('[data-chat-room="dm"]').getAttribute('aria-selected'), 'true', 'zakładka Prywatne jest aktywna');
  assert.ok(/Lusi/.test(ui('#rj-island-dms').textContent), 'lista prywatnych rozmów jest widoczna');
  assert.equal(ui('#rj-island-dms').hidden, false, 'skrzynka rozmów widoczna');
  assert.equal(ui('#rj-island-chat').hidden, true, 'lista wiadomości schowana w skrzynce');
  const thread = ui('[data-chat-thread]');
  assert.ok(thread, 'jest przycisk dowolnej rozmowy');
  thread.click();
  await wait(80);
  assert.ok(/Widzisz mnie/.test(ui('#rj-island-chat').textContent), 'otwiera się wybrana rozmowa');
  assert.equal(ui('#rj-island-chat').hidden, false, 'wiadomości wybranej rozmowy widoczne');
  assert.equal(ui('[data-chat-back]').hidden, false, 'jest powrót do listy rozmów');
  ui('#rj-island-chat-input').value = 'Odpowiedź z wyspy';
  ui('#rj-island-chat-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(80);
  const dmSent = calls.find((call) => /rejchat_dm_send_v2/.test(call.url));
  assert.ok(dmSent, 'wiadomość poszła do rejchat_dm_send_v2');
  assert.equal(dmSent.body.p_content, 'Odpowiedź z wyspy');
  assert.equal(dmSent.body.p_thread_id, '11111111-2222-3333-4444-555555555555', 'wiadomość trafia do wybranej rozmowy');
  ui('[data-chat-back]').click();
  await wait(80);
  assert.equal(ui('#rj-island-dms').hidden, false, 'powrót pokazuje listę rozmów');

  /* — RejAsystent: w wyspie, bez własnej podstrony — */
  ui('[data-close]').click();
  await wait(10);
  island.click();
  await wait(10);
  ui('.rj-dock-btn[data-open="assistant"]').click();
  await wait(40);
  assert.equal(island.dataset.state, 'assistant', 'asystent otwiera się w wyspie');
  assert.ok(/Jestem RejAsystentem/.test(ui('#rj-island-ai').textContent), 'asystent wita się w wyspie');
  assert.ok(ui('#rj-island-ai-input'), 'jest pole do pisania');
  ui('[data-ask="Co potrafisz?"]').click();
  await wait(30);
  const helpReply = [...uiAll('#rj-island-ai .rj-ai-msg--bot')].pop();
  assert.match(helpReply.textContent, /otwierać strony/i, 'asystent odpowiada na „co potrafisz”');
  ui('#rj-island-ai-input').value = 'dodaj zadanie kupić kawę na jutro';
  ui('#rj-island-ai-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(40);
  const planned = JSON.parse(w.localStorage.getItem('rj_planner_v1'));
  assert.equal(planned.length, 1, 'zadanie trafiło do planera');
  assert.equal(planned[0].title, 'kupić kawę', 'tytuł zadania zachowuje polskie znaki');
  assert.equal(planned[0].kind, 'task', 'asystent dodaje zadanie, nie wydarzenie');
  ui('#rj-island-ai-input').value = 'co mam jutro';
  ui('#rj-island-ai-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(30);
  const agendaReply = [...uiAll('#rj-island-ai .rj-ai-msg--bot')].pop();
  assert.match(agendaReply.textContent, /Plan na jutro/);
  assert.match(agendaReply.textContent, /kupić kawę/, 'asystent pokazuje zadania zapisane na jutro');
  assert.ok(agendaReply.querySelector('a[href="/rejplanner"]'), 'odpowiedź prowadzi do planera');

  const expectedDate = offset => {
    const date = new Date();
    date.setDate(date.getDate() + offset);
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  };
  const daysUntilMonday = (1 - new Date().getDay() + 7) % 7 || 7;
  ui('#rj-island-ai-input').value = 'dodaj zadanie oddać książkę w przyszły poniedziałek.';
  ui('#rj-island-ai-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(30);
  let plannedAfterWeekday = JSON.parse(w.localStorage.getItem('rj_planner_v1'));
  assert.equal(plannedAfterWeekday[1].title, 'oddać książkę', 'data nie zostaje w tytule zadania');
  assert.equal(plannedAfterWeekday[1].date, expectedDate(daysUntilMonday), '„w przyszły poniedziałek” wyznacza kolejny poniedziałek');

  ui('#rj-island-ai-input').value = 'dodaj zadanie sprawdzian z biologii za 3 dni';
  ui('#rj-island-ai-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(30);
  const plannedAfterRelativeDate = JSON.parse(w.localStorage.getItem('rj_planner_v1'));
  assert.equal(plannedAfterRelativeDate[2].date, expectedDate(3), '„za 3 dni” oblicza prawidłową datę');

  const daysUntilWednesday = (3 - new Date().getDay() + 7) % 7;
  ui('#rj-island-ai-input').value = 'dodaj zadanie plan audytu w środę';
  ui('#rj-island-ai-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(30);
  const plannedAfterWeekdayCase = JSON.parse(w.localStorage.getItem('rj_planner_v1'));
  assert.equal(plannedAfterWeekdayCase[3].title, 'plan audytu', 'rozpoznaje odmienioną nazwę dnia tygodnia');
  assert.equal(plannedAfterWeekdayCase[3].date, expectedDate(daysUntilWednesday));

  ui('#rj-island-ai-input').value = 'dodaj zadanie raport na 2026-02-30';
  ui('#rj-island-ai-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(30);
  const invalidDateReply = [...uiAll('#rj-island-ai .rj-ai-msg--bot')].pop();
  assert.match(invalidDateReply.textContent, /Nie rozpoznałem tej daty/, 'nieprawidłowa data nie trafia cicho do planera');
  assert.equal(JSON.parse(w.localStorage.getItem('rj_planner_v1')).length, 4, 'błędna data nie zapisuje zadania');

  ui('#rj-island-ai-input').value = 'włącz jasny motyw';
  ui('#rj-island-ai-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(20);
  assert.equal(d.documentElement.dataset.theme, 'light', 'asystent przełącza motyw');
  assert.equal(w.localStorage.getItem('theme'), 'light', 'motyw zapisany jak w resztę strony');
  ui('#rj-island-ai-input').value = 'włącz ciemny motyw';
  ui('#rj-island-ai-form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
  await wait(20);
  assert.equal(d.documentElement.dataset.theme, 'dark', 'asystent wraca do ciemnego motywu');
  ui('[data-close]').click();
  await wait(10);

  /* — karta aplikacji na stronie otwiera asystenta w wyspie — */
  const card = d.createElement('button');
  card.type = 'button';
  card.setAttribute('data-island', 'assistant');
  card.textContent = 'RejAsystent';
  d.body.appendChild(card);
  card.click();
  await wait(40);
  assert.equal(island.dataset.state, 'assistant', 'karta aplikacji otwiera asystenta w wyspie');
  assert.ok(/Jestem RejAsystentem/.test(ui('#rj-island-ai').textContent), 'rozmowa zostaje po ponownym otwarciu');
  ui('[data-close]').click();
  await wait(10);
  card.remove();
  w.RejIsland.openAssistant();
  await wait(300);
  assert.equal(island.dataset.state, 'assistant', 'API otwiera asystenta również z globalnej palety poleceń');
  assert.ok(ui('#rj-island-ai-input'), 'API renderuje pole rozmowy');
  ui('[data-close]').click();
  await wait(10);

  /* — ustawienia: pionowa wyspa i start schowany — */
  ui('[data-close]').click();
  await wait(10);
  island.click();
  await wait(10);
  ui('.rj-dock-btn[data-open="theme"]').click();
  await wait(40);
  ui('[data-switch="vertical"]').click();
  await wait(40);
  assert.ok(island.classList.contains('is-vertical'), 'wyspa staje się pionowa');
  assert.equal(w.localStorage.getItem('rj_island_orientation_v1'), 'column', 'układ jest zapamiętany');
  assert.equal(ui('[data-switch="vertical"]').getAttribute('aria-pressed'), 'true', 'przełącznik pokazuje pion');
  assert.ok(island.classList.contains('is-right'), 'pionowa wyspa trzyma się krawędzi');
  ui('[data-switch="vertical"]').click();
  await wait(40);
  assert.ok(!island.classList.contains('is-vertical'), 'powrót do poziomej wyspy');
  ui('[data-switch="start"]').click();
  await wait(20);
  assert.equal(ui('[data-switch="start"]').getAttribute('aria-pressed'), 'true', 'start schowany zaznaczony');
  assert.equal(w.localStorage.getItem('rj_island_collapsed_v1'), '1', 'schowanie jest zapamiętane');
  island.click();
  await wait(10);
  ui('.rj-dock-btn[data-open="theme"]').click();
  await wait(20);
  ui('[data-reset-island]').click();
  await wait(30);
  assert.equal(w.localStorage.getItem('rj_island_orientation_v1'), 'row', 'reset przywraca poziomą wyspę');
  assert.equal(w.localStorage.getItem('rj_island_collapsed_v1'), '0', 'reset rozwija wyspę');

  /* — powiadomienia: prawdziwe RPC RejChat — */
  ui('[data-close]').click();
  island.click();
  await wait(10);
  ui('.rj-dock-btn[data-open="alerts"]').click();
  await wait(40);
  assert.equal(uiAll('.rj-alert').length, 2, 'dwa powiadomienia z RejChat');
  assert.ok(ui('.rj-dock-btn[data-open="alerts"]').classList.contains('has-dot'), 'kropka nieprzeczytanych');
  assert.ok(/Lusi/.test(ui('#rj-island-alerts').textContent));

  /* — motyw i animacje — */
  ui('[data-close]').click();
  island.click();
  await wait(10);
  ui('.rj-dock-btn[data-open="theme"]').click();
  await wait(10);
  ui('[data-switch="theme"]').click();
  assert.equal(d.documentElement.dataset.theme, 'light', 'motyw się przełącza');
  assert.equal(w.localStorage.getItem('theme'), 'light', 'motyw zapisany jak w resztę strony');
  ui('[data-switch="motion"]').click();
  assert.equal(ui('[data-switch="motion"]').getAttribute('aria-pressed'), 'false', 'przełącznik animacji działa');

  /* — profil — */
  ui('[data-close]').click();
  island.click();
  await wait(10);
  ui('.rj-dock-btn[data-open="profile"]').click();
  await wait(30);
  assert.ok(/rejson59/.test(ui('#rj-island-profile').textContent), 'profil pokazuje zalogowanego użytkownika');

  /* — teraz gra: prawdziwy element audio — */
  ui('[data-close]').click();
  island.click();
  await wait(10);
  ui('.rj-dock-btn[data-open="now"]').click();
  await wait(10);
  assert.ok(/Nocne światła/.test(ui('#rj-island-now').textContent), 'czyta tytuł z odtwarzacza');

  /* — autodestrukcja: potwierdzenie i prawdziwy RejPanic — */
  ui('[data-close]').click();
  island.click();
  await wait(10);
  ui('.rj-dock-btn[data-open="panic"]').click();
  await wait(10);
  assert.ok(ui('[data-close]'), 'jest wyjście bez zamykania');
  ui('[data-panic]').click();
  assert.ok(panicked, 'RejPanic.run został wywołany');

  /* — klawiatura: bez skrótów, zostaje Esc — */
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true, cancelable: true }));
  await wait(20);
  assert.notEqual(island.dataset.state, 'chat', 'skrót klawiszowy nie otwiera czatu');
  ui('.rj-dock-btn[data-open="chat"]').click();
  await wait(20);
  assert.equal(island.dataset.state, 'chat', 'czat otwiera się przyciskiem');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await wait(10);
  assert.equal(island.dataset.state, 'idle', 'Esc zamyka');

  /* — schowana wyspa zostaje schowana, dopóki jej nie przywołasz —
     Wcześniej każdy klik w treść strony wołał `close()`, a `close()` to
     powrót do pigułki, więc schowanie działało do pierwszego kliknięcia
     gdziekolwiek. Teraz klik obok zamyka tylko OTWARTY panel. */
  assert.equal(island.dataset.state, 'idle', 'przed sprawdzeniem chowania jesteśmy w spoczynku');
  ui('[data-collapse]').click();
  await wait(20);
  assert.equal(island.dataset.state, 'min', 'strzałka chowa wyspę do uchwytu');

  d.querySelector('main h1').click();
  d.body.click();
  d.documentElement.click();
  await wait(40);
  assert.equal(island.dataset.state, 'min', 'klik w treść strony nie rozwija schowanej wyspy');

  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await wait(20);
  assert.equal(island.dataset.state, 'min', 'Esc też nie rozwija schowanej wyspy');

  ui('[data-expand]').click();
  await wait(20);
  assert.equal(island.dataset.state, 'idle', 'uchwyt przy dolnej krawędzi rozwija wyspę');

  /* — przeciąganie pigułki: nowe miejsce i pamięć wyboru — */
  const wskaznik = (typ, x, y) => island.dispatchEvent(new w.MouseEvent(typ, {
    bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0
  }));
  /* Skrzynka pozycji: cztery krawędzie, tak jak ustawia je JS. */
  const skrzynka = () => ['--rj-l', '--rj-t', '--rj-r', '--rj-b']
    .map((klucz) => klucz + ':' + (island.style.getPropertyValue(klucz) || 'auto'))
    .join(' ');

  wskaznik('pointerdown', 40, 300);
  wskaznik('pointermove', 44, 302);
  await wait(10);
  assert.equal(island.classList.contains('is-dragging'), false, 'muśnięcie nie chwyta pigułki');

  wskaznik('pointermove', 62, 306);
  await wait(10);
  assert.ok(island.classList.contains('is-dragging'), 'po 8 px ruchu pigułka idzie za palcem');
  assert.ok(island.classList.contains('is-free'), 'pigułka przestaje wisieć na środku');
  assert.match(island.style.getPropertyValue('--rj-l'), /^\d+px$/, 'pozioma pozycja jest zapisana w stylach');
  assert.match(island.style.getPropertyValue('--rj-t'), /^\d+px$/, 'pionowa pozycja jest zapisana w stylach');

  wskaznik('pointerup', 62, 306);
  await wait(10);
  island.click();
  await wait(10);
  assert.equal(island.dataset.state, 'idle', 'klik tuż po odłożeniu nie rozwija docku');

  const zapamietane = JSON.parse(w.localStorage.getItem('rj_island_pos_v1'));
  assert.ok(zapamietane && Number.isFinite(zapamietane.x) && Number.isFinite(zapamietane.y), 'miejsce pigułki jest zapamiętane');
  assert.ok(zapamietane.y >= 8, 'pigułka nie wyjeżdża za górną krawędź ekranu');

  /* Panel i dock muszą stanąć TAM, gdzie leży pigułka — i ani drgnąć w
     trakcie animacji rozmiaru. Wcześniej pozycja była dosuwana do ekranu
     w każdej klatce, więc rosnący panel przesuwał się o dziesiątki pikseli
     („skacze i ucieka”). */
  const pigułka = skrzynka();
  /* Po odłożeniu pigułki przez 400 ms zjadamy pierwszy klik — czekamy,
     żeby sprawdzić celowo późniejsze kliknięcie, nie ten wyjątek. */
  await wait(450);
  island.click();
  await wait(20);
  assert.equal(island.dataset.state, 'dock', 'klik rozwija dock');
  assert.ok(island.classList.contains('is-free'), 'swobodne miejsce działa też w docku');
  const dock = skrzynka();
  assert.equal(dock, pigułka, 'dock stoi dokładnie w miejscu pigułki');

  ui('.rj-dock-btn[data-open="theme"]').click();
  await wait(20);
  assert.equal(island.dataset.state, 'theme');
  const panelZaraz = skrzynka();
  assert.ok(island.classList.contains('is-free'), 'panel ustawień też trzyma miejsce');
  await wait(400); /* sprężyna zdąży urosnąć panel */
  assert.equal(skrzynka(), panelZaraz, 'panel nie przesuwa się w trakcie otwierania');

  ui('[data-close]').click();
  await wait(400);
  assert.equal(island.dataset.state, 'idle');
  assert.equal(skrzynka(), pigułka, 'po zamknięciu wraca dokładnie w to samo miejsce');

  /* Pigułka w prawej połowie ekranu: panel musi trzymać się prawej krawędzi,
     żeby urósł w LEWO (w głąb ekranu), a nie wystawał poza widok. */
  await wait(450);
  /* jsdom nie mierzy układu (`getBoundingClientRect` = 0), więc pozycję
     liczymy od zera: przesunięcie o 980 px ląduje pod prawą krawędzią
     ekranu o szerokości 1024 px. */
  wskaznik('pointerdown', 0, 0);
  wskaznik('pointermove', 980, 44);
  wskaznik('pointerup', 980, 44);
  await wait(450);
  assert.match(island.style.getPropertyValue('--rj-r'), /^\d+px$/, 'prawa krawędź jest kotwicą');
  assert.equal(island.style.getPropertyValue('--rj-l'), 'auto', 'lewa krawędź nie jest ustawiana');
  island.click();
  await wait(20);
  assert.equal(island.dataset.state, 'dock');
  assert.match(island.style.getPropertyValue('--rj-r'), /^\d+px$/, 'dock trzyma prawą krawędź');
  assert.equal(island.style.getPropertyValue('--rj-l'), 'auto', 'dock rośnie w lewo, nie za ekran');

  /* Wybór z listy (lewo/środek/prawo) unieważnia przeciągnięcie. */
  await wait(450);
  island.click();
  await wait(10);
  ui('.rj-dock-btn[data-open="theme"]').click();
  await wait(20);
  ui('[data-corner="left"]').click();
  await wait(20);
  assert.equal(island.classList.contains('is-free'), false, 'wybór pozycji z listy kasuje przeciągnięcie');
  assert.equal(w.localStorage.getItem('rj_island_pos_v1'), '', 'zapamiętane miejsce jest czyszczone');
  assert.ok(island.classList.contains('is-left'), 'pigułka wraca do wybranej krawędzi');
  ui('[data-close]').click();
  await wait(10);

  assert.deepEqual(errors, [], 'brak błędów JS');
  dom.window.close();
}

(async function main() {
  checkStructure();
  await checkBehaviour();
  console.log('island: wszystkie sprawdzenia przeszły');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
