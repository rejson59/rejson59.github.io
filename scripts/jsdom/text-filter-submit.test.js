/* Filtr tekstu a zapisywanie — regresje ze zgłoszenia
   „filtr czasami nie pozwala normalnie pisać ani zapisywać plików”:
   - ukryte pole (np. notatka w RejFile przy trybie pliku) NIE może
     zablokować wysyłki i jego treść nie idzie do bazy,
   - formularz prywatny (`data-rj-filter-off`, np. sejf) zapisuje od razu,
   - blokada znika od pierwszej poprawianej litery (pisanie nie czeka),
   - wnętrze edytora kodu (.CodeMirror) jest całkowicie pomijane,
   - wiszące AI przy wysyłce nie więzi formularza (budżet czasu, fail-open),
   - wiszące zapytanie do bazy przy wysyłce też nie więzi (timeout RPC),
   - pole już potwierdzone jako zablokowane blokuje natychmiast, a po
     poprawieniu tekstu zapis przechodzi.
   Test nie dotyka sieci — oba fetch-e są zamockowane. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const SOURCE = fs.readFileSync(path.join(root, 'js/text-filter.js'), 'utf8');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', () => {});
virtualConsole.on('error', () => {});

async function waitFor(label, fn, timeoutMs) {
  const deadline = Date.now() + (timeoutMs || 4000);
  while (Date.now() < deadline) {
    if (fn()) return;
    await wait(25);
  }
  throw new Error('timeout (' + (timeoutMs || 4000) + ' ms): ' + label);
}

function boot(html, options) {
  const opts = options || {};
  const dom = new JSDOM('<!doctype html><html><body>' + html + '</body></html>', {
    url: 'https://rejhub.vercel.app/rejfile',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole
  });
  const w = dom.window;
  const calls = { ruleTexts: [], ai: 0 };

  w.fetch = (url, fetchOptions) => {
    const u = String(url);
    if (u.indexOf('text_filter_check') !== -1) {
      let text = '';
      try { text = JSON.parse(fetchOptions.body).p_text; } catch (e) { /* mock */ }
      calls.ruleTexts.push(text);
      if (typeof opts.rule === 'function') return opts.rule(text);
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(
          String(text).indexOf('kurw') !== -1
            ? { ok: false, matches: ['kurw'] }
            : { ok: true, matches: [] })
      });
    }
    if (u.indexOf('text.pollinations.ai') !== -1) {
      calls.ai += 1;
      if (typeof opts.ai === 'function') return opts.ai();
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ choices: [{ message: { content: opts.ai || 'OK' } }] })
      });
    }
    return Promise.reject(new Error('nieznany adres: ' + u));
  };

  w.eval(SOURCE);
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  return { dom, w, calls };
}

function wireSave(w, formId, state) {
  const form = w.document.getElementById(formId);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    state.saved += 1;
  });
  return form;
}

function dispatchSubmit(w, form) {
  return form.dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
}

