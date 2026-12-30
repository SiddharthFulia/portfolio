// Cutting the edges of pages: a box that is dragged, or the white around the print.
import { useEffect, useRef, useState } from "react";
import { baseName } from "../../parts/files";
import { num } from "../../parts/numbers";
import { openPdf, pagesOf, readPdf, savePdf } from "../../parts/pdf";
import { problem } from "../../problem";
import Board from "./Board";
import { count, SOME, small } from "./marks";
import { frameOf, point } from "./paint";
import { MM } from "./papers";
import { drawPage } from "./raster";

const SIDES = ["left", "top", "right", "bottom"];
const mm = (n) => Math.round((n / MM) * 10) / 10;

/** The part of a page with something on it, in points from the top left as seen; null for an empty one. */
export async function inkBox(pdf, i) {
  const c = await drawPage(pdf, i, { width: 700 }), { data, width: w, height: h } = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height), k = c.W / w;
  // the colour in the corners is the paper
  const corner = [0, w - 1, w * (h - 1), w * h - 1].map((p) => [0, 1, 2].map((n) => data[p * 4 + n])).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2])[2];
  let l = w, t = h, r = -1, b = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = (y * w + x) * 4; if (Math.abs(data[p] - corner[0]) + Math.abs(data[p + 1] - corner[1]) + Math.abs(data[p + 2] - corner[2]) > 36) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } }
  c.width = c.height = 1;
  return r < 0 ? null : { x: l * k, y: t * k, w: (r - l + 1) * k, h: (b - t + 1) * k };
}
const grown = (b, gap, W, H) => { const x = Math.max(0, b.x - gap), y = Math.max(0, b.y - gap); return { x, y, w: Math.min(W, b.x + b.w + gap) - x, h: Math.min(H, b.y + b.h + gap) - y }; };

function Stage({ files: [file], values, set }) {
  const [now, setNow] = useState(null), [white, setWhite] = useState(null), W = now?.W ?? 595, H = now?.H ?? 842, own = values.how === "white";
  const [l, t, r, b] = SIDES.map((s) => (num(values[s]) || 0) * MM), latest = useRef(set); latest.current = set;
  useEffect(() => { if (!own || !now) return undefined; let here = true; setWhite(null); inkBox(now.pdf, now.page).then((x) => here && setWhite(x)).catch(() => {}); return () => { here = false; }; }, [own, now]);
  const box = own ? white && grown(white, Number(values.gap) * MM, W, H) : { x: l, y: t, w: Math.max(4, W - l - r), h: Math.max(4, H - t - b) };
  const it = {
    items: box ? [{ id: "cut", page: now?.page ?? 0, kind: "crop", ...box }] : [], undo: null, chosen: own ? null : { id: "cut", page: now?.page ?? 0 }, choose: () => {}, add: () => {}, remove: () => {},
    put: (_, m) => { if (own) return; const n = { ...box, ...m }; set({ left: mm(n.x), top: mm(n.y), right: mm(Math.max(0, W - n.x - n.w)), bottom: mm(Math.max(0, H - n.y - n.h)) }); },
  };
  return <Board file={file} it={it} only onPage={setNow} nameOf={() => "What stays"} hint={own ? "Each page is cut around what is printed on it." : "Drag the frame or its handles. Everything outside is cut off."} render={() => <i className="pf-cut" />} />;
}

export const cropPdf = {
  kind: "files", saving: false, large: true, auto: small, accept: ".pdf,application/pdf", title: "Drop a PDF here", verb: "Cut", Stage,
  nothing: "Drag the frame, the new file appears here.",
  fields: [
    { id: "how", label: "Cut", type: "choice", options: [["box", "With the frame"], ["white", "White edges"]], default: "box", wide: true },
    ...[["left", "Left"], ["right", "Right"], ["top", "Top"], ["bottom", "Bottom"]].map(([id, label]) => ({ id, label, type: "number", min: 0, default: "0", unit: "mm", when: (v) => v.how === "box" })),
    { id: "gap", label: "Leave around the print", type: "slider", min: 0, max: 30, default: 5, unit: " mm", when: (v) => v.how === "white" },
    { ...SOME, hint: "The part that is cut off is only hidden: a PDF program can bring it back." },
  ],
  async run([file], v, { progress, signal }) {
    const doc = await openPdf(file), pages = doc.getPages(), list = pagesOf(v.pages, pages.length), white = v.how === "white", pdf = white ? await readPdf(file) : null;
    const [l, t, r, b] = SIDES.map((s) => { const n = String(v[s]).trim() ? num(v[s]) : 0; return n >= 0 ? n * MM : problem(`"${v[s]}" is not a size in millimetres.`); });
    if (!white && !(l + t + r + b)) return null;
    let empty = 0;
    try {
      for (const [k, i] of list.entries()) {
        if (signal.aborted) return null;
        const f = frameOf(pages[i]), ink = white ? await inkBox(pdf, i) : null;
        if (white && !ink) { empty += 1; continue; }
        const s = white ? grown(ink, v.gap * MM, f.W, f.H) : { x: l, y: t, w: f.W - l - r, h: f.H - t - b };
        if (s.w < 9 || s.h < 9) problem(`Page ${i + 1} is ${Math.round(mm(f.W))} × ${Math.round(mm(f.H))} mm, nothing of it would be left.`);
        const [a, c] = [point(f.toPage, s.x, f.H - s.y - s.h), point(f.toPage, s.x + s.w, f.H - s.y)];
        pages[i].setCropBox(Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.abs(a[0] - c[0]), Math.abs(a[1] - c[1]));
        progress((k + 1) / list.length);
      }
    } finally { pdf?.destroy(); }
    if (empty === list.length) problem("These pages are empty, there is nothing to cut around.");
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-cropped.pdf`, note: `${count(list.length - empty)} cut${empty ? `, ${count(empty)} without print left as ${empty === 1 ? "it was" : "they were"}` : ""}` };
  },
};
