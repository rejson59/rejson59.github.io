/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Kopiowanie i ponowne użycie bez pisemnej zgody zabronione. Licencja: /LICENSE, /licencja */
/* ==========================================================================
   RejHub 2.0 — silnik refrakcji Liquid Glass (vanilla port z
   advanced-liquid-glass-website: engine.ts + Glass.tsx).

   Zamiast rozmycia generujemy dla każdej powierzchni dwie mapy:
     1) mapę przemieszczeń (R = dx, G = dy) — wynik fizycznego załamania
        światła na wypukłej krawędzi szkła (prawo Snella, n = 1.5),
     2) mapę odbić spekularnych (biała poświata na krawędzi, zależna od
        normalnej powierzchni i kierunku światła).
   Mapy trafiają do filtra SVG (feImage + feDisplacementMap), który jest
   używany jako backdrop-filter — dzięki temu tło jest naprawdę
   zniekształcane. Do tego dyspersja kanałów RGB (trzy przebiegi
   feDisplacementMap połączone trybem screen) i światło podążające za
   kursorem (--la, conic-gradient rim).

   Profile: convex (Squircle), dome (Kopuła), lip (Warga), wave (Fala),
   ramp (Rampa), loupe (Lupa — powiększenie + krawędź).

   API:
     window.RJLiquidGlass2 = {
       supportsRefraction, BASE_PARAMS, PROFILES, THEMES, TINTS,
       getProfile, buildMaps, hexToRgb, initGlass(root), applyTheme(id, origin),
       getTheme(), setTheme(id, origin)
     }

   Elementy z [data-lg2] dostają szkło. Atrybuty:
     data-lg2-profile="convex|dome|lip|wave|ramp|loupe"
     data-lg2-radius="28"  data-lg2-bezel="24"  data-lg2-depth="28"
     data-lg2-blur="1.5"   data-lg2-dispersion="0.2"  data-lg2-saturation="1.5"
     data-lg2-brightness="1.06"  data-lg2-tint="#ffffff"  data-lg2-tint-opacity="0.07"
     data-lg2-specular="0.9"  data-lg2-shadow="0.3"  data-lg2-rim="1"
     data-lg2-shine="0|1" (domyślnie 1)
   ========================================================================== */
