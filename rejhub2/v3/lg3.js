/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved.
   Kopiowanie i ponowne użycie bez pisemnej zgody zabronione. Licencja: /LICENSE, /licencja */
/*!
 * RejHub 3.0 — silnik szkła (lg3.js)
 *
 * ============================================================================
 *  CO BYŁO ŹLE (i dlaczego użytkownik to zauważył)
 * ============================================================================
 *
 * Poprzednia wersja malowała tapetę WEWNĄTRZ tafli i odkształcała JĄ filtrem.
 * To jest sztuczne tło: tafla nie czyta tego, co naprawdę leży pod nią, tylko
 * własną kopię tapety. Widać to natychmiast, gdy ktokolwiek położy na stronie
 * coś innego niż tapetę — obraz, film, inną taflę — bo szkło tego nie zna.
 * Do tego kopię trzeba było ręcznie wyrównywać do okna przy każdym przewinięciu,
 * co dało trzy rundy walki z „obrazem, który nie zgadza się z tłem”.
 *
 * ============================================================================
 *  JAK JEST TERAZ
 * ============================================================================
 *
 * Prawdziwe szkło: `backdrop-filter: url(#filtr)` — przeglądarka sama podaje
 * filtrowi piksele, które leżą POD elementem. Zero kopii, zero wyrównywania,
 * zero przewijania do przeliczania. Ugięcie działa na tym, co naprawdę jest
 * pod taflą (łącznie z innymi taflami, obrazami i animacjami).
 *
 * ============================================================================
 * RUNDA 47 — KONIEC Z FILTREM SVG. SILNIK USTAWIA ZMIENNE, RYSUJE CSS.
 * ============================================================================
 *
 * Poprzednio: `backdrop-filter: var(--lg3-filter) blur(1px) …`, gdzie
 * `--lg3-filter` to `url(#…)` z feDisplacementMap. Trzy błędy naraz:
 *
 *   1. Narysuje to WYŁĄCZNIE Chromium. Safari i Firefox przyjmują
 *      deklarację i nie malują nic — a wtedy przepada CAŁA deklaracja,
 *      także `blur()` i `brightness()` stojące za `url()`. Efekt: dziura.
 *   2. Chromium przelicza ten filtr na każdej klatce (3 tafle = 13 fps).
 *   3. Ugięcie pikseli o kilkadziesiąt pikseli i tak nie jest tym, co
 *      oko widzi na krawędzi szklanej tafli.
 *
 * Teraz silnik nie tworzy ANI JEDNEGO elementu SVG. Robi trzy rzeczy:
 *
 *   `--lg3-blur`  — ile pikseli ma rozmycie materiału (per rozmiar tafli),
 *   `--lg3-band`  — szerokość fazy przy krawędzi (grubość szkła),
 *   `--lg3-px/-py`— pozycja źródła światła dla refleksu (za kursorem).
 *
 * Wszystko inne — fazowanie, kaustyka, rozszczepienie, rant — rysuje
 * arkusz w `index.html`. Działa od pierwszego bajtu, bez JS i bez
 * czekania na montaż.
 */
