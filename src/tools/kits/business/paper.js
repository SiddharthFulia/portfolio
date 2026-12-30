// Pages that are drawn once and look the same on the screen, in a PDF and as a
// picture. A drawing is a list of simple shapes in points (1/72 inch), counted
// from the top left corner:
//
//   const p = new Page(595, 842)
//   p.rect(0, 0, 595, 90, { fill: "#123" })
//   p.text("Invoice", 40, 60, { size: 24, bold: true })        y is the line the letters stand on
//   y = p.para("A long text ...", 40, 120, 300, { size: 10 })  wraps, y is its top, gives back its end
//
// PaperView.jsx shows it, paperFiles.js writes it into files.

// Widths of the letters of the fonts every PDF reader has, in 1/1000 of the size,
// two characters in base 36 for each letter of LETTERS.
const ANSI = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
const LETTERS = [...Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), ...Array.from({ length: 96 }, (_, i) => String.fromCharCode(160 + i)), ...ANSI];
const PACKED = {
  sans: "7q7q9vfgfgopij5b9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg7q7qg8g8g8fgs7ijijk2k2ijgzlmk27qdwijfgn5k2lmijlmk2ijgzk2ijq8ijijgz7q7q7qd1fg99fgfgdwfgfg7qfgfg6666dw66n5fgfgfgfg99dw7qfgdwk2dwdwdw9a789ag87q99fgfgfgfg78fg99khaafgg899kh99b4g8999999fgex7q9999a5fgn6n6n6gzijijijijijijrsk2ijijijij7q7q7q7qk2k2lmlmlmlmlmg8lmk2k2k2k2ijijgzfgfgfgfgfgfgopdwfgfgfgfg7q7q7q7qfgfgfgfgfgfgfgg8gzfgfgfgfgdwfgdwfg66fg99rsfgfg99rsij99rsgz666699999qfgrs99rsdw99q8dwdw",
  sansB: "7q99d6fgfgopk26m9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg9999g8g8g8gzr3k2k2k2k2ijgzlmk27qfgk2gzn5k2lmijlmk2ijgzk2ijq8ijijgz997q99g8fg99fggzfggzfg99gzgz7q7qfg7qopgzgzgzgzatfg99gzfglmfgfgdwat7satg87q99fgfgfgfg7sfg99khaafgg899kh99b4g8999999gzfg7q9999a5fgn6n6n6gzk2k2k2k2k2k2rsk2ijijijij7q7q7q7qk2k2lmlmlmlmlmg8lmk2k2k2k2ijijgzfgfgfgfgfgfgopfgfgfgfgfg7q7q7q7qgzgzgzgzgzgzgzg8gzgzgzgzgzfggzfgfg7qfgdwrsfgfg99rsij99rsgz7q7qdwdw9qfgrs99rsfg99q8dwfg",
  serif: "6y99bcdwdwn5lm509999dwfo6y996y7qdwdwdwdwdwdwdwdwdwdw7q7qfofofoccplk2ijijk2gzfgk2k299atk2gzopk2k2fgk2ijfggzk2k2q8k2k2gz997q99d1dw99ccdwccdwcc99dwdw7q7qdw7qlmdwdwdwdw99at7qdwdwk2dwdwccdc5kdcf16y99dwdwdwdw5kdw99l47odwfo99l499b4fo8c8c99dwcl6y998c8mdwkukukucck2k2k2k2k2k2opijgzgzgzgz99999999k2k2k2k2k2k2k2fok2k2k2k2k2k2fgdwccccccccccccijcccccccccc7q7q7q7qdwdwdwdwdwdwdwfodwdwdwdwdwdwdwdwdw99dwccrsdwdw99rsfg99opgz9999cccc9qdwrs99r8at99k2ccdw",
  serifB: "6y99ffdwdwrsn57q9999dwfu6y996y7qdwdwdwdwdwdwdwdwdwdw9999fufufudwpuk2ijk2k2ijgzlmlmatdwlmijq8k2lmgzlmk2fgijk2k2rsk2k2ij997q99g5dw99dwfgccfgcc99dwfg7q99fg7qn5fgdwfgfgccat99fgdwk2dwdwccay64ayeg6y99dwdwdwdw64dw99kr8cdwfu99kr99b4fu8c8c99fgf06y998c96dwkukukudwk2k2k2k2k2k2rsk2ijijijijatatatatk2k2lmlmlmlmlmfulmk2k2k2k2k2gzfgdwdwdwdwdwdwk2cccccccccc7q7q7q7qdwfgdwdwdwdwdwfudwfgfgfgfgdwfgdwdw99dwdwrsdwdw99rsfg99rsij9999dwdw9qdwrs99rsat99k2ccdw",
  serifI: "6y99bodwdwn5lm5y9999dwir6y996y7qdwdwdwdwdwdwdwdwdwdw9999iririrdwpkgzgzijk2gzgzk2k299ccijfgn5ijk2gzk2gzdwfgk2gzn5gzfgfgat7qatbqdw99dwdwccdwcc7qdwdw7q7qcc7qk2dwdwdwdwatat7qdwccijccccatb47nb4f16yatdwdwdwdw7ndw99l47odwir99l499b4ir8c8c99dwej6y998c8mdwkukukudwgzgzgzgzgzgzopijgzgzgzgz99999999k2ijk2k2k2k2k2irk2k2k2k2k2fggzdwdwdwdwdwdwdwijcccccccccc7q7q7q7qdwdwdwdwdwdwdwirdwdwdwdwdwccdwccdw99dwfgopdwdw99rsdw99q8fg9999fgfg9qdwop99r8at99ijatcc",
};
const WIDTHS = Object.fromEntries(Object.entries(PACKED).map(([k, s]) => [k, new Map(LETTERS.map((c, i) => [c, parseInt(s.slice(i * 2, i * 2 + 2), 36)]))]));
const widthsOf = ({ font = "sans", bold, italic }) => (font === "mono" ? null : WIDTHS[font === "serif" ? (italic ? "serifI" : bold ? "serifB" : "serif") : bold ? "sansB" : "sans"]);

