// Pages as pictures, and back: drawing them, putting pictures on pages, and a
// layer of text that can't be seen but can be searched and copied.
import { canvas, toBlob } from "../../parts/pictures.js";
import { point, times } from "./paint.js";

const MOST_PIXELS = 16e6; // a phone gives up above this

/** Draws page i (from 0). scale 1 is 72 pixels to an inch. */
export async function drawPage(pdf, i, { scale = 1, width, back = "#ffffff" } = {}) {
  const page = await pdf.getPage(i + 1), one = page.getViewport({ scale: 1 });
  if (width) scale = width / one.width;
  scale = Math.min(scale, Math.sqrt(MOST_PIXELS / (one.width * one.height)));
  const viewport = page.getViewport({ scale }), c = canvas(viewport.width, viewport.height);
  // pdf.js makes a canvas it gets without see-through parts; one with its brush taken out stays as it is
  await page.render({ ...(/^rgba/.test(back) ? { canvas: null, canvasContext: c.getContext("2d") } : { canvas: c }), viewport, background: back }).promise;
  page.cleanup();
  return Object.assign(c, { W: one.width, H: one.height, scale });
}

const seeThrough = (img) => {
  if (img?.bitmap) { const c = canvas(24, 24), x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img.bitmap, 0, 0, 24, 24); const { data } = x.getImageData(0, 0, 24, 24); for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true; return false; }
  if (img?.data && img.kind === 3) for (let i = 3; i < img.data.length; i += 4 * 97) if (img.data[i] < 250) return true;
  return false;
};
/** Where the photos and drawings of a page lie, as corners from the bottom left: [[[x, y] × 4], …]. Without small signs, see-through logos, and a scan that is the whole page. */
export async function picturesAt(pdf, i) {
  const { OPS } = await import("pdfjs-dist"), page = await pdf.getPage(i + 1), view = page.getViewport({ scale: 1 }), { fnArray, argsArray } = await page.getOperatorList(), out = [], stack = [];
  const find = (id) => Promise.race([new Promise((ok) => (id.startsWith("g_") ? page.commonObjs : page.objs).get(id, ok)), new Promise((ok) => setTimeout(ok, 3000))]);
  let m = [1, 0, 0, 1, 0, 0];
  for (let n = 0; n < fnArray.length; n++) {
    const a = argsArray[n], op = fnArray[n];
    if (op === OPS.save || op === OPS.beginGroup) stack.push(m);
    else if (op === OPS.restore || op === OPS.endGroup || op === OPS.paintFormXObjectEnd || op === OPS.endAnnotation) m = stack.pop() ?? m;
    else if (op === OPS.transform) m = times(a, m);
    else if (op === OPS.paintFormXObjectBegin) { stack.push(m); if (a[0]) m = times(a[0], m); }
    else if (op === OPS.beginAnnotation) { stack.push(m); m = times(a[3] ?? [1, 0, 0, 1, 0, 0], a[2] ?? [1, 0, 0, 1, 0, 0]); }
    else if (op === OPS.paintImageXObject || op === OPS.paintInlineImageXObject) {
      const all = times(m, view.transform), c = [[0, 0], [1, 0], [1, 1], [0, 1]].map((p) => point(all, ...p)), area = Math.abs(c.reduce((s, [x, y], k) => { const [u, v] = c[(k + 1) % 4]; return s + x * v - u * y; }, 0)) / 2;
      const img = typeof a[0] === "string" ? await find(a[0]) : a[0];
      if (area < 1200 || (img?.width ?? 99) < 32 || (img?.height ?? 99) < 32 || area > 0.85 * view.width * view.height || seeThrough(img)) continue;
      out.push(c.map(([x, y]) => [x, view.height - y]));
    }
  }
  page.cleanup();
  return out;
}

/** The words of a page with their places as seen, from the bottom left: { str, x, y, w, size, angle, rtl, eol }. */
export async function wordsAt(pdf, i) {
  const page = await pdf.getPage(i + 1), view = page.getViewport({ scale: 1 }), [a, b, c, d, e, f] = view.transform;
  const { items } = await page.getTextContent();
  return items.filter((t) => t.str !== undefined).map((t) => {
    const m = t.transform, x = [a * m[0] + c * m[1], b * m[0] + d * m[1], a * m[2] + c * m[3], b * m[2] + d * m[3], a * m[4] + c * m[5] + e, b * m[4] + d * m[5] + f];
    return { str: t.str, x: x[4], y: view.height - x[5], w: t.width * (view.scale || 1), size: Math.hypot(x[2], x[3]) || Math.abs(t.height) || 10, angle: -Math.atan2(x[1], x[0]), rtl: t.dir === "rtl", eol: !!t.hasEOL, font: t.fontName };
  });
}

