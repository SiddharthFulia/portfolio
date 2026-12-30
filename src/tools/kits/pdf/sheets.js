// The pages of a PDF on other paper: several on one sheet, a booklet to fold, a
// poster of many sheets, another size, more margin.
import { baseName } from "../../parts/files.js";
import { openPdf, savePdf } from "../../parts/pdf.js";
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { count, small } from "./marks.js";
import { frameOf, painter, reseat, uprightPage } from "./paint.js";
import { MM, paperChoice, paperSize } from "./papers.js";

const PDF = { kind: "files", saving: false, accept: ".pdf,application/pdf", many: true, each: true, auto: small, title: "Drop a PDF here" };
const fresh = async () => (await import("@cantoo/pdf-lib")).PDFDocument.create({ updateMetadata: false });
const sheets = (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "sheet" : "sheets"}`;

/** Every page as a drawing in a new document. */
async function drawings(file) {
  const doc = await openPdf(file), out = await fresh(), list = [];
  for (const p of doc.getPages()) list.push(await uprightPage(out, p));
  if (doc.getTitle()) out.setTitle(doc.getTitle());
  return { out, list, ink: await painter(out) };
}
/** Puts a drawing into a box, as large as it fits, in the middle. */
function fit(s, u, x, y, w, h, frame) {
  const k = Math.min(w / u.W, h / u.H), left = x + (w - u.W * k) / 2, low = y + (h - u.H * k) / 2;
  if (u.ref) s.form(u.ref, left, low, k);
  if (frame) s.rect(left, low, u.W * k, u.H * k, { stroke: "#999999", width: 0.5 });
}

const GRIDS = { 2: [1, 2], 4: [2, 2], 6: [2, 3], 8: [2, 4], 9: [3, 3], 16: [4, 4] };
export const pagesPerSheet = {
  ...PDF, large: true, verb: "Arrange",
  fields: [
    { id: "per", label: "Pages on each sheet", type: "choice", options: Object.keys(GRIDS).map((k) => [k, k]), default: "4" }, paperChoice(),
    { id: "gap", label: "Space between them", type: "slider", min: 0, max: 20, default: 5, unit: " mm" },
    { id: "order", label: "Order", type: "choice", options: [["rows", "Line by line"], ["columns", "Column by column"]] },
    { id: "frame", label: "A thin frame around each page", type: "switch", default: true },
  ],
  async run(file, { per, paper, gap, order, frame }) {
    const { out, list, ink } = await drawings(file), g = gap * MM, n = Number(per);
    // the sheet lies the way that makes the pages largest
    const best = [false, true].flatMap((wide) => [GRIDS[per], [...GRIDS[per]].reverse()].map(([cols, rows]) => { const [W, H] = paperSize(paper, wide), w = (W - g * (cols + 1)) / cols, h = (H - g * (rows + 1)) / rows; return { cols, rows, W, H, w, h, k: Math.min(w / list[0].W, h / list[0].H) }; })).sort((a, b) => b.k - a.k)[0];
    if (best.w < 20 || best.h < 20) problem("There is no room left for the pages. Choose less space between them.");
    for (let from = 0; from < list.length; from += n) {
      const s = ink.sheet(out.addPage([best.W, best.H]));
      list.slice(from, from + n).forEach((u, i) => { const [c, r] = order === "rows" ? [i % best.cols, Math.floor(i / best.cols)] : [Math.floor(i / best.rows), i % best.rows]; fit(s, u, g + c * (best.w + g), best.H - (r + 1) * (best.h + g), best.w, best.h, frame); });
      s.end();
    }
    return { blob: await savePdf(out), name: `${baseName(file.name)}-${n}-per-sheet.pdf`, note: `${count(list.length)} on ${sheets(out.getPageCount())}` };
  },
};

/** Which page lies where: [left, right] of each side, front and back in turn. null is an empty one. */
export function booklet(n, perBundle = 0, rtl = false) {
  const sides = [], size = perBundle ? perBundle * 4 : Math.ceil(n / 4) * 4;
  for (let from = 0; from < n; from += size) {
    const all = perBundle ? Math.min(size, Math.ceil((n - from) / 4) * 4) : size, at = (i) => (from + i < n ? from + i : null);
    for (let i = 0; i < all / 4; i++) for (const [l, r] of [[at(all - 1 - 2 * i), at(2 * i)], [at(2 * i + 1), at(all - 2 - 2 * i)]]) sides.push(rtl ? [r, l] : [l, r]);
  }
  return sides;
}
export const bookletPdf = {
  ...PDF, large: true, verb: "Make the booklet",
  fields: [
    paperChoice(), { id: "bundle", label: "Fold", type: "choice", options: [["0", "All sheets together"], ["4", "Bundles of 4 sheets"], ["8", "Bundles of 8"]], hint: "Bundles are for thick books that get sewn or glued." , wide: true },
    { id: "margin", label: "Margin", type: "slider", min: 0, max: 20, default: 0, unit: " mm" }, { id: "rtl", label: "Read from right to left", type: "switch" },
  ],
  async run(file, { paper, bundle, margin, rtl }) {
    const { out, list, ink } = await drawings(file), [W, H] = paperSize(paper, true), m = margin * MM, sides = booklet(list.length, Number(bundle), rtl);
    if (list.length < 3) problem("a booklet needs at least 3 pages.");
    for (const side of sides) { const s = ink.sheet(out.addPage([W, H])); side.forEach((p, k) => p !== null && fit(s, list[p], (k * W) / 2 + m, m, W / 2 - 2 * m, H - 2 * m)); s.end(); }
    return { blob: await savePdf(out), name: `${baseName(file.name)}-booklet.pdf`, note: `${sheets(sides.length / 2)}. Print on both sides, turned over the short edge, then fold in the middle` };
  },
};

export const posterPdf = {
  ...PDF, many: false, each: false, verb: "Make the poster",
  fields: [
    { id: "page", label: "Page", type: "number", min: 1, default: "1" }, { id: "across", label: "Sheets side by side", type: "slider", min: 1, max: 8, default: 2 }, paperChoice(),
    { id: "lap", label: "Overlap for the glue", type: "slider", min: 0, max: 30, default: 10, unit: " mm" }, { id: "marks", label: "Lines to cut along and a number on each sheet", type: "switch", default: true },
  ],
  async run([file], { page, across, paper, lap, marks }) {
    const doc = await openPdf(file), no = num(page), out = await fresh(), ink = await painter(out), white = 6 * MM, over = lap * MM;
    if (!page.trim()) problem("Write the number of the page.");
    if (!Number.isInteger(no) || no < 1 || no > doc.getPageCount()) problem(`There is no page "${page}". This file has ${count(doc.getPageCount())}.`);
    const u = await uprightPage(out, doc.getPage(no - 1));
    if (!u.ref) problem("That page is empty.");
    // the sheets lie the way that needs fewer of them
    const tries = [false, true].map((wide) => { const [W, H] = paperSize(paper, wide), w = W - 2 * white, h = H - 2 * white, total = across * w - (across - 1) * over, k = total / u.W; return { W, H, w, h, k, rows: Math.max(1, Math.ceil((u.H * k - over) / (h - over) - 0.01)) }; });
    const { W, H, w, h, k, rows } = tries.sort((a, b) => a.rows / (a.w * a.k) - b.rows / (b.w * b.k))[0];
    if (rows * across > 100) problem(`That would be ${rows * across} sheets. Choose fewer side by side.`);
    for (let r = 0; r < rows; r++) for (let c = 0; c < across; c++) {
      const s = ink.sheet(out.addPage([W, H])), x = c * (w - over), top = r * (h - over);
      s.at(white, white, 0, () => { s.ops.push(ink.lib.rectangle(0, 0, w, h), ink.lib.clip(), ink.lib.endPath()); s.form(u.ref, -x, h - (u.H * k - top), k); });
      if (marks) {
        const thin = { stroke: "#888888", width: 0.4, dash: [4, 3] };
        if (c < across - 1) s.line(W - white - over, 0, W - white - over, H, thin);
        if (r < rows - 1) s.line(0, white + over, W, white + over, thin);
        s.text(`Row ${r + 1}, sheet ${c + 1}`, white, white * 0.35, { size: 7, color: "#666666" });
      }
      s.end();
    }
    const { posterView } = await import("./views.jsx"), view = posterView({ file, page: no - 1, cols: across, rows, w, h, over, W: u.W * k, H: u.H * k });
    return { blob: await savePdf(out), name: `${baseName(file.name)}-poster.pdf`, view, note: `${sheets(rows * across)}, together ${Math.round((u.W * k) / MM / 10)} × ${Math.round((u.H * k) / MM / 10)} cm. Print them at 100%` };
  },
};

export const resizePdf = {
  ...PDF, verb: "Resize",
  fields: [
    paperChoice([["own", "My own size"]]), { id: "w", label: "Width", type: "number", min: 1, default: "150", unit: "mm", when: (v) => v.paper === "own" }, { id: "h", label: "Height", type: "number", min: 1, default: "200", unit: "mm", when: (v) => v.paper === "own" },
    { id: "how", label: "The old page", type: "choice", options: [["fit", "Fits in"], ["fill", "Fills it"], ["keep", "Keeps its size"]], hint: "Fills it: what sticks out is cut off." },
    { id: "way", label: "Direction", type: "choice", options: [["same", "Like before"], ["tall", "Upright"], ["wide", "On its side"]], when: (v) => v.paper !== "own" },
  ],
  async run(file, v) {
    const doc = await openPdf(file), own = [num(v.w) * MM, num(v.h) * MM];
    if (v.paper === "own" && !own.every((n) => n >= 10 * MM && n <= 5000 * MM)) problem("Give a width and a height between 10 and 5,000 mm.");
    for (const page of doc.getPages()) {
      const { W, H } = frameOf(page), [w, h] = v.paper === "own" ? own : paperSize(v.paper, v.way === "wide" || (v.way === "same" && W > H));
      const k = v.how === "fit" ? Math.min(w / W, h / H) : v.how === "fill" ? Math.max(w / W, h / H) : 1;
      await reseat(page, [k, 0, 0, k, (w - W * k) / 2, (h - H * k) / 2], w, h);
    }
    const p = frameOf(doc.getPage(0));
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-resized.pdf`, note: `${count(doc.getPageCount())}, ${Math.round(p.W / MM)} × ${Math.round(p.H / MM)} mm` };
  },
};

