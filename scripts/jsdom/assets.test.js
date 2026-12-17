/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Spójność zasobów (po rebuildzie REJ//ONE):
   1. każdy `url(...)` w arkuszach CSS wskazuje plik, który ISTNIEJE,
      a pliki z `/hub/` są identyczne w obu katalogach (Vercela nie ma
      dostępu do rootu GitHub Pages — serwuje rejhub2/),
   2. żaden arkusz nie odwołuje się do tapet usuniętych z powłoki
      (wszystkie `wallpaper-*` poza `wallpaper-deep.jpg` zniknęły),
   3. strony nadal mają co najmniej 25 plików HTML — powłoka się kurczy
      tylko świadomie. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const pages = fs.readdirSync(path.join(root, 'rejhub2'))
  .filter((n) => n.endsWith('.html')).map((n) => 'rejhub2/' + n);
assert.ok(pages.length >= 25, 'liczba stron RejHuba się zmniejszyła: ' + pages.length);

/* ---------- 1. każdy url() w CSS istnieje ---------- */
const cssy = [];
for (const dir of ['hub', 'css']) {
  for (const f of fs.readdirSync(path.join(root, dir))) {
    if (f.endsWith('.css')) cssy.push(path.join(dir, f));
  }
}
const braki = [];
for (const rel of cssy) {
  const src = read(rel);
  for (const m of src.matchAll(/url\(\s*["']?(\/[^"')]+)["']?\s*\)/g)) {
    let url = m[1];
    if (url.startsWith('//') || url.startsWith('/api/')) continue;
    if (/\.(svg|png|jpg|jpeg|webp|avif|woff2?|ttf)$/i.test(url)) {
      const clean = url.split('?')[0].replace(/^\//, '');
      if (!fs.existsSync(path.join(root, clean))) braki.push(`${rel} → ${url} (brak w root)`);
    }
  }
}
assert.deepEqual(braki, [], 'arkusze wskazują pliki, których nie ma:\n' + braki.join('\n'));

/* Pliki z /hub/ muszą być w obu katalogach (Vercel serwuje rejhub2/). */
const hubAssety = new Set();
for (const rel of cssy) {
  for (const m of read(rel).matchAll(/url\(\s*["']?(\/hub\/[^"')]+)["']?\s*\)/g)) {
    hubAssety.add(m[1].split('?')[0].replace(/^\//, ''));
  }
}
for (const a of hubAssety) {
  assert.ok(fs.existsSync(path.join(root, a)), `${a}: brak na GitHub Pages`);
  assert.ok(fs.existsSync(path.join(root, 'rejhub2', a)), `${a}: brak na Vercelu (404)`);
  assert.equal(fs.readFileSync(path.join(root, a)).toString('base64'),
    fs.readFileSync(path.join(root, 'rejhub2', a)).toString('base64'),
    `${a}: kopie w obu katalogach się różnią`);
}

/* ---------- 2. usunięte tapety nie wracają ---------- */
const bannedWallpapers = ['wallpaper.webp', 'wallpaper-1280.webp', 'wallpaper-2560.webp',
  'wallpaper-glass.webp', 'wallpaper-glass-light.webp', 'wallpaper-glass-v3.jpg',
  'wallpaper-liquid.jpg', 'wallpaper-mobile.webp', 'wallpaper-portrait.webp'];
for (const rel of cssy) {
  const src = read(rel);
  for (const name of bannedWallpapers) {
    assert.ok(!src.includes(name), `${rel}: odwołanie do usuniętej tapety ${name}`);
  }
}
for (const rel of pages.concat(['sw.js', 'rejhub2/push-sw.js'])) {
  const src = read(rel);
  for (const name of bannedWallpapers) {
    assert.ok(!src.includes(name), `${rel}: precache/odnośnik do usuniętej tapety ${name}`);
  }
}

/* ---------- 3. żadna strona nie ładuje arkusza spoza repo ---------- */
/* `eksperymenty/` to odizolowane prototypy z własnym build/test toolingiem
   (np. wspolne-konto serwuje zbudowany public/app.js przez własny serwer) —
   ich zasoby sprawdzają ich własne testy, nie powłoka Pages/Vercel. */
/* `koordynator/paczki/**` to archiwalne paczki projektów (źródła do pobrania,
   nie statyczne strony tego repo). */
const files = execSync('git ls-files', { cwd: root, encoding: 'utf8' }).trim().split('\n')
  .filter((rel) => !rel.startsWith('eksperymenty/') && !rel.startsWith('koordynator/'));
for (const rel of files) {
  if (!rel.endsWith('.html')) continue;
  if (rel === 'rejhub2/studio-source/propozycje.html') continue; /* źródło sekcji studia — nie jest samodzielną stroną (README) */
  const src = read(rel);
  /* Kolejność arkuszy: prime.css (jeśli podpięty) musi być PIERWSZYM lokalnym
     arkuszem w <head> — baza REJ//ONE dla całego serwisu. */
  const noBody = src.replace(/<body[\s\S]*?<\/body>/g, '<body></body>');
  const hrefs = Array.from(noBody.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*?href="([^"]+)"/g))
    .map((m) => m[1])
    .concat(Array.from(noBody.matchAll(/<link\b[^>]*?href="([^"]+)"[^>]*?rel="stylesheet"/g)).map((m) => m[1]))
    /* duplikaty przy atrybutach w odwrotnej kolejności — wyczyść powtórzenia */
    .filter((h, i, a) => a.indexOf(h) === i);
  const primeIdx = hrefs.findIndex((h) => h.startsWith('/hub/prime.css'));
  if (primeIdx !== -1) {
    const before = hrefs.slice(0, primeIdx).filter((h) => !/^https?:\/\//.test(h));
    assert.deepEqual(before, [],
      rel + ': lokalne arkusze przed prime.css łamią bazową kaskadę: ' + before.join(', '));
  }
  for (const m of src.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)) {
    const href = m[1];
    if (/^https?:\/\//.test(href)) continue; /* CDN (Google Fonts) — świadomy wyjątek */
    const clean = href.split('?')[0];
    const targets = clean.startsWith('/') ? [path.join(root, clean), path.join(root, 'rejhub2', clean)] : [path.join(root, path.dirname(rel), clean)];
    assert.ok(targets.some((target) => fs.existsSync(target)), `${rel}: ładuje nieistniejący arkusz ${href}`);
  }
  for (const m of src.matchAll(/<script[^>]*src="([^"]+)"/g)) {
    const srcAttr = m[1];
    if (/^https?:\/\//.test(srcAttr)) continue;
    const clean = srcAttr.split('?')[0];
    const targets = clean.startsWith('/') ? [path.join(root, clean), path.join(root, 'rejhub2', clean)] : [path.join(root, path.dirname(rel), clean)];
    assert.ok(targets.some((target) => fs.existsSync(target)), `${rel}: ładuje nieistniejący skrypt ${srcAttr}`);
  }
}

console.log('PASS: zasoby istnieją, kopie hub/ identyczne, usunięte tapety nie wracają');
