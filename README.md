# పద్యం · Padyam

ప్రతిరోజూ ఒక సుమతీ శతక పద్యం, దాని భావం. A small, static Telugu literary site: one verse each day from Baddena's 13th-century *Sumati Satakam*, with a clean reading page, a downloadable share card and a copy-friendly share action.

**Live locally:** `python3 -m http.server 8080` then open `http://localhost:8080`. No build step, no dependencies, no analytics, no external requests.

## Features

- **Daily verse** in IST (1 Jan 2027 anchors padyam 1), with today's date in Telugu.
- **107 curated padyalu** with meanings from both parts of Sumati Satakam on Telugu Wikisource (numbers 1–108; padyam 23 has no meaning in the source and two re-published variants are deduplicated).
- **Reading page** — large Noto Serif Telugu verse, meaning card, author attribution, source link.
- **Share** — Web Share API on mobile, clipboard copy of the verse + link on desktop, with toast feedback.
- **Card download** — 1080×1350 PNG rendered client-side on canvas with bundled Telugu fonts.
- **Navigation** — prev/next, direct links (`?n=12`), arrow-key shortcuts, "నేటి పద్యం" button to return to today.
- **Design** — warm archival paper, ink, single kumkum accent; light and dark modes; responsive down to small phones; focus-visible states, `aria-live` updates, reduced-motion support.
- **Offline-friendly static files** with bundled fonts (SIL OFL) and a small SVG favicon.

## Files

```
index.html              daily verse page
about.html              about / provenance / privacy
assets/style.css        warm paper theme, responsive, dark mode
assets/app.js           rotation, rendering, share, canvas card, navigation
assets/padyam-data.js   generated verse data
assets/fonts/           Noto Serif Telugu, Noto Sans Telugu, Baloo Tammudu 2,
                        Plus Jakarta Sans + OFL license files
scripts/extract_sumati.py  rebuilds padyam-data.js from Telugu Wikisource
scripts/verify_data.py     validates data and required assets
favicon.svg
```

## Rebuild data

```sh
CONTACT=you@example.com python3 scripts/extract_sumati.py
# or reuse an already fetched API response:
python3 scripts/extract_sumati.py --wikitext /tmp/sumati.json
python3 scripts/verify_data.py
```

The extractor makes at most one polite request per Wikisource page with an identifying user agent, strips wiki markup, skips entries missing a meaning (padyam 23), and drops near-duplicate re-published verses (109 matches 4, 110 matches 27). Pass both saved API JSON files to `--wikitext` to rebuild offline.

## Source and license

- Verses and meanings: [సుమతీ శతకము](https://te.wikisource.org/wiki/%E0%B0%B8%E0%B1%81%E0%B0%AE%E0%B0%A4%E0%B1%80_%E0%B0%B6%E0%B0%A4%E0%B0%95%E0%B0%AE%E0%B1%81) and [సుమతీ శతకము - రెండవభాగం](https://te.wikisource.org/wiki/%E0%B0%B8%E0%B1%81%E0%B0%AE%E0%B0%A4%E0%B1%80_%E0%B0%B6%E0%B0%A4%E0%B0%95%E0%B0%AE%E0%B1%81_-_%E0%B0%B0%E0%B1%86%E0%B0%82%E0%B0%A1%E0%B0%B5%E0%B0%AD%E0%B0%BE%E0%B0%97%E0%B0%82) on Telugu Wikisource. Baddena's original work is public domain; the Wikisource community transcription is CC BY-SA.
- Fonts: Noto Serif Telugu, Noto Sans Telugu, Baloo Tammudu 2, Plus Jakarta Sans — bundled with their SIL Open Font License texts in `assets/fonts/`.

Sontha Labs · private project
