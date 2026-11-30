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
      dots.style.cssText = "position:absolute;inset:0;opacity:.4;background-image:radial-gradient(rgba(255,255,255,.7) 1px, transparent 1.4px);background-size:34px 34px";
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
      row.style.webkitTextStroke = "2px var(--ink)";
      row.style.color = d.fill ? "var(--ink)" : "transparent";
      row.style.opacity = d.fill ? "0.35" : "1";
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

  /* ---------- StageBg ---------- */
  function stageBg(kind) {
    var base = el("div", "lg2-stage");
    if (kind === "text") {
      base.classList.add("lg2-stage-text");
      for (var i = 0; i < 6; i++) {
        var row = el("div");
        row.style.cssText = "position:absolute;left:0;width:max-content;white-space:nowrap;font-weight:900;text-transform:uppercase;line-height:1;letter-spacing:-0.03em;top:" + (i * 17 - 2) + "%;font-size:clamp(44px,9vh,92px);color:" + (i % 2 ? "transparent" : "rgba(255,255,255,.88)") + (i % 2 ? ";-webkit-text-stroke:2px rgba(255,255,255,.85)" : "") + ";animation:lg2-marquee-" + (i % 2 ? "right" : "left") + " " + (40 + i * 7) + "s linear infinite";
        row.textContent = "Liquid Glass ✦ Refrakcja ✦ Szkło ✦ ".repeat(6);
        base.appendChild(row);
      }
    } else if (kind === "stripes") {
      base.classList.add("lg2-stage-stripes");
      var s = el("div");
      s.style.cssText = "position:absolute;inset:0;background-image:repeating-linear-gradient(90deg,#fff 0 16px,#0a0a0a 16px 32px);background-size:128px 100%;animation:lg2-stripeMove 6s linear infinite";
      base.appendChild(s);
      var tint = el("div");
      tint.style.cssText = "position:absolute;inset:0;mix-blend-mode:multiply;background:linear-gradient(135deg,#ff2d95,#ffb800 40%,#00d9ff 75%,#7c3aed)";
      base.appendChild(tint);
    } else if (kind === "grid") {
      base.classList.add("lg2-stage-grid");
      var g = el("div");
      g.style.cssText = "position:absolute;inset:0;background-image:linear-gradient(rgba(56,189,248,.8) 2px,transparent 2px),linear-gradient(90deg,rgba(244,114,182,.8) 2px,transparent 2px);background-size:44px 44px;animation:lg2-gridMove 4s linear infinite";
      base.appendChild(g);
      var glow = el("div");
      glow.style.cssText = "position:absolute;inset:0;background:radial-gradient(circle at 30% 30%,rgba(124,58,237,.5),transparent 55%)";
      base.appendChild(glow);
    } else if (kind === "checker") {
      base.classList.add("lg2-stage-checker");
      var c = el("div");
      c.style.cssText = "position:absolute;inset:0;background-image:conic-gradient(#ff3d81 25%, #fff 0 50%, #2563eb 0 75%, #ffd400 0);background-size:72px 72px;animation:lg2-diagMove 9s linear infinite";
      base.appendChild(c);
    } else if (kind === "dots") {
      base.classList.add("lg2-stage-dots");
      var d = el("div");
      d.style.cssText = "position:absolute;inset:0;background-image:radial-gradient(#fff 5px, transparent 6px);background-size:40px 40px;animation:lg2-diagMove 12s linear infinite";
      base.appendChild(d);
    } else if (kind === "gradient") {
      base.classList.add("lg2-stage-gradient");
      base.appendChild(blob("#ff2d95", "80%", "-10%", "-20%", "lg2-drift1", 14));
      base.appendChild(blob("#22d3ee", "80%", "40%", "10%", "lg2-drift2", 16));
      base.appendChild(blob("#ffd400", "60%", "10%", "40%", "lg2-drift3", 18));
      var lines = el("div");
      lines.style.cssText = "position:absolute;inset:0;opacity:.6;background-image:repeating-linear-gradient(0deg, rgba(255,255,255,.35) 0 2px, transparent 2px 22px)";
      base.appendChild(lines);
    } else if (kind === "iris" || kind === "alpine" || kind === "tokyo") {
      base.appendChild(photo(hubUrl(kind + ".jpg")));
    } else if (kind === "aurora") {
      base.style.background = "#050816";
      base.appendChild(blob("#22d3ee", "90%", "-20%", "-30%", "lg2-drift1", 16));
      base.appendChild(blob("#8b5cf6", "80%", "40%", "0%", "lg2-drift2", 18));
      base.appendChild(blob("#34d399", "70%", "10%", "40%", "lg2-drift3", 20));
    } else if (kind === "sunset") {
      base.style.background = "linear-gradient(180deg,#1b0b3a,#6d1a9c 35%,#ff4e7e 65%,#ffb347)";
      var sun = el("div");
      sun.style.cssText = "position:absolute;left:50%;top:18%;aspect-ratio:1;width:55%;transform:translateX(-50%);border-radius:9999px;background:linear-gradient(180deg,#fff7ad,#ff9a3c 45%,#ff2d75);-webkit-mask-image:" + slits + ";mask-image:" + slits + ";animation:lg2-float 9s ease-in-out infinite";
      base.appendChild(sun);
    }
    return base;
  }

  /* ---------- Nav (pływająca pigułka + paleta motywów) ---------- */
  var NAV = [
    { id: "start", label: "Start" },
    { id: "blur", label: "Blur vs szkło" },
    { id: "lab", label: "Lab" },
    { id: "motywy", label: "Motywy" },
    { id: "anatomia", label: "Anatomia" },
    { id: "komponenty", label: "Komponenty" },
    { id: "ruch", label: "Ruch" }
  ];
  function buildNav() {
    if (document.querySelector(".lg2-nav-wrap")) return;
    /* Pigułka z linkami do sekcji ma sens tylko tam, gdzie te sekcje są
       (strona główna). Na podstronach zostaje sam przełącznik motywów —
       bez martwych przycisków, które nie mają gdzie przewinąć. */
    var found = 0;
    for (var fi = 0; fi < NAV.length; fi++) if (document.getElementById(NAV[fi].id)) found++;
    var full = found >= 4;
    var wrap = el("div", "lg2-nav-wrap" + (full ? "" : " lg2-nav-mini"));
    var btns = {};
    var ind = null;
    if (full) {
      var pill = el("div", "lg2-nav-pill");
      pill.setAttribute("data-lg2", "");
      pill.setAttribute("data-lg2-radius", "999");
      pill.setAttribute("data-lg2-bezel", "22");
      pill.setAttribute("data-lg2-depth", "22");
      pill.setAttribute("data-lg2-blur", "2");
      pill.setAttribute("data-lg2-tint-opacity", "0.06");
      pill.setAttribute("data-lg2-dispersion", "0.3");
      var scroll = el("div", "lg2-nav-scroll no-scrollbar");
      ind = el("div", "lg2-nav-indicator");
      ind.style.left = "0"; ind.style.width = "0";
      scroll.appendChild(ind);
      var brand = el("a", "lg2-nav-brand", '<span class="lg2-nav-dot"><span></span></span><span class="lg2-nav-brand-text">LG Lab</span>');
      brand.href = "#start";
      brand.setAttribute("aria-label", "Liquid Glass Lab");
      scroll.appendChild(brand);
      NAV.forEach(function (n) {
        var b = el("button", "lg2-nav-btn", n.label);
        b.type = "button";
        b.addEventListener("click", function () {
          var target = document.getElementById(n.id);
          if (target) target.scrollIntoView({ behavior: "smooth" });
        });
        btns[n.id] = b;
        scroll.appendChild(b);
      });
      pill.appendChild(scroll);
      wrap.appendChild(pill);
    }

    var paletteWrap = el("div");
    paletteWrap.style.position = "relative";
    paletteWrap.style.flexShrink = "0";
    var paletteBtn = el("button", "lg2-theme-btn lg2-press");
    paletteBtn.type = "button";
    paletteBtn.setAttribute("data-lg2", "");
    paletteBtn.setAttribute("data-lg2-radius", "999");
    paletteBtn.setAttribute("data-lg2-profile", "dome");
    paletteBtn.setAttribute("data-lg2-bezel", "22");
    paletteBtn.setAttribute("data-lg2-depth", "24");
    paletteBtn.setAttribute("data-lg2-blur", "0");
    paletteBtn.setAttribute("data-lg2-dispersion", "0.5");
    paletteBtn.setAttribute("data-lg2-tint-opacity", "0.08");
    paletteBtn.setAttribute("aria-label", "Wybierz motyw");
    paletteBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.4-2.1-.7-1.3.1-2.9 1.6-2.9H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3Z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7" r="1" fill="currentColor"/><circle cx="15" cy="7.5" r="1" fill="currentColor"/></svg>';
    paletteWrap.appendChild(paletteBtn);
    var panel = null;
    paletteBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (panel) { panel.remove(); panel = null; return; }
      panel = el("div", "lg2-theme-panel");
      panel.setAttribute("data-lg2", "");
      panel.setAttribute("data-lg2-radius", "32");
      panel.setAttribute("data-lg2-bezel", "30");
      panel.setAttribute("data-lg2-depth", "30");
      panel.setAttribute("data-lg2-blur", "3");
      panel.setAttribute("data-lg2-tint-opacity", "0.1");
      panel.appendChild(el("div", "lg2-theme-panel-title", "Motyw strony"));
      var grid = el("div", "lg2-theme-grid");
      var themes = window.RJLiquidGlass2 ? window.RJLiquidGlass2.THEMES : [];
      themes.forEach(function (t) {
        var item = el("button", "lg2-theme-item");
        item.type = "button";
        var sw = el("span", "lg2-theme-swatch");
        sw.style.background = t.swatch;
        item.appendChild(sw);
        item.appendChild(document.createTextNode(t.name));
        if (window.RJLiquidGlass2 && window.RJLiquidGlass2.getTheme().id === t.id) item.style.outline = "2px solid var(--accent)";
        item.addEventListener("click", function (ev) {
          var origin = { x: (ev.clientX / window.innerWidth) * 100, y: (ev.clientY / window.innerHeight) * 100 };
          if (window.RJLiquidGlass2) window.RJLiquidGlass2.setTheme(t.id, origin);
          if (panel) { panel.remove(); panel = null; }
          syncThemeCards();
        });
        grid.appendChild(item);
      });
      panel.appendChild(grid);
      paletteWrap.appendChild(panel);
      if (window.RJLiquidGlass2) window.RJLiquidGlass2.initGlass(panel);
    });
    document.addEventListener("click", function () {
      if (panel) { panel.remove(); panel = null; }
    });
    wrap.appendChild(paletteWrap);
    document.body.appendChild(wrap);
    if (window.RJLiquidGlass2) window.RJLiquidGlass2.initGlass(wrap);

    /* aktywna sekcja + wskaźnik (tylko tam, gdzie są sekcje) */
    if (full) {
      var active = "start";
      function onScroll() {
        var cur = "start";
        for (var i = 0; i < NAV.length; i++) {
          var t = document.getElementById(NAV[i].id);
          if (t && t.getBoundingClientRect().top < window.innerHeight * 0.4) cur = NAV[i].id;
        }
        if (cur !== active) { active = cur; paint(); }
      }
      function paint() {
        var b = btns[active];
        if (!b || !ind) return;
        ind.style.left = b.offsetLeft + "px";
        ind.style.width = b.offsetWidth + "px";
        for (var k in btns) btns[k].classList.toggle("is-active", k === active);
      }
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      setTimeout(paint, 100);
      window.addEventListener("resize", paint);
    }
  }

  /* ---------- Hero: soczewka podążająca za kursorem ---------- */
  function buildHeroLens() {
    var hero = document.querySelector(".lg2-hero");
    if (!hero || hero.querySelector(".lg2-lens")) return;
    var lens = el("div", "lg2-lens");
    lens.setAttribute("data-lg2", "");
    lens.setAttribute("data-lg2-profile", "loupe");
    lens.setAttribute("data-lg2-bezel", "70");
    lens.setAttribute("data-lg2-depth", "42");
    lens.setAttribute("data-lg2-blur", "0");
    lens.setAttribute("data-lg2-dispersion", "0.75");
    lens.setAttribute("data-lg2-tint-opacity", "0.02");
    lens.setAttribute("data-lg2-saturation", "1.4");
    lens.setAttribute("data-lg2-shadow", "0.6");
    lens.setAttribute("data-lg2-radius", "999");
    var size = 250;
    lens.style.width = size + "px";
    lens.style.height = size + "px";
    hero.appendChild(lens);
    if (window.RJLiquidGlass2) window.RJLiquidGlass2.initGlass(lens);
    var target = { x: 0, y: 0 };
    var cur = { x: -999, y: -999 };
    var last = 0;
    function move(e) {
      var r = hero.getBoundingClientRect();
      target.x = e.clientX - r.left;
      target.y = e.clientY - r.top;
      last = performance.now();
    }
    window.addEventListener("pointermove", move);
    hero.addEventListener("pointerdown", function () { size = 320; lens.style.width = size + "px"; lens.style.height = size + "px"; });
    hero.addEventListener("pointerup", function () { size = 250; lens.style.width = size + "px"; lens.style.height = size + "px"; });
    hero.addEventListener("pointerleave", function () { size = 250; lens.style.width = size + "px"; lens.style.height = size + "px"; });
    function loop(t) {
      var r = hero.getBoundingClientRect();
      if (r && lens) {
        if (t - last > 2500) {
          target.x = r.width * (0.5 + 0.28 * Math.sin(t / 2300));
          target.y = r.height * (0.45 + 0.2 * Math.sin(t / 1700 + 1));
        }
        if (cur.x === -999) { cur.x = target.x = r.width * 0.5; cur.y = target.y = r.height * 0.45; }
        cur.x += (target.x - cur.x) * 0.09;
        cur.y += (target.y - cur.y) * 0.09;
        var half = lens.offsetWidth / 2 || size / 2;
        lens.style.transform = "translate3d(" + (cur.x - half) + "px," + (cur.y - half) + "px,0)";
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- Reveal ---------- */
  function initReveal(root) {
    var scope = root || document;
    var list = scope.querySelectorAll ? scope.querySelectorAll(".lg2-reveal") : [];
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

  /* ---------- GlassSlider ---------- */
  function glassSlider(opts) {
    var wrap = el("div", "lg2-slider");
    var thumbW = opts.thumbW || 44;
    var thumbH = opts.thumbH || 28;
    wrap.style.height = (thumbH + 8) + "px";
    var track = el("div", "lg2-slider-track");
    var fill = el("div", "lg2-slider-fill");
    fill.style.background = opts.fillColor || "var(--accent)";
    track.appendChild(fill);
    wrap.appendChild(track);
    var thumb = el("div", "lg2-slider-thumb");
    thumb.setAttribute("data-lg2", "");
    thumb.setAttribute("data-lg2-profile", "dome");
    thumb.setAttribute("data-lg2-radius", "999");
    thumb.setAttribute("data-lg2-blur", "0");
    thumb.setAttribute("data-lg2-dispersion", "0.3");
    thumb.setAttribute("data-lg2-tint-opacity", "0.1");
    thumb.setAttribute("data-lg2-saturation", "1.3");
    thumb.setAttribute("data-lg2-shadow", "0.6");
    thumb.style.width = thumbW + "px";
    thumb.style.height = thumbH + "px";
    wrap.appendChild(thumb);
    var value = opts.value;
    var drag = false;
    function paint() {
      var pct = (value - opts.min) / (opts.max - opts.min);
      fill.style.width = "calc((100% - " + thumbW + "px) * " + pct + " + " + (thumbW / 2) + "px)";
      thumb.style.left = "calc((100% - " + thumbW + "px) * " + pct + ")";
      thumb.style.transform = "translateY(-50%) scale(" + (drag ? 1.22 : 1) + ")";
      thumb.style.transition = drag ? "transform .25s cubic-bezier(.34,1.56,.64,1)" : "transform .5s cubic-bezier(.34,1.56,.64,1)";
    }
    function set(clientX) {
      var r = wrap.getBoundingClientRect();
      var usable = r.width - thumbW;
      var t = (clientX - r.left - thumbW / 2) / usable;
      t = Math.min(1, Math.max(0, t));
      var raw = opts.min + t * (opts.max - opts.min);
      var step = opts.step || 1;
      value = Math.round(raw / step) * step;
      value = Number(value.toFixed(4));
      paint();
      if (opts.onChange) opts.onChange(value);
    }
    wrap.addEventListener("pointerdown", function (e) {
      wrap.setPointerCapture(e.pointerId);
      drag = true; set(e.clientX);
    });
    wrap.addEventListener("pointermove", function (e) { if (drag) set(e.clientX); });
    wrap.addEventListener("pointerup", function () { drag = false; paint(); });
    wrap.addEventListener("pointercancel", function () { drag = false; paint(); });
    paint();
    if (window.RJLiquidGlass2) window.RJLiquidGlass2.initGlass(thumb);
    return { node: wrap, set: function (v) { value = v; paint(); }, get: function () { return value; } };
  }

  /* ---------- Compare ---------- */
  function initCompare() {
    var stageA = document.querySelector("[data-lg2-compare-a]");
    var stageB = document.querySelector("[data-lg2-compare-b]");
    var objA = document.querySelector("[data-lg2-compare-obj-a]");
    var objB = document.querySelector("[data-lg2-compare-obj-b]");
    if (!stageA || !stageB || !objA || !objB) return;
    var t = { x: 0.5, y: 0.5 };
    var cur = { x: 0.5, y: 0.5 };
    var last = 0;
    window.addEventListener("pointermove", function (e) {
      [stageA, stageB].forEach(function (st) {
        var r = st.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
          t.x = (e.clientX - r.left) / r.width;
          t.y = (e.clientY - r.top) / r.height;
          last = performance.now();
        }
      });
    });
    function loop(now) {
      if (now - last > 2000) {
        t.x = 0.5 + 0.3 * Math.sin(now / 1900);
        t.y = 0.5 + 0.25 * Math.sin(now / 1300 + 2);
      }
      cur.x += (t.x - cur.x) * 0.12;
      cur.y += (t.y - cur.y) * 0.12;
      [[objA, stageA], [objB, stageB]].forEach(function (pair) {
        var elx = pair[0], st = pair[1];
        var r = st.getBoundingClientRect();
        var w = elx.offsetWidth, h = elx.offsetHeight;
        var x = Math.min(r.width - w, Math.max(0, cur.x * r.width - w / 2));
        var y = Math.min(r.height - h, Math.max(0, cur.y * r.height - h / 2));
        elx.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      });
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }

  /* ---------- Lab ---------- */
  var LAB_INITIAL = null;
  function labState() {
    if (!LAB_INITIAL && window.RJLiquidGlass2) {
      LAB_INITIAL = Object.assign({}, window.RJLiquidGlass2.BASE_PARAMS, {
        bezel: 38, depth: 54, blur: 0.5, dispersion: 0.45, tintOpacity: 0.04,
        w: 320, h: 190, radius: 56, content: true, auto: true, bg: "text"
      });
    }
    return LAB_INITIAL;
  }
  var LAB_PRESETS = [
    { name: "Apple Clear", v: { profile: "convex", bezel: 38, depth: 54, blur: 0.5, dispersion: 0.15, saturation: 1.6, tint: "#ffffff", tintOpacity: 0.04, w: 320, h: 190, radius: 56 } },
    { name: "Frosted", v: { profile: "convex", bezel: 24, depth: 18, blur: 14, dispersion: 0, saturation: 1.4, tint: "#ffffff", tintOpacity: 0.2, w: 320, h: 190, radius: 40 } },
    { name: "Chromatic", v: { profile: "convex", bezel: 50, depth: 74, blur: 0, dispersion: 1, saturation: 1.5, tintOpacity: 0.02, w: 340, h: 200, radius: 70 } },
    { name: "Kropla", v: { profile: "dome", bezel: 110, depth: 80, blur: 0, dispersion: 0.4, tintOpacity: 0.02, w: 240, h: 240, radius: 120 } },
    { name: "Lupa", v: { profile: "loupe", bezel: 80, depth: 70, blur: 0, dispersion: 0.6, tintOpacity: 0.02, w: 280, h: 280, radius: 140 } },
    { name: "Kryształ", v: { profile: "lip", bezel: 50, depth: 60, blur: 0, dispersion: 0.7, tint: "#a5f3fc", tintOpacity: 0.1, w: 340, h: 210, radius: 44 } },
    { name: "Bursztyn", v: { profile: "convex", bezel: 30, depth: 34, blur: 6, dispersion: 0.3, saturation: 1.9, tint: "#ffb347", tintOpacity: 0.28, w: 320, h: 190, radius: 60 } },
    { name: "Dym", v: { profile: "convex", bezel: 28, depth: 30, blur: 10, dispersion: 0, saturation: 1.2, brightness: 0.9, tint: "#000000", tintOpacity: 0.4, w: 320, h: 190, radius: 36 } },
    { name: "Fala", v: { profile: "wave", bezel: 80, depth: 56, blur: 0, dispersion: 0.4, tintOpacity: 0.03, w: 380, h: 190, radius: 60 } },
    { name: "Rtęć", v: { profile: "ramp", bezel: 70, depth: 78, blur: 1, dispersion: 0.2, saturation: 0.8, tint: "#cbd5e1", tintOpacity: 0.22, w: 330, h: 190, radius: 48 } },
    { name: "Różowa mgła", v: { profile: "convex", bezel: 36, depth: 36, blur: 8, dispersion: 0.5, saturation: 1.7, tint: "#fda4af", tintOpacity: 0.25, w: 320, h: 190, radius: 70 } },
    { name: "Pastylka", v: { profile: "dome", bezel: 36, depth: 34, blur: 0, dispersion: 0.3, tintOpacity: 0.06, w: 360, h: 84, radius: 999 } }
  ];
  var STAGES = [
    { id: "text", name: "Napisy" }, { id: "stripes", name: "Paski" }, { id: "grid", name: "Siatka" },
    { id: "checker", name: "Szachownica" }, { id: "gradient", name: "Gradient" },
    { id: "iris", name: "Iris" }, { id: "alpine", name: "Alpy" }, { id: "tokyo", name: "Tokio" }
  ];
  function initLab() {
    var stage = document.querySelector("[data-lg2-lab-stage]");
    var obj = document.querySelector("[data-lg2-lab-obj]");
    var inspector = document.querySelector("[data-lg2-lab-inspector]");
    if (!stage || !obj || !inspector) return;
    var s = Object.assign({}, labState());
    var pos = { x: 0.5, y: 0.5 };
    var drag = null;
    var auto = true;
    var bgKind = s.bg;
    var bgNode = null;
    function setBg(kind) {
      bgKind = kind;
      if (bgNode) bgNode.remove();
      bgNode = stageBg(kind);
      stage.insertBefore(bgNode, obj);
      stage.querySelectorAll("[data-lg2-lab-bgchip]").forEach(function (c) {
        c.classList.toggle("is-active", c.getAttribute("data-lg2-lab-bgchip") === kind);
      });
    }
    function applyObj() {
      obj.style.width = s.w + "px";
      obj.style.height = s.h + "px";
      obj.setAttribute("data-lg2-profile", s.profile);
      obj.setAttribute("data-lg2-radius", String(s.radius));
      obj.setAttribute("data-lg2-bezel", String(s.bezel));
      obj.setAttribute("data-lg2-depth", String(s.depth));
      obj.setAttribute("data-lg2-blur", String(s.blur));
      obj.setAttribute("data-lg2-dispersion", String(s.dispersion));
      obj.setAttribute("data-lg2-saturation", String(s.saturation));
      obj.setAttribute("data-lg2-brightness", String(s.brightness));
      obj.setAttribute("data-lg2-tint", s.tint);
      obj.setAttribute("data-lg2-tint-opacity", String(s.tintOpacity));
      obj.setAttribute("data-lg2-specular", String(s.specular));
      obj.setAttribute("data-lg2-shadow", String(s.shadow));
      obj.setAttribute("data-lg2-rim", String(s.rim));
      if (obj.__lg2SetParams) obj.__lg2SetParams(s);
      var label = obj.querySelector("[data-lg2-lab-label]");
      if (label) label.textContent = s.profile + " · " + s.bezel + "px";
      var thumbs = inspector.querySelector("[data-lg2-lab-thumbs]");
      if (thumbs && window.RJLiquidGlass2) {
        var k = Math.min(1, 150 / Math.max(s.w, s.h));
        var maps = window.RJLiquidGlass2.buildMaps(Math.max(8, s.w * k), Math.max(8, s.h * k), Math.min(s.radius, s.w / 2, s.h / 2) * k, s.bezel * k, s.profile, 1);
        var imgs = thumbs.querySelectorAll("img");
        /* Bez canvasa (stare urządzenia, środowiska testowe) map nie ma —
           miniatury zostają puste, ale laboratorium działa dalej. */
        if (maps) {
          if (imgs[0]) imgs[0].src = maps.disp;
          if (imgs[1]) imgs[1].src = maps.spec;
        }
      }
      var json = inspector.querySelector("[data-lg2-lab-json]");
      if (json) json.textContent = JSON.stringify({ w: s.w, h: s.h, radius: s.radius, profile: s.profile, bezel: s.bezel, depth: s.depth, blur: s.blur, dispersion: s.dispersion, saturation: s.saturation, brightness: s.brightness, tint: s.tint, tintOpacity: s.tintOpacity, specular: s.specular, shadow: s.shadow, rim: s.rim }, null, 2);
    }
    function loop(t) {
      if (auto && !drag) {
        pos.x = 0.5 + 0.28 * Math.sin(t / 2600);
        pos.y = 0.5 + 0.24 * Math.sin(t / 1900 + 1.2);
      }
      var r = stage.getBoundingClientRect();
      var w = obj.offsetWidth, h = obj.offsetHeight;
      var x = Math.min(r.width - w, Math.max(0, pos.x * r.width - w / 2));
      var y = Math.min(r.height - h, Math.max(0, pos.y * r.height - h / 2));
      obj.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
    obj.addEventListener("pointerdown", function (e) {
      var r = stage.getBoundingClientRect();
      obj.setPointerCapture(e.pointerId);
      drag = { dx: e.clientX - r.left - pos.x * r.width, dy: e.clientY - r.top - pos.y * r.height };
    });
    obj.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var r = stage.getBoundingClientRect();
      pos.x = (e.clientX - r.left - drag.dx) / r.width;
      pos.y = (e.clientY - r.top - drag.dy) / r.height;
    });
    obj.addEventListener("pointerup", function () { drag = null; });
    obj.addEventListener("pointercancel", function () { drag = null; });

    /* tła */
    var bgRow = document.querySelector("[data-lg2-lab-bgrow]");
    if (bgRow) {
      STAGES.forEach(function (st) {
        var c = el("button", "lg2-chip-btn", st.name);
        c.type = "button";
        c.setAttribute("data-lg2-lab-bgchip", st.id);
        if (st.id === bgKind) c.classList.add("is-active");
        c.addEventListener("click", function () { setBg(st.id); });
        bgRow.appendChild(c);
      });
    }
    setBg(bgKind);

    /* presety */
    var presetRow = document.querySelector("[data-lg2-lab-presets]");
    if (presetRow) {
      LAB_PRESETS.forEach(function (p) {
        var c = el("button", "lg2-chip-btn", p.name);
        c.type = "button";
        c.addEventListener("click", function () {
          Object.assign(s, p.v);
          applyObj();
          syncSliders();
        });
        presetRow.appendChild(c);
      });
    }

    /* suwaki */
    var sliders = {};
    function sliderRow(key, label, min, max, step, fmt) {
      var row = document.querySelector('[data-lg2-lab-slider="' + key + '"]');
      if (!row) return;
      var sl = glassSlider({
        value: s[key], min: min, max: max, step: step || 1, thumbW: 36, thumbH: 24,
        onChange: function (v) { s[key] = v; applyObj(); var val = row.querySelector("[data-lg2-lab-val]"); if (val) val.textContent = fmt ? fmt(v) : String(v); }
      });
      row.appendChild(sl.node);
      sliders[key] = sl;
      var val = row.querySelector("[data-lg2-lab-val]");
      if (val) val.textContent = fmt ? fmt(s[key]) : String(s[key]);
    }
    sliderRow("w", "Szerokość", 80, 520, 2, function (v) { return v + "px"; });
    sliderRow("h", "Wysokość", 60, 380, 2, function (v) { return v + "px"; });
    sliderRow("radius", "Zaokrąglenie", 0, 200, 1, function (v) { return v + "px"; });
    sliderRow("bezel", "Szerokość fazki", 4, 140, 1, function (v) { return v + "px"; });
    sliderRow("depth", "Głębia załamania", 0, 120, 1, function (v) { return v + "px"; });
    sliderRow("dispersion", "Dyspersja chromatyczna", 0, 1, 0.01, function (v) { return v.toFixed(2); });
    sliderRow("blur", "Rozmycie", 0, 24, 0.5, function (v) { return v + "px"; });
    sliderRow("saturation", "Nasycenie", 0, 2.5, 0.05, function (v) { return v.toFixed(2); });
    sliderRow("brightness", "Jasność", 0.5, 1.5, 0.01, function (v) { return v.toFixed(2); });
    sliderRow("tintOpacity", "Krycie tintu", 0, 0.6, 0.01, function (v) { return v.toFixed(2); });
    sliderRow("specular", "Połysk spekularny", 0, 1.5, 0.05, function (v) { return v.toFixed(2); });
    sliderRow("shadow", "Cień", 0, 1.5, 0.05, function (v) { return v.toFixed(2); });
    sliderRow("rim", "Obwódka światła", 0, 1.5, 0.05, function (v) { return v.toFixed(2); });
    function syncSliders() {
      for (var k in sliders) sliders[k].set(s[k]);
      inspector.querySelectorAll("[data-lg2-lab-val]").forEach(function (v) {
        var key = v.closest("[data-lg2-lab-slider]").getAttribute("data-lg2-lab-slider");
        var val = s[key];
        if (key === "w" || key === "h" || key === "radius" || key === "bezel" || key === "depth" || key === "blur") v.textContent = val + "px";
        else v.textContent = Number(val).toFixed(2);
      });
    }

    /* profile */
    var profRow = document.querySelector("[data-lg2-lab-profiles]");
    if (profRow && window.RJLiquidGlass2) {
      window.RJLiquidGlass2.PROFILES.forEach(function (p) {
        var c = el("button", "lg2-chip-btn", p.name);
        c.type = "button";
        c.setAttribute("data-lg2-lab-profilechip", p.id);
        if (p.id === s.profile) c.classList.add("is-active");
        c.addEventListener("click", function () {
          s.profile = p.id;
          profRow.querySelectorAll("[data-lg2-lab-profilechip]").forEach(function (x) { x.classList.toggle("is-active", x === c); });
          applyObj();
        });
        profRow.appendChild(c);
      });
    }

    /* tinty */
    var tintRow = document.querySelector("[data-lg2-lab-tints]");
    if (tintRow && window.RJLiquidGlass2) {
      window.RJLiquidGlass2.TINTS.forEach(function (t) {
        var c = el("button", "lg2-theme-swatch");
        c.type = "button";
        c.style.background = t;
        c.style.width = "28px"; c.style.height = "28px"; c.style.borderRadius = "999px";
        c.setAttribute("aria-label", "Tint " + t);
        c.addEventListener("click", function () { s.tint = t; applyObj(); });
        tintRow.appendChild(c);
      });
    }

    /* akcje */
    var autoBtn = document.querySelector("[data-lg2-lab-auto]");
    if (autoBtn) autoBtn.addEventListener("click", function () { auto = !auto; autoBtn.classList.toggle("is-active", auto); });
    var contentBtn = document.querySelector("[data-lg2-lab-content]");
    if (contentBtn) contentBtn.addEventListener("click", function () {
      s.content = !s.content;
      var inner = obj.querySelector("[data-lg2-lab-inner]");
      if (inner) inner.style.display = s.content ? "" : "none";
      contentBtn.classList.toggle("is-active", s.content);
    });
    var randomBtn = document.querySelector("[data-lg2-lab-random]");
    if (randomBtn) randomBtn.addEventListener("click", function () {
      function rnd(a, b) { return a + Math.random() * (b - a); }
      var sq = Math.random() > 0.55;
      var w = Math.round(rnd(200, 420));
      var hh = sq ? w : Math.round(rnd(110, 240));
      var profiles = window.RJLiquidGlass2.PROFILES;
      var tints = window.RJLiquidGlass2.TINTS;
      Object.assign(s, {
        profile: profiles[Math.floor(Math.random() * profiles.length)].id,
        bezel: Math.round(rnd(20, 100)), depth: Math.round(rnd(20, 90)),
        blur: Math.round(rnd(0, 10) * 2) / 2, dispersion: Math.round(rnd(0, 1) * 20) / 20,
        saturation: Math.round(rnd(0.8, 2) * 20) / 20,
        tint: tints[Math.floor(Math.random() * tints.length)],
        tintOpacity: Math.round(rnd(0.02, 0.3) * 100) / 100,
        w: w, h: hh, radius: sq && Math.random() > 0.5 ? Math.round(w / 2) : Math.round(rnd(20, 80))
      });
      applyObj(); syncSliders();
    });
    var resetBtn = document.querySelector("[data-lg2-lab-reset]");
    if (resetBtn) resetBtn.addEventListener("click", function () {
      s = Object.assign({}, labState());
      applyObj(); syncSliders();
    });
    var copyBtn = document.querySelector("[data-lg2-lab-copy]");
    if (copyBtn) copyBtn.addEventListener("click", function () {
      var json = inspector.querySelector("[data-lg2-lab-json]");
      if (json && navigator.clipboard) navigator.clipboard.writeText(json.textContent);
      copyBtn.textContent = "Skopiowano";
      setTimeout(function () { copyBtn.textContent = "JSON"; }, 1400);
    });

    applyObj();
  }

  /* ---------- Themes (karty) ---------- */
  function syncThemeCards() {
    var cur = window.RJLiquidGlass2 ? window.RJLiquidGlass2.getTheme().id : "aurora";
    document.querySelectorAll("[data-lg2-theme-card]").forEach(function (card) {
      var on = card.getAttribute("data-lg2-theme-card") === cur;
      card.classList.toggle("is-on", on);
      var arrow = card.querySelector(".lg2-theme-arrow");
      if (arrow) arrow.innerHTML = on
        ? '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7"/></svg>'
        : '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>';
    });
  }
  function initThemes() {
    var grid = document.querySelector("[data-lg2-themes-grid]");
    if (!grid || !window.RJLiquidGlass2) return;
    window.RJLiquidGlass2.THEMES.forEach(function (t) {
      var card = el("button", "lg2-theme-card");
      card.type = "button";
      card.setAttribute("data-lg2-theme-card", t.id);
      card.style.background = t.swatch;
      var aa = el("div", "lg2-theme-aa", "Aa");
      aa.style.color = t.dark ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.6)";
      card.appendChild(aa);
      card.appendChild(el("div", "lg2-theme-stripes"));
      var orb = el("div");
      orb.setAttribute("data-lg2", "");
      orb.setAttribute("data-lg2-profile", "dome");
      orb.setAttribute("data-lg2-radius", "999");
      orb.setAttribute("data-lg2-bezel", "54");
      orb.setAttribute("data-lg2-depth", "52");
      orb.setAttribute("data-lg2-blur", "0");
      orb.style.cssText = "position:absolute;left:14%;top:18%;width:112px;height:112px;transition:transform .9s cubic-bezier(.34,1.3,.64,1)";
      orb.classList.add("lg2-theme-orb");
      card.appendChild(orb);
      card.addEventListener("mouseenter", function () { orb.style.transform = "translateX(190px) rotate(20deg)"; });
      card.addEventListener("mouseleave", function () { orb.style.transform = ""; });
      var bar = el("div", "lg2-theme-bar");
      bar.setAttribute("data-lg2", "");
      bar.setAttribute("data-lg2-radius", "999");
      var texts = el("div");
      texts.appendChild(el("div", "lg2-theme-name", t.name));
      texts.appendChild(el("div", "lg2-theme-tag", t.tagline));
      bar.appendChild(texts);
      bar.appendChild(el("span", "lg2-theme-arrow"));
      card.appendChild(bar);
      card.addEventListener("click", function (e) {
        var origin = { x: (e.clientX / window.innerWidth) * 100, y: (e.clientY / window.innerHeight) * 100 };
        window.RJLiquidGlass2.setTheme(t.id, origin);
        syncThemeCards();
      });
      grid.appendChild(card);
    });
    if (window.RJLiquidGlass2) window.RJLiquidGlass2.initGlass(grid);
    syncThemeCards();
  }

  /* ---------- Anatomy ---------- */
  function curveSvg(profile) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 160 56");
    svg.setAttribute("class", "lg2-anatomy-curve");
    svg.style.cssText = "height:56px;width:100%";
    var base = document.createElementNS("http://www.w3.org/2000/svg", "path");
    base.setAttribute("d", "M0 50H160");
    base.setAttribute("stroke", "rgba(255,255,255,.25)");
    base.setAttribute("stroke-width", "1");
    svg.appendChild(base);
    if (window.RJLiquidGlass2) {
      var p = window.RJLiquidGlass2.getProfile(profile === "loupe" ? "convex" : profile);
      var s = "";
      for (var i = 0; i <= 80; i++) {
        var v = p[Math.round((i / 80) * 160)];
        s += (i === 0 ? "M" : "L") + ((i / 80) * 160) + " " + (50 - v * 44) + " ";
      }
      var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", s);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "var(--accent)");
      path.setAttribute("stroke-width", "2.5");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-dasharray", "400");
      path.style.animation = "lg2-draw 4s ease-in-out infinite";
      svg.appendChild(path);
    }
    return svg;
  }
  function initAnatomy() {
    var grid = document.querySelector("[data-lg2-anatomy-grid]");
    if (!grid || !window.RJLiquidGlass2) return;
    var BGS = ["stripes", "grid", "text", "checker", "gradient", "dots"];
    window.RJLiquidGlass2.PROFILES.forEach(function (p, i) {
      var fig = el("figure", "lg2-plate");
      var stage = el("div", "lg2-anatomy-tile");
      stage.appendChild(stageBg(BGS[i]));
      var orb = el("div");
      orb.setAttribute("data-lg2", "");
      orb.setAttribute("data-lg2-profile", p.id);
      orb.setAttribute("data-lg2-radius", "999");
      orb.setAttribute("data-lg2-bezel", p.id === "loupe" ? "80" : "56");
      orb.setAttribute("data-lg2-depth", "52");
      orb.setAttribute("data-lg2-blur", "0");
      orb.setAttribute("data-lg2-dispersion", "0.55");
      orb.setAttribute("data-lg2-tint-opacity", "0.02");
      orb.style.cssText = "position:absolute;left:50%;top:50%;width:160px;height:160px;margin-left:-80px;margin-top:-80px;animation:lg2-float 7s ease-in-out infinite";
      stage.appendChild(orb);
      var maps = window.RJLiquidGlass2.buildMaps(110, 110, 55, 40, p.id, 1);
      /* Bez canvasa nie ma map — pomijamy miniatury, profil i tak się renders. */
      if (maps) {
        var mapsRow = el("div", "lg2-anatomy-maps");
        [maps.disp, maps.spec].forEach(function (src) {
          var box = el("div", "lg2-anatomy-map");
          var img = document.createElement("img");
          img.src = src; img.alt = "";
          box.appendChild(img);
          mapsRow.appendChild(box);
        });
        stage.appendChild(mapsRow);
      }
      fig.appendChild(stage);
      var cap = el("figcaption", "lg2-plate-cap");
      var head = el("div");
      head.style.cssText = "display:flex;align-items:baseline;justify-content:space-between;gap:12px";
      head.appendChild(el("div", "lg2-plate-title", p.name));
      var curveBox = el("div");
      curveBox.style.width = "112px"; curveBox.style.flexShrink = "0";
      curveBox.appendChild(curveSvg(p.id));
      head.appendChild(curveBox);
      cap.appendChild(head);
      cap.appendChild(el("div", "lg2-plate-desc", p.desc));
      fig.appendChild(cap);
      grid.appendChild(fig);
    });
    if (window.RJLiquidGlass2) window.RJLiquidGlass2.initGlass(grid);
  }

  /* ---------- Motion: orbity + morfing + krople ---------- */
  function initMotion() {
    var orbitStage = document.querySelector("[data-lg2-orbit]");
    if (orbitStage) {
      orbitStage.appendChild(stageBg("gradient"));
      orbitStage.appendChild(stageBg("text"));
      var center = el("div");
      center.style.cssText = "position:absolute;left:50%;top:50%";
      var core = el("div");
      core.setAttribute("data-lg2", "");
      core.setAttribute("data-lg2-profile", "lip");
      core.setAttribute("data-lg2-radius", "999");
      core.setAttribute("data-lg2-bezel", "40");
      core.setAttribute("data-lg2-depth", "40");
      core.setAttribute("data-lg2-blur", "0");
      core.setAttribute("data-lg2-dispersion", "0.7");
      core.style.cssText = "position:absolute;left:-64px;top:-64px;width:128px;height:128px";
      center.appendChild(core);
      var ORBS = [
        { r: 60, size: 70, dur: 9, prof: "loupe", rev: false },
        { r: 120, size: 100, dur: 15, prof: "dome", rev: true },
        { r: 190, size: 80, dur: 21, prof: "lip", rev: false },
        { r: 250, size: 120, dur: 30, prof: "convex", rev: true }
      ];
      ORBS.forEach(function (o, i) {
        var wrap = el("div");
        wrap.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;animation:lg2-orbit " + o.dur + "s linear infinite" + (o.rev ? " reverse" : "") + ";animation-delay:" + (-(i * o.dur) / 4) + "s";
        var orb = el("div");
        orb.setAttribute("data-lg2", "");
        orb.setAttribute("data-lg2-profile", o.prof);
        orb.setAttribute("data-lg2-radius", "999");
        orb.setAttribute("data-lg2-bezel", String(o.size * 0.45));
        orb.setAttribute("data-lg2-depth", String(o.size * 0.5));
        orb.setAttribute("data-lg2-blur", "0");
        orb.setAttribute("data-lg2-dispersion", "0.6");
        orb.setAttribute("data-lg2-tint-opacity", "0.02");
        orb.style.cssText = "position:absolute;left:0;top:0;width:" + o.size + "px;height:" + o.size + "px;--r:" + (o.r + 80) + "px;animation:lg2-orbitBack " + o.dur + "s linear infinite" + (o.rev ? " reverse" : "") + ";animation-delay:" + (-(i * o.dur) / 4) + "s";
        wrap.appendChild(orb);
        center.appendChild(wrap);
      });
      orbitStage.appendChild(center);
    }
    var morph = document.querySelector("[data-lg2-morph]");
    if (morph) {
      morph.appendChild(stageBg("iris"));
      var open = false;
      var touched = false;
      var card = el("button");
      card.type = "button";
      card.setAttribute("data-lg2", "");
      card.setAttribute("data-lg2-radius", "34");
      card.setAttribute("data-lg2-bezel", "30");
      card.setAttribute("data-lg2-depth", "34");
      card.setAttribute("data-lg2-blur", "1");
      card.setAttribute("data-lg2-dispersion", "0.5");
      card.setAttribute("data-lg2-tint-opacity", "0.06");
      card.style.cssText = "position:relative;z-index:10;overflow:hidden;text-align:left;color:#fff;width:210px;transition:width .8s cubic-bezier(.34,1.25,.64,1);border:0;cursor:pointer;font-family:inherit";
      card.innerHTML = '<div style="display:flex;align-items:center;gap:12px;padding:14px 16px"><span style="display:grid;width:36px;height:36px;flex-shrink:0;place-items:center;border-radius:999px;background:linear-gradient(135deg,#f472b6,#d946ef)"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z"/></svg></span><span style="min-width:0;flex:1"><span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;font-weight:800">Refraction</span><span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:rgba(255,255,255,.75)">Prism Cascade</span></span><span style="display:flex;height:16px;align-items:flex-end;gap:2px"><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar .6s ease-in-out infinite"></span><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar .72s ease-in-out infinite"></span><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar .84s ease-in-out infinite"></span><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar .96s ease-in-out infinite"></span></span></div><div style="display:grid;transition:grid-template-rows .8s cubic-bezier(.34,1.25,.64,1);grid-template-rows:0fr"><div style="overflow:hidden"><div style="padding:4px 20px 20px"><div style="margin-bottom:12px;height:8px;overflow:hidden;border-radius:999px;background:rgba(255,255,255,.25)"><div style="height:100%;width:40%;border-radius:999px;background:#fff"></div></div><div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:600;color:rgba(255,255,255,.8)"><span>1:24</span><span>-2:10</span></div><div style="margin-top:16px;display:flex;align-items:center;justify-content:center;gap:28px"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 6v12l-9-6 9-6ZM8 6v12"/></svg><span style="display:grid;width:48px;height:48px;place-items:center;border-radius:999px;background:#fff;color:#000"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1.2"/><rect x="13.5" y="5" width="4" height="14" rx="1.2"/></svg></span><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6v12l9-6-9-6Zm11 0v12"/></svg></div><p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:rgba(255,255,255,.85)">Kliknij, aby zwinąć. Szkło morfuje z pigułki w kartę, a refrakcja liczy się na bieżąco.</p></div></div></div>';
      morph.appendChild(card);
      var hint = el("div");
      hint.style.cssText = "pointer-events:none;position:absolute;bottom:12px;left:16px;border-radius:999px;background:rgba(0,0,0,.4);padding:4px 12px;font-size:11px;font-weight:600;color:rgba(255,255,255,.8)";
      hint.textContent = "kliknij szkło";
      morph.appendChild(hint);
      function paintMorph() {
        card.style.width = open ? "330px" : "210px";
        var body = card.querySelector("div:last-child");
        if (body) body.style.gridTemplateRows = open ? "1fr" : "0fr";
      }
      card.addEventListener("click", function () { touched = true; open = !open; paintMorph(); });
      setInterval(function () { if (!touched) { open = !open; paintMorph(); } }, 3800);
    }
    var dropStage = document.querySelector("[data-lg2-drops]");
    if (dropStage) {
      dropStage.appendChild(stageBg("stripes"));
      var drops = [];
      var idc = 0;
      var dragInfo = null;
      function sync() {
        dropStage.querySelectorAll(".lg2-drop").forEach(function (n) { n.remove(); });
        drops.forEach(function (d) {
          var orb = el("div", "lg2-drop");
          orb.setAttribute("data-lg2", "");
          orb.setAttribute("data-lg2-profile", "dome");
          orb.setAttribute("data-lg2-radius", "999");
          orb.setAttribute("data-lg2-bezel", String(d.r * 0.95));
          orb.setAttribute("data-lg2-depth", String(d.r * 0.9));
          orb.setAttribute("data-lg2-blur", "0");
          orb.setAttribute("data-lg2-dispersion", "0.55");
          orb.setAttribute("data-lg2-tint-opacity", "0.02");
          orb.setAttribute("data-lg2-shadow", "0.5");
          orb.style.width = (d.r * 2) + "px";
          orb.style.height = (d.r * 2) + "px";
          orb.addEventListener("pointerdown", function (e) {
            e.stopPropagation();
            orb.setPointerCapture(e.pointerId);
            d.held = true; d.vx = d.vy = 0;
            var r = dropStage.getBoundingClientRect();
            dragInfo = { d: d, ox: e.clientX - r.left - d.x, oy: e.clientY - r.top - d.y, lx: e.clientX, ly: e.clientY };
          });
          orb.addEventListener("pointermove", function (e) {
            if (!dragInfo) return;
            var r = dropStage.getBoundingClientRect();
            dragInfo.d.x = e.clientX - r.left - dragInfo.ox;
            dragInfo.d.y = e.clientY - r.top - dragInfo.oy;
            dragInfo.d.vx = (e.clientX - dragInfo.lx) * 0.9;
            dragInfo.d.vy = (e.clientY - dragInfo.ly) * 0.9;
            dragInfo.lx = e.clientX; dragInfo.ly = e.clientY;
          });
          orb.addEventListener("pointerup", function () { if (dragInfo) dragInfo.d.held = false; dragInfo = null; });
          orb.addEventListener("pointercancel", function () { if (dragInfo) dragInfo.d.held = false; dragInfo = null; });
          d.el = orb;
          dropStage.appendChild(orb);
          if (window.RJLiquidGlass2) window.RJLiquidGlass2.initGlass(orb);
        });
      }
      function add(x, y) {
        var r = 30 + Math.random() * 36;
        var d = { id: idc++, r: r, x: x !== undefined ? x : r + Math.random() * (dropStage.clientWidth - 2 * r), y: y !== undefined ? y : r + 10, vx: (Math.random() - 0.5) * 8, vy: 0, held: false, el: null };
        drops.push(d);
        if (drops.length > 14) drops.shift();
        sync();
      }
      for (var i = 0; i < 5; i++) add();
      dropStage.addEventListener("pointerdown", function (e) {
        var r = dropStage.getBoundingClientRect();
        add(e.clientX - r.left, e.clientY - r.top);
      });
      function loop() {
        var W = dropStage.clientWidth, H = dropStage.clientHeight;
        for (var i = 0; i < drops.length; i++) {
          var d = drops[i];
          if (!d.held) {
            d.vy += 0.55; d.x += d.vx; d.y += d.vy; d.vx *= 0.9985;
            if (d.x < d.r) { d.x = d.r; d.vx *= -0.8; }
            if (d.x > W - d.r) { d.x = W - d.r; d.vx *= -0.8; }
            if (d.y < d.r) { d.y = d.r; d.vy *= -0.8; }
            if (d.y > H - d.r) { d.y = H - d.r; d.vy *= -0.7; d.vx *= 0.985; if (Math.abs(d.vy) < 1.4) d.vy = 0; }
          }
        }
        for (var a = 0; a < drops.length; a++) {
          for (var b = a + 1; b < drops.length; b++) {
            var A = drops[a], B = drops[b];
            var dx = B.x - A.x, dy = B.y - A.y;
            var dist = Math.hypot(dx, dy) || 0.01;
            var min = A.r + B.r;
            if (dist < min) {
              var nx = dx / dist, ny = dy / dist;
              var ma = A.r * A.r, mb = B.r * B.r;
              var push = min - dist;
              if (!A.held) { A.x -= nx * push * (mb / (ma + mb)); A.y -= ny * push * (mb / (ma + mb)); }
              if (!B.held) { B.x += nx * push * (ma / (ma + mb)); B.y += ny * push * (ma / (ma + mb)); }
              var rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
              if (rv < 0) {
                var imp = (-1.7 * rv) / (1 / ma + 1 / mb);
                A.vx -= (imp * nx) / ma; A.vy -= (imp * ny) / ma;
                B.vx += (imp * nx) / mb; B.vy += (imp * ny) / mb;
              }
            }
          }
        }
        drops.forEach(function (d) { if (d.el) d.el.style.transform = "translate3d(" + (d.x - d.r) + "px," + (d.y - d.r) + "px,0)"; });
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
      var addBtn = document.querySelector("[data-lg2-drops-add]");
      if (addBtn) addBtn.addEventListener("click", function () { add(); });
      var clearBtn = document.querySelector("[data-lg2-drops-clear]");
      if (clearBtn) clearBtn.addEventListener("click", function () { drops = []; sync(); });
    }
  }

  /* ---------- Components (Widgets1/Widgets2 — vanilla) ---------- */
  function ico(name) {
    var paths = {
      wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01"/>',
      bt: '<path d="m7 7 10 10-5 4V3l5 4L7 17"/>',
      plane: '<path d="M10.5 13.5 3 11l1-2 8 1 5-6a2 2 0 0 1 3 3l-6 5 1 8-2 1-2.5-7.5-3 3 .5 2.5-1.5 1-1.5-3.5L4 17l1-1.5 2.5.5 3-3Z"/>',
      moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
      volume: '<path d="M4 9v6h4l5 4V5L8 9H4Zm13.5-1.5a6 6 0 0 1 0 9M20 5a10 10 0 0 1 0 14"/>',
      play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" stroke="none"/>',
      pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
      next: '<path d="M5 6v12l9-6-9-6Zm11 0v12"/>',
      prev: '<path d="M19 6v12l-9-6 9-6ZM8 6v12"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
      bell: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2ZM10 21h4"/>',
      home: '<path d="m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
      grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
      user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
      heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11Z"/>',
      check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
      mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
      cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
      camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z"/><circle cx="12" cy="13" r="3.5"/>',
      music: '<path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm11-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z"/>',
      map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>'
    };
    return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || "") + "</svg>";
  }
  function glassDiv(attrs, style, html) {
    var d = el("div");
    d.setAttribute("data-lg2", "");
    for (var k in attrs) d.setAttribute("data-lg2-" + k, attrs[k]);
    if (style) d.style.cssText = style;
    if (html) d.innerHTML = html;
    return d;
  }
  function plate(kind, title, desc, h, node) {
    var fig = el("figure", "lg2-plate");
    var stage = el("div", "lg2-plate-stage");
    stage.style.height = h;
    stage.appendChild(stageBg(kind));
    var inner = el("div", "lg2-plate-inner");
    inner.appendChild(node);
    stage.appendChild(inner);
    fig.appendChild(stage);
    var cap = el("figcaption", "lg2-plate-cap");
    cap.appendChild(el("div", "lg2-plate-title", title));
    if (desc) cap.appendChild(el("div", "lg2-plate-desc", desc));
    fig.appendChild(cap);
    return fig;
  }
  function widgetControlCenter() {
    var wrap = el("div");
    wrap.style.cssText = "width:100%;max-width:330px";
    var grid = el("div");
    grid.style.cssText = "display:grid;grid-template-columns:1fr 1fr;gap:12px";
    var state = { wifi: true, bt: true, plane: false, moon: false };
    [["wifi", "wifi", "Wi-Fi", "#38bdf8"], ["bt", "bt", "Bluetooth", "#6366f1"], ["plane", "plane", "Samolot", "#fb923c"], ["moon", "moon", "Skupienie", "#a78bfa"]].forEach(function (t) {
      var tile = glassDiv({ radius: "30", tint: state[t[0]] ? t[3] : "#ffffff", "tint-opacity": state[t[0]] ? "0.5" : "0.06", bezel: "28", depth: "28", blur: "1" }, "display:flex;height:96px;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:16px;text-align:left;cursor:pointer;border:0;color:#fff;font-family:inherit", ico(t[1]) + '<span style="font-size:13px;font-weight:700">' + t[2] + "</span>");
      tile.setAttribute("role", "button");
      tile.setAttribute("tabindex", "0");
      function toggle() {
        state[t[0]] = !state[t[0]];
        if (tile.__lg2SetParams) tile.__lg2SetParams({ tint: state[t[0]] ? t[3] : "#ffffff", tintOpacity: state[t[0]] ? 0.5 : 0.06 });
      }
      tile.addEventListener("click", toggle);
      tile.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      grid.appendChild(tile);
    });
    wrap.appendChild(grid);
    var sliders = el("div");
    sliders.style.cssText = "margin-top:20px;display:flex;flex-direction:column;gap:8px;padding:0 4px";
    [["sun", 70], ["volume", 40]].forEach(function (s) {
      var row = el("div");
      row.style.cssText = "display:flex;align-items:center;gap:12px";
      var ic = el("span");
      ic.innerHTML = ico(s[0]);
      ic.style.flexShrink = "0";
      row.appendChild(ic);
      var sl = glassSlider({ value: s[1], min: 0, max: 100, thumbW: 40, thumbH: 26, fillColor: "#fff", onChange: function () {} });
      row.appendChild(sl.node);
      sliders.appendChild(row);
    });
    wrap.appendChild(sliders);
    return wrap;
  }
  function widgetMusic() {
    var card = glassDiv({ radius: "38", bezel: "36", depth: "36", blur: "3", "tint-opacity": "0.1" }, "width:100%;max-width:320px;padding:20px;color:#fff");
    var playing = true;
    var t = 34;
    card.innerHTML = '<div style="display:flex;align-items:center;gap:16px"><div style="position:relative;display:grid;width:80px;height:80px;flex-shrink:0;place-items:center;overflow:hidden;border-radius:16px;background:conic-gradient(from 90deg,#ff2d95,#7c3aed,#06b6d4,#ffd400,#ff2d95)"><div style="width:56px;height:56px;border-radius:999px;border:4px solid rgba(0,0,0,.7);background:rgba(0,0,0,.6);animation:lg2-spin 4s linear infinite"><div style="margin:17px auto 0;width:12px;height:12px;border-radius:999px;background:rgba(255,255,255,.8)"></div></div></div><div style="min-width:0;flex:1"><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px;font-weight:800">Refraction</div><div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;color:rgba(255,255,255,.75)">Prism Cascade</div><div style="margin-top:8px;display:flex;height:16px;align-items:flex-end;gap:3px"><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar .7s ease-in-out infinite"></span><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar .83s ease-in-out infinite"></span><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar .96s ease-in-out infinite"></span><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar 1.09s ease-in-out infinite"></span><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar 1.22s ease-in-out infinite"></span><span style="width:3px;height:100%;border-radius:999px;background:#fff;transform-origin:bottom;animation:lg2-bar 1.35s ease-in-out infinite"></span></div></div></div><div style="margin-top:16px" data-w="scrub"></div><div style="margin-top:2px;display:flex;justify-content:space-between;font-size:11px;font-weight:600;color:rgba(255,255,255,.7)"><span data-w="cur">1:11</span><span data-w="rem">-2:23</span></div><div style="margin-top:8px;display:flex;align-items:center;justify-content:center;gap:24px"><button type="button" aria-label="Poprzedni" style="background:none;border:0;color:#fff;cursor:pointer;padding:4px">' + ico("prev") + '</button><button type="button" aria-label="Odtwórz lub pauza" style="display:grid;width:56px;height:56px;place-items:center;border-radius:999px;background:#fff;color:#000;border:0;cursor:pointer;box-shadow:0 8px 20px rgba(0,0,0,.3)">' + ico("pause") + '</button><button type="button" aria-label="Następny" style="background:none;border:0;color:#fff;cursor:pointer;padding:4px">' + ico("next") + "</button></div>";
    var scrub = card.querySelector("[data-w='scrub']");
    var cur = card.querySelector("[data-w='cur']");
    var rem = card.querySelector("[data-w='rem']");
    var playBtn = card.querySelectorAll("button")[1];
    function mm(p) { var s = Math.floor((p / 100) * 214); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
    var sl = glassSlider({ value: t, min: 0, max: 100, step: 0.5, thumbW: 34, thumbH: 22, fillColor: "#fff", onChange: function (v) { t = v; cur.textContent = mm(t); rem.textContent = "-" + mm(100 - t); } });
    scrub.appendChild(sl.node);
    playBtn.addEventListener("click", function () {
      playing = !playing;
      playBtn.innerHTML = ico(playing ? "pause" : "play");
      card.querySelectorAll("span").forEach(function (sp) { sp.style.animationPlayState = playing ? "running" : "paused"; });
    });
    setInterval(function () {
      if (!playing) return;
      t = t >= 100 ? 0 : t + 0.5;
      sl.set(t);
      cur.textContent = mm(t);
      rem.textContent = "-" + mm(100 - t);
    }, 200);
    return card;
  }
  function widgetWeather() {
    var card = glassDiv({ radius: "40", bezel: "38", depth: "38", blur: "2", tint: "#ffd2a8", "tint-opacity": "0.1", saturation: "1.7" }, "width:100%;max-width:320px;padding:24px;color:#fff");
    card.innerHTML = '<div style="display:flex;align-items:flex-start;justify-content:space-between"><div><div style="font-size:56px;font-weight:900;line-height:1">21°</div><div style="margin-top:4px;font-size:14px;color:rgba(255,255,255,.8)">Kraków · pochmurno</div></div><div style="display:grid;width:56px;height:56px;place-items:center;border-radius:999px;background:rgba(255,255,255,.2)">' + ico("sun") + '</div></div><div style="margin-top:20px;display:flex;justify-content:space-between;text-align:center">' + [["Teraz", "21°"], ["15", "23°"], ["16", "24°"], ["17", "22°"], ["18", "19°"]].map(function (h) { return '<div><div style="font-size:12px;color:rgba(255,255,255,.7)">' + h[0] + '</div><div style="margin-top:4px;font-size:16px;font-weight:700">' + h[1] + "</div></div>"; }).join("") + "</div>";
    return card;
  }
  function widgetSwitches() {
    var wrap = el("div");
    wrap.style.cssText = "display:flex;flex-direction:column;gap:16px;width:100%;max-width:320px";
    [["Wi-Fi", true], ["Bluetooth", true], ["Tryb samolotowy", false], ["Skupienie", false]].forEach(function (row) {
      var on = row[1];
      var line = el("div");
      line.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:12px";
      line.appendChild(el("span", "", row[0]));
      line.lastChild.style.cssText = "font-size:14px;font-weight:600;color:#fff";
      var track = el("button");
      track.type = "button";
      track.setAttribute("role", "switch");
      track.setAttribute("aria-checked", String(on));
      track.setAttribute("aria-label", row[0]);
      track.style.cssText = "position:relative;width:64px;height:36px;flex-shrink:0;border-radius:999px;border:0;cursor:pointer;transition:background .3s;background:" + (on ? "var(--accent)" : "rgba(255,255,255,.25)");
      var thumb = el("span");
      thumb.style.cssText = "position:absolute;top:3px;left:" + (on ? "31px" : "3px") + ";width:30px;height:30px;border-radius:999px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.3);transition:left .5s cubic-bezier(.34,1.56,.64,1)";
      track.appendChild(thumb);
      track.addEventListener("click", function () {
        on = !on;
        track.setAttribute("aria-checked", String(on));
        track.style.background = on ? "var(--accent)" : "rgba(255,255,255,.25)";
        thumb.style.left = on ? "31px" : "3px";
      });
      line.appendChild(track);
      wrap.appendChild(line);
    });
    return wrap;
  }
  function widgetSegmented() {
    var wrap = glassDiv({ radius: "999", bezel: "20", depth: "20", blur: "2", "tint-opacity": "0.08" }, "position:relative;display:flex;gap:4px;padding:6px;color:#fff");
    var opts = ["Dzień", "Tydzień", "Miesiąc"];
    var active = 0;
    var ind = el("div");
    ind.style.cssText = "position:absolute;top:6px;bottom:6px;border-radius:999px;background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,.14));box-shadow:inset 0 1px 1px rgba(255,255,255,.7);transition:left .6s cubic-bezier(.34,1.4,.64,1),width .6s cubic-bezier(.34,1.4,.64,1)";
    wrap.appendChild(ind);
    var btns = [];
    opts.forEach(function (label, i) {
      var b = el("button", "", label);
      b.type = "button";
      b.style.cssText = "position:relative;z-index:1;border-radius:999px;padding:10px 18px;font-size:14px;font-weight:600;border:0;background:transparent;cursor:pointer;font-family:inherit;color:" + (i === 0 ? "#fff" : "rgba(255,255,255,.7)");
      b.addEventListener("click", function () {
        active = i;
        btns.forEach(function (x, j) { x.style.color = j === active ? "#fff" : "rgba(255,255,255,.7)"; });
        ind.style.left = b.offsetLeft + "px";
        ind.style.width = b.offsetWidth + "px";
      });
      btns.push(b);
      wrap.appendChild(b);
    });
    setTimeout(function () { ind.style.left = btns[0].offsetLeft + "px"; ind.style.width = btns[0].offsetWidth + "px"; }, 50);
    return wrap;
  }
  function widgetSearch() {
    var wrap = el("div");
    wrap.style.cssText = "width:100%;max-width:340px";
    var field = glassDiv({ radius: "999", bezel: "24", depth: "24", blur: "2", "tint-opacity": "0.08" }, "display:flex;align-items:center;gap:10px;padding:14px 20px;color:#fff");
    field.innerHTML = ico("search") + '<input type="search" placeholder="Szukaj…" aria-label="Szukaj" style="flex:1;border:0;background:transparent;color:#fff;font:inherit;font-size:15px;outline:none;min-width:0">';
    wrap.appendChild(field);
    var panel = glassDiv({ radius: "28", bezel: "28", depth: "28", blur: "3", "tint-opacity": "0.1" }, "margin-top:8px;padding:8px;color:#fff;display:none");
    ["Refrakcja Snella", "Dyspersja chromatyczna", "Motyw Aurora", "Laboratorium"].forEach(function (item) {
      var row = el("button", "", item);
      row.type = "button";
      row.style.cssText = "display:block;width:100%;border-radius:16px;padding:10px 14px;text-align:left;font-size:14px;font-weight:600;color:#fff;background:transparent;border:0;cursor:pointer;font-family:inherit";
      row.addEventListener("mouseenter", function () { row.style.background = "rgba(255,255,255,.15)"; });
      row.addEventListener("mouseleave", function () { row.style.background = "transparent"; });
      row.addEventListener("click", function () { field.querySelector("input").value = item; panel.style.display = "none"; });
      panel.appendChild(row);
    });
    wrap.appendChild(panel);
    field.querySelector("input").addEventListener("focus", function () { panel.style.display = "block"; });
    field.querySelector("input").addEventListener("blur", function () { setTimeout(function () { panel.style.display = "none"; }, 150); });
    return wrap;
  }
  function initComponents() {
    var grid = document.querySelector("[data-lg2-components-grid]");
    if (!grid) return;
    grid.style.gridTemplateColumns = "";
    var items = [
      { kind: "aurora", title: "Control Center", desc: "Kafelki zmieniają tint po włączeniu, suwaki mają szklane kciuki.", h: "450px", node: widgetControlCenter() },
      { kind: "iris", title: "Odtwarzacz muzyki", desc: "Karta ze szklanym scrubberem i animowanym equalizerem.", h: "450px", node: widgetMusic() },
      { kind: "sunset", title: "Widżet pogody", desc: "Gęste szkło z ciepłym tintem na tle zachodu słońca.", h: "450px", node: widgetWeather() },
      { kind: "stripes", title: "Przełączniki", desc: "Kciuk to żywa soczewka — rozciąga się po przyciśnięciu.", h: "400px", node: widgetSwitches() },
      { kind: "gradient", title: "Kontrolki segmentowe", desc: "Szklany wskaźnik płynie ze sprężyną między opcjami.", h: "400px", node: widgetSegmented() },
      { kind: "text", title: "Wyszukiwarka", desc: "Pole rozwija się w panel podpowiedzi, a szkło dopasowuje mapę.", h: "400px", node: widgetSearch() }
    ];
    items.forEach(function (it, i) {
      var rev = el("div", "lg2-reveal");
      rev.style.transitionDelay = ((i % 3) * 80) + "ms";
      rev.appendChild(plate(it.kind, it.title, it.desc, it.h, it.node));
      grid.appendChild(rev);
    });
    var style = document.createElement("style");
    style.textContent = "@media (min-width:640px){[data-lg2-components-grid]{grid-template-columns:1fr 1fr}} @media (min-width:1024px){[data-lg2-components-grid]{grid-template-columns:1fr 1fr 1fr}}";
    document.head.appendChild(style);
    if (window.RJLiquidGlass2) window.RJLiquidGlass2.initGlass(grid);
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
    ".partner-form-card", ".auth-card", ".adm-card", ".kpi-card", ".wid-card"
  ].join(",");

  /* Refrakcja kosztuje: każdy panel to filtr SVG + backdrop-filter.
     Dlatego mamy limit i nie szklimy niczego, co już siedzi w szkle. */
  var MAX_AUTO_SURFACES = 44;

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
      if (!isHeader && added >= MAX_AUTO_SURFACES) break;
      var isHero = /hero/.test(elx.className || "");
      var isCard = /card|option|benefits|window|panel/.test(elx.className || "");
      elx.setAttribute("data-lg2", "");
      elx.setAttribute("data-lg2-radius", isHeader ? "20" : (isHero ? "32" : (isCard ? "22" : "28")));
      elx.setAttribute("data-lg2-bezel", isHeader ? "22" : "28");
      elx.setAttribute("data-lg2-depth", isHeader ? "22" : "30");
      elx.setAttribute("data-lg2-blur", isHeader ? "2" : (isHero ? "2.5" : "1.5"));
      elx.setAttribute("data-lg2-tint-opacity", isHero ? "0.05" : "0.07");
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
    safely("nawigacja", buildNav);
    safely("lupa hero", buildHeroLens);
    safely("reveal", function () { initReveal(document); });
    safely("compare", initCompare);
    safely("lab", initLab);
    safely("motywy", initThemes);
    safely("anatomia", initAnatomy);
    safely("komponenty", initComponents);
    safely("ruch", initMotion);
    safely("auto-szkło", autoGlass);
    safely("obserwator szkła", watchGlass);
    if (window.RJLiquidGlass2) safely("silnik", function () { window.RJLiquidGlass2.initGlass(document); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();

  window.RJLiquidGlassThemes = {
    setScene: setScene,
    stageBg: stageBg,
    glassSlider: glassSlider,
    syncThemeCards: syncThemeCards,
    autoGlass: autoGlass
  };
})(window, document);
