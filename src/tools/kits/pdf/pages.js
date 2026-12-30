// Whole pages of PDF files: joining, mixing, turning round, counting.
import { baseName } from "../../parts/files.js";
import { openPdf, savePdf } from "../../parts/pdf.js";
import { problem } from "../../problem.js";
import { assemble, pick } from "./assemble.js";
import { paperName } from "./papers.js";

const PDF = { kind: "files", saving: false, accept: ".pdf,application/pdf" };
const count = (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "page" : "pages"}`;

export const mergePdf = {
  ...PDF, many: true, order: true, least: 2, verb: "Merge",
  title: "Drop your PDFs here", short: "Add one more PDF to merge them.",
  fields: [
    { id: "marks", label: "A bookmark for each file", type: "switch", default: true },
    { id: "front", label: "Start each file on a new sheet", hint: "For printing on both sides: a file with an odd number of pages gets an empty one.", type: "switch" },
  ],
  async run(files, { marks, front }, { progress }) {
    const parts = [], chapters = [];
    for (const [i, f] of files.entries()) {
      const doc = await openPdf(f);
      if (front && parts.length % 2) { const { doc: last, at } = parts.at(-1), { width, height } = last.getPage(at).getSize(); parts.push({ size: [width, height] }); }
      doc.getPageIndices().forEach((at) => parts.push({ doc, at }));
      chapters.push([doc, baseName(f.name)]);
      progress((0.8 * (i + 1)) / files.length);
    }
    const out = await assemble(parts, { chapters: marks ? chapters : undefined });
    return { blob: await savePdf(out), name: "merged.pdf", note: count(parts.length) };
  },
};

export const reversePdf = {
  ...PDF, auto: true, many: true, each: true, title: "Drop a PDF here",
  async run(file) {
    const doc = await openPdf(file), list = doc.getPageIndices().reverse();
    if (list.length === 1) problem("one page looks the same from both ends.");
    return { blob: await savePdf(await pick(doc, list, { whole: true })), name: `${baseName(file.name)}-reversed.pdf`, note: `${count(list.length)}, the last one first` };
  },
};

export const interleavePdf = {
  ...PDF, auto: true, many: true, order: true, least: 2, title: "Drop the two scans here", note: "the fronts first, then the backs", short: "Now add the scan with the backs.",
  fields: [{ id: "back", label: "The backs were scanned from the last one to the first", hint: "That is so when the whole pile was turned over once.", type: "switch", default: true }],
  async run(files, { back }) {
    if (files.length > 2) problem("Two files are needed here: the fronts and the backs. Remove the others.");
    const [a, b] = [await openPdf(files[0]), await openPdf(files[1])], fronts = a.getPageIndices(), backs = back ? b.getPageIndices().reverse() : b.getPageIndices();
    if (Math.abs(fronts.length - backs.length) > 1) problem(`The first file has ${count(fronts.length)} and the second has ${count(backs.length)}. They should have the same number, or one more.`);
    const parts = [];
    for (let i = 0; i < Math.max(fronts.length, backs.length); i++) { if (i < fronts.length) parts.push({ doc: a, at: fronts[i] }); if (i < backs.length) parts.push({ doc: b, at: backs[i] }); }
    return { blob: await savePdf(await assemble(parts)), name: `${baseName(files[0].name)}-both-sides.pdf`, note: count(parts.length) };
  },
};

export const removeEmptyPages = {
  ...PDF, verb: "Find and remove", title: "Drop a PDF here",
  fields: [{ id: "how", label: "Empty means", type: "choice", options: [["nearly", "Nearly nothing on it"], ["fully", "Nothing at all"]], hint: "The first choice ignores the specks, holes and shadows of a scan, and a lone page number at the edge." }],
  async run([file], { how }, { progress, signal }) {
    const { drawPage } = await import("./raster.js"), { readPdf } = await import("../../parts/pdf.js");
    const doc = await openPdf(file), pdf = await readPdf(file), n = doc.getPageCount(), stay = [], gone = [];
    try {
      for (let i = 0; i < n; i++) {
        if (signal.aborted) return null;
        const c = await drawPage(pdf, i, { width: 600 });
        (isEmpty(c.getContext("2d").getImageData(0, 0, c.width, c.height), how === "nearly") ? gone : stay).push(i);
        progress((i + 1) / n);
      }
    } finally { pdf.destroy(); }
    if (!gone.length) return { big: { value: "None", label: "Empty pages", copy: "0" }, note: `All ${count(n)} have something on them, so the file can stay as it is.` };
    if (!stay.length) problem("Every page of this file is empty.");
    return { blob: await savePdf(await pick(doc, stay, { whole: true })), name: `${baseName(file.name)}-no-empty-pages.pdf`, note: `Removed ${gone.length === 1 ? "page" : "pages"} ${gone.map((i) => i + 1).join(", ")}` };
  },
};
/** Letters fill a small square of the page densely, specks don't. The edges (holes, shadows of a scanner) don't count. */
export function isEmpty({ data, width, height }, nearly) {
  const edge = nearly ? Math.round(width * 0.075) : 0, seen = new Uint32Array(256), light = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < light.length; i++, p += 4) { light[i] = Math.round(0.3 * data[p] + 0.59 * data[p + 1] + 0.11 * data[p + 2]); seen[light[i]] += 1; }
  let paper = 255;
  for (let l = 255, sum = 0; l >= 0; l--) { sum += seen[l]; if (sum >= light.length / 2) { paper = l; break; } }
  if (!nearly) return light.every((l) => Math.abs(l - paper) <= 6);
  const cell = 12;
  let full = 0;
  for (let top = edge; top + cell <= height - edge; top += cell) for (let left = edge; left + cell <= width - edge; left += cell) {
    let ink = 0;
    for (let y = top; y < top + cell; y++) for (let x = left; x < left + cell; x++) if (Math.abs(light[y * width + x] - paper) > 45) ink += 1;
    if (ink >= cell && ++full >= 2) return false;
  }
  return true;
}

export const countPdfPages = {
  ...PDF, many: true, auto: true, title: "Drop your PDFs here",
  async run(files, _, { progress }) {
    const { frameOf } = await import("./paint.js"), rows = [];
    let all = 0, sheets = 0, bad = 0;
    for (const [i, f] of files.entries()) {
      try {
        const doc = await openPdf(f), n = doc.getPageCount(), sizes = new Map();
        for (const p of doc.getPages()) { const { W, H } = frameOf(p), name = paperName(W, H); sizes.set(name, (sizes.get(name) ?? 0) + 1); }
        rows.push([f.name, n, [...sizes].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, k]) => (sizes.size > 1 ? `${k} × ${s}` : s)).join(", ")]);
        all += n; sheets += Math.ceil(n / 2);
      } catch (e) { if (e.name !== "Problem") throw e; rows.push([f.name, "-", e.message]); bad += 1; }
      progress((i + 1) / files.length);
    }
    if (bad === files.length && bad === 1) problem(rows[0][2]);
    return { big: { label: files.length > 1 ? `Pages in ${files.length} files` : "Pages", value: all.toLocaleString("en-US"), note: `${sheets.toLocaleString("en-US")} ${sheets === 1 ? "sheet" : "sheets"} when printed on both sides` }, table: { head: ["File", "Pages", "Paper"], rows, file: "pages.csv" }, note: bad ? `${bad} of ${files.length} files could not be counted.` : undefined };
  },
};
