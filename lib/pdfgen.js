/*
 * PuzzlePress — print-ready PDF interior builder.
 *
 * Runs in the browser and in node (tests) with the same code path:
 * pdf-lib + fontkit are injected, font bytes are injected (Liberation
 * fonts, SIL OFL — vendored in vendor/fonts/ and embedded/subset into
 * the PDF, as KDP requires all fonts embedded).
 *
 * KDP compliance targeted here:
 *   - exact trim page size (6×9 / 8.5×11), no bleed (text-only interior)
 *   - mirrored margins: gutter (inside) sized by total page count per the
 *     KDP table in lib/kdp.js; odd PDF pages are recto (gutter on left)
 *   - all fonts embedded & subset
 *   - >= 24 pages (planner pads with blanks)
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.PP = root.PP || {}; Object.assign(root.PP, factory()); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const PT = 72; // points per inch

  function contentRect(plan, pageNo /* 1-based */) {
    const m = plan.margins;
    const W = plan.trim.w * PT, H = plan.trim.h * PT;
    const recto = pageNo % 2 === 1; // page 1 is a right-hand page
    const left = (recto ? m.inside : m.outside) * PT;
    const right = (recto ? m.outside : m.inside) * PT;
    return { x: left, y: m.bottom * PT, w: W - left - right, h: H - (m.top + m.bottom) * PT, pageW: W, pageH: H };
  }

  function centerText(page, font, text, size, cx, y, color) {
    const w = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: cx - w / 2, y: y, size: size, font: font, color: color });
  }

  function wrapText(font, text, size, maxWidth) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = "";
    for (const word of words) {
      const probe = line ? line + " " + word : word;
      if (font.widthOfTextAtSize(probe, size) <= maxWidth || !line) line = probe;
      else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
    return lines;
  }

  function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ---- word search rendering ------------------------------------------------

  function drawWsGrid(page, fonts, ws, x, y, gridSize, opts) {
    const rgb = opts.rgb;
    const n = ws.size;
    const cell = gridSize / n;
    const light = rgb(0.72, 0.72, 0.72);
    const dark = rgb(0.1, 0.1, 0.1);

    if (opts.highlights) {
      const hl = rgb(0.85, 0.85, 0.85);
      for (const p of ws.placements) {
        for (let k = 0; k < p.word.length; k++) {
          const r = p.row + p.dr * k, c = p.col + p.dc * k;
          page.drawRectangle({
            x: x + c * cell, y: y + gridSize - (r + 1) * cell,
            width: cell, height: cell, color: hl,
          });
        }
      }
    }

    for (let i = 0; i <= n; i++) {
      const off = i * cell;
      page.drawLine({ start: { x: x, y: y + off }, end: { x: x + gridSize, y: y + off }, thickness: 0.5, color: light });
      page.drawLine({ start: { x: x + off, y: y }, end: { x: x + off, y: y + gridSize }, thickness: 0.5, color: light });
    }

    const fSize = cell * 0.58;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const ch = ws.grid[r][c];
        const w = fonts.mono.widthOfTextAtSize(ch, fSize);
        page.drawText(ch, {
          x: x + c * cell + (cell - w) / 2,
          y: y + gridSize - (r + 1) * cell + cell / 2 - fSize * 0.36,
          size: fSize, font: fonts.mono, color: dark,
        });
      }
    }
  }

  function drawWsPage(page, fonts, plan, puzzle, pageNo, rgb) {
    const rect = contentRect(plan, pageNo);
    const cx = rect.x + rect.w / 2;
    const ink = rgb(0.06, 0.06, 0.06);
    const mut = rgb(0.42, 0.42, 0.42);

    let cursorY = rect.y + rect.h - 18;
    centerText(page, fonts.bold, puzzle.title, 16, cx, cursorY, ink);
    cursorY -= 15;
    centerText(page, fonts.regular, capitalize(puzzle.difficulty) + " · find all " + puzzle.data.words.length + " words", 9.5, cx, cursorY, mut);
    cursorY -= 16;

    const listCols = rect.w > 380 ? 4 : 3;
    const listRows = Math.ceil(puzzle.data.words.length / listCols);
    const listLine = 15;
    const listH = listRows * listLine + 14;

    const gridSize = Math.min(rect.w, cursorY - rect.y - listH - 8);
    const gx = rect.x + (rect.w - gridSize) / 2;
    const gy = cursorY - gridSize;
    drawWsGrid(page, fonts, puzzle.data, gx, gy, gridSize, { rgb: rgb });

    // word list, column-major so alphabetical order reads down each column
    const colW = rect.w / listCols;
    const listTop = gy - 24;
    for (let i = 0; i < puzzle.data.words.length; i++) {
      const col = Math.floor(i / listRows), row = i % listRows;
      const word = puzzle.data.words[i];
      const wWidth = fonts.regular.widthOfTextAtSize(word, 10.5);
      page.drawText(word, {
        x: rect.x + col * colW + (colW - wWidth) / 2,
        y: listTop - row * listLine,
        size: 10.5, font: fonts.regular, color: ink,
      });
    }
  }

  // ---- sudoku rendering -----------------------------------------------------

  function drawSudokuGrid(page, fonts, data, x, y, gridSize, opts) {
    const rgb = opts.rgb;
    const cell = gridSize / 9;
    const dark = rgb(0.1, 0.1, 0.1);
    const grid = opts.solved ? data.solution : data.puzzle;

    for (let i = 0; i <= 9; i++) {
      const off = i * cell;
      const thick = i % 3 === 0 ? Math.max(1.4, gridSize / 240) : 0.6;
      const color = i % 3 === 0 ? dark : rgb(0.55, 0.55, 0.55);
      page.drawLine({ start: { x: x, y: y + off }, end: { x: x + gridSize, y: y + off }, thickness: thick, color: color });
      page.drawLine({ start: { x: x + off, y: y }, end: { x: x + off, y: y + gridSize }, thickness: thick, color: color });
    }

    const fSize = cell * 0.56;
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const d = grid[r * 9 + c];
        if (d === 0) continue;
        const isGiven = data.puzzle[r * 9 + c] !== 0;
        const font = isGiven ? fonts.bold : fonts.regular;
        const s = String(d);
        const w = font.widthOfTextAtSize(s, fSize);
        page.drawText(s, {
          x: x + c * cell + (cell - w) / 2,
          y: y + gridSize - (r + 1) * cell + cell / 2 - fSize * 0.36,
          size: fSize, font: font, color: dark,
        });
      }
    }
  }

  function drawSudokuPage(page, fonts, plan, puzzle, pageNo, rgb) {
    const rect = contentRect(plan, pageNo);
    const cx = rect.x + rect.w / 2;
    const ink = rgb(0.06, 0.06, 0.06);
    const mut = rgb(0.42, 0.42, 0.42);

    let cursorY = rect.y + rect.h - 18;
    centerText(page, fonts.bold, puzzle.title, 16, cx, cursorY, ink);
    cursorY -= 15;
    centerText(page, fonts.regular, capitalize(puzzle.difficulty) + " · " + puzzle.data.clues + " clues", 9.5, cx, cursorY, mut);
    cursorY -= 22;

    const gridSize = Math.min(rect.w * 0.94, cursorY - rect.y - 16);
    const gx = rect.x + (rect.w - gridSize) / 2;
    const gy = cursorY - gridSize;
    drawSudokuGrid(page, fonts, puzzle.data, gx, gy, gridSize, { rgb: rgb, solved: false });
  }

  // ---- solutions ------------------------------------------------------------

  function drawSolutionsPage(page, fonts, plan, group, pageNo, rgb, isFirst) {
    const rect = contentRect(plan, pageNo);
    const cx = rect.x + rect.w / 2;
    const ink = rgb(0.06, 0.06, 0.06);

    let topY = rect.y + rect.h - 18;
    if (isFirst) {
      centerText(page, fonts.bold, "Solutions", 18, cx, topY, ink);
      topY -= 14;
    }

    const cellW = rect.w / 2;
    const cellH = (topY - rect.y) / 2;
    for (let i = 0; i < group.length; i++) {
      const col = i % 2, row = Math.floor(i / 2);
      const boxX = rect.x + col * cellW;
      const boxTop = topY - row * cellH;
      const puzzle = group[i];

      const capY = boxTop - 14;
      centerText(page, fonts.bold, puzzle.title, 9.5, boxX + cellW / 2, capY, ink);

      const gridSize = Math.min(cellW - 24, cellH - 34);
      const gx = boxX + (cellW - gridSize) / 2;
      const gy = capY - 8 - gridSize;
      if (puzzle.type === "wordsearch") {
        drawWsGrid(page, fonts, puzzle.data, gx, gy, gridSize, { rgb: rgb, highlights: true });
      } else {
        drawSudokuGrid(page, fonts, puzzle.data, gx, gy, gridSize, { rgb: rgb, solved: true });
      }
    }
  }

  // ---- front matter ---------------------------------------------------------

  function drawTitlePage(page, fonts, plan, settings, rgb) {
    const rect = contentRect(plan, 1);
    const cx = rect.x + rect.w / 2;
    const ink = rgb(0.06, 0.06, 0.06);
    const mut = rgb(0.42, 0.42, 0.42);

    const lines = wrapText(fonts.bold, settings.title, 30, rect.w * 0.9);
    let y = rect.y + rect.h * 0.62;
    for (const line of lines) {
      centerText(page, fonts.bold, line, 30, cx, y, ink);
      y -= 38;
    }
    y -= 6;
    const typeLabel = settings.type === "wordsearch" ? "Word Search Puzzles" : "Sudoku Puzzles";
    centerText(page, fonts.regular, settings.count + " " + typeLabel, 15, cx, y, mut);
    y -= 22;
    const diffLabel = settings.difficulty === "ramp" ? "Easy to Hard" : capitalize(settings.difficulty);
    centerText(page, fonts.regular, "Difficulty: " + diffLabel + " · Solutions included", 11, cx, y, mut);
  }

  function drawAboutPage(page, fonts, plan, settings, rgb) {
    const rect = contentRect(plan, 2);
    const cx = rect.x + rect.w / 2;
    const mut = rgb(0.42, 0.42, 0.42);
    const paras = [
      "This interior was generated with PuzzlePress.",
      "Generation seed: " + settings.seed,
      "The same seed and settings always reproduce this exact book.",
    ];
    let y = rect.y + 60;
    for (let i = paras.length - 1; i >= 0; i--) {
      centerText(page, fonts.regular, paras[i], 8.5, cx, y, mut);
      y += 13;
    }
  }

  // ---- main entry -----------------------------------------------------------

  /**
   * Build the interior PDF.
   * opts: {
   *   PDFLib, fontkit,                          // injected libraries
   *   fonts: { regular, bold, mono },           // TTF bytes
   *   book: { settings, plan, puzzles },        // from generateBook()
   *   maxPages,                                 // optional preview cut-off
   *   onProgress(pageIndex, totalPages),        // optional callback
   * }
   * Returns Promise<Uint8Array>.
   */
  async function buildBookPdf(opts) {
    const PDFLib = opts.PDFLib;
    const rgb = PDFLib.rgb;
    const settings = opts.book.settings;
    const plan = opts.book.plan;
    const puzzles = opts.book.puzzles;

    const doc = await PDFLib.PDFDocument.create();
    doc.registerFontkit(opts.fontkit);
    doc.setTitle(settings.title);
    doc.setProducer("PuzzlePress");
    doc.setCreator("PuzzlePress");

    const fonts = {
      regular: await doc.embedFont(opts.fonts.regular, { subset: true }),
      bold: await doc.embedFont(opts.fonts.bold, { subset: true }),
      mono: await doc.embedFont(opts.fonts.mono, { subset: true }),
    };

    // Logical page list: [{kind, ...}] in book order.
    const pageDefs = [];
    pageDefs.push({ kind: "title" });
    pageDefs.push({ kind: "about" });
    for (const puzzle of puzzles) pageDefs.push({ kind: "puzzle", puzzle: puzzle });
    if (plan.solutionPages > 0) {
      for (let i = 0; i < puzzles.length; i += plan.solutionsPerPage) {
        pageDefs.push({ kind: "solutions", group: puzzles.slice(i, i + plan.solutionsPerPage), first: i === 0 });
      }
    }
    for (let i = 0; i < plan.padPages; i++) pageDefs.push({ kind: "blank" });

    if (pageDefs.length !== plan.totalPages) {
      throw new Error("Page plan mismatch: " + pageDefs.length + " built vs " + plan.totalPages + " planned");
    }

    const limit = opts.maxPages ? Math.min(opts.maxPages, pageDefs.length) : pageDefs.length;
    const W = plan.trim.w * PT, H = plan.trim.h * PT;

    for (let p = 0; p < limit; p++) {
      const def = pageDefs[p];
      const pageNo = p + 1;
      const page = doc.addPage([W, H]);

      if (def.kind === "title") drawTitlePage(page, fonts, plan, settings, rgb);
      else if (def.kind === "about") drawAboutPage(page, fonts, plan, settings, rgb);
      else if (def.kind === "puzzle" && def.puzzle.type === "wordsearch") drawWsPage(page, fonts, plan, def.puzzle, pageNo, rgb);
      else if (def.kind === "puzzle") drawSudokuPage(page, fonts, plan, def.puzzle, pageNo, rgb);
      else if (def.kind === "solutions") drawSolutionsPage(page, fonts, plan, def.group, pageNo, rgb, def.first);
      // blank pages: nothing drawn

      if (settings.pageNumbers && (def.kind === "puzzle" || def.kind === "solutions")) {
        const rect = contentRect(plan, pageNo);
        centerText(page, fonts.regular, String(pageNo), 9, rect.x + rect.w / 2, plan.margins.bottom * PT * 0.45, rgb(0.42, 0.42, 0.42));
      }

      if (opts.onProgress) await opts.onProgress(p + 1, limit);
    }

    return doc.save({ useObjectStreams: false });
  }

  return { buildBookPdf: buildBookPdf, PT: PT };
});