(function (window, document) {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  /* ===== RUNDA 46: UGIĘCIE TYLKO NA TRZECH TAFŁACH, NIE NA 35 =====

     Runda 44 dała filtr SVG każdemu z 35 elementów z `data-lg3`. To był
     błąd wydajnościowy z objawem, który wygląda jak błąd wizualny:

     Chromium przelicza filtr SVG w `backdrop-filter` na KAŻDEJ klatce,
     nad całym obszarem elementu, nawet gdy nic pod nim się nie zmienia.
     Zmierzone (issue #7 repo glisse, Chromium 158):
       strona bez szkła ................ 60 fps
       trzy tafle z filtrem SVG ........ 13 fps
       filtr SVG usunięty, blur został .. 58 fps

     Trzy tafle = 13 fps. Trzydzieści pięć tafli = przeglądarka nie
     wyrabia się z klatkami, a Chromium w takim stanie potrafi NIE
     DORYSOWAĆ efektu — użytkownik widzi sam blur i rant, czyli
     „przezroczysty blok z oprawką". Dokładnie ten objaw.

     Wniosek: ugięcie wraca tam, gdzie jest widoczne i gdzie iOS też je ma
     — na pasek, hero i wyspę. To są tafla, które leżą NAD treścią i które
     oko widzi jako szkło. Karty dostają materiał (blur + tint + rant),
     ale bez filtra SVG; 13 kart naraz z refrakcją to zabójca klatek,
     a i tak nikt nie ogląda ich krawędzi z bliska.

     LIMIT nie jest już bezpiecznikiem wydajności, a liczbą ZAMIERZONĄ.
  /* RUNDA 47: `MAX_LENSES` i `REFRACT_PIXELS` USUNIĘTE.
     Oba istniały po to, żeby ograniczyć liczbę filtrów SVG. Filtra nie ma,
     więc nie ma czego ograniczać — a limit ósmej tafli odcinał wyspę
     i wszystkie karty od materiału. To był ten sam błąd, co w rundzie 44:
     oszczędzanie na wydajności kosztem połowy strony. */

  var READY = "lg3-ready";

  /* ---------- bezpieczniki ---------- */

  /* Filtr odkształcenia jest kosztowny. Na słabym telefonie, przy włączonym
     trybie oszczędzania albo gdy użytkownik prosi o mniej przezroczystości,
     lepiej pokazać spokojne szkło bez ugięcia niż zamulić stronę. */
  function disabled() {
    try {
      if (window.localStorage && localStorage.getItem("rj_potato") === "on") return "potato";
    } catch (e) { /* ignorujemy */ }
    try {
      if (window.matchMedia && window.matchMedia("(prefers-reduced-transparency: reduce)").matches) {
        return "reduced-transparency";
      }
    } catch (e) { /* ignorujemy */ }
    return "";
  }

  /* RUNDA 47: `canRefract()` USUNIĘTE.
     Sprawdzało, czy przeglądarka narysuje `backdrop-filter: url()`.
     Cały ten mechanizm zniknął — refrakcja jest teraz optyczna (gradienty,
     cienie), a nie filtrowa. Nie ma czego wykrywać: to samo ujęcie
     rysuje Chromium, Safari i Firefox, bo to zwykły CSS. */

  /* ---------- geometria ---------- */

  /* Odległość punktu od zaokrąglonego prostokąta.
     Zwraca { d: odległość do obrysu, nx, ny: normalna skierowana do wnętrza }. */
  function edgeDistance(x, y, w, h, r) {
    var cx = Math.min(Math.max(x, r), w - r);
    var cy = Math.min(Math.max(y, r), h - r);
    var dx = x - cx;
    var dy = y - cy;
    var len = Math.sqrt(dx * dx + dy * dy);

    if (len > r * 0.0001) {
      return { d: r - len, nx: dx / len, ny: dy / len };
    }

    var left = x, right = w - x, top = y, bottom = h - y;
    var m = Math.min(left, right, top, bottom);
    if (m === left) return { d: x, nx: 1, ny: 0 };
    if (m === right) return { d: w - x, nx: -1, ny: 0 };
    if (m === top) return { d: y, nx: 0, ny: 1 };
    return { d: h - y, nx: 0, ny: -1 };
  }

  /* Profil fazy: nachylenie powierzchni w funkcji t = d / band.
     t = 0 → krawędź, t = 1 → wnętrze. Zwraca 0..1.

     Sześcian, nie kwadrat. Przy kwadracie ugięcie było największe tuż przy
     krawędzi i od razu „puchło" przez całą wstęgę — na ekranie dawało jasną
     smugę zamiast załamania. Sześcian trzyma szczyt wąsko i szybko wygasa,
     więc widać wyraźny „walec", a obraz tuż za nim zostaje czysty. */
  function bevelSlope(t) {
    if (t <= 0) return 1;
    if (t >= 1) return 0;
    var u = 1 - t;
    return u * u * u;
  }

  /* RUNDA 47: MAPA ODKSZTAŁCEŃ I FILTR SVG — USUNIĘTE.

     Tutaj stało ~200 linii: canvas generował mapę RGB z odległością od
     krawędzi, a `buildFilter()` składał z niej łańcuch
     feImage → feGaussianBlur → 3× feDisplacementMap → 3× feColorMatrix
     → 2× feBlend. Całość trafiała do `backdrop-filter: url(#…)`.

     Dlaczego to zniknęło:

     1. NIGDY NIE BYŁO WIDOCZNE. `backdrop-filter: url()` rysuje tylko
        Chromium — Safari i Firefox przyjmują deklarację i nie malują nic.
        A gdy malowanie zawiedzie, ginie CAŁA deklaracja, razem z blurem
        i przyciemnieniem, które stały za `var(--lg3-filter)`.
        Użytkownik widział więc dziurę, nie szkło. Cztery rundy.

     2. ZJADAŁO KLATKI. Chromium przelicza ten filtr na każdej klatce
        nad całym obszarem elementu. Zmierzone: 3 tafle = 13 fps,
        bez filtra = 58 fps. Przy 36 taflach przeglądarka przestawała
        dorysowywać efekt — ten sam objaw, inna przyczyna.

     3. BYŁO ZBĘDNE. Ugięcie, które oko naprawdę widzi na krawędzi,
        to nie przesunięcie pikseli o kilkadziesiąt pikseli (to widać
        tylko na siatce testowej), a ZMIANA JASNOŚCI I BARWY w paśmie
        przy rannie — fazowanie, kaustyka i rozszczepienie. Wszystko to
        rysuje CSS w `index.html`, na każdej tafli, w każdej przeglądarce.

     Silnik nie tworzy już żadnego SVG. Ustawia tylko zmienne, z których
     korzysta arkusz. */

  /* ---------- montaż ---------- */

  var uid = 0;
  var lensCount = 0;

  function radiusOf(node) {
    var c = window.getComputedStyle(node);
    var r = parseFloat(c.borderTopLeftRadius) || 0;
    return Math.min(r, Math.min(node.offsetWidth, node.offsetHeight) / 2);
  }

  /* DRESS: warstwy materiału (rant, refleks, poświata) dokłada SILNIK,
     a nie inline'owy skrypt strony. Powód: iOS 26/27 ma te warstwy na
     KAŻDYM elemencie szklanym, a strona ma ich teraz kilkanaście. Trzymanie
     tego w jednym miejscu oznacza, że nowa tafla w HTML dostaje materiał
     automatycznie — wystarczy `data-lg3`, bez ruszania skryptu w <body>. */
  function dress(node) {
    if (node.__lg3dressed) return;
    node.__lg3dressed = true;
    if (node.querySelector(":scope > .lg3-edge")) return;
    ["lg3-glow", "lg3-sheen", "lg3-edge"].forEach(function (cls) {
      var s = document.createElement("span");
      s.className = cls;
      s.setAttribute("aria-hidden", "true");
      node.appendChild(s);
    });
  }

  function mount(node) {
    if (!node || node.__lg3) return;

    var w = Math.round(node.offsetWidth);
    var h = Math.round(node.offsetHeight);
    if (w < 40 || h < 30) return;

    /* RUNDA 47: NIE MA JUŻ LIMITU TAFLI.
       `MAX_LENSES` ucinał montaż po szóstym elemencie w kolejności DOM,
       a tafli jest 36. Wyspa (dwudziesta piąta) i wszystkie karty
       nigdy się nie montowały — zostawały bez warstw światła. Limit
       istniał, bo filtr SVG był drogi. Filtra nie ma, więc limitu
       też nie ma. */

    /* --- grubość fazy: `data-lg3-band`, z sensownym zakresem --------- */
    var band = parseFloat(node.getAttribute("data-lg3-band"));
    if (!(band > 0)) band = 18;
    /* Faza musi być węższa niż połowa krótszego boku, inaczej na małej
       tafli gradienty nachodzą na siebie i tafla robi się płaska. */
    band = Math.min(band, Math.min(w, h) / 2.5);

    /* --- blur materiału: `data-lg3-blur`, domyślnie 12 ------------- */
    var blurPx = parseFloat(node.getAttribute("data-lg3-blur"));
    if (!(blurPx > 0)) blurPx = 12;

    /* --- kolor rozszczepienia z `data-lg3-chroma` -------------------
       Wcześniej liczba sterowała `scale` w feDisplacementMap. Teraz
       steruje NASYCENIEM barwnej obwódki. Zakres 0..1 mapujemy na
       0..1 alfa, żeby `0.16` z hero dawało wyraźną, ale nie krzykliwą
       obwódkę, a `0.03` na pigułce — ledwo widoczną. */
    var chroma = parseFloat(node.getAttribute("data-lg3-chroma"));
    if (!(chroma >= 0)) chroma = 0.10;
    chroma = Math.min(chroma, 0.30) / 0.30;

    /* Zmienne czytane przez arkusz. Ustawiamy JE, a nie style filtrów. */
    node.style.setProperty("--lg3-band", String(band));
    node.style.setProperty("--lg3-blur", blurPx + "px");
    node.style.setProperty("--lg3-split", String(chroma));

    dress(node);
    node.classList.add("lg3-on");
    node.__lg3 = { w: w, h: h };
    lensCount++;
  }

  function unmount(node) {
    if (!node || !node.__lg3) return;
    node.__lg3 = null;
    /* RUNDA 47: nie ma filtra do usunięcia ani pikseli do zwolnienia.
       Zdejmujemy tylko znacznik, żeby `mount()` mógł policzyć nowe
       wymiary po zmianie rozmiaru. Klasy `lg3-on` NIE zdejmujemy:
       materiał i fazowanie są w CSS już na `[data-lg3]`, więc tafla
       wygląda tak samo przed montażem i po nim. */
    if (lensCount > 0) lensCount--;
  }

  /* ---------- refleks podążający za kursorem ---------- */

  function trackPointer() {
    if (!window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var nodes = null;
    var raf = 0;
    var px = 50, py = 0;

    function apply() {
      raf = 0;
      if (!nodes) nodes = document.querySelectorAll("[data-lg3]");
      for (var i = 0; i < nodes.length; i++) {
        nodes[i].style.setProperty("--lg3-px", px + "%");
        nodes[i].style.setProperty("--lg3-py", py + "%");
      }
    }

    document.addEventListener("pointermove", function (e) {
      px = Math.round((e.clientX / window.innerWidth) * 100);
      py = Math.round((e.clientY / window.innerHeight) * 100);
      if (!raf) raf = window.requestAnimationFrame(apply);
    }, { passive: true });
  }

  /* ---------- start ---------- */

  var seen = null;

  function scan(root) {
    var list = (root || document).querySelectorAll("[data-lg3]");
    if (!seen) seen = window.WeakSet ? new WeakSet() : null;

    for (var i = 0; i < list.length; i++) {
      var node = list[i];
      if (seen && seen.has(node)) continue;
      if (seen) seen.add(node);
      mount(node);
    }
  }

  function init() {
    if (!document.body) return;

    var why = disabled();
    if (why) {
      document.documentElement.setAttribute("data-lg3-off", why);
      return;   /* CSS daje wtedy ciemniejszy zapas — patrz html[data-lg3-off] */
    }

    /* Warstwa CSS (tint, rant, sheen) działa od razu i wszędzie.
       `lg3-ready` mówi arkuszowi: możesz zdjąć zapas „bez JS". */
    document.documentElement.classList.add(READY);

    /* RUNDA 47: nie ma już czego wykrywać. Refrakcja jest optyczna
       i rysuje się wszędzie tak samo — w Chromium, Safari i Firefoksie.
       `canRefract()` oraz klasa `lg3-refract-on` odeszły razem z filtrem;
       `lg3-refract-on` nie jest już czytane przez arkusz. */

    scan(document);
    trackPointer();

    /* Nowe panele w drzewie (np. karty doładowane z JS). */
    if (window.MutationObserver) {
      var t = 0;
      new MutationObserver(function (recs) {
        for (var i = 0; i < recs.length; i++) {
          if (recs[i].addedNodes && recs[i].addedNodes.length) {
            clearTimeout(t);
            t = setTimeout(function () { scan(document); }, 150);
            return;
          }
        }
      }).observe(document.body, { childList: true, subtree: true });
    }

    /* Zmiana rozmiaru: mapa musi mieć nowe wymiary, inaczej faza rozjedzie
       się z obrysem. Przeliczamy z opóźnieniem, bo pętla jest kosztowna. */
    var rz = 0;
    window.addEventListener("resize", function () {
      clearTimeout(rz);
      rz = setTimeout(function () {
        var list = document.querySelectorAll("[data-lg3]");
        for (var i = 0; i < list.length; i++) {
          var n = list[i];
          if (n.__lg3) unmount(n);
          mount(n);
        }
      }, 250);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }

  window.RJGlass3 = Object.freeze({
    refresh: function () {
      var list = document.querySelectorAll("[data-lg3]");
      for (var i = 0; i < list.length; i++) {
        if (list[i].__lg3) unmount(list[i]);
        mount(list[i]);
      }
    },
    mount: mount,
    unmount: unmount,
    dress: dress,
    scan: scan
  });
})(window, document);
