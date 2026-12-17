/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved. */
/* Filtry katalogu aplikacji: wyszukiwanie tekstu i kategorie bez przeładowania. */
(function (window, document) {
  'use strict';

  function normalize(value) {
    return String(value || '')
      .toLocaleLowerCase('pl-PL')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function start() {
    var input = document.getElementById('rjapp-directory-query');
    var grid = document.getElementById('rjapp-directory-grid');
    if (!input || !grid) return;

    var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-app-category]'));
    var filters = Array.prototype.slice.call(document.querySelectorAll('[data-app-filter]'));
    var count = document.getElementById('rjapp-directory-count');
    var empty = document.getElementById('rjapp-directory-empty');
    var activeFilter = 'all';

    function countLabel(value) {
      var lastTwo = value % 100;
      var last = value % 10;
      var noun = value === 1 ? 'aplikacja' : (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? 'aplikacje' : 'aplikacji');
      return value + ' ' + noun;
    }

    function update() {
      var query = normalize(input.value);
      var visible = 0;
      cards.forEach(function (card) {
        var categoryMatches = activeFilter === 'all' || card.getAttribute('data-app-category') === activeFilter;
        var haystack = normalize(card.textContent + ' ' + (card.getAttribute('data-app-search') || ''));
        var queryMatches = !query || haystack.indexOf(query) !== -1;
        var show = categoryMatches && queryMatches;
        card.hidden = !show;
        if (show) visible += 1;
      });
      if (count) count.textContent = countLabel(visible);
      if (empty) empty.hidden = visible > 0;
    }

    filters.forEach(function (button) {
      button.addEventListener('click', function () {
        activeFilter = button.getAttribute('data-app-filter') || 'all';
        filters.forEach(function (item) {
          var selected = item === button;
          item.classList.toggle('is-active', selected);
          item.setAttribute('aria-pressed', selected ? 'true' : 'false');
        });
        update();
      });
    });

    input.addEventListener('input', update);
    document.addEventListener('keydown', function (event) {
      var target = event.target;
      var editing = target && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName));
      if (event.key === '/' && !editing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        input.focus();
      } else if (event.key === 'Escape' && document.activeElement === input && input.value) {
        input.value = '';
        update();
      }
    });

    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window, document);
