// Making a PDF smaller, saving a damaged one, and making forms and notes a fixed part of the pages.
import { baseName } from "../../parts/files.js";
import { openPdf, readPdf, savePdf } from "../../parts/pdf.js";
import { toBlob, canvas } from "../../parts/pictures.js";
import { problem } from "../../problem.js";
import { dropForm, sweep } from "./assemble.js";
import { asPictures } from "./colours.js";
import { count, small } from "./marks.js";
import { burnNotes, frameOf } from "./paint.js";
import { drawPage, drawPicture, hiddenText, picturePage, wordsAt } from "./raster.js";

const PDF = { kind: "files", accept: ".pdf,application/pdf", many: true, each: true, title: "Drop a PDF here" };
const LEVELS = { light: [200, 0.82], medium: [144, 0.68], strong: [96, 0.5] };

/** Every page as a picture, with its text over it where it can't be seen but found. */
async function redraw(file, dpi, quality, { progress, signal }) {
  const { PDFDocument } = await import("@cantoo/pdf-lib"), pdf = await readPdf(file), out = await PDFDocument.create({ updateMetadata: false }), text = await hiddenText(out);
  try {
    for (let i = 0; i < pdf.numPages; i++) {
      if (signal?.aborted) return null;
      const c = await drawPage(pdf, i, { scale: dpi / 72 }), page = await picturePage(out, c, [c.W, c.H], { quality });
      text.add(page, (await wordsAt(pdf, i)).filter((t) => t.str.trim()));
      c.width = c.height = 1;
      progress?.((i + 1) / pdf.numPages);
    }
  } finally { pdf.destroy(); }
  text.close();
  return out;
}

export const compressPdf = {
  ...PDF, verb: "Make it smaller",
  fields: [
    { id: "level", label: "How much", type: "choice", options: [["light", "A little"], ["medium", "A good bit"], ["strong", "As much as possible"]], default: "medium", wide: true, hint: "Pictures get fewer pixels: enough for a good print, for the screen, or only just enough." },
    { id: "how", label: "How", type: "choice", options: [["keep", "Only its pictures"], ["pics", "Whole pages as pictures"]], wide: true, hint: "Whole pages helps with drawings that have very many lines. Letters get a little soft then, the text can still be searched." },
    { id: "grey", label: "Pictures in grey", type: "switch", when: (v) => v.how === "keep" },
  ],
  async run(file, { level, how, grey }, { progress, signal }) {
    const [dpi, quality] = LEVELS[level], name = `${baseName(file.name)}-small.pdf`;
    if (how === "pics") {
      const out = await redraw(file, dpi, quality, { progress, signal });
      if (!out) return null;
      const blob = await savePdf(out);
      return blob.size < file.size ? { blob, name, note: count(out.getPageCount()) } : problem(`would get larger this way. Choose "Only its pictures".`);
    }
    const { PDFBool, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFStream } = await import("@cantoo/pdf-lib"), doc = await openPdf(file), c = doc.context, N = (s) => PDFName.of(s);
    await sweep(doc);
    const edge = (Math.max(...doc.getPages().map((p) => { const { W, H } = frameOf(p); return Math.max(W, H); })) / 72) * dpi, size = (d, k) => { const x = d.lookup(N(k)); return x instanceof PDFNumber ? x.asNumber() : 0; };
    const all = c.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.lookup(N("Subtype")) === N("Image")), masks = new Set(all.map(([, o]) => String(o.dict.get(N("SMask")))));
    let changed = 0;
    for (const [i, [ref, o]] of all.entries()) {
      if (signal.aborted) return null;
      progress((0.95 * (i + 1)) / all.length);
      const d = o.dict, w = size(d, "Width"), h = size(d, "Height"), mask = d.lookup(N("ImageMask"));
      // fax-like and see-through ones are small already, or would suffer
      if (masks.has(String(ref)) || (mask instanceof PDFBool && mask.asBoolean()) || size(d, "BitsPerComponent") === 1 || d.has(N("Mask")) || o.contents.length < 12000) continue;
      try {
        const pic = await drawPicture(doc, ref, { plain: true }), k = Math.min(1, edge / Math.max(w, h)), t = canvas(w * k, h * k), x = t.getContext("2d");
        x.fillStyle = "#fff"; x.fillRect(0, 0, t.width, t.height); x.imageSmoothingQuality = "high"; if (grey) x.filter = "grayscale(1)"; x.drawImage(pic, 0, 0, t.width, t.height);
        const bytes = new Uint8Array(await (await toBlob(t, "image/jpeg", quality)).arrayBuffer());
        if (bytes.length > o.contents.length * (grey ? 1.2 : 0.95)) continue;
        const next = c.obj({ Type: "XObject", Subtype: "Image", Width: t.width, Height: t.height, BitsPerComponent: 8, ColorSpace: "DeviceRGB", Filter: "DCTDecode", Length: bytes.length });
        for (const key of ["SMask", "Intent", "Interpolate", "OC", "StructParent"]) if (d.has(N(key))) next.set(N(key), d.get(N(key)));
        c.assign(ref, PDFRawStream.of(next, bytes)); changed += 1;
      } catch (e) { console.warn(e); }
    }
    for (const [ref, o] of c.enumerateIndirectObjects()) {
      // what was not packed gets packed
      if (o instanceof PDFRawStream && !o.dict.has(N("Filter")) && o.contents.length > 200 && o.dict.lookup(N("Type")) !== N("Metadata")) { const s = c.flateStream(o.contents); for (const [k, x] of o.dict.entries()) if (k !== N("Length")) s.dict.set(k, x); c.assign(ref, s); }
      const d = o instanceof PDFStream ? o.dict : o instanceof PDFDict ? o : null;
      for (const k of ["PieceInfo", "Thumb"]) if (d?.has(N(k))) d.delete(N(k));
    }
    await sweep(doc);
    const blob = await savePdf(doc);
    if (blob.size >= file.size * 0.99) return problem("is already as small as it gets this way.");
    return { blob, name, note: changed ? `${changed} ${changed === 1 ? "picture" : "pictures"} made smaller, the text is untouched` : "Its pictures were small already, the rest is packed better now" };
  },
};

