/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Wspólna otoczka dla testów E2E, które wczytują PRAWDZIWĄ stronę z serwera
   podglądu (`scripts/preview-server.py`). Dwa problemy, które wcześniej
   wywalały te testy poza przeglądarką:

   1. jsdom nie ma `matchMedia` (a strona pyta o `hover: hover` i
      `prefers-reduced-motion`) — bez zaślepki każdy skrypt strony rzuca
      wyjątkiem i pasek loadera nigdy nie rusza.
   2. `resources: "usable"` ciągnie z sieci czcionki Google — w CI (i w
      sandboxie bez wyjścia) kończy się to błędem TLS i zmiennym czasem
      wczytywania.

   Dlatego: lokalne zasoby ładujemy normalnie, zewnętrzne pomijamy, a okno
   dostaje minimalne zaślepki API, których jsdom nie implementuje. */

'use strict';

const net = require('node:net');
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');

/* Czy serwer podglądu w ogóle nasłuchuje? Sprawdzamy gołym TCP, a nie
   `fetch`: globalny fetch (undici) potrafi wywalić proces asercją
   `assert(!this.paused)` w swoim parserze, gdy odpowiedź zostanie
   przerwana w połowie (zdarzało się w CI przy zamykaniu okna). Do samego
   „czy port odpowiada” wystarczy połączenie i jego zamknięcie. */
function serwerDziala(port, ms = 1500) {
  return new Promise((resolve) => {
    const gniazdo = net.connect({ port: Number(port), host: '127.0.0.1' });
    const koniec = (wynik) => {
      gniazdo.removeAllListeners();
      gniazdo.destroy();
      resolve(wynik);
    };
    gniazdo.once('connect', () => koniec(true));
    gniazdo.once('error', () => koniec(false));
    gniazdo.setTimeout(ms, () => koniec(false));
  });
}

/* Tylko własny serwer podglądu — zero ruchu do internetu. */
class LocalOnlyLoader extends ResourceLoader {
  fetch(url, options) {
    if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url)) return null;
    return super.fetch(url, options);
  }
}

function mediaQueryList(query) {
  return {
    matches: false,
    media: String(query || ''),
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {
      return false;
    }
  };
}

/* API przeglądarki, których jsdom nie ma, a strona ich używa. Zaślepki są
   celowo „puste”: test sprawdza zachowanie loadera, nie animacje. */
function polyfill(window) {
  if (typeof window.matchMedia !== 'function') window.matchMedia = mediaQueryList;

  if (typeof window.ResizeObserver !== 'function') {
    window.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  if (typeof window.IntersectionObserver !== 'function') {
    window.IntersectionObserver = class IntersectionObserver {
      constructor(callback) {
        this.callback = callback;
        this.takeRecords = () => [];
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }

  if (typeof window.requestIdleCallback !== 'function') {
    window.requestIdleCallback = (fn) => window.setTimeout(() => fn({ didTimeout: false, timeRemaining: () => 50 }), 1);
    window.cancelIdleCallback = (id) => window.clearTimeout(id);
  }

  if (typeof window.scrollTo !== 'function') window.scrollTo = function () {};
}

/* Otwiera stronę z serwera podglądu. Zwraca `null`, gdy serwera nie ma —
   wtedy test wypisuje informację i pomija sekcję E2E (jak dotąd). */
async function openPage(path = '/index.html', options = {}) {
  const port = options.port || process.env.PREVIEW_PORT || 8000;
  const base = 'http://127.0.0.1:' + port;
  /* Test może podać własną konsolę (zbiera błędy strony); domyślnie cisza. */
  const virtualConsole = options.virtualConsole || new VirtualConsole();
  if (!options.virtualConsole) virtualConsole.on('jsdomError', () => {});

  try {
    if (!(await serwerDziala(port))) return null;
  } catch (error) {
    return null;
  }

  return JSDOM.fromURL(base + path, {
    runScripts: 'dangerously',
    resources: new LocalOnlyLoader(),
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse: polyfill
  });
}

module.exports = { openPage, polyfill, LocalOnlyLoader };
