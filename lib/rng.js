/*
 * PuzzlePress — deterministic RNG.
 * xmur3 string hash seeding a mulberry32 stream. Same seed string in any
 * JS runtime (browser or node) yields the identical sequence, which is what
 * makes every generated book reproducible.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else { root.PP = root.PP || {}; Object.assign(root.PP, factory()); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function xmur3(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Create a deterministic RNG from a seed string. */
  function createRng(seed) {
    const next = mulberry32(xmur3(String(seed))());
    return {
      /** float in [0, 1) */
      next: next,
      /** integer in [0, n) */
      int: function (n) { return Math.floor(next() * n); },
      /** random element of arr */
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      /** new shuffled copy of arr (Fisher–Yates) */
      shuffle: function (arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          const t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
      },
    };
  }

  /** Random human-friendly seed like "MANGO-7241". */
  function randomSeed() {
    const words = ["MANGO", "TIGER", "RIVER", "MAPLE", "COMET", "PIXEL", "CORAL", "NORTH", "LEMON", "STORM", "EMBER", "OTTER", "PLUTO", "SALSA", "TANGO", "ZEBRA"];
    const w = words[Math.floor(Math.random() * words.length)];
    return w + "-" + String(1000 + Math.floor(Math.random() * 9000));
  }

  return { createRng: createRng, randomSeed: randomSeed };
});