/** Text without shapes, over a picture of it. close() writes the fonts and has to come last. */
export async function hiddenText(doc) {
  const lib = await import("@cantoo/pdf-lib"), c = doc.context, fonts = [];
  const place = (ch) => {
    for (const f of fonts) { if (f.codes.has(ch)) return [f, f.codes.get(ch)]; if (f.codes.size < 255) { f.codes.set(ch, f.codes.size + 1); return [f, f.codes.size]; } }
    fonts.push({ ref: c.nextRef(), codes: new Map([[ch, 1]]) });
    return [fonts.at(-1), 1];
  };
  return {
    add(page, items) {
      const ops = [], names = new Map();
      for (const t of items) {
        const letters = Array.from(t.str);
        if (!t.str.trim() || !(t.w > 0)) continue;
        if (t.rtl) letters.reverse();
        const cos = Math.cos(t.angle), sin = Math.sin(t.angle), runs = [];
        for (const ch of letters) { const [f, code] = place(ch), hex = code.toString(16).padStart(2, "0"); if (runs.at(-1)?.[0] === f) runs.at(-1)[1] += hex; else runs.push([f, hex]); }
        ops.push(lib.beginText(), lib.setCharacterSqueeze((100 * t.w) / (letters.length * t.size)), lib.setTextMatrix(cos, sin, -sin, cos, t.x, t.y));
        for (const [f, hex] of runs) {
          if (!names.has(f)) names.set(f, page.node.newFontDictionary("H", f.ref));
          ops.push(lib.setFontAndSize(names.get(f), t.size), lib.showText(lib.PDFHexString.of(hex)));
        }
        ops.push(lib.endText());
      }
      if (ops.length) page.node.addContentStream(c.register(c.contentStream([lib.pushGraphicsState(), ...ops, lib.popGraphicsState()])));
    },
    close() {
      if (!fonts.length) return;
      const shape = c.register(c.stream("1000 0 d0"));
      for (const f of fonts) {
        const all = [...f.codes], hex = (ch) => Array.from({ length: ch.length }, (_, i) => ch.charCodeAt(i).toString(16).padStart(4, "0")).join("");
        const lines = all.map(([ch, code]) => `<${code.toString(16).padStart(2, "0")}> <${hex(ch)}>`), blocks = [];
        for (let i = 0; i < lines.length; i += 100) blocks.push(`${lines.slice(i, i + 100).length} beginbfchar\n${lines.slice(i, i + 100).join("\n")}\nendbfchar`);
        const table = `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<00> <ff>\nendcodespacerange\n${blocks.join("\n")}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
        c.assign(f.ref, c.obj({
          Type: "Font", Subtype: "Type3", FontBBox: [0, -200, 1000, 900], FontMatrix: [0.001, 0, 0, 0.001, 0, 0], Resources: {}, FirstChar: 1, LastChar: all.length, Widths: all.map(() => 1000),
          CharProcs: Object.fromEntries(all.map(([, code]) => [`g${code}`, shape])), Encoding: { Type: "Encoding", Differences: [1, ...all.map(([, code]) => `g${code}`)] }, ToUnicode: c.register(c.flateStream(table)),
        }));
      }
    },
  };
}

/** Adds a page that is one picture. `size` in points. */
export async function picturePage(out, pic, [W, H], { type = "image/jpeg", quality = 0.8 } = {}) {
  const blob = pic instanceof Blob ? pic : await toBlob(pic, type, quality), bytes = new Uint8Array(await blob.arrayBuffer());
  const img = blob.type === "image/png" ? await out.embedPng(bytes) : await out.embedJpg(bytes), page = out.addPage([W, H]);
  await img.embed(); // packed now, not all of them at once when the file is saved
  page.drawImage(img, { x: 0, y: 0, width: W, height: H });
  return page;
}

/** One picture of a document as pixels, whatever way it is stored: a page that has nothing else is drawn. */
export async function drawPicture(doc, ref, { plain = false } = {}) {
  const { PDFDocument, PDFObjectCopier, PDFName, PDFNumber } = await import("@cantoo/pdf-lib"), { readPdf, asPdf } = await import("../../parts/pdf.js");
  const pic = doc.context.lookup(ref), N = (s) => PDFName.of(s), size = (k) => pic.dict.lookup(N(k), PDFNumber).asNumber();
  const w = size("Width"), h = size("Height"), one = await PDFDocument.create({ updateMetadata: false }), page = one.addPage([w, h]);
  const copy = PDFObjectCopier.for(doc.context, one.context).copy(ref);
  if (plain) one.context.lookup(copy).dict.delete(N("SMask"));
  page.node.normalize();
  const name = page.node.newXObject("Im", copy);
  page.node.addContentStream(one.context.register(one.context.stream(`q ${w} 0 0 ${h} 0 0 cm /${name.decodeText()} Do Q`)));
  const pdf = await readPdf(asPdf(await one.save()));
  try { return await drawPage(pdf, 0, { back: "rgba(0,0,0,0)" }); } finally { pdf.destroy(); }
}