(function (window, document) {
  "use strict";
  if (window.RJLiquidGlass2) return;

  /* ---------- profile ---------- */
  var PROFILES = [
    { id: "convex", name: "Squircle", desc: "Wypukła krawędź Apple — łagodne wejście, mocne załamanie przy brzegu." },
    { id: "dome", name: "Kopuła", desc: "Półkulista krawędź, silniejsze zakrzywienie i szybsza zmiana kąta." },
    { id: "lip", name: "Warga", desc: "Pierścień refrakcji w środku fazki — brzeg i środek pozostają spokojne." },
    { id: "wave", name: "Fala", desc: "Oscylująca refrakcja — krawędź faluje jak ciecz." },
    { id: "ramp", name: "Rampa", desc: "Liniowo malejące załamanie — szkło jak szlifowana fazka." },
    { id: "loupe", name: "Lupa", desc: "Powiększenie całej powierzchni + wypukła krawędź." }
  ];

  var N = 160;
  var profileCache = new Map();

  function refract(h) {
    var out = new Float32Array(N + 1);
    var max = 0;
    for (var i = 0; i <= N; i++) {
      var u = i / N;
      var e = 0.002;
      var a = Math.max(0, u - e);
      var b = Math.min(1, u + e);
      var slope = (h(b) - h(a)) / (b - a);
      var t1 = Math.atan(Math.abs(slope));
      var t2 = Math.asin(Math.sin(t1) / 1.5);
      var m = Math.tan(t1 - t2) * (0.5 + h(u));
      out[i] = m;
      if (m > max) max = m;
    }
    for (var j = 0; j <= N; j++) out[j] /= max || 1;
    return out;
  }

  function getProfile(p) {
    var hit = profileCache.get(p);
    if (hit) return hit;
    var data;
    switch (p) {
      case "dome":
        data = refract(function (u) { return Math.sqrt(Math.max(0, 1 - (1 - u) * (1 - u))); });
        break;
      case "lip":
        data = new Float32Array(N + 1);
        for (var i1 = 0; i1 <= N; i1++) data[i1] = Math.sin(Math.PI * Math.pow(i1 / N, 0.55));
        break;
      case "wave":
        data = new Float32Array(N + 1);
        for (var i2 = 0; i2 <= N; i2++) {
          var u2 = i2 / N;
          data[i2] = Math.pow(1 - u2, 1.2) * (0.55 + 0.45 * Math.cos(u2 * Math.PI * 4));
        }
        break;
      case "ramp":
        data = new Float32Array(N + 1);
        for (var i3 = 0; i3 <= N; i3++) data[i3] = 1 - i3 / N;
        break;
      case "convex":
      case "loupe":
      default:
        data = refract(function (u) { return Math.pow(1 - Math.pow(1 - u, 4), 0.25); });
    }
    profileCache.set(p, data);
    return data;
  }

  function sample(prof, u) {
    var f = Math.min(1, Math.max(0, u)) * N;
    var i = Math.floor(f);
    var t = f - i;
    var a = prof[i];
    var b = prof[Math.min(N, i + 1)];
    return a + (b - a) * t;
  }

  var mapCache = new Map();

  function buildMaps(w, h, radius, bezel, profile, res) {
    res = res || 1;
    var key = [w, h, Math.round(radius * 10), Math.round(bezel * 10), profile, res.toFixed(2)].join("|");
    var cached = mapCache.get(key);
    if (cached) return cached;
    var cw = Math.max(2, Math.round(w * res));
    var ch = Math.max(2, Math.round(h * res));
    var dc = document.createElement("canvas");
    var sc = document.createElement("canvas");
    dc.width = sc.width = cw;
    dc.height = sc.height = ch;
    var dctx = dc.getContext("2d");
    var sctx = sc.getContext("2d");
    /* Bez canvasa (stare przeglądarki, tryb ziemniaka, środowiska testowe)
       nie ma map — render() sam wraca wtedy do czystego blur. */
    if (!dctx || !sctx || !dctx.createImageData) return null;
    var dimg = dctx.createImageData(cw, ch);
    var simg = sctx.createImageData(cw, ch);
    var dd = dimg.data;
    var sd = simg.data;
    var loupe = profile === "loupe";
    var prof = getProfile(profile);
    var hw = cw / 2;
    var hh = ch / 2;
    var r = Math.max(0.5, Math.min(radius * res, hw, hh));
    var B = Math.max(1, Math.min(bezel * res, Math.min(hw, hh)));
    var fall = 1.1 * res + B * 0.07;
    var L1x = -0.62;
    var L1y = -0.78;
    for (var y = 0; y < ch; y++) {
      for (var x = 0; x < cw; x++) {
        var px = x + 0.5 - hw;
        var py = y + 0.5 - hh;
        var qx = Math.abs(px) - (hw - r);
        var qy = Math.abs(py) - (hh - r);
        var ox = Math.max(qx, 0);
        var oy = Math.max(qy, 0);
        var outside = Math.hypot(ox, oy);
        var din = -(outside + Math.min(Math.max(qx, qy), 0) - r);
        var nx, ny;
        if (qx > 0 && qy > 0) {
          nx = (ox / outside) * Math.sign(px);
          ny = (oy / outside) * Math.sign(py);
        } else if (qx > qy) {
          nx = Math.sign(px); ny = 0;
        } else {
          nx = 0; ny = Math.sign(py);
        }
        var vx = 0, vy = 0;
        var u = din / B;
        if (u < 1 && din >= -1) {
          var m = sample(prof, u);
          vx = -nx * m;
          vy = -ny * m;
        }
        if (loupe) {
          vx = vx * 0.85 - (px / hw) * 0.6;
          vy = vy * 0.85 - (py / hh) * 0.6;
          var len = Math.hypot(vx, vy);
          if (len > 1) { vx /= len; vy /= len; }
        }
        var i = (y * cw + x) * 4;
        dd[i] = 127.5 + vx * 127;
        dd[i + 1] = 127.5 + vy * 127;
        dd[i + 2] = 128;
        dd[i + 3] = 255;
        if (u < 1 && din >= -1) {
          var d1 = nx * L1x + ny * L1y;
          var k = Math.pow(Math.max(0, d1), 1.4) + 0.55 * Math.pow(Math.max(0, -d1), 1.4) + 0.08;
          var a = Math.min(1, k * Math.exp(-Math.max(0, din) / fall));
          sd[i] = 255; sd[i + 1] = 255; sd[i + 2] = 255; sd[i + 3] = a * 235;
        }
      }
    }
    dctx.putImageData(dimg, 0, 0);
    sctx.putImageData(simg, 0, 0);
    var out = { disp: dc.toDataURL("image/png"), spec: sc.toDataURL("image/png") };
    if (mapCache.size > 90) mapCache.delete(mapCache.keys().next().value);
    mapCache.set(key, out);
    return out;
  }

  /* ---------- motywy (themes.ts) ---------- */
  var THEMES = [
    { id: "aurora", name: "Aurora", tagline: "Zorza polarna i chłodne szkło", dark: true, fg: "#ffffff", muted: "rgba(255,255,255,.72)", accent: "#67e8f9", accent2: "#c4b5fd", ink: "rgba(255,255,255,.26)", scrim: "rgba(0,0,0,.18)", swatch: "radial-gradient(circle at 20% 20%,#22d3ee 0,transparent 45%),radial-gradient(circle at 80% 30%,#8b5cf6 0,transparent 50%),radial-gradient(circle at 50% 100%,#34d399 0,transparent 55%),#050816", glass: { dispersion: 0.8, depth: 40, tintOpacity: 0.06 } },
    { id: "sunset", name: "Zachód", tagline: "Ciepła refrakcja o złotej godzinie", dark: true, fg: "#fff7ed", muted: "rgba(255,247,237,.78)", accent: "#fdba74", accent2: "#f9a8d4", ink: "rgba(255,240,220,.3)", scrim: "rgba(40,0,30,.16)", swatch: "linear-gradient(180deg,#1b0b3a,#7a1fa2 40%,#ff4e7e 70%,#ffb347)", glass: { tint: "#ffd2a8", tintOpacity: 0.08, saturation: 1.7, dispersion: 0.3 } },
    { id: "neon", name: "Neon Grid", tagline: "Synthwave i mocna dyspersja", dark: true, fg: "#fdf4ff", muted: "rgba(253,244,255,.74)", accent: "#f0abfc", accent2: "#22d3ee", ink: "rgba(255,80,220,.45)", scrim: "rgba(0,0,0,.12)", swatch: "linear-gradient(180deg,#0b0221 0,#2a0a5e 55%,#000 55%),#000", glass: { dispersion: 0.95, depth: 36, tint: "#f0abfc", tintOpacity: 0.05, saturation: 1.9, specular: 1.2 } },
    { id: "ocean", name: "Głębia", tagline: "Podwodne światło i kaustyki", dark: true, fg: "#ecfeff", muted: "rgba(236,254,255,.76)", accent: "#5eead4", accent2: "#7dd3fc", ink: "rgba(220,255,255,.3)", scrim: "rgba(0,20,40,.14)", swatch: "linear-gradient(180deg,#48cae4,#0077b6 50%,#001d3d)", glass: { tint: "#a5f3fc", tintOpacity: 0.07, blur: 3, bezel: 28, depth: 32, dispersion: 0.25 } },
    { id: "porcelain", name: "Porcelana", tagline: "Jasne, graficzne, papierowe", dark: false, fg: "#16130f", muted: "rgba(22,19,15,.68)", accent: "#ff4d2e", accent2: "#1f3bff", ink: "rgba(22,19,15,.3)", scrim: "rgba(255,255,255,0)", swatch: "radial-gradient(circle at 25% 35%,#ff4d2e 0 22%,transparent 23%),radial-gradient(circle at 75% 60%,#1f3bff 0 26%,transparent 27%),#efeae1", glass: { tintOpacity: 0.18, saturation: 1.3, brightness: 1.04, dispersion: 0.15, shadow: 0.2, specular: 0.8 } },
    { id: "candy", name: "Cukierek", tagline: "Pastelowe żelki i soczysty połysk", dark: false, fg: "#3b0a45", muted: "rgba(59,10,69,.7)", accent: "#ec4899", accent2: "#8b5cf6", ink: "rgba(120,20,120,.26)", scrim: "rgba(255,255,255,0)", swatch: "radial-gradient(circle at 20% 30%,#ff8fd1 0 25%,transparent 26%),radial-gradient(circle at 80% 70%,#8fd3ff 0 28%,transparent 29%),linear-gradient(135deg,#ffd6f2,#fff3c4)", glass: { tint: "#ffd1ec", tintOpacity: 0.2, saturation: 1.6, dispersion: 0.4, shadow: 0.22, specular: 1 } },
    { id: "noir", name: "Noir", tagline: "Czerń, biel i czyste załamanie", dark: true, fg: "#fafafa", muted: "rgba(250,250,250,.68)", accent: "#e5e5e5", accent2: "#a3a3a3", ink: "rgba(255,255,255,.3)", scrim: "rgba(0,0,0,.1)", swatch: "repeating-linear-gradient(115deg,#fff 0 10px,#000 10px 30px)", glass: { dispersion: 0, saturation: 1, depth: 34, tintOpacity: 0.04, specular: 1, blur: 0.5 } },
    { id: "iris", name: "Iris", tagline: "Opalizujące rzeźby 3D", dark: true, fg: "#ffffff", muted: "rgba(255,255,255,.78)", accent: "#f9a8d4", accent2: "#93c5fd", ink: "rgba(255,255,255,.26)", scrim: "rgba(0,0,0,.25)", swatch: "linear-gradient(135deg,#ff2d95,#7c3aed 45%,#06b6d4)", glass: { dispersion: 0.55, tintOpacity: 0.05 } },
    { id: "alpine", name: "Alpy", tagline: "Fotograficzny brzeg jeziora", dark: true, fg: "#ffffff", muted: "rgba(255,255,255,.8)", accent: "#fde68a", accent2: "#99f6e4", ink: "rgba(255,255,255,.28)", scrim: "rgba(0,0,0,.28)", swatch: "linear-gradient(180deg,#f9c97c,#4aa8a8 60%,#143a3c)", glass: { blur: 2.5, tintOpacity: 0.06, dispersion: 0.2, bezel: 26 } },
    { id: "tokyo", name: "Tokio", tagline: "Deszcz, neony i mokry asfalt", dark: true, fg: "#ffffff", muted: "rgba(255,255,255,.78)", accent: "#fb7185", accent2: "#38bdf8", ink: "rgba(255,255,255,.26)", scrim: "rgba(0,0,0,.3)", swatch: "linear-gradient(135deg,#0f0c29,#e11d74 50%,#06b6d4)", glass: { dispersion: 0.7, depth: 34, tintOpacity: 0.05, saturation: 1.7 } }
  ];
  var TINTS = ["#ffffff", "#bae6fd", "#a5f3fc", "#bbf7d0", "#fde68a", "#ffb347", "#fda4af", "#f0abfc", "#c4b5fd", "#000000"];
  var BASE_PARAMS = { profile: "convex", bezel: 30, depth: 36, blur: 1.5, dispersion: 0.2, saturation: 1.5, brightness: 1.06, tint: "#ffffff", tintOpacity: 0.07, specular: 0.9, shadow: 0.3, rim: 1 };

  var supportsRefraction = /Chrome\/|Chromium\//.test(navigator.userAgent || "") && !/iPhone|iPad|iPod/.test(navigator.userAgent || "");

  function hexToRgb(hex) {
    var h = String(hex || "#ffffff").replace("#", "");
    if (h.length === 3) h = h.split("").map(function (c) { return c + c; }).join("");
    var n = parseInt(h, 16);
    if (isNaN(n)) return "255,255,255";
    return ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255);
  }

  function themeParams(theme) {
    var p = {};
    for (var k in BASE_PARAMS) p[k] = BASE_PARAMS[k];
    for (var k2 in theme.glass) p[k2] = theme.glass[k2];
    return p;
  }

  /* ---------- globalne światło podążające za kursorem ---------- */
  var lightItems = new Set();
  var mx = 0, my = 0, lraf = 0, bound = false;
  function lightTick() {
    lraf = 0;
    lightItems.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      var ang = (Math.atan2(mx - cx, -(my - cy)) * 180) / Math.PI;
      el.style.setProperty("--la", ang.toFixed(1) + "deg");
    });
  }
  function scheduleLight() { if (!lraf) lraf = requestAnimationFrame(lightTick); }
  function registerLight(el) {
    if (!bound) {
      bound = true;
      window.addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; scheduleLight(); }, { passive: true });
      window.addEventListener("scroll", scheduleLight, { passive: true });
    }
    lightItems.add(el);
    scheduleLight();
    return function () { lightItems.delete(el); };
  }

  /* ---------- Glass ---------- */
  var fidSeq = 0;
  var glassRegistry = [];
  var lensRegistry = [];
  var scrollT = null;
  window.addEventListener("scroll", function () {
    var dex = document.documentElement;
    if (!dex.classList.contains("lg2-scrolling")) dex.classList.add("lg2-scrolling");
    if (scrollT) clearTimeout(scrollT);
    scrollT = setTimeout(function () { dex.classList.remove("lg2-scrolling"); }, 160);
  }, { passive: true });
  var lensTick = false;
  function updateLenses() {
    for (var i = lensRegistry.length - 1; i >= 0; i--) {
      var e = lensRegistry[i];
      if (!e.el.isConnected) { lensRegistry.splice(i, 1); continue; }
      if (e.pos) e.pos();
    }
  }
  window.addEventListener("scroll", function () {
    if (lensTick) return;
    lensTick = true;
    window.requestAnimationFrame(function () { lensTick = false; updateLenses(); });
  }, { passive: true });
  function rerenderAll() {
    for (var i = glassRegistry.length - 1; i >= 0; i--) {
      var elx = glassRegistry[i];
      if (!elx.isConnected) { glassRegistry.splice(i, 1); continue; }
      if (elx.__lg2Render) elx.__lg2Render();
    }
  }
  function readNum(el, name, fallback) {
    var v = el.getAttribute("data-lg2-" + name);
    if (v === null || v === "") return fallback;
    var n = parseFloat(v);
    return isNaN(n) ? fallback : n;
  }
  function readStr(el, name, fallback) {
    var v = el.getAttribute("data-lg2-" + name);
    return (v === null || v === "") ? fallback : v;
  }

  function glassParamsFor(el, theme) {
    var base = themeParams(theme);
    var p = {
      profile: readStr(el, "profile", base.profile),
      bezel: readNum(el, "bezel", base.bezel),
      depth: readNum(el, "depth", base.depth),
      blur: readNum(el, "blur", base.blur),
      dispersion: readNum(el, "dispersion", base.dispersion),
      saturation: readNum(el, "saturation", base.saturation),
      brightness: readNum(el, "brightness", base.brightness),
      tint: readStr(el, "tint", base.tint),
      tintOpacity: readNum(el, "tint-opacity", base.tintOpacity),
      specular: readNum(el, "specular", base.specular),
      shadow: readNum(el, "shadow", base.shadow),
      rim: readNum(el, "rim", base.rim)
    };
    return p;
  }

  function applyGlass(el, theme) {
    if (el.__lg2) return;
    el.__lg2 = true;
    el.classList.add("lg2-glass");
    var shine = readStr(el, "shine", "1") !== "0";
    var radiusWanted = readNum(el, "radius", 28);
    var p = glassParamsFor(el, theme);
    var fid = "lg2-" + (++fidSeq);
    var svg = null;
    var tintLayer = null;
    var rimLayer = null;
    var visible = false;
    var w = 0, h = 0;
    var unregister = null;

    var lens = null, lensSrc = null;
    function positionLens() {
      if (!lensSrc) return;
      var rc = el.getBoundingClientRect();
      lensSrc.style.transform = "translate(" + (-rc.left) + "px," + (-rc.top) + "px)";
    }
    function ensureLayers() {
      if (!supportsRefraction && !lens && el.hasAttribute("data-lg2-lens")) {
        /* Poza Chromium backdrop-filter nie umie url() — budujemy PRAWDZIWĄ
           soczewkę: klon sceny w środku tafli z dyspersją przez zwykły
           filter: url(#…), który Firefox/Safari wspierają od lat. */
        lens = document.createElement("span");
        lens.className = "lg2-glass-layer lg2-lens";
        lens.setAttribute("aria-hidden", "true");
        el.insertBefore(lens, el.firstChild);
        lensRegistry.push({ el: el, pos: positionLens });
      }
      if (!tintLayer) {
        tintLayer = document.createElement("span");
        tintLayer.className = "lg2-glass-layer";
        tintLayer.setAttribute("aria-hidden", "true");
        el.insertBefore(tintLayer, el.firstChild);
      }
      if (shine && !rimLayer) {
        rimLayer = document.createElement("span");
        rimLayer.className = "lg2-glass-layer lg2-glass-rim";
        rimLayer.setAttribute("aria-hidden", "true");
        el.appendChild(rimLayer);
      }
    }

    var mapKey = "", mapCache = null;
    function cachedMaps(w, h, r, bezel, profile, res) {
      var k = [w, h, r, bezel, profile, res].join("|");
      if (k !== mapKey) { mapKey = k; mapCache = buildMaps(w, h, r, bezel, profile, res); }
      return mapCache;
    }
    function render() {
      if (w < 2 || h < 2) return;
      /* Poza viewportem backdrop-filter = none: przeglądarka nie przelicza
       refrakcji kart, których nie widać (scroll nie mieli 24 filtrów). */
      if (!visible) {
        put("backdrop-filter", "backdropFilter", "none");
        put("-webkit-backdrop-filter", "webkitBackdropFilter", "none");
        return;
      }
      var r = Math.min(radiusWanted, w / 2, h / 2);
      var bezel = Math.max(1, Math.min(p.bezel, Math.min(w, h) / 2 || p.bezel));
      var de = document.documentElement;
      var potato = de.classList.contains("rj-potato");
      var scrolling = de.classList.contains("lg2-scrolling");
      /* Dyspersja liczona co klatkę scrolla = killer płynności. W ruchu
         zostaje tani filtr (Chromium) lub czysta szyba (reszta), pełna
         refrakcja wraca ~160 ms po zatrzymaniu — i wtedy ją CZUĆ. */
      var hasLens = el.hasAttribute("data-lg2-lens");
      var active = visible && w > 1 && h > 1 && !potato && !scrolling && (supportsRefraction || hasLens);
      var res = Math.min(1, Math.sqrt(90000 / Math.max(1, w * h)));
      var maps = active ? cachedMaps(w, h, r, bezel, p.profile, res) : null;
      var bf;
      if (scrolling) {
        bf = supportsRefraction ? "blur(2px) saturate(1.4) brightness(1.05)" : "none";
      } else if (maps && supportsRefraction) {
        bf = "blur(" + p.blur + "px) url(#" + fid + ") saturate(" + p.saturation + ") brightness(" + p.brightness + ")";
      } else {
        /* Czysta szyba: bez mleka, bez kosztu — refrakcja tylko w Chromium
           i tylko na soczewkach bohaterskich, reszta niesie materiał szkła
           samym tintem, rimem i krawędzią. */
        bf = "none";
      }
      /* Stare arkusze (lg-panels, lg-v2) stawiają background/backdrop-filter/
         box-shadow z !important — inline BEZ wagi przegrywał i karty zostały
         w starym materiale. Inline !important wygrywa z arkuszem !important.
         Wyjątek: tryb ziemniaka — tam guard MA prawo zdjąć filtre. */
      var imp = document.documentElement.classList.contains("rj-potato") ? "" : "important";
      function put(prop, camel, val) {
        el.style.setProperty(prop, val, imp);
        /* Środowiska, które gubią setProperty (jsdom): zapis przez akcesor. */
        if (!el.style.getPropertyValue(prop)) { try { el.style[camel] = val; } catch (e) {} }
      }
      put("border-radius", "borderRadius", r + "px");
      put("backdrop-filter", "backdropFilter", bf);
      put("-webkit-backdrop-filter", "webkitBackdropFilter", bf);
      put("background-color", "backgroundColor", "transparent");
      var bi = window.getComputedStyle(el).backgroundImage || "";
      if (bi && bi !== "none" && /gradient/.test(bi)) put("background-image", "backgroundImage", "none");
      var sh = p.shadow, rm = p.rim;
      put("box-shadow", "boxShadow", [
        "0 14px 40px rgba(0,0,0," + (0.28 * sh) + ")",
        "0 2px 8px rgba(0,0,0," + (0.18 * sh) + ")",
        "inset 0 1px 1px rgba(255,255,255," + (0.55 * rm) + ")",
        "inset 0 -1px 1px rgba(255,255,255," + (0.22 * rm) + ")",
        "inset 0 0 16px rgba(255,255,255," + (0.06 * rm) + ")"
      ].join(","));
      ensureLayers();
      if (lens) {
        if (!lensSrc && maps) {
          var bd = document.querySelector(".lg2-scene-backdrop");
          if (bd) {
            lensSrc = bd.cloneNode(true);
            lensSrc.classList.add("lg2-lens-src");
            lens.appendChild(lensSrc);
          }
        }
        if (lensSrc) {
          lensSrc.style.filter = "url(#" + fid + ") blur(" + p.blur + "px) saturate(" + p.saturation + ") brightness(" + p.brightness + ")";
          positionLens();
        }
      }
      var rgb = hexToRgb(p.tint);
      tintLayer.style.background = "linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0) 42%, rgba(255,255,255,0.05)), rgba(" + rgb + "," + p.tintOpacity + ")";
      if (rimLayer) rimLayer.style.opacity = String(p.rim);
      if (maps) {
        if (!svg) {
          svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          svg.setAttribute("aria-hidden", "true");
          svg.setAttribute("width", "0");
          svg.setAttribute("height", "0");
          svg.style.position = "absolute";
          svg.style.pointerEvents = "none";
          el.appendChild(svg);
        }
        var d = p.dispersion * 0.35;
        var scale = 2 * p.depth;
        var ns = "http://www.w3.org/2000/svg";
        svg.innerHTML = "";
        var defs = document.createElementNS(ns, "defs");
        var filter = document.createElementNS(ns, "filter");
        filter.setAttribute("id", fid);
        filter.setAttribute("color-interpolation-filters", "sRGB");
        function fe(name, attrs) {
          var n = document.createElementNS(ns, name);
          for (var k in attrs) n.setAttribute(k, attrs[k]);
          return n;
        }
        filter.appendChild(fe("feImage", { href: maps.disp, x: "0", y: "0", width: String(w), height: String(h), preserveAspectRatio: "none", result: "map" }));
        if (d > 0.002) {
          filter.appendChild(fe("feDisplacementMap", { in: "SourceGraphic", in2: "map", scale: String(scale * (1 + d)), xChannelSelector: "R", yChannelSelector: "G", result: "dr" }));
          filter.appendChild(fe("feColorMatrix", { in: "dr", type: "matrix", values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "cr" }));
          filter.appendChild(fe("feDisplacementMap", { in: "SourceGraphic", in2: "map", scale: String(scale), xChannelSelector: "R", yChannelSelector: "G", result: "dg" }));
          filter.appendChild(fe("feColorMatrix", { in: "dg", type: "matrix", values: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "cg" }));
          filter.appendChild(fe("feDisplacementMap", { in: "SourceGraphic", in2: "map", scale: String(scale * (1 - d)), xChannelSelector: "R", yChannelSelector: "G", result: "db" }));
          filter.appendChild(fe("feColorMatrix", { in: "db", type: "matrix", values: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0", result: "cb" }));
          filter.appendChild(fe("feBlend", { in: "cr", in2: "cg", mode: "screen", result: "rg" }));
          filter.appendChild(fe("feBlend", { in: "rg", in2: "cb", mode: "screen", result: "refracted" }));
        } else {
          filter.appendChild(fe("feDisplacementMap", { in: "SourceGraphic", in2: "map", scale: String(scale), xChannelSelector: "R", yChannelSelector: "G", result: "refracted" }));
        }
        filter.appendChild(fe("feImage", { href: maps.spec, x: "0", y: "0", width: String(w), height: String(h), preserveAspectRatio: "none", result: "spec0" }));
        var comp = fe("feComponentTransfer", { in: "spec0", result: "spec" });
        comp.appendChild(fe("feFuncA", { type: "linear", slope: String(p.specular) }));
        filter.appendChild(comp);
        filter.appendChild(fe("feBlend", { in: "spec", in2: "refracted", mode: "normal" }));
        defs.appendChild(filter);
        svg.appendChild(defs);
      } else if (svg) {
        svg.innerHTML = "";
      }
    }

    function measure() {
      var nw = el.offsetWidth, nh = el.offsetHeight;
      if (nw !== w || nh !== h) { w = nw; h = nh; render(); }
    }

    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(function () { measure(); });
      ro.observe(el);
    } else {
      window.addEventListener("resize", measure);
    }
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        var was = visible;
        visible = entries[0].isIntersecting;
        if (visible !== was) render();
      }, { rootMargin: "160px" });
      io.observe(el);
    } else {
      visible = true;
    }
    if (shine) unregister = registerLight(el);
    measure();
    el.__lg2Render = render;
    glassRegistry.push(el);
    el.__lg2SetParams = function (next) {
      p = Object.assign({}, p, next);
      render();
    };
  }

  /* ---------- motyw: zastosowanie + scena ---------- */
  var currentId = "aurora";
  try {
    var saved = localStorage.getItem("lg-theme");
    if (saved && THEMES.some(function (t) { return t.id === saved; })) currentId = saved;
  } catch (e) {}

  function findTheme(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }

  function applyThemeVars(theme) {
    var r = document.documentElement.style;
    r.setProperty("--fg", theme.fg);
    r.setProperty("--muted", theme.muted);
    r.setProperty("--accent", theme.accent);
    r.setProperty("--accent2", theme.accent2);
    r.setProperty("--ink", theme.ink);
    r.setProperty("--scrim", theme.scrim);
    r.setProperty("--lg2-fg", theme.fg);
    r.setProperty("--lg2-muted", theme.muted);
    r.setProperty("--lg2-accent", theme.accent);
    r.setProperty("--lg2-accent2", theme.accent2);
    r.setProperty("--lg2-ink", theme.ink);
    r.setProperty("--lg2-scrim", theme.scrim);
    r.setProperty("--lg2-dark", theme.dark ? "1" : "0");
    document.documentElement.setAttribute("data-lg-theme", theme.id);
    try { localStorage.setItem("lg-theme", theme.id); } catch (e) {}
  }

  function initGlass(root) {
    var theme = findTheme(currentId);
    var scope = root || document;
    var list = scope.querySelectorAll ? scope.querySelectorAll("[data-lg2]") : [];
    for (var i = 0; i < list.length; i++) applyGlass(list[i], theme);
  }

  function setTheme(id, origin) {
    var theme = findTheme(id);
    currentId = theme.id;
    applyThemeVars(theme);
    if (window.RJLiquidGlassThemes && window.RJLiquidGlassThemes.setScene) {
      window.RJLiquidGlassThemes.setScene(theme.id, origin || { x: 50, y: 50 });
    }
    /* przelicz szkło pod nowy tint/dyspersję */
    var list = document.querySelectorAll("[data-lg2]");
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.__lg2SetParams) el.__lg2SetParams(theme.glass || {});
    }
  }

  /* start */
  applyThemeVars(findTheme(currentId));
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { initGlass(document); });
  } else {
    initGlass(document);
  }
  if ("MutationObserver" in window) {
    /* Zmiana klasy na <html> (tryb ziemniaka włącz/wyłącz) przelicza tafle. */
    var moClass = new MutationObserver(function () { rerenderAll(); });
    moClass.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    var mo = new MutationObserver(function (records) {
      for (var i = 0; i < records.length; i++) {
        var nodes = records[i].addedNodes;
        for (var j = 0; j < nodes.length; j++) {
          var n = nodes[j];
          if (n.nodeType !== 1) continue;
          if (n.hasAttribute && n.hasAttribute("data-lg2")) applyGlass(n, findTheme(currentId));
          if (n.querySelectorAll) initGlass(n);
        }
      }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
  }

  window.RJLiquidGlass2 = {
    supportsRefraction: supportsRefraction,
    BASE_PARAMS: BASE_PARAMS,
    PROFILES: PROFILES,
    THEMES: THEMES,
    TINTS: TINTS,
    getProfile: getProfile,
    buildMaps: buildMaps,
    hexToRgb: hexToRgb,
    initGlass: initGlass,
    applyTheme: applyThemeVars,
    getTheme: function () { return findTheme(currentId); },
    setTheme: setTheme,
    findTheme: findTheme
  };
})(window, document);
