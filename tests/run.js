/*
 * PuzzlePress test runner.
 *   node tests/run.js
 *
 * Covers: RNG determinism, word list hygiene, word search placement &
 * findability, sudoku validity & solution uniqueness, book page arithmetic,
 * KDP margin table, and real PDF output (page count, trim size, embedded
 * fonts) using the same vendored pdf-lib the browser uses.
 */
"use strict";

const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const rngLib = require(path.join(ROOT, "lib/rng.js"));
const kdp = require(path.join(ROOT, "lib/kdp.js"));
const wordlists = require(path.join(ROOT, "lib/wordlists.js"));
const wordsearch = require(path.join(ROOT, "lib/wordsearch.js"));
const sudoku = require(path.join(ROOT, "lib/sudoku.js"));
const book = require(path.join(ROOT, "lib/book.js"));
const pdfgen = require(path.join(ROOT, "lib/pdfgen.js"));
const PDFLib = require(path.join(ROOT, "vendor/pdf-lib.min.js"));
const fontkit = require(path.join(ROOT, "vendor/fontkit.umd.min.js"));

let passed = 0;
let failed = 0;

function check(label, ok, detail) {
  if (ok) passed++;
  else { failed++; console.error("  FAIL " + label + (detail ? " — " + detail : "")); }
}

