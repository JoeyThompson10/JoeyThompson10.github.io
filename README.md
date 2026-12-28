# thompsonswe.com

The website for Thompson SWE LLC. Plain HTML, CSS, and one small script. No build step.

## Deploying

GitHub Pages serves the `main` branch at https://thompsonswe.com (see `CNAME`).
Push to `main` and the site updates in about a minute.

DNS for the domain is managed at Squarespace Domains. Nothing here depends on AWS Amplify.

## Files

| Path | What it is |
|---|---|
| `index.html` | The home page |
| `capabilities/index.html` | One-page capability statement; prints on a single Letter page |
| `404.html` | Not-found page |
| `style.css` | All styles, including dark mode and print |
| `site.js` | The one working tool on the home page: the manual-task cost calculator |
| `labs/index.html` | Thompson SWE Labs: the products built on the Thompson SWE framework (Sale Light, Quant Lab, illumiscore) |
| `labs/family-driver/` | Clickable demo of the car care app (garage, what is due, second opinions, records, sharing). `main.js` holds the screens, `data.js` what the app knows, `quote.js` the estimate check, `art.js` the drawings, `pages.js` turns a PDF into pictures (with Mozilla pdf.js in `pdfjs/`), `sale.html` the for-sale page a QR code opens. `data.js` climate scores are stand-ins. Bump `?v=` when a file changes. Runs in the browser; calls NHTSA's free VIN and recall lookups, and a photo relay (AWS `carcare-scan`) read by a model on Joey's PC. Unlisted and `noindex` during family review |
| `labs/home-care/` | Home care: what's in a home, its upkeep, records, papers and recalls. A sibling of Car care, with the same Google sign-in. Homes are saved in the browser, and in the account through its own API (AWS stack `homecare-site`). `main.js` holds the screens, `data.js` what the app knows, `clean.js` what is saved, `account.js` the syncing, `config.js` the addresses. Reads PDFs with `labs/family-driver/pages.js`, so keep that file. Unlisted and `noindex` during family review |
| `labs/games/` | Games and puzzles: free, public, no sign-in, nothing saved off the device. `index.html` lists the games, `games.css` holds the shared styles and `kit.js` the shared code (saving on the device, the case buttons). Seven games, one folder each: `ill-will/`, `left-on-read/`, `inside-job/`, `blind-spot/`, `moving-day/`, `next-of-kin/`, `redacted/`. In every folder `data.js` holds the cases, `rules.js` what the rules mean (the page and the checker both read it), `main.js` the screen, and `check.mjs` proves every case has exactly one answer. Run `node labs/games/<game>/check.mjs` after adding or changing a case. Bump `?v=` when a file changes. Unlisted and `noindex`: no link from the rest of the site and not in `sitemap.xml` (Jira and Confluence: GP) |
| `fonts/` | Barlow and Barlow Condensed, self-hosted (SIL Open Font License, see `fonts/OFL.txt`) |
| `img/og.png` | Social sharing card |
| `sitemap.xml`, `robots.txt` | For search engines |

## Previewing locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Paths are absolute, so open it through a server, not as a file.
