/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.join(__dirname, '../..');
const html = fs.readFileSync(path.join(root, 'rejhub2/aplikacje.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'js/app-directory.js'), 'utf8');
const start = html.indexOf('<section class="rjapp-directory"');
const end = html.indexOf('</section>', start);
assert.ok(start >= 0 && end > start, 'strona aplikacji zawiera katalog');
const dom = new JSDOM('<!doctype html><html lang="pl"><body>' + html.slice(start, end + 10) + '</body></html>', { runScripts: 'outside-only' });
const { window } = dom;

(async function () {
window.eval(script);
await new Promise((resolve) => {
  if (window.document.readyState === 'complete') resolve();
  else window.document.addEventListener('DOMContentLoaded', resolve, { once: true });
});
await new Promise((resolve) => window.setTimeout(resolve, 0));

const input = window.document.getElementById('rjapp-directory-query');
const cards = Array.from(window.document.querySelectorAll('#rjapp-directory-grid [data-app-category]'));
const filters = Array.from(window.document.querySelectorAll('[data-app-filter]'));
const count = window.document.getElementById('rjapp-directory-count');
const empty = window.document.getElementById('rjapp-directory-empty');

assert.equal(cards.length, 12, 'katalog pokazuje wszystkie aplikacje');
assert.match(count.textContent, /^12 aplikacji/);

input.value = 'qr';
input.dispatchEvent(new window.Event('input', { bubbles: true }));
assert.equal(cards.filter((card) => !card.hidden).length, 1, 'wyszukiwarka filtruje po aliasach funkcji');
assert.match(cards.find((card) => !card.hidden).textContent, /RejTools/);

filters.find((button) => button.getAttribute('data-app-filter') === 'fun').click();
assert.equal(cards.filter((card) => !card.hidden).length, 0, 'kategoria łączy się z tekstowym wyszukiwaniem');
assert.equal(empty.hidden, false, 'brak wyników jest widoczny');

input.value = '';
input.dispatchEvent(new window.Event('input', { bubbles: true }));
assert.equal(cards.filter((card) => !card.hidden).length, 3, 'filtr rozrywki pokazuje właściwe karty');
assert.equal(filters.find((button) => button.getAttribute('data-app-filter') === 'fun').getAttribute('aria-pressed'), 'true');

window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: '/', bubbles: true }));
assert.equal(window.document.activeElement, input, 'klawisz / przenosi fokus do wyszukiwarki');
input.value = 'muzyka';
input.dispatchEvent(new window.Event('input', { bubbles: true }));
window.document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
assert.equal(input.value, '', 'Escape czyści aktywne wyszukiwanie');
assert.equal(cards.filter((card) => !card.hidden).length, 3);

console.log('✔ app-directory.test.js — filtry katalogu, aliasy i skróty');
dom.window.close();
})().catch((error) => { console.error(error); process.exitCode = 1; });