function eq(label, actual, expected) {
  check(label, Object.is(actual, expected), "expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
}

// ---- rng --------------------------------------------------------------------

function rngTests() {
  console.log("RNG");
  const a = rngLib.createRng("SEED-1");
  const b = rngLib.createRng("SEED-1");
  const c = rngLib.createRng("SEED-2");
  const seqA = [a.int(1000), a.int(1000), a.int(1000), a.int(1000)];
  const seqB = [b.int(1000), b.int(1000), b.int(1000), b.int(1000)];
  const seqC = [c.int(1000), c.int(1000), c.int(1000), c.int(1000)];
  eq("same seed, same sequence", seqA.join(","), seqB.join(","));
  check("different seed, different sequence", seqA.join(",") !== seqC.join(","));
  const s = rngLib.createRng("X").shuffle([1, 2, 3, 4, 5]);
  eq("shuffle preserves elements", s.slice().sort().join(","), "1,2,3,4,5");
}

// ---- word lists -------------------------------------------------------------

function wordlistTests() {
  console.log("Word lists");
  for (const key of wordlists.THEME_KEYS) {
    const list = wordlists.WORD_LISTS[key];
    check(key + ": at least 40 words", list.words.length >= 40, String(list.words.length));
    check(key + ": all uppercase A-Z, 3-11 letters",
      list.words.every((w) => /^[A-Z]{3,11}$/.test(w)),
      list.words.filter((w) => !/^[A-Z]{3,11}$/.test(w)).join(","));
    check(key + ": no duplicates", new Set(list.words).size === list.words.length,
      list.words.filter((w, i) => list.words.indexOf(w) !== i).join(","));
  }
}

// ---- word search ------------------------------------------------------------

function wordsearchTests() {
  console.log("Word search");
  const seeds = ["ALPHA-1", "BRAVO-2", "CHARLIE-3"];
  for (const difficulty of ["easy", "medium", "hard"]) {
    const preset = wordsearch.WS_PRESETS[difficulty];
    for (const seed of seeds) {
      for (const theme of ["animals", "christmas", "space"]) {
        const label = difficulty + "/" + theme + "/" + seed;
        const rng = rngLib.createRng(seed + "|" + theme + "|" + difficulty);
        const ws = wordsearch.generateWordSearch({
          rng: rng, words: wordlists.WORD_LISTS[theme].words, difficulty: difficulty,
        });
        eq(label + ": grid size", ws.grid.length, preset.size);
        check(label + ": rows complete", ws.grid.every((row) => row.length === preset.size));
        eq(label + ": word count", ws.words.length, preset.wordCount);
        check(label + ": every cell is A-Z",
          ws.grid.every((row) => row.every((ch) => /^[A-Z]$/.test(ch))));
        // every word must actually be findable by an independent solver
        for (const word of ws.words) {
          check(label + ": findable " + word, wordsearch.findWord(ws.grid, word) !== null);
        }
        // recorded placements must match grid letters
        check(label + ": placements match grid", ws.placements.every((p) =>
          p.word.split("").every((ch, k) => ws.grid[p.row + p.dr * k][p.col + p.dc * k] === ch)));
      }
    }
  }
  // determinism: identical seed => identical grid
  const g1 = wordsearch.generateWordSearch({ rng: rngLib.createRng("DET"), words: wordlists.WORD_LISTS.food.words, difficulty: "medium" });
  const g2 = wordsearch.generateWordSearch({ rng: rngLib.createRng("DET"), words: wordlists.WORD_LISTS.food.words, difficulty: "medium" });
  eq("deterministic grid", JSON.stringify(g1), JSON.stringify(g2));
}

// ---- sudoku -----------------------------------------------------------------

function sudokuTests() {
  console.log("Sudoku");
  const seeds = ["S-ONE", "S-TWO", "S-THREE"];
  for (const difficulty of ["easy", "medium", "hard"]) {
    for (const seed of seeds) {
      const label = difficulty + "/" + seed;
      const su = sudoku.generateSudoku({ rng: rngLib.createRng(seed + "|" + difficulty), difficulty: difficulty });
      check(label + ": solution valid", sudoku.validateSolution(su.solution));
      check(label + ": puzzle consistent with solution",
        su.puzzle.every((d, i) => d === 0 || d === su.solution[i]));
      eq(label + ": exactly one solution", sudoku.countSolutions(su.puzzle, 3), 1);
      const clueCount = su.puzzle.filter((d) => d !== 0).length;
      eq(label + ": reported clue count", su.clues, clueCount);
      if (difficulty === "hard") check(label + ": clues <= 30 for hard", clueCount <= 30, String(clueCount));
      else eq(label + ": clue target hit", clueCount, sudoku.SUDOKU_CLUES[difficulty]);
    }
  }
  // uniqueness counter sanity: an empty grid must report multiple solutions
  check("empty grid has many solutions", sudoku.countSolutions(new Array(81).fill(0), 2) >= 2);
  // determinism
  const s1 = sudoku.generateSudoku({ rng: rngLib.createRng("DET"), difficulty: "medium" });
  const s2 = sudoku.generateSudoku({ rng: rngLib.createRng("DET"), difficulty: "medium" });
  eq("deterministic sudoku", JSON.stringify(s1), JSON.stringify(s2));
}

// ---- KDP + book plan --------------------------------------------------------

function planTests() {
  console.log("KDP margins + book plan");
  eq("gutter 24-150", kdp.gutterFor(150), 0.375);
  eq("gutter 151-300", kdp.gutterFor(151), 0.5);
  eq("gutter 301-500", kdp.gutterFor(500), 0.625);
  eq("gutter 501-700", kdp.gutterFor(700), 0.75);
  eq("gutter 701-828", kdp.gutterFor(828), 0.875);

  const p50 = book.planBook({ trim: "6x9", count: 50, includeSolutions: true });
  eq("50 puzzles: totals", p50.totalPages, 2 + 50 + 13);
  eq("50 puzzles: gutter", p50.margins.inside, 0.375);
  eq("50 puzzles: no padding", p50.padPages, 0);

  const p200 = book.planBook({ trim: "8.5x11", count: 200, includeSolutions: true });
  eq("200 puzzles: totals", p200.totalPages, 2 + 200 + 50);
  eq("200 puzzles: gutter bumps to 0.5", p200.margins.inside, 0.5);

  const p10 = book.planBook({ trim: "6x9", count: 10, includeSolutions: false });
  eq("10 puzzles no solutions: padded to KDP minimum", p10.totalPages, 24);
  eq("10 puzzles no solutions: pad pages", p10.padPages, 24 - 12);

  eq("ramp: first third easy", book.difficultyFor(0, 30, "ramp"), "easy");
  eq("ramp: middle third medium", book.difficultyFor(15, 30, "ramp"), "medium");
  eq("ramp: last third hard", book.difficultyFor(29, 30, "ramp"), "hard");
  eq("fixed difficulty passthrough", book.difficultyFor(5, 30, "hard"), "hard");

  let threw = false;
  try { book.planBook({ trim: "6x9", count: 5, includeSolutions: true }); } catch (e) { threw = true; }
  check("count below minimum rejected", threw);
}

// ---- book generation determinism -------------------------------------------

function bookTests() {
  console.log("Book generation");
  const settings = {
    type: "wordsearch", theme: "mix", trim: "6x9", count: 12,
    difficulty: "ramp", title: "Test Book", pageNumbers: true,
    includeSolutions: true, seed: "BOOK-SEED",
  };
  const b1 = book.generateBook(settings);
  const b2 = book.generateBook(settings);
  eq("deterministic book", JSON.stringify(b1), JSON.stringify(b2));
  eq("puzzle count", b1.puzzles.length, 12);
  check("mix cycles themes", b1.puzzles[0].title.indexOf("Animals") === 0 && b1.puzzles[1].title.indexOf("Food") === 0);
}

async function asyncBookTests() {
  console.log("Async book generation parity");
  const settings = {
    type: "sudoku", trim: "8.5x11", count: 10, difficulty: "ramp",
    title: "Async Parity", pageNumbers: false, includeSolutions: true, seed: "ASYNC-1",
  };
  const sync = book.generateBook(settings);
  const async_ = await book.generateBookAsync(settings);
  eq("async output identical to sync", JSON.stringify(async_), JSON.stringify(sync));
}

// ---- PDF --------------------------------------------------------------------

async function pdfTests() {
  console.log("PDF output");
  const fonts = {
    regular: fs.readFileSync(path.join(ROOT, "vendor/fonts/LiberationSans-Regular.ttf")),
    bold: fs.readFileSync(path.join(ROOT, "vendor/fonts/LiberationSans-Bold.ttf")),
    mono: fs.readFileSync(path.join(ROOT, "vendor/fonts/LiberationMono-Bold.ttf")),
  };

  // word search book, 6x9: 2 + 10 + 3 = 15 content pages -> padded to 24
  const wsBook = book.generateBook({
    type: "wordsearch", theme: "animals", trim: "6x9", count: 10,
    difficulty: "ramp", title: "Animal Word Search", pageNumbers: true,
    includeSolutions: true, seed: "PDF-WS",
  });
  const wsBytes = await pdfgen.buildBookPdf({ PDFLib, fontkit, fonts, book: wsBook });
  const wsDoc = await PDFLib.PDFDocument.load(wsBytes);
  eq("ws book: page count matches plan", wsDoc.getPageCount(), wsBook.plan.totalPages);
  eq("ws book: padded to KDP minimum", wsDoc.getPageCount(), 24);
  const wsSize = wsDoc.getPage(0).getSize();
  eq("ws book: 6x9 width in points", wsSize.width, 432);
  eq("ws book: 6x9 height in points", wsSize.height, 648);
  const wsRaw = Buffer.from(wsBytes).toString("latin1");
  check("ws book: TrueType fonts embedded (FontFile2)", wsRaw.indexOf("FontFile2") !== -1);

  // sudoku book, 8.5x11
  const suBook = book.generateBook({
    type: "sudoku", trim: "8.5x11", count: 10,
    difficulty: "medium", title: "Sudoku Test", pageNumbers: true,
    includeSolutions: true, seed: "PDF-SU",
  });
  const suBytes = await pdfgen.buildBookPdf({ PDFLib, fontkit, fonts, book: suBook });
  const suDoc = await PDFLib.PDFDocument.load(suBytes);
  eq("sudoku book: page count matches plan", suDoc.getPageCount(), suBook.plan.totalPages);
  const suSize = suDoc.getPage(0).getSize();
  eq("sudoku book: 8.5x11 width in points", suSize.width, 612);
  eq("sudoku book: 8.5x11 height in points", suSize.height, 792);

  // preview limit
  const prevBytes = await pdfgen.buildBookPdf({ PDFLib, fontkit, fonts, book: wsBook, maxPages: 5 });
  const prevDoc = await PDFLib.PDFDocument.load(prevBytes);
  eq("preview: exactly 5 pages", prevDoc.getPageCount(), 5);

  // determinism of the full book content feeding the PDF
  const again = book.generateBook(wsBook.settings);
  eq("pdf input deterministic", JSON.stringify(again), JSON.stringify(wsBook));
}

// ---- run --------------------------------------------------------------------

(async () => {
  const t0 = Date.now();
  rngTests();
  wordlistTests();
  wordsearchTests();
  sudokuTests();
  planTests();
  bookTests();
  await asyncBookTests();
  await pdfTests();
  const ms = Date.now() - t0;
  console.log("");
  console.log(passed + " passed, " + failed + " failed (" + ms + " ms)");
  process.exit(failed === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
