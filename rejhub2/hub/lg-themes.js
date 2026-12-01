/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Kopiowanie i ponowne użycie bez pisemnej zgody zabronione. Licencja: /LICENSE, /licencja */
/* ==========================================================================
   RejHub 2.0 — sceny, wybór motywu, soczewka hero, Lab, Compare, Anatomy,
   Motion. Vanilla port z advanced-liquid-glass-website (Scene.tsx,
   Nav.tsx, Hero.tsx, Compare.tsx, Lab.tsx, Themes.tsx, Anatomy.tsx,
   Motion.tsx).

   - SceneBackdrop: stałe tło z animowanym przejściem „kołowym” między
     motywami (clip-path circle od miejsca kliknięcia).
   - Art: 10 scen (aurora/sunset/neon/ocean/porcelain/candy/noir/iris/
     alpine/tokyo) + Marquee „LIQUID GLASS ✦ REFRAKCJA ✦ SZKŁO ✦ …”.
   - StageBg: tła scen demonstracyjnych (text/stripes/grid/checker/
     gradient/dots/iris/alpine/tokyo/aurora/sunset).
   - Nav: pływająca pigułka z wskaźnikiem + przycisk palety (10 motywów).
   - Hero: soczewka podążająca za kursorem (loupe), przytrzymanie
     powiększa, pływające kule, chipy.
   - Compare: blur kontra szkło (przeciągany obiekt nad planszą).
   - Lab: ponad 15 parametrów w czasie rzeczywistym + presety + JSON.
   - Themes: 10 kart motywów.
   - Anatomy: 6 profili krawędzi + mapy przemieszczeń i odbić.
   - Motion: orbity, morfing, krople z fizyką.

   Wszystko wstrzykiwane przez JS, więc statyczny HTML (topbar) zostaje
   identyczny na każdej stronie — test topbar.test.js przechodzi.
   ========================================================================== */
