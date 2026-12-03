/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Powłoka `hub/` żyje w dwóch kopiach i obie są na produkcji:
     - `hub/`         — GitHub Pages (service worker wstrzykuje ją projektom),
     - `rejhub2/hub/` — wdrożenie Vercela.

   Ten test pilnuje, żeby były identyczne w CAŁOŚCI. Wcześniej sprawdzał to
   `lg2-themes.test.js` tylko dla 6 plików, więc podmiana samego `island.js`
   (cała wyspa) przechodziła bez sygnału.

   Naprawa rozjazdu: `npm run sync:hub`.
*/
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const A = path.join(root, 'hub');
const B = path.join(root, 'rejhub2', 'hub');

function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}

let failures = 0;
const check = (name, fn) => {
  try {
    fn();
    console.log('  ✔ ' + name);
  } catch (error) {
    failures++;
    console.log('  ✘ ' + name + '  [' + error.message + ']');
  }
};

console.log('=== POWŁOKA hub/ — DWIE KOPIE, JEDNA TREŚĆ ===');

const source = listFiles(A);
const target = listFiles(B);

check('obie kopie mają tę samą listę plików', () => {
  assert.deepEqual(source, target, 'różnica plików — uruchom `npm run sync:hub`');
});

check('każdy plik ma identyczną treść', () => {
  const different = [];
  for (const file of source) {
    if (!target.includes(file)) continue;
    if (!fs.readFileSync(path.join(A, file)).equals(fs.readFileSync(path.join(B, file)))) different.push(file);
  }
  assert.deepEqual(different, [], 'różna treść: ' + different.join(', '));
});

check('powłoka nie zgubiła kluczowych plików', () => {
  for (const file of ['island.js', 'island.css', 'loader.js', 'loader.css', 'prime.css', 'prime.js', 'hub-shell.js', 'brand-mark.svg']) {
    assert.ok(source.includes(file), 'brak hub/' + file);
  }
});

check('service worker wstrzykuje wyspę z tego samego katalogu', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /src="\/hub\/island\.js\?v=\d+"/, 'sw.js nie wstrzykuje /hub/island.js — root hub/ nie byłby potrzebny');
});

console.log('\n' + '='.repeat(56));
if (failures) {
  console.log('WYNIK: ' + failures + ' niepowodzeń');
  process.exit(1);
}
console.log('PASS: powłoka hub/ jest spójna w obu katalogach');
