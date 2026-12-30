// Things that are written on the pages of a PDF: numbers, headers, watermarks,
// stamps, a letterhead.
import { baseName } from "../../parts/files.js";
import { openPdf, pagesOf, savePdf } from "../../parts/pdf.js";
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { painter, uprightPage } from "./paint.js";

export const small = (files) => files.reduce((n, f) => n + f.size, 0) < 12e6;
const PDF = { kind: "files", saving: false, large: true, accept: ".pdf,application/pdf", many: true, each: true, auto: small, verb: "Write it on", title: "Drop a PDF here" };
const MM = 72 / 25.4;
export const count = (n) => `${n.toLocaleString("en-US")} ${n === 1 ? "page" : "pages"}`;
const whole = (text, what, least = 0) => { const n = num(text, what); return Number.isInteger(n) && n >= least ? n : problem(`${what} has to be a whole number${least ? ` from ${least}` : ""}.`); };

const FONT = { id: "font", label: "Letters", type: "choice", options: [["sans", "Plain"], ["serif", "With serifs"], ["mono", "Typewriter"]] };
const SIZE = { id: "size", label: "Size", type: "slider", min: 6, max: 36, default: 11, unit: " pt" };
const COLOR = { id: "color", label: "Colour", type: "color", default: "#333333" };
const EDGE = { id: "edge", label: "Distance from the edge", type: "slider", min: 3, max: 40, default: 10, unit: " mm" };
export const SOME = { id: "pages", label: "Only on these pages", type: "text", placeholder: "all of them, or 2-5, 8" };
const PLACES = [["bc", "Bottom, in the middle"], ["br", "Bottom right"], ["bl", "Bottom left"], ["bo", "Bottom, at the outer edge (for books)"], ["tc", "Top, in the middle"], ["tr", "Top right"], ["tl", "Top left"], ["to", "Top, at the outer edge (for books)"]];

/** Writes a line at one of the places. `side` counts sheets for the outer edge. */
function put(s, text, place, v, side = 0) { // v.size is what fits, see squeeze
  const e = v.edge * MM, across = place[1] === "o" ? (side % 2 ? "l" : "r") : place[1];
  const x = across === "c" ? s.W / 2 : across === "r" ? s.W - e : e, y = place[0] === "b" ? e : s.H - e - v.size * 0.72;
  s.text(text, x, y, { size: v.size, color: v.color, font: v.font, bold: v.bold, align: { c: "center", r: "right", l: "left" }[across] });
}
/** How much smaller the letters have to be so that these lines stay on the page: { l, c, r } beside each other. */
function squeeze(s, ink, v, rows) {
  const room = s.W - 2 * v.edge * MM, o = { font: v.font, bold: v.bold }, wide = (t) => (t ? ink.width(t, v.size, o) : 0), gap = (a, b) => (a && b ? v.size : 0);
  const need = rows.map(({ l, c, r }) => { const [a, b, z] = [l, c, r].map(wide), side = Math.max(a, z); return b ? b + 2 * (side + gap(side, b)) : a + z + gap(a, z); });
  return Math.min(1, room / Math.max(1, ...need));
}
const smaller = (size, k) => (k < 0.995 ? `. The letters are ${Number((size * k).toFixed(1))} pt instead of ${size}, so that the words fit` : "");
/** Opens a file, lets `draw` work on the chosen pages, and saves it. */
async function onPages(file, v, texts, draw, { ending, note, behind = false, styles = [{ bold: v.bold }] }) {
  const doc = await openPdf(file), list = pagesOf(v.pages, doc.getPageCount()), ink = await painter(doc), pages = doc.getPages();
  await ink.learn(typeof texts === "function" ? texts(doc, list) : texts, styles);
  let least = 1; // draw gives back how much smaller it had to write
  list.forEach((i, k) => { const s = ink.sheet(pages[i]); least = Math.min(least, draw(s, i, k, list, ink) ?? 1); s.end({ behind }); });
  const less = smaller(v.size, least);
  return { blob: await savePdf(doc), name: `${baseName(file.name)}-${ending}.pdf`, note: (note ?? count(list.length)) + less, less };
}

