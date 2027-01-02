<!-- © 2026 rejson59 — wszystkie prawa zastrzeżone. -->
# portfolio/ — podgląd nowego wyglądu (React + Three.js)

Ten katalog to **wdrożony build** redesignu z
`futuristic-ai-portfolio-redesign.zip` (jeden plik HTML, `vite-plugin-singlefile`).
Podgląd działa pod adresami:

- `https://rejson59.github.io/portfolio/` (GitHub Pages, źródło prawdy)
- `https://rejhub.vercel.app/nowe-portfolio` oraz `/portfolio`
  (rewrite w `rejhub2/vercel.json` na powyższy adres)

Strona ma `noindex` — to preview przyszłej strony głównej, nie zamiennik
obecnego RejHuba (`rejhub2/index.html`), który nadal obsługuje konta,
czat, pliki itd. Decyzja o podmianie strony głównej zapada po obejrzeniu
podglądu.

## Odbudowa po zmianach w zipie

```bash
rm -rf /tmp/portbuild && mkdir /tmp/portbuild
cd /tmp/portbuild
unzip /ścieżka/do/futuristic-ai-portfolio-redesign.zip
npm install
npm run build
cp dist/index.html $REPO/portfolio/index.html
```

Po skopiowaniu popraw w `portfolio/index.html` canonical i `og:url` na
`https://rejson59.github.io/portfolio/` (build z zipa wskazuje na
`https://rejhub.vercel.app/`, bo docelowo portfolio ma być stroną główną).
