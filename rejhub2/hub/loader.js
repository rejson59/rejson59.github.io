/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Kopiowanie i ponowne użycie bez pisemnej zgody zabronione. Licencja: /LICENSE, /licencja */
/* RejHub 2.0 — wspólny loader.

   Zasady (jedne dla całej witryny):
   1. Nakładka jest widoczna MINIMUM 3 sekundy, nawet gdy strona jest gotowa
      w 200 ms — inaczej loader tylko „mrugnie” i wygląda na błąd.
   2. Znacznik jest jeden: „orbit” (logo + obracający się pierścień i orbitująca
      kropka); hub/loader.css nie ma stylów pod żaden inny znacznik.
   3. Treść pod nakładką odsłania się DOPIERO po jej zaniknięciu — animacja
      wejścia nie nachodzi na znikający loader.

   Na stronach ze starym loaderem (data-legacy="1") chowanie zostawiamy js/loader.js,
   żeby nie dublować harmonogramów.
   ========================================================================== */
(function () {
  "use strict";

  var overlay = document.getElementById("rj-page-loader");
  if (!overlay) return;

  /* Znacznik jest jeden (mark-orbit) — HTML go już ma, więc nic tu nie zmieniamy
     poza upewnieniem się, że klasa nie odpadła po podmianie strony. */
  var MIN_MS = 3000;     /* minimum widocznej nakładki */
  var FADE_MS = 320;     /* musi zgadzać się z transition w hub/loader.css */

  var startedAt = (window.performance && performance.now) ? performance.now() : Date.now();
  var hidden = false;

  function now() {
    return (window.performance && performance.now) ? performance.now() : Date.now();
  }

  /* ---------- chowanie (tylko strony bez starego loadera) ---------- */

  if (overlay.getAttribute("data-legacy") === "1") {
    /* js/loader.js prowadzi harmonogram; nasłuchujemy tylko końca, żeby
       nie animować czegoś, czego już nie widać. */
    if (window.MutationObserver) {
      var watcher = new MutationObserver(function () {
        if (overlay.classList.contains("is-hidden") || overlay.style.display === "none") {
          hidden = true;
          watcher.disconnect();
        }
      });
      watcher.observe(overlay, { attributes: true, attributeFilter: ["class", "style"] });
    }
    expose();
    return;
  }

  function revealContent() {
    /* Gdy page-reveal.js jest na stronie, to on odsłania treść w tej samej
       klatce, w której startuje animacja wejścia. Loader nie może zdjąć
       `rj-booting` wcześniej — powodowało to widoczny błysk treści,
       jej zniknięcie i dopiero po chwili animację pojawiania się. */
    if (window.RejReveal && typeof window.RejReveal.start === "function") return;
    document.documentElement.classList.remove("rj-booting");
  }

  function finish() {
    document.documentElement.classList.remove("rj-loading");
    /* page-reveal przejmuje odsłanianie; loader tylko pilnuje bezpiecznika. */
    setTimeout(revealContent, FADE_MS);
    setTimeout(function () {
      document.documentElement.classList.remove("rj-booting");
    }, 7000);
  }

  function hide() {
    if (hidden) return;
    hidden = true;
    overlay.classList.add("is-hidden");
    finish();
    /* Po zaniknięciu wyjmujemy nakładkę z układu — inaczej jej animacje
       (i warstwa na wierzchu) pracują przez całą wizytę. */
    setTimeout(function () {
      if (hidden) overlay.style.display = "none";
    }, FADE_MS + 120);
  }

  function hideAfterMinimum() {
    var left = MIN_MS - (now() - startedAt);
    setTimeout(hide, Math.max(0, left));
  }

  if (document.readyState === "complete") {
    hideAfterMinimum();
  } else {
    window.addEventListener("load", hideAfterMinimum, { once: true });
  }

  /* Bezpiecznik: gdyby jakieś zdjęcie wisiało, nakładka i tak zejdzie.
     Musi być wyraźnie dłuższy niż minimum, żeby nie ubijać rotacji. */
  setTimeout(hide, 9000);

  /* Powrót z bfcache — strona jest już gotowa, nie ma czego ładować. */
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) hide();
  });

  /* Klik w link wewnętrzny: pokaż nakładkę od razu, żeby przejście nie
     mrugało gołą tapetą. Nowe karty i pliki zostawiamy w spokoju. */
  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!link) return;
    if (link.target && link.target !== "_self") return;
    if (link.hasAttribute("download")) return;
    var href = link.getAttribute("href");
    if (!href || href.charAt(0) === "#") return;
    if (/^(mailto:|tel:|javascript:)/i.test(href)) return;

    var url;
    try { url = new URL(link.href, location.href); } catch (e) { return; }
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;

    hidden = false;
    overlay.classList.remove("is-hidden");
    overlay.style.display = "";
    document.documentElement.classList.add("rj-loading");
    document.documentElement.classList.add("rj-booting");
    startedAt = now();
  }, true);

  /* Wstecz/dalej bez pełnego przeładowania — nakładka nie może zostać. */
  window.addEventListener("beforeunload", function () {
    if (!hidden) overlay.classList.add("is-hidden");
  });

  function expose() {
    var api = window.RejLoader || {};
    api.minMs = Math.max(MIN_MS, api.minMs || 0);
    api.fadeMs = FADE_MS;
    api.marks = ["mark-orbit"];
    api.stage = function () { return "mark-orbit"; };
    api.isHidden = function () { return hidden; };
    window.RejLoader = api;
  }

  expose();
})();