/** One line at its place, smaller when it is too long for the page. */
function alone(s, ink, text, v, side) {
  const k = squeeze(s, ink, v, [{ c: text }]);
  put(s, text, v.place, { ...v, size: v.size * k }, side);
  return k;
}

export function roman(n) {
  let out = "";
  for (const [v, s] of [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]) while (n >= v) { out += s; n -= v; }
  return out;
}
const LOOKS = { n: (n) => `${n}`, page: (n) => `Page ${n}`, of: (n, all) => `${n} / ${all}`, pageof: (n, all) => `Page ${n} of ${all}`, dash: (n) => `- ${n} -`, roman: (n) => roman(n) };
export const pageNumbers = {
  ...PDF, verb: "Add the numbers",
  fields: [
    { id: "look", label: "Looks like", type: "choice", options: [["n", "1, 2, 3"], ["page", "Page 1"], ["of", "1 / 12"], ["pageof", "Page 1 of 12"], ["dash", "- 1 -"], ["roman", "i, ii, iii"], ["own", "My own words"]] },
    { id: "own", label: "My own words", type: "text", default: "Sheet {n} of {all}", hint: "{n} is the number, {all} the last one.", when: (v) => v.look === "own" },
    { id: "place", label: "Where", type: "choice", options: PLACES },
    { id: "first", label: "First page with a number", type: "number", min: 1, default: "1", hint: "2 leaves the cover without one." },
    { id: "start", label: "It gets the number", type: "number", min: 0, default: "1" },
    SIZE, EDGE, FONT, COLOR,
  ],
  async run(file, v) {
    const first = whole(v.first, "The first page", 1), start = whole(v.start, "The number");
    const text = (i, n) => { const no = i - first + 1 + start, all = n - first + start; return v.look === "own" ? v.own.replaceAll("{n}", no).replaceAll("{all}", all) : LOOKS[v.look](no, all); };
    if (v.look === "roman" && !start) problem("Roman numbers have no zero. Start with 1.");
    let n = 0;
    return onPages(file, { ...v, pages: `${first}-` }, (doc) => { n = doc.getPageCount(); if (first > n) problem(`has only ${count(n)}, so page ${first} is not there.`); return v.look === "own" ? v.own : ""; }, (s, i, _, __, ink) => alone(s, ink, text(i, n), v, i), { ending: "numbered" });
  },
};

export const batesNumbers = {
  ...PDF, each: false, order: true, verb: "Add the numbers", title: "Drop your PDFs here",
  fields: [
    { id: "before", label: "Before the number", type: "text", default: "DOC-" }, { id: "after", label: "After it", type: "text" },
    { id: "start", label: "First number", type: "number", min: 0, default: "1" }, { id: "digits", label: "Digits", type: "slider", min: 3, max: 10, default: 6 },
    { id: "place", label: "Where", type: "choice", options: PLACES, default: "br" }, SIZE, EDGE, { ...FONT, default: "mono" }, COLOR,
  ],
  async run(files, v, { progress }) {
    let at = whole(v.start, "The first number");
    const out = [], label = (n) => `${v.before}${String(n).padStart(v.digits, "0")}${v.after}`;
    for (const [i, file] of files.entries()) {
      const from = at, r = await onPages(file, { ...v, pages: "" }, v.before + v.after, (s, page, _, __, ink) => alone(s, ink, label(from + page), v, page), { ending: "numbered" });
      at += Number(/^[\d,]+/.exec(r.note)[0].replaceAll(",", ""));
      out.push({ ...r, note: `${label(from)} to ${label(at - 1)}${r.less}` });
      progress((i + 1) / files.length);
    }
    return out;
  },
};