/** Can the fonts of a PDF reader write this letter? */
export const isPlain = (c) => WIDTHS.sans.has(c);
export const FAMILY = { sans: "Helvetica, Arial, 'Liberation Sans', sans-serif", serif: "'Times New Roman', Times, 'Liberation Serif', serif", mono: "'Courier New', Courier, 'Liberation Mono', monospace" };
export const cssFont = ({ font = "sans", bold, italic }, size) => `${italic ? "italic " : ""}${bold ? 700 : 400} ${size}px ${FAMILY[font]}`;

let pen;
/** Letters no PDF font has (₹, 漢, ع) are as wide as this browser draws them. */
export function drawnWidth(s, style, size = 1000) {
  if (typeof document === "undefined") return [...s].length * size * 0.6;
  pen ??= document.createElement("canvas").getContext("2d");
  pen.font = cssFont(style, 200);
  return (pen.measureText(s).width * size) / 200;
}

const RTL = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;
const APART = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uff00-\uffef]/;
/** A text in parts: what the PDF fonts can write, and what has to be drawn. Words of other scripts stay whole, so that joined letters stay joined. */
export function partsOf(s) {
  if (RTL.test(s)) return [{ s, plain: false }];
  const out = [];
  for (const c of s) {
    const plain = isPlain(c), last = out.at(-1);
    if (last && last.plain === plain && !(!plain && (APART.test(c) || APART.test(last.s)))) last.s += c; else out.push({ s: c, plain });
  }
  return out;
}
const clean = (s) => String(s ?? "").normalize("NFC").replace(/\t/g, "    ").replace(/[\u202f\u2009]/g, "\u00a0").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b\ufeff]/g, "");

export function widthOf(text, style = {}) {
  const { size = 10, track = 0 } = style, table = widthsOf(style);
  let n = 0;
  for (const p of partsOf(clean(text))) {
    if (!p.plain) { n += drawnWidth(p.s, style, size); continue; }
    if (table) for (const c of p.s) n += (table.get(c) * size) / 1000; else n += p.s.length * size * 0.6;
  }
  return n + track * [...clean(text)].length;
}

/** Lines that fit into a width. A word that is too long is broken. */
export function wrap(text, width, style = {}) {
  const out = [];
  for (const line of clean(text).split("\n")) {
    let now = "";
    for (const word of line.split(/(?<=[ \u00ad-])|(?=[\u3040-\u30ff\u3400-\u9fff])/)) {
      if (widthOf((now + word).trimEnd(), style) <= width || !(now + word).trim()) { now += word; continue; }
      if (now.trim()) { out.push(now.trimEnd()); now = ""; }
      let rest = word;
      while (widthOf(rest.trimEnd(), style) > width && [...rest].length > 1) {
        const all = [...rest];
        let n = 1;
        while (n < all.length && widthOf(all.slice(0, n + 1).join(""), style) <= width) n += 1;
        out.push(all.slice(0, n).join(""));
        rest = all.slice(n).join("");
      }
      now = rest;
    }
    out.push(now.trimEnd());
  }
  return out;
}

/** The largest size, down to `least`, at which a text fits into a width. */
export function sizeFor(text, width, style, least = 6) {
  const w = widthOf(text, style);
  return w <= width ? style.size : Math.max(least, Math.floor((style.size * width * 20) / w) / 20);
}
/** The largest size at which wrapped text fits into a box. */
export function sizeForBox(text, w, h, style, least = 5) {
  let size = style.size;
  while (size > least && wrap(text, w, { ...style, size }).length * size * (style.lead ?? 1.4) > h) size -= size > 20 ? 1 : 0.5;
  return size;
}
/** A line that is too long, cut with three dots. */
export function cut(text, width, style) {
  const s = clean(text).replace(/\n/g, " ");
  if (widthOf(s, style) <= width) return s;
  const all = [...s];
  while (all.length && widthOf(`${all.join("").trimEnd()}…`, style) > width) all.pop();
  return `${all.join("").trimEnd()}…`;
}

