/*
 * PuzzlePress — sudoku generator with guaranteed-unique solutions.
 *
 * 1. Build a full solved grid via randomized backtracking.
 * 2. Remove clues one by one in rng order; a removal is kept only if the
 *    puzzle still has exactly one solution (bitmask backtracking counter
 *    with a most-constrained-cell heuristic, early exit at 2 solutions).
 * 3. Stop at the difficulty's clue target or when nothing more can go.
 *
 * Grids are arrays of 81 ints, 0 = empty. Deterministic given the rng.
 *
 * Difficulty = clue count target: easy 40, medium 32, hard 26.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.PP = root.PP || {}; Object.assign(root.PP, factory()); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SUDOKU_CLUES = { easy: 40, medium: 32, hard: 26 };

  function boxIndex(cell) {
    return Math.floor(Math.floor(cell / 9) / 3) * 3 + Math.floor((cell % 9) / 3);
  }

  /** Randomized backtracking fill of an empty grid. Returns array(81) 1–9. */
  function generateSolvedGrid(rng) {
    const grid = new Array(81).fill(0);
    const rows = new Array(9).fill(0), cols = new Array(9).fill(0), boxes = new Array(9).fill(0);
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];

    function fill(cell) {
      if (cell === 81) return true;
      const r = Math.floor(cell / 9), c = cell % 9, b = boxIndex(cell);
      const order = rng.shuffle(digits);
      for (let i = 0; i < 9; i++) {
        const d = order[i], bit = 1 << d;
        if ((rows[r] & bit) || (cols[c] & bit) || (boxes[b] & bit)) continue;
        grid[cell] = d; rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
        if (fill(cell + 1)) return true;
        grid[cell] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
      }
      return false;
    }
    fill(0);
    return grid;
  }

  /**
   * Count solutions of a puzzle (array(81), 0 = empty), stopping at `limit`.
   * Most-constrained-cell heuristic keeps this fast even for sparse grids.
   */
  function countSolutions(puzzle, limit) {
    limit = limit || 2;
    const rows = new Array(9).fill(0), cols = new Array(9).fill(0), boxes = new Array(9).fill(0);
    const empties = [];
    for (let cell = 0; cell < 81; cell++) {
      const d = puzzle[cell];
      const r = Math.floor(cell / 9), c = cell % 9, b = boxIndex(cell);
      if (d === 0) { empties.push(cell); continue; }
      const bit = 1 << d;
      if ((rows[r] & bit) || (cols[c] & bit) || (boxes[b] & bit)) return 0; // invalid givens
      rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
    }

    let count = 0;
    function search(remaining) {
      if (count >= limit) return;
      if (remaining.length === 0) { count++; return; }
      // pick the cell with fewest candidates
      let bestIdx = -1, bestMask = 0, bestN = 10;
      for (let i = 0; i < remaining.length; i++) {
        const cell = remaining[i];
        const r = Math.floor(cell / 9), c = cell % 9, b = boxIndex(cell);
        const used = rows[r] | cols[c] | boxes[b];
        let mask = 0, n = 0;
        for (let d = 1; d <= 9; d++) if (!(used & (1 << d))) { mask |= 1 << d; n++; }
        if (n === 0) return; // dead end
        if (n < bestN) { bestN = n; bestIdx = i; bestMask = mask; if (n === 1) break; }
      }
      const cell = remaining[bestIdx];
      const rest = remaining.slice(0, bestIdx).concat(remaining.slice(bestIdx + 1));
      const r = Math.floor(cell / 9), c = cell % 9, b = boxIndex(cell);
      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        if (!(bestMask & bit)) continue;
        rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
        search(rest);
        rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
        if (count >= limit) return;
      }
    }
    search(empties);
    return count;
  }

  /**
   * Generate one sudoku puzzle.
   * opts: { rng, difficulty }
   * Returns { puzzle, solution (arrays of 81), clues, difficulty }.
   */
  function generateSudoku(opts) {
    const rng = opts.rng;
    const target = SUDOKU_CLUES[opts.difficulty];
    if (!target) throw new Error("Unknown difficulty: " + opts.difficulty);

    const solution = generateSolvedGrid(rng);
    const puzzle = solution.slice();
    let clues = 81;

    const order = rng.shuffle(Array.from({ length: 81 }, function (_, i) { return i; }));
    for (let i = 0; i < order.length && clues > target; i++) {
      const cell = order[i];
      const saved = puzzle[cell];
      puzzle[cell] = 0;
      if (countSolutions(puzzle, 2) === 1) clues--;
      else puzzle[cell] = saved; // removal breaks uniqueness — put it back
    }

    return { puzzle: puzzle, solution: solution, clues: clues, difficulty: opts.difficulty };
  }

  /** True if grid (array(81), digits 1–9) is a valid complete sudoku. */
  function validateSolution(grid) {
    if (grid.length !== 81) return false;
    for (let unit = 0; unit < 9; unit++) {
      let rowMask = 0, colMask = 0, boxMask = 0;
      for (let i = 0; i < 9; i++) {
        const rv = grid[unit * 9 + i];
        const cv = grid[i * 9 + unit];
        const bv = grid[(Math.floor(unit / 3) * 3 + Math.floor(i / 3)) * 9 + (unit % 3) * 3 + (i % 3)];
        if (rv < 1 || rv > 9) return false;
        rowMask |= 1 << rv; colMask |= 1 << cv; boxMask |= 1 << bv;
      }
      if (rowMask !== 0x3fe || colMask !== 0x3fe || boxMask !== 0x3fe) return false;
    }
    return true;
  }

  return {
    SUDOKU_CLUES: SUDOKU_CLUES,
    generateSolvedGrid: generateSolvedGrid,
    countSolutions: countSolutions,
    generateSudoku: generateSudoku,
    validateSolution: validateSolution,
  };
});
