/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Testy ZACHOWANIA `rejhub2/api/session.js` (brama logowania do panelu).

   Wcześniej jedyny test „sprawdzał” ten plik wyrażeniami regularnymi na
   źródle — czyli przechodził nawet wtedy, gdy funkcja była kompletnie
   zepsuta (np. gdyby każdy DELETE zwracał 200 z cudzej domeny).
   Tutaj handler jest naprawdę wywoływany: podstawiamy `fetch` do Supabase
   i patrzymy na statusy, nagłówki oraz ciasteczka.

   Uruchomienie: cd scripts/jsdom && node api-session.test.js
*/
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '../..');

let failures = 0;
const check = async (name, fn) => {
  try {
    await fn();
    console.log('  ✔ ' + name);
  } catch (error) {
    failures++;
    console.log('  ✘ ' + name + '  [' + error.message + ']');
  }
};

/* ---------- atrapa odpowiedzi Vercela ---------- */
function makeResponse() {
  const response = {
    statusCode: 0,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[String(name).toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
    end(body) {
      if (body !== undefined) this.body = body;
      return this;
    }
  };
  return response;
}

function makeRequest({ method = 'POST', headers = {}, body = {}, socket = {} } = {}) {
  return { method, headers, body, socket };
}

function cookieList(response) {
  const raw = response.headers['set-cookie'];
  if (!raw) return [];
  return Array.isArray(raw) ? raw : [raw];
}

function cookieNamed(response, name) {
  return cookieList(response).find((cookie) => cookie.startsWith(name + '='));
}

/* ---------- atrapa Supabase ---------- */
const calls = [];
let tokenStatus = 200;
let adminStatus = 200;
let adminValue = true;
let gateReply = null; // { status, body }
let gateCalls = 0;

function installFetch() {
  global.fetch = async (url, options = {}) => {
    const target = String(url);
    calls.push({ url: target, body: options.body, method: options.method, headers: options.headers });
    if (target.includes('/auth/v1/token')) {
      if (tokenStatus !== 200) {
        return { ok: false, status: tokenStatus, json: async () => ({ error: 'invalid' }) };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          access_token: 'access-' + Math.random().toString(16).slice(2),
          refresh_token: 'refresh-token',
          expires_in: 3600,
          user: { id: 'user-1', email: 'admin@example.com' }
        })
      };
    }
    if (target.includes('/rest/v1/rpc/is_widget_admin')) {
      return { ok: adminStatus === 200, status: adminStatus, json: async () => adminValue };
    }
    if (target.includes('/rest/v1/rpc/admin_login_gate')) {
      gateCalls++;
      if (!gateReply) return { ok: false, status: 404, json: async () => ({}) };
      return { ok: gateReply.status === 200, status: gateReply.status, json: async () => gateReply.body };
    }
    throw new Error('nieoczekiwane żądanie w teście: ' + target);
  };
}

function clearEnv() {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.REJHUB_SESSION_SECRET;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
}

function configure() {
  process.env.SUPABASE_URL = 'https://example.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'anon-key';
  process.env.REJHUB_SESSION_SECRET = 'test-secret';
}

