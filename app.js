/*
 * PuzzlePress browser app. All generation happens locally: lib/*.js builds
 * the puzzles deterministically from the seed, lib/pdfgen.js renders the
 * print-ready interior with the vendored pdf-lib + fontkit + Liberation
 * fonts. There is no upload endpoint anywhere in this file.
 */
"use strict";

const PREVIEW_PAGES = 5;
const PRICE_CENTS = 1900; // $19 per book after launch week
// Launch week: the full interior download is free while payments are wired up.
const LAUNCH_FREE = true;

const $ = (id) => document.getElementById(id);

let fontCache = null;
let lastBook = null; // { book, fullBytes|null }
let busy = false;

async function loadFonts() {
  if (fontCache) return fontCache;
  const load = async (name) => {
    const res = await fetch("vendor/fonts/" + name);
    if (!res.ok) throw new Error("Font failed to load: " + name);
    return new Uint8Array(await res.arrayBuffer());
  };
  fontCache = {
    regular: await load("LiberationSans-Regular.ttf"),
    bold: await load("LiberationSans-Bold.ttf"),
    mono: await load("LiberationMono-Bold.ttf"),
  };
  return fontCache;
}

// ---- form -------------------------------------------------------------------

function populateThemes() {
  const sel = $("f-theme");
  for (const key of PP.THEME_KEYS) {
    const opt = document.createElement("option");
    opt.value = key;
    opt.textContent = PP.WORD_LISTS[key].label;
    sel.appendChild(opt);
  }
  const mix = document.createElement("option");
  mix.value = "mix";
  mix.textContent = "Mix of all themes";
  sel.appendChild(mix);
}

function readSettings() {
  const type = $("f-type").value;
  return {
    type: type,
    theme: type === "wordsearch" ? $("f-theme").value : undefined,
    trim: $("f-trim").value,
    count: parseInt($("f-count").value, 10),
    difficulty: $("f-difficulty").value,
    title: $("f-title").value.trim() || "My Puzzle Book",
    pageNumbers: $("f-pagenums").checked,
    includeSolutions: $("f-solutions").checked,
    seed: $("f-seed").value.trim() || PP.randomSeed(),
  };
}

function syncTypeUI() {
  const isWs = $("f-type").value === "wordsearch";
  $("theme-row").style.display = isWs ? "" : "none";
}

function updatePlanPreview() {
  try {
    const s = readSettings();
    const plan = PP.planBook(s);
    $("plan-note").textContent =
      plan.totalPages + " pages · " + plan.trim.label + " · gutter " +
      plan.margins.inside + '" (KDP table)' +
      (plan.padPages > 0 ? " · padded to KDP 24-page minimum" : "");
  } catch (e) {
    $("plan-note").textContent = "";
  }
}

// ---- status -----------------------------------------------------------------

function setStatus(text) {
  $("status-text").textContent = text;
  $("status").classList.toggle("visible", !!text);
}

function showError(text) {
  $("error-text").textContent = text;
  $("error-box").classList.add("visible");
}

// ---- generate ---------------------------------------------------------------

async function generate() {
  if (busy) return;
  busy = true;
  $("btn-generate").disabled = true;
  $("error-box").classList.remove("visible");
  $("result").classList.remove("visible");
  lastBook = null;

  try {
    const settings = readSettings();
    $("f-seed").value = settings.seed;
    PP.planBook(settings); // validate early

    setStatus("Loading fonts…");
    const fonts = await loadFonts();

    const genLabel = settings.type === "wordsearch" ? "word search" : "sudoku";
    const bookData = await PP.generateBookAsync(settings, (done, total) => {
      if (done % 5 === 0 || done === total) {
        setStatus("Generating " + genLabel + " puzzles… " + done + " / " + total);
      }
    });

    setStatus("Rendering preview…");
    const previewBytes = await PP.buildBookPdf({
      PDFLib: window.PDFLib, fontkit: window.fontkit, fonts: fonts,
      book: bookData, maxPages: PREVIEW_PAGES,
    });

    lastBook = { book: bookData, fonts: fonts, previewBytes: previewBytes };
    renderResult(bookData, previewBytes);
    setStatus("");
  } catch (err) {
    console.error(err);
    setStatus("");
    showError(err && err.message ? err.message : String(err));
  } finally {
    busy = false;
    $("btn-generate").disabled = false;
  }
}

