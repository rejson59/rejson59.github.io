/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Testy ZACHOWANIA `rejhub2/api/apk.js` — pobieranie aplikacji Android
   z własnej domeny.

   Ten plik decyduje, czy „Pobierz APK” w ogóle działa: musi oddać plik
   z typem `application/vnd.android.package-archive`, nagłówkiem
   `attachment`, obsłużyć wznowienie (`Range`) i nigdy nie pokazać
   użytkownikowi pustej odpowiedzi. Wcześniej nie miał żadnego testu.

   Uruchomienie: cd scripts/jsdom && node api-apk.test.js
*/
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '../..');
const SOURCE = 'https://github.com/rejson59/rejson59.github.io/releases/latest/download/RejHub.apk';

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

function makeResponse() {
  return {
    statusCode: 0,
    headers: {},
    written: [],
    ended: false,
    setHeader(name, value) {
      this.headers[String(name).toLowerCase()] = value;
    },
    write(chunk) {
      this.written.push(Buffer.from(chunk));
      return true;
    },
    end(body) {
      this.ended = true;
      if (body !== undefined) this.buffer = body;
      return this;
    },
    once() {
      /* `drain` nigdy nie przychodzi — atrapa zawsze przyjmuje dane */
    }
  };
}

function streamResponse({ status = 200, chunks = ['APK'], headers = {} } = {}) {
  const stream = new ReadableStream({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
      controller.close();
    }
  });
  return {
    status,
    body: stream,
    headers: {
      get(name) {
        const key = String(name).toLowerCase();
        return headers[key] === undefined ? null : headers[key];
      }
    }
  };
}

let upstream = null;
const calls = [];

(async () => {
  const handler = (await import(pathToFileURL(path.join(root, 'rejhub2/api/apk.js')).href)).default;

  global.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    if (typeof upstream === 'function') return upstream(url, options);
    return upstream;
  };

  console.log('\n=== A. METODA ===');

  await check('POST jest odrzucany (405 + Allow)', async () => {
    upstream = streamResponse();
    const response = makeResponse();
    await handler({ method: 'POST', headers: {} }, response);
    assert.equal(response.statusCode, 405);
    assert.equal(response.headers.allow, 'GET, HEAD');
    assert.match(String(response.buffer), /method_not_allowed/);
  });

  console.log('\n=== B. POBIERANIE ===');

  await check('oddaje plik z poprawnym typem i nazwą', async () => {
    upstream = streamResponse({
      headers: { 'content-length': '12345', etag: '"abc"', 'last-modified': 'Wed, 10 Dec 2026 10:00:00 GMT' }
    });
    const response = makeResponse();
    await handler({ method: 'GET', headers: {} }, response);

    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['content-type'], 'application/vnd.android.package-archive');
    assert.match(response.headers['content-disposition'], /^attachment; filename="RejHub\.apk"/);
    assert.equal(response.headers['x-content-type-options'], 'nosniff');
    assert.equal(response.headers['accept-ranges'], 'bytes');
    assert.equal(response.headers['content-length'], '12345');
    assert.equal(response.headers['etag'], '"abc"');
    assert.equal(response.headers['last-modified'], 'Wed, 10 Dec 2026 10:00:00 GMT');
    assert.equal(Buffer.concat(response.written).toString(), 'APK');
    assert.equal(response.ended, true);
    assert.equal(calls[0].url, SOURCE);
  });

  await check('nagłówek Range jest przekazywany do GitHuba, a 206 wraca do klienta', async () => {
    upstream = streamResponse({
      status: 206,
      chunks: ['APK-część'],
      headers: { 'content-range': 'bytes 100-199/1000', 'content-length': '100' }
    });
    const response = makeResponse();
    await handler({ method: 'GET', headers: { range: 'bytes=100-199' } }, response);
    assert.equal(calls[calls.length - 1].options.headers.range, 'bytes=100-199');
    assert.equal(response.statusCode, 206);
    assert.equal(response.headers['content-range'], 'bytes 100-199/1000');
    assert.equal(Buffer.concat(response.written).toString(), 'APK-część');
  });

  await check('pierwszeństwo ma mały nagłówek `Range` z Vercela', async () => {
    upstream = streamResponse({ status: 206, headers: { 'content-range': 'bytes 0-9/100' } });
    const response = makeResponse();
    await handler({ method: 'GET', headers: { Range: 'bytes=0-9' } }, response);
    /* Vercel podaje nagłówki małymi literami, ale nie wolno wywalać się na
       wielkich — sprawdzamy, że wznowienie nie ginie. */
    assert.ok(
      calls[calls.length - 1].options.headers.range === 'bytes=0-9' ||
      calls[calls.length - 1].options.headers.Range === 'bytes=0-9',
      'Range nie zostało przekazane'
    );
  });

  await check('HEAD kończy odpowiedź bez wysyłania treści', async () => {
    upstream = streamResponse({ headers: { 'content-length': '999' } });
    const response = makeResponse();
    await handler({ method: 'HEAD', headers: {} }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(response.headers['content-length'], '999');
    assert.equal(response.written.length, 0);
    assert.equal(response.ended, true);
  });

  await check('odpowiedź bez treści (body = null) też się kończy', async () => {
    upstream = { status: 200, body: null, headers: { get: () => null } };
    const response = makeResponse();
    await handler({ method: 'GET', headers: {} }, response);
    assert.equal(response.statusCode, 200);
    assert.equal(response.ended, true);
  });

  console.log('\n=== C. AWARIE ===');

  await check('404 z GitHuba to przekierowanie na wydanie (nie pusty plik)', async () => {
    upstream = streamResponse({ status: 404 });
    const response = makeResponse();
    await handler({ method: 'GET', headers: {} }, response);
    assert.equal(response.statusCode, 302);
    assert.equal(response.headers.location, SOURCE);
    assert.equal(response.headers['cache-control'], 'no-store');
    assert.notEqual(response.headers['content-type'], 'application/vnd.android.package-archive');
  });

  await check('zerwane połączenie z GitHubem to też przekierowanie', async () => {
    upstream = () => { throw new Error('network down'); };
    const response = makeResponse();
    await handler({ method: 'GET', headers: {} }, response);
    assert.equal(response.statusCode, 302);
    assert.equal(response.headers.location, SOURCE);
  });

  await check('500 z GitHuba nie jest podawane jako plik APK', async () => {
    upstream = streamResponse({ status: 500 });
    const response = makeResponse();
    await handler({ method: 'GET', headers: {} }, response);
    assert.equal(response.statusCode, 302);
  });

  await check('przerwany strumień nie wywala funkcji', async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('pierwszy'));
        controller.error(new Error('klient zamknął kartę'));
      }
    });
    upstream = { status: 200, body: stream, headers: { get: () => null } };
    const response = makeResponse();
    await handler({ method: 'GET', headers: {} }, response);
    assert.equal(response.ended, true, 'odpowiedź musi zostać domknięta');
  });

  console.log(failures ? '\nWYNIK: ' + failures + ' błędów ✘' : '\nWYNIK: wszystko ✔');
  process.exit(failures ? 1 : 0);
})();
