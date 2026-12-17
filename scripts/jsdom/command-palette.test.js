/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '../..');
const source = fs.readFileSync(path.join(root, 'js/shared-topbar.js'), 'utf8');
const markup = '<!doctype html><html lang="pl"><head></head><body>' +
  '<header class="rj-shared-header"><div class="header-right"><a class="rj-home-link" href="/">Dom</a></div></header>' +
  '<main></main></body></html>';

(async function () {
  const dom = new JSDOM(markup, { url: 'https://rejhub.vercel.app/', runScripts: 'outside-only', pretendToBeVisual: true });
  const { window } = dom;
  window.eval(source);
  await new Promise((resolve) => {
    if (window.document.readyState === 'complete') resolve();
    else window.document.addEventListener('DOMContentLoaded', resolve, { once: true });
  });
  await new Promise((resolve) => window.setTimeout(resolve, 0));

  const trigger = window.document.querySelector('.rj-command-trigger');
  const overlay = window.document.querySelector('.rj-command');
  const input = overlay.querySelector('input');
  assert.ok(trigger, 'globalny przycisk wyszukiwania został dodany');
  assert.ok(overlay.hidden, 'paleta jest zamknięta na starcie');

  window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  await new Promise((resolve) => window.setTimeout(resolve, 25));
  assert.equal(overlay.hidden, false, 'Ctrl+K otwiera paletę');
  assert.equal(window.document.activeElement, input, 'otwarcie przenosi fokus do wyszukiwarki');
  assert.ok(window.document.querySelectorAll('.rj-command-result').length >= 15, 'lista zawiera skróty do platformy');

  input.value = 'planer';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  const results = Array.from(window.document.querySelectorAll('.rj-command-result'));
  assert.equal(results.length, 1, 'wyszukiwanie rozumie polskie aliasy');
  assert.match(results[0].textContent, /RejPlanner/);
  assert.equal(input.getAttribute('aria-activedescendant'), results[0].id, 'combobox wskazuje aktywny wynik');
  results[0].focus();
  results[0].dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
  assert.equal(window.document.activeElement, input, 'Tab zawija fokus z końca palety');
  input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }));
  assert.equal(window.document.activeElement, results[0], 'Shift+Tab zawija fokus na koniec palety');

  input.value = 'xyz-nie-istnieje';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.ok(window.document.querySelector('.rj-command-empty'), 'brak wyników ma czytelny komunikat');

  input.value = 'społeczność';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  const communityResults = Array.from(window.document.querySelectorAll('.rj-command-result'));
  assert.ok(communityResults.some(result => /^RejChat/.test(result.textContent)), 'społeczność prowadzi bezpośrednio do RejChatu');
  assert.ok(!communityResults.some(result => /^Społeczność/.test(result.textContent)), 'nie ma osobnego, przestarzałego wpisu społeczności');
  assert.doesNotMatch(communityResults.map(result => result.textContent).join(' '), /Wpisy/, 'nie zapowiada usuniętych wpisów');

  window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(overlay.hidden, true, 'Escape zamyka paletę');
  assert.ok(!window.document.documentElement.classList.contains('rj-command-open'), 'po zamknięciu odblokowuje się przewijanie');

  let assistantOpened = false;
  window.RejIsland = { openAssistant: () => { assistantOpened = true; } };
  trigger.click();
  input.value = 'asystent';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));
  const assistantResult = window.document.querySelector('.rj-command-result');
  assert.match(assistantResult.textContent, /RejAsystent/);
  assistantResult.click();
  assert.equal(assistantOpened, true, 'paleta otwiera asystenta przez API wyspy nawet bez przycisku na stronie');
  assert.equal(overlay.hidden, true, 'uruchomienie asystenta zamyka paletę');

  dom.window.close();
  console.log('✔ command-palette.test.js — wyszukiwanie globalne i obsługa klawiatury');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
