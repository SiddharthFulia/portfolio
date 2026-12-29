// Opening and saving PDF files, for every PDF tool.
import { problem } from "../problem.js";

/** A file as a pdf-lib document. A locked one needs its password. */
export async function openPdf(file, password) {
  const { PDFDocument } = await import("@cantoo/pdf-lib");
  const bytes = await file.arrayBuffer();
  try { return await PDFDocument.load(bytes, { password, updateMetadata: false }); }
  catch (e) {
    if (/encrypt|password/i.test(`${e.name} ${e.message}`)) problem(password ? `That password does not open ${file.name}.` : `${file.name} is locked. Unlock it first with its password.`);
    return problem(`${file.name} is not a PDF, or it is damaged.`);
  }
}

export const savePdf = async (doc) => new Blob([await doc.save()], { type: "application/pdf" });

/** A file for looking at: pages can be drawn and their text read (pdf.js). */
export async function readPdf(file, password) {
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), password }).promise.catch((e) => problem(e.name === "PasswordException" ? (password ? "That password is wrong." : `${file.name} is locked. Unlock it first with its password.`) : `${file.name} is not a PDF, or it is damaged.`));
}

/** "1-3, 5, 8-" as page numbers from 0, in the order they were written. */
export function pagesOf(text, total) {
  const all = [...Array(total).keys()];
  if (!text?.trim()) return all;
  return text.split(/[,;\s]+/).filter(Boolean).flatMap((part) => {
    const m = /^(\d*)(-?)(\d*)$/.exec(part);
    if (!m || (!m[1] && !m[3])) problem(`I can't read "${part}". Write pages like 1-3, 5, 8-.`);
    const from = m[1] ? Number(m[1]) : 1, to = m[2] ? (m[3] ? Number(m[3]) : total) : from;
    if (from < 1 || to < 1 || from > total || to > total) problem(`There ${total === 1 ? "is only 1 page" : `are only ${total} pages`}, so ${part} does not exist.`);
    return from <= to ? all.slice(from - 1, to) : all.slice(to - 1, from).reverse();
  });
}
