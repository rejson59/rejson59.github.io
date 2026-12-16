#!/usr/bin/env python3
"""Serwer podglądu RejHuba — zachowuje się jak Vercel z rootem `rejhub2/`.

Vercel serwuje stronę z katalogu `rejhub2/`, a ścieżki `/css/*`, `/js/*`,
`/assets/*`, `/data/*`, `/vendor/*` i `/rejson-widgets/*` przepisuje na
katalog główny repo (patrz `rejhub2/vercel.json`). Zwykły
`python3 -m http.server` w `rejhub2/` zwraca dla nich 404, więc podgląd
wyglądał inaczej niż produkcja — a testy E2E (`loader.test.js`, sekcja H)
wymagają serwera na :8000 z prawdziwą stroną główną.

Dodatkowo, jak Vercel z `cleanUrls: true`:
  * `/rejchat`       → `rejhub2/rejchat.html`
  * `/dokument/xxx`  → `rejhub2/dokument/xxx.html`
  * katalog bez index.html (np. `/rejchat/`) → strona 404 (nigdy lista plików)
  * `/classhub` i `/rejclass` (+ `.html`) → 308 na https://rejson59.github.io/classhub/
    (jak `rejhub2/vercel.json` — ClassHub przeniósł się do samodzielnego projektu)
Wszystkie 404 pokazują `rejhub2/404.html`.

Uruchomienie:  python3 scripts/preview-server.py [port]
"""
import http.server
import os
import socketserver
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "rejhub2")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000

# Te prefiksy Vercel przepisuje na katalog główny repo.
FALLBACK = ("/css/", "/js/", "/assets/", "/data/", "/vendor/", "/rejson-widgets/")

NOT_FOUND_PAGE = os.path.join(SITE, "404.html")

# Vercel trwale przekierowuje te adresy poza serwis (patrz rejhub2/vercel.json) —
# podgląd robi to samo.
EXTERNAL_REDIRECTS = {
    "/classhub": "https://rejson59.github.io/classhub/",
    "/classhub.html": "https://rejson59.github.io/classhub/",
    "/rejclass": "https://rejson59.github.io/classhub/",
    "/rejclass.html": "https://rejson59.github.io/classhub/",
}


def _safe_join(base, rel):
    p = os.path.abspath(os.path.join(base, rel))
    return p if p.startswith(os.path.abspath(base) + os.sep) or p == os.path.abspath(base) else None


def resolve(path):
    """Ścieżka URL → plik na dysku albo None (wtedy 404.html)."""
    raw = path.split("?", 1)[0].split("#", 1)[0]
    raw = urllib.parse.unquote(raw)
    parts = []
    for seg in raw.split("/"):
        if seg in ("", "."):
            continue
        if seg == "..":
            if parts:
                parts.pop()
            continue
        parts.append(seg)
    rel = "/".join(parts)

    candidates = ["index.html"] if rel == "" else [rel, rel + ".html", rel + "/index.html"]
    for cand in candidates:
        p = _safe_join(SITE, cand)
        if p and os.path.isfile(p):
            return p
    # Fallback do katalogu głównego repo (jak rewrites w Vercel).
    url_rel = "/" + rel
    if url_rel.startswith(FALLBACK):
        for cand in (rel, rel + ".html"):
            p = _safe_join(ROOT, cand)
            if p and os.path.isfile(p):
                return p
    return None


class Handler(http.server.SimpleHTTPRequestHandler):
    def _external_redirect(self):
        raw = self.path.split("?", 1)[0].split("#", 1)[0]
        target = EXTERNAL_REDIRECTS.get(urllib.parse.unquote(raw))
        if not target:
            return False
        query = self.path.split("?", 1)[1] if "?" in self.path else ""
        self.send_response(308)
        self.send_header("Location", target + (("?" + query) if query else ""))
        self.send_header("Content-Length", "0")
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.end_headers()
        return True

    def do_GET(self):
        if not self._external_redirect():
            super().do_GET()

    def do_HEAD(self):
        if not self._external_redirect():
            super().do_HEAD()

    def translate_path(self, path):
        resolved = resolve(path)
        # Brak pliku → zwróć nieistniejącą ścieżkę; do_GET odda wtedy 404.html
        # przez override send_error.
        return resolved if resolved is not None else os.path.join(SITE, ".preview-miss")

    def list_directory(self, path):
        self.send_error(404, "nie znaleziono")
        return None

    def send_error(self, code, message=None, explain=None):
        if code == 404 and os.path.isfile(NOT_FOUND_PAGE):
            with open(NOT_FOUND_PAGE, "rb") as fh:
                body = fh.read()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store, must-revalidate")
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)
            return
        super().send_error(code, message, explain)

    def end_headers(self):
        # Podgląd w iframe: bez cache, żeby zmiany CSS/JS były widoczne od razu.
        self.send_header("Cache-Control", "no-store, must-revalidate")
        super().end_headers()

    def log_message(self, fmt, *args):
        pass


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    # Testy otwierają kilkadziesiąt plików naraz (strona + ~40 skryptów
    # i arkuszy). Domyślna kolejka żądań (5) potrafiła gubić połączenia —
    # wtedy jsdom czekał na odpowiedź, której nigdy nie dostał, i sekcja E2E
    # wyglądała na „stronę, która się nie wczytała”.
    request_queue_size = 128


if __name__ == "__main__":
    with Server(("0.0.0.0", PORT), Handler) as httpd:
        print(f"RejHub preview: http://0.0.0.0:{PORT}/ (root=rejhub2, cleanUrls, fallback={', '.join(FALLBACK)})")
        httpd.serve_forever()
