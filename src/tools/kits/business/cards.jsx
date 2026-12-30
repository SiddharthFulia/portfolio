// Small printed things, many to a sheet: business cards, name badges, labels
// and price tags.
import qrcode from "qrcode-generator";
import { problem } from "../../problem.js";
import { HERE, PAPER, Page, hexOf, inkOn, mix, mm, sizeFor, sizeForBox, wordsIn, wrap } from "./paper.js";
import { maker } from "./parts";

const rows = (s) => String(s ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
const INK = "#16151c", GREY = "#5b5966";

/** A QR code as one path in a box. */
export function qrInto(p, text, x, y, size, color = INK) {
  qrcode.stringToBytes = (s) => [...new TextEncoder().encode(s)];
  const q = qrcode(0, "L");
  q.addData(text); q.make();
  const n = q.getModuleCount(), k = size / n;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) { let w = 1; while (c + w < n && q.isDark(r, c + w)) w++; d += `M${c} ${r}h${w}v1h${-w}z`; c += w - 1; }
  p.path(d, { x, y, k, fill: color });
}

/** Cards side by side on sheets, with short lines outside for the cutter. */
export function onSheets(cards, paper, w, h, { gapX = 0, gapY = 0, marks = true, skip = 0, outline = false } = {}) {
  const [W, H] = paper, cols = Math.floor((W - 12 + gapX) / (w + gapX)), lines = Math.floor((H - 12 + gapY) / (h + gapY)), each = cols * lines;
  if (!each) problem("One of these is larger than the paper. Choose larger paper or a smaller size.");
  const x0 = (W - cols * w - (cols - 1) * gapX) / 2, y0 = (H - lines * h - (lines - 1) * gapY) / 2, out = [];
  const list = [...Array(skip).fill(null), ...cards];
  for (let i = 0; i < list.length; i += each) {
    const p = new Page(W, H);
    list.slice(i, i + each).forEach((card, k) => { const x = x0 + (k % cols) * (w + gapX), y = y0 + Math.floor(k / cols) * (h + gapY); if (card) p.put(card, x, y); if (outline) p.rect(x, y, w, h, { stroke: "#b9b7c0", lw: 0.5, dash: [3, 3], r: outline }); });
    if (marks) {
      const long = Math.min(14, x0 - 3, y0 - 3), o = { stroke: "#8b8994", lw: 0.4 };
      for (let c = 0; c <= cols; c++) { const x = x0 + c * (w + gapX) - (c && c === cols ? gapX : 0); p.line(x, y0 - 3 - long, x, y0 - 3, o).line(x, H - y0 + 3, x, H - y0 + 3 + long, o); }
      for (let r = 0; r <= lines; r++) { const y = y0 + r * (h + gapY) - (r && r === lines ? gapY : 0); p.line(x0 - 3 - long, y, x0 - 3, y, o).line(W - x0 + 3, y, W - x0 + 3 + long, y, o); }
    }
    out.push(p);
  }
  return out;
}

