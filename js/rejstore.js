/* © 2026 rejson59 — wszystkie prawa zastrzeżone / all rights reserved. */
/* RejStore: katalog aplikacji RejHuba i publicznych projektów GitHub. */
(function (window, document) {
  'use strict';

  var CATEGORY_NAMES = {
    social: 'Komunikacja', productivity: 'Produktywność', tools: 'Narzędzia',
    games: 'Gry', media: 'Multimedia', education: 'Nauka', ai: 'AI',
    systems: 'Systemy', experiments: 'Eksperymenty'
  };
  var PLATFORM_NAMES = {
    web: 'Przeglądarka', android: 'Android', windows: 'Windows', linux: 'Linux',
    macos: 'macOS', source: 'Repozytorium'
  };
  var REPO_META = {
    'haraka-studio': { category: 'tools' },
    'everything-in-rust': { category: 'experiments', summary: 'Eksperymenty z odtwarzaniem popularnych narzędzi w języku Rust.' },
    'ODLOTek-studio': { category: 'tools', summary: 'ODLOTek Studio — aplikacja online i wydanie na Windows.' },
    'voice-typer': { category: 'tools', summary: 'Pisz głosem — desktopowe narzędzie do dyktowania.' },
    'roblox-in-rust': { category: 'games' },
    'medal-in-rust': { category: 'media', summary: 'Narzędzie do nagrywania i przycinania klipów z gier.' },
    'rejnight': { category: 'games', summary: 'Przeglądarkowy projekt gry inspirowanej battle royale.' },
    'custom-rom': { category: 'systems', platforms: ['android'] },
    'arena.ai-app': { category: 'tools', summary: 'Aplikacja ArenaPilot na Androida do podglądu pracy agentów Arena.ai.' },
    'MicStudio': { category: 'media', summary: 'Popraw jakość mikrofonu i brzmienie głosu.' },
    'YouCut': { category: 'media' },
    'ultron': { category: 'ai' },
    'skills-library': { category: 'ai', summary: 'Biblioteka umiejętności i narzędzi dla agentów AI.' },
    'classhub': { category: 'education', summary: 'Ucz się łatwiej: lekcje, materiały i narzędzia edukacyjne.', launchUrl: '/classhub' },
    'mini-gry': { category: 'games' },
    'Your-LM': { category: 'ai' },
    'VisionPocket': { category: 'systems', platforms: ['android'], summary: 'Projekt mobilnego wejścia do światów XR z użyciem telefonu.' },
    'redstoneworld': { category: 'games' },
    'realith': { category: 'games', summary: 'Eksperyment z realistyczną oprawą i optymalizacją gry blokowej.' },
    'FreshBlox': { category: 'games', summary: 'Świeża gra zbudowana z bloków.', launchUrl: 'https://freshblox.vercel.app' },
    'nullczat': { category: 'social', summary: 'Prywatna przestrzeń do rozmów.', launchUrl: 'https://nullczat.vercel.app' },
    'RejTag': { category: 'systems', platforms: ['android'], summary: 'Znajdź telefon i urządzenia w pobliżu lub dalej.' },
    'GiftStream': { category: 'tools', summary: 'Łączy interakcje widzów TikToka Live z grami i aplikacjami.' },
    'rejson59.github.io': { category: 'social', title: 'RejHub', summary: 'Ekosystem aplikacji internetowych oraz oficjalna aplikacja Android.', launchUrl: '/', icon: '✦' },
    'mconline': { category: 'games', summary: 'Zmodyfikowany Minecraft do uruchomienia w przeglądarce.', launchUrl: 'https://rejson59.github.io/mconline/' },
    'RejStream': { category: 'media', summary: 'Projekt serwisu filmowego i serialowego.', launchUrl: 'https://rejson59.github.io/RejStream/' },
    'Jakuplayer': { category: 'media', summary: 'Odtwarzacz muzyki.', platforms: ['source'] },
    'RejVoice': { category: 'ai', summary: 'Projekt syntezy mowy i generowania głosu.' },
    'RejPlay': { category: 'games', summary: 'Zbiór autorskich minigier.' },
    'LuminoOS': { category: 'systems', summary: 'Projekt własnego systemu operacyjnego.' },
    'MyPilot': { category: 'tools', summary: 'Panel do łączenia urządzeń i aplikacji.' },
    'ProStudent': { category: 'education', summary: 'Narzędzia dla uczniów do organizacji nauki.' },
    'Zayra-ai-asistant': { category: 'ai', title: 'Zayra AI Assistant', summary: 'Osobisty asystent AI.' },
    'kompi': { category: 'education', summary: 'Kompilator C++ dostępny online.' },
    'zaplecze-resellera': { category: 'tools', summary: 'Testowy sklep internetowy.', launchUrl: 'https://zaplecze-resellera.vercel.app' },
    'AnimationBuilder': { category: 'tools', summary: 'Eksperymentalny program do tworzenia animacji.', launchUrl: 'https://rejson59.github.io/AnimationBuilder/' },
    'JoyPad': { category: 'games', summary: 'Zamienia telefon i komputer w bezprzewodową konsolę.', launchUrl: 'https://rejson59.github.io/JoyPad/' },
    'Blessed-Optimizer': { category: 'tools', summary: 'Narzędzie do optymalizacji, prywatności i personalizacji komputera.', launchUrl: 'https://rejson59.github.io/Blessed-Optimizer/' },
    'FocusIt': { category: 'productivity', summary: 'Optymalizuj komputer profilami do gier, nauki i pracy.' },
    'lumen-os': { category: 'systems', title: 'LumenOS', summary: 'Projekt systemu operacyjnego.' },
    'MiraOS': { category: 'systems' },
    'RobloxAIGameBuilder': { category: 'ai', summary: 'Budowanie gier Roblox z pomocą AI i własnych kluczy API.' },
    'OffChat': { category: 'ai', summary: 'Uruchamiaj modele AI lokalnie w przeglądarce, z naciskiem na prywatność.' },
    'TheMostPowerfulPrompt': { category: 'ai', summary: 'Zestaw promptów i eksperymentów z instrukcjami dla modeli AI.' },
    'Qwazon-LLM': { category: 'ai', summary: 'Eksperyment z małym modelem językowym.' },
    'RealisticCarNight': { category: 'games', summary: 'Nocna jazda po dużym, oświetlonym mieście.', launchUrl: 'https://rejson59.github.io/RealisticCarNight/' },
    'DreamKnight': { category: 'games', summary: 'Nostalgiczna gra o rycerzu.', launchUrl: 'https://rejson59.github.io/DreamKnight/' },
    'VibeAnimations': { category: 'tools', summary: 'Galeria inspiracji animacjami i interfejsami.', launchUrl: 'https://rejson59.github.io/VibeAnimations/' },
    'NexoAgents': { category: 'ai', summary: 'Sieć agentów AI korzystających z różnych modeli.' },
    'MiniVS-Code': { category: 'tools', summary: 'Lekki edytor kodu w przeglądarce, zaprojektowany z myślą o telefonach.' },
    'QuickDraw': { category: 'tools', summary: 'Skróty gestami ułatwiające korzystanie z telefonu.', platforms: ['android'] },
    'DiffrentReality': { category: 'games', title: 'Different Reality', summary: 'Eksperymentalny świat gry, który imituje rzeczywistość.' },
    'Private-valut': { category: 'productivity', title: 'Private Vault', summary: 'Projekt prywatnej przestrzeni i przechowywania danych.' }
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function safeUrl(value) {
    var raw = String(value || '');
    if (/^\/(?!\/)/.test(raw)) return raw;
    try {
      var parsed = new URL(raw, window.location.origin);
      return parsed.protocol === 'https:' ? parsed.href : '';
    } catch (error) { return ''; }
  }

  function categoryFor(repo) {
    var custom = REPO_META[repo.name];
    if (custom && custom.category) return custom.category;
    var words = (repo.name + ' ' + (repo.description || '')).toLocaleLowerCase('pl-PL');
    if (/game|gry|minecraft|roblox|play|night|blox|fortnite|rycerz/.test(words)) return 'games';
    if (/ai|llm|model|agent|prompt|voice|asyst|chat/.test(words)) return 'ai';
    if (/os$|system|rom|device|telefon/.test(words)) return 'systems';
    if (/school|student|class|lekcj|nauk|kompi/.test(words)) return 'education';
    if (/music|audio|video|film|stream|cut/.test(words)) return 'media';
    if (/tool|studio|code|compiler|optimizer|focus|pilot|builder/.test(words)) return 'tools';
    return 'experiments';
  }

  function platformFor(repo) {
    var custom = REPO_META[repo.name];
    var platforms = custom && custom.platforms ? custom.platforms.slice() : [];
    var assets = repo.latestRelease && repo.latestRelease.assets || [];
    if (repo.homepageUrl || (custom && custom.launchUrl)) platforms.push('web');
    assets.forEach(function (asset) {
      var file = asset.name.toLowerCase();
      if (/\.apk$/.test(file)) platforms.push('android');
      if (/\.exe$|windows/.test(file)) platforms.push('windows');
      if (/linux|\.deb$|\.appimage$/.test(file)) platforms.push('linux');
      if (/macos|darwin|osx|\.dmg$/.test(file)) platforms.push('macos');
    });
    if (!platforms.length) platforms.push('source');
    return platforms.filter(function (value, index, list) { return list.indexOf(value) === index; });
  }

  function repoProduct(repo) {
    var custom = REPO_META[repo.name] || {};
    var release = repo.latestRelease || null;
    var homepage = custom.launchUrl || repo.homepageUrl || '';
    return {
      id: 'repo-' + repo.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: custom.title || repo.name.replace(/-/g, ' '),
      summary: custom.summary || repo.description || 'Projekt źródłowy — opis, kod i aktualny stan znajdują się w repozytorium.',
      category: categoryFor(repo),
      icon: custom.icon || repo.name.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || 'R',
      platforms: platformFor(repo),
      homepage: homepage,
      repoUrl: repo.url,
      release: release,
      archived: !!repo.isArchived,
      kind: 'repo',
      updated: repo.updatedAt || '',
      language: repo.language || ''
    };
  }

  function coreProduct(app) {
    return {
      id: app.id, name: app.name, summary: app.summary, category: app.category,
      icon: app.icon, platforms: ['web'], homepage: app.url,
      repoUrl: 'https://github.com/rejson59/' + app.repo,
      release: null, kind: 'app', language: 'RejHub'
    };
  }

  function formatSize(bytes) {
    var value = Number(bytes) || 0;
    if (!value) return '';
    if (value >= 1073741824) return (value / 1073741824).toFixed(1) + ' GB';
    if (value >= 1048576) return (value / 1048576).toFixed(1) + ' MB';
    if (value >= 1024) return Math.round(value / 1024) + ' kB';
    return value + ' B';
  }

  function downloadLabel(asset) {
    var name = asset.name || 'Pobierz plik';
    var extension = name.toLowerCase();
    if (/\.apk$/.test(extension)) return 'Pobierz APK';
    if (/\.exe$/.test(extension)) return 'Pobierz EXE';
    if (/\.dmg$/.test(extension)) return 'Pobierz DMG';
    if (/\.zip$/.test(extension)) return 'Pobierz ZIP';
    if (/\.tar\.gz$/.test(extension)) return 'Pobierz TAR.GZ';
    return 'Pobierz plik';
  }

  function platformBadges(platforms) {
    return platforms.map(function (platform) {
      return '<span class="rejstore-platform">' + escapeHtml(PLATFORM_NAMES[platform] || platform) + '</span>';
    }).join('');
  }

  function installableAssets(release) {
    var files = release && Array.isArray(release.assets) ? release.assets : [];
    return files.filter(function (asset) {
      return /\.(apk|exe|msi|zip|dmg|deb|appimage|tar\.gz)$/i.test(asset.name || '');
    });
  }

  function productCard(item) {
    var category = CATEGORY_NAMES[item.category] || 'Projekt';
    var badge = item.archived ? 'Archiwum' : (item.release && item.release.tagName ? 'Wydanie ' + item.release.tagName : (item.kind === 'app' ? 'Aplikacja web' : 'Projekt'));
    var homepage = safeUrl(item.homepage);
    var repo = safeUrl(item.repoUrl);
    var downloads = installableAssets(item.release);
    var downloadHtml = downloads.map(function (asset) {
      var url = safeUrl(asset.url);
      if (!url) return '';
      return '<a class="rejstore-download" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer" download>' +
        '<span>' + escapeHtml(downloadLabel(asset)) + '</span><small>' + escapeHtml(asset.name) + (formatSize(asset.size) ? ' · ' + escapeHtml(formatSize(asset.size)) : '') + '</small></a>';
    }).join('');
    return '<article class="rejstore-card" data-category="' + escapeHtml(item.category) + '" data-platforms="' + escapeHtml(item.platforms.join(' ')) + '" data-search="' + escapeHtml([item.name, item.summary, item.language, category, item.platforms.join(' '), item.repoUrl].join(' ')) + '">' +
      '<div class="rejstore-card-top"><span class="rejstore-app-icon" aria-hidden="true">' + escapeHtml(item.icon) + '</span><div class="rejstore-card-labels"><span class="rejstore-category">' + escapeHtml(category) + '</span><span class="rejstore-version">' + escapeHtml(badge) + '</span></div></div>' +
      '<h2>' + escapeHtml(item.name) + '</h2><p class="rejstore-summary">' + escapeHtml(item.summary) + '</p>' +
      '<div class="rejstore-platforms" aria-label="Dostępność">' + platformBadges(item.platforms) + '</div>' +
      (downloadHtml ? '<div class="rejstore-downloads"><h3>Pliki do pobrania</h3>' + downloadHtml + '</div>' : '<p class="rejstore-no-package">' + (homepage ? 'Uruchamiasz w przeglądarce — niczego nie trzeba instalować.' : 'Nie ma tu jeszcze paczki instalacyjnej. Sprawdź kod źródłowy i wydania.') + '</p>') +
      '<div class="rejstore-card-actions">' + (homepage ? '<a class="rejstore-open" href="' + escapeHtml(homepage) + '"' + (/^https:\/\//.test(homepage) ? ' target="_blank" rel="noopener noreferrer"' : '') + '>Otwórz' + (item.kind === 'app' ? ' aplikację' : ' projekt') + ' <span aria-hidden="true">↗</span></a>' : '') +
      (repo ? '<a class="rejstore-source" href="' + escapeHtml(repo) + '" target="_blank" rel="noopener noreferrer">Repozytorium <span aria-hidden="true">↗</span></a>' : '') +
      (item.release && safeUrl(item.release.url) ? '<a class="rejstore-source" href="' + escapeHtml(safeUrl(item.release.url)) + '" target="_blank" rel="noopener noreferrer">Wydanie <span aria-hidden="true">↗</span></a>' : '') + '</div></article>';
  }

  function start() {
    var root = document.getElementById('rejstore-root');
    var grid = document.getElementById('rejstore-grid');
    if (!root || !grid) return;
    var queryInput = document.getElementById('rejstore-query');
    var categoryButtons = Array.prototype.slice.call(document.querySelectorAll('[data-store-category]'));
    var platformButtons = Array.prototype.slice.call(document.querySelectorAll('[data-store-platform]'));
    var count = document.getElementById('rejstore-count');
    var empty = document.getElementById('rejstore-empty');
    var status = document.getElementById('rejstore-status');
    var activeCategory = 'all';
    var activePlatform = 'all';

    function filter() {
      var query = queryInput.value.trim().toLocaleLowerCase('pl-PL').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      var visible = 0;
      var cards = grid.querySelectorAll('.rejstore-card');
      Array.prototype.forEach.call(cards, function (card) {
        var category = card.getAttribute('data-category');
        var platforms = card.getAttribute('data-platforms').split(/\s+/);
        var words = (card.textContent + ' ' + card.getAttribute('data-search')).toLocaleLowerCase('pl-PL').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        var show = (activeCategory === 'all' || category === activeCategory) &&
          (activePlatform === 'all' || platforms.indexOf(activePlatform) !== -1) &&
          (!query || words.indexOf(query) !== -1);
        card.hidden = !show;
        if (show) visible += 1;
      });
      count.textContent = visible + (visible === 1 ? ' pozycja' : ' pozycji');
      empty.hidden = visible > 0;
      return visible;
    }

    function bindFilters(buttons, attribute, setter, allValue) {
      buttons.forEach(function (button) {
        button.addEventListener('click', function () {
          setter(button.getAttribute(attribute) || allValue);
          buttons.forEach(function (item) {
            var selected = item === button;
            item.classList.toggle('is-active', selected);
            item.setAttribute('aria-pressed', selected ? 'true' : 'false');
          });
          filter();
        });
      });
    }
    bindFilters(categoryButtons, 'data-store-category', function (value) { activeCategory = value; }, 'all');
    bindFilters(platformButtons, 'data-store-platform', function (value) { activePlatform = value; }, 'all');
    queryInput.addEventListener('input', filter);
    document.addEventListener('keydown', function (event) {
      var target = event.target;
      var editing = target && (target.isContentEditable || /^(input|textarea|select)$/i.test(target.tagName));
      if (event.key === '/' && !editing && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        queryInput.focus();
      } else if (event.key === 'Escape' && document.activeElement === queryInput && queryInput.value) {
        queryInput.value = '';
        filter();
      }
    });

    fetch('/data/rejstore-apps.json').then(function (response) {
      if (!response.ok) throw new Error('Nie można wczytać aplikacji RejHuba');
      return response.json();
    }).then(function (apps) {
      return fetch('/data/rejstore-repositories.json').then(function (response) {
        if (!response.ok) throw new Error('Nie można wczytać indeksu repozytoriów');
        return response.json();
      }).then(function (repositories) { return { apps: apps.apps || [], repos: repositories.repos || [], snapshotDate: repositories.snapshotDate }; });
    }).then(function (data) {
      var products = data.apps.map(coreProduct).concat(data.repos.map(repoProduct));
      products.sort(function (a, b) {
        var aHasBuild = a.release && a.release.assets && a.release.assets.length ? 1 : 0;
        var bHasBuild = b.release && b.release.assets && b.release.assets.length ? 1 : 0;
        if (aHasBuild !== bHasBuild) return bHasBuild - aHasBuild;
        if (a.kind !== b.kind) return a.kind === 'app' ? -1 : 1;
        return a.name.localeCompare(b.name, 'pl');
      });
      grid.innerHTML = products.map(productCard).join('');
      grid.setAttribute('aria-busy', 'false');
      document.getElementById('rejstore-total').textContent = products.length;
      document.getElementById('rejstore-repo-total').textContent = data.repos.length;
      document.getElementById('rejstore-build-total').textContent = data.repos.filter(function (repo) {
        return installableAssets(repo.latestRelease).length > 0;
      }).length;
      var snapshotDate = new Date((data.snapshotDate || '2026-12-16') + 'T12:00:00Z').toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' });
      status.textContent = 'Katalog obejmuje ' + data.repos.length + ' publicznych repozytoriów i ' + data.apps.length + ' aplikacji web RejHuba. Indeks repozytoriów: ' + snapshotDate + '. Linki instalacyjne prowadzą do wydań GitHuba.';
      filter();
    }).catch(function () {
      status.textContent = 'Nie udało się wczytać katalogu. Odśwież stronę albo otwórz profil GitHub.';
      grid.setAttribute('aria-busy', 'false');
      grid.innerHTML = '<p class="rejstore-error">Katalog jest chwilowo niedostępny. <a href="https://github.com/rejson59?tab=repositories" target="_blank" rel="noopener noreferrer">Otwórz wszystkie repozytoria</a>.</p>';
      document.getElementById('rejstore-total').textContent = '—';
      document.getElementById('rejstore-repo-total').textContent = '—';
      document.getElementById('rejstore-build-total').textContent = '—';
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window, document);
