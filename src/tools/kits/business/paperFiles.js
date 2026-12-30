// A drawing of paper.js as a PDF with real text, or as a picture.
import { canvas, toBlob } from "../../parts/pictures.js";
import { FAMILY, cssFont, partsOf, rgbOf, widthOf } from "./paper.js";

const round = (x, y, w, h, r0) => { const r = Math.min(r0, w / 2, h / 2); return `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`; };
export const roundRect = round;

const pictures = new Map();
function picture(src) {
  if (!pictures.has(src)) { const i = new Image(); i.src = src; pictures.set(src, i.decode().then(() => i)); }
  return pictures.get(src);
}

/** A page as a picture, `scale` pixels for every point. */
export async function toCanvas(page, scale = 2, { back = page.back } = {}) {
  const c = canvas(page.w * scale, page.h * scale), x = c.getContext("2d");
  const pics = new Map(await Promise.all([...new Set(page.ops.filter((o) => o.t === "img").map((o) => o.src))].map(async (s) => [s, await picture(s)])));
  if (back) { x.fillStyle = back; x.fillRect(0, 0, c.width, c.height); }
  x.scale(scale, scale);
  x.imageSmoothingQuality = "high";
  const paint = (p, o) => { if (o.fill) { x.fillStyle = o.fill; x.fill(p); } if (o.stroke) { x.strokeStyle = o.stroke; x.lineWidth = o.lw ?? 0.75; x.lineCap = o.cap ?? "butt"; x.setLineDash(o.dash ?? []); x.stroke(p); } };
  for (const o of page.ops) {
    x.save();
    if (o.t === "rect") paint(new Path2D(o.r ? round(o.x, o.y, o.w, o.h, o.r) : `M${o.x} ${o.y}h${o.w}v${o.h}h${-o.w}z`), o);
    if (o.t === "line") paint(new Path2D(`M${o.x1} ${o.y1}L${o.x2} ${o.y2}`), o);
    if (o.t === "path") { x.translate(o.x, o.y); x.scale(o.k, o.k); paint(new Path2D(o.d), { ...o, lw: (o.lw ?? 0.75) / o.k }); }
    if (o.t === "img") x.drawImage(pics.get(o.src), o.x, o.y, o.w, o.h);
    if (o.t === "text") {
      x.translate(o.x, o.y); x.rotate((-o.turn * Math.PI) / 180);
      x.font = cssFont(o, o.size); x.fillStyle = o.color;
      if ("letterSpacing" in x) x.letterSpacing = `${o.track}px`;
      const w = x.measureText(o.s).width;
      if (w > 0) x.scale(o.w / w, 1);
      x.fillText(o.s, 0, 0);
    }
    x.restore();
  }
  return c;
}
export const toPng = async (page, scale, o) => toBlob(await toCanvas(page, scale, o));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
/** A page as an SVG file, for a print shop or a drawing program. */
export function toSvg(page) {
  const n = (v) => Math.round(v * 1000) / 1000, look = (o) => ` fill="${o.fill ?? "none"}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${n((o.lw ?? 0.75) / (o.k ?? 1))}"${o.dash ? ` stroke-dasharray="${o.dash.join(" ")}"` : ""}` : ""}`;
  const one = (o) => {
    if (o.t === "text") return `<text x="${n(o.x)}" y="${n(o.y)}" font-family="${esc(FAMILY[o.font])}" font-size="${n(o.size)}"${o.bold ? ' font-weight="700"' : ""}${o.italic ? ' font-style="italic"' : ""}${o.track ? ` letter-spacing="${o.track}"` : ""} fill="${o.color}" textLength="${n(o.w)}" lengthAdjust="spacingAndGlyphs"${o.turn ? ` transform="rotate(${-o.turn} ${n(o.x)} ${n(o.y)})"` : ""}>${esc(o.s)}</text>`;
    if (o.t === "rect") return o.r ? `<path d="${round(o.x, o.y, o.w, o.h, o.r)}"${look(o)}/>` : `<rect x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}"${look(o)}/>`;
    if (o.t === "line") return `<path d="M${n(o.x1)} ${n(o.y1)}L${n(o.x2)} ${n(o.y2)}"${look(o)}/>`;
    if (o.t === "path") return `<path transform="translate(${n(o.x)} ${n(o.y)}) scale(${n(o.k)})" d="${o.d}"${look(o)}/>`;
    return `<image href="${esc(o.src)}" x="${n(o.x)}" y="${n(o.y)}" width="${n(o.w)}" height="${n(o.h)}"/>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${n(page.w)}pt" height="${n(page.h)}pt" viewBox="0 0 ${n(page.w)} ${n(page.h)}">${page.back ? `<rect width="100%" height="100%" fill="${page.back}"/>` : ""}${page.ops.map(one).join("")}</svg>`;
}

