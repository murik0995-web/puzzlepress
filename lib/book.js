/*
 * PuzzlePress — book planner and assembler.
 *
 * planBook(settings)     → page arithmetic + KDP margins (pure, fast).
 * generateBook(settings) → plan + all puzzle data, fully deterministic
 *                          from settings.seed.
 *
 * settings = {
 *   type: "wordsearch" | "sudoku",
 *   theme: "<theme key>" | "mix",        (word search only)
 *   trim: "6x9" | "8.5x11",
 *   count: number of puzzles (10–200),
 *   difficulty: "easy" | "medium" | "hard" | "ramp",
 *   title: string,
 *   pageNumbers: bool,
 *   includeSolutions: bool,
 *   seed: string,
 * }
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./rng.js"),
      require("./kdp.js"),
      require("./wordlists.js"),
      require("./wordsearch.js"),
      require("./sudoku.js")
    );
  } else {
    root.PP = root.PP || {};
    Object.assign(root.PP, factory(root.PP, root.PP, root.PP, root.PP, root.PP));
  }
})(typeof self !== "undefined" ? self : this, function (rngLib, kdp, wordlists, wordsearch, sudoku) {
  "use strict";

  const SOLUTIONS_PER_PAGE = 4; // 2 × 2 thumbnails
  const FRONT_MATTER_PAGES = 2; // title page + about page
  const MIN_COUNT = 10;
  const MAX_COUNT = 200;

  /** Difficulty of puzzle i (0-based) of n under a setting ("ramp" = thirds). */
  function difficultyFor(i, n, setting) {
    if (setting !== "ramp") return setting;
    if (i < n / 3) return "easy";
    if (i < (2 * n) / 3) return "medium";
    return "hard";
  }

  /** Page arithmetic only — no puzzle generation. */
  function planBook(settings) {
    const trim = kdp.TRIM_SIZES[settings.trim];
    if (!trim) throw new Error("Unknown trim size: " + settings.trim);
    const count = settings.count;
    if (!Number.isInteger(count) || count < MIN_COUNT || count > MAX_COUNT) {
      throw new Error("Puzzle count must be an integer between " + MIN_COUNT + " and " + MAX_COUNT);
    }

    const solutionPages = settings.includeSolutions ? Math.ceil(count / SOLUTIONS_PER_PAGE) : 0;
    const contentPages = FRONT_MATTER_PAGES + count + solutionPages;
    // KDP paperbacks must have at least 24 pages — pad with blanks at the end.
    const totalPages = Math.max(kdp.KDP_MIN_PAGES, contentPages);
    const padPages = totalPages - contentPages;

    return {
      trimKey: settings.trim,
      trim: trim,
      frontMatterPages: FRONT_MATTER_PAGES,
      puzzlePages: count,
      solutionPages: solutionPages,
      padPages: padPages,
      totalPages: totalPages,
      margins: kdp.marginsFor(totalPages),
      solutionsPerPage: SOLUTIONS_PER_PAGE,
    };
  }

  /** Generate puzzle i (0-based) of a book. Deterministic per (seed, i). */
  function generatePuzzle(settings, i) {
    const difficulty = difficultyFor(i, settings.count, settings.difficulty);
    if (settings.type === "wordsearch") {
      const themeKey = settings.theme === "mix"
        ? wordlists.THEME_KEYS[i % wordlists.THEME_KEYS.length]
        : settings.theme;
      const list = wordlists.WORD_LISTS[themeKey];
      if (!list) throw new Error("Unknown theme: " + themeKey);
      const rng = rngLib.createRng(settings.seed + "|ws|" + i);
      const ws = wordsearch.generateWordSearch({ rng: rng, words: list.words, difficulty: difficulty });
      return { index: i, type: "wordsearch", title: list.label + " — Puzzle " + (i + 1), difficulty: difficulty, data: ws };
    }
    if (settings.type === "sudoku") {
      const rng = rngLib.createRng(settings.seed + "|su|" + i);
      const su = sudoku.generateSudoku({ rng: rng, difficulty: difficulty });
      return { index: i, type: "sudoku", title: "Puzzle " + (i + 1), difficulty: difficulty, data: su };
    }
    throw new Error("Unknown puzzle type: " + settings.type);
  }

  /** Generate every puzzle in the book. Deterministic from settings.seed. */
  function generateBook(settings) {
    const plan = planBook(settings);
    const puzzles = [];
    for (let i = 0; i < settings.count; i++) puzzles.push(generatePuzzle(settings, i));
    return { settings: settings, plan: plan, puzzles: puzzles };
  }

  /**
   * Async variant for the browser: yields to the event loop between puzzles
   * so the UI stays alive, reports progress. Identical output to generateBook.
   */
  async function generateBookAsync(settings, onProgress) {
    const plan = planBook(settings);
    const puzzles = [];
    for (let i = 0; i < settings.count; i++) {
      puzzles.push(generatePuzzle(settings, i));
      if (onProgress) onProgress(i + 1, settings.count);
      await new Promise(function (r) { setTimeout(r, 0); });
    }
    return { settings: settings, plan: plan, puzzles: puzzles };
  }

  return {
    SOLUTIONS_PER_PAGE: SOLUTIONS_PER_PAGE,
    FRONT_MATTER_PAGES: FRONT_MATTER_PAGES,
    MIN_COUNT: MIN_COUNT,
    MAX_COUNT: MAX_COUNT,
    difficultyFor: difficultyFor,
    planBook: planBook,
    generatePuzzle: generatePuzzle,
    generateBook: generateBook,
    generateBookAsync: generateBookAsync,
  };
});
