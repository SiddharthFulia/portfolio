// Bar codes to print, one large or many on a sheet.
import { problem } from "../../problem.js";
import { CODES, barcode } from "./barcode.js";
import { onSheets } from "./cards";
import { HERE, PAPER, Page, mm, sizeFor } from "./paper.js";
import { maker } from "./parts";

function draw(kind, line, { module, high, words }) {
  const [value, ...name] = line.split(/[;\t]/).map((s) => s.trim()), c = barcode(kind, value), k = mm(module), h = mm(high), n = c.bits.length, ends = c.groups && words, text = Math.max(8, 11 * k), title = name.join(" ");
  // the frame around ITF-14 is a line as thick as 4 bars. It touches the bars above and below, and at the sides the white edge lies inside of it
  const edge = c.frame ? 4 * k : 0, white = c.quiet * k, top = 8 + (title ? 15 : 0) + edge, W = n * k + 2 * (white + edge) + (edge && 2 * k), H = top + h + edge + (words ? text + 6 : 6) + 6, p = new Page(W, H), x = (W - n * k) / 2;
  if (title) p.fit(title, W / 2, 17, W - 8, { size: 10, bold: true, align: "center" });
  if (edge) p.rect(x - white - edge / 2, top - edge / 2, n * k + 2 * white + edge, h + edge, { stroke: "#000000", lw: edge });
  let d = "";
  for (let i = 0; i < n; i++) if (c.bits[i] === "1") { let w = 1; while (c.bits[i + w] === "1") w++; const long = ends && c.guards.some(([a, b]) => i >= a && i < b); d += `M${i} 0h${w}v${((h + (long ? text * 0.55 : 0)) / k).toFixed(2)}h${-w}z`; i += w - 1; }
  p.path(d, { x, y: top, k, fill: "#000000" });
  const y = top + h + text + edge + 1;
  if (ends) for (const [s, a, b] of c.groups) {
    if (b === undefined) { p.text(s, x + a * k, y, { size: text }); continue; }
    // the digits stand under their bars, evenly
    const step = ((b - a) * k) / s.length;
    [...s].forEach((ch, i) => p.text(ch, x + a * k + step * (i + 0.5), y, { size: text, align: "center" }));
  } else if (words) p.text(c.text, W / 2, y, { size: sizeFor(c.text, W, { size: text }, 5), align: "center" });
  return p;
}
export const barcodeGenerator = maker({
  fields: [
    { id: "kind", label: "Kind", type: "choice", wide: true, options: Object.entries({ code128: "Code 128, for any text", ean13: "EAN-13, for goods in shops", ean8: "EAN-8, for small goods", upc: "UPC-A, for shops in North America", code39: "Code 39, for older readers", itf14: "ITF-14, for boxes" }) },
    { id: "text", label: "Codes, one on each line", hint: "A name can follow after a semicolon: BOX-0042 ; Shelf 3", type: "area", rows: 4, default: "BOX-0042 ; Shelf 3" },
    { id: "module", label: "Thinnest bar", type: "slider", min: 0.2, max: 1, step: 0.01, default: 0.33, unit: " mm" }, { id: "high", label: "Height", type: "slider", min: 5, max: 50, default: 18, unit: " mm" },
    { id: "words", label: "Write the code below the bars", type: "switch", default: true },
    { id: "paper", label: "Paper for several", type: "choice", default: HERE, options: [["a4", "A4"], ["letter", "Letter"]] },
  ],
  name: (v) => `${CODES[v.kind][0]} ${v.text.split(/[;\n]/)[0].trim()}`, png: 8, svg: true,
  draw(v) {
    const all = v.text.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!all.length) problem("Write what the code should say.");
    if (all.length > 500) problem("500 codes at a time are the most.");
    const pages = all.map((l) => draw(v.kind, l, v));
    if (pages.length === 1) return pages;
    const w = Math.max(...pages.map((p) => p.w)) + 8, h = Math.max(...pages.map((p) => p.h)) + 8;
    return onSheets(pages.map((p) => new Page(w, h).put(p, (w - p.w) / 2, (h - p.h) / 2)), PAPER[v.paper], w, h, { marks: false });
  },
  about: "Numbers for goods in shops are given out by GS1; made-up ones may belong to somebody. Print dark bars on light paper and test one with a reader before you print many.",
});
