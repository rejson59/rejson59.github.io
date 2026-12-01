/* Testy przeglądarkowe loadera (jsdom) — zachowanie, nie wygląd.
 *
 * Uruchomienie:
 *   cd scripts/jsdom && npm install && node loader.test.js
 *
 * Sprawdzają to, czego nie widać w statycznym teście HTML:
 *  - pasek postępu: kroki, monotoniczność, limit 90%, dobicie, reset,
 *  - kolejność zdarzeń przy chowaniu nakładki,
 *  - nakładka NIE MOŻE zostać na ekranie (ani zamarznąć w połowie znikania),
 *  - pasek NIE MOŻE się cofać przy przejściu na podstronę,
 *  - podglądy: maszyna stanów, bramka loadera, start pojedynczo,
 *  - słabe urządzenie: zastój wątku, wolne klatki.
 */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { openPage } = require("./page-fixture");

const ROOT = path.resolve(__dirname, "..", "..");
const HTML = fs.readFileSync(path.join(ROOT, "rejhub2/index.html"), "utf8");
const LOADER = fs.readFileSync(path.join(ROOT, "js", "loader.js"), "utf8");

/* Szybkie warianty watchdogów — inaczej testy trwałyby minutami. */
const LOADER_FAST = LOADER
  .replace("var MIN_SHOW_MS = 3000;", "var MIN_SHOW_MS = 320;")
  .replace("var PREVIEW_TIMEOUT_MS = 15000;", "var PREVIEW_TIMEOUT_MS = 120;")
  .replace("var PREVIEW_RETRY_MS = 15000;", "var PREVIEW_RETRY_MS = 160;")
  .replace("}, 1200);", "}, 60);")
  .replace("[700, 1800, 4000].forEach", "[].forEach");

const bodyStart = HTML.search(/<body(?:\s[^>]*)?>/i);
const bootStart = HTML.indexOf("<!-- Loader startuje NATYCHMIAST");
const bootEnd = HTML.indexOf("</script>", bootStart) + 9;
const overlayHtml = HTML.slice(bodyStart, bootStart);
const bootCode = HTML.slice(bootStart, bootEnd)
  .replace(/^[\s\S]*?<script>/, "")
  .replace(/<\/script>$/, "");

