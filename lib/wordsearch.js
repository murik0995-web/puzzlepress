/*
 * PuzzlePress — word search generator.
 *
 * Deterministic: all randomness comes from the injected rng. For each word
 * we enumerate every legal placement (position × direction, overlaps allowed
 * when letters agree) and pick one at random; if some word cannot be placed
 * we retry the whole grid with a different word subset. With our grid sizes
 * and word counts this converges in 1–2 attempts.
 *
 * Difficulty presets:
 *   easy    12×12,  8 words, → and ↓ only
 *   medium  15×15, 12 words, adds diagonals (no reversed words)
 *   hard    17×17, 16 words, all 8 directions (reversed words appear)
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.PP = root.PP || {}; Object.assign(root.PP, factory()); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const WS_PRESETS = {
    easy:   { size: 12, wordCount: 8,  directions: [[0, 1], [1, 0]] },
    medium: { size: 15, wordCount: 12, directions: [[0, 1], [1, 0], [1, 1], [-1, 1]] },
    hard:   { size: 17, wordCount: 16, directions: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] },
  };

  const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  function legalPlacements(grid, size, word, directions) {
    const spots = [];
    for (let d = 0; d < directions.length; d++) {
      const dr = directions[d][0], dc = directions[d][1];
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          const endR = r + dr * (word.length - 1);
          const endC = c + dc * (word.length - 1);
          if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
          let ok = true;
          for (let i = 0; i < word.length; i++) {
            const cell = grid[r + dr * i][c + dc * i];
            if (cell !== null && cell !== word[i]) { ok = false; break; }
          }
          if (ok) spots.push({ row: r, col: c, dr: dr, dc: dc });
        }
      }
    }
    return spots;
  }

  /**
   * Generate one word search puzzle.
   * opts: { rng, words (uppercase pool), difficulty }
   * Returns { size, grid (size×size array of chars), words (sorted list shown
   * to the solver), placements: [{word,row,col,dr,dc}], difficulty }.
   */
  function generateWordSearch(opts) {
    const rng = opts.rng;
    const preset = WS_PRESETS[opts.difficulty];
    if (!preset) throw new Error("Unknown difficulty: " + opts.difficulty);
    const pool = opts.words.filter(function (w) { return w.length <= preset.size; });
    if (pool.length < preset.wordCount) throw new Error("Word pool too small");

    for (let attempt = 0; attempt < 50; attempt++) {
      const chosen = rng.shuffle(pool).slice(0, preset.wordCount)
        .sort(function (a, b) { return b.length - a.length; });
      const grid = [];
      for (let r = 0; r < preset.size; r++) grid.push(new Array(preset.size).fill(null));

      const placements = [];
      let failed = false;
      for (let i = 0; i < chosen.length; i++) {
        const spots = legalPlacements(grid, preset.size, chosen[i], preset.directions);
        if (spots.length === 0) { failed = true; break; }
        const spot = spots[rng.int(spots.length)];
        for (let k = 0; k < chosen[i].length; k++) {
          grid[spot.row + spot.dr * k][spot.col + spot.dc * k] = chosen[i][k];
        }
        placements.push({ word: chosen[i], row: spot.row, col: spot.col, dr: spot.dr, dc: spot.dc });
      }
      if (failed) continue;

      // Fill empty cells: mostly letters drawn from the placed words (makes the
      // grid less trivially scannable), with a uniform-alphabet fallback mix.
      const letterPool = chosen.join("");
      for (let r = 0; r < preset.size; r++) {
        for (let c = 0; c < preset.size; c++) {
          if (grid[r][c] === null) {
            grid[r][c] = rng.next() < 0.6
              ? letterPool[rng.int(letterPool.length)]
              : ALPHABET[rng.int(26)];
          }
        }
      }

      return {
        size: preset.size,
        grid: grid,
        words: chosen.slice().sort(),
        placements: placements,
        difficulty: opts.difficulty,
      };
    }
    throw new Error("Could not place all words after 50 attempts");
  }

  /**
   * Independent solver used by tests and sanity checks: scan all 8 directions
   * from every cell. Returns {row,col,dr,dc} of the first occurrence or null.
   */
  function findWord(grid, word) {
    const size = grid.length;
    const dirs = [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] !== word[0]) continue;
        for (let d = 0; d < dirs.length; d++) {
          const dr = dirs[d][0], dc = dirs[d][1];
          const endR = r + dr * (word.length - 1);
          const endC = c + dc * (word.length - 1);
          if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
          let ok = true;
          for (let i = 1; i < word.length; i++) {
            if (grid[r + dr * i][c + dc * i] !== word[i]) { ok = false; break; }
          }
          if (ok) return { row: r, col: c, dr: dr, dc: dc };
        }
      }
    }
    return null;
  }

  return { WS_PRESETS: WS_PRESETS, generateWordSearch: generateWordSearch, findWord: findWord };
});