export const mm = (n) => (n * 72) / 25.4;
/** Letter where it is the paper in every printer, A4 everywhere else. */
export const HERE = typeof window !== "undefined" && /-(US|CA|MX|PH|CO|CL|VE|GT|CR)\b/i.test(navigator.language ?? "") && /^(America|US|Canada)\/|^Pacific\/Honolulu$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "") ? "letter" : "a4";
export const PAPER = { a4: [595.28, 841.89], letter: [612, 792], a5: [419.53, 595.28], a3: [841.89, 1190.55] };

export class Page {
  constructor(w, h, { back = "#ffffff" } = {}) { Object.assign(this, { w, h, back, ops: [], areas: [] }); }
  add(op) { this.ops.push(op); return this; }
  rect(x, y, w, h, o = {}) { return this.add({ t: "rect", x, y, w, h, ...o }); }          // fill, stroke, lw, r (round corners), dash
  line(x1, y1, x2, y2, o = {}) { return this.add({ t: "line", x1, y1, x2, y2, stroke: "#000", lw: 0.75, ...o }); }
  path(d, o = {}) { return this.add({ t: "path", d, x: 0, y: 0, k: 1, ...o }); }             // fill, stroke, lw, moved to x, y and k times as large
  img(src, x, y, w, h) { return src ? this.add({ t: "img", src, x, y, w, h }) : this; }
  /** One line. align: x is its left end, its middle or its right end. turn: degrees, against the clock. */
  text(s, x, y, o = {}) {
    const text = clean(s).replace(/\n/g, " ");
    if (!text) return this;
    const w = widthOf(text, o), size = o.size ?? 10;
    return this.add({ t: "text", s: text, x: x - (o.align === "right" ? w : o.align === "center" ? w / 2 : 0), y, w, size, font: o.font ?? "sans", bold: !!o.bold, italic: !!o.italic, color: o.color ?? "#16151c", track: o.track ?? 0, turn: o.turn ?? 0 });
  }
  para(s, x, y, w, o = {}) {
    const size = o.size ?? 10, lead = size * (o.lead ?? 1.4);
    const all = wrap(s, w, o), lines = o.most && all.length > o.most ? [...all.slice(0, o.most - 1), cut(all.slice(o.most - 1).join(" "), w, o)] : all;
    lines.forEach((l, i) => this.text(l, o.align === "right" ? x + w : o.align === "center" ? x + w / 2 : x, y + lead * i + (lead - size) / 2 + size * 0.78, o));
    return y + lead * lines.length;
  }
  /** Another page drawn onto this one, for sheets with many cards. */
  put(page, x, y) {
    if (page.back && page.back !== "#ffffff") this.rect(x, y, page.w, page.h, { fill: page.back });
    for (const o of page.ops) this.ops.push(o.t === "line" ? { ...o, x1: o.x1 + x, x2: o.x2 + x, y1: o.y1 + y, y2: o.y2 + y } : { ...o, x: o.x + x, y: o.y + y });
    return this;
  }
  /** One line, made smaller until it fits into a width. */
  fit(s, x, y, w, o = {}, least = 5) { return this.text(s, x, y, { ...o, size: sizeFor(s, w, { size: 10, ...o }, least) }); }
  /** A picture as large as a box allows, in its middle or at one of its sides. */
  pic(p, x, y, w, h, side = "center") {
    if (!p?.src) return 0;
    const k = Math.min(w / p.w, h / p.h), pw = p.w * k, ph = p.h * k;
    this.img(p.src, side === "left" ? x : side === "right" ? x + w - pw : x + (w - pw) / 2, y + (h - ph) / 2, pw, ph);
    return pw;
  }
  /** A part of the page that leads to a field when it is pressed. */
  area(go, x, y, w, h) { this.areas.push({ go, x, y, w, h }); return this; }
}

// ── Colours ───────────────────────────────────────────────────
export const hexOf = (c, back = "#334155") => (/^#[0-9a-f]{6}$/i.test(c) ? c : /^#[0-9a-f]{3}$/i.test(c) ? `#${[...c.slice(1)].map((x) => x + x).join("")}` : back);
export const rgbOf = (c) => { const n = parseInt(hexOf(c).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** k of the first colour in the second. */
export const mix = (a, b, k) => { const x = rgbOf(a), y = rgbOf(b); return `#${x.map((v, i) => Math.round(v * k + y[i] * (1 - k)).toString(16).padStart(2, "0")).join("")}`; };
const light = (c) => { const [r, g, b] = rgbOf(c).map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** Black or white, whichever is easier to read on a colour. */
export const inkOn = (c) => (contrast(c, "#ffffff") >= 3.2 ? "#ffffff" : "#16151c");
/** The colour itself if it can be read on white, else a darker one. */
export const wordsIn = (c) => { let k = 1; while (k > 0 && contrast(mix(c, "#000000", k), "#ffffff") < 4.5) k -= 0.05; return mix(c, "#000000", k); };
