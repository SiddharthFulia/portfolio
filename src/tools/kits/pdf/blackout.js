// Blacking out: what lies under a box is really taken away.
//
// A new document is made. A page with a box on it becomes a picture: it is drawn,
// the boxes are painted on the pixels, and only then it is saved. Nothing of the
// old page (text, pictures, fields) goes into the new file. Pages without a box
// keep their text, but only what is needed to draw them comes along: no notes,
// bookmarks, attached files, details, hidden layers, spoken descriptions, and no
// pictures of other pages that happen to stand in a shared list.
import { asPdf, openPdf, readPdf } from "../../parts/pdf.js";
import { toBlob } from "../../parts/pictures.js";
import { assemble, sweep, writeOutline } from "./assemble.js";
import { lettersOf } from "./find.js";
import { burnNotes } from "./paint.js";
import { drawPage } from "./raster.js";

const PAGE = new Set(["Type", "Parent", "Contents", "Resources", "MediaBox", "CropBox", "BleedBox", "TrimBox", "ArtBox", "Rotate", "Group", "UserUnit"]);
const EXTRA = ["Metadata", "PieceInfo", "Alternates", "OPI", "AF", "StructParent", "StructParents", "Measure", "PtData", "LastModified", "Name"];
class Unclear extends Error {} // then the page becomes a picture as well

const latin = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return s; };
const bytesOf = (s) => Uint8Array.from(s, (ch) => ch.charCodeAt(0));

/** The names a drawing uses (/Im1, /F2 …), and the drawing without texts that are only read aloud. */
export function cleanDrawing(code) {
  const names = new Set(), n = code.length, white = /[\s\0]/, stop = /[\s\0()<>[\]{}/%]/;
  let out = "", from = 0, i = 0;
  const string = () => { let depth = 0; do { if (code[i] === "\\") i += 1; else if (code[i] === "(") depth += 1; else if (code[i] === ")") depth -= 1; i += 1; } while (depth && i < n); };
  while (i < n) {
    const ch = code[i];
    if (ch === "(") string();
    else if (ch === "%") while (i < n && !/[\r\n]/.test(code[i])) i += 1;
    else if (ch === "/") {
      const start = i;
      i += 1; while (i < n && !stop.test(code[i])) i += 1;
      const name = code.slice(start + 1, i).replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
      names.add(name);
      if (["ActualText", "Alt", "E", "T", "Lang", "Contents"].includes(name)) {
        let k = i;
        while (white.test(code[k] ?? "")) k += 1;
        if (code[k] === "(" || (code[k] === "<" && code[k + 1] !== "<")) { i = k; if (code[k] === "(") string(); else while (i < n && code[i - 1] !== ">") i += 1; out += `${code.slice(from, start)}/X ()`; from = i; }
      }
    } else if (ch === "I" && code[i + 1] === "D" && white.test(code[i + 2] ?? "") && (i === 0 || stop.test(code[i - 1]))) {
      const end = /[\s\0]EI(?=[\s\0]|$)/g; end.lastIndex = i + 2;
      if (!end.exec(code)) throw new Unclear("a picture in the drawing has no end");
      i = end.lastIndex;
    } else if (stop.test(ch)) i += 1;
    else while (i < n && !stop.test(code[i])) i += 1;
  }
  return { names, code: out + code.slice(from) };
}

