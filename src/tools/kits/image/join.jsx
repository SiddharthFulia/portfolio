// Several pictures in one: next to each other, as a collage, as a sheet for games and websites.
import { useMemo, useRef } from "react";
import { zipSync } from "fflate";
import { Button } from "../../../components/ui";
import { TextOut } from "../../parts/Answer";
import Fields from "../../parts/Fields";
import { baseName } from "../../parts/files";
import { canvas, toBlob } from "../../parts/pictures";
import { problem } from "../../problem";
import { board } from "./board";
import { RATIOS, Ratios, ratioOf } from "./CropBox";
import { cover, drawn, fontOf, ready } from "./lib";
import { arrows, follow } from "./parts";

const MOST = 90e6;
const room = (w, h) => { if (w > 16000 || h > 16000 || w * h > MOST) problem("The result would be too large for a browser. Take fewer pictures or a smaller size."); };

// ── Side by side ──
export const combineImages = board({
  samples: ["mountain", "surfer"], tag: "combined", edgeFull: 4000,
  fields: [
    { id: "way", label: "Place them", type: "choice", options: [["across", "Side by side"], ["down", "Below each other"]], wide: true },
    { id: "fit", label: "Different sizes", type: "choice", options: [["same", "Make equal"], ["start", "Line up"], ["center", "Centre"]], wide: true },
    { id: "gap", label: "Space between", type: "slider", min: 0, max: 15, step: 0.5, default: 1.5, unit: "%" }, { id: "edge", label: "Edge around", type: "slider", min: 0, max: 15, step: 0.5, default: 0, unit: "%" }, { id: "round", label: "Round corners", type: "slider", min: 0, max: 20, default: 0, unit: "%" },
    { id: "words", label: "Words on them", type: "text", placeholder: "Before, After", hint: "One for each picture, with commas between them.", wide: true }, { id: "clear", label: "See-through background", type: "switch" }, { id: "back", label: "Background", type: "color", default: "#ffffff", when: (v) => !v.clear },
  ],
  async draw(pics, { way, fit, gap, edge, round, words, clear, back }) {
    const across = way === "across", side = Math.min(...pics.map((p) => (across ? p.pic.height : p.pic.width))), box = pics.map(({ pic }) => { const k = fit === "same" ? side / (across ? pic.height : pic.width) : 1; return [Math.round(pic.width * k), Math.round(pic.height * k)]; });
    const deep = Math.max(...box.map((b) => b[across ? 1 : 0])), unit = Math.min(deep, Math.max(...box.map((b) => b[across ? 0 : 1]))), g = Math.round((gap / 100) * unit), e = Math.round((edge / 100) * unit), long = box.reduce((n, b) => n + b[across ? 0 : 1], 0) + g * (pics.length - 1), W = (across ? long : deep) + 2 * e, H = (across ? deep : long) + 2 * e; room(W, H);
    const c = canvas(W, H), x = c.getContext("2d"), said = words.split(",").map((s) => s.trim()), px = unit * 0.058; if (!clear) { x.fillStyle = back; x.fillRect(0, 0, W, H); } x.imageSmoothingQuality = "high"; await ready(`600 ${px}px ${fontOf("sans")}`);
    let at = e; pics.forEach(({ pic }, i) => { const [w, h] = box[i], off = fit === "center" ? Math.round((deep - (across ? h : w)) / 2) : 0, X = across ? at : e + off, Y = across ? e + off : at; x.save(); if (round) { x.beginPath(); x.roundRect(X, Y, w, h, (round / 100) * Math.min(w, h)); x.clip(); } x.drawImage(pic.width > w * 1.6 ? drawn(pic, w, h) : pic, X, Y, w, h);
      if (said[i]) { x.font = `600 ${px}px ${fontOf("sans")}`; const tw = x.measureText(said[i]).width; x.fillStyle = "rgba(10,10,14,.74)"; x.beginPath(); x.roundRect(X + px * 0.7, Y + h - px * 2.4, tw + px * 1.2, px * 1.7, px * 0.85); x.fill(); x.fillStyle = "#fff"; x.textBaseline = "middle"; x.fillText(said[i], X + px * 1.3, Y + h - px * 1.53); } x.restore(); at += (across ? w : h) + g; });
    return c;
  },
});