(async () => {
  /* --- A. ukryte pole nie blokuje wysyłki pliku (scenariusz RejFile) ----- */
  {
    const { w, calls } = boot(
      '<form id="upload-form">' +
        '<section id="note-editor" hidden><textarea id="hidden-note">treść kurw ukryta</textarea></section>' +
        '<input id="title" type="text" value="raport.pdf">' +
      '</form>'
    );
    const state = { saved: 0 };
    const form = wireSave(w, 'upload-form', state);
    dispatchSubmit(w, form);
    await waitFor('plik zapisany mimo ukrytej notatki', () => state.saved >= 1, 4000);
    assert.ok(
      calls.ruleTexts.every((t) => t.indexOf('ukryta') === -1),
      'ukryta treść nie powinna trafić do bazy: ' + JSON.stringify(calls.ruleTexts));
    console.log('  ✔ ukryte pole nie blokuje zapisu i nie trafia do bazy');
  }

  /* --- B. formularz prywatny zapisuje od razu, bez żadnych zapytań ------ */
  {
    const { w, calls } = boot(
      '<form id="note-form" data-rj-filter-off>' +
        '<textarea id="note-content">moje prywatne kurw notatki</textarea>' +
      '</form>'
    );
    const state = { saved: 0 };
    const form = wireSave(w, 'note-form', state);
    dispatchSubmit(w, form);
    await wait(150);
    assert.equal(state.saved, 1, 'handler aplikacji dostał submit bez kontroli filtra');
    assert.equal(calls.ruleTexts.length, 0, 'prywatna treść nie idzie do bazy');
    assert.equal(calls.ai, 0, 'prywatna treść nie idzie do AI');
    console.log('  ✔ data-rj-filter-off na formularzu = zapis bez kontroli');
  }

  /* --- C. blokada znika od pierwszej poprawianej litery ------------------ */
  {
    const { w } = boot(
      '<form id="f"><textarea id="msg">kurwa hej</textarea></form>',
      { ai: 'BLOKUJ' }
    );
    const field = w.document.getElementById('msg');
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    await waitFor('pole zablokowane przez reguły i AI', () => field.dataset.rjFilter === 'blocked');
    field.value = 'kurwa hej!';
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    assert.equal(field.classList.contains('is-rj-filter-blocked'), false, 'blokada zdjęta od razu przy pisaniu');
    assert.equal(field.dataset.rjFilter, 'dirty', 'status po edycji to dirty, nie blocked');
    console.log('  ✔ poprawianie tekstu zdejmuje blokadę od pierwszej litery');
  }

  /* --- D. wnętrze edytora kodu jest pomijane ----------------------------- */
  {
    const { w, calls } = boot(
      '<div class="CodeMirror"><textarea id="cm">var kurwa = 1;</textarea></div>'
    );
    const field = w.document.getElementById('cm');
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    field.dispatchEvent(new w.Event('blur', { bubbles: true }));
    await wait(700);
    assert.equal(calls.ruleTexts.length, 0, 'kod nie trafia do filtra');
    console.log('  ✔ edytor kodu (.CodeMirror) całkowicie pomijany');
  }

  /* --- E. wiszące AI przy wysyłce nie więzi formularza ------------------- */
  {
    const { w } = boot(
      '<form id="f"><textarea id="msg">słowo kurw w tekście</textarea></form>',
      { ai: () => new Promise(() => {}) /* nigdy się nie rozstrzyga */ }
    );
    const state = { saved: 0 };
    const form = wireSave(w, 'f', state);
    dispatchSubmit(w, form);
    await waitFor('zapis mimo wiszącego AI (budżet 2,5 s)', () => state.saved >= 1, 6000);
    console.log('  ✔ wiszące AI przy wysyłce przepuszcza po budżecie czasu');
  }

  /* --- F. wiszące zapytanie do bazy przy wysyłce nie więzi formularza ---- */
  {
    const { w } = boot(
      '<form id="f"><textarea id="msg">zwykła wiadomość</textarea></form>',
      { rule: () => new Promise(() => {}) /* baza nie odpowiada */ }
    );
    const state = { saved: 0 };
    const form = wireSave(w, 'f', state);
    dispatchSubmit(w, form);
    await waitFor('zapis mimo wiszącej bazy (timeout RPC)', () => state.saved >= 1, 7000);
    console.log('  ✔ wisząca baza przy wysyłce przepuszcza po timeout RPC');
  }

  /* --- G. potwierdzona blokada trzyma zapis; poprawiony tekst przechodzi  */
  {
    const { w } = boot(
      '<form id="f"><textarea id="msg">kurwa, hej</textarea></form>',
      { ai: 'BLOKUJ' }
    );
    const field = w.document.getElementById('msg');
    const state = { saved: 0 };
    const form = wireSave(w, 'f', state);
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    await waitFor('pole potwierdzone jako zablokowane', () => field.dataset.rjFilter === 'blocked');
    dispatchSubmit(w, form);
    await wait(400);
    assert.equal(state.saved, 0, 'zablokowana wiadomość nie wychodzi');
    field.value = 'dzień dobry';
    field.dispatchEvent(new w.Event('input', { bubbles: true }));
    dispatchSubmit(w, form);
    await waitFor('poprawiony tekst zapisany', () => state.saved >= 1, 4000);
    console.log('  ✔ potwierdzona blokada trzyma, poprawiony tekst przechodzi');
  }

  console.log('text-filter-submit: wszystkie sprawdzenia przeszły');
  process.exit(0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
