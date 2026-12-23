/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Licencja: /LICENSE, /licencja */
/*!
 * RejHub 2.0 — wspólna obsługa topbaru (v19).
 *
 * Jeden binder dla wszystkich podstron: menu mobilne, panel „Więcej”, Escape
 * i podświetlenie bieżącej strony. Znaczniki są identyczne w każdej podstronie
 * (pilnuje tego `scripts/jsdom/topbar.test.js`), więc różnice w działaniu nie
 * mogą już wynikać z tego, kto pierwszy podpiął przycisk.
 *
 * Ustawień wyglądu NIE ma już w topbarze — motyw i animacje są w wyspie
 * (pigułce na dole). Topbar ma tylko nawigację, więc na telefonie menu
 * mieści się w całości i nie konkuruje z przyciskiem koła zębatego.
 *
 * Idempotencja: każdy element dostaje `data-rj-bound="1"` zanim dostanie
 * nasłuch. Dzięki temu strona z własną obsługą (np. stara witryna, RejChat)
 * nie przełącza motywu dwa razy.
 */
(function (window, document) {
  "use strict";

  var BOUND = "rjBound";

  function bindOnce(element, key) {
    if (!element) return false;
    if (element.dataset[BOUND]) return false;
    element.dataset[BOUND] = "1";
    void key;
    return true;
  }

  function setupMenu() {
    var header = document.querySelector(".rj-shared-header");
    if (!header) return;
    var button = header.querySelector(".hamburger-btn");
    var nav = button && document.getElementById(button.getAttribute("aria-controls"));
    if (!button || !nav) return;
    if (!bindOnce(button, "menu")) return;

    function setOpen(open) {
      nav.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Zamknij menu" : "Otwórz menu");
    }

    button.addEventListener("click", function (event) {
      event.stopPropagation();
      setOpen(button.getAttribute("aria-expanded") !== "true");
    });

    nav.addEventListener("click", function (event) {
      /* Link zmienia stronę, a przycisk asystenta otwiera wyspę — w obu
         przypadkach menu ma się zamknąć, żeby nie zasłaniać tego, co się dzieje. */
      if (event.target && event.target.closest && event.target.closest("a, [data-island]")) setOpen(false);
    });

    document.addEventListener("click", function (event) {
      if (!nav.classList.contains("is-open")) return;
      if (!nav.contains(event.target) && !button.contains(event.target)) setOpen(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape") return;
      if (nav.classList.contains("is-open")) {
        setOpen(false);
        button.focus();
      }
    });
  }

  function setupAppLauncher() {
    var header = document.querySelector(".rj-shared-header");
    var more = header && header.querySelector(".nav-more");
    var panel = more && more.querySelector(".nav-more-panel");
    if (!header || !panel || panel.dataset.rjLauncherBuilt) return;
    panel.dataset.rjLauncherBuilt = "1";

    var summary = more.querySelector("summary");
    var mobileQuery = window.matchMedia ? window.matchMedia("(max-width: 1180px)") : null;
    function labelMoreMenu() {
      if (summary && summary.firstChild && summary.firstChild.nodeType === 3) {
        summary.firstChild.nodeValue = mobileQuery && mobileQuery.matches ? "Więcej " : "Aplikacje ";
      }
    }
    labelMoreMenu();
    if (mobileQuery) {
      if (mobileQuery.addEventListener) mobileQuery.addEventListener("change", labelMoreMenu);
      else if (mobileQuery.addListener) mobileQuery.addListener(labelMoreMenu);
    }
    if (summary) {
      var glyph = summary.querySelector(".rj-more-icon svg");
      if (glyph) {
        glyph.replaceChildren();
        glyph.setAttribute("fill", "currentColor");
        glyph.setAttribute("stroke", "none");
        [6, 12, 18].forEach(function (y) {
          [6, 12, 18].forEach(function (x) {
            var dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            dot.setAttribute("cx", x);
            dot.setAttribute("cy", y);
            dot.setAttribute("r", "1.45");
            glyph.appendChild(dot);
          });
        });
      }
    }

    var launcher = document.createElement("section");
    launcher.className = "rj-app-launcher";
    launcher.setAttribute("aria-label", "Aplikacje RejHuba");
    var heading = document.createElement("div");
    heading.className = "rj-app-launcher-heading";
    var title = document.createElement("span");
    title.className = "rj-app-launcher-title";
    title.textContent = "REJSTORE";
    var all = document.createElement("a");
    all.className = "rj-app-launcher-all";
    all.href = "/rejstore";
    all.textContent = "Otwórz sklep ↗";
    heading.appendChild(title);
    heading.appendChild(all);
    launcher.appendChild(heading);

    var grid = document.createElement("div");
    grid.className = "rj-app-launcher-grid";
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "Dostępne aplikacje");
    var entries = [
      ["RejChat", "/rejchat"], ["RejFile", "/rejfile"], ["RejShare", "/rejshare"],
      ["RejSejf", "/rejsejf"], ["RejCode", "/rejcode"], ["RejTools", "/rejtools"],
      ["ClassHub", "/classhub"], ["RejPlanner", "/rejplanner"], ["RejGames", "/rejgames"],
      ["RejMusic", "/rejmusic"], ["RejMeme", "/rejmeme"], ["RejAsystent", "assistant"]
    ];
    entries.forEach(function (entry) {
      var assistant = entry[1] === "assistant";
      var item = document.createElement(assistant ? "button" : "a");
      if (assistant) {
        item.type = "button";
        item.setAttribute("data-island", "assistant");
        item.setAttribute("aria-label", "Otwórz RejAsystenta");
      } else {
        item.href = entry[1];
      }
      item.className = "rj-app-launcher-item";
      var icon = document.createElement("span");
      icon.className = "rj-app-launcher-icon";
      icon.setAttribute("aria-hidden", "true");
      var source = assistant
        ? document.querySelector('[data-island="assistant"] svg')
        : header.querySelector('.site-nav a[href="' + entry[1] + '"] svg');
      if (source) {
        icon.appendChild(source.cloneNode(true));
      } else if (assistant) {
        var spark = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        spark.setAttribute("viewBox", "0 0 24 24");
        spark.setAttribute("fill", "none");
        spark.setAttribute("stroke", "currentColor");
        spark.setAttribute("stroke-width", "1.8");
        spark.setAttribute("stroke-linecap", "round");
        spark.setAttribute("stroke-linejoin", "round");
        var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M12 3.5c.8 5.1 2.4 6.7 7.5 7.5-5.1.8-6.7 2.4-7.5 7.5-.8-5.1-2.4-6.7-7.5-7.5 5.1-.8 6.7-2.4 7.5-7.5Z");
        spark.appendChild(path);
        icon.appendChild(spark);
      }
      var name = document.createElement("span");
      name.className = "rj-app-launcher-name";
      name.textContent = entry[0];
      item.appendChild(icon);
      item.appendChild(name);
      grid.appendChild(item);
    });
    launcher.appendChild(grid);
    panel.insertBefore(launcher, panel.firstChild);

    /* Na telefonie właściwym menu aplikacji jest hamburger, nie „Więcej”.
       Umieszczamy w nim tę samą siatkę, a nawigacyjne duplikaty ukrywa CSS. */
    var nav = header.querySelector(".site-nav");
    if (nav && !nav.querySelector(".rj-mobile-app-launcher")) {
      var mobileLauncher = launcher.cloneNode(true);
      mobileLauncher.classList.add("rj-mobile-app-launcher");
      nav.insertBefore(mobileLauncher, nav.firstChild);
    }

    var firstLabel = panel.querySelector(".nav-more-label");
    if (firstLabel) firstLabel.textContent = "PROJEKTY I WIĘCEJ";
    var catalogLink = panel.querySelector('a[href="/aplikacje"]');
    if (catalogLink && !catalogLink.classList.contains("rj-app-launcher-all")) catalogLink.remove();
  }

  /* Przyklejony pasek skrótów pod topbarem. Siedzi wewnątrz nagłówka, więc
     przykleja się razem z nim. Bez JS zostają zwykłe linki w topbarze. */
  function setupAppBar() {
    var header = document.querySelector(".rj-shared-header");
    if (!header || header.querySelector(".rj-appbar")) return;
    if (/^\/(admin|panel)(\.html)?\/?$/.test(location.pathname)) return;

    var bar = document.createElement("nav");
    bar.className = "rj-appbar";
    bar.setAttribute("aria-label", "Skróty do aplikacji");
    var track = document.createElement("div");
    track.className = "rj-appbar-track";
    [
      ["RejChat", "/rejchat"], ["RejFile", "/rejfile"], ["RejStore", "/rejstore"],
      ["RejShare", "/rejshare"], ["RejSejf", "/rejsejf"], ["RejCode", "/rejcode"],
      ["RejTools", "/rejtools"], ["ClassHub", "/classhub"], ["RejPlanner", "/rejplanner"],
      ["RejGames", "/rejgames"], ["RejMusic", "/rejmusic"], ["RejMeme", "/rejmeme"]
    ].forEach(function (entry) {
      var item = document.createElement("a");
      item.className = "rj-appbar-item";
      item.href = entry[1];
      var icon = header.querySelector('.site-nav > a[href="' + entry[1] + '"] svg');
      if (icon) item.appendChild(icon.cloneNode(true));
      else item.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8ZM9 8V6a3 3 0 0 1 6 0v2"/></svg>');
      var name = document.createElement("span");
      name.textContent = entry[0];
      item.appendChild(name);
      track.appendChild(item);
    });
    /* Zwykłe kółko myszy też przewija pasek, gdy się nie mieści. */
    track.addEventListener("wheel", function (event) {
      var max = track.scrollWidth - track.clientWidth;
      if (max <= 0 || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      var next = Math.max(0, Math.min(max, track.scrollLeft + event.deltaY));
      if (next === track.scrollLeft) return;
      event.preventDefault();
      track.scrollLeft = next;
    }, { passive: false });
    bar.appendChild(track);
    header.appendChild(bar);
    header.classList.add("has-appbar");
    document.documentElement.classList.add("rj-has-appbar");
  }

  /* Na telefonie pasek się przewija — bieżąca aplikacja ma być widoczna. */
  function revealCurrentShortcut() {
    var track = document.querySelector(".rj-appbar-track");
    var current = track && track.querySelector('[aria-current="page"]');
    if (current) track.scrollLeft = current.offsetLeft - (track.clientWidth - current.offsetWidth) / 2;
  }

  function setupMore() {
    var more = document.querySelector(".rj-shared-header .nav-more");
    if (!more) return;
    more.addEventListener("click", function (event) {
      if (event.target && event.target.closest && event.target.closest(".nav-more-panel a, .nav-more-panel [data-island]")) {
        more.open = false;
      }
    });
    document.addEventListener("click", function (event) {
      if (!more.contains(event.target)) {
        /* `open` bywa tylko na <details>; klik poza zamyka panel. */
        more.open = false;
      }
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && more.open) {
        more.open = false;
        var summary = more.querySelector("summary");
        if (summary) summary.focus();
      }
    });
  }

  /* Bieżąca podstrona jest zaznaczona tak samo wszędzie. */
  function setupCurrent() {
    var header = document.querySelector(".rj-shared-header");
    if (!header) return;
    var here = location.pathname.replace(/\/index\.html$/, "/").replace(/\/$/, "") || "/";
    var links = header.querySelectorAll("a[href]");
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      var path;
      try { path = new URL(link.href, location.origin).pathname.replace(/\/$/, "") || "/"; }
      catch (error) { continue; }
      if (path === "/" || path === "/licencja") continue; /* strona główna i licencja w panelu */
      if (path === here) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (here === "/") {
      var home = header.querySelector(".rj-home-link");
      if (home) home.setAttribute("aria-current", "page");
    }
  }

  /* „Szklane studio” jest tylko dla administratora. Serwerowe ciasteczko
     sesji jest HttpOnly, więc sam stan interfejsu czytamy z lekkiej
     podpowiedzi `rejhub_admin_hint` (ustawia ją /api/session po udanym
     logowaniu). Brak podpowiedzi = link schowany; dostęp do strony i tak
     pilnuje middleware po stronie serwera. */
  function setupAdminOnly() {
    var root = document.documentElement;
    var allowed = document.cookie.split(";").some(function (part) {
      return part.trim().indexOf("rejhub_admin_hint=1") === 0;
    });
    root.classList.toggle("rj-admin-session", allowed);
    var nodes = document.querySelectorAll("[data-admin-only]");
    for (var i = 0; i < nodes.length; i++) {
      if (allowed) nodes[i].removeAttribute("aria-hidden");
      else nodes[i].setAttribute("aria-hidden", "true");
    }
  }

  /* Wyszukiwanie globalne: jedna szybka droga do aplikacji i głównych stron.
     Nie wymaga serwera ani dodatkowego bundlera; lista jest trzymana lokalnie. */
  function setupCommandPalette() {
    var header = document.querySelector(".rj-shared-header");
    var right = header && header.querySelector(".header-right");
    if (!right || document.querySelector(".rj-command")) return;

    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "/css/platform-navigation.css?v=2";
    document.head.appendChild(css);

    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "rj-command-trigger";
    trigger.setAttribute("aria-label", "Szukaj aplikacji i stron RejHuba");
    trigger.setAttribute("aria-keyshortcuts", "Control+K Meta+K");

    var icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");
    icon.innerHTML = '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>';
    trigger.appendChild(icon);
    var triggerLabel = document.createElement("span");
    triggerLabel.className = "rj-command-trigger-label";
    triggerLabel.textContent = "Szukaj";
    trigger.appendChild(triggerLabel);
    var shortcut = document.createElement("kbd");
    shortcut.className = "rj-command-shortcut";
    shortcut.textContent = "Ctrl K";
    trigger.appendChild(shortcut);
    var menuButton = right.querySelector(".hamburger-btn");
    right.insertBefore(trigger, menuButton || null);

    var overlay = document.createElement("div");
    overlay.className = "rj-command";
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    var panel = document.createElement("section");
    panel.className = "rj-command-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "rj-command-title");
    var title = document.createElement("h2");
    title.id = "rj-command-title";
    title.className = "rj-command-title";
    title.textContent = "Dokąd chcesz przejść?";
    var searchWrap = document.createElement("label");
    searchWrap.className = "rj-command-search";
    var searchIcon = icon.cloneNode(true);
    searchIcon.setAttribute("aria-hidden", "true");
    searchWrap.appendChild(searchIcon);
    var input = document.createElement("input");
    input.type = "search";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.placeholder = "Szukaj aplikacji, funkcji lub strony…";
    input.setAttribute("aria-label", "Szukaj aplikacji, funkcji lub strony");
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-haspopup", "listbox");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", "rj-command-results");
    searchWrap.appendChild(input);
    var results = document.createElement("div");
    results.id = "rj-command-results";
    results.className = "rj-command-results";
    results.setAttribute("role", "listbox");
    results.setAttribute("aria-label", "Wyniki wyszukiwania");
    var footer = document.createElement("div");
    footer.className = "rj-command-footer";
    footer.textContent = "↑ ↓ wybierz   ·   Enter otwórz   ·   Esc zamknij";
    panel.appendChild(title);
    panel.appendChild(searchWrap);
    panel.appendChild(results);
    panel.appendChild(footer);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    var entries = [
      { name: "Strona główna", href: "/", detail: "Projekty i najważniejsze skróty", words: "home start główna" },
      { name: "Wszystkie aplikacje", href: "/aplikacje", detail: "Katalog aplikacji RejHuba", words: "katalog apps lista" },
      { name: "RejChat", href: "/rejchat", detail: "Czat publiczny i prywatne rozmowy", words: "czat wiadomości rozmowa dm community spolecznosc" },
      { name: "RejFile", href: "/rejfile", detail: "Wyślij plik lub notatkę", words: "plik wysyłanie udostępnianie" },
      { name: "RejShare", href: "/rejshare", detail: "Połącz urządzenia i prześlij plik lub tekst", words: "transfer plik tekst telefon komputer parowanie kod p2p" },
      { name: "RejSejf", href: "/rejsejf", detail: "Prywatne notatki i pliki", words: "sejf notatki przechowuj" },
      { name: "RejTools", href: "/rejtools", detail: "PDF, konwersje, QR i narzędzia", words: "pdf konwerter qr kalkulator" },
      { name: "ClassHub", href: "/classhub", detail: "Nauka, lekcje i fiszki", words: "nauka lekcje szkoła fiszki" },
      { name: "RejPlanner", href: "/rejplanner", detail: "Plan dnia, wydarzenia i zadania", words: "plan planer kalendarz zadania przypomnienia" },
      { name: "RejGames", href: "/rejgames", detail: "Gry przeglądarkowe", words: "gra gry zabawa" },
      { name: "RejMusic", href: "/rejmusic", detail: "Muzyka i odtwarzacze", words: "muzyka utwory audio" },
      { name: "RejMeme", href: "/rejmeme", detail: "Galeria memów społeczności", words: "memy galeria obrazki" },
      { name: "RejAsystent", action: "assistant", detail: "Otwórz asystenta w wyspie", words: "ai pytanie pomoc asystent" },
      { name: "Co nowego", href: "/co-nowego", detail: "Ostatnie zmiany i aktualizacje", words: "nowości aktualizacje changelog" },
      { name: "Profil i konto", href: "/profil", detail: "Ustawienia profilu i sesji", words: "konto logowanie profil" },
      { name: "Pobierz aplikację Android", href: "/pobierz", detail: "RejHub na telefonie", words: "apk android telefon instalacja" },
      { name: "Podróż", href: "/podroz", detail: "Otwórz projekt Podróż", words: "podróż travel" },
      { name: "Usługi", href: "/uslugi", detail: "Tworzenie stron i współpraca", words: "strony usługi oferta" }
    ];
    var selected = 0;
    var shown = [];
    var previousFocus = null;

    function normalize(value) {
      return String(value || "").toLocaleLowerCase("pl-PL").replace(/ł/g, "l").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }

    function render() {
      var query = normalize(input.value).trim();
      shown = entries.filter(function (entry) {
        return !query || normalize(entry.name + " " + entry.detail + " " + entry.words).indexOf(query) !== -1;
      });
      selected = Math.min(selected, Math.max(0, shown.length - 1));
      results.replaceChildren();
      if (!shown.length) {
        input.removeAttribute("aria-activedescendant");
        var empty = document.createElement("p");
        empty.className = "rj-command-empty";
        empty.textContent = "Nic tu nie pasuje. Spróbuj innego hasła.";
        results.appendChild(empty);
        return;
      }
      input.setAttribute("aria-activedescendant", "rj-command-option-" + selected);
      shown.forEach(function (entry, index) {
        var button = document.createElement("button");
        button.type = "button";
        button.id = "rj-command-option-" + index;
        button.className = "rj-command-result" + (index === selected ? " is-selected" : "");
        button.setAttribute("role", "option");
        button.setAttribute("aria-selected", index === selected ? "true" : "false");
        var copy = document.createElement("span");
        copy.className = "rj-command-result-copy";
        var name = document.createElement("strong");
        name.textContent = entry.name;
        var detail = document.createElement("small");
        detail.textContent = entry.detail;
        copy.appendChild(name);
        copy.appendChild(detail);
        var arrow = document.createElement("span");
        arrow.className = "rj-command-arrow";
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "↗";
        button.appendChild(copy);
        button.appendChild(arrow);
        button.addEventListener("mouseenter", function () { selected = index; paintSelection(); });
        button.addEventListener("click", function () { activate(entry); });
        results.appendChild(button);
      });
    }

    function paintSelection() {
      Array.prototype.forEach.call(results.querySelectorAll(".rj-command-result"), function (button, index) {
        var active = index === selected;
        button.classList.toggle("is-selected", active);
        button.setAttribute("aria-selected", active ? "true" : "false");
      });
      var current = results.querySelectorAll(".rj-command-result")[selected];
      if (current) input.setAttribute("aria-activedescendant", current.id);
      else input.removeAttribute("aria-activedescendant");
      if (current && typeof current.scrollIntoView === "function") current.scrollIntoView({ block: "nearest" });
    }

    function activate(entry) {
      close();
      if (entry.action === "assistant") {
        if (window.RejIsland && typeof window.RejIsland.openAssistant === "function") {
          window.RejIsland.openAssistant();
          return;
        }
        var assistant = document.querySelector('[data-island="assistant"]');
        if (assistant) assistant.click();
        return;
      }
      if (entry.href) window.location.href = entry.href;
    }

    function open() {
      if (!overlay.hidden) return;
      previousFocus = document.activeElement;
      overlay.hidden = false;
      overlay.setAttribute("aria-hidden", "false");
      input.setAttribute("aria-expanded", "true");
      document.documentElement.classList.add("rj-command-open");
      input.value = "";
      render();
      window.requestAnimationFrame(function () { overlay.classList.add("is-open"); input.focus(); });
    }

    function close() {
      if (overlay.hidden) return;
      overlay.classList.remove("is-open");
      overlay.hidden = true;
      overlay.setAttribute("aria-hidden", "true");
      input.setAttribute("aria-expanded", "false");
      document.documentElement.classList.remove("rj-command-open");
      if (previousFocus && typeof previousFocus.focus === "function") previousFocus.focus();
    }

    trigger.addEventListener("click", open);
    input.addEventListener("input", function () { selected = 0; render(); });
    input.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (shown.length) {
          selected = (selected + (event.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length;
          paintSelection();
        }
      } else if (event.key === "Enter" && shown[selected]) {
        event.preventDefault();
        activate(shown[selected]);
      } else if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    });
    overlay.addEventListener("click", function (event) { if (event.target === overlay) close(); });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Tab" && !overlay.hidden) {
        var focusable = Array.prototype.slice.call(panel.querySelectorAll("input, button:not([disabled])"));
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
          event.preventDefault();
          if (last) last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
          event.preventDefault();
          if (first) first.focus();
        }
      }
      if ((event.ctrlKey || event.metaKey) && String(event.key).toLowerCase() === "k") {
        event.preventDefault();
        if (overlay.hidden) open(); else close();
      } else if (event.key === "Escape" && !overlay.hidden) {
        close();
      }
    });
  }

  function start() {
    setupAdminOnly();
    setupMenu();
    setupAppLauncher();
    setupAppBar();
    setupMore();
    setupCurrent();
    revealCurrentShortcut();
    setupCommandPalette();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  /* Nie kolidujemy z `js/topbar-split.js`, który trzyma `RejTopbar.refresh`. */
  window.RejTopbarPaint = start;
})(window, document);
