/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja
   ==========================================================================
   REJ//AURA — Liquid Glass · przełącznik motywów (2026-12).
   --------------------------------------------------------------------------
   JEDEN wygląd (decyzja właściciela): mocny ciemny (domyślny) i jasny.
   Palety aurora/…/matrix zostały usunięte.
     • przycisk wstrzykiwany do wspólnej nawigacji (.site-nav); gdy na
       stronie nie ma nav (np. widget) — do .header-right;
     • wybór zapisywany w localStorage ("theme"), ustawiany przed paint
       skryptem inline w <head> (brak mignięcia);
     • ikony słońce/księżyc morfuje CSS przez [data-theme].
   ========================================================================== */
(function () {
  "use strict";

  var THEMES = ["dark", "light"];
  var KEY = "theme";

  function current() {
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) { /* prywatny tryb */ }
    var cur = document.documentElement.getAttribute("data-theme");
    if (cur && THEMES.indexOf(cur) !== -1) return cur;
    if (saved && THEMES.indexOf(saved) !== -1) return saved;
    return "dark";
  }

  function apply(id, persist) {
    if (THEMES.indexOf(id) === -1) return;
    document.documentElement.setAttribute("data-theme", id);
    if (persist !== false) {
      try { localStorage.setItem(KEY, id); } catch (e) { /* brak miejsca */ }
    }
    syncButton(id);
  }

  function syncButton(id) {
    var btn = document.getElementById("rj-theme-btn");
    if (!btn) return;
    var toLight = id === "dark";
    btn.setAttribute("aria-label", toLight ? "Przełącz na jasny motyw" : "Przełącz na ciemny motyw");
    btn.setAttribute("aria-pressed", id === "light" ? "true" : "false");
    btn.title = toLight ? "Jasny motyw" : "Ciemny motyw";
  }

  function toggle() {
    apply(current() === "dark" ? "light" : "dark");
  }

  function buildButton() {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "theme-btn";
    button.id = "rj-theme-btn";
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", "Przełącz motyw");
    button.title = "Motyw";
    button.innerHTML =
      '<svg class="ui-icon icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
        '<circle cx="12" cy="12" r="4.2"></circle>' +
        '<path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5 5l1.8 1.8M17.2 17.2 19 19M5 19l1.8-1.8M17.2 6.8 19 5"></path>' +
      "</svg>" +
      '<svg class="ui-icon icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
        '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"></path>' +
      "</svg>" +
      '<span class="theme-btn-label">Motyw</span>';
    return button;
  }

  function init() {
    if (document.getElementById("rj-theme-btn")) return;
    /* Strony z własnym przełącznikiem (rejson-widgets — steruje podglądem)
       zachowują swój; reszta dostaje przełącznik REJ//AURA. */
    if (document.getElementById("theme-toggle")) return;
    var host = document.querySelector(".site-nav") || document.querySelector(".header-right");
    if (!host) return;

    var button = buildButton();
    host.appendChild(button);
    button.addEventListener("click", toggle);

    apply(current(), false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  /* API dla testów i konsoli. */
  window.RJPrime = {
    themes: THEMES.slice(),
    setTheme: apply,
    toggle: toggle,
    current: current
  };
})();