const FILL = ["{page}", "{pages}", "{file}", "{title}", "{date}"];
export const headerFooterPdf = {
  ...PDF, verb: "Write it on",
  fields: [
    { id: "tl", label: "Top left", type: "text", default: "{file}" }, { id: "tc", label: "Top, in the middle", type: "text" }, { id: "tr", label: "Top right", type: "text", default: "{date}" },
    { id: "bl", label: "Bottom left", type: "text" }, { id: "bc", label: "Bottom, in the middle", type: "text", default: "{page} / {pages}" }, { id: "br", label: "Bottom right", type: "text", hint: `You can use ${FILL.slice(0, -1).join(", ")} and ${FILL.at(-1)}.` },
    { id: "line", label: "A thin line between them and the page", type: "switch" }, SIZE, EDGE, FONT, COLOR, SOME,
  ].map((f) => (f.id === "size" ? { ...f, default: 9 } : f)),
  async run(file, v) {
    const spots = ["tl", "tc", "tr", "bl", "bc", "br"].filter((k) => v[k].trim());
    if (!spots.length) problem("Write something into at least one of the six fields.");
    const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    let fill = { "{file}": baseName(file.name), "{date}": date };
    return onPages(file, v, (doc) => { fill = { ...fill, "{title}": doc.getTitle() ?? "", "{pages}": doc.getPageCount() }; return spots.map((k) => v[k]).join("") + fill["{file}"] + fill["{title}"]; }, (s, i, _, __, ink) => {
      const said = Object.fromEntries(spots.map((k) => [k, v[k].replace(/\{(page|pages|file|title|date)\}/g, (m) => (m === "{page}" ? i + 1 : fill[m]))]));
      const k = squeeze(s, ink, v, ["t", "b"].map((row) => ({ l: said[`${row}l`], c: said[`${row}c`], r: said[`${row}r`] })));
      for (const at of spots) put(s, said[at], at, { ...v, size: v.size * k });
      if (!v.line) return k;
      const e = v.edge * MM;
      for (const [side, y] of [["t", s.H - e - v.size * 1.35], ["b", e + v.size * 1.25]]) if (spots.some((k) => k[0] === side)) s.line(e, y, s.W - e, y, { stroke: v.color, width: 0.5 });
      return k;
    }, { ending: "with-header" });
  },
};

const isPic = (f) => /^image\//.test(f.type) || /\.(png|jpe?g|webp|svg)$/i.test(f.name);
/** A picture of the visitor as an image in the PDF, see-through where it was. */
export async function placePicture(doc, file, most = 1600) {
  const { decode, encode } = await import("../../parts/pictures.js"), pic = await decode(file), k = Math.min(1, most / Math.max(pic.width, pic.height));
  const jpg = /jpe?g$/i.test(file.type), blob = await encode(pic, { width: pic.width * k, height: pic.height * k, type: jpg ? "image/jpeg" : "image/png", quality: 0.92 }), bytes = await blob.arrayBuffer();
  const img = jpg ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
  return { ref: img.ref, ratio: pic.width / pic.height };
}

