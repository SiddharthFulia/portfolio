// The colours of a PDF: grey for printing, dark for reading at night.
import { baseName } from "../../parts/files.js";
import { openPdf, readPdf, savePdf } from "../../parts/pdf.js";
import { count, small } from "./marks.js";
import { burnNotes, painter } from "./paint.js";
import { drawPage, picturePage, picturesAt } from "./raster.js";

const PDF = { kind: "files", saving: false, large: true, accept: ".pdf,application/pdf", many: true, each: true, title: "Drop a PDF here" };

/** Every page through `change(canvas, i)`, as a picture in a new document. */
export async function asPictures(file, dpi, change, { progress, signal, quality = 0.8, type } = {}) {
  const { PDFDocument } = await import("@cantoo/pdf-lib"), pdf = await readPdf(file), out = await PDFDocument.create({ updateMetadata: false });
  try {
    for (let i = 0; i < pdf.numPages; i++) {
      if (signal?.aborted) return null;
      const c = await drawPage(pdf, i, { scale: dpi / 72 });
      await picturePage(out, (await change?.(c, i)) ?? c, [c.W, c.H], { quality, type });
      c.width = c.height = 1; // gives the memory back at once
      progress?.((i + 1) / pdf.numPages);
    }
  } finally { pdf.destroy(); }
  return out;
}
/** Lays colours over everything on the pages, with the ways a PDF can mix them. `spots(i)` gives the places that are turned back first. */
async function layers(file, list, spots) {
  const doc = await openPdf(file), ink = await painter(doc);
  for (const [i, page] of doc.getPages().entries()) {
    await burnNotes(page, (kind) => !["Widget", "Link"].includes(kind));
    const under = ink.sheet(page); under.rect(0, 0, under.W, under.H, { fill: "#ffffff" }); under.end({ behind: true });
    const s = ink.sheet(page); for (const [k, [fill, blend]] of list.entries()) { s.rect(0, 0, s.W, s.H, { fill, blend }); if (!k && spots) s.shapes(await spots(i), { fill, blend }); } s.end();
  }
  return doc;
}

export const greyPdf = {
  ...PDF, auto: false, verb: "Make it grey",
  fields: [
    { id: "how", label: "How", type: "choice", wide: true, options: [["layer", "Keep the text"], ["pics", "Pages as pictures"]], hint: "Keep the text: sharp and small, a grey filter lies over the pages. Pages as pictures: the colours are gone for good, and the text can't be marked any more." },
    { id: "dpi", label: "Sharpness", type: "slider", min: 72, max: 300, step: 6, default: 150, unit: " dpi", when: (v) => v.how === "pics" },
    { id: "bw", label: "Only pure black and white", type: "switch", when: (v) => v.how === "pics" },
  ],
  async run(file, { how, dpi, bw }, { progress, signal }) {
    const name = `${baseName(file.name)}-grey.pdf`;
    if (how === "layer") { const doc = await layers(file, [["#ffffff", "Saturation"]]); return { blob: await savePdf(doc), name, note: count(doc.getPageCount()) }; }
    const out = await asPictures(file, dpi, (c) => tone(c, bw ? (l) => (l > 150 ? 255 : 0) : (l) => l), { progress, signal, type: bw ? "image/png" : "image/jpeg" });
    return out && { blob: await savePdf(out), name, note: count(out.getPageCount()) };
  },
};
/** Changes each pixel by its brightness. */
export function tone(c, map) {
  const x = c.getContext("2d"), pic = x.getImageData(0, 0, c.width, c.height), d = pic.data, table = Uint8Array.from({ length: 256 }, (_, l) => map(l));
  for (let p = 0; p < d.length; p += 4) d[p] = d[p + 1] = d[p + 2] = table[Math.round(0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2])];
  x.putImageData(pic, 0, 0);
}

const NIGHT = { dark: [["#ffffff", "Difference"]], soft: [["#ffffff", "Difference"], ["#cfcfcf", "Multiply"], ["#1c1c22", "Lighten"]], sepia: [["#f6ead2", "Multiply"]], green: [["#dcefdc", "Multiply"]] };
export const darkPdf = {
  ...PDF, auto: small,
  fields: [
    { id: "look", label: "Paper", type: "choice", options: [["soft", "Dark grey"], ["dark", "Black"], ["sepia", "Cream"], ["green", "Pale green"]] },
    { id: "pics", label: "Pictures keep their colours", type: "switch", default: true, hint: "A scan is one picture for each page: it is turned round with everything on it.", when: (v) => ["soft", "dark"].includes(v.look) },
  ],
  async run(file, { look, pics }, { signal }) {
    const pdf = pics && ["soft", "dark"].includes(look) ? await readPdf(file) : null;
    let doc;
    try { doc = await layers(file, NIGHT[look], pdf && ((i) => (signal.aborted ? [] : picturesAt(pdf, i)))); } finally { pdf?.destroy(); }
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-${look === "sepia" ? "cream" : look === "green" ? "green" : "dark"}.pdf`, note: count(doc.getPageCount()) };
  },
};