const out = [];
const check = (name, cond, detail) => {
  out.push(!!cond);
  console.log((cond ? "  ✔ " : "  ✘ ") + name + (detail ? "  [" + detail + "]" : ""));
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const cls = (el) => Array.from(el.classList).sort().join(" ");
const scale = (fill) => {
  const m = /scaleX\(([\d.]+)\)/.exec(fill.style.transform || "");
  return m ? parseFloat(m[1]) : 0;
};
const CARD = (i) => `<a class="card-preview" href="x${i}" target="_blank">
  <div class="card-preview-frame"><iframe data-src="https://rejson59.github.io/P${i}/"></iframe></div></a>`;

/* Testy maszyny stanów używają potwierdzonego workera; ochronę audio
   sprawdza osobny test rzeczywistej przeglądarki. */
function mockSilentWorker(w) {
  w.MessageChannel = function () { const port1 = {close(){}}; this.port1 = port1; this.port2 = { reply: data => setTimeout(() => port1.onmessage({data}), 0) }; };
  Object.defineProperty(w.navigator, 'serviceWorker', {value:{
    controller:{scriptURL:'https://rejson59.github.io/sw.js?v=2',postMessage(message, ports){ports[0].reply(message);}},
    getRegistration(){return Promise.resolve({active:{scriptURL:'https://rejson59.github.io/sw.js?v=2'}});},
    addEventListener(){}, removeEventListener(){},
    register(){return Promise.resolve({update(){return Promise.resolve();}});}
  }});
}

function mk(html, evalBoot, evalLoader) {
  const dom = new JSDOM("<!doctype html><html><body>" + html + "</body></html>", {
    url: "https://rejson59.github.io/", runScripts: "outside-only", pretendToBeVisual: true
  });
  dom.window.Element.prototype.animate = undefined;
  mockSilentWorker(dom.window);
  if (evalBoot) dom.window.eval(bootCode);
  if (evalLoader !== null) dom.window.eval(evalLoader === undefined ? LOADER_FAST : evalLoader);
  return dom;
}

(async () => {
  console.log("\n=== A. PASEK: TEMPO, MONOTONICZNOŚĆ, LIMIT ===");
  {
    /* bez loader.js — testujemy sam kontroler paska w izolacji */
    const d = mk(overlayHtml, true, null);
    const w = d.window, doc = w.document;
    const bar = doc.querySelector(".rj-progress"), fill = doc.querySelector(".rj-progress-fill");
    const stage = doc.querySelector(".rj-loader-stage");

    check("kontroler istnieje", !!(w.RJProgress && w.RJProgress.set));
    check("markup: pasek + fill + shine", !!bar && !!fill && !!doc.querySelector(".rj-progress-shine"));
    check("etap startowy: „uruchamianie”", stage && stage.textContent === "uruchamianie", stage ? stage.textContent : "brak");

    const samples = [];
    const timer = setInterval(() => samples.push(scale(fill)), 60);
    await wait(1000);
    const poSekundzie = scale(fill);
    await wait(2400);
    clearInterval(timer);

    console.log("   przebieg:", samples.map((v) => v.toFixed(2)).join(" "));
    check("pasek ruszył sam", samples.some((v) => v > 0.03));
    check("nigdy się nie cofa", samples.every((v, i) => i === 0 || v >= samples[i - 1] - 0.0001));
    check("po sekundzie NIE ma jeszcze połowy", poSekundzie < 0.45, "scaleX=" + poSekundzie.toFixed(3));
    check("po ~3,4 s pasek jest wysoko", samples[samples.length - 1] > 0.45, "scaleX=" + samples[samples.length - 1].toFixed(3));
    /* do 3 s brama trzyma 55%; po trzeciej sekundzie wolno jej rosnąć (max 90%) */
    check("brama trzyma do 55% przez pierwsze 3 s",
      samples.slice(0, 46).every((v) => v <= 0.5501),
      "max=" + Math.max(...samples.slice(0, 46)).toFixed(3));
    check("nigdy nie przekracza 90% bez realnego końca", samples.every((v) => v <= 0.9001), "max=" + Math.max(...samples).toFixed(3));

    w.RJProgress.set(0.97);
    await wait(900);
    check("po otwarciu bramy idzie wyżej niż 55%", scale(fill) > 0.55, "scaleX=" + scale(fill).toFixed(3));
    w.RJProgress.set(0.2);
    await wait(450);
    check("set() nie cofa paska", scale(fill) > 0.55, "scaleX=" + scale(fill).toFixed(3));
    check("nigdy nie przekracza sufitu 97%", scale(fill) <= 0.9701, "scaleX=" + scale(fill).toFixed(3));

    check("po 3 s brama nie zamarza (wolno rośnie, ale nie ponad 90%)",
          /if \(t > 3 && target < 0\.9\) target = Math\.min\(0\.9, target \+ 0\.02\);/.test(HTML),
          "brak reguły wzrostu bramy");

    w.RJProgress.stage("ładowanie projektów");
    check("etap da się zmienić", stage.textContent === "ładowanie projektów", stage.textContent);

    w.RJProgress.complete();
    await wait(60);
    check("complete() → 100%", Math.abs(scale(fill) - 1) < 0.0001, "scaleX=" + scale(fill).toFixed(4));
    check("complete() dodaje is-done", bar.classList.contains("is-done"), bar.className);
    check("complete() ustawia etap „gotowe”", stage.textContent === "gotowe", stage.textContent);

    w.RJProgress.reset();
    check("reset() → 0", scale(fill) === 0, "scaleX=" + scale(fill));
    check("reset() zdejmuje is-done", !bar.classList.contains("is-done"), bar.className);
    check("reset() przywraca startową animację CSS", !bar.classList.contains("is-managed"), bar.className);
    check("reset() przywraca etap „uruchamianie”", stage.textContent === "uruchamianie", stage.textContent);

    w.RJProgress.complete(true);
    check("complete(true) → 100% bez animacji", Math.abs(scale(fill) - 1) < 0.0001);
    check("complete(true) → klasa is-instant", bar.classList.contains("is-instant"), bar.className);
  }

  console.log("\n=== B. CHOWANIE NAKŁADKI: KOLEJNOŚĆ I SPRZĄTANIE ===");
  {
    const d = mk(overlayHtml, true, LOADER);
    const w = d.window, doc = w.document;
    const ov = doc.getElementById("rj-page-loader");
    const events = [];
    new w.MutationObserver(() => {
      if (ov.classList.contains("is-hidden")) events.push("hidden");
    }).observe(ov, { attributes: true, attributeFilter: ["class"] });
    const wrap = (name) => {
      const fn = w.RJProgress[name];
      w.RJProgress[name] = function () { events.push(name); return fn.apply(this, arguments); };
    };
    wrap("complete"); wrap("reset");

    w.dispatchEvent(new w.Event("load"));
    await wait(4400);
    console.log("   kolejność:", events.join(" → "));
    check("complete przed ukryciem", events.indexOf("complete") > -1 && events.indexOf("complete") < events.indexOf("hidden"), events.join(","));
    check("nakładka ukryta", ov.classList.contains("is-hidden"));
    check("nakładka znika z układu (nie może zakrywać strony)", ov.style.display === "none", "display=" + (ov.style.display || "brak"));
    check("pasek nie jest zerowany po ukryciu", !events.includes("reset"), events.join(","));
  }

  console.log("\n=== C. PRZEJŚCIE NA PODSTRONĘ NIE COFA PASKA ===");
  {
    const d = mk(overlayHtml, true, LOADER);
    const w = d.window, doc = w.document;
    const ov = doc.getElementById("rj-page-loader");
    const fill = doc.querySelector(".rj-progress-fill");

    w.dispatchEvent(new w.Event("load"));
    await wait(2700);

    const samples = [];
    const timer = setInterval(() => samples.push({ v: scale(fill), shown: ov.classList.contains("is-shown") }), 40);
    const link = doc.createElement("a");
    link.setAttribute("href", "/rejclass");
    doc.body.appendChild(link);
    link.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true, button: 0 }));
    await wait(900);
    clearInterval(timer);

    console.log("   wartości:", samples.filter((s) => s.shown).map((s) => s.v.toFixed(2)).join(" "));
    check("pasek zostaje pełny przy przejściu",
      samples.filter((s) => s.shown).every((s) => s.v > 0.9),
      "min=" + Math.min.apply(null, samples.filter((s) => s.shown).map((s) => s.v)).toFixed(2));
    check("nakładka wraca do układu przy pokazaniu", ov.style.display !== "none", "display=" + (ov.style.display || "brak"));
    check("nakładka jest pokazana", ov.classList.contains("is-shown") && !ov.classList.contains("is-hidden"), cls(ov));
  }

  console.log("\n=== D. NIKT NIE PAUZUJE ANIMACJI SAMEJ NAKŁADKI ===");
  {
    /* Regresja: pauseLoaderAnimations(true) łapało zanikanie nakładki
       i zamrażało ją w połowie znikania — strona zostawała zakryta. */
    const d = mk(overlayHtml, true, LOADER);
    const w = d.window, doc = w.document;
    const touched = [];
    w.Element.prototype.getAnimations = function () {
      touched.push(this.id || this.className);
      return [];
    };
    w.dispatchEvent(new w.Event("load"));
    await wait(4400);
    const ov = doc.getElementById("rj-page-loader");
    check("getAnimations nie dotyka nakładki", touched.every((n) => n !== "rj-page-loader"), touched.join(", ") || "brak wywołań");
    check("nakładka i tak znika z układu", ov.style.display === "none", "display=" + (ov.style.display || "brak"));
  }

  console.log("\n=== E. PŁYNNOŚĆ LOADERA (bez regresji) ===");
  {
    const d = new JSDOM("<!doctype html><html><body>" + overlayHtml + "</body></html>", {
      url: "https://rejson59.github.io/", runScripts: "outside-only", pretendToBeVisual: true
    });
    const calls = [];
    d.window.Element.prototype.animate = function (f, o) { calls.push({ el: this.className, delay: o && o.delay }); return { cancel() {} }; };
    d.window.eval(bootCode);
    const g = d.window.document.querySelector("#rj-page-loader .rj-dough");
    if (g) {
      check("6 animacji kulek", calls.length === 6, String(calls.length));
      check("grupa ma is-waapi", g.classList.contains("is-waapi"), g.className);
      check("fala 0/130/260 ms", calls.filter((c) => c.el.includes("ball")).map((c) => c.delay).join(",") === "0,130,260");
      d.window.eval(LOADER);
      check("loader.js nie dubluje animacji", calls.length === 6, String(calls.length));
    } else {
      /* Nowa strona główna rysuje w loaderce orbitę marki, a nie trzy kulki.
         Animacja jest wtedy czystym CSS — skrypt nie może nic zepsuć. */
      const orbit = d.window.document.querySelector("#rj-page-loader .loader-mark");
      check("loader ma własną animację (orbita marki)", !!orbit && orbit.querySelectorAll("span").length >= 3);
      check("brak zbędnych animacji WAAPI", calls.length === 0, String(calls.length));
      let crashed = false;
      try { d.window.eval(LOADER); } catch (error) { crashed = true; }
      check("loader.js działa też bez kulek", !crashed);
    }
  }
  {
    const d = mk(overlayHtml + CARD(0), false, LOADER_FAST);
    d.window.Element.prototype.animate = () => ({ cancel() {} });
    d.window.RJLoader.scan(d.window.document);
    const p = d.window.document.querySelector(".card-preview");
    const iframe = p.querySelector("iframe");
    d.window.RJLoader.mountPreview(p);
    check("pod loaderem iframe nie startuje", !iframe.getAttribute("src"));
    check("zapamiętano chęć montowania", p._rjWantMount === true);
    d.window.dispatchEvent(new d.window.Event("load"));
    await wait(3000);
    check("po zniknięciu loadera iframe startuje", !!iframe.getAttribute("src"));
  }
  {
    const slow = new JSDOM("<!doctype html><html><body>" + overlayHtml + "</body></html>", {
      url: "https://rejson59.github.io/", runScripts: "outside-only", pretendToBeVisual: true
    });
    let t = 0;
    slow.window.requestAnimationFrame = (fn) => { t += 40; setTimeout(() => fn(t), 0); };
    slow.window.Element.prototype.animate = undefined;
    slow.window.eval(LOADER);
    await wait(140);
    check("25 fps → tryb lite", slow.window.document.getElementById("rj-page-loader").classList.contains("rj-loader--lite"));

    const fast = new JSDOM("<!doctype html><html><body>" + overlayHtml + "</body></html>", {
      url: "https://rejson59.github.io/", runScripts: "outside-only", pretendToBeVisual: true
    });
    let t2 = 0;
    fast.window.requestAnimationFrame = (fn) => { t2 += 16; setTimeout(() => fn(t2), 0); };
    fast.window.Element.prototype.animate = undefined;
    fast.window.eval(LOADER);
    await wait(140);
    check("60 fps → bez trybu lite", !fast.window.document.getElementById("rj-page-loader").classList.contains("rj-loader--lite"));
  }

  console.log("\n=== F. PODGLĄDY: MASZYNA STANÓW (bez regresji) ===");
  {
    const d = mk(CARD(0), false, LOADER_FAST), doc = d.window.document;
    const p = doc.querySelector(".card-preview"), f = doc.querySelector(".card-preview-frame"), i = doc.querySelector("iframe");
    f.classList.add("is-frozen"); f._frozenDone = true; i.style.display = "none";
    d.window.RJLoader.scan(doc);
    await wait(40);
    check("zdejmuje is-frozen", !f.classList.contains("is-frozen"));
    check("przywraca iframe", i.style.display !== "none");
    check("włącza loader", p.classList.contains("is-loading"), cls(p));
  }
  {
    const d = mk(CARD(0), false, LOADER_FAST), doc = d.window.document;
    const p = doc.querySelector(".card-preview"), f = doc.querySelector(".card-preview-frame");
    const img = doc.createElement("img");
    img.className = "card-preview-snapshot"; img.setAttribute("src", "data:image/jpeg;base64,zzz");
    Object.defineProperty(img, "complete", { value: true });
    Object.defineProperty(img, "naturalWidth", { value: 0 });
    f.insertBefore(img, f.firstChild); f.classList.add("is-frozen");
    d.window.RJLoader.mountPreview(p);
    await wait(40);
    check("usuwa zepsuty obraz", !f.querySelector(".card-preview-snapshot"));
    check("przechodzi na żywą ramkę", p.classList.contains("is-loading"), cls(p));
  }
  {
    const d = mk(CARD(0), false, LOADER_FAST), doc = d.window.document;
    const p = doc.querySelector(".card-preview"), f = doc.querySelector(".card-preview-frame");
    const img = doc.createElement("img");
    img.className = "card-preview-snapshot"; img.setAttribute("src", "data:image/jpeg;base64,AAA");
    Object.defineProperty(img, "complete", { value: true });
    Object.defineProperty(img, "naturalWidth", { value: 640 });
    f.insertBefore(img, f.firstChild); f.classList.add("is-frozen");
    d.window.RJLoader.mountPreview(p);
    check("dobry zrzut: is-frozen zostaje", f.classList.contains("is-frozen"));
    check("dobry zrzut: bez loadera", !p.classList.contains("is-loading"));
  }
  {
    const d = mk(CARD(0), false, LOADER_FAST), doc = d.window.document;
    const p = doc.querySelector(".card-preview");
    d.window.RJLoader.scan(doc);
    await wait(700);
    check("brak odpowiedzi → is-failed", p.classList.contains("is-failed"), cls(p));
    check("plakietka z nazwą", !!p.querySelector(".card-preview-fallback strong"));
    const btn = p.querySelector("[data-rj-retry]");
    check("przycisk ponowienia", !!btn);
    btn.dispatchEvent(new d.window.MouseEvent("click", { bubbles: true, cancelable: true }));
    await wait(40);
    check("ponowienie wznawia", p.classList.contains("is-loading"), cls(p));
  }
  {
    const d = mk(CARD(0), false, LOADER_FAST), doc = d.window.document;
    const p = doc.querySelector(".card-preview"), i = doc.querySelector("iframe");
    d.window.RJLoader.scan(doc);
    /* silnik montuje asynchronicznie (jeden slot) — czekamy na start ramki */
    for (let k = 0; k < 30 && !p._rjMounting; k++) await wait(20);
    Object.defineProperty(i, "contentWindow", { value: { location: { href: "https://rejson59.github.io/P0/" } } });
    Object.defineProperty(i, "contentDocument", { value: { body: { children: [doc.createElement("div")], textContent: "x" } } });
    i.dispatchEvent(new d.window.Event("load"));
    await wait(80);
    check("wczytana treść → is-loaded", p.classList.contains("is-loaded"), cls(p));
  }
  {
    const d = mk(CARD(0), false, LOADER_FAST), doc = d.window.document;
    const p = doc.querySelector(".card-preview"), i = doc.querySelector("iframe");
    d.window.RJLoader.scan(doc);
    Object.defineProperty(i, "contentWindow", { value: { location: { href: "about:blank" } } });
    Object.defineProperty(i, "contentDocument", { value: { body: { children: [], textContent: "" } } });
    i.dispatchEvent(new d.window.Event("load"));
    await wait(500);
    check("about:blank nie jest sukcesem", p.classList.contains("is-failed"), cls(p));
  }

  console.log("\n=== G. SŁABE URZĄDZENIE: ZASTÓJ WĄTKU I ZRYW RAMek ===");
  {
    const cards = Array.from({ length: 5 }, (_, i) => CARD(i)).join("");
    const dom = new JSDOM("<!doctype html><html><body>" + overlayHtml + cards + "</body></html>", {
      url: "https://rejson59.github.io/", runScripts: "outside-only", pretendToBeVisual: true
    });
    const w = dom.window, doc = w.document;
    mockSilentWorker(w);
    const freeze = { until: Date.now() + 900 };
    w.requestAnimationFrame = (fn) => setTimeout(() => {
      const left = Math.max(0, freeze.until - Date.now());
      setTimeout(() => fn(performance.now()), left + 120);
    }, 0);
    w.Element.prototype.animate = undefined;
    w.eval(bootCode);
    w.eval(LOADER_FAST);

    const fill = doc.querySelector(".rj-progress-fill");
    await wait(450);
    check("po zastoju wątku pasek nie jest pusty", scale(fill) > 0.01, "scaleX=" + scale(fill).toFixed(3));

    w.dispatchEvent(new w.Event("load"));
    let prev = 0, maxBurst = 0;
    const started = () => Array.from(doc.querySelectorAll("iframe")).filter((f) => f.getAttribute("src")).length;
    for (let i = 0; i < 160; i++) {
      await wait(25);
      const now = started();
      maxBurst = Math.max(maxBurst, now - prev);
      prev = now;
    }
    check("ramki startują pojedynczo, nie wszystkie naraz", maxBurst <= 1, "zryw: " + maxBurst);
    /* Nowy silnik trzyma najwyżej MAX_LIVE_PREVIEWS żywych ramek (2 na słabym
       sprzęcie). Kolejne karty czekają, aż poprzednie zwolnią slot. */
    const live = w.RJLoader.liveCount();
    check("żywych ramek nie więcej niż limit", live <= 2, "żywe: " + live);
    check("coś się wczytało", live >= 1, "żywe: " + live);
  }

  console.log("\n=== H. E2E: PRAWDZIWA STRONA Z SERWERA ===");
  {
    /* Serwer podglądu udaje Vercela (root = rejhub2/): `python3 scripts/preview-server.py`.

       Strona wczytuje ~40 plików przez HTTP, więc skrypty ruszają po kilku
       sekundach. Próbkujemy OD ZEROWEJ SEKUNDY i przestajemy, gdy nakładka
       zniknie. Gdy jsdom nie zdąży w ogóle uruchomić skryptów (kolejka
       zasobów potrafi się zaciąć przy tylu plikach), robimy JEDNĄ powtórkę
       na świeżym oknie — inaczej wynik zależał od szczęścia, a nie od kodu. */
    const zebrany = async () => {
      const dom = await openPage("/index.html");
      if (!dom) return null;
      const doc = dom.window.document;
      const ov = doc.getElementById("rj-page-loader");
      const fill = doc.querySelector(".rj-progress-fill");
      const seen = [];
      const deadline = Date.now() + 25000;
      while (Date.now() < deadline) {
        seen.push({ v: scale(fill), hidden: ov.classList.contains("is-hidden") });
        if (seen[seen.length - 1].hidden) break;
        await wait(100);
      }
      return { dom, ov, fill, seen };
    };

    let wynik = await zebrany();
    if (!wynik) {
      console.log("  (pominięte — brak serwera na :8000; uruchom `python3 scripts/preview-server.py`)");
    } else {
      if (!wynik.dom.window.RJProgress) {
        console.log("  (kolejka zasobów jsdom nie wystartowała — powtarzam załadunek raz)");
        wynik.dom.window.close();
        wynik = await zebrany();
      }
      const { dom, ov, seen } = wynik;
      const w = dom.window, doc = w.document;
      check("markup paska w DOM", !!doc.querySelector(".rj-progress") && !!doc.querySelector(".rj-progress-fill"));
      check("kontroler wystawiony", !!(w.RJProgress && w.RJProgress.set));
      const hiddenAt = seen.findIndex((s) => s.hidden);
      const cycle = (hiddenAt > -1 ? seen.slice(0, hiddenAt + 1) : seen).map((s) => s.v);
      console.log("   przebieg:", seen.map((s) => s.v.toFixed(2)).join(" "));
      check("pasek ruszył", cycle.some((v) => v > 0.02));
      check("monotoniczny", cycle.every((v, i) => i === 0 || v >= cycle[i - 1] - 0.0001));
      check("nigdy > 100%", cycle.every((v) => v <= 1.0001));
      check("nakładka schowana", hiddenAt > -1);
      // Zdejmowanie z układu następuje 600 ms po rozpoczęciu zanikania,
      // które przy opóźnionych zasobach może zacząć się tuż przed końcem próbki.
      if (hiddenAt > -1 && ov.style.display !== "none") await wait(750);
      check("nakładka zdjęta z układu", ov.style.display === "none", "display=" + (ov.style.display || "brak"));
      check("pasek pełny przed schowaniem", hiddenAt > -1 && seen[hiddenAt].v > 0.98);
      check("loader.js załadowany", !!(w.RJLoader && w.RJLoader.scan));
      try { dom.window.close(); } catch (error) { /* okno już zamknięte */ }
    }
  }

  const ok = out.filter(Boolean).length;
  console.log("\n" + "=".repeat(56));
  console.log(ok === out.length ? `WYNIK: ${ok}/${out.length} ✔` : `WYNIK: ${ok}/${out.length} ✘`);
  process.exit(ok === out.length ? 0 : 1);
})();
