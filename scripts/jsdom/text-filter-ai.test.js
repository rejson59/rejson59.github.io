/* Druga opinia AI po zablokowaniu regułowym.
   Sprawdzamy, że:
   - reguła blokuje + AI uznaje tekst za normalny → pole zostaje odblokowane,
   - reguła blokuje + AI uznaje "BLOKUJ" → blokada zostaje, notka to potwierdza,
   - reguła blokuje + AI nie odpowiada (sieć/limit) → blokada zostaje (fallback),
   - reguła przepuszcza → AI w ogóle nie jest pytane (zero dodatkowego ruchu),
   - werdykty AI są pamiętane dla identycznego tekstu (jedna zgoda na treść).
   Test nie dotyka sieci — oba fetch-e są zamockowane; sesję społeczności ustawiamy w localStorage. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const SOURCE = fs.readFileSync(path.join(root, 'js/text-filter.js'), 'utf8');
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function boot(options) {
  const dom = new JSDOM(`<!doctype html><html><body>
    <form id="f"><textarea id="msg" placeholder="Wiadomość"></textarea></form>
  </body></html>`, { url: 'https://rejhub.vercel.app/rejchat', runScripts: 'outside-only' });
  const w = dom.window;
  w.localStorage.setItem('rejson_community_session_v1', JSON.stringify({ username: 'Tester', token: 't'.repeat(32) }));
  const calls = { rule: 0, ai: 0 };

  w.fetch = (url, opts) => {
    const u = String(url);
    if (u.indexOf('text_filter_check') !== -1) {
      calls.rule += 1;
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(options.rule || { ok: true, matches: [] })
      });
    }
    if (u.indexOf('functions/v1/rejchat-ai-moderate') !== -1) {
      calls.ai += 1;
      if (typeof options.ai === 'function') return options.ai();
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ verdict: options.ai || 'allow', allowance: options.ai !== 'block', confidence: 0.9 })
      });
    }
    return Promise.reject(new Error('nieznany adres: ' + u));
  };

  w.eval(SOURCE);
  w.document.dispatchEvent(new w.Event('DOMContentLoaded'));
  const field = w.document.getElementById('msg');
  field.value = options.text || 'hej, co tam';
  return { dom, w, calls, field };
}

async function blurAndFlush(w, field) {
  /* Programmatyczna wartość nie wywołuje zdarzenia input — wysyłamy je,
     żeby filtr zaształ `dataset.rjFilterValue` (ścieżka realnego pisania). */
  field.dispatchEvent(new w.Event('input', { bubbles: true }));
  for (let i = 0; i < 40; i++) await wait(25); /* debounce 420 ms + AI */
  field.dispatchEvent(new w.Event('blur', { bubbles: true }));
  for (let i = 0; i < 40; i++) await wait(25);
}

(async () => {
  /* --- 1. reguła blokuje, AI mówi allow → pole odblokowane ------------------ */
  {
    const { w, calls, field } = boot({ rule: { ok: false, matches: ['kurw'] }, ai: 'allow', text: 'ale kurw złożona sprawa' });
    await blurAndFlush(w, field);
    assert.ok(calls.rule >= 1, 'reguła pyta');
    assert.equal(calls.ai, 1, 'AI pytane raz (wynik z cache)');
    assert.equal(field.classList.contains('is-rj-filter-blocked'), false, 'AI uznała za normalne — blokada zdjęta');
    assert.equal(field.dataset.rjFilter, 'ok');
  }

  /* --- 2. reguła blokuje, AI mówi block → blokada zostaje --------------- */
  {
    const { w, calls, field } = boot({ rule: { ok: false, matches: ['kurw'] }, ai: 'block', text: 'kurwa, spierdzielaj stąd' });
    await blurAndFlush(w, field);
    assert.equal(calls.ai, 1);
    assert.equal(field.classList.contains('is-rj-filter-blocked'), true, 'AI potwierdziła — blokada zostaje');
    assert.equal(field.dataset.rjFilter, 'blocked');
    const note = field.parentNode.querySelector('.rj-text-filter-note');
    assert.ok(note && /weryfikator/.test(note.textContent), 'notka potwierdza weryfikację AI');
  }

  /* --- 3. reguła blokuje, AI milczy → blokada zostaje (fallback) --------- */
  {
    const { w, field } = boot({
      rule: { ok: false, matches: ['kurw'] },
      ai: () => Promise.reject(new Error('timeout')),
      text: 'kurwa, znowu to samo'
    });
    await blurAndFlush(w, field);
    assert.equal(field.classList.contains('is-rj-filter-blocked'), true, 'brak werdyktu AI nie zdejmuje blokady');
    assert.equal(field.dataset.rjFilter, 'blocked');
  }

  /* --- 4. reguła przepuszcza → AI nie jest pytane ------------------------- */
  {
    const { w, calls, field } = boot({ rule: { ok: true, matches: [] }, ai: 'block', text: 'dzień dobry wszystkim' });
    await blurAndFlush(w, field);
    assert.equal(calls.ai, 0, 'AI jest pytane tylko po zablokowaniu regułowym');
    assert.equal(field.dataset.rjFilter, 'ok');
  }

  /* --- 5. powtórka tego samego tekstu nie pyta AI ponownie ---------------- */
  {
    const { w, calls, field } = boot({ rule: { ok: false, matches: ['kurw'] }, ai: 'allow', text: 'powtórz kurw dokładnie to samo' });
    await blurAndFlush(w, field);
    field.value = 'inna wiadomość zupełnie'; /* wymusza nowy, nieaktualny tekst */
    field.value = 'powtórz kurw dokładnie to samo';
    await blurAndFlush(w, field);
    assert.equal(calls.ai, 1, 'AI pytane raz dla identycznego tekstu');
    assert.equal(field.dataset.rjFilter, 'ok');
  }

  console.log('text-filter-ai: wszystkie sprawdzenia przeszły');
  process.exit(0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
