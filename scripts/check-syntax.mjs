/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Kontrola składni całego JavaScriptu w repozytorium.

   Po co: `rejhub2/package.json` sprawdzał `node --check` na pięciu plikach,
   a w repo jest ich ponad 250. Literówka w `js/*.js` (serwowanym na produkcji
   przez przepisanie z GitHuba) nie wychodziła nigdzie — dopiero użytkownik
   w konsoli przeglądarki.

   Użycie:  node scripts/check-syntax.mjs [--quiet]
   Bez zależności — tylko `node --check` na każdym pliku.
*/

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const quiet = process.argv.includes('--quiet');

/* vendor/ to gotowe biblioteki (pdf-lib, ffmpeg), których nie ruszamy. */
const SKIP_DIRS = new Set(['.git', 'node_modules', 'vendor', 'build', 'dist', 'coverage', '.gradle']);
const EXTENSIONS = new Set(['.js', '.mjs', '.cjs']);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') && entry.name !== '.well-known') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full, out);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

const files = walk(root).sort();
const broken = [];

for (const file of files) {
  /* `node --check` nie zna składni ESM w plikach .js bez "type": "module",
     więc dla plików z `import`/`export` sprawdzamy przez dynamiczny import
     składni — najprościej: uruchamiamy `node --check` z rozszerzeniem .mjs. */
  const source = fs.readFileSync(file, 'utf8');
  const isModule = /^\s*(import|export)\s/m.test(source) && path.extname(file) === '.js';
  const target = isModule ? file + '.mjs' : file;
  if (isModule) fs.writeFileSync(target, source);

  const result = spawnSync(process.execPath, ['--check', target], { encoding: 'utf8' });
  if (isModule) fs.rmSync(target, { force: true });

  if (result.status !== 0) {
    const message = (result.stderr || '').split('\n').find((line) => line.includes('Error')) || 'błąd składni';
    broken.push({ file: path.relative(root, file), message: message.trim() });
  } else if (!quiet) {
    process.stdout.write('.');
  }
}

if (!quiet) process.stdout.write('\n');

if (broken.length) {
  console.log(`\nBŁĄD SKŁADNI w ${broken.length} plikach:`);
  for (const item of broken) {
    console.log(`  ✘ ${item.file}: ${item.message}`);
    console.log(`::error title=Błąd składni::${item.file}: ${item.message}`);
  }
  process.exit(1);
}

console.log(`Składnia OK — ${files.length} plików JS.`);