// Letters the PDF fonts don't have become a small font of their own: each one a
// picture of what this browser draws, with the real letters behind it, so that
// they can be found, marked and copied like the rest.
class Drawn {
  constructor(lib, doc) { Object.assign(this, { lib, doc, fonts: [] }); }
  glyph(s, style) {
    const em = style.size > 24 ? 640 : 256, key = `${style.font}|${style.bold}|${style.italic}|${em}|${s}`;
    for (const f of this.fonts) if (f.glyphs.has(key)) return { font: f, glyph: f.glyphs.get(key) };
    let font = this.fonts.at(-1);
    if (!font || font.glyphs.size > 250) this.fonts.push(font = { ref: this.doc.context.nextRef(), name: `Own${this.fonts.length}`, glyphs: new Map() });
    const glyph = { code: font.glyphs.size + 1, s, ...this.draw(s, style, em) };
    font.glyphs.set(key, glyph);
    return { font, glyph };
  }
  draw(s, style, em) {
    const probe = canvas(1, 1).getContext("2d");
    probe.font = cssFont(style, em);
    const m = probe.measureText(s), left = Math.ceil(m.actualBoundingBoxLeft) + 2, up = Math.ceil(m.actualBoundingBoxAscent) + 2;
    const w = Math.max(1, left + Math.ceil(m.actualBoundingBoxRight) + 2), h = Math.max(1, up + Math.ceil(m.actualBoundingBoxDescent) + 2);
    const c = canvas(w, h), x = c.getContext("2d", { willReadFrequently: true });
    x.font = cssFont(style, em);
    x.fillText(s, left, up);
    const px = x.getImageData(0, 0, w, h).data, row = Math.ceil(w / 8), bits = new Uint8Array(row * h).fill(255);
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (px[(y * w + i) * 4 + 3] > 127) bits[y * row + (i >> 3)] &= ~(128 >> (i & 7));
    const k = 1000 / em;
    return { bits, w, h, width: m.width * k, box: [-left * k, -(h - up) * k, (w - left) * k, up * k] };
  }
  finish() {
    const { PDFName, PDFNumber, PDFString } = this.lib, { context } = this.doc;
    const n = (v) => PDFNumber.of(Math.round(v * 100) / 100);
    for (const f of this.fonts) {
      const procs = {}, pics = {}, widths = [], names = [PDFNumber.of(1)], says = [];
      for (const g of f.glyphs.values()) {
        const name = `g${g.code}`, [a, b, c, d] = g.box.map((v) => v.toFixed(2));
        pics[name] = context.register(context.flateStream(g.bits, { Type: "XObject", Subtype: "Image", Width: g.w, Height: g.h, ImageMask: true, BitsPerComponent: 1 }));
        procs[name] = context.register(context.flateStream(`${g.width.toFixed(2)} 0 ${a} ${b} ${c} ${d} d1 q ${(c - a).toFixed(2)} 0 0 ${(d - b).toFixed(2)} ${a} ${b} cm /${name} Do Q`));
        widths.push(n(g.width)); names.push(PDFName.of(name));
        says.push(`<${g.code.toString(16).padStart(2, "0")}> <${Array.from({ length: g.s.length }, (_, i) => g.s.charCodeAt(i).toString(16).padStart(4, "0")).join("")}>`);
      }
      const map = ["/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapType 2 def /CMapName /Own def 1 begincodespacerange <00> <ff> endcodespacerange"];
      for (let i = 0; i < says.length; i += 100) map.push(`${Math.min(100, says.length - i)} beginbfchar`, ...says.slice(i, i + 100), "endbfchar");
      map.push("endcmap CMapName currentdict /CMap defineresource pop end end");
      context.assign(f.ref, context.obj({
        Type: "Font", Subtype: "Type3", Name: PDFString.of(f.name), FontBBox: [0, 0, 0, 0], FontMatrix: [0.001, 0, 0, 0.001, 0, 0], FirstChar: 1, LastChar: widths.length, Widths: widths,
        Encoding: { Type: "Encoding", Differences: names }, CharProcs: procs, Resources: { XObject: pics }, ToUnicode: context.register(context.flateStream(map.join("\n"))),
      }));
    }
  }
}