// ── Collage ──
const PLANS = { 2: ["r2", "c2", "r1.1"], 3: ["r1.2", "c1.2", "r2.1", "c2.1", "r3", "c3"], 4: ["r2.2", "c1.3", "r1.3", "r3.1", "c3.1", "r1.2.1"], 5: ["r2.3", "r3.2", "c2.3", "c1.2.2", "r1.4", "r1.2.2"], 6: ["r3.3", "r2.2.2", "r1.2.3", "c1.2.3", "c2.2.2", "r1.3.2"], 7: ["r2.3.2", "r3.4", "c2.3.2", "r1.3.3", "r3.1.3"], 8: ["r4.4", "r3.2.3", "c3.2.3", "r2.3.3", "r2.2.2.2"], 9: ["r3.3.3", "r2.3.4", "c2.3.4", "r4.1.4", "r1.4.4"] };
export function plansFor(n) { if (PLANS[n]) return PLANS[n]; const out = []; for (const k of [Math.round(Math.sqrt(n)), Math.round(Math.sqrt(n)) + 1, Math.max(2, Math.round(Math.sqrt(n)) - 1)]) for (const d of ["r", "c"]) out.push(d + Array.from({ length: k }, (_, i) => Math.floor(((i + 1) * n) / k) - Math.floor((i * n) / k)).join(".")); return [...new Set(out)]; }
/** The places of a plan in a box of 1 x 1. "r1.2": one picture in the first row, two in the second; "c" is the same in columns. */
export function cells(plan) {
  const list = plan.slice(1).split(".").map(Number), most = Math.max(...list), weight = list.map((n) => (n < most ? 1 + 0.35 * (1 - n / most) * 2 : 1)), all = weight.reduce((a, b) => a + b, 0), out = []; let y = 0;
  if (list.length === 1) return Array.from({ length: list[0] }, (_, i) => (plan[0] === "r" ? [i / list[0], 0, 1 / list[0], 1] : [0, i / list[0], 1, 1 / list[0]]));
  list.forEach((n, r) => { const h = weight[r] / all; for (let i = 0; i < n; i++) out.push(plan[0] === "r" ? [i / n, y, 1 / n, h] : [y, i / n, h, 1 / n]); y += h; });
  return out;
}
const planOf = (v, n) => { const all = plansFor(n); return all.includes(v.plan) ? v.plan : all[0]; };
const rectsOf = (v, n, W, H) => { const u = Math.min(W, H), g = (v.gap / 100) * u, e = (v.edge / 100) * u; return cells(planOf(v, n)).map(([x, y, w, h]) => [e + x * (W - 2 * e + g), e + y * (H - 2 * e + g), w * (W - 2 * e + g) - g, h * (H - 2 * e + g) - g]); };
const PLACE = { x: 0.5, y: 0.5, zoom: 1 }, keyOf = (f, i) => `${f.name}${f.size}${i}`;
function Plans({ v, set, files }) {
  const n = files.length; if (n < 2) return null; const now = planOf(v, n);
  return (
    <>
      <div><p className="tl-label mb-2">Shape</p><Ratios value={v.ratio} onChange={(ratio) => set({ ...v, ratio })} list={RATIOS.filter((r) => r[0] !== "free" && r[0] !== "own")} /></div>
      <div><p className="tl-label mb-2">Layout</p><div className="im-plans">{plansFor(n).map((p, i) => <Button variant="bare" key={p} aria-label={`Layout ${i + 1}`} aria-pressed={p === now} onClick={() => set({ ...v, plan: p })}><svg viewBox="0 0 40 40" aria-hidden>{cells(p).map(([x, y, w, h], k) => <rect key={k} x={x * 40 + 1} y={y * 40 + 1} width={w * 40 - 2} height={h * 40 - 2} rx="2.5" />)}</svg></Button>)}</div></div>
    </>
  );
}
function Cells({ v, list, state, work, live }) {
  const c = live.value, fingers = useRef(new Map()).current; if (!c || !list.length) return null; const W = c.width, H = c.height;
  return rectsOf(v, list.length, W, H).map(([x, y, w, h], i) => {
    const p = list[i]; if (!p) return null; const key = keyOf(p.file, i), at = { ...PLACE, ...state.places[key] }, move = (next) => work.set((s) => ({ ...s, places: { ...s.places, [key]: { ...PLACE, ...s.places[key], ...next } } })), clamp = (n, a, b) => Math.min(b, Math.max(a, n));
    // how far the picture sticks out of its place, as a share of the whole collage
    const k = Math.max(w / p.pic.width, h / p.pic.height) * at.zoom, ox = (p.pic.width * k - w) / W, oy = (p.pic.height * k - h) / H, pan = (dx, dy) => move({ x: ox > 0.001 ? clamp(at.x - dx / ox, 0, 1) : 0.5, y: oy > 0.001 ? clamp(at.y - dy / oy, 0, 1) : 0.5 }), zoom = (f) => move({ zoom: clamp((state.places[key]?.zoom ?? 1) * f, 1, 6) });
    return (
      <Button variant="bare" key={key} className="im-cell" aria-label={`${p.file.name}. Drag or arrow keys move the picture in its place, plus and minus change its size.`} style={{ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` }}
        onPointerDown={(e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) follow(e, e.currentTarget.closest(".im-box"), (dx, dy) => fingers.size < 2 && pan(dx, dy)); }}
        onPointerMove={(e) => { if (!fingers.has(e.pointerId)) return; if (fingers.size === 2) { const [a, b] = [...fingers.values()], was = Math.hypot(a[0] - b[0], a[1] - b[1]); fingers.set(e.pointerId, [e.clientX, e.clientY]); const [c1, d1] = [...fingers.values()]; zoom(Math.hypot(c1[0] - d1[0], c1[1] - d1[1]) / (was || 1)); } else fingers.set(e.pointerId, [e.clientX, e.clientY]); }}
        onPointerUp={(e) => fingers.delete(e.pointerId)} onPointerCancel={(e) => fingers.delete(e.pointerId)} onWheel={(e) => zoom(Math.exp(-e.deltaY / 500))}
        onKeyDown={(e) => { const d = arrows(e, 0.02); if (d) pan(...d); if (e.key === "+" || e.key === "=") zoom(1.1); if (e.key === "-") zoom(1 / 1.1); }} />
    );
  });
}
export const collageMaker = board({
  samples: ["tokyo", "surfer", "dragon", "robot"], tag: "collage", most: 30, edgeFull: 3500, start: { places: {} }, state: (s) => s.places, Controls: Plans, Over: Cells,
  said: () => "Drag a picture to move it in its place. Drag the small ones to change their order.",
  fields: [
    { id: "ratio", label: "Shape", type: "text", default: "1:1", hidden: true }, { id: "plan", label: "Layout", type: "text", default: "", hidden: true },
    { id: "gap", label: "Space between", type: "slider", min: 0, max: 10, step: 0.25, default: 2, unit: "%" }, { id: "edge", label: "Edge around", type: "slider", min: 0, max: 12, step: 0.25, default: 2, unit: "%" }, { id: "round", label: "Round corners", type: "slider", min: 0, max: 50, default: 4, unit: "%" }, { id: "back", label: "Background", type: "color", default: "#ffffff" },
    { id: "size", label: "Longest side", type: "choice", options: [["1080", "1080 px"], ["2160", "2160 px"], ["4320", "4320 px"]] },
  ],
  async draw(pics, v, { full, state }) {
    const r = ratioOf(v.ratio) || 1, L = full ? Number(v.size) : 1200, W = Math.round(r >= 1 ? L : L * r), H = Math.round(r >= 1 ? L / r : L), c = canvas(W, H), x = c.getContext("2d"); x.fillStyle = v.back; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = "high";
    rectsOf(v, pics.length, W, H).forEach(([a, b, w, h], i) => { if (w < 1 || h < 1) return; const { pic, file } = pics[i], p = { ...PLACE, ...state.places[keyOf(file, i)] }, k = Math.max(w / pic.width, h / pic.height) * p.zoom; x.save(); x.beginPath(); x.roundRect(a, b, w, h, (v.round / 100) * Math.min(w, h)); x.clip(); cover(x, k < 0.55 ? drawn(pic, pic.width * k * 1.02, pic.height * k * 1.02) : pic, a, b, w, h, p.x, p.y, p.zoom); x.restore(); });
    return c;
  },
});

// ── Sprite sheet ──
/** Puts rectangles into rows, high ones first: { places: [[x, y]], width, height }. */
export function pack(sizes, gap) {
  const order = sizes.map((s, i) => [i, ...s]).sort((a, b) => b[2] - a[2] || b[1] - a[1]), area = sizes.reduce((n, [w, h]) => n + (w + gap) * (h + gap), 0), widest = Math.max(...sizes.map((s) => s[0])); let best = null;
  for (let t = 0; t < 12; t++) { const W = Math.max(widest, Math.round(Math.sqrt(area) * (0.8 + t * 0.08))), places = []; let x = 0, y = 0, row = 0, right = 0; for (const [i, w, h] of order) { if (x && x + w > W) { x = 0; y += row + gap; row = 0; } places[i] = [x, y]; x += w + gap; row = Math.max(row, h); right = Math.max(right, x - gap); } const H = y + row, waste = right * H * (1 + Math.abs(Math.log(right / H)) * 0.15); if (!best || waste < best.waste) best = { places, width: right, height: H, waste }; }
  return best;
}
const classOf = (name, seen) => { let s = baseName(name).toLowerCase().replace(/^example-/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "picture"; if (/^\d/.test(s)) s = `i-${s}`; const n = seen.get(s) ?? 0; seen.set(s, n + 1); return n ? `${s}-${n + 1}` : s; };
export function sheetOf(pics, v) {
  const most = Number(v.most), seen = new Map(), sizes = pics.map(({ width, height, vector }) => { const k = most ? Math.min(vector ? Infinity : 1, most / Math.max(width, height)) : 1; return [Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k))]; }), gap = Math.round(v.gap), names = pics.map((p) => classOf(p.file.name, seen));
  if (v.way === "pack") return { ...pack(sizes, gap), sizes, names }; const cw = Math.max(...sizes.map((s) => s[0])), ch = Math.max(...sizes.map((s) => s[1])), cols = v.way === "row" ? pics.length : v.way === "column" ? 1 : Math.ceil(Math.sqrt(pics.length)), rows = Math.ceil(pics.length / cols);
  return { places: sizes.map(([w, h], i) => [(i % cols) * (cw + gap) + Math.floor((cw - w) / 2), Math.floor(i / cols) * (ch + gap) + Math.floor((ch - h) / 2)]), width: cols * (cw + gap) - gap, height: rows * (ch + gap) - gap, sizes, names };
}
export const cssOf = (s) => `.sprite {\n  display: inline-block;\n  background: url("sprites.png") no-repeat;\n  background-size: ${s.width}px ${s.height}px;\n}\n${s.names.map((n, i) => `.sprite-${n} { width: ${s.sizes[i][0]}px; height: ${s.sizes[i][1]}px; background-position: ${s.places[i][0] ? `-${s.places[i][0]}px` : 0} ${s.places[i][1] ? `-${s.places[i][1]}px` : 0}; }`).join("\n")}\n`;
const jsonOf = (s) => `${JSON.stringify({ image: "sprites.png", width: s.width, height: s.height, frames: Object.fromEntries(s.names.map((n, i) => [n, { x: s.places[i][0], y: s.places[i][1], w: s.sizes[i][0], h: s.sizes[i][1] }])) }, null, 2)}\n`;
function Code({ live, v, set }) { const s = live.value?.sheet, text = useMemo(() => (s ? (v.code === "json" ? jsonOf(s) : cssOf(s)) : ""), [s, v.code]); return <div className="tl-panel im-set"><Fields fields={[{ id: "code", label: "Written as", type: "choice", options: [["css", "CSS"], ["json", "JSON, for games"]] }]} values={v} onChange={set} /><TextOut text={text} label={v.code === "json" ? "sprites.json" : "sprites.css"} file={v.code === "json" ? "sprites.json" : "sprites.css"} mono /></div>; }
export const spriteSheet = board({
  samples: ["robot", "runner", "dragon", "surfer", "samurai", "tokyo"], tag: "sprites", edge: 1200, most: 400, vectors: true, Below: Code, saveAs: [["png", "Picture (PNG)"], ["zip", "ZIP with CSS and JSON"]],
  files: { zip: async (c) => new Blob([zipSync({ "sprites.png": [new Uint8Array(await (await toBlob(c)).arrayBuffer()), { level: 0 }], "sprites.css": new TextEncoder().encode(cssOf(c.sheet)), "sprites.json": new TextEncoder().encode(jsonOf(c.sheet)) })], { type: "application/zip" }) },
  said: (_, { out }) => (out?.sheet ? `${out.sheet.width} × ${out.sheet.height} px, ${out.sheet.names.length} pictures` : ""),
  fields: [{ id: "way", label: "Order them", type: "choice", options: [["pack", "Tight"], ["grid", "Grid"], ["row", "One row"], ["column", "Column"]], wide: true }, { id: "gap", label: "Space between", type: "slider", min: 0, max: 32, default: 2, unit: " px" }, { id: "most", label: "Longest side of each, in pixels", type: "choice", options: [["0", "Own"], ["256", "256"], ["128", "128"], ["64", "64"], ["32", "32"]] }, { id: "code", label: "Code", type: "choice", options: [["css", "CSS"], ["json", "JSON"]], hidden: true }],
  async draw(pics, v) {
    const s = sheetOf(pics, v); room(s.width, s.height); const c = canvas(s.width, s.height), x = c.getContext("2d"); s.places.forEach(([a, b], i) => { const [w, h] = s.sizes[i]; x.drawImage(drawn(pics[i].pic, w, h), a, b); }); return Object.assign(c, { sheet: s });
  },
});