(function (window, document) {
  "use strict";
  if (window.RJLiquidGlassThemes) return;

  var WORDS = "LIQUID GLASS ✦ REFRAKCJA ✦ SZKŁO ✦ DYSPERSJA ✦ ";
  var slits = "linear-gradient(to bottom,#000 52%,transparent 52% 58%,#000 58% 64%,transparent 64% 71%,#000 71% 77%,transparent 77% 85%,#000 85% 91%,transparent 91% 100%)";

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html !== undefined) n.innerHTML = html;
    return n;
  }
  function hubUrl(name) {
    /* /hub/ działa na Vercelu (root = rejhub2/) i na GitHub Pages (hub/ w root). */
    return "/hub/" + name;
  }

  /* ---------- Art (Scene.tsx) ---------- */
  function blob(c, size, x, y, anim, dur) {
    var d = el("div", "lg2-blob");
    d.style.left = x; d.style.top = y; d.style.width = size; d.style.height = size;
    d.style.background = "radial-gradient(circle at 50% 50%, " + c + " 0%, transparent 68%)";
    d.style.animation = anim + " " + dur + "s ease-in-out infinite";
    return d;
  }
  function photo(src) {
    var d = el("div", "lg2-photo");
    d.style.backgroundImage = "url(" + src + ")";
    return d;
  }
  function art(id) {
    var wrap = el("div");
    wrap.style.position = "absolute"; wrap.style.inset = "0"; wrap.style.overflow = "hidden";
    if (id === "aurora") {
      wrap.className = "lg2-art-aurora";
      wrap.appendChild(blob("#22d3ee", "70vmax", "-10vw", "-20vh", "lg2-drift1", 28));
      wrap.appendChild(blob("#8b5cf6", "65vmax", "40vw", "-10vh", "lg2-drift2", 34));
      wrap.appendChild(blob("#34d399", "60vmax", "10vw", "40vh", "lg2-drift3", 40));
      wrap.appendChild(blob("#f0abfc", "40vmax", "60vw", "50vh", "lg2-drift1", 46));
      var dots = el("div");
      dots.style.cssText = "position:absolute;inset:0;opacity:.55;background-image:radial-gradient(rgba(255,255,255,.85) 1.6px, transparent 2.2px),radial-gradient(rgba(255,255,255,.5) 1.2px, transparent 1.8px);background-size:34px 34px,34px 34px;background-position:0 0,17px 17px";
      wrap.appendChild(dots);
    } else if (id === "sunset") {
      wrap.className = "lg2-art-sunset";
      var sun = el("div");
      sun.style.cssText = "position:absolute;left:50%;top:24%;aspect-ratio:1;width:52vmin;transform:translateX(-50%);border-radius:9999px;background:linear-gradient(180deg,#fff7ad,#ff9a3c 45%,#ff2d75);-webkit-mask-image:" + slits + ";mask-image:" + slits + ";animation:lg2-float 12s ease-in-out infinite;box-shadow:0 0 120px 30px rgba(255,120,60,.55)";
      wrap.appendChild(sun);
      ["#2b0a4d", "#3c0f5e", "#18052e"].forEach(function (c, i) {
        var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 1200 300");
        svg.setAttribute("preserveAspectRatio", "none");
        svg.style.cssText = "position:absolute;bottom:" + (-i * 4) + "vh;left:0;height:40vh;width:200%;animation:lg2-wave " + (60 + i * 25) + "s linear infinite" + (i % 2 ? " reverse" : "");
        var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", "M0 200 L100 120 L200 190 L330 70 L450 180 L560 110 L700 200 L800 90 L920 190 L1050 100 L1200 200 L1200 300 L0 300 Z");
        path.setAttribute("fill", c);
        path.setAttribute("opacity", String([0.55, 0.75, 1][i]));
        svg.appendChild(path);
        wrap.appendChild(svg);
      });
    } else if (id === "neon") {
      wrap.className = "lg2-art-neon";
      var sun2 = el("div");
      sun2.style.cssText = "position:absolute;left:50%;top:8%;aspect-ratio:1;width:46vmin;transform:translateX(-50%);border-radius:9999px;background:linear-gradient(180deg,#fff200,#ff2fb4 60%,#7a00ff);-webkit-mask-image:" + slits + ";mask-image:" + slits + ";box-shadow:0 0 160px 40px rgba(255,40,200,.5);animation:lg2-float 10s ease-in-out infinite";
      wrap.appendChild(sun2);
      [8, 22, 70, 84].forEach(function (l, i) {
        var b = el("div");
        b.style.cssText = "position:absolute;bottom:45%;width:5vw;border-radius:6px 6px 0 0;left:" + l + "%;height:" + (14 + (i % 3) * 8) + "vh;background:linear-gradient(180deg,#22d3ee33,#0b0221);border:1px solid #22d3ee88;box-shadow:0 0 24px #22d3ee55";
        wrap.appendChild(b);
      });
      var gridWrap = el("div");
      gridWrap.style.cssText = "position:absolute;left:0;right:0;bottom:0;height:45%;overflow:hidden;perspective:380px";
      var grid = el("div");
      grid.style.cssText = "position:absolute;left:-50%;top:0;height:260%;width:200%;transform-origin:top;transform:rotateX(62deg);background-image:linear-gradient(rgba(255,60,210,.9) 2px,transparent 2px),linear-gradient(90deg,rgba(34,211,238,.85) 2px,transparent 2px);background-size:64px 64px;animation:lg2-gridMove 1.6s linear infinite";
      gridWrap.appendChild(grid);
      wrap.appendChild(gridWrap);
      var horizon = el("div");
      horizon.style.cssText = "position:absolute;left:0;right:0;top:55%;height:4px;background:#e879f9;box-shadow:0 0 30px 8px rgba(255,60,210,.8)";
      wrap.appendChild(horizon);
    } else if (id === "ocean") {
      wrap.className = "lg2-art-ocean";
      var rays = el("div");
      rays.style.cssText = "position:absolute;top:-25%;left:0;height:150%;width:100%;opacity:.7;background:repeating-conic-gradient(from 168deg at 50% -10%, rgba(255,255,255,0) 0 3deg, rgba(255,255,255,.22) 3deg 6deg);-webkit-mask-image:linear-gradient(180deg,#000,transparent 75%);mask-image:linear-gradient(180deg,#000,transparent 75%);animation:lg2-float 14s ease-in-out infinite";
      wrap.appendChild(rays);
      for (var i = 0; i < 3; i++) {
        var svg2 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg2.setAttribute("viewBox", "0 0 1200 120");
        svg2.setAttribute("preserveAspectRatio", "none");
        svg2.style.cssText = "position:absolute;left:0;width:200%;top:" + (30 + i * 20) + "%;height:24vh;animation:lg2-wave " + (22 + i * 10) + "s linear infinite" + (i % 2 ? " reverse" : "");
        var p2 = document.createElementNS("http://www.w3.org/2000/svg", "path");
        p2.setAttribute("d", "M0 60 Q150 0 300 60 T600 60 T900 60 T1200 60 V120 H0 Z");
        p2.setAttribute("fill", "rgba(255,255,255,.07)");
        p2.setAttribute("stroke", "rgba(255,255,255,.45)");
        p2.setAttribute("stroke-width", "2");
        svg2.appendChild(p2);
        wrap.appendChild(svg2);
      }
      for (var j = 0; j < 16; j++) {
        var b2 = el("span");
        var sz = 14 + ((j * 13) % 40);
        b2.style.cssText = "position:absolute;bottom:-10vh;border-radius:9999px;border:1px solid rgba(255,255,255,.5);left:" + ((j * 37) % 100) + "%;width:" + sz + "px;height:" + sz + "px;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.5),rgba(255,255,255,.05));animation:lg2-bubble " + (14 + (j % 6) * 3) + "s linear infinite;animation-delay:" + (-j * 2.3) + "s";
        wrap.appendChild(b2);
      }
    } else if (id === "porcelain") {
      wrap.className = "lg2-art-porcelain";
      var shapes = [
        ["left:6%;top:10%;width:44vmin;height:44vmin;border-radius:9999px;background:#ff4d2e", "lg2-float 16s ease-in-out infinite"],
        ["right:8%;top:28%;width:40vmin;height:40vmin;border-radius:100% 0 0 0;background:#1f3bff", "lg2-floatB 18s ease-in-out infinite"],
        ["bottom:8%;left:28%;width:52vmin;height:26vmin;border-radius:9999px;background:#ffd400", "lg2-float 20s ease-in-out infinite"],
        ["bottom:14%;right:10%;width:32vmin;height:32vmin;border-radius:9999px;border:7vmin solid #111", "lg2-floatB 14s ease-in-out infinite"],
        ["left:40%;top:6%;width:30vmin;height:30vmin;background:repeating-linear-gradient(45deg,#111 0 8px,transparent 8px 22px)", "lg2-float 22s ease-in-out infinite"],
        ["left:4%;bottom:10%;width:18vmin;height:18vmin;transform:rotate(12deg);border-radius:24px;background:#ff8fc7", "lg2-floatB 19s ease-in-out infinite"]
      ];
      shapes.forEach(function (s) {
        var d = el("div");
        d.style.cssText = "position:absolute;" + s[0] + ";animation:" + s[1];
        wrap.appendChild(d);
      });
    } else if (id === "candy") {
      wrap.className = "lg2-art-candy";
      [["#ff7ac6", "38vmin", "6%", "8%", "lg2-drift1", 30], ["#7cc8ff", "46vmin", "62%", "6%", "lg2-drift2", 36], ["#9bf5c5", "34vmin", "18%", "56%", "lg2-drift3", 32], ["#ffe27a", "30vmin", "70%", "58%", "lg2-drift1", 38], ["#c9a6ff", "26vmin", "46%", "30%", "lg2-drift2", 26]].forEach(function (a) {
        var d = el("div");
        d.style.cssText = "position:absolute;border-radius:9999px;left:" + a[2] + ";top:" + a[3] + ";width:" + a[1] + ";height:" + a[1] + ";background:radial-gradient(circle at 32% 28%, #fff 0 6%, " + a[0] + " 7% 68%, rgba(0,0,0,.12) 100%);animation:" + a[4] + " " + a[5] + "s ease-in-out infinite";
        wrap.appendChild(d);
      });
      var dots2 = el("div");
      dots2.style.cssText = "position:absolute;inset:0;opacity:.5;background-image:radial-gradient(rgba(255,255,255,.9) 6px, transparent 7px);background-size:56px 56px";
      wrap.appendChild(dots2);
    } else if (id === "noir") {
      wrap.className = "lg2-art-noir";
      var d1 = el("div");
      d1.style.cssText = "position:absolute;inset:0;background-image:repeating-linear-gradient(115deg, rgba(255,255,255,.3) 0 14px, transparent 14px 46px);background-size:200px 200px;animation:lg2-diagMove 14s linear infinite";
      wrap.appendChild(d1);
      var d2 = el("div");
      d2.style.cssText = "position:absolute;inset:0;background-image:repeating-linear-gradient(25deg, rgba(255,255,255,.12) 0 2px, transparent 2px 28px)";
      wrap.appendChild(d2);
      var d3 = el("div");
      d3.style.cssText = "position:absolute;inset:0;background:radial-gradient(circle at 50% 40%, transparent 0, rgba(0,0,0,.6) 80%)";
      wrap.appendChild(d3);
    } else if (id === "iris") {
      wrap.appendChild(photo(hubUrl("iris.jpg")));
    } else if (id === "alpine") {
      wrap.appendChild(photo(hubUrl("alpine.jpg")));
    } else if (id === "tokyo") {
      wrap.appendChild(photo(hubUrl("tokyo.jpg")));
    }
    return wrap;
  }

  function marquee() {
    var m = el("div", "lg2-marquee");
    var defs = [
      { top: "5%", dir: "left", dur: 70, fill: false },
      { top: "36%", dir: "right", dur: 90, fill: true },
      { top: "67%", dir: "left", dur: 80, fill: false }
    ];
    defs.forEach(function (d) {
      var row = el("div", "lg2-marquee-row", WORDS.repeat(6));
      row.style.top = d.top;
      row.style.fontSize = "17vh";
      row.style.webkitTextStroke = "3px var(--ink)";
      row.style.color = d.fill ? "var(--ink)" : "transparent";
      row.style.opacity = d.fill ? "0.5" : "1";
      row.style.animation = "lg2-marquee-" + d.dir + " " + d.dur + "s linear infinite";
      m.appendChild(row);
    });
    return m;
  }

  /* ---------- SceneBackdrop ---------- */
  var backdrop = null;
  var layers = [];
  var layerKey = 0;
  function ensureBackdrop() {
    if (backdrop) return backdrop;
    backdrop = el("div", "lg2-scene-backdrop");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.insertBefore(backdrop, document.body.firstChild);
    /* Klasa na <html> = „scena istnieje”: CSS zdejmuje starą tapetę i zasłonę
       bez zależności od kolejności malowania warstw ujemnych. */
    document.documentElement.classList.add("lg2-scene-on");
    var id = window.RJLiquidGlass2 ? window.RJLiquidGlass2.getTheme().id : "aurora";
    layers = [{ key: 0, id: id }];
    renderLayers(false);
    var scrim = el("div", "lg2-scene-scrim");
    scrim.style.background = "var(--scrim)";
    backdrop.appendChild(scrim);
    backdrop.__scrim = scrim;
    return backdrop;
  }
  function renderLayers(reveal) {
    if (!backdrop) return;
    var old = backdrop.querySelectorAll(".lg2-scene-layer");
    for (var i = 0; i < old.length; i++) old[i].remove();
    var scrim = backdrop.__scrim;
    layers.forEach(function (l) {
      var layer = el("div", "lg2-scene-layer");
      layer.appendChild(art(l.id));
      layer.appendChild(marquee());
      if (reveal && l.key > 0) {
        layer.classList.add("is-revealing");
        layer.style.setProperty("--cx", l.x + "%");
        layer.style.setProperty("--cy", l.y + "%");
      }
      backdrop.insertBefore(layer, scrim);
    });
  }
  function setScene(id, origin) {
    ensureBackdrop();
    var last = layers[layers.length - 1];
    if (last && last.id === id) return;
    layers = [{ key: last ? last.key : 0, id: last ? last.id : id }, { key: (last ? last.key : 0) + 1, id: id, x: origin ? origin.x : 50, y: origin ? origin.y : 50 }];
    renderLayers(true);
    setTimeout(function () {
      layers = layers.slice(-1);
      renderLayers(false);
    }, 1400);
  }

  /* ---------- Przełącznik motywów w topbarze RejHuba ----------
     Motywy z przykładu zostają, ale mieszka w TWOJEJ nawigacji — żadnej
     pływającej pigułki z sekcjami demo. Na stronach bez topbaru spada do
     małego przycisku w rogu. */
  function buildThemeSwitcher() {
    if (document.querySelector(".lg2-theme-btn")) return;
    var nav = document.querySelector(".site-nav");
    var host = nav || document.querySelector(".header-right") || document.querySelector(".site-header, .rj-shared-header, .topbar");
    var wrap = el("span", "lg2-theme-wrap");
    var btn = el("button", "lg2-theme-btn lg2-press" + (nav ? " nav-icon-link" : ""));
    btn.type = "button";
    btn.setAttribute("aria-label", "Zmień motyw strony");
    btn.setAttribute("title", "Zmień motyw strony");
    btn.innerHTML = '<svg class="ui-icon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.4-2.1-.7-1.3.1-2.9 1.6-2.9H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7" r="1" fill="currentColor"/><circle cx="15" cy="7.5" r="1" fill="currentColor"/></svg>' + (nav ? '<span class="nav-label">Motyw</span>' : '');
    wrap.appendChild(btn);
    if (!nav) wrap.classList.add("lg2-theme-float");
    var panel = null;
    function closePanel() { if (panel) { panel.remove(); panel = null; } }
    function mark() {
      if (!panel || !window.RJLiquidGlass2) return;
      var cur = window.RJLiquidGlass2.getTheme().id;
      var items = panel.querySelectorAll(".lg2-theme-item");
      for (var i = 0; i < items.length; i++) items[i].classList.toggle("is-current", items[i].getAttribute("data-lg2-theme") === cur);
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (panel) { closePanel(); return; }
      panel = el("div", "lg2-theme-panel");
      panel.setAttribute("data-lg2", "");
      panel.setAttribute("data-lg2-radius", "28");
      panel.setAttribute("data-lg2-bezel", "26");
      panel.setAttribute("data-lg2-depth", "28");
      panel.setAttribute("data-lg2-blur", "3");
      panel.setAttribute("data-lg2-tint-opacity", "0.07");
      panel.appendChild(el("div", "lg2-theme-panel-title", "Motyw strony"));
      var grid = el("div", "lg2-theme-grid");
      var themes = window.RJLiquidGlass2 ? window.RJLiquidGlass2.THEMES : [];
      themes.forEach(function (t) {
        var item = el("button", "lg2-theme-item");
        item.type = "button";
        item.setAttribute("data-lg2-theme", t.id);
        var sw = el("span", "lg2-theme-swatch");
        sw.style.background = t.swatch;
        item.appendChild(sw);
        item.appendChild(document.createTextNode(t.name));
        item.addEventListener("click", function (ev) {
          var origin = { x: (ev.clientX / window.innerWidth) * 100, y: (ev.clientY / window.innerHeight) * 100 };
          if (window.RJLiquidGlass2) window.RJLiquidGlass2.setTheme(t.id, origin);
          closePanel();
        });
        grid.appendChild(item);
      });
      panel.appendChild(grid);
      /* Ruch tła = refrakcja przeliczana co klatkę = koszty. Domyślnie OFF,
         przełącznik zapamiętany w localStorage["lg-motion"]. */
      var foot = el("div", "lg2-theme-foot");
      var mbtn = el("button", "lg2-theme-motion");
      mbtn.type = "button";
      function paintMotion() {
        var onM = document.documentElement.classList.contains("lg2-motion");
        mbtn.textContent = onM ? "Ruch tła: wł." : "Ruch tła: wył.";
        mbtn.setAttribute("aria-pressed", onM ? "true" : "false");
      }
      mbtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var onM = document.documentElement.classList.toggle("lg2-motion");
        try { localStorage.setItem("lg-motion", onM ? "1" : "0"); } catch (err) {}
        paintMotion();
      });
      paintMotion();
      foot.appendChild(mbtn);
      panel.appendChild(foot);
      wrap.appendChild(panel);
      mark();
      if (window.RJLiquidGlass2) window.RJLiquidGlass2.initGlass(panel);
    });
    document.addEventListener("click", closePanel);
    if (nav) {
      var more = nav.querySelector(".nav-more");
      if (more) nav.insertBefore(wrap, more); else nav.appendChild(wrap);
    } else if (host) {
      host.appendChild(wrap);
    } else {
      document.body.appendChild(wrap);
    }
  }


  /* ---------- Reveal ----------
     Delikatne wejście treści z przykładu. Nakładamy je na ISTNIEJĄCE
     elementy strony (nagłówki sekcji, karty, hero), nie na żadne demo. */
  var REVEAL_AUTO = ".hero-copy, .hero-copy > *, .profile-card, .rj-home-stats, main section > .container > h2, main section > .container > .section-head, .rjapps-strip .rjapp-card, .origins .project-card, .rj-club .container > *, .comm-cta .container > *";
  function initReveal(root) {
    var scope = root || document;
    var list = scope.querySelectorAll ? scope.querySelectorAll(".lg2-reveal") : [];
    if (!list.length && scope === document) {
      var auto = document.querySelectorAll(REVEAL_AUTO);
      for (var a = 0; a < auto.length; a++) {
        if (!auto[a].classList.contains("lg2-reveal")) auto[a].classList.add("lg2-reveal");
      }
      list = document.querySelectorAll(".lg2-reveal");
    }
    if (!("IntersectionObserver" in window)) {
      for (var i = 0; i < list.length; i++) list[i].classList.add("is-on");
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.remove("is-off");
          e.target.classList.add("is-on");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.05 });
    for (var j = 0; j < list.length; j++) {
      list[j].classList.add("is-off");
      io.observe(list[j]);
    }
  }

  /* ---------- auto-szkło na istniejących powierzchniach RejHuba ----------
     Lista odpowiada powierzchniom, które stare warstwy (lg-panels.css,
     lg-v2.css) już traktowały jak szkło — dzięki temu każda podstrona
     dostaje nowy materiał, a nie tylko strona główna. */
  var SURFACES = [
    /* nagłówek i jego panele */
    ".site-header", ".rj-shared-header", ".topbar", ".nav-more-panel",
    ".rj-chat-alert-panel", ".rj-header-profile", ".mobile-menu",
    /* hero i karty */
    ".hero", ".profile-card", ".project-card", ".rjapp-card", ".glass-card",
    ".rjapp-hero", ".tools-hero", ".services-hero", ".rjc-hero",
    ".partner-hero", ".lic-hero", ".cn-hero", ".lic-card",
    /* paski narzędzi i statystyki */
    ".toolbar", ".projects-toolbar", ".board-toolbar", ".rj-home-stats",
    ".rj-home-stats-inner", ".header-metrics", ".rj-panel",
    /* treści podstron (nauka, narzędzia, pliki) */
    ".rjc-note-definitions", ".rjc-note-everyday", ".rjc-note-compare",
    ".rjc-bio-point", ".rjc-bio-sidebar", ".rjc-bio-lesson", ".rjc-bio-quiz",
    ".e-topic", ".e-lesson", ".lesson-card", ".topic-card", ".note-card",
    /* usługi, społeczność, konto, partnerstwo */
    ".services-window", ".services-window-top", ".comm-online-card",
    ".rejchat-rules", ".rejchat-info-tip", ".comm-auth-inner", ".comm-card",
    ".comm-composer", ".comm-chat", ".account-benefits", ".partner-option",
    ".partner-form-card", ".auth-card", ".adm-card", ".kpi-card", ".wid-card",
    /* reklamy boczne, wyspa, stopka, panele nawigacji */
    ".rj-mobile-ads-frame", ".rj-mobile-ad", ".site-footer",
    ".nav-more-panel", ".rj-header-profile", ".mobile-menu",
    ".rj-chat-alert-panel", ".comm-cta .container > div"
  ].join(",");

  /* Refrakcja kosztuje: każdy panel to filtr SVG + backdrop-filter.
     Dlatego mamy limit i nie szklimy niczego, co już siedzi w szkle. */
  /* Refrakcja kosztuje klatki: im więcej tafli z filtrem SVG, tym łatwiej
     strona gubi fps i własny guard (tryb ziemniaka) wyłączy szkło.
     Dlatego szklimy tylko najważniejsze powierzchnie nad foldem. */
  var MAX_AUTO_SURFACES = 3;

  function autoGlass() {
    if (!window.RJLiquidGlass2) return;
    var list = document.querySelectorAll(SURFACES);
    var added = 0;
    for (var i = 0; i < list.length; i++) {
      var elx = list[i];
      if (elx.hasAttribute("data-lg2")) continue;
      /* Szkło w szkle wygląda źle i kosztuje podwójnie. */
      if (elx.closest && elx.closest("[data-lg2]")) continue;
      if (elx.querySelector && elx.querySelector("[data-lg2]")) continue;
      /* Nakładka startowa i dynamiczna wyspa mają własne materiały. */
      if (elx.closest && elx.closest("#rj-page-loader, #rj-island-root, .card-preview")) continue;
      /* Zbyt małe elementy nie mają czego uginać. */
      if (elx.offsetWidth && elx.offsetWidth < 60) continue;
      var isHeader = elx.classList.contains("site-header") || elx.classList.contains("rj-shared-header") || elx.classList.contains("topbar");
      /* Nagłówek jest na każdej stronie i musi mieć szkło zawsze — limit
         dotyczy tylko reszty powierzchni (strona główna ma ich dużo
         własnych, z markupu Laboratorium). */
      /* limit egzekwuje przejście w lg2-lite wyżej — nie przerywamy pętli,
         żeby wszystkie pozostałe panele dostały materiał lite. */
      var isHero = /hero/.test(elx.className || "");
      var isCard = /card|option|benefits|window|panel/.test(elx.className || "");
      /* Poza limitem: materiał szkła BEZ filtra (lg2-lite) — czysto, tanio. */
      if (!isHeader && added >= MAX_AUTO_SURFACES) { elx.classList.add("lg2-lite"); continue; }
      if (isHero) elx.setAttribute("data-lg2-lens", "");
      elx.setAttribute("data-lg2", "");
      elx.setAttribute("data-lg2-radius", isHeader ? "20" : (isHero ? "32" : (isCard ? "22" : "28")));
      elx.setAttribute("data-lg2-bezel", isHeader ? "22" : "28");
      elx.setAttribute("data-lg2-depth", isHeader ? "22" : "30");
      elx.setAttribute("data-lg2-blur", isHeader ? "2" : (isHero ? "2.5" : "1.5"));
      elx.setAttribute("data-lg2-tint-opacity", isHero ? "0.06" : "0.07");
      elx.setAttribute("data-lg2-dispersion", "0.25");
      added++;
    }
    if (added) window.RJLiquidGlass2.initGlass(document);
  }

  /* Karty projektów i wpisy społeczności ładują się z danych (fetch/RPC) —
     obserwujemy DOM i dokładamy szkło każdemu nowemu panelowi. */
  function watchGlass() {
    if (!("MutationObserver" in window) || !document.body) return;
    var timer = 0;
    var mo = new MutationObserver(function () {
      if (timer) return;
      timer = window.setTimeout(function () {
        timer = 0;
        autoGlass();
      }, 220);
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- samonaprawa silnika ----------
     Jeśli lg-engine.js nie wykonał się (404 z cache, zablokowany skrypt,
     wyjątek parse’u), motywy i szkło milkną, a strona wygląda „jak stara”.
     Dociągamy silnik jeszcze raz i dopinamy wszystko, co od niego zależy. */
  function healEngine(done) {
    if (window.RJLiquidGlass2) { done(); return; }
    var s = document.createElement("script");
    s.src = "/hub/lg-engine.js?v=10";
    s.onload = function () { done(); };
    s.onerror = function () { done(); };
    document.head.appendChild(s);
  }

  /* Ruch tła tylko na życzenie: animowane tło za szkłem = refrakcja liczona
     co klatkę („mega zacina”). Statyczna tkanina = filtry liczone raz. */
  try {
    if (localStorage.getItem("lg-motion") === "1") document.documentElement.classList.add("lg2-motion");
  } catch (err) {}

  /* ---------- start ---------- */
  /* Każda sekcja startuje osobno: brak jednej (np. Laboratory tylko na
     stronie głównej) nie może wyłączyć motywów ani refrakcji kart. */
  function safely(name, fn) {
    try { fn(); } catch (err) {
      if (window.console && console.warn) console.warn("[lg2] " + name + ": " + (err && err.message ? err.message : err));
    }
  }

  function start() {
    safely("scena", ensureBackdrop);
    safely("przełącznik motywów", buildThemeSwitcher);
    safely("reveal", function () { initReveal(document); });
    /* Auto-szkło startuje po pierwszym rysowaniu i po warmupie loadera —
       nie dokładamy kosztu refrakcji do startu strony. */
    var idle = window.requestIdleCallback || function (fn) { return window.setTimeout(fn, 1200); };
    idle(function () {
      healEngine(function () {
        safely("auto-szkło", autoGlass);
        if (window.RJLiquidGlass2) safely("silnik po naprawie", function () { window.RJLiquidGlass2.initGlass(document); });
      });
    }, { timeout: 2500 });
    safely("obserwator szkła", watchGlass);
    if (window.RJLiquidGlass2) safely("silnik", function () { window.RJLiquidGlass2.initGlass(document); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.RJLiquidGlassThemes = {
    setScene: setScene,
    autoGlass: autoGlass,
    initReveal: initReveal
  };
})(window, document);