const FONTS = { sans: ["Helvetica", "HelveticaBold", "HelveticaOblique", "HelveticaBoldOblique"], serif: ["TimesRoman", "TimesRomanBold", "TimesRomanItalic", "TimesRomanItalic"], mono: ["Courier", "CourierBold", "CourierOblique", "CourierBoldOblique"] };

/** Pages as one PDF file. */
export async function toPdf(pages, { title = "", author = "" } = {}) {
  const lib = await import("@cantoo/pdf-lib");
  const { PDFDocument, PDFHexString, StandardFonts, rgb } = lib;
  const doc = await PDFDocument.create();
  if (title) doc.setTitle(title, { showInWindowTitleBar: true });
  if (author) doc.setAuthor(author);
  doc.setProducer("pdf-lib"); doc.setCreator("pdf-lib");
  const own = new Drawn(lib, doc), fonts = new Map(), pics = new Map();
  const fontOf = async (o) => { const name = FONTS[o.font][(o.bold ? 1 : 0) + (o.italic ? 2 : 0)]; if (!fonts.has(name)) fonts.set(name, await doc.embedFont(StandardFonts[name])); return fonts.get(name); };
  const color = (c) => { const [r, g, b] = rgbOf(c); return rgb(r / 255, g / 255, b / 255); };
  for (const p of pages) {
    const page = doc.addPage([p.w, p.h]), H = p.h, used = new Map();
    if (p.back && p.back !== "#ffffff") page.drawRectangle({ x: 0, y: 0, width: p.w, height: H, color: color(p.back) });
    const nameOf = (ref, name) => { if (!used.has(ref)) used.set(ref, page.node.newFontDictionary(name, ref)); return used.get(ref); };
    const look = (o) => ({ color: o.fill ? color(o.fill) : undefined, borderColor: o.stroke ? color(o.stroke) : undefined, borderWidth: o.stroke ? o.lw ?? 0.75 : 0, borderDashArray: o.dash });
    for (const o of p.ops) {
      if (o.t === "rect" && o.r) page.drawSvgPath(round(o.x, o.y, o.w, o.h, o.r), { x: 0, y: H, ...look(o) });
      else if (o.t === "rect") page.drawRectangle({ x: o.x, y: H - o.y - o.h, width: o.w, height: o.h, ...look(o) });
      else if (o.t === "line") page.drawLine({ start: { x: o.x1, y: H - o.y1 }, end: { x: o.x2, y: H - o.y2 }, thickness: o.lw, color: color(o.stroke), dashArray: o.dash });
      else if (o.t === "path") page.drawSvgPath(o.d, { x: o.x, y: H - o.y, scale: o.k, ...look(o), borderWidth: o.stroke ? (o.lw ?? 0.75) / o.k : 0 });
      else if (o.t === "img") {
        if (!pics.has(o.src)) pics.set(o.src, o.src.startsWith("data:image/png") ? await doc.embedPng(o.src) : await doc.embedJpg(o.src));
        page.drawImage(pics.get(o.src), { x: o.x, y: H - o.y - o.h, width: o.w, height: o.h });
      } else if (o.t === "text") {
        const a = (o.turn * Math.PI) / 180, [cos, sin] = [Math.cos(a), Math.sin(a)], [r, g, b] = rgbOf(o.color);
        const ops = [lib.pushGraphicsState(), lib.beginText(), lib.setFillingRgbColor(r / 255, g / 255, b / 255), lib.setCharacterSpacing(o.track)];
        let at = 0;
        for (const part of partsOf(o.s)) {
          const [name, code] = part.plain
            ? await fontOf(o).then((f) => [nameOf(f.ref, f.name), f.encodeText(part.s)])
            : (({ font, glyph }) => [nameOf(font.ref, font.name), PDFHexString.of(glyph.code.toString(16).padStart(2, "0"))])(own.glyph(part.s, o));
          ops.push(lib.setFontAndSize(name, o.size), lib.setTextMatrix(cos, sin, -sin, cos, o.x + at * cos, H - o.y + at * sin), lib.showText(code));
          at += widthOf(part.s, o);
        }
        page.pushOperators(...ops, lib.endText(), lib.popGraphicsState());
      }
    }
  }
  own.finish();
  return new Blob([await doc.save()], { type: "application/pdf" });
}
