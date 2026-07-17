/*
 * PuzzlePress — Amazon KDP print specifications for paperback interiors.
 *
 * Margin table below is hardcoded from the official KDP help page
 * "Set trim size, bleed, and margins" (kdp.amazon.com, topic GVBQ3CMEQW3W2VL6),
 * checked on 2026-07-17:
 *
 *   Page count   | Inside (gutter) | Outside/top/bottom (no bleed)
 *   24–150       | 0.375"          | 0.25" minimum
 *   151–300      | 0.5"            | 0.25" minimum
 *   301–500      | 0.625"          | 0.25" minimum
 *   501–700      | 0.75"           | 0.25" minimum
 *   701–828      | 0.875"          | 0.25" minimum
 *
 * Puzzle books are text-only interiors, so we build WITHOUT bleed.
 * KDP's minimum paperback page count is 24; we pad shorter books with
 * blank pages. We use outside/top/bottom margins comfortably above the
 * 0.25" minimum for nicer typography.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.PP = root.PP || {}; Object.assign(root.PP, factory()); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const POINTS_PER_INCH = 72;

  const TRIM_SIZES = {
    "6x9":    { w: 6,   h: 9,  label: '6" × 9"' },
    "8.5x11": { w: 8.5, h: 11, label: '8.5" × 11"' },
  };

  const KDP_MIN_PAGES = 24;   // KDP paperback minimum page count
  const KDP_MAX_PAGES = 828;  // for black ink on white/cream paper

  /** Minimum inside (gutter) margin in inches for a given page count. */
  function gutterFor(pageCount) {
    if (pageCount <= 150) return 0.375;
    if (pageCount <= 300) return 0.5;
    if (pageCount <= 500) return 0.625;
    if (pageCount <= 700) return 0.75;
    return 0.875;
  }

  /**
   * Margins (inches) used by PuzzlePress for a given page count.
   * inside = exact KDP gutter minimum for that page count;
   * the others are above the 0.25" no-bleed minimum on purpose.
   */
  function marginsFor(pageCount) {
    return {
      inside: gutterFor(pageCount),
      outside: 0.5,
      top: 0.6,
      bottom: 0.6,
    };
  }

  return {
    POINTS_PER_INCH: POINTS_PER_INCH,
    TRIM_SIZES: TRIM_SIZES,
    KDP_MIN_PAGES: KDP_MIN_PAGES,
    KDP_MAX_PAGES: KDP_MAX_PAGES,
    gutterFor: gutterFor,
    marginsFor: marginsFor,
  };
});
