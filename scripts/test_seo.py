#!/usr/bin/env python3
"""Kontrola SEO wdrażanej strony (RejHub 2.0, katalog `rejhub2/`).

Sprawdza bez dostępu do sieci:
  * `rehhub2/robots.txt` — wskazuje mapę strony nowej domeny i zamyka panel,
  * `rejhub2/sitemap.xml` — adresy są poprawne, unikalne i istnieją jako pliki,
  * strony publiczne mają `canonical` i `meta description`, prywatne `noindex`,
  * statyczne karty projektów w `rejhub2/index.html` zgadzają się z danymi
    zapasowymi z `js/projects-data.js` (żeby nie rozjechały się po cichu).

Uruchomienie: python3 scripts/test_seo.py
"""
import importlib.util
import json
import re
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / 'rejhub2'
ORIGIN = 'https://rejhub.vercel.app'
NS = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}

spec = importlib.util.spec_from_file_location('fetch_repos', ROOT / 'scripts/fetch-repos.py')
fetch_repos = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fetch_repos)

# Strony, których nigdy nie ma w mapie i które muszą mieć `noindex`:
# panel administracyjny, wejścia do logowania, strony z prywatnymi danymi
# (RejFile, RejSejf) i demo konta.
# RejChat jest tu celowo POMINIĘTY: to publiczna strona aplikacji, która ma
# `index, follow` i jest w mapie strony` (wcześniej miała jednocześnie `noindex`
# i wpis w mapie — sprzeczność zgłaszana przez Search Console).
PRIVATE = ('admin', 'panel', 'login', 'logowanie', 'szklane-studio',
           'rejfile', 'rejsejf', 'konto-demo')


def page_file(path: str) -> Path:
    """Zamienia adres z mapy strony na plik HTML (Vercel ma `cleanUrls`)."""
    clean = path.strip('/')
    if not clean:
        return SITE / 'index.html'
    return SITE / (clean + '.html')


def read_page(path: str) -> str:
    return page_file(path).read_text(encoding='utf8')