export const repairPdf = {
  ...PDF, saving: false, verb: "Repair",
  async run(file, _, { progress, signal }) {
    const { PDFDocument } = await import("@cantoo/pdf-lib"), bytes = await file.arrayBuffer(), name = `${baseName(file.name)}-repaired.pdf`;
    const drawn = async (blob) => { const pdf = await readPdf(blob); try { let ink = 0; for (let i = 0; i < pdf.numPages; i++) ink += (await (await pdf.getPage(i + 1)).getOperatorList()).fnArray.length > 0; return { pages: pdf.numPages, ink }; } finally { pdf.destroy(); } };
    const there = await drawn(file).catch((e) => { if (/locked/.test(e.message)) throw e; return null; }); // what a patient reader still finds
    progress(0.3);
    try {
      const doc = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: false });
      if (!doc.getPageCount()) throw new Error("no pages");
      await sweep(doc);
      const blob = await savePdf(doc), now = await drawn(blob);
      if (now.pages >= (there?.pages ?? 1) && now.ink >= (there?.ink ?? 0)) return { blob, name, note: `${count(now.pages)}, written again from what is in it` };
    } catch (e) { if (e.name === "Problem") throw e; }
    if (!there) problem(new TextDecoder("latin1").decode(bytes.slice(0, 1024)).includes("%PDF-") ? "is too damaged, no page could be found in it. If it came by mail or from a stick, try to get it once more." : "is not a PDF, whatever its name says.");
    const out = await redraw(file, 200, 0.85, { progress, signal });
    return out && { blob: await savePdf(out), name, note: `${count(out.getPageCount())}, saved as pictures of the pages. The text can still be searched` };
  },
};

export const flattenPdf = {
  ...PDF, saving: false, auto: (files) => small(files), verb: "Flatten",
  fields: [
    { id: "what", label: "What", type: "choice", options: [["all", "Fields and notes"], ["form", "Only form fields"], ["notes", "Only notes"], ["pics", "Whole pages as pictures"]], wide: true },
    { id: "dpi", label: "Sharpness", type: "slider", min: 72, max: 300, step: 6, default: 150, unit: " dpi", when: (v) => v.what === "pics" },
  ],
  async run(file, { what, dpi }, { progress, signal }) {
    const name = `${baseName(file.name)}-flat.pdf`;
    if (what === "pics") { const out = await asPictures(file, dpi, null, { progress, signal }); return out && { blob: await savePdf(out), name, note: `${count(out.getPageCount())}. Nothing on them can be marked or changed any more` }; }
    const { PDFDict, PDFName } = await import("@cantoo/pdf-lib"), doc = await openPdf(file), form = doc.catalog.lookup(PDFName.of("AcroForm"));
    if (what !== "notes" && form instanceof PDFDict) doc.getForm().updateFieldAppearances();
    let done = 0;
    for (const p of doc.getPages()) done += await burnNotes(p, (kind) => kind !== "Link" && (kind === "Widget" ? what !== "notes" : what !== "form"));
    if (!done) problem(what === "form" ? "has no form fields to flatten." : what === "notes" ? "has no notes to flatten." : "has no form fields or notes, it is flat already.");
    await doc.flush();
    if (what !== "notes") await dropForm(doc);
    await sweep(doc);
    return { blob: await savePdf(doc), name, note: `${done} ${done === 1 ? "thing is" : "things are"} a fixed part of the page now` };
  },
};
