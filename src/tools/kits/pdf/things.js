// Writes what lies on a board into the PDF.
import { canvas, decode } from "../../parts/pictures.js";
import { openPdf, savePdf } from "../../parts/pdf.js";
import { burnNotes, frameOf, inverse, painter, pixels, point } from "./paint.js";

/** The first line of letters sits this much of their size below the top, as in a browser with line-height 1.2. */
const DOWN = { sans: 0.9465, serif: 0.9375, mono: 0.8665 };
export const FAMILY = { sans: "Helvetica, Arial, sans-serif", serif: "'Times New Roman', Times, serif", mono: "'Courier New', Courier, monospace" };

async function picture(doc, src, seen) {
  if (!seen.has(src)) {
    const b = await decode(await (await fetch(src)).blob()), c = canvas(b.width, b.height), x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(b, 0, 0); seen.set(src, pixels(doc, x.getImageData(0, 0, c.width, c.height)));
  }
  return seen.get(src);
}

/** Has somebody signed this file with a certificate? Any change makes that worthless. */
async function isSigned(doc) {
  const { PDFDict, PDFName } = await import("@cantoo/pdf-lib");
  return doc.context.enumerateIndirectObjects().some(([, o]) => o instanceof PDFDict && o.has(PDFName.of("ByteRange")));
}

/** A field with a ground of its own would hide what is written over it, so it becomes a part of the page first. */
async function clearFields(page, items) {
  const { PDFArray, PDFDict, PDFName } = await import("@cantoo/pdf-lib"), f = frameOf(page), back = inverse(f.toPage);
  await burnNotes(page, (kind, a) => {
    const look = a.lookup(PDFName.of("MK")), rect = a.lookup(PDFName.of("Rect"));
    if (kind !== "Widget" || !(look instanceof PDFDict) || !look.has(PDFName.of("BG")) || !(rect instanceof PDFArray)) return false;
    const [x1, y1, x2, y2] = rect.asArray().map((n) => n.asNumber()), [a1, b1] = point(back, x1, y1), [a2, b2] = point(back, x2, y2);
    return items.some((i) => i.x < Math.max(a1, a2) && i.x + (i.w ?? 60) > Math.min(a1, a2) && f.H - i.y > Math.min(b1, b2) && f.H - i.y - (i.h ?? 12) < Math.max(b1, b2));
  });
}

/** Gives { blob, signed }: signed is true when a digital signature got lost by this. */
export async function writeThings(file, items) {
  const doc = await openPdf(file), signed = await isSigned(doc), ink = await painter(doc), pages = doc.getPages(), seen = new Map(), words = items.filter((i) => i.text);
  if (words.length) await ink.learn(words.map((i) => i.text), [...new Set(words.map((i) => !!i.bold))].map((bold) => ({ bold })));
  for (const p of new Set(items.map((i) => i.page))) {
    if (!pages[p]) continue;
    await clearFields(pages[p], items.filter((t) => t.page === p));
    const s = ink.sheet(pages[p]);
    for (const i of items.filter((t) => t.page === p)) {
      const { x, y, w, h, color = "#111111", line = 1.5 } = i, low = s.H - y - (h ?? 0), at = ([u, v]) => [x + u * w, s.H - y - v * h];
      if (i.kind === "picture") s.image(await picture(doc, i.src, seen), x, low, w, h);
      else if (i.kind === "text") i.text.split("\n").forEach((l, n) => s.text(l, x, s.H - y - (DOWN[i.font ?? "sans"] + n * 1.2) * i.size, { size: i.size, color, font: i.font, bold: i.bold }));
      else if (i.kind === "box") s.rect(x, low, w, h, i.fill ? { fill: color } : { stroke: color, width: line });
      else if (i.kind === "ring") s.ellipse(x + w / 2, low + h / 2, w / 2, h / 2, { stroke: color, width: line });
      else if (i.kind === "tick") s.path([[0.08, 0.55], [0.38, 0.86], [0.93, 0.12]].map(at), { stroke: color, width: Math.min(w, h) * 0.13 });
      else if (i.kind === "cross") { s.path([[0.12, 0.12], [0.88, 0.88]].map(at), { stroke: color, width: Math.min(w, h) * 0.12 }); s.path([[0.88, 0.12], [0.12, 0.88]].map(at), { stroke: color, width: Math.min(w, h) * 0.12 }); }
      else if (i.kind === "pen") s.path(i.points.map(at), { stroke: color, width: line, curve: true });
      else if (i.kind === "line" || i.kind === "arrow") {
        const [a, b] = i.points.map(at); s.line(...a, ...b, { stroke: color, width: line });
        if (i.kind === "arrow") { const r = Math.atan2(b[1] - a[1], b[0] - a[0]), g = 6 + line * 3; s.path([[b[0] + g * Math.cos(r + 2.6), b[1] + g * Math.sin(r + 2.6)], b, [b[0] + g * Math.cos(r - 2.6), b[1] + g * Math.sin(r - 2.6)]], { stroke: color, width: line }); }
      }
    }
    s.end();
  }
  return { blob: await savePdf(doc), signed };
}
