/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Lekki lint plików SQL z `supabase/`.

   Nie zastępuje bazy (od tego jest `supabase test db` z pgTAP), ale wyłapuje
   klasę błędów, która w tym projekcie realnie boli i której nie widać bez
   uruchomienia bazy:

   1. `security definer` bez `set search_path` — funkcja działa wtedy z
      search_path wywołującego, więc można podstawić własną tabelę/funkcję
      o tej samej nazwie. To klasyczne podniesienie uprawnień.
   2. Niedomknięte bloki `$$` — plik migracji psuje się dopiero przy
      wklejeniu do bazy.

   Świadomie NIE sprawdzamy tu uprawnień per plik: projekt odbiera je
   hurtowo w `2026-11-17_security_hardening.sql` (pętle po `pg_proc` dla
   `admin_*` i funkcji pomocniczych), więc „brak revoke w tym pliku” byłby
   fałszywym alarmem.

   Użycie:  node scripts/lint-sql.mjs [sciezka...]
*/

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argPaths = process.argv.slice(2);
const files = [];

if (argPaths.length) {
  for (const entry of argPaths) {
    const full = path.isAbsolute(entry) ? entry : path.join(root, entry);
    if (fs.statSync(full).isDirectory()) {
      for (const name of fs.readdirSync(full).sort()) if (name.endsWith('.sql')) files.push(path.join(full, name));
    } else files.push(full);
  }
} else {
  const dir = path.join(root, 'supabase');
  for (const name of fs.readdirSync(dir).sort()) if (name.endsWith('.sql')) files.push(path.join(dir, name));
}

/* Każde `create function` domyka własny znacznik dolara (`$$` albo `$fn$`).
   Bierzemy fragment od `create function` do zamknięcia tego samego znacznika. */
function functionsIn(source) {
  const found = [];
  const re = /create\s+(?:or\s+replace\s+)?function\s+([a-zA-Z0-9_.]+)\s*\(/gi;
  let match;
  while ((match = re.exec(source))) {
    const rest = source.slice(match.index);
    const tagMatch = rest.match(/\bas\s+(\$[a-zA-Z0-9_]*\$)/i);
    let body = rest;
    let closed = false;

    if (tagMatch) {
      const tag = tagMatch[1];
      const end = rest.indexOf(tag, tagMatch.index + tag.length);
      if (end > -1) {
        body = rest.slice(0, end + tag.length);
        closed = true;
      }
    } else {
      const semi = rest.indexOf(';');
      if (semi > -1) {
        body = rest.slice(0, semi + 1);
        closed = true;
      }
    }

    found.push({ name: match[1], body, closed });
  }
  return found;
}

const problems = [];

for (const file of files) {
  const source = fs.readFileSync(file, 'utf8');
  const label = path.relative(root, file);

  const opens = (source.match(/\$\$/g) || []).length;
  if (opens % 2 !== 0) {
    problems.push(`${label}: niedomknięty blok $$ (${opens} znaczników — powinna być parzysta liczba)`);
  }

  for (const fn of functionsIn(source)) {
    if (!fn.closed) problems.push(`${label}: ${fn.name} — brak domknięcia $$;`);
    const definer = /security\s+definer/i.test(fn.body);
    if (definer && !/set\s+search_path/i.test(fn.body)) {
      problems.push(`${label}: ${fn.name} — security definer BEZ set search_path (ryzyko podmiany obiektów)`);
    }
  }
}

if (problems.length) {
  console.log(`Lint SQL: ${problems.length} problem(ów)`);
  for (const problem of problems) {
    console.log('  ✘ ' + problem);
    console.log('::error title=Lint SQL::' + problem);
  }
  process.exit(1);
}

console.log(`Lint SQL OK — ${files.length} plików.`);
