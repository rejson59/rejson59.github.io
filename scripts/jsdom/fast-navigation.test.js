/* Native navigation and immediate first paint: regression coverage. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  const dom = new JSDOM('<!doctype html><html class="rj-booting"><head></head><body>' +
    '<div id="rj-page-loader"></div><main><h1>Widok</h1><div class="card">Treść</div></main>' +
    '<a id="next" href="/rejplanner">Dalej</a></body></html>', {
      url: 'https://rejhub.vercel.app/', runScripts: 'outside-only', pretendToBeVisual: true
    });
  const w = dom.window;
  let entranceAnimations = 0;
  w.Element.prototype.animate = function () { entranceAnimations += 1; return { cancel() {} }; };

  /* Real HTML can load page-reveal before the deferred common loader. */
  w.eval(read('js/page-reveal.js'));
  w.eval(read('rejhub2/hub/loader.js'));
  await wait(20);
  const rootEl = w.document.documentElement;
  const overlay = w.document.getElementById('rj-page-loader');
  assert(rootEl.classList.contains('rj-fast-boot'), 'fast-boot flag is shared with page reveal');
  assert(!rootEl.classList.contains('rj-booting'), 'content is exposed without waiting for window.load');
  assert.equal(overlay.style.display, 'none', 'overlay is removed from rendering immediately');
  assert.equal(entranceAnimations, 0, 'expensive page entrance animation is skipped');

  const link = w.document.getElementById('next');
  let defaultPreventedAtBubble = null;
  w.document.addEventListener('click', event => {
    defaultPreventedAtBubble = event.defaultPrevented;
    event.preventDefault(); // keep jsdom from trying to navigate
  });
  link.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  assert.equal(defaultPreventedAtBubble, false, 'loader does not intercept native same-origin links');
  assert.equal(overlay.style.display, 'none', 'click does not flash the page loader');

  const legacy = read('js/loader.js');
  assert(!/setTimeout\(function \(\) \{\s*location\.href/.test(legacy), 'legacy loader does not delay location changes');
  assert(!/@view-transition|::view-transition/.test(read('css/platform-navigation.css')), 'no document-level transition animation');
  dom.window.close();
  console.log('✔ fast-navigation.test.js — immediate content, no route overlay, no view-transition, native links');
})().catch(error => { console.error(error); process.exitCode = 1; });
