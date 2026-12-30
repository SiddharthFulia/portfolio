// Tools where some pages are chosen by tapping them: taking them out, deleting,
// turning, splitting.
import { baseName } from "../../parts/files";
import { openPdf, pagesOf, pagesText, savePdf } from "../../parts/pdf";
import { problem } from "../../problem";
import { pick, readOutline, sweep } from "./assemble";
import { picker } from "./PagePicker";

const PAGES = { id: "pages", label: "Pages", type: "text", placeholder: "1-3, 5, 8-", wide: true };
const PDF = { kind: "files", saving: false, accept: ".pdf,application/pdf", title: "Drop a PDF here" };
const count = (n) => `${n} ${n === 1 ? "page" : "pages"}`;

export const extractPdfPages = {
  ...PDF, verb: "Take them out",
  fields: [PAGES, { id: "each", label: "Every page as a file of its own", type: "switch" }],
  Stage: picker({ hint: globalThis.matchMedia?.("(hover: hover)").matches ? "Click the pages you want. With Shift you choose a whole row of them." : "Tap the pages you want.", look: (v, i, chosen) => ({ tone: chosen.has(i) ? "keep" : chosen.size ? "dim" : undefined }) }),
  async run([file], { pages, each }, { progress }) {
    const doc = await openPdf(file), list = pages.trim() ? pagesOf(pages, doc.getPageCount()) : problem("Tap the pages you want, or write them, for example 1-3, 5.");
    if (!each) return { blob: await savePdf(await pick(doc, list)), name: `${baseName(file.name)}-pages.pdf`, note: count(list.length) };
    const out = [];
    for (const [i, p] of list.entries()) { out.push({ blob: await savePdf(await pick(doc, [p])), name: `${baseName(file.name)}-page-${p + 1}.pdf` }); progress((i + 1) / list.length); }
    return out;
  },
};

export const deletePdfPages = {
  ...PDF, verb: "Delete them",
  fields: [PAGES],
  Stage: picker({ hint: "Tap the pages that should go.", look: (v, i, chosen) => ({ tone: chosen.has(i) ? "gone" : undefined }) }),
  async run([file], { pages }) {
    const doc = await openPdf(file), n = doc.getPageCount(), gone = new Set(pages.trim() ? pagesOf(pages, n) : problem("Tap the pages that should go, or write them, for example 2, 5-7."));
    const stay = [...Array(n).keys()].filter((i) => !gone.has(i));
    if (!stay.length) problem("That would delete every page. Leave at least one.");
    return { blob: await savePdf(await pick(doc, stay, { whole: true })), name: `${baseName(file.name)}-short.pdf`, note: `${count(stay.length)} left, ${gone.size} deleted` };
  },
};

const turned = ({ which, turn }, i, chosen) => ((which === "all" || (which === "odd" && i % 2 === 0) || (which === "even" && i % 2) || (which === "some" && chosen.has(i))) ? Number(turn) : 0);
export const rotatePdf = {
  ...PDF, verb: "Turn them",
  fields: [
    { id: "turn", label: "Turn", type: "choice", options: [["270", "Left"], ["90", "Right"], ["180", "Upside down"]], default: "90" },
    { id: "which", label: "Which pages", type: "choice", options: [["all", "All"], ["odd", "Odd"], ["even", "Even"], ["some", "Chosen"]] },
    { ...PAGES, when: (v) => v.which === "some" },
  ],
  Stage: picker({ quick: false, hint: "Tap pages to turn only those.", tap: { also: { which: "some" } }, look: (v, i, chosen) => ({ turn: turned(v, i, chosen), tone: v.which === "some" && chosen.has(i) ? "keep" : undefined }) }),
  async run([file], v) {
    const { degrees } = await import("@cantoo/pdf-lib"), doc = await openPdf(file), n = doc.getPageCount();
    const chosen = new Set(v.which === "some" ? (v.pages.trim() ? pagesOf(v.pages, n) : problem("Tap the pages to turn, or choose all of them.")) : []);
    let done = 0;
    doc.getPages().forEach((p, i) => { const by = turned(v, i, chosen); if (by) { p.setRotation(degrees((((Math.round(p.getRotation().angle / 90) * 90 + by) % 360) + 360) % 360)); done += 1; } });
    if (!done) problem("This file has only one page, and that is an odd one.");
    return { blob: await savePdf(await sweep(doc)), name: `${baseName(file.name)}-turned.pdf`, note: `${count(done)} turned` };
  },
};

