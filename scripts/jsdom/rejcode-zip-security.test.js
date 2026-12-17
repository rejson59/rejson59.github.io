/* ZIP imports must reject bombs, path tricks and oversized archives before adopting them. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

const root = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(root, 'rejhub2/rejcode.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'rejhub2/rejcode-app/rejcode.js'), 'utf8');
const vendor = fs.readFileSync(path.join(root, 'rejhub2/rejcode-vendor/fflate.js'), 'utf8');
const wait = (window) => new Promise((resolve) => window.setTimeout(resolve, 25));

function editorStub(window) {
  window.CodeMirror = { fromTextArea() {
    let value = '';
    const handlers = {};
    return {
      on(name, fn) { handlers[name] = fn; },
      getValue() { return value; },
      setValue(next) { value = next; handlers.change?.(); },
      clearHistory() {}, refresh() {}, setOption() {}, getCursor() { return { line: 0, ch: 0 }; },
      getSearchCursor() { return { findNext: () => false }; }, focus() {}, setSelection() {}, toTextArea() {}
    };
  } };
}

(async () => {
  const dom = new JSDOM(html, { url: 'https://rejhub.vercel.app/rejcode', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, d = w.document;
  editorStub(w);
  w.confirm = () => true;
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.TextDecoder = TextDecoder;
  w.eval(vendor);
  let inflatePushes = 0;
  const inflatePush = w.fflate.Inflate.prototype.push;
  w.fflate.Inflate.prototype.push = function (...args) { inflatePushes++; return inflatePush.call(this, ...args); };
  w.eval(app);
  await wait(w);

  async function importArchive(bytes, name) {
    const input = d.getElementById('zip-input');
    const file = { name, size: bytes.length, arrayBuffer: () => Promise.resolve(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)) };
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    input.dispatchEvent(new w.Event('change', { bubbles: true }));
    await wait(w);
  }
  function forgeDeclaredExpandedSize(bytes, size) {
    const copy = new w.Uint8Array(bytes), view = new w.DataView(copy.buffer);
    let local = false, central = false;
    for (let i = 0; i + 30 < copy.length; i++) {
      const sig = view.getUint32(i, true);
      if (sig === 0x04034b50) { view.setUint32(i + 22, size, true); local = true; }
      if (sig === 0x02014b50) { view.setUint32(i + 24, size, true); central = true; }
    }
    assert.ok(local && central, 'fixture zawiera lokalny i centralny nagłówek ZIP');
    return copy;
  }

  const bomb = w.fflate.zipSync({ 'bomb.txt': new w.Uint8Array(500_000).fill(65) });
  await importArchive(bomb, 'bomb.zip');
  assert.match(d.getElementById('toast').textContent, /współczynnik kompresji|500 KB/i);
  assert.equal(inflatePushes, 0, 'wysoki współczynnik odrzucony przed dekompresją');
  assert.equal(w.localStorage.getItem('rejcode.project.v1'), null, 'odrzucone ZIP nie podmienia projektu');

  const forged = w.fflate.zipSync({ 'forged.txt': new w.Uint8Array(3_000_000).fill(66) });
  await importArchive(forgeDeclaredExpandedSize(forged, 100_000), 'forged.zip');
  assert.match(d.getElementById('toast').textContent, /Rzeczywisty rozmiar/i);
  assert.ok(inflatePushes > 0, 'strumień DEFLATE jest przerywany po przekroczeniu limitu rzeczywistego');
  assert.equal(w.localStorage.getItem('rejcode.project.v1'), null, 'fałszywy rozmiar nie podmienia projektu');

  const beforeTraversal = inflatePushes;
  const traversal = w.fflate.zipSync({ '../escape.txt': w.fflate.strToU8('nie powinno wejść') });
  await importArchive(traversal, 'traversal.zip');
  assert.match(d.getElementById('toast').textContent, /niebezpieczną.*ścieżkę/i);
  assert.equal(inflatePushes, beforeTraversal, 'niebezpieczna ścieżka jest odrzucona przed dekompresją');
  assert.equal(w.localStorage.getItem('rejcode.project.v1'), null, 'ścieżka traversal nie podmienia projektu');

  const valid = w.fflate.zipSync({ 'index.html': w.fflate.strToU8('<h1>bezpieczny projekt</h1>') });
  await importArchive(valid, 'valid.zip');
  const saved = JSON.parse(w.localStorage.getItem('rejcode.project.v1'));
  assert.match(saved.files['index.html'], /bezpieczny projekt/, 'zwykły projekt nadal się importuje');

  console.log('PASS: RejCode ogranicza ZIP-bomby, traversal i zachowuje poprawny import ZIP');
  dom.window.close();
})().catch((error) => { console.error(error); process.exitCode = 1; });
