// Blacking out: what lies under a box is really taken away.
//
// A new document is made. A page with a box on it becomes a picture: it is drawn,
// the boxes are painted on the pixels, and only then it is saved. Nothing of the
// old page (text, pictures, fields) goes into the new file. Pages without a box
// keep their text, but only what is needed to draw them comes along: no notes,
// bookmarks, attached files, details, hidden layers, spoken descriptions, and no
// pictures of other pages that happen to stand in a shared list. Fonts they share
// with a blacked out page lose the letters that only that page had (lessFont.js),
// and photos lose what the camera wrote into them (photoFile.js).
import { asPdf, openPdf, readPdf } from "../../parts/pdf.js";
import { toBlob } from "../../parts/pictures.js";
import { assemble, sweep, writeOutline } from "./assemble.js";
import { findOn, lettersOf, textOf } from "./find.js";
import { lessFonts } from "./lessFont.js";
import { burnNotes } from "./paint.js";
import { cleanPhoto } from "./photoFile.js";
import { drawPage } from "./raster.js";
import { withTails } from "./tails.js";

const PAGE = new Set(["Type", "Parent", "Contents", "Resources", "MediaBox", "CropBox", "BleedBox", "TrimBox", "ArtBox", "Rotate", "Group", "UserUnit"]);
const EXTRA = ["Metadata", "PieceInfo", "Alternates", "OPI", "AF", "StructParent", "StructParents", "Measure", "PtData", "LastModified", "Name"];
class Unclear extends Error {} // then the page becomes a picture as well

const latin = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return s; };
const bytesOf = (s) => Uint8Array.from(s, (ch) => ch.charCodeAt(0));

