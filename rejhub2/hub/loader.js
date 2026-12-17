/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Kopiowanie i ponowne użycie bez pisemnej zgody zabronione. Licencja: /LICENSE, /licencja */
/* RejHub 2.0 — wspólny loader.

   Szybki start:
   1. Nakładka nie zatrzymuje użytkownika — znika zaraz po parsowaniu strony.
   2. Kliknięcia zostają w natywnej nawigacji przeglądarki (bez sztucznego
      opóźnienia, animacji zasłaniającej i utraty Back/Forward Cache).
   3. `rj-fast-boot` pomija ciężkie animacje wejścia; plakaty i kolejka ramek
      projektów nadal działają niezależnie.
   4. Znacznik orbit pozostaje tylko zabezpieczeniem podczas rzeczywistego,
      powolnego parsowania lub gdy skrypt nie może wystartować.

   Na stronach ze starym loaderem (data-legacy="1") chowanie zostawiamy js/loader.js,
   żeby nie dublować harmonogramów.
   ========================================================================== */
(function () {
  "use strict";

  document.documentElement.classList.add("rj-fast-boot");
  var overlay = document.getElementById("rj-page-loader");
  if (!overlay) return;

  /* Znacznik jest jeden (mark-orbit) — HTML go już ma, więc nic tu nie zmieniamy
     poza upewnieniem się, że klasa nie odpadła po podmianie strony. */
  var MIN_MS = 0;        /* brak sztucznego minimum */
  var FADE_MS = 0;       /* natychmiastowe odsłonięcie */

  var hidden = false;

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

  function finish() {
    document.documentElement.classList.remove("rj-loading", "rj-booting");
  }

  function hide() {
    if (hidden) return;
    hidden = true;
    overlay.classList.add("is-hidden");
    overlay.style.display = "none";
    finish();
  }

  /* Skrypt defer startuje po sparsowaniu HTML. Nie czekamy na obrazy, fonty,
     iframe ani `window.load`: one nie powinny blokować pierwszego widoku. */
  document.documentElement.classList.remove("rj-loading", "rj-booting");
  hide();

  /* Powrót z bfcache — strona jest już gotowa, nie ma czego ładować. */
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) hide();
  });

  /* Natywne linki i kotwice obsługują nawigację — bez sztucznego ekranu
     przejściowego, setTimeout ani blokowania otwierania w nowej karcie. */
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
