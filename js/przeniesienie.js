/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja

   Przeniesienie RejHuba na nowy adres.

   Stare strony (rejson59.github.io) nie są już rozwijane — cały serwis
   działa pod https://rejhub.vercel.app. Ten skrypt przenosi odwiedzającego
   razem ze ścieżką, parametrami (`?…`) i kotwicą (`#…`), żeby np. link do
   konkretnego czatu albo profilu prowadził dokładnie tam, gdzie prowadził.

   Działa też bez JavaScriptu: każda strona ma `<meta http-equiv="refresh">`
   z tym samym adresem, a pod spodem widoczny przycisk „Przejdź do RejHub”. */
(function () {
  "use strict";

  var NEW_ORIGIN = "https://rejhub.vercel.app";

  /* Stare adresy z końcówką `.html` i katalogi `…/index.html` prowadzą do
     tych samych, czystych adresów na nowej stronie (cleanUrls). */
  function cleanPath(path) {
    var value = path || "/";
    value = value.replace(/\/index\.html?$/i, "/");
    value = value.replace(/\.html?$/i, "");
    value = value.replace(/\/{2,}/g, "/");
    /* `/podroz/` i `/podroz` to na nowej stronie ten sam adres — bez ukosnika
       na końcu link jest krótszy i nie tworzy dwóch wersji w historii. */
    if (value.length > 1) value = value.replace(/\/+$/, "");
    if (value === "") value = "/";
    if (value.charAt(0) !== "/") value = "/" + value;
    return value;
  }

  var body = document.body;
  var explicit = body ? body.getAttribute("data-przeniesienie") : null;
  /* Znacznik może wskazywać ścieżkę na tej stronie ("/rejchat") albo pełny
     adres ("https://rejson59.github.io/classhub/") — np. ClassHub przeniósł
     się do samodzielnego projektu. Adres bezwzględny zostaje w całości. */
  var isAbsolute = !!explicit && /^https?:\/\//i.test(explicit);
  var path = isAbsolute ? explicit : cleanPath(explicit || window.location.pathname);

  var target = isAbsolute
    ? explicit + window.location.search + window.location.hash
    : NEW_ORIGIN + path + window.location.search + window.location.hash;

  /* Podgląd adresu i przycisk działają także wtedy, gdy przeglądarka
     zablokuje automatyczne przekierowanie. */
  var link = document.getElementById("rj-przeniesienie-link");
  if (link) link.href = target;
  var shown = document.getElementById("rj-przeniesienie-adres");
  if (shown) shown.textContent = isAbsolute ? explicit.replace(/^https?:\/\//i, "") : "rejhub.vercel.app" + path;

  /* Przycisk kopiowania adresu — wygoda, gdy przekierowanie nie rusza
     (np. skrypt zablokowany agresywnym blokerem). Bez JS przycisk
     jest po prostu martwy, więc chowamy go <noscript> w stylach. */
  var copyBtn = document.getElementById("rj-przeniesienie-copy");
  if (copyBtn) {
    copyBtn.hidden = false;
    var copyTimer = 0;
    var baseLabel = copyBtn.getAttribute("aria-label") || "Kopiuj adres";

    var markCopied = function () {
      copyBtn.classList.add("is-copied");
      copyBtn.setAttribute("aria-label", "Skopiowano adres");
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(function () {
        copyBtn.classList.remove("is-copied");
        copyBtn.setAttribute("aria-label", baseLabel);
      }, 1800);
    };

    var legacyCopy = function (text) {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "0";
      area.style.left = "0";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); markCopied(); } catch (error) { /* schowek niedostępny — nic się nie stanie */ }
      document.body.removeChild(area);
    };

    copyBtn.addEventListener("click", function () {
      var nav = window.navigator;
      if (nav && nav.clipboard && typeof nav.clipboard.writeText === "function") {
        nav.clipboard.writeText(target).then(markCopied, function () { legacyCopy(target); });
      } else {
        legacyCopy(target);
      }
    });
  }

  /* `replace`, żeby „Wstecz” nie wracało na starą stronę i nie zapętlało
     przekierowania. */
  window.location.replace(target);
})();
