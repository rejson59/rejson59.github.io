#!/usr/bin/env python3
"""Serwer podglądu RejHuba — zachowuje się jak Vercel z rootem `rejhub2/`.

Vercel serwuje stronę z katalogu `rejhub2/`, a ścieżki `/css/*`, `/js/*`,
`/assets/*`, `/data/*`, `/vendor/*` i `/rejson-widgets/*` przepisuje na
katalog główny repo (patrz `rejhub2/vercel.json`). Zwykły
`python3 -m http.server` w `rejhub2/` zwraca dla nich 404, więc podgląd
wyglądał inaczej niż produkcja — a testy E2E (`loader.test.js`, sekcja H)
wymagają serwera na :8000 z prawdziwą stroną główną.

Uruchomienie:  python3 scripts/preview-server.py [port]
"""
import http.server
import os
import socketserver
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "rejhub2")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000

# Te prefiksy Vercel przepisuje na katalog główny repo.
FALLBACK = ("/css/", "/js/", "/assets/", "/data/", "/vendor/", "/rejson-widgets/")


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=SITE, **kwargs)

    def translate_path(self, path):
        target = super().translate_path(path)
        if not os.path.exists(target) and path.startswith(FALLBACK):
            clean = path.split("?", 1)[0].split("#", 1)[0].lstrip("/")
            candidate = os.path.join(ROOT, clean)
            if os.path.exists(candidate):
                return candidate
        return target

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
        print(f"RejHub preview: http://0.0.0.0:{PORT}/ (root=rejhub2, fallback={', '.join(FALLBACK)})")
        httpd.serve_forever()
