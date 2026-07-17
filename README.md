# PuzzlePress

Browser-based generator of **print-ready puzzle book interiors for Amazon KDP**.
Word search and sudoku today; everything runs locally in the browser — a single
static site with zero server-side cost. Product #2 of the ШТАТ:0 experiment
(see `../../CHARTER.md`).

Live: https://murik0995-web.github.io/puzzlepress/

## Run locally

```bash
# any static server works; no build step
npx serve -l 3000 .
# open http://localhost:3000

# tests (node >= 18, no dependencies to install)
node tests/run.js
```

## Architecture

Single static page. All code is dependency-free except two vendored libraries.

```
index.html          landing + app UI (one file, inline CSS)
app.js              UI wiring: form → generate → preview → download
lib/
  rng.js            deterministic RNG (xmur3 + mulberry32) — the seed story
  kdp.js            KDP print spec: trim sizes + margin table by page count
                    (hardcoded from KDP help topic GVBQ3CMEQW3W2VL6, 2026-07)
  wordlists.js      10 built-in themed word lists (40+ words each)
  wordsearch.js     word search generator + independent findWord solver
  sudoku.js         sudoku generator; uniqueness proven by a counting solver
  book.js           page arithmetic (incl. 24-page KDP minimum padding) and
                    book assembly; sync + async (UI-friendly) variants
  pdfgen.js         print-ready PDF renderer (browser and node, same code)
vendor/
  pdf-lib.min.js    pdf-lib 1.17.1 UMD (vendored — no CDN at runtime)
  fontkit.umd.min.js  @pdf-lib/fontkit 1.1.1 (needed to embed TTFs)
  fonts/            Liberation Sans/Mono (SIL OFL) — embedded & subset into PDFs
tests/run.js        full suite: RNG, word lists, placement/findability,
                    sudoku uniqueness, page math, real PDF page count/trim/fonts
```

Every module is a tiny UMD: `require()`-able in node tests, attaches to
`window.PP` in the browser. No bundler, no build.

### Determinism

All randomness flows from a seed string (`MANGO-7241` style). Per-puzzle RNG
streams are derived as `seed|ws|<i>` / `seed|su|<i>`, so the same seed +
settings reproduce the identical book byte-for-byte at the puzzle-data level —
in the browser and in CI alike.

### KDP compliance (interior)

- exact trim: 6×9 (432×648 pt) or 8.5×11 (612×792 pt), no bleed (text interior)
- mirrored margins; gutter chosen from the KDP page-count table in `lib/kdp.js`
- interiors shorter than KDP's 24-page minimum are padded with blank pages
- all fonts embedded and subset (`FontFile2` present — asserted in tests)

### Correctness guarantees

- word search: every listed word is re-verified findable by an independent
  8-direction scanner before the book renders (and in tests)
- sudoku: a solution-counting backtracking solver proves exactly one solution
  for every generated puzzle

## Monetization

`LAUNCH_FREE = true` in `app.js`: launch week — full downloads free, honest
banner explains it. After launch: $19 one-time per book, 5-page preview stays
free. No subscription (the whole pitch vs. Book Bolt et al.).

## v1 roadmap

- crosswords, mazes, number search
- custom (user-supplied) word lists
- simple cover generation (front/spine/back sized from page count)
- Stripe payment link + license-key gate replacing `LAUNCH_FREE`