export const marginsPdf = {
  ...PDF, verb: "Add the margin",
  fields: [
    { id: "mm", label: "White space on every side", type: "slider", min: 0, max: 60, default: 10, unit: " mm" },
    { id: "bind", label: "More at the binding", type: "slider", min: 0, max: 40, default: 0, unit: " mm", hint: "For punching holes or for a spine." },
    { id: "sides", label: "Printed on", type: "choice", options: [["one", "One side"], ["both", "Both sides"]], when: (v) => v.bind > 0 },
    { id: "how", label: "The paper", type: "choice", options: [["same", "Stays, the page shrinks"], ["grow", "Grows"]], wide: true },
  ],
  async run(file, { mm, bind, sides, how }) {
    if (!mm && !bind) problem("choose how much white space there should be.");
    const doc = await openPdf(file), m = mm * MM, b = bind * MM;
    for (const [i, page] of doc.getPages().entries()) {
      const { W, H } = frameOf(page), left = m + (sides === "both" && i % 2 ? 0 : b), right = m + (sides === "both" && i % 2 ? b : 0);
      if (how === "grow") { await reseat(page, [1, 0, 0, 1, left, m], W + left + right, H + 2 * m); continue; }
      const w = W - left - right, h = H - 2 * m, k = Math.min(w / W, h / H);
      if (k < 0.1) problem("there would be nothing left of the page. Choose less white space.");
      await reseat(page, [k, 0, 0, k, left + (w - W * k) / 2, m + (h - H * k) / 2], W, H);
    }
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-margin.pdf`, note: count(doc.getPageCount()) };
  },
};