/** What a text in a drawing stands for: "(a\051)" or "<61 29>" as "a)". */
function plain(token) {
  if (token[0] === "<") { const h = token.slice(1, -1).replace(/[^0-9a-f]/gi, ""); return (h.length % 2 ? `${h}0` : h).replace(/../g, (x) => String.fromCharCode(parseInt(x, 16))); }
  return token.slice(1, -1).replace(/\\(?:([0-7]{1,3})|\r\n|([\s\S]))|\r\n?/g, (all, oct, ch) => (oct ? String.fromCharCode(parseInt(oct, 8) & 255) : ch === undefined ? (all[0] === "\\" ? "" : "\n") : { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", "\n": "", "\r": "" }[ch] ?? ch));
}

/**
 * Reads a drawing: { names, marks, shown, code }.
 * names  what it uses (/Im1, /F2 …)      marks  names that only stand in remarks
 * shown  Map: name of a font -> the texts written with it ("" when none was chosen)
 * code   the drawing without remarks and without texts that are only read aloud
 */
export function cleanDrawing(code) {
  const names = new Set(), marks = new Set(), shown = new Map(), n = code.length, white = /[\s\0]/, stop = /[\s\0()<>[\]{}/%]/;
  let out = "", from = 0, start = 0, i = 0, font = "", mine = [], texts = [];
  const fonts = [];
  const cut = (a, b) => { out += `${code.slice(from, a)} `; from = b; };
  const write = () => { if (!shown.has(font)) shown.set(font, []); shown.get(font).push(...texts); };
  while (i < n) {
    const ch = code[i], at = i;
    if (white.test(ch)) { i += 1; continue; }
    if (ch === "(") { let depth = 0; do { if (code[i] === "\\") i += 1; else if (code[i] === "(") depth += 1; else if (code[i] === ")") depth -= 1; i += 1; } while (depth && i < n); texts.push(plain(code.slice(at, i))); continue; }
    if (ch === "%") { while (i < n && !/[\r\n]/.test(code[i])) i += 1; cut(at, i); continue; }
    if (ch === "<" && code[i + 1] !== "<") { while (i < n && code[i] !== ">") i += 1; i += 1; texts.push(plain(code.slice(at, i))); continue; }
    if (ch === "/") { i += 1; while (i < n && !stop.test(code[i])) i += 1; mine.push(code.slice(at + 1, i).replace(/#([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))); continue; }
    if (stop.test(ch)) { i += ch === "<" ? 2 : 1; continue; }
    while (i < n && !stop.test(code[i])) i += 1;
    const word = code.slice(at, i);
    if (/^[-+.\d]/.test(word) || ["true", "false", "null"].includes(word)) continue;
    // an order: everything since the last one belongs to it
    if (word === "ID") {
      const end = /[\s\0]EI(?=[\s\0]|$)/g; end.lastIndex = i;
      let m; // the same letters can stand in the picture, but then no readable orders follow
      while ((m = end.exec(code)) && /[^\t\n\f\r\x20-\x7e]/.test(code.slice(end.lastIndex, end.lastIndex + 12).replace(/\0/g, " ")));
      if (!m) throw new Unclear("a picture in the drawing has no end");
      i = end.lastIndex;
    }
    if (["BMC", "BDC", "EMC", "MP", "DP", "BX", "EX"].includes(word)) { mine.forEach((x) => marks.add(x)); cut(start, i); }
    else {
      mine.forEach((x) => names.add(x));
      if (word === "q") fonts.push(font); else if (word === "Q") font = fonts.length ? fonts.pop() : font;
      else if (word === "Tf") font = mine.at(-1) ?? ""; else if (["Tj", "TJ", "'", '"'].includes(word)) write();
    }
    mine = []; texts = []; start = i;
  }
  return { names, marks, shown, code: out + code.slice(from) };
}

/** Takes everything from a page that it does not need to look as it does. Throws Unclear when that can't be told. Gives the fonts with what they write. */
async function strip(page) {
  const lib = await import("@cantoo/pdf-lib"), { PDFName, PDFDict, PDFArray, PDFStream, PDFRawStream, PDFRef, decodePDFRawStream } = lib;
  const N = (s) => PDFName.of(s), c = page.doc.context, done = new Set(), fonts = new Map();
  const read = (s) => { try { return latin(s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : s.getUnencodedContents()); } catch { throw new Unclear("a drawing can't be read"); } };
  const fresh = (dict, code) => { const s = c.flateStream(bytesOf(code)); for (const [k, v] of dict.entries()) if (!["Filter", "DecodeParms", "Length", "F", "FFilter", "FDecodeParms", ...EXTRA].includes(k.decodeText())) s.dict.set(k, v); return s; };
  const layer = (d) => { if (d.has(N("OC"))) throw new Unclear("layers"); };

  /** The parts of a list that a drawing names; what they draw with themselves is cleaned too. */
  async function only(res, { names, marks, shown }) {
    const out = c.obj({}), known = new Set();
    for (const [kind] of res instanceof PDFDict ? res.entries() : []) {
      const box = res.lookup(kind), what = kind.decodeText();
      if (what === "ProcSet" || !(box instanceof PDFDict)) continue;
      const list = c.obj({});
      for (const [k, v] of box.entries()) {
        const name = k.decodeText(), o = c.lookup(v);
        if (what === "Properties") { if (marks.has(name) && o instanceof PDFDict && (["OCG", "OCMD"].includes(o.lookup(N("Type"))?.decodeText?.()) || o.has(N("OCGs")))) throw new Unclear("layers"); continue; }
        if (!names.has(name)) continue;
        list.set(k, v);
        if (what === "XObject" || what === "Pattern") await drawn(v, res);
        if (what === "ExtGState" && o instanceof PDFDict) { const m = o.lookup(N("SMask")); if (o.has(N("Font"))) throw new Unclear("a font in a state"); if (m instanceof PDFDict && m.has(N("G"))) await drawn(m.get(N("G")), res); }
        if (what === "Font" && o instanceof PDFDict) {
          known.add(name);
          if (shown.has(name)) fonts.set(o, [...(fonts.get(o) ?? []), ...shown.get(name)]);
          const r = o.lookup(N("Resources")), draw = o.lookup(N("CharProcs"));
          if (o.lookup(N("Subtype")) === N("Type3") && draw instanceof PDFDict && !done.has(o)) {
            done.add(o);
            const all = { names: new Set(), marks: new Set(), shown: new Map() }, letters = c.obj({});
            for (const [g] of draw.entries()) { const s = draw.lookup(g), one = cleanDrawing(read(s)); for (const x of ["names", "marks"]) one[x].forEach((y) => all[x].add(y)); one.shown.forEach((t, f) => all.shown.set(f, [...(all.shown.get(f) ?? []), ...t])); letters.set(g, c.register(c.flateStream(bytesOf(one.code)))); }
            o.set(N("CharProcs"), letters);
            if (r instanceof PDFDict) o.set(N("Resources"), await only(r, all));
          }
        }
      }
      if (list.entries().length) out.set(kind, list);
    }
    // a drawing may write with the font of the one it stands in: too rare to follow
    for (const [name, texts] of shown) if (!known.has(name) && texts.length) throw new Unclear("letters without a font");
    return out;
  }
  async function drawn(ref, above) {
    const s = c.lookup(ref);
    if (!(s instanceof PDFStream)) { return; }
    if (done.has(ref)) return;
    done.add(ref); layer(s.dict);
    if (s.dict.lookup(N("Subtype")) === N("Image")) { await photo(ref); for (const k of ["SMask", "Mask"]) if (s.dict.lookup(N(k)) instanceof PDFStream) await photo(s.dict.get(N(k))); return; }
    if (!(ref instanceof PDFRef)) throw new Unclear("a drawing without a number");
    const own = s.dict.lookup(N("Resources")), look = cleanDrawing(read(s)), copy = fresh(s.dict, look.code);
    copy.dict.set(N("Resources"), await only(own instanceof PDFDict ? own : above, look));
    c.assign(ref, copy);
  }
  async function photo(ref) {
    const s = c.lookup(ref);
    for (const k of [...EXTRA, ...s.dict.keys().map((x) => x.decodeText()).filter((x) => !PICTURE.has(x))]) s.dict.delete(N(k));
    if (s instanceof PDFRawStream && ref instanceof PDFRef) await cleanPhoto(s, ref);
  }

  const { Contents, Resources } = page.node.normalizedEntries(), codes = Contents instanceof PDFArray ? Contents.asArray().map((r) => read(c.lookup(r))) : [];
  const look = cleanDrawing(codes.join("\n")), res = await only(Resources, look);
  for (const k of ["MediaBox", "CropBox", "Rotate"]) { const v = page.node.getInheritableAttribute(N(k)); if (v) page.node.set(N(k), v); }
  for (const [k] of page.node.entries()) if (!PAGE.has(k.decodeText())) page.node.delete(k);
  page.node.set(N("Resources"), res);
  page.node.set(N("Contents"), c.obj([c.register(c.flateStream(bytesOf(look.code)))]));
  return fonts;
}
const PICTURE = new Set(["Type", "Subtype", "Width", "Height", "ColorSpace", "BitsPerComponent", "Intent", "ImageMask", "Mask", "Decode", "Interpolate", "SMask", "SMaskInData", "Matte", "Filter", "DecodeParms", "Length"]);

/** Everything that can be reached from some objects, but not through other pages. */
async function reach(c, todo) {
  const { PDFName, PDFDict, PDFArray, PDFStream, PDFPageLeaf, PDFPageTree } = await import("@cantoo/pdf-lib"), seen = new Set();
  todo = todo.filter(Boolean);
  while (todo.length) {
    const o = c.lookup(todo.pop()), d = o instanceof PDFStream ? o.dict : o;
    if (!(d instanceof PDFDict || d instanceof PDFArray) || seen.has(d) || d instanceof PDFPageLeaf || d instanceof PDFPageTree) continue;
    seen.add(d);
    if (d instanceof PDFArray) todo.push(...d.asArray()); else for (const [k, v] of d.entries()) if (!["Parent", "P", "Popup", "Dest", "A"].includes(k.decodeText())) todo.push(v);
  }
  return seen;
}

/** The words under a box, when there are few enough to look for them elsewhere. */
function wordsUnder(page, box) {
  const inside = page.letters.filter((l) => l.x + l.w / 2 > box.x && l.x + l.w / 2 < box.x + box.w && l.y + l.h / 2 > box.y && l.y + l.h / 2 < box.y + box.h), text = textOf({ letters: inside }).text.trim();
  return text.length > 3 && text.length < 80 && text.split(" ").length < 7 && /[\p{L}\p{N}]{3}/u.test(text) ? text : null;
}

/**
 * boxes: [{ page, x, y, w, h }], in points from the top left as seen.
 * Gives { blob, extra, words, left }:
 *   extra  pages that became pictures although they have no box
 *   words  what was under the boxes, left  [[word, pages where it can still be read], …]
 */
export async function blackOut(file, boxes, { dpi = 200, all = false, progress, signal } = {}) {
  const [pdf, doc] = await Promise.all([readPdf(file), openPdf(file)]), pages = doc.getPages(), flat = new Set(), extra = [], uses = new Map();
  try {
    pages.forEach((_, i) => { if (all || boxes.some((b) => b.page === i)) flat.add(i); });
    // first of all, while the pages are as they were: which fonts do the boxed ones share with others?
    const { PDFName } = await import("@cantoo/pdf-lib"), c = doc.context, shared = await reach(c, [...flat].flatMap((i) => [pages[i].node.getInheritableAttribute(PDFName.of("Resources")), pages[i].node.get(PDFName.of("Annots"))]));
    for (let i = 0; i < pages.length; i++) {
      if (signal?.aborted) return null;
      if (flat.has(i)) continue;
      try { await burnNotes(pages[i]); uses.set(i, await strip(pages[i])); } catch (e) { if (!(e instanceof Unclear)) throw e; flat.add(i); extra.push(i); }
    }
    const texts = new Map(), same = new Map();
    for (const [i, fonts] of uses) if (!flat.has(i)) for (const [f, t] of fonts) { if (!same.has(f)) same.set(f, [...await reach(c, [f])].some((d) => shared.has(d))); if (same.get(f)) texts.set(f, [...(texts.get(f) ?? []), ...t]); }
    // a font that can't be cleaned must not stay: the pages with it become pictures
    const bad = await lessFonts(doc, texts);
    if (bad.size) for (const [i, fonts] of uses) if ([...fonts.keys()].some((f) => bad.has(f))) { flat.add(i); extra.push(i); }

    const size = async (i) => { const v = (await pdf.getPage(i + 1)).getViewport({ scale: 1 }); return [v.width, v.height]; };
    const out = await assemble(await Promise.all(pages.map(async (_, i) => (flat.has(i) ? { size: await size(i) } : { doc, at: i }))));
    await writeOutline(out, []);
    for (const k of ["OCProperties", "AcroForm", "Names", "AF", "Metadata"]) out.catalog.delete(PDFName.of(k));
    out.context.trailerInfo.Info = undefined;
    let n = 0;
    for (const i of [...flat].sort((a, b) => a - b)) {
      if (signal?.aborted) return null;
      const c = await drawPage(pdf, i, { scale: dpi / 72 }), x = c.getContext("2d"), page = out.getPage(i), { width, height } = page.getSize();
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.fillStyle = "#000000";
      const kx = c.width / c.W, ky = c.height / c.H;
      const here = boxes.filter((o) => o.page === i).map((b) => withTails(x, [Math.floor((b.x - 0.6) * kx), Math.floor((b.y - 0.6) * ky), Math.ceil((b.x + b.w + 0.6) * kx), Math.ceil((b.y + b.h + 0.6) * ky)], (b.size ?? Math.min(b.w, b.h, 40)) * ky));
      for (const [l, t, r, b] of here) x.fillRect(l, t, r - l, b - t);
      // letters are smaller and sharper as PNG, photos as JPEG
      const [a, b] = [await toBlob(c, "image/png"), await toBlob(c, "image/jpeg", 0.86)], png = a.size <= b.size * 1.15, bytes = new Uint8Array(await (png ? a : b).arrayBuffer());
      const pic = png ? await out.embedPng(bytes) : await out.embedJpg(bytes);
      await pic.embed(); // packed now, not all of them at once when the file is saved
      page.drawImage(pic, { x: 0, y: 0, width, height });
      c.width = c.height = 1;
      progress?.((0.85 * (n += 1)) / flat.size);
    }
    await out.flush();
    await sweep(out);
    const blob = asPdf(await out.save({ useObjectStreams: true }));
    // look at the finished file: a page with a box must not have a single letter
    const again = await readPdf(blob);
    try { for (const i of flat) if ((await lettersOf(again, i)).letters.length || (await (await again.getPage(i + 1)).getAnnotations()).length) throw new Error("Something was left under a box"); } finally { again.destroy(); }

    // and at the whole document: can the same words be read somewhere else?
    const seen = new Map(), page = async (i) => { if (!seen.has(i)) seen.set(i, await lettersOf(pdf, i)); return seen.get(i); };
    const words = [], left = [];
    for (const b of boxes) { const w = wordsUnder(await page(b.page), b); if (w && !words.some((x) => x.toLowerCase() === w.toLowerCase())) words.push(w); }
    if (words.length && words.length <= 40) {
      const open = new Map(words.map((w) => [w, []])), hidden = (i, r) => boxes.some((b) => b.page === i && r.x + r.w / 2 > b.x && r.x + r.w / 2 < b.x + b.w && r.y + r.h / 2 > b.y && r.y + r.h / 2 < b.y + b.h);
      for (let i = 0; i < pages.length; i++) {
        if (signal?.aborted) return null;
        const p = await page(i);
        for (const w of words) if (findOn(p, w, { whole: true }).some((parts) => parts.some((r) => !hidden(i, r)))) open.get(w).push(i);
        progress?.(0.85 + (0.15 * (i + 1)) / pages.length);
      }
      open.forEach((list, w) => list.length && left.push([w, list]));
    }
    return { blob, extra: extra.sort((a, b) => a - b), words, left };
  } finally { pdf.destroy(); }
}