// ── Business card ─────────────────────────────────────────────
const CARD = { eu: [mm(85), mm(55)], us: [252, 144] };
const initials = (s) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0].toUpperCase()).join("");
const vcard = (v) => {
  const esc = (s) => s.replace(/([,;\\])/g, "\\$1"), more = rows(v.contact).map((l) => (/@/.test(l) && !/\s/.test(l) ? `EMAIL:${l}` : /^[+\d][\d\s()./-]{5,}$/.test(l) ? `TEL:${l.replace(/[^\d+]/g, "")}` : /^(https?:\/\/|www\.)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(l) ? `URL:${/^http/i.test(l) ? l : `https://${l}`}` : null)).filter(Boolean);
  return ["BEGIN:VCARD", "VERSION:3.0", `N:${esc(v.name.split(" ").slice(-1)[0] ?? "")};${esc(v.name.split(" ").slice(0, -1).join(" "))}`, `FN:${esc(v.name)}`, v.company && `ORG:${esc(v.company)}`, v.role && `TITLE:${esc(v.role)}`, ...more, "END:VCARD"].filter(Boolean).join("\n");
};
function card(v, pics, bleed = 0) {
  if (!v.name.trim() && !v.company.trim()) problem("Write a name or a company, so that there is something on the card.");
  const [W, H] = CARD[v.size], p = new Page(W, H), tone = hexOf(v.color), ink = inkOn(tone), strong = wordsIn(tone), b = bleed;
  const all = rows(v.contact).slice(0, 6), qr = v.qr ? 52 : 0, name = v.name.trim(), M = 18, by = v.role.trim();
  const list = (x, bottom, w, o) => { const s = Math.min(8, ...all.map((l) => sizeFor(l, w, { size: 8, ...o }, 5))); all.forEach((l, i) => p.text(l, x, bottom - (all.length - 1 - i) * s * 1.42, { size: s, ...o })); return all.length * s * 1.42; };
  if (v.design === "block") {
    const side = W * 0.34;
    p.rect(-b, -b, side + b, H + 2 * b, { fill: tone });
    if (pics.logo?.src) { p.rect(side / 2 - 27, H / 2 - 27, 54, 54, { fill: "#ffffff", r: 10 }); p.pic(pics.logo, side / 2 - 22, H / 2 - 22, 44, 44); } else p.fit(initials(name || v.company), side / 2, H / 2 + 14, side - 16, { size: 40, bold: true, color: ink, align: "center" });
    const x = side + 16, w = W - x - 14;
    p.fit(name || v.company, x, 34, w, { size: 15, bold: true });
    p.fit(by, x, 47, w, { size: 8.5, color: strong });
    if (name) p.fit(v.company, x, 58, w, { size: 8.5, color: GREY });
    list(x, H - 17, w - (qr ? qr + 6 : 0), { color: INK });
    if (qr) qrInto(p, vcard(v), W - qr - 13, H - qr - 13, qr);
  } else if (v.design === "centre") {
    p.rect(-b, -b, W + 2 * b, H + 2 * b, { fill: "#fffdf8" });
    const top = pics.logo?.src ? 14 : 0, cx = qr ? (W - 66) / 2 + 2 : W / 2, room = qr ? W - 66 - 14 : W - 2 * M;
    if (top) p.pic(pics.logo, cx - 40, 11, 80, 26);
    p.fit(name || v.company, cx, 44 + top, room, { size: 19, font: "serif", align: "center" });
    p.fit([by, name && v.company].filter(Boolean).join("  ·  "), cx, 58 + top, room, { size: 8.5, font: "serif", italic: true, align: "center", color: GREY });
    p.line(cx - 16, 69 + top, cx + 16, 69 + top, { stroke: strong, lw: 1.2 });
    const pairs = qr || all.some((l) => l.length > 34) ? all : Array.from({ length: Math.ceil(all.length / 2) }, (_, i) => all.slice(i * 2, i * 2 + 2).join("   ·   "));
    const lead = Math.min(11.5, (H - 84 - top) / Math.max(1, pairs.length));
    pairs.forEach((l, i) => p.fit(l, cx, 84 + top + i * lead, room, { size: Math.min(8, lead * 0.75), font: "serif", align: "center" }));
    if (qr) qrInto(p, vcard(v), W - 66, H / 2 - 27, 54, strong);
  } else if (v.design === "dark") {
    p.rect(-b, -b, W + 2 * b, H + 2 * b, { fill: tone });
    p.path(`M0 ${H + b}C${W * 0.3} ${H * 0.62} ${W * 0.62} ${H * 1.02} ${W + b} ${H * 0.3}V${H + b}z`, { fill: mix(tone, ink === "#ffffff" ? "#ffffff" : "#000000", 0.88) });
    if (pics.logo?.src) { p.rect(M, 16, 44, 30, { fill: "#ffffff", r: 6 }); p.pic(pics.logo, M + 4, 19, 36, 24); }
    const top = pics.logo?.src ? 66 : 38;
    p.fit(name || v.company, M, top, W - 2 * M, { size: 17, bold: true, color: ink });
    p.fit([by, name && v.company].filter(Boolean).join(", "), M, top + 14, W - 2 * M, { size: 8.8, color: mix(ink, tone, 0.8) });
    list(M, H - 17, W - 2 * M - (qr ? qr + 8 : 0), { color: ink });
    if (qr) { p.rect(W - qr - 20, H - qr - 20, qr + 8, qr + 8, { fill: "#ffffff", r: 5 }); qrInto(p, vcard(v), W - qr - 16, H - qr - 16, qr); }
  } else {
    p.rect(-b, H - 5, W + 2 * b, 5 + b, { fill: tone });
    const wide = W - 2 * M;
    if (pics.logo?.src) p.pic(pics.logo, W - M - 60, 15, 60, 30, "right");
    p.fit(name || v.company, M, 36, wide - (pics.logo?.src ? 66 : 0), { size: 17, bold: true });
    p.fit(by, M, 50, wide - (pics.logo?.src ? 66 : 0), { size: 9, color: strong });
    const high = list(M, H - 20, wide - (qr ? qr + 8 : 0), { color: INK });
    if (name) p.fit(v.company, M, H - 24 - high, wide - (qr ? qr + 8 : 0), { size: 8.5, bold: true });
    if (qr) qrInto(p, vcard(v), W - qr - M + 2, H - qr - 17, qr);
  }
  return p;
}
export const businessCard = maker({
  fields: [
    { id: "name", label: "Name", type: "text", default: "Robin Example" }, { id: "role", label: "What you do", type: "text", default: "Furniture maker" }, { id: "company", label: "Company", type: "text", default: "Northlight Studio" },
    { id: "contact", label: "Contact, one on each line", type: "area", rows: 4, default: "+44 0000 000000\nrobin@northlight.example\nnorthlight.example\n12 Example Street, London" },
    { id: "design", label: "Design", type: "choice", options: [["line", "Line"], ["block", "Block"], ["centre", "Centre"], ["dark", "Full"]], wide: true },
    { id: "color", label: "Colour", type: "color", default: "#0f766e" }, { id: "size", label: "Size", type: "choice", options: [["eu", "85 x 55 mm"], ["us", "3.5 x 2 in"]] },
    { id: "qr", label: "QR code that saves the contact", type: "switch", default: true },
    { id: "print", label: "PDF for", type: "choice", options: [["sheet", "My printer, ten on a page"], ["shop", "A print shop, with 3 mm to cut off"]], wide: true },
  ],
  pictures: [{ id: "logo", label: "Logo", edge: 500 }],
  name: (v) => `Business card ${v.name || v.company}`, png: 6,
  draw: (v, pics) => [card(v, pics)],
  print: (v, pics) => {
    if (v.print === "sheet") return onSheets(Array(10).fill(card(v, pics)), v.size === "us" ? PAPER.letter : PAPER.a4, ...CARD[v.size]);
    const b = mm(3), [W, H] = CARD[v.size], p = new Page(W + 2 * b, H + 2 * b);
    return [p.put(card(v, pics, b), b, b)];
  },
  about: "Picture gives you the card itself, for a screen. Print the PDF at full size, without fitting it to the page.",
});

// ── Name badges ───────────────────────────────────────────────
const BADGE = { s: [mm(85), mm(55)], m: [mm(90), mm(65)], l: [mm(100), mm(140)] };
const badge = (v, [name, more = ""], pics) => {
  const [W, H] = BADGE[v.size], p = new Page(W, H), tone = hexOf(v.color), ink = inkOn(tone), top = H * 0.24, k = H / mm(55) > 2 ? 1.7 : H / mm(55);
  p.rect(0, 0, W, top, { fill: tone });
  const lw = pics.logo?.src ? 34 * k : 0;
  if (lw) { p.rect(8 * k, top / 2 - 12 * k, 30 * k, 24 * k, { fill: "#ffffff", r: 4 }); p.pic(pics.logo, 10 * k, top / 2 - 10 * k, 26 * k, 20 * k); }
  p.fit(v.event, lw ? lw + 12 * k : W / 2, top / 2 + 4 * k, W - lw - 24 * k, { size: 12 * k, bold: true, color: ink, align: lw ? "left" : "center" });
  const first = name.split(" ")[0], rest = name.split(" ").slice(1).join(" "), room = H - top, big = sizeFor(first, W - 28, { size: Math.min(44, room * 0.4), bold: true }, 10);
  const block = big + (rest ? big * 0.2 + 12 * k : 0) + (more ? 14 * k : 0);
  let y = top + (room - block) / 2 + big * 0.8;
  p.text(first, W / 2, y, { size: big, bold: true, align: "center" });
  if (rest) { y += big * 0.2 + 13 * k; p.fit(rest, W / 2, y, W - 28, { size: 15 * k, align: "center" }); }
  if (more) { y += 15 * k; p.fit(more, W / 2, y, W - 28, { size: 10 * k, align: "center", color: wordsIn(tone) }); }
  return p.rect(0, 0, W, H, { stroke: "#d5d3da", lw: 0.4 });
};
export const nameBadges = maker({
  fields: [
    { id: "people", label: "People, one on each line", hint: "A comma starts the small line: Ada Example, Speaker", type: "area", rows: 7, default: "Ada Example, Speaker\nGrace Sample, Harbour Books\nAlan Placeholder\nKatherine Muster, Team\nEdsger Beispiel, Guest\nRadia Specimen, Speaker\nTim Dummy, Northlight Studio\nBarbara Example, Team" },
    { id: "event", label: "Event", type: "text", default: "Open workshop day" }, { id: "size", label: "Size", type: "choice", options: [["s", "85 x 55 mm"], ["m", "90 x 65 mm"], ["l", "100 x 140 mm"]], wide: true },
    { id: "color", label: "Colour", type: "color", default: "#4338ca" }, { id: "paper", label: "Paper", type: "choice", default: HERE, options: [["a4", "A4"], ["letter", "Letter"]] },
  ],
  pictures: [{ id: "logo", label: "Logo", edge: 400 }],
  name: () => "Name badges", png: 3,
  draw(v, pics) {
    const list = rows(v.people).map((l) => l.split(/[,;\t]/).map((s) => s.trim()));
    if (!list.length) problem("Write at least one name.");
    if (list.length > 400) problem("400 badges at a time are the most. Split the list.");
    return onSheets(list.map((x) => badge(v, [x[0], x.slice(1).join(", ")], pics)), PAPER[v.paper], ...BADGE[v.size]);
  },
  about: "Print at full size and cut along the marks. The first name is as large as it can be, so that it can be read from two metres.",
});

// ── Label sheets ──────────────────────────────────────────────
// [paper, width, height, gap between columns] in mm; they sit in the middle of the sheet
const IN = 25.4;
const SHEETS = { 21: ["a4", 63.5, 38.1, 2.5], 14: ["a4", 99.1, 38.1, 2.5], 24: ["a4", 63.5, 33.9, 2.5], 8: ["a4", 99.1, 67.7, 2.5], 65: ["a4", 38.1, 21.2, 2.5], 30: ["letter", 2.625 * IN, IN, 0.125 * IN], 10: ["letter", 4 * IN, 2 * IN, 0.1875 * IN] };
export const labelSheet = maker({
  fields: [
    { id: "text", label: "Labels", hint: "An empty line starts the next label.", type: "area", rows: 9, default: "Harbour Books Ltd\n7 Sample Quay\nBristol BS1 0AB\n\nAda Example\n12 Muster Lane\nLeeds LS1 0AA\n\nCorner Coffee\n3 Example Street\nLondon E1 0AA\n\nGrace Sample\n44 Placeholder Road\nYork YO1 0AB" },
    { id: "sheet", label: "Sheet", type: "choice", wide: true, options: [["21", "A4, 21 labels of 63.5 x 38.1 mm"], ["14", "A4, 14 labels of 99.1 x 38.1 mm"], ["24", "A4, 24 labels of 63.5 x 33.9 mm"], ["8", "A4, 8 labels of 99.1 x 67.7 mm"], ["65", "A4, 65 labels of 38.1 x 21.2 mm"], ["30", "Letter, 30 labels of 2 5/8 x 1 in"], ["10", "Letter, 10 labels of 4 x 2 in"]] },
    { id: "skip", label: "Labels already used", type: "slider", min: 0, max: 64, default: 0 }, { id: "copies", label: "Copies of each", type: "slider", min: 1, max: 65, default: 3 },
    { id: "align", label: "Text", type: "choice", options: [["left", "Left"], ["center", "Centre"]] }, { id: "size", label: "Largest letters", type: "slider", min: 6, max: 24, default: 12, unit: " pt" },
    { id: "lines", label: "Print the edges of the labels", hint: "For cutting plain paper", type: "switch" },
  ],
  name: () => "Labels", png: 3,
  draw(v) { return sheetOf(v, true); },
  print(v) { return sheetOf(v, v.lines); },
  about: "The dashed edges are only for you to look at, unless you switch them on. Print at full size and try plain paper first.",
});
function sheetOf(v, outline) {
  const [paper, w, h, gap] = SHEETS[v.sheet], W = mm(w), H = mm(h), pad = Math.min(12, W * 0.08);
  const all = v.text.replace(/\r/g, "").split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  if (!all.length) problem("Write the text of at least one label.");
  const list = all.flatMap((s) => Array(v.copies).fill(s));
  if (list.length > 2000) problem("2,000 labels at a time are the most.");
  const drawn = new Map(all.map((s) => {
    const p = new Page(W, H), room = W - 2 * pad, size = sizeForBox(s, room, H - 2 * Math.min(pad, 8), { size: v.size, lead: 1.25 }, 5), high = wrap(s, room, { size }).length * size * 1.25;
    p.para(s, pad, (H - high) / 2, room, { size, lead: 1.25, align: v.align });
    return [s, p];
  }));
  return onSheets(list.map((s) => drawn.get(s)), PAPER[paper], W, H, { gapX: mm(gap), marks: false, skip: Math.min(v.skip, Number(v.sheet) - 1), outline: outline ? 5 : false });
}

// ── Price tags ────────────────────────────────────────────────
const TAG = { s: [mm(63), mm(38)], m: [mm(95), mm(55)], l: [mm(190), mm(130)] };
function tag(v, [name = "", price = "", old = "", small = ""]) {
  const [W, H] = TAG[v.size], p = new Page(W, H), tone = hexOf(v.color), sale = !!old, back = sale ? tone : "#ffffff", ink = sale ? inkOn(tone) : INK, k = H / mm(55), M = 10 * k;
  p.rect(0, 0, W, H, { fill: back });
  if (!sale) p.rect(0, 0, 5 * k, H, { fill: tone });
  const x = M + (sale ? 0 : 4 * k), room = W - x - M, size = sizeForBox(name, room, 30 * k, { size: 14 * k, bold: true, lead: 1.15 }, 5);
  p.para(name, x, M - 2 * k, room, { size, bold: true, lead: 1.15, color: ink, most: 2 });
  // the last two digits stand smaller and higher, as on a real tag
  const m = /^(\D*)([\d.,\s']*\d)([.,]\d{2})(\D*)$/.exec(price) ?? [null, price, "", "", ""], [, sign, whole, part, after] = m, one = `${sign}${whole}`;
  const wide = room - (sale ? 0 : 0), big = sizeFor(one, wide * (part ? 0.74 : 0.98), { size: 58 * k, bold: true }, 10), y = H - M - (small ? 13 * k : 3 * k);
  const color = sale ? ink : wordsIn(tone);
  p.text(one, x, y, { size: big, bold: true, color });
  const at = x + p.ops.at(-1).w + 1.5 * k;
  if (part) p.fit(part.slice(1), at, y - big * 0.36, W - at - 6, { size: big * 0.46, bold: true, color });
  if (after.trim()) p.fit(after.trim(), at, y, W - at - 6, { size: big * 0.3, color });
  if (old) { const o = { size: 13 * k, color: ink, align: "right" }; p.text(old, W - M, y, o); const w = p.ops.at(-1).w; p.line(W - M - w - 2, y - 1.5 * k, W - M + 2, y - 7.5 * k, { stroke: ink, lw: 1.2 * k }); }
  p.fit(small, x, H - M + 2 * k, room, { size: 8.5 * k, color: sale ? mix(ink, tone, 0.85) : GREY });
  return p;
}
export const priceTags = maker({
  fields: [
    { id: "list", label: "Goods, one on each line", hint: "Name ; price ; old price ; small line. Leave out what you don't need.", type: "area", rows: 8, default: "Oak chopping board ; £24.50 ; ; Made in the workshop\nBeeswax polish, 250 ml ; £8.90 ; £11.00 ; Until Saturday\nLinen tea towel ; £6 ; ; Washes at 60 degrees\nWall clock, walnut ; £79.00 ; £95.00\nEnamel mug ; £12.75\nBread knife ; £34.00" },
    { id: "size", label: "Size", type: "choice", options: [["m", "Shelf"], ["s", "Small"], ["l", "Half a page"]], wide: true },
    { id: "color", label: "Colour", type: "color", default: "#b91c1c" }, { id: "paper", label: "Paper", type: "choice", default: HERE, options: [["a4", "A4"], ["letter", "Letter"]] },
  ],
  name: () => "Price tags", png: 3,
  draw(v) {
    const list = rows(v.list).map((l) => l.split(/[;\t]/).map((s) => s.trim()));
    if (!list.length) problem("Write at least one line, for example: Enamel mug ; 12.75");
    if (list.length > 500) problem("500 tags at a time are the most.");
    return onSheets(list.map((r) => tag(v, r)), PAPER[v.paper], ...TAG[v.size]);
  },
  about: "A line with an old price becomes a sale tag. You can paste rows from a spreadsheet.",
});