class SeoTests(unittest.TestCase):
    @staticmethod
    def robots_blocks(text: str):
        """Dzieli robots.txt na bloki per `User-agent` (kilka agentów = jeden blok)."""
        blocks, agents, rules = {}, [], []
        for raw in text.splitlines():
            line = raw.split('#', 1)[0].strip()
            if not line:
                continue
            key, _, value = line.partition(':')
            key, value = key.strip().lower(), value.strip()
            if key == 'user-agent':
                if rules:
                    for agent in agents:
                        blocks.setdefault(agent, []).extend(rules)
                    agents, rules = [], []
                agents.append(value.lower())
            elif key in ('allow', 'disallow', 'sitemap', 'crawl-delay'):
                rules.append((key, value))
        for agent in agents:
            blocks.setdefault(agent, []).extend(rules)
        return blocks

    def test_robots_points_to_new_domain(self):
        text = (SITE / 'robots.txt').read_text(encoding='utf8')
        self.assertRegex(text, r'(?im)^Sitemap:\s*' + re.escape(ORIGIN) + r'/sitemap\.xml\s*$')
        self.assertNotRegex(text, r'(?im)^Sitemap:\s*https://rejson59\.github\.io', 'stara domena w mapie')

        blocks = self.robots_blocks(text)
        wildcard = blocks.get('*')
        self.assertIsNotNone(wildcard, 'brak reguł dla `User-agent: *`')
        self.assertNotIn('/', [value for key, value in wildcard if key == 'disallow'],
                         '`User-agent: *` nie może blokować całej strony')
        disallowed = [value for key, value in wildcard if key == 'disallow']
        for private in ('/admin', '/panel', '/api/', '/studio-source', '/szklane-studio'):
            self.assertIn(private, disallowed, f'{private} powinno być zablokowane w robots.txt')

        # Boty treningowe mają dostać `Disallow: /` — to świadoma decyzja właściciela
        # (TDM zastrzeżone), więc sprawdzamy, że blokada nadal tam jest.
        for bot in ('gptbot', 'claudebot', 'google-extended', 'ccbot'):
            self.assertIn('/', [value for key, value in blocks.get(bot, []) if key == 'disallow'])

    def test_sitemap_lists_real_public_pages(self):
        tree = ET.parse(SITE / 'sitemap.xml')
        locs = [el.text.strip() for el in tree.findall('s:url/s:loc', NS)]
        self.assertEqual(len(locs), len(set(locs)), 'zduplikowany adres w mapie')
        self.assertGreaterEqual(len(locs), 15)
        self.assertIn(ORIGIN + '/', locs)

        for loc in locs:
            parsed = urlparse(loc)
            self.assertEqual((parsed.scheme, parsed.netloc), ('https', 'rejhub.vercel.app'))
            self.assertEqual((parsed.query, parsed.fragment), ('', ''), loc)
            clean = '/' + parsed.path.strip('/').lower()
            self.assertNotIn(clean, {'/' + name for name in PRIVATE},
                             f'strona prywatna w mapie: {loc}')
            self.assertTrue(page_file(parsed.path).is_file(), f'brak pliku dla {loc}')
            html = page_file(parsed.path).read_text(encoding='utf8')
            self.assertNotRegex(html, r'(?i)<meta name="robots" content="[^"]*noindex',
                                f'{loc}: jest w mapie, a ma noindex')

    def test_public_pages_have_canonical_and_description(self):
        tree = ET.parse(SITE / 'sitemap.xml')
        for loc in [el.text.strip() for el in tree.findall('s:url/s:loc', NS)]:
            path = urlparse(loc).path
            html = read_page(path)
            self.assertIn('rel="canonical"', html, f'{path}: brak canonical')
            self.assertRegex(html, r'<meta name="description" content="[^"]{40,}"',
                             f'{path}: brak sensownego opisu')
            self.assertRegex(html, r'<title>[^<]{10,}</title>', f'{path}: brak tytułu')
            self.assertNotRegex(html, r'(?i)<meta name="robots" content="noindex',
                                f'{path}: strona w mapie, a ma noindex')

    def test_private_pages_are_noindex(self):
        for name in PRIVATE:
            path = SITE / (name + '.html')
            if not path.is_file():
                continue
            html = path.read_text(encoding='utf8')
            self.assertRegex(html, r'(?i)<meta name="robots" content="noindex',
                             f'{name}.html: brak noindex')

    def test_static_cards_match_backup_data(self):
        data = (ROOT / 'js/projects-data.js').read_text(encoding='utf8')
        projects = json.loads(data.split('window.PROJECTS_FALLBACK = ', 1)[1].strip().removesuffix(';'))
        index = (SITE / 'index.html').read_text(encoding='utf8')
        self.assertEqual(index.count(fetch_repos.START), 1, 'brak znacznika początku kart statycznych')
        current = index.split(fetch_repos.START, 1)[1].split(fetch_repos.END, 1)[0].strip()
        self.assertEqual(current, fetch_repos.render_static_projects(projects).strip(),
                         'karty statyczne rozjechały się z js/projects-data.js — uruchom '
                         'python3 scripts/fetch-repos.py')
        for name in fetch_repos.STATIC_PROJECTS:
            self.assertIn(f'https://rejson59.github.io/{name}/', current)

    def test_generator_escapes_html_and_omits_non_pages(self):
        repos = [
            {
                'name': 'RejSearch',
                'has_pages': True,
                'description': '<script>alert("x")</script>',
                'created_at': '2026-01-01',
                'updated_at': '2026-01-02',
            },
            {'name': 'kompi', 'has_pages': False},
        ]
        cards = fetch_repos.render_static_projects(repos)
        self.assertIn('&lt;script&gt;', cards)
        self.assertNotIn('<script>', cards)
        self.assertNotIn('/kompi/', cards)
        with self.assertRaises(ValueError):
            fetch_repos.render_static_projects([])


if __name__ == '__main__':
    unittest.main()
