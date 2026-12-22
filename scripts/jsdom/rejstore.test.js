/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const html = read('rejhub2/rejstore.html');
const script = read('js/rejstore.js');
const apps = JSON.parse(read('rejhub2/data/rejstore-apps.json'));
const repositories = JSON.parse(read('rejhub2/data/rejstore-repositories.json'));

(async () => {
  assert.match(html, /<title>RejStore/);
  assert.match(html, /href="\/rejstore"/);
  assert.equal(apps.apps.length, 11, 'katalog zawiera wszystkie główne aplikacje RejHuba');
  assert.equal(repositories.repos.length, 53, 'snapshot obejmuje wszystkie publiczne repozytoria bez forków');
  assert.ok(repositories.repos.every((repo) => repo.url.startsWith('https://github.com/rejson59/')));
  assert.ok(repositories.repos.every((repo) => !repo.latestRelease || repo.latestRelease.publishedAt.slice(0, 10) <= repositories.snapshotDate), 'snapshot nie przypisuje przyszłych wydań');
  assert.match(read('rejhub2/sitemap.xml'), /https:\/\/rejhub\.vercel\.app\/rejstore/);

  const dom = new JSDOM(html, {
    url: 'https://rejhub.vercel.app/rejstore',
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  const w = dom.window;
  const d = w.document;
  w.fetch = async (url) => ({
    ok: true,
    json: async () => String(url).endsWith('rejstore-apps.json') ? apps : repositories
  });
  w.eval(script);
  await new Promise((resolve, reject) => {
    const started = Date.now();
    const wait = () => {
      if (d.querySelectorAll('.rejstore-card').length === apps.apps.length + repositories.repos.length) return resolve();
      if (Date.now() - started > 1500) return reject(new Error('katalog nie wczytał danych: ' + d.getElementById('rejstore-status').textContent));
      w.setTimeout(wait, 10);
    };
    wait();
  });

  const cards = () => Array.from(d.querySelectorAll('.rejstore-card'));
  assert.equal(cards().length, 64, 'łączymy aplikacje web i wszystkie repozytoria');
  assert.equal(d.getElementById('rejstore-total').textContent, '64');
  assert.equal(d.getElementById('rejstore-repo-total').textContent, '53');
  assert.equal(d.getElementById('rejstore-build-total').textContent, '7', 'liczymy projekty z prawdziwymi plikami instalacyjnymi');
  assert.ok(d.querySelector('.rejstore-download[href*="RejHub.apk"]'), 'RejHub APK ma bezpośredni link z wydania');
  assert.ok(d.querySelector('.rejstore-download[href$="FocusIt.exe"]'), 'program Windows ma bezpośredni link do EXE');
  assert.ok(!d.querySelector('.rejstore-download[href$="SHA256SUMS.txt"]'), 'sumy kontrolne nie udają instalatorów');
  assert.ok(d.querySelector('.rejstore-card[data-category="games"] h2'), 'katalog rozpoznaje gry');
  assert.match(d.getElementById('rejstore-status').textContent, /53 publicznych repozytoriów/);
  assert.equal(d.getElementById('rejstore-grid').getAttribute('aria-busy'), 'false');

  const categoryGames = d.querySelector('[data-store-category="games"]');
  categoryGames.click();
  assert.ok(cards().filter((card) => !card.hidden).length > 0 && cards().filter((card) => !card.hidden).length < 64);
  const query = d.getElementById('rejstore-query');
  query.value = 'FreshBlox';
  query.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(cards().filter((card) => !card.hidden).length, 1, 'wyszukiwarka łączy się z kategorią');
  assert.match(cards().find((card) => !card.hidden).textContent, /FreshBlox/);

  d.querySelector('[data-store-category="all"]').click();
  query.value = '';
  query.dispatchEvent(new w.Event('input', { bubbles: true }));
  d.querySelector('[data-store-platform="windows"]').click();
  const windowsCards = cards().filter((card) => !card.hidden);
  assert.ok(windowsCards.length >= 4, 'filtr Windows pokazuje projekty z wydaniem EXE lub Windows');
  assert.ok(windowsCards.every((card) => card.getAttribute('data-platforms').split(/\s+/).includes('windows')));
  query.value = 'ultron';
  query.dispatchEvent(new w.Event('input', { bubbles: true }));
  assert.equal(cards().filter((card) => !card.hidden).length, 1);
  assert.match(cards().find((card) => !card.hidden).textContent, /ultron/i);

  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: '/', bubbles: true }));
  assert.equal(d.activeElement, query, 'ukośnik skupia wyszukiwarkę');
  d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(query.value, '', 'Escape czyści wyszukiwanie');
  assert.equal(cards().filter((card) => !card.hidden).length, windowsCards.length, 'Escape zachowuje wybrany filtr platformy');

  console.log('✔ rejstore.test.js — wszystkie repozytoria, aplikacje, wydania i filtry działają');
  dom.window.close();
})().catch((error) => {
  console.error('✘ rejstore.test.js:', error && error.message);
  process.exitCode = 1;
});