(async () => {
  const handler = (await import(pathToFileURL(path.join(root, 'rejhub2/api/session.js')).href)).default;
  installFetch();

  console.log('\n=== A. WYLOGOWANIE (DELETE) ===');

  await check('DELETE z obcej domeny jest odrzucany bez ruszania ciasteczka', async () => {
    clearEnv();
    const response = makeResponse();
    await handler(makeRequest({
      method: 'DELETE',
      headers: { origin: 'https://evil.example', host: 'rejhub.vercel.app' }
    }), response);
    assert.equal(response.statusCode, 403);
    assert.equal(response.body.error, 'forbidden_origin');
    assert.equal(cookieList(response).length, 0, 'nie wolno czyścić sesji na żądanie z obcej domeny');
  });

  await check('DELETE z własnej domeny czyści oba ciasteczka (Max-Age=0)', async () => {
    const response = makeResponse();
    await handler(makeRequest({
      method: 'DELETE',
      headers: { origin: 'https://rejhub.vercel.app', host: 'rejhub.vercel.app' }
    }), response);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.ok, true);
    const session = cookieNamed(response, 'rejhub_admin');
    const hint = cookieNamed(response, 'rejhub_admin_hint');
    assert.ok(session, 'brak czyszczenia ciasteczka sesji');
    assert.match(session, /Max-Age=0/);
    assert.match(session, /HttpOnly/);
    assert.ok(hint, 'brak czyszczenia ciasteczka-podpowiedzi');
    assert.match(hint, /Max-Age=0/);
    assert.equal(response.headers['cache-control'], 'no-store');
  });

  await check('DELETE bez Origin (np. curl) też zamyka sesję', async () => {
    const response = makeResponse();
    await handler(makeRequest({ method: 'DELETE', headers: { host: 'rejhub.vercel.app' } }), response);
    assert.equal(response.statusCode, 200);
    assert.ok(cookieNamed(response, 'rejhub_admin'));
  });

  console.log('\n=== B. METODA I KONFIGURACJA ===');

  await check('GET zwraca 405 z listą dozwolonych metod', async () => {
    const response = makeResponse();
    await handler(makeRequest({ method: 'GET' }), response);
    assert.equal(response.statusCode, 405);
    assert.equal(response.headers.allow, 'POST, DELETE');
    assert.equal(response.body.error, 'method_not_allowed');
  });

  await check('brak zmiennych środowiskowych to 503, nie 500', async () => {
    clearEnv();
    const response = makeResponse();
    await handler(makeRequest({ body: { email: 'a@b.pl', password: 'x' } }), response);
    assert.equal(response.statusCode, 503);
    assert.equal(response.body.error, 'not_configured');
  });

  await check('puste dane logowania to 400 bez pytania Supabase', async () => {
    configure();
    const before = calls.length;
    const response = makeResponse();
    await handler(makeRequest({ body: { email: '', password: '' } }), response);
    assert.equal(response.statusCode, 400);
    assert.equal(response.body.error, 'missing_credentials');
    assert.equal(calls.length, before, 'niepotrzebne żądanie do Supabase');
  });

  await check('POST z obcej domeny to 403 (CSRF)', async () => {
    configure();
    const response = makeResponse();
    await handler(makeRequest({
      headers: { origin: 'https://evil.example', host: 'rejhub.vercel.app' },
      body: { email: 'a@b.pl', password: 'x' }
    }), response);
    assert.equal(response.statusCode, 403);
  });

  console.log('\n=== C. LOGOWANIE ===');

  await check('błędne hasło to 401 invalid_credentials', async () => {
    configure();
    tokenStatus = 400;
    const response = makeResponse();
    await handler(makeRequest({
      headers: { 'x-real-ip': '10.0.0.1' },
      body: { email: 'admin@example.com', password: 'zle' }
    }), response);
    tokenStatus = 200;
    assert.equal(response.statusCode, 401);
    assert.equal(response.body.error, 'invalid_credentials');
    assert.equal(cookieList(response).length, 0);
  });

  await check('poprawne dane: ciasteczko HttpOnly/Secure/SameSite + tokeny sesji', async () => {
    configure();
    const response = makeResponse();
    await handler(makeRequest({
      headers: { 'x-real-ip': '10.0.0.2' },
      body: { email: 'admin@example.com', password: 'dobre' }
    }), response);
    assert.equal(response.statusCode, 200);
    assert.equal(response.body.ok, true);
    assert.ok(response.body.session.access_token, 'brak tokenu dla panelu');
    const session = cookieNamed(response, 'rejhub_admin');
    assert.ok(session);
    assert.match(session, /HttpOnly/);
    assert.match(session, /Secure/);
    assert.match(session, /SameSite=Lax/);
    assert.match(session, /Path=\//);
    assert.doesNotMatch(session, /dobre/, 'hasło nie może trafić do ciasteczka');
    assert.doesNotMatch(JSON.stringify(response.body), /dobre/);
    assert.equal(cookieNamed(response, 'rejhub_admin_hint').includes('=1'), true);
  });

  await check('konto bez uprawnień admina to 403 bez ciasteczka', async () => {
    configure();
    adminValue = false;
    const response = makeResponse();
    await handler(makeRequest({
      headers: { 'x-real-ip': '10.0.0.3' },
      body: { email: 'user@example.com', password: 'dobre' }
    }), response);
    adminValue = true;
    assert.equal(response.statusCode, 403);
    assert.equal(response.body.error, 'forbidden');
    assert.equal(cookieList(response).length, 0);
  });

  await check('awaria Supabase Auth to 502, nie 500 z wyciekiem błędu', async () => {
    configure();
    const original = global.fetch;
    global.fetch = async () => { throw new Error('boom (sekret)'); };
    const response = makeResponse();
    await handler(makeRequest({
      headers: { 'x-real-ip': '10.0.0.4' },
      body: { email: 'a@b.pl', password: 'x' }
    }), response);
    global.fetch = original;
    assert.equal(response.statusCode, 502);
    assert.equal(response.body.error, 'upstream_unavailable');
    assert.doesNotMatch(JSON.stringify(response.body), /sekret/);
  });

  console.log('\n=== D. LIMIT PRÓB ===');

  await check('10 nieudanych prób blokuje 11. (429 + Retry-After)', async () => {
    configure();
    tokenStatus = 400;
    const headers = { 'x-real-ip': '10.9.9.9' };
    for (let i = 0; i < 10; i++) {
      const response = makeResponse();
      await handler(makeRequest({ headers, body: { email: 'a@b.pl', password: 'zle' } }), response);
      assert.equal(response.statusCode, 401, 'próba ' + (i + 1) + ' powinna dać 401');
    }
    const blocked = makeResponse();
    await handler(makeRequest({ headers, body: { email: 'a@b.pl', password: 'zle' } }), blocked);
    tokenStatus = 200;
    assert.equal(blocked.statusCode, 429);
    assert.equal(blocked.body.error, 'too_many_attempts');
    assert.ok(Number(blocked.headers['retry-after']) > 0);
  });

  await check('podszycie w pierwszym członie X-Forwarded-For nie omija limitu', async () => {
    configure();
    tokenStatus = 400;
    /* Klient dokleja własny adres na POCZĄTKU listy; prawdziwy adres
       (dokładany przez bramę) jest na końcu i tylko on się liczy. */
    for (let i = 0; i < 10; i++) {
      const response = makeResponse();
      await handler(makeRequest({
        headers: { 'x-forwarded-for': '1.2.3.' + i + ', 203.0.113.7' },
        body: { email: 'a@b.pl', password: 'zle' }
      }), response);
      assert.equal(response.statusCode, 401);
    }
    const blocked = makeResponse();
    await handler(makeRequest({
      headers: { 'x-forwarded-for': '9.8.7.6, 203.0.113.7' },
      body: { email: 'a@b.pl', password: 'zle' }
    }), blocked);
    tokenStatus = 200;
    assert.equal(blocked.statusCode, 429, 'limit musi liczyć prawdziwy (ostatni) adres z XFF');
  });

  await check('inny prawdziwy adres nie dziedziczy blokady', async () => {
    configure();
    tokenStatus = 400;
    const response = makeResponse();
    await handler(makeRequest({
      headers: { 'x-forwarded-for': '6.6.6.6, 198.51.100.9' },
      body: { email: 'a@b.pl', password: 'zle' }
    }), response);
    tokenStatus = 200;
    assert.equal(response.statusCode, 401);
  });

  await check('x-real-ip ma pierwszeństwo przed X-Forwarded-For', async () => {
    configure();
    tokenStatus = 400;
    /* 11 prób z jednym x-real-ip, ale za każdym razem innym XFF —
       jeśli kod wierzyłby XFF, blokada by nie zadziałała. */
    for (let i = 0; i < 10; i++) {
      const response = makeResponse();
      await handler(makeRequest({
        headers: { 'x-real-ip': '192.0.2.44', 'x-forwarded-for': '10.1.1.' + i },
        body: { email: 'a@b.pl', password: 'zle' }
      }), response);
      assert.equal(response.statusCode, 401);
    }
    const blocked = makeResponse();
    await handler(makeRequest({
      headers: { 'x-real-ip': '192.0.2.44', 'x-forwarded-for': '10.1.1.200' },
      body: { email: 'a@b.pl', password: 'zle' }
    }), blocked);
    tokenStatus = 200;
    assert.equal(blocked.statusCode, 429);
  });

  console.log('\n=== E. TRWAŁY LICZNIK W BAZIE ===');

  await check('blokada z bazy (RPC) działa nawet dla świeżego adresu', async () => {
    configure();
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
    gateReply = { status: 200, body: { ok: true, blocked: true, retry_after: 42 } };
    gateCalls = 0;
    const response = makeResponse();
    await handler(makeRequest({
      headers: { 'x-real-ip': '198.18.0.1' },
      body: { email: 'a@b.pl', password: 'x' }
    }), response);
    assert.equal(response.statusCode, 429);
    assert.equal(response.headers['retry-after'], '42');
    assert.ok(gateCalls >= 1, 'handler powinien zapytać bazę o blokadę');
    gateReply = null;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  await check('brak migracji w bazie (404 z RPC) nie psuje logowania', async () => {
    configure();
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
    tokenStatus = 400;
    const response = makeResponse();
    await handler(makeRequest({
      headers: { 'x-real-ip': '198.18.0.2' },
      body: { email: 'a@b.pl', password: 'zle' }
    }), response);
    tokenStatus = 200;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    assert.equal(response.statusCode, 401, 'brak migracji ma nie blokować logowania');
  });

  await check('RPC jest wołane z kluczem serwera, nie z anon', async () => {
    configure();
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
    gateCalls = 0;
    const before = calls.length;
    const response = makeResponse();
    await handler(makeRequest({
      headers: { 'x-real-ip': '198.18.0.3' },
      body: { email: 'a@b.pl', password: 'x' }
    }), response);
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const gate = calls.slice(before).find((call) => call.url.includes('admin_login_gate'));
    assert.ok(gate, 'brak żądania do admin_login_gate');
    assert.equal(gate.headers.apikey, 'service-key');
    assert.match(gate.body, /p_ip_hash/);
    assert.doesNotMatch(gate.body, /198\.18\.0\.3/, 'baza nie może dostawać jawnego IP');
  });

  console.log(failures ? '\nWYNIK: ' + failures + ' błędów ✘' : '\nWYNIK: wszystko ✔');
  process.exit(failures ? 1 : 0);
})();
