// Writing and drawing on pages. Everything is measured in points (72 to an inch)
// from the bottom left corner of the page as it is SEEN, also when the page is
// turned or cut in the file.
//
//   const ink = await painter(doc);
//   await ink.learn("Straße, Łódź, 東京");        // brings the letters that are needed
//   const s = ink.sheet(page);                   // s.W and s.H are its size
//   s.text("Hello", 40, 40, { size: 12, color: "#333333", align: "center" });
//   s.end();                                     // or end({ behind: true })
//
// Text stays text for all alphabets the font has (Latin, Greek, Cyrillic); the
// others are drawn by the browser and put in as sharp pictures.
import { problem } from "../../problem.js";
import { fontFile } from "./fontFile.js";

const STANDARD = {
  sans: ["Helvetica", "Helvetica-Bold", "Helvetica-Oblique", "Helvetica-BoldOblique"],
  serif: ["Times-Roman", "Times-Bold", "Times-Italic", "Times-BoldItalic"],
  mono: ["Courier", "Courier-Bold", "Courier-Oblique", "Courier-BoldOblique"],
};
const OWN = ["LiberationSans-Regular", "LiberationSans-Bold", "LiberationSans-Italic", "LiberationSans-BoldItalic"];
const CSS = { sans: "Helvetica, Arial, sans-serif", serif: "'Times New Roman', Times, serif", mono: "'Courier New', Courier, monospace" };
const ownBytes = new Map();
async function loadOwn(i) {
  const url = await [() => import("pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf?url"), () => import("pdfjs-dist/standard_fonts/LiberationSans-Bold.ttf?url"), () => import("pdfjs-dist/standard_fonts/LiberationSans-Italic.ttf?url"), () => import("pdfjs-dist/standard_fonts/LiberationSans-BoldItalic.ttf?url")][i]();
  const r = await fetch(url.default);
  if (!r.ok) throw new Error("The font could not be loaded");
  return new Uint8Array(await r.arrayBuffer());
}
/** For scripts outside the browser: where the font comes from. */
export const useFonts = (get) => { for (const i of [0, 1, 2, 3]) ownBytes.set(i, get(OWN[i])); };

const styleOf = (o = {}) => (o.bold ? 1 : 0) + (o.italic ? 2 : 0);
export const cleanText = (s) => String(s ?? "").normalize("NFC").replace(/\t/g, "    ").replace(/[\u00a0\u2000-\u200a\u202f\u3000]/g, " ").replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u2028-\u202e\u2060\ufeff]/g, "");

export function rgbOf(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) problem(`I don't know the colour "${hex}". Write it like #ff8800.`);
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
}

/** The visible part of a page: its size as it is seen, and how that lies in the page. */
export function frameOf(page) {
  const m = page.getMediaBox(), c = page.getCropBox();
  const x = Math.max(m.x, c.x), y = Math.max(m.y, c.y);
  let w = Math.min(m.x + m.width, c.x + c.width) - x, h = Math.min(m.y + m.height, c.y + c.height) - y;
  const box = w > 0 && h > 0 ? { x, y, w, h } : { x: m.x, y: m.y, w: m.width, h: m.height };
  ({ w, h } = box);
  const turn = ((Math.round(page.getRotation().angle / 90) * 90) % 360 + 360) % 360;
  const toPage = { 0: [1, 0, 0, 1, box.x, box.y], 90: [0, 1, -1, 0, box.x + w, box.y], 180: [-1, 0, 0, -1, box.x + w, box.y + h], 270: [0, -1, 1, 0, box.x, box.y + h] }[turn];
  return { W: turn % 180 ? h : w, H: turn % 180 ? w : h, turn, box, toPage };
}
/** First m, then n. */
export const times = (m, n) => [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3], m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
export const inverse = ([a, b, c, d, e, f]) => { const k = a * d - b * c; return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k]; };
export const point = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/** Pixels (as from a canvas) as a picture in the file. `gray`: one value for each pixel. */
export function pixels(doc, { data, width, height }, { gray = false } = {}) {
  const n = width * height, c = doc.context, color = new Uint8Array(n * (gray ? 1 : 3)), alpha = new Uint8Array(n);
  let clear = false;
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    if (gray) color[i] = Math.round(0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]);
    else { color[i * 3] = data[p]; color[i * 3 + 1] = data[p + 1]; color[i * 3 + 2] = data[p + 2]; }
    alpha[i] = data[p + 3];
    if (alpha[i] !== 255) clear = true;
  }
  const base = { Type: "XObject", Subtype: "Image", Width: width, Height: height, BitsPerComponent: 8 };
  const mask = clear ? c.register(c.flateStream(alpha, { ...base, ColorSpace: "DeviceGray" })) : undefined;
  return c.register(c.flateStream(color, { ...base, ColorSpace: gray ? "DeviceGray" : "DeviceRGB", SMask: mask }));
}

