// Opening and saving PDF files, for every PDF tool.
import { problem } from "../problem.js";
import { forgetTable } from "./pdfTable.js";

const looksLikePdf = (bytes) => new TextDecoder("latin1").decode(new Uint8Array(bytes, 0, Math.min(1024, bytes.byteLength))).includes("%PDF-");
const damaged = (file, bytes) => problem(looksLikePdf(bytes) ? `${file.name} is damaged. "Repair a PDF" may be able to save it.` : `${file.name} is not a PDF, or it is damaged.`);

const asBytes = (s) => String.fromCharCode(...new TextEncoder().encode(s));
/** Other ways a program may have written down the same password. */
export const spellings = (s) => { const plain = s.normalize("NFKC"); return [...new Set([plain, asBytes(s), asBytes(plain)])].filter((o) => o !== s); };

/** A file as a pdf-lib document. A locked one needs its password. */
export async function openPdf(file, password) {
  const lib = await import("@cantoo/pdf-lib"), { PDFDocument } = lib;
  const bytes = await file.arrayBuffer();
  const load = (password) => PDFDocument.load(bytes, { password, updateMetadata: false, parseSpeed: 2000 });
  const lockedOut = (e) => /encrypt|password/i.test(`${e.name} ${e.message}`);
  let doc;
  try { doc = await load(password); } catch (e) {
    if (!lockedOut(e)) damaged(file, bytes);
    // letters outside English are written down in two ways, and some programs simplify signs like ² first
    for (const other of password ? spellings(password) : []) if (!doc) try { doc = await load(other); } catch (again) { if (!lockedOut(again)) damaged(file, bytes); }
    if (password && !doc) problem(`That password does not open ${file.name}.`);
    // some files only forbid printing or copying: those open without a password
    if (!doc) try { doc = await load(""); } catch (again) { if (lockedOut(again)) problem(`${file.name} is locked. Unlock it first with its password.`); damaged(file, bytes); }
  }
  forgetTable(doc, lib);
  let pages = 0;
  try { pages = doc.getPageCount() && doc.getPages().length; } catch { damaged(file, bytes); }
  if (!pages) problem(`${file.name} has no pages.`);
  return doc;
}

export const asPdf = (bytes) => new Blob([bytes], { type: "application/pdf" });
export async function savePdf(doc) {
  // packed objects make the file smaller; one old archive format forbids them
  try { return asPdf(await doc.save({ useObjectStreams: true })); } catch (e) { if (!/PDF\/A-1/.test(e.message)) throw e; return asPdf(await doc.save()); }
}

// pdf.js asks for a font, a character table or a picture decoder now and then.
// They come from this site, and only when a file needs one.
class Extras {
  async fetch({ filename }) {
    const { default: urls } = await import("./pdfExtras.js");
    const r = urls[filename] && await fetch(urls[filename]);
    if (!r?.ok) throw new Error(`No ${filename}`);
    return new Uint8Array(await r.arrayBuffer());
  }
}

let engine;
function start() {
  engine ??= Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]).then(([pdfjs, worker]) => {
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    return { pdfjs, worker: new pdfjs.PDFWorker() };
  }).catch((e) => { engine = null; throw e; });
  return engine;
}

/** A file for looking at: pages can be drawn and their text read (pdf.js). Call destroy() on it when it is no longer needed. `more` are further options of pdf.js. */
export async function readPdf(file, password, more) {
  const [{ pdfjs, worker }, bytes] = await Promise.all([start(), file.arrayBuffer()]);
  const head = bytes.slice(0, 1024);
  return pdfjs.getDocument({ data: new Uint8Array(bytes), password, worker, verbosity: 0, BinaryDataFactory: Extras, useWorkerFetch: false, useSystemFonts: false, ...more }).promise
    .then((pdf) => Object.assign(pdf, { destroy: () => pdf.loadingTask.destroy() }))
    .catch((e) => (e.name === "PasswordException" ? problem(password ? `That password does not open ${file.name ?? "this file"}.` : `${file.name ?? "This file"} is locked. Unlock it first with its password.`) : damaged({ name: file.name ?? "This file" }, head)));
}

/** "1-3, 5, 8-" as page numbers from 0, in the order they were written. */
export function pagesOf(text, total) {
  const all = [...Array(total).keys()];
  if (!text?.trim()) return all;
  return text.replace(/[\u2010-\u2015]/g, "-").replace(/\s*-\s*/g, "-").split(/[,;\s]+/).filter(Boolean).flatMap((part) => {
    const m = /^(\d*)(-?)(\d*)$/.exec(part);
    if (!m || (!m[1] && !m[3])) problem(`I can't read "${part}". Write pages like 1-3, 5, 8-.`);
    const from = m[1] ? Number(m[1]) : 1, to = m[2] ? (m[3] ? Number(m[3]) : total) : from;
    if (from < 1 || to < 1) problem(`The first page is 1, so ${part} does not exist.`);
    if (from > total || to > total) problem(`There ${total === 1 ? "is only 1 page" : `are only ${total} pages`}, so ${part} does not exist.`);
    return from <= to ? all.slice(from - 1, to) : all.slice(to - 1, from).reverse();
  });
}

/** Page numbers from 0 as "1-3, 5". */
export function pagesText(list) {
  const out = [];
  for (const p of [...new Set(list)].sort((a, b) => a - b)) { const last = out.at(-1); if (last && last[1] === p - 1) last[1] = p; else out.push([p, p]); }
  return out.map(([a, b]) => (a === b ? `${a + 1}` : `${a + 1}-${b + 1}`)).join(", ");
}