function renderResult(bookData, previewBytes) {
  const plan = bookData.plan;
  const s = bookData.settings;

  $("stat-pages").textContent = String(plan.totalPages);
  $("stat-trim").textContent = plan.trim.label;
  $("stat-gutter").textContent = plan.margins.inside + '"';
  $("stat-seed").textContent = s.seed;

  const blob = new Blob([previewBytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  $("preview-frame").src = url + "#toolbar=0&view=Fit";
  $("btn-preview-dl").onclick = () => downloadBytes(previewBytes, safeName(s.title) + "-preview.pdf");

  const note = $("price-note");
  if (LAUNCH_FREE) {
    $("btn-full").textContent = "Download full interior PDF — free this week";
    note.textContent =
      "Launch week: the full " + plan.totalPages + "-page interior is free. " +
      "After launch it is a $19 one-time purchase per book — no subscription, ever.";
  } else {
    $("btn-full").textContent = "Buy full interior PDF — $" + (PRICE_CENTS / 100).toFixed(0);
    note.textContent =
      "One-time purchase per generated book. The free preview above shows the first " +
      PREVIEW_PAGES + " pages of " + plan.totalPages + ".";
  }

  $("result").classList.add("visible");
  $("result").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function downloadFull() {
  if (!lastBook || busy) return;
  if (!LAUNCH_FREE) {
    $("modal-backdrop").classList.add("visible");
    return;
  }
  busy = true;
  $("btn-full").disabled = true;
  try {
    const plan = lastBook.book.plan;
    setStatus("Rendering all " + plan.totalPages + " pages…");
    const bytes = await PP.buildBookPdf({
      PDFLib: window.PDFLib, fontkit: window.fontkit, fonts: lastBook.fonts,
      book: lastBook.book,
      onProgress: async (done, total) => {
        if (done % 10 === 0 || done === total) {
          setStatus("Rendering page " + done + " / " + total + "…");
          await new Promise((r) => setTimeout(r, 0));
        }
      },
    });
    setStatus("");
    downloadBytes(bytes, safeName(lastBook.book.settings.title) + "-interior.pdf");
  } catch (err) {
    console.error(err);
    setStatus("");
    showError(err && err.message ? err.message : String(err));
  } finally {
    busy = false;
    $("btn-full").disabled = false;
  }
}

function safeName(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "puzzle-book";
}

function downloadBytes(bytes, name) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---- wire up ----------------------------------------------------------------

populateThemes();
$("f-seed").value = PP.randomSeed();
syncTypeUI();
updatePlanPreview();

$("f-type").addEventListener("change", () => { syncTypeUI(); updatePlanPreview(); });
for (const id of ["f-trim", "f-count", "f-difficulty", "f-solutions"]) {
  $(id).addEventListener("change", updatePlanPreview);
}
$("f-count").addEventListener("input", updatePlanPreview);
document.querySelectorAll("[data-count]").forEach((btn) => {
  btn.addEventListener("click", () => { $("f-count").value = btn.dataset.count; updatePlanPreview(); });
});
$("btn-reseed").addEventListener("click", () => { $("f-seed").value = PP.randomSeed(); });
$("btn-generate").addEventListener("click", generate);
$("btn-full").addEventListener("click", downloadFull);
$("modal-close").addEventListener("click", () => $("modal-backdrop").classList.remove("visible"));
$("modal-backdrop").addEventListener("click", (e) => {
  if (e.target === $("modal-backdrop")) $("modal-backdrop").classList.remove("visible");
});
