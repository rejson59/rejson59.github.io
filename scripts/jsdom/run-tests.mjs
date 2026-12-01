/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Jeden runner testów jsdom.

   Wcześniej `npm test` był łańcuchem `&&` z 86 nazwami plików:
     - padał pierwszy plik i reszta się nie uruchamiała,
     - nowy test trzeba było dopisać ręcznie (i zapomnieć było łatwo),
     - CI musiało parsować ten łańcuch, żeby zebrać wszystkie błędy.

   Teraz: bierzemy wszystkie `*.test.js` z tego katalogu, uruchamiamy każdy
   osobno i zbieramy WSZYSTKIE niepowodzenia.

   Użycie:
     node run-tests.mjs                 # wszystko
     node run-tests.mjs rejchat login    # tylko pliki, których nazwa pasuje
     node run-tests.mjs --list           # co by się uruchomiło
     node run-tests.mjs --bail           # zatrzymaj się na pierwszym błędzie

   Sekcje E2E (prawdziwa strona z serwera) wymagają serwera podglądu:
     python3 scripts/preview-server.py 8000 &
   Bez niego testy wypisują „pominięte” i przechodzą dalej.
*/

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const bail = args.includes('--bail');
const list = args.includes('--list');
const filters = args.filter((arg) => !arg.startsWith('--'));

const files = fs
  .readdirSync(here)
  .filter((name) => name.endsWith('.test.js'))
  .filter((name) => (filters.length ? filters.some((f) => name.includes(f)) : true))
  .sort();

if (!files.length) {
  console.error('Nie ma plików testowych pasujących do: ' + (filters.join(', ') || '(wszystkie)'));
  process.exit(1);
}

if (list) {
  files.forEach((file) => console.log(file));
  process.exit(0);
}

const started = Date.now();
const failed = [];
const missing = [];

/* Wynik każdego pliku trzymamy też na dysku: w CI log bywa ucięty, a wtedy
   nie wiadomo, która asercja padła. `test-output/summary.txt` ląduje
   w podsumowaniu joba (i w komentarzu PR), więc nie trzeba otwierać logu. */
const outDir = path.join(here, 'test-output');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

function ogon(tekst, linii = 40) {
  const czyste = String(tekst || '').split('\n').filter((l) => l.trim());
  return czyste.slice(-linii).join('\n');
}

console.log(`Testy jsdom: ${files.length} plików\n`);

for (const file of files) {
  const begin = Date.now();
  const result = spawnSync(process.execPath, [file], { cwd: here, encoding: 'utf8' });
  const ms = Date.now() - begin;
  const wyjscie = (result.stdout || '') + (result.stderr || '');

  /* Ten sam tekst, który wcześniej leciał na żywo — teraz dodatkowo zapisany. */
  if (wyjscie) process.stdout.write(wyjscie);

  if (result.error && result.error.code === 'ENOENT') missing.push(file);
  if (result.status !== 0) {
    fs.writeFileSync(path.join(outDir, file.replace(/\.js$/, '') + '.log'), wyjscie, 'utf8');
    failed.push({ file, ms, status: result.status, wyjscie });
  } else {
    console.log(`   ↑ ${file} — OK (${ms} ms)\n`);
  }
  if (bail && failed.length) break;
}

const total = ((Date.now() - started) / 1000).toFixed(1);
console.log('='.repeat(60));

if (missing.length) {
  console.log('Brak plików: ' + missing.join(', '));
}

if (failed.length) {
  console.log(`PADŁO ${failed.length} z ${files.length} plików (${total} s):`);
  for (const item of failed) {
    console.log(`  ✘ ${item.file}  [kod ${item.status === null ? 'sygnał' : item.status}]`);
  }
  /* Adnotacje widoczne w podsumowaniu GitHub Actions. */
  for (const item of failed) console.log(`::error title=Test nie przeszedł::${item.file}`);

  const podsumowanie = [
    `### Testy nie przeszły — ${failed.length} z ${files.length} plików (${total} s)`,
    '',
    ...failed.map((item) => `**${item.file}**\n\n\`\`\`\n${ogon(item.wyjscie)}\n\`\`\``)
  ].join('\n\n');
  fs.writeFileSync(path.join(outDir, 'summary.txt'), podsumowanie, 'utf8');
  console.log(`\nSzczegóły: scripts/jsdom/test-output/summary.txt`);
  process.exit(1);
}

console.log(`WSZYSTKIE ${files.length} PLIKÓW OK (${total} s)`);