export const watermarkPdf = {
  ...PDF, each: false, accept: ".pdf,application/pdf,image/*", verb: "Add the watermark", note: "and a picture, if the watermark should be one",
  fields: (files) => [
    { id: "text", label: "Words", type: "text", default: "CONFIDENTIAL", when: () => !files.some(isPic), hint: "Or add a picture above, for example a logo." },
    { id: "how", label: "Where", type: "choice", options: [["once", "Once, large"], ["tiles", "All over"], ["corner", "In a corner"]] },
    { id: "size", label: "Size", type: "slider", min: 5, max: 100, default: 60, unit: "%" }, { id: "angle", label: "Slant", type: "slider", min: -90, max: 90, step: 5, default: 45, unit: "°" },
    { id: "opacity", label: "Strength", type: "slider", min: 3, max: 100, default: 20, unit: "%" }, { ...COLOR, default: "#d92d20", when: () => !files.some(isPic) },
    { id: "layer", label: "Lies", type: "choice", options: [["front", "Over the page"], ["back", "Behind its text"]], hint: "Behind the text it can't be seen on pages that are pictures, like scans." }, { ...FONT, when: () => !files.some(isPic) }, SOME,
  ],
  async run(files, v, { progress }) {
    const pdfs = files.filter((f) => !isPic(f)), picture = files.find(isPic);
    if (!pdfs.length) problem("Add the PDF as well, so far there is only a picture.");
    if (!picture && !v.text.trim()) problem("Write the words of the watermark, or add a picture.");
    const out = [];
    for (const [i, file] of pdfs.entries()) {
      let pic = null;
      const doc = await openPdf(file), list = pagesOf(v.pages, doc.getPageCount()), ink = await painter(doc), pages = doc.getPages(), o = { font: v.font, bold: true };
      if (picture) pic = await placePicture(doc, picture); else await ink.learn(v.text, [o]);
      for (const p of list) { const s = ink.sheet(pages[p]); drawMark(s, ink, v, pic, o); s.end({ behind: v.layer === "back" }); }
      out.push({ blob: await savePdf(doc), name: `${baseName(file.name)}-watermark.pdf`, note: count(list.length) });
      progress((i + 1) / pdfs.length);
    }
    return out;
  },
};
function drawMark(s, ink, v, pic, o) {
  // as large as it can be while it stays on the page at this slant, times the chosen share
  const r = (v.angle * Math.PI) / 180, cos = Math.abs(Math.cos(r)), sin = Math.abs(Math.sin(r)), tall = pic ? 1 / pic.ratio : 1 / ink.width(v.text, 1, o);
  const room = Math.min(s.W / (cos + tall * sin), s.H / (sin + tall * cos)) * 0.94, w = (room * v.size) / 100, h = w * tall, opacity = v.opacity / 100;
  const draw = (x, y) => {
    if (pic) { const c = Math.cos(r), n = Math.sin(r); s.image(pic.ref, x - (w * c - h * n) / 2, y - (w * n + h * c) / 2, w, h, { opacity, angle: v.angle }); } else s.text(v.text, x, y, { ...o, size: h, color: v.color, opacity, angle: v.angle, align: "center", middle: true });
  };
  const bw = w * cos + h * sin, bh = w * sin + h * cos;
  if (v.how === "once") return draw(s.W / 2, s.H / 2);
  if (v.how === "corner") return draw(s.W - bw / 2 - 24, bh / 2 + 24);
  const dx = Math.max(24, bw * 1.25), dy = Math.max(24, bh * 1.35 + (pic ? 0 : 10));
  if ((s.W / dx) * (s.H / dy) > 900) problem("That small they would be more than 900 on each page. Make them a little larger.");
  for (let y = -dy / 2, row = 0; y < s.H + dy; y += dy, row++) for (let x = row % 2 ? 0 : -dx / 2; x < s.W + dx; x += dx) draw(x, y);
  return undefined;
}