let measuring;
const cssFont = (o, px) => `${o.italic ? "italic " : ""}${o.bold ? "bold " : ""}${px}px ${CSS[o.font] ?? CSS.sans}`;

const painters = new WeakMap();
export async function painter(doc) {
  if (painters.has(doc)) return painters.get(doc);
  const lib = await import("@cantoo/pdf-lib");
  const standard = new Map(), own = new Map();
  let winAnsi;
  const standardFont = (o) => {
    const name = (STANDARD[o.font] ?? STANDARD.sans)[styleOf(o)];
    if (!standard.has(name)) standard.set(name, { font: doc.embedStandardFont(name), widths: new Map() });
    winAnsi ??= new Set(standard.get(name).font.getCharacterSet());
    return standard.get(name);
  };
  const easy = (s) => { if (!winAnsi) standardFont({}); for (const ch of s) if (!winAnsi.has(ch.codePointAt(0))) return false; return true; };

  /** The pieces of a line, each with what writes it. */
  function pieces(text, o) {
    if (easy(text)) return text ? [{ text, by: standardFont(o) }] : [];
    const mine = own.get(styleOf(o)), out = [];
    for (const ch of text) {
      const code = ch.codePointAt(0), kind = mine?.set.has(code) && !/\p{M}|[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(ch) ? "own" : "pic", last = out.at(-1);
      // a space or a mark stays with the letters before it
      if (last && (last.kind === kind || (last.kind === "pic" && /[\s\p{M}\u200c\u200d\ufe0f]/u.test(ch)))) last.text += ch; else out.push({ kind, text: ch });
    }
    return out.map((p) => { const tail = p.kind === "pic" ? /\s*$/.exec(p.text)[0] : ""; return tail && p.text !== tail ? [{ ...p, text: p.text.slice(0, -tail.length) }, { kind: "own", text: tail }] : [p]; }).flat()
      .map((p) => (p.kind === "own" ? { text: p.text, by: mine ?? standardFont(o) } : { text: p.text }));
  }
  const widthOf = (p, size, o) => {
    if (!p.by) {
      measuring ??= document.createElement("canvas").getContext("2d");
      measuring.font = cssFont(o, 100);
      return (measuring.measureText(p.text).width / 100) * size;
    }
    let w = 0;
    for (const ch of p.text) { if (!p.by.widths.has(ch)) p.by.widths.set(ch, p.by.font.widthOfTextAtSize(ch, 1000)); w += p.by.widths.get(ch); }
    return (w * size) / 1000;
  };
  const width = (text, size, o = {}) => pieces(cleanText(text), o).reduce((n, p) => n + widthOf(p, size, o), 0);

  /** Brings the letters for a text that the standard fonts don't have. */
  async function learn(texts, styles = [{}]) {
    const all = [texts].flat().map(cleanText).join("");
    for (const o of styles) {
      const i = styleOf(o);
      if (own.has(i) || easy(all)) continue;
      if (!ownBytes.has(i)) ownBytes.set(i, await loadOwn(i));
      doc.registerFontkit(fontFile);
      const mark = Array.from({ length: 6 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join("");
      const font = await doc.embedFont(ownBytes.get(i), { subset: true, customName: `${mark}+${OWN[i]}` });
      own.set(i, { font, widths: new Map(), set: new Set(font.getCharacterSet()) });
    }
  }

  /** One font of the file that has all letters of a text, for form fields. */
  async function fontFor(text) {
    const s = cleanText(text);
    if (easy(s)) return standardFont({}).font;
    await learn([s]);
    const { font, set } = own.get(0), lost = [...s].find((ch) => !set.has(ch.codePointAt(0)));
    return lost ? problem(`A form field can't hold "${lost}" here. Letters of Latin, Greek and Cyrillic work. "Write on a PDF" can put any text on the page.`) : font;
  }

  /** Lines that fit a width. Words that are too long are cut. */
  function wrap(text, size, max, o = {}) {
    const out = [];
    for (const para of String(text ?? "").replace(/\r\n?/g, "\n").split("\n")) {
      let line = "", w = 0;
      for (const word of cleanText(para).split(/(?<=\s)|(?<=[\u3000-\u9fff\uff00-\uffef])(?=\S)/u)) {
        const ww = width(word, size, o), bare = width(word.trimEnd(), size, o);
        if (line && w + bare > max) { out.push(line.trimEnd()); line = ""; w = 0; }
        if (bare > max) {
          for (const ch of word) { const cw = width(ch, size, o); if (line && w + cw > max) { out.push(line); line = ""; w = 0; } line += ch; w += cw; }
        } else { line += word; w += ww; }
      }
      out.push(line.trimEnd());
    }
    return out;
  }

  class Sheet {
    constructor(page) { this.page = page; this.frame = frameOf(page); this.W = this.frame.W; this.H = this.frame.H; this.ops = []; this.names = new Map(); page.node.normalize(); }
    key(kind, thing, make) { const id = typeof thing === "string" ? `${kind}${thing}` : thing; if (!this.names.has(id)) this.names.set(id, make()); return this.names.get(id); }
    look(opacity = 1, blend) {
      if (opacity >= 1 && !blend) return;
      const name = this.key("G", `${opacity}${blend ?? ""}`, () => this.page.node.newExtGState("GS", doc.context.obj({ Type: "ExtGState", ca: opacity, CA: opacity, BM: blend })));
      this.ops.push(lib.setGraphicsState(name));
    }
    /** Draws between q and Q, at a place, turned by some degrees. */
    at(x, y, angle, draw, opacity, blend) {
      const r = ((angle ?? 0) * Math.PI) / 180, cos = Math.cos(r), sin = Math.sin(r);
      this.ops.push(lib.pushGraphicsState(), lib.concatTransformationMatrix(cos, sin, -sin, cos, x, y));
      this.look(opacity, blend);
      draw();
      this.ops.push(lib.popGraphicsState());
      return this;
    }
    text(str, x, y, o = {}) {
      const text = cleanText(str), { size = 12, color = "#000000", opacity, angle, align = "left", middle = false } = o;
      if (!text.trim()) return this;
      const list = pieces(text, o).map((p) => ({ ...p, w: widthOf(p, size, o) })), w = list.reduce((n, p) => n + p.w, 0);
      let at = align === "center" ? -w / 2 : align === "right" ? -w : 0;
      const down = middle ? -0.35 * size : 0;
      return this.at(x, y, angle, () => {
        this.ops.push(lib.setFillingRgbColor(...rgbOf(color)));
        for (const p of list) {
          if (p.by) {
            const name = this.key("F", p.by, () => this.page.node.newFontDictionary("F", p.by.font.ref));
            this.ops.push(lib.beginText(), lib.setFontAndSize(name, size), lib.moveText(at, down), lib.showText(p.by.font.encodeText(p.text)), lib.endText());
          } else this.wordPicture(p, at, down, size, color, o);
          at += p.w;
        }
      }, opacity);
    }
    wordPicture(p, x, y, size, color, o) {
      const k = Math.min(8, Math.max(3, 300 / size)), up = 1.2, down = 0.45, c = document.createElement("canvas");
      const w = p.w + size * 0.4, h = size * (up + down);
      c.width = Math.max(1, Math.ceil(w * k)); c.height = Math.max(1, Math.ceil(h * k));
      const g = c.getContext("2d");
      g.scale(c.width / w, c.height / h); g.font = cssFont(o, size); g.fillStyle = color; g.textBaseline = "alphabetic";
      g.fillText(p.text, size * 0.2, size * up);
      this.image(pixels(doc, g.getImageData(0, 0, c.width, c.height)), x - size * 0.2, y - size * down, w, h);
    }
    /** A picture that is in the file already, by its reference. */
    image(ref, x, y, w, h, { opacity, angle } = {}) {
      const name = this.key("X", ref, () => this.page.node.newXObject("Im", ref));
      return this.at(x, y, angle, () => this.ops.push(lib.concatTransformationMatrix(w, 0, 0, h, 0, 0), lib.drawObject(name)), opacity);
    }
    /** A page made with uprightPage(), its lower left corner at x, y. */
    form(ref, x, y, scale = 1, { opacity, angle, clip } = {}) {
      const name = this.key("X", ref, () => this.page.node.newXObject("Pg", ref));
      return this.at(x, y, angle, () => { if (clip) this.ops.push(lib.rectangle(...clip), lib.clip(), lib.endPath()); this.ops.push(lib.concatTransformationMatrix(scale, 0, 0, scale, 0, 0), lib.drawObject(name)); }, opacity);
    }
    rect(x, y, w, h, { fill, stroke, width: line = 1, opacity, radius = 0, blend, dash } = {}) {
      return this.at(x, y, 0, () => {
        this.paintWith(fill, stroke, line, dash);
        const r = Math.min(radius, w / 2, h / 2), k = r * 0.5523;
        if (!r) this.ops.push(lib.rectangle(0, 0, w, h));
        else this.ops.push(lib.moveTo(r, 0), lib.lineTo(w - r, 0), lib.appendBezierCurve(w - r + k, 0, w, r - k, w, r), lib.lineTo(w, h - r), lib.appendBezierCurve(w, h - r + k, w - r + k, h, w - r, h), lib.lineTo(r, h), lib.appendBezierCurve(r - k, h, 0, h - r + k, 0, h - r), lib.lineTo(0, r), lib.appendBezierCurve(0, r - k, r - k, 0, r, 0), lib.closePath());
        this.finish(fill, stroke);
      }, opacity, blend);
    }
    /** Several shapes filled at once: where two lie on each other they are painted once. */
    shapes(list, { fill, blend } = {}) {
      if (!list.length) return this;
      return this.at(0, 0, 0, () => {
        this.paintWith(fill);
        for (const c of list) { const turn = c.reduce((s, [x, y], i) => { const [u, v] = c[(i + 1) % c.length]; return s + x * v - u * y; }, 0); (turn < 0 ? [...c].reverse() : c).forEach((p, i) => this.ops.push(i ? lib.lineTo(...p) : lib.moveTo(...p))); this.ops.push(lib.closePath()); }
        this.finish(fill);
      }, 1, blend);
    }
    ellipse(x, y, rx, ry, { fill, stroke, width: line = 1, opacity } = {}) {
      const kx = rx * 0.5523, ky = ry * 0.5523;
      return this.at(x, y, 0, () => { this.paintWith(fill, stroke, line); this.ops.push(lib.moveTo(rx, 0), lib.appendBezierCurve(rx, ky, kx, ry, 0, ry), lib.appendBezierCurve(-kx, ry, -rx, ky, -rx, 0), lib.appendBezierCurve(-rx, -ky, -kx, -ry, 0, -ry), lib.appendBezierCurve(kx, -ry, rx, -ky, rx, 0), lib.closePath()); this.finish(fill, stroke); }, opacity);
    }
    /** Points joined by lines; `curve` rounds the corners, as for handwriting. */
    path(points, { fill, stroke, width: line = 1, opacity, curve = false, close = false, dash, blend } = {}) {
      if (!points.length) return this;
      return this.at(0, 0, 0, () => {
        this.paintWith(fill, stroke, line, dash);
        this.ops.push(lib.setLineCap(1), lib.setLineJoin(1), lib.moveTo(...points[0]));
        if (points.length === 1) this.ops.push(lib.lineTo(points[0][0] + 0.01, points[0][1]));
        else if (!curve || points.length === 2) points.slice(1).forEach((p) => this.ops.push(lib.lineTo(...p)));
        else {
          let from = points[0];
          for (let i = 1; i < points.length; i++) {
            const [cx, cy] = points[i], to = i === points.length - 1 ? points[i] : [(cx + points[i + 1][0]) / 2, (cy + points[i + 1][1]) / 2];
            this.ops.push(lib.appendBezierCurve(from[0] + (2 / 3) * (cx - from[0]), from[1] + (2 / 3) * (cy - from[1]), to[0] + (2 / 3) * (cx - to[0]), to[1] + (2 / 3) * (cy - to[1]), ...to));
            from = to;
          }
        }
        if (close) this.ops.push(lib.closePath());
        this.finish(fill, stroke);
      }, opacity, blend);
    }
    line(x1, y1, x2, y2, o = {}) { return this.path([[x1, y1], [x2, y2]], { stroke: "#000000", ...o }); }
    paintWith(fill, stroke, line, dash) {
      if (fill) this.ops.push(lib.setFillingRgbColor(...rgbOf(fill)));
      if (stroke) this.ops.push(lib.setStrokingRgbColor(...rgbOf(stroke)), lib.setLineWidth(line));
      if (dash) this.ops.push(lib.setDashPattern(dash, 0));
    }
    finish(fill, stroke) { this.ops.push(fill && stroke ? lib.fillAndStroke() : fill ? lib.fill() : stroke ? lib.stroke() : lib.endPath()); }
    end({ behind = false } = {}) {
      if (!this.ops.length) return;
      const ref = doc.context.register(doc.context.contentStream([lib.pushGraphicsState(), lib.concatTransformationMatrix(...this.frame.toPage), ...this.ops, lib.popGraphicsState()]));
      const list = this.page.node.normalizedEntries().Contents;
      if (behind && list) list.insert(0, ref); else this.page.node.addContentStream(ref);
      this.ops = [];
    }
  }
  const ink = { doc, lib, learn, width, wrap, fontFor, sheet: (page) => new Sheet(page) };
  painters.set(doc, ink);
  return ink;
}

// ── Notes, fields and other things that lie on a page ──────────
const COORDS = ["Rect", "QuadPoints", "Vertices", "L", "CL"];

/** Moves what lies on a page along with its content. */
export async function moveNotes(page, m) {
  const { PDFArray, PDFDict, PDFName, PDFNumber } = await import("@cantoo/pdf-lib"), c = page.doc.context;
  const move = (list) => { const v = list.asArray().map((o) => c.lookup(o)), out = PDFArray.withContext(c); for (let i = 0; i + 1 < v.length; i += 2) point(m, v[i].asNumber(), v[i + 1].asNumber()).forEach((n) => out.push(PDFNumber.of(n))); return out; };
  for (const r of page.node.Annots()?.asArray() ?? []) {
    const a = c.lookup(r);
    if (!(a instanceof PDFDict)) continue;
    for (const k of COORDS) { const v = a.lookup(PDFName.of(k)); if (v instanceof PDFArray) a.set(PDFName.of(k), move(v)); }
    const rect = a.lookup(PDFName.of("Rect"));
    if (rect instanceof PDFArray) { const [x1, y1, x2, y2] = rect.asArray().map((n) => n.asNumber()); a.set(PDFName.of("Rect"), c.obj([Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)])); }
    const inks = a.lookup(PDFName.of("InkList"));
    if (inks instanceof PDFArray) a.set(PDFName.of("InkList"), c.obj(inks.asArray().map((l) => move(c.lookup(l)))));
  }
}

/** Makes notes and fields a fixed part of the page, looking just as they do now. `which` picks them by their kind. */
export async function burnNotes(page, which = () => true) {
  const lib = await import("@cantoo/pdf-lib"), { PDFDict, PDFName, PDFArray, PDFStream, PDFRef } = lib;
  const N = (s) => PDFName.of(s), c = page.doc.context, list = page.node.Annots(), ops = [], stay = [];
  let done = 0;
  for (const r of list?.asArray() ?? []) {
    const a = c.lookup(r), kind = a instanceof PDFDict ? a.lookup(N("Subtype"))?.decodeText?.() : null;
    if (!kind || !which(kind, a)) { if (kind) stay.push(r); continue; }
    const flags = a.lookup(N("F"))?.asNumber?.() ?? 0, rect = a.lookup(N("Rect")), looks = a.lookup(N("AP"));
    if (kind === "Popup" || flags & 0b100010 || !(rect instanceof PDFArray) || !(looks instanceof PDFDict)) continue;
    let ref = looks.get(N("N")), look = c.lookup(ref);
    if (look instanceof PDFDict && !(look instanceof PDFStream)) {
      const parent = a.lookup(N("Parent")), state = a.lookup(N("AS")) ?? a.lookup(N("V")) ?? (parent instanceof PDFDict ? parent.lookup(N("V")) : null) ?? N("Off");
      ref = state instanceof PDFName ? look.get(state) : null; look = c.lookup(ref ?? undefined);
    }
    if (!(look instanceof PDFStream)) continue;
    const nums = (o, or) => (o instanceof PDFArray ? o.asArray().map((n) => c.lookup(n).asNumber()) : or);
    const [x1, y1, x2, y2] = nums(rect), box = nums(look.dict.lookup(N("BBox")), [0, 0, Math.abs(x2 - x1), Math.abs(y2 - y1)]), m = nums(look.dict.lookup(N("Matrix")), [1, 0, 0, 1, 0, 0]);
    const corners = [[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]].map((p) => point(m, ...p));
    const bx = Math.min(...corners.map((p) => p[0])), by = Math.min(...corners.map((p) => p[1])), bw = Math.max(...corners.map((p) => p[0])) - bx, bh = Math.max(...corners.map((p) => p[1])) - by;
    if (!bw || !bh) continue;
    if (!look.dict.has(N("Subtype"))) look.dict.set(N("Subtype"), N("Form"));
    const sx = Math.abs(x2 - x1) / bw, sy = Math.abs(y2 - y1) / bh, name = page.node.newXObject("Note", ref instanceof PDFRef ? ref : c.register(look));
    if (kind === "Highlight") ops.push(lib.pushGraphicsState(), lib.setGraphicsState(page.node.newExtGState("GS", c.obj({ Type: "ExtGState", BM: "Multiply" }))));
    ops.push(lib.pushGraphicsState(), lib.concatTransformationMatrix(sx, 0, 0, sy, Math.min(x1, x2) - bx * sx, Math.min(y1, y2) - by * sy), lib.drawObject(name), lib.popGraphicsState());
    if (kind === "Highlight") ops.push(lib.popGraphicsState());
    done += 1;
  }
  if (list) page.node.set(N("Annots"), c.obj(stay));
  if (ops.length) page.node.addContentStream(c.register(c.contentStream(ops)));
  return done;
}

const copiers = new WeakMap();
/** What brings things of one document into another: one for each pair, so that a font that all pages share is copied once. */
async function copierOf(from, out, lib) {
  if (!copiers.has(out)) copiers.set(out, new Map());
  const all = copiers.get(out);
  if (!all.has(from.context)) {
    for (const p of from.getPages()) await burnNotes(p); // first, because it changes things that pages share
    all.set(from.context, lib.PDFObjectCopier.for(from.context, out.context));
  }
  return all.get(from.context);
}
/** A page of any document as one drawing in `out`, upright, its corner at 0, 0: { ref, W, H }. ref is null for an empty page. */
export async function uprightPage(out, page, cut) {
  const lib = await import("@cantoo/pdf-lib"), other = page.doc !== out;
  if (!other) await burnNotes(page);
  const copier = other ? await copierOf(page.doc, out, lib) : null;
  const f = frameOf(page), { box } = f, b = cut ?? { left: box.x, bottom: box.y, right: box.x + box.w, top: box.y + box.h };
  if (!page.node.normalizedEntries().Contents) return { ref: null, W: f.W, H: f.H };
  const form = await lib.PDFPageEmbedder.for(copier ? copier.copy(page.node) : page.node, b, inverse(f.toPage));
  return { ref: await form.embedIntoContext(out.context), W: f.W, H: f.H }; // now, before anything else changes the page
}

/** Puts the content of a page, moved and scaled, on a page of another size. m and the size are as seen. */
export async function reseat(page, m, W, H) {
  const lib = await import("@cantoo/pdf-lib"), { PDFName } = lib, doc = page.doc, c = doc.context;
  const f = frameOf(page), { box } = f, side = f.turn % 180;
  // seen -> page, for the new page: the same turn, a corner at 0, 0
  const [w, h] = side ? [H, W] : [W, H];
  const toPage = { 0: [1, 0, 0, 1, 0, 0], 90: [0, 1, -1, 0, w, 0], 180: [-1, 0, 0, -1, w, h], 270: [0, -1, 1, 0, 0, h] }[f.turn];
  const all = times(times(inverse(f.toPage), m), toPage);
  if (page.node.normalizedEntries().Contents) {
    const form = await doc.embedPage(page, { left: box.x, bottom: box.y, right: box.x + box.w, top: box.y + box.h }, [1, 0, 0, 1, 0, 0]);
    await form.embed();
    page.node.set(PDFName.of("Resources"), c.obj({ XObject: { Pg: form.ref }, Font: {}, ExtGState: {} }));
    page.node.set(PDFName.of("Contents"), c.obj([c.register(c.contentStream([lib.pushGraphicsState(), lib.concatTransformationMatrix(...all), lib.drawObject("Pg"), lib.popGraphicsState()]))]));
  }
  await moveNotes(page, all);
  for (const k of ["CropBox", "BleedBox", "TrimBox", "ArtBox"]) page.node.delete(PDFName.of(k));
  page.node.set(PDFName.of("MediaBox"), c.obj([0, 0, w, h]));
  page.node.set(PDFName.of("CropBox"), c.obj([0, 0, w, h])); // one from above in the tree must not count
}