/** Takes everything from a page that it does not need to look as it does. Throws Unclear when that can't be told. */
async function strip(page) {
  const lib = await import("@cantoo/pdf-lib"), { PDFName, PDFDict, PDFArray, PDFStream, PDFRawStream, PDFRef, decodePDFRawStream } = lib;
  const N = (s) => PDFName.of(s), c = page.doc.context, done = new Set();
  const read = (s) => { try { return latin(s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : s.getUnencodedContents()); } catch { throw new Unclear("a drawing can't be read"); } };
  const fresh = (dict, code) => { const s = c.flateStream(bytesOf(code)); for (const [k, v] of dict.entries()) if (!["Filter", "DecodeParms", "Length", "F", "FFilter", "FDecodeParms", ...EXTRA].includes(k.decodeText())) s.dict.set(k, v); return s; };
  const layer = (d) => { if (d.has(N("OC"))) throw new Unclear("layers"); };

  /** The parts of a list that a drawing names; what they draw with themselves is cleaned too. */
  function only(res, names) {
    const out = c.obj({});
    if (!(res instanceof PDFDict)) return out;
    for (const [kind] of res.entries()) {
      const box = res.lookup(kind), what = kind.decodeText();
      if (what === "ProcSet" || !(box instanceof PDFDict)) continue;
      const list = c.obj({});
      for (const [k, v] of box.entries()) {
        if (!names.has(k.decodeText())) continue;
        const o = c.lookup(v);
        if (what === "Properties") { if (o instanceof PDFDict && (["OCG", "OCMD"].includes(o.lookup(N("Type"))?.decodeText?.()) || o.has(N("OCGs")))) throw new Unclear("layers"); list.set(k, c.obj({})); continue; }
        list.set(k, v);
        if (what === "XObject" || what === "Pattern") drawn(v, res);
        if (what === "ExtGState" && o instanceof PDFDict) { const m = o.lookup(N("SMask")); if (m instanceof PDFDict && m.has(N("G"))) drawn(m.get(N("G")), res); }
        if (what === "Font" && o instanceof PDFDict && o.lookup(N("Subtype")) === N("Type3")) {
          const r = o.lookup(N("Resources")), draw = o.lookup(N("CharProcs"));
          if (r instanceof PDFDict && draw instanceof PDFDict && !done.has(o)) { done.add(o); const all = new Set(); for (const [g] of draw.entries()) cleanDrawing(read(draw.lookup(g))).names.forEach((x) => all.add(x)); o.set(N("Resources"), only(r, all)); }
        }
      }
      if (list.entries().length) out.set(kind, list);
    }
    return out;
  }
  function drawn(ref, above) {
    const s = c.lookup(ref);
    if (!(s instanceof PDFStream)) { return; }
    if (done.has(ref)) return;
    done.add(ref); layer(s.dict);
    if (s.dict.lookup(N("Subtype")) === N("Image")) { for (const k of EXTRA) s.dict.delete(N(k)); return; }
    if (!(ref instanceof PDFRef)) throw new Unclear("a drawing without a number");
    const own = s.dict.lookup(N("Resources")), { names, code } = cleanDrawing(read(s)), copy = fresh(s.dict, code);
    copy.dict.set(N("Resources"), only(own instanceof PDFDict ? own : above, names));
    c.assign(ref, copy);
  }

  const { Contents, Resources } = page.node.normalizedEntries(), codes = Contents instanceof PDFArray ? Contents.asArray().map((r) => read(c.lookup(r))) : [];
  const { names, code } = cleanDrawing(codes.join("\n")), res = only(Resources, names);
  for (const k of ["MediaBox", "CropBox", "Rotate"]) { const v = page.node.getInheritableAttribute(N(k)); if (v) page.node.set(N(k), v); }
  for (const [k] of page.node.entries()) if (!PAGE.has(k.decodeText())) page.node.delete(k);
  page.node.set(N("Resources"), res);
  page.node.set(N("Contents"), c.obj([c.register(c.flateStream(bytesOf(code)))]));
}

/**
 * boxes: [{ page, x, y, w, h }], in points from the top left as seen.
 * Gives { blob, pages: numbers of the pages that are pictures now, extra: those of them that have no box }.
 */
export async function blackOut(file, boxes, { dpi = 200, all = false, progress, signal } = {}) {
  const [pdf, doc] = await Promise.all([readPdf(file), openPdf(file)]), pages = doc.getPages(), flat = new Set(), extra = [];
  try {
    for (let i = 0; i < pages.length; i++) {
      if (all || boxes.some((b) => b.page === i)) { flat.add(i); continue; }
      try { await burnNotes(pages[i]); await strip(pages[i]); } catch (e) { if (!(e instanceof Unclear)) throw e; flat.add(i); extra.push(i); }
    }
    const size = async (i) => { const v = (await pdf.getPage(i + 1)).getViewport({ scale: 1 }); return [v.width, v.height]; };
    const out = await assemble(await Promise.all(pages.map(async (_, i) => (flat.has(i) ? { size: await size(i) } : { doc, at: i }))));
    const { PDFName } = await import("@cantoo/pdf-lib");
    await writeOutline(out, []);
    for (const k of ["OCProperties", "AcroForm", "Names", "AF", "Metadata"]) out.catalog.delete(PDFName.of(k));
    out.context.trailerInfo.Info = undefined;
    let n = 0;
    for (const i of flat) {
      if (signal?.aborted) return null;
      const c = await drawPage(pdf, i, { scale: dpi / 72 }), x = c.getContext("2d"), page = out.getPage(i), { width, height } = page.getSize();
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.fillStyle = "#000000";
      const kx = c.width / c.W, ky = c.height / c.H;
      for (const b of boxes.filter((o) => o.page === i)) { const l = Math.floor((b.x - 0.6) * kx), t = Math.floor((b.y - 0.6) * ky); x.fillRect(l, t, Math.ceil((b.x + b.w + 0.6) * kx) - l, Math.ceil((b.y + b.h + 0.6) * ky) - t); }
      // letters are smaller and sharper as PNG, photos as JPEG
      const [a, b] = [await toBlob(c, "image/png"), await toBlob(c, "image/jpeg", 0.86)], png = a.size <= b.size * 1.15, bytes = new Uint8Array(await (png ? a : b).arrayBuffer());
      page.drawImage(png ? await out.embedPng(bytes) : await out.embedJpg(bytes), { x: 0, y: 0, width, height });
      c.width = c.height = 1;
      progress?.((0.95 * (n += 1)) / flat.size);
    }
    await out.flush();
    await sweep(out);
    const blob = asPdf(await out.save({ useObjectStreams: true }));
    // look at the finished file: a page with a box must not have a single letter
    const again = await readPdf(blob);
    try { for (const i of flat) if ((await lettersOf(again, i)).letters.length || (await (await again.getPage(i + 1)).getAnnotations()).length) throw new Error("Something was left under a box"); } finally { again.destroy(); }
    return { blob, pages: [...flat], extra };
  } finally { pdf.destroy(); }
}