// ── Splitting ──────────────────────────────────────────────────
/** The parts as lists of pages. */
function partsOf({ how, every, pages }, n) {
  const all = [...Array(n).keys()];
  if (how === "each") return all.map((i) => [i]);
  if (how === "sides") return [0, 1].map((k) => all.filter((i) => i % 2 === k));
  if (how === "every") { const k = Math.max(1, Math.round(every)); return Array.from({ length: Math.ceil(n / k) }, (_, i) => all.slice(i * k, i * k + k)); }
  return pages.replace(/\s*-\s*/g, "-").split(/[,;\n]+/).map((p) => p.trim()).filter(Boolean).map((p) => pagesOf(p, n));
}
/** Tapping a page makes it the first one of a part. */
function cutAt(v, i, n) {
  let parts = [];
  if (v.how === "ranges") try { parts = partsOf(v, n); } catch { parts = []; }
  const starts = new Set(parts.map((p) => Math.min(...p)));
  if (starts.has(i)) starts.delete(i); else starts.add(i);
  starts.add(0);
  const list = [...starts].sort((a, b) => a - b);
  return { how: "ranges", pages: list.map((s, k) => pagesText(Array.from({ length: (list[k + 1] ?? n) - s }, (_, j) => s + j))).join(", ") };
}
let shown = {}; // the parts of the last look, so that each page doesn't work them out again
const partOf = (v, i, n) => {
  const key = `${v.how}|${v.every}|${v.pages}|${n}`;
  if (shown.key !== key) { shown = { key, at: new Map() }; try { if (v.how !== "size" && v.how !== "chapters") partsOf(v, n).forEach((p, k) => p.forEach((q) => shown.at.set(q, k))); } catch { /* still being typed */ } }
  return shown.at.get(i);
};

export const splitPdf = {
  ...PDF, verb: "Split",
  fields: [
    { id: "how", label: "Into", type: "choice", wide: true, options: [["each", "Single pages"], ["every", "Parts of equal length"], ["ranges", "Parts I tap or write"], ["chapters", "Its chapters"], ["sides", "Odd and even pages"], ["size", "Files of a certain size"]] },
    { id: "every", label: "Pages in each part", type: "slider", min: 1, max: 50, default: 2, wide: true, when: (v) => v.how === "every" },
    { ...PAGES, label: "Parts, with commas between them", placeholder: "1-3, 4-6, 7-", when: (v) => v.how === "ranges", hint: "Or tap the page where a new part should start." },
    { id: "mb", label: "Each part at most", type: "slider", min: 1, max: 50, default: 5, unit: " MB", wide: true, when: (v) => v.how === "size" },
  ],
  Stage: picker({ hint: "Tap a page to start a new part there.", tap: { on: cutAt }, look: (v, i, chosen, n) => { const k = partOf(v, i, n); return k === undefined ? { tone: v.how === "ranges" ? "dim" : undefined } : { hue: k % 5, tag: v.how === "each" ? undefined : `Part ${k + 1}`, cut: i > 0 && !["each", "sides"].includes(v.how) && partOf(v, i - 1, n) !== k }; } }),
  async run([file], v, { progress, signal }) {
    const doc = await openPdf(file), n = doc.getPageCount(), base = baseName(file.name);
    if (n === 1 && v.how !== "size") problem("This PDF has only one page, there is nothing to split.");
    const save = async (list) => savePdf(await pick(doc, list));
    if (v.how === "size") return bySize(n, save, v.mb * 1e6, base, progress, signal);
    let parts, names;
    if (v.how === "chapters") {
      const marks = (await readOutline(doc)).filter((m) => m.page >= 0).sort((a, b) => a.page - b.page).filter((m, i, l) => !i || m.page !== l[i - 1].page);
      if (marks.length < 2) problem("This PDF has no bookmarks for its chapters. Tap the pages where the parts should start instead.");
      if (marks[0].page > 0) marks.unshift({ page: 0, title: "start" });
      parts = marks.map((m, i) => Array.from({ length: (marks[i + 1]?.page ?? n) - m.page }, (_, k) => m.page + k));
      names = marks.map((m, i) => `${String(i + 1).padStart(2, "0")}-${m.title.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").trim().slice(0, 60) || "part"}.pdf`);
    } else {
      parts = partsOf(v, n);
      if (!parts.length) problem("Write the parts, for example 1-3, 4-6, or tap the page where a new part should start.");
      names = v.how === "sides" ? [`${base}-odd.pdf`, `${base}-even.pdf`] : parts.map((p) => `${base}-${p.length === 1 ? `page-${p[0] + 1}` : `pages-${pagesText(p).replaceAll(", ", "_")}`}.pdf`);
    }
    if (parts.length > 500) problem(`That would be ${parts.length} files. Choose larger parts, 500 files are the most a browser handles well.`);
    const out = [];
    for (const [i, list] of parts.entries()) { if (signal.aborted) return null; out.push({ blob: await save(list), name: names[i], note: count(list.length) }); progress((i + 1) / parts.length); }
    return out;
  },
};
async function bySize(n, save, most, base, progress, signal) {
  const out = [];
  for (let from = 0; from < n;) {
    if (signal.aborted) return null;
    const make = (to) => save(Array.from({ length: to - from }, (_, k) => from + k));
    let best = await make(n), to = n;
    if (best.size > most) {
      let lo = from + 1, hi = n - 1;
      best = await make(lo); to = lo;
      while (best.size <= most && lo < hi) { const mid = Math.ceil((lo + hi) / 2), b = await make(mid); if (b.size <= most) { lo = mid; best = b; to = mid; } else hi = mid - 1; }
    }
    out.push({ blob: best, name: `${base}-part-${out.length + 1}.pdf`, note: `${to - from === 1 ? `Page ${to}` : `Pages ${from + 1}-${to}`}${best.size > most ? ", which alone is larger than that" : ""}` });
    from = to;
    progress(from / n);
  }
  return out;
}