const TODAY = () => new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase();
export const stampPdf = {
  ...PDF, verb: "Stamp it",
  fields: [
    { id: "text", label: "Words", type: "choice", options: [["PAID", "PAID"], ["APPROVED", "APPROVED"], ["DRAFT", "DRAFT"], ["COPY", "COPY"], ["RECEIVED", "RECEIVED"], ["REJECTED", "REJECTED"], ["FINAL", "FINAL"], ["VOID", "VOID"], ["own", "My own words"]] },
    { id: "own", label: "My own words", type: "text", default: "CHECKED", when: (v) => v.text === "own" },
    { id: "line", label: "A small line below", type: "text", default: "{date}", hint: "{date} is today." },
    { id: "place", label: "Where", type: "choice", options: [["tr", "Top right"], ["tl", "Top left"], ["c", "Middle"], ["br", "Bottom right"], ["bl", "Bottom left"], ["x", "Somewhere else"]] },
    { id: "x", label: "From the left", type: "slider", min: 0, max: 100, default: 50, unit: "%", when: (v) => v.place === "x" }, { id: "y", label: "From the top", type: "slider", min: 0, max: 100, default: 30, unit: "%", when: (v) => v.place === "x" },
    { id: "size", label: "Size", type: "slider", min: 10, max: 80, default: 26, unit: " pt" }, { id: "angle", label: "Slant", type: "slider", min: -45, max: 45, default: 8, unit: "°" },
    { ...COLOR, default: "#c81e1e" }, { ...SOME, default: "1", label: "On these pages", placeholder: "all of them" },
  ],
  async run(file, v) {
    const text = (v.text === "own" ? v.own : v.text).trim(), line = v.line.replaceAll("{date}", TODAY()).trim(), o = { bold: true };
    if (!text) problem("Write the words of the stamp.");
    return onPages(file, v, text + line, (s, i, k, list, ink) => {
      const r = (v.angle * Math.PI) / 180, cos = Math.cos(r), sin = Math.abs(Math.sin(r)), gap = 26;
      const box = (size) => { const minor = size * 0.42, pad = size * 0.55, w = Math.max(ink.width(text, size, o), line ? ink.width(line, minor, o) : 0) + pad * 2, h = pad * 1.5 + size * 0.75 + (line ? minor * 1.35 : 0); return { size, minor, pad, w, h, bw: w * cos + h * sin, bh: w * sin + h * cos }; };
      const full = box(v.size), fits = Math.min(1, (s.W - 2 * gap) / full.bw, (s.H - 2 * gap) / full.bh), { size, minor, pad, w, h, bw, bh } = box(v.size * fits);
      const keep = (c, half, all) => Math.min(Math.max(c, half + 4), Math.max(half + 4, all - half - 4));
      const cx = keep(v.place === "c" ? s.W / 2 : v.place === "x" ? (s.W * v.x) / 100 : v.place[1] === "r" ? s.W - gap - bw / 2 : gap + bw / 2, bw / 2, s.W);
      const cy = keep(v.place === "c" ? s.H / 2 : v.place === "x" ? s.H * (1 - v.y / 100) : v.place[0] === "t" ? s.H - gap - bh / 2 : gap + bh / 2, bh / 2, s.H);
      s.at(cx, cy, v.angle, () => {
        s.rect(-w / 2, -h / 2, w, h, { stroke: v.color, width: size * 0.09, radius: size * 0.28 }); s.rect(-w / 2 + size * 0.14, -h / 2 + size * 0.14, w - size * 0.28, h - size * 0.28, { stroke: v.color, width: size * 0.03, radius: size * 0.18 });
        s.text(text, 0, h / 2 - pad * 0.8 - size * 0.72, { ...o, size, color: v.color, align: "center" });
        if (line) s.text(line, 0, -h / 2 + pad * 0.72, { ...o, size: minor, color: v.color, align: "center" });
      }, 0.88);
      return fits;
    }, { ending: "stamped", styles: [o] });
  },
};

export const letterheadPdf = {
  ...PDF, each: false, many: true, order: true, least: 2, verb: "Put it on", title: "Drop the document and the letterhead here", note: "the document first, then the PDF with the letterhead", short: "Now add the PDF with the letterhead.",
  fields: [
    { id: "after", label: "When the document has more pages", type: "choice", options: [["last", "Repeat the last one"], ["first", "Only the first page"], ["all", "Start again"]], wide: true },
    { id: "layer", label: "The letterhead lies", type: "choice", options: [["back", "Behind the text"], ["front", "Over it"]], hint: "If it can't be seen, the document has a white ground of its own. Put it over the text then." },
  ],
  async run(files, v) {
    if (files.length > 2) problem("Two files are needed here: the document and the letterhead. Remove the others.");
    const doc = await openPdf(files[0]), paper = await openPdf(files[1]), ink = await painter(doc), under = [];
    for (const p of paper.getPages()) under.push(await uprightPage(doc, p));
    let done = 0;
    for (const [i, page] of doc.getPages().entries()) {
      const u = under[i] ?? (v.after === "last" ? under.at(-1) : v.after === "all" ? under[i % under.length] : null);
      if (!u?.ref) continue;
      const s = ink.sheet(page), k = Math.min(s.W / u.W, s.H / u.H);
      s.form(u.ref, (s.W - u.W * k) / 2, (s.H - u.H * k) / 2, k); s.end({ behind: v.layer === "back" }); done += 1;
    }
    return { blob: await savePdf(doc), name: `${baseName(files[0].name)}-letterhead.pdf`, note: `on ${count(done)}` };
  },
};
