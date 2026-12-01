/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Powłoka (`hub/`) istnieje w dwóch miejscach i tak musi zostać:

     hub/          ← serwowana przez GitHub Pages. Service worker `sw.js`
                     wstrzykuje `/hub/island.js` do samodzielnych projektów
                     w podkatalogach, więc ta kopia jest na produkcji żywa.
     rejhub2/hub/  ← katalog wdrożenia Vercela (Root Directory = rejhub2/).

   Wcześniej o zgodności pilnował tylko jeden test i tylko dla 6 plików —
   reszta (m.in. `island.js`, czyli cała wyspa) mogła się rozjechać bez
   żadnego sygnału.

   Użycie:
     node scripts/sync-hub.mjs           # skopiuj hub/ → rejhub2/hub/
     node scripts/sync-hub.mjs --check    # tylko sprawdź (kod wyjścia 1 = różnice)
*/

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(root, 'hub');
const TARGET = path.join(root, 'rejhub2', 'hub');
const check = process.argv.includes('--check');

function listFiles(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else out.push(path.relative(base, full));
  }
  return out.sort();
}

if (!fs.existsSync(SOURCE) || !fs.existsSync(TARGET)) {
  console.error('Brak katalogu hub/ albo rejhub2/hub/ — nie ma czego synchronizować.');
  process.exit(1);
}

const sourceFiles = listFiles(SOURCE);
const targetFiles = listFiles(TARGET);
const problems = [];

for (const file of sourceFiles) {
  const from = path.join(SOURCE, file);
  const to = path.join(TARGET, file);
  if (!fs.existsSync(to)) {
    problems.push({ file, reason: 'brak w rejhub2/hub/' });
    continue;
  }
  if (!fs.readFileSync(from).equals(fs.readFileSync(to))) {
    problems.push({ file, reason: 'różna treść' });
  }
}

for (const file of targetFiles) {
  if (!sourceFiles.includes(file)) problems.push({ file, reason: 'jest tylko w rejhub2/hub/' });
}

if (check) {
  if (!problems.length) {
    console.log(`Powłoka hub/: ${sourceFiles.length} plików — obie kopie identyczne.`);
    process.exit(0);
  }
  console.log(`Powłoka hub/ się rozjechała (${problems.length} plików):`);
  for (const item of problems) {
    console.log(`  ✘ hub/${item.file} — ${item.reason}`);
    console.log(`::error title=Powłoka hub/::hub/${item.file} — ${item.reason}`);
  }
  console.log('\nNapraw: `npm run sync:hub` (albo przenieś poprawkę do hub/ i uruchom jeszcze raz).');
  process.exit(1);
}

if (!problems.length) {
  console.log('Nic do zrobienia — obie kopie są już identyczne.');
  process.exit(0);
}

for (const item of problems) {
  const from = path.join(SOURCE, item.file);
  const to = path.join(TARGET, item.file);
  if (fs.existsSync(from)) {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    console.log(`skopiowano hub/${item.file} → rejhub2/hub/${item.file}`);
  } else {
    fs.rmSync(to, { force: true });
    console.log(`usunięto rejhub2/hub/${item.file} (nie ma go w hub/)`);
  }
}

console.log(`Gotowe — ${problems.length} plików zsynchronizowanych.`);
