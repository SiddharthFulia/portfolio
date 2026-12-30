// Drawings: paths point by point, waves, blobs, icons.
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, FlipHorizontal2, Maximize, Plus, X } from "lucide-react";
import { Button } from "../../../components/ui";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { canvas, decode, toBlob } from "../../parts/pictures.js";
import { notice } from "../../../lib/notice";
import { hex, mix, oklch, readColor, safe } from "./color.js";
import { Handle, between, round, Roam } from "./drag";
import * as FIRST from "./iconfirst.js";
import { searchIcons } from "./iconwords.js";
import { patch } from "./layers";
import { boundsOf, parsePath, pathIn, place, smooth, split, toCurves, walk, writePath } from "./path.js";
import { dice, cssUrl } from "./tiles.js";
import { Group, rule, studio } from "./studio";

const svgFile = (text) => new Blob([text], { type: "image/svg+xml" });
async function png(svg, w, h) { const pic = await decode(new File([svg], "drawing.svg", { type: "image/svg+xml" })), c = canvas(w, h); c.getContext("2d").drawImage(pic, 0, 0, w, h); return toBlob(c); }
const read = (t) => readColor(t) ?? readColor("#808080");

// ── Path editor ────────────────────────────────────────────────
const room = (list) => { const [x, y, w, h] = boundsOf(list), side = Math.max(w, h, 1), pad = side * 0.14, one = side + pad * 2; return [x + w / 2 - one / 2, y + h / 2 - one / 2, one, one].map((v) => round(v, 3)); };
const drawing = (d, more) => { const list = parsePath(d); return { list, box: room(list), at: 1, ...more }; };
const PATHS = [
  ["Heart", drawing("M50 88C20 66 8 48 8 32C8 18 18 10 29 10C39 10 46 16 50 24C54 16 61 10 71 10C82 10 92 18 92 32C92 48 80 66 50 88Z", { fill: "#f43f5e", stroke: "#9f1239", width: 0 })],
  ["Leaf", drawing("M14 86C10 46 34 14 88 12C90 62 60 92 24 80M14 86C30 60 46 46 66 34", { fill: "#86d08f", stroke: "#14532d", width: 3 })],
  ["Sail", drawing("M46 8C62 26 72 46 76 66L46 66ZM40 22L40 66L14 66C20 50 30 36 40 22ZM8 74L92 74C86 86 76 92 64 92L34 92C22 92 12 86 8 74Z", { fill: "#38bdf8", stroke: "#0c4a6e", width: 0 })],
  ["Drop", drawing("M50 6C70 34 82 50 82 66A32 32 0 0 1 18 66C18 50 30 34 50 6Z", { fill: "#60a5fa", stroke: "#1e3a8a", width: 3 })],
  ["Wave line", drawing("M6 50Q20 14 34 50T62 50T90 50", { fill: "none", stroke: "#a855f7", width: 6 })],
  ["Arrow", drawing("M8 40H58V18L94 50L58 82V60H8Z", { fill: "#f59e0b", stroke: "#78350f", width: 0 })],
];
const KIND = { M: "Start", L: "Line", H: "Level line", V: "Upright line", C: "Curve", S: "Curve, joined", Q: "Simple curve", T: "Simple curve, joined", A: "Arc", Z: "Back to the start" };
const color = (v) => (String(v).trim().toLowerCase() === "none" ? "none" : safe(v));
const pathSvg = (s, digits = s.digits) => { const [x, y, w, h] = s.box, bounds = boundsOf(s.list), pad = s.width / 2, tight = [bounds[0] - pad, bounds[1] - pad, bounds[2] + s.width, bounds[3] + s.width].map((v) => round(v, digits)), view = s.tight ? tight : [x, y, w, h]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(" ")}">\n  <path d="${writePath(s.list, { digits, short: true })}" fill="${color(s.fill)}"${s.width ? ` stroke="${color(s.stroke)}" stroke-width="${s.width}" stroke-linecap="round" stroke-linejoin="round"` : ""}/>\n</svg>`; };
export const svgPathEditor = studio({
  allow: { at: [0, 7] },
  start: { ...PATHS[0][1], digits: 1, snap: false, tight: true },
  tall: true, hint: "Pull the points: round ones bend the line",
  presets: PATHS,
  Thumb: ({ s }) => <svg viewBox={s.box.join(" ")} width="46" height="46" aria-hidden><path d={writePath(s.list)} fill={s.fill} stroke={s.width ? s.stroke : "none"} strokeWidth={s.width} strokeLinecap="round" /></svg>,
  Stage: ({ s, set }) => {
    const [X, Y, W, H] = s.box, all = walk(s.list), px = (x) => ((x - X) / W) * 100, py = (y) => ((y - Y) / H) * 100, step = s.snap ? 1 : W / 200, at = Math.min(s.at, all.length - 1);
    const to = (x, y) => { const k = s.snap ? 1 : 10 ** s.digits, r = (v) => Math.round(v * k) / k; return [r(X + (x / 100) * W), r(Y + (y / 100) * H)]; };
    const put = (i, p) => set({ at: i, list: patch(s.list, i, { p }) });
    // an end point takes the handles beside it along
    const end = (i) => (x, y) => {
      const n = s.list[i], [u, v] = to(x, y), [ox, oy] = all[i].to, dx = u - ox, dy = v - oy;
      if (n.c === "H") return put(i, [u]); if (n.c === "V") return put(i, [v]);
      const list = [...s.list], p = [...n.p], k = p.length - 2; p[k] = u; p[k + 1] = v;
      if (n.c === "C" || n.c === "S") { p[k - 2] += dx; p[k - 1] += dy; }
      list[i] = { ...n, p };
      const next = list[i + 1]; if (next?.c === "C") list[i + 1] = { ...next, p: [next.p[0] + dx, next.p[1] + dy, ...next.p.slice(2)] };
      return set({ at: i, list });
    };
    const near = all.length > 60 ? all.map((_, i) => Math.abs(i - at) < 12) : null;
    return (
      <div className="ds-draw">
        <svg viewBox={s.box.join(" ")} aria-hidden>
          <path data-out d={writePath(s.list, { digits: 4 })} fill={color(s.fill)} stroke={s.width ? color(s.stroke) : "none"} strokeWidth={s.width} strokeLinecap="round" strokeLinejoin="round" />
          <path d={writePath(s.list, { digits: 4 })} className="ds-thin" />
          {all[at] && all[at].c !== "M" && <path d={writePath([{ c: "M", p: all[at].from }, ...toCurves(s.list.slice(0, at + 1)).slice(-Math.max(1, toCurves(s.list.slice(0, at + 1)).length - toCurves(s.list.slice(0, at)).length)).map((o) => (o.c === "Z" ? { c: "L", p: all[at].to } : o))], { digits: 4 })} className="ds-thin ds-here" />}
          {all.map((n, i) => (near && !near[i]) || (n.c === "C" ? <path key={i} className="ds-armline" d={`M${n.from.join(" ")}L${n.p.slice(0, 2).join(" ")}M${n.to.join(" ")}L${n.p.slice(2, 4).join(" ")}`} /> : n.c === "S" ? <path key={i} className="ds-armline" d={`M${n.to.join(" ")}L${n.p.slice(0, 2).join(" ")}`} /> : n.c === "Q" ? <path key={i} className="ds-armline" d={`M${n.from.join(" ")}L${n.p.slice(0, 2).join(" ")}L${n.to.join(" ")}`} /> : null))}
        </svg>
        {all.map((n, i) => (near && !near[i]) || ({ C: [0, 2], S: [0], Q: [0] }[n.c] ?? []).map((k) => <Handle key={`${i}c${k}`} className="ds-bend" label={`Bend ${k / 2 + 1} of step ${i + 1}`} x={px(n.p[k])} y={py(n.p[k + 1])} step={(step / W) * 100} onPick={() => i !== s.at && set({ at: i })} onMove={(x, y) => { const p = [...n.p]; [p[k], p[k + 1]] = to(x, y); put(i, p); }} />))}
        {all.map((n, i) => (near && !near[i]) || (n.c !== "Z" && <Handle key={i} className="ds-point" label={`Point ${i + 1}, ${KIND[n.c].toLowerCase()}`} on={i === at} x={px(n.to[0])} y={py(n.to[1])} step={(step / W) * 100} onPick={() => i !== s.at && set({ at: i })} onRemove={s.list.length > 2 && n.c !== "M" ? () => set({ list: s.list.filter((_, k) => k !== i), at: Math.max(0, i - 1) }) : undefined} onMove={end(i)} />))}
      </div>
    );
  },
  Controls: ({ s, set, jump }) => {
    const [text, setText] = useState(null), [wrong, setWrong] = useState(null), at = Math.min(s.at, s.list.length - 1), n = s.list[at], shown = text ?? writePath(s.list, { digits: s.digits });
    const take = (t) => { setText(t); try { const list = parsePath(pathIn(t)); setWrong(null); set({ list, box: room(list), at: Math.min(s.at, list.length - 1) }); } catch (e) { setWrong(e); } };
    const as = (c) => { const from = walk(s.list)[at], [x, y] = from.from, [u, v] = from.to; set({ list: patch(s.list, at, c === "L" ? { c, p: [u, v] } : c === "C" ? { c, p: from.c === "Z" ? [x + (u - x) / 3, y + (v - y) / 3, u - (u - x) / 3, v - (v - y) / 3, u, v] : (() => { const q = toCurves(s.list.slice(0, at + 1)).at(-1); return q.c === "C" ? q.p : [x + (u - x) / 3, y + (v - y) / 3, u - (u - x) / 3, v - (v - y) / 3, u, v]; })() } : c === "Q" ? { c, p: [(x + u) / 2, (y + v) / 2 - Math.hypot(u - x, v - y) / 4, u, v] } : { c: "A", p: [Math.hypot(u - x, v - y) / 2, Math.hypot(u - x, v - y) / 2, 0, 0, 1, u, v] }) }); };
    return (
      <>
        <Group title={`Step ${at + 1} of ${s.list.length}: ${KIND[n.c].toLowerCase()}`} end={<><Button variant="subtle" className="ds-square" aria-label="Step before" onClick={() => set({ at: (at - 1 + s.list.length) % s.list.length })} icon={<ChevronLeft size={18} aria-hidden />} /><Button variant="subtle" className="ds-square" aria-label="Next step" onClick={() => set({ at: (at + 1) % s.list.length })} icon={<ChevronRight size={18} aria-hidden />} /></>}>
          {n.c !== "M" && n.c !== "Z" && <Fields values={{ kind: "HV".includes(n.c) ? "L" : n.c === "S" ? "C" : n.c === "T" ? "Q" : n.c }} onChange={(v) => as(v.kind)} fields={[{ id: "kind", label: "This step is", type: "choice", options: [["L", "Line"], ["C", "Curve"], ["Q", "Simple"], ["A", "Arc"]] }]} />}
          {n.c === "A" && <Fields values={{ rx: n.p[0], ry: n.p[1], large: !!n.p[3], sweep: !!n.p[4] }} onChange={(v) => set({ list: patch(s.list, at, { p: [v.rx, v.ry, n.p[2], v.large ? 1 : 0, v.sweep ? 1 : 0, n.p[5], n.p[6]] }) })} fields={[{ id: "rx", label: "Radius across", type: "slider", min: 1, max: Math.ceil(s.box[2]), step: 0.5 }, { id: "ry", label: "Radius down", type: "slider", min: 1, max: Math.ceil(s.box[2]), step: 0.5 }, { id: "large", label: "The long way round", type: "switch" }, { id: "sweep", label: "Clockwise", type: "switch" }]} />}
          <div className="ds-row"><Button className="!min-h-[44px]" disabled={n.c === "M" || n.c === "A"} onClick={() => set({ list: split(s.list, at) })} icon={<Plus size={16} aria-hidden />}>Point in it</Button><Button className="!min-h-[44px]" disabled={n.c === "M" || s.list.length < 3} onClick={() => set({ list: s.list.filter((_, i) => i !== at), at: Math.max(0, at - 1) })} icon={<X size={16} aria-hidden />}>Remove</Button></div>
        </Group>
        <Group title="The path itself"><textarea className="tl-input tl-area" data-mono rows={4} aria-label="Path, or a whole SVG to take it from" spellCheck={false} value={shown} onChange={(e) => take(e.target.value)} onBlur={() => { if (!wrong) setText(null); }} />
          {wrong && <Note kind="error">{saying(wrong)}</Note>}
          <div className="ds-row"><Button className="!min-h-[44px]" onClick={() => jump({ box: room(s.list) })} icon={<Maximize size={16} aria-hidden />}>Fit</Button><Button className="!min-h-[44px]" onClick={() => { const [x, , w] = boundsOf(s.list); set({ list: place(s.list, 1, 2 * x + w, 0, true) }); }} icon={<FlipHorizontal2 size={16} aria-hidden />}>Mirror</Button></div>
        </Group>
        <DropZone small accept=".svg,image/svg+xml" title="Open an SVG" note="" open={async ([f]) => { try { const list = parsePath(pathIn(await f.text())); setText(null); setWrong(null); set({ list, box: room(list), at: 0 }); } catch (e) { notice.warning(saying(e)); } }} />
      </>
    );
  },
  fields: [{ id: "fill", label: "Inside", type: "color" }, { id: "stroke", label: "Line", type: "color" }, { id: "width", label: "Thickness", type: "slider", min: 0, max: 20, step: 0.5 }, { id: "digits", label: "Places after the point", type: "slider", min: 0, max: 4 }, { id: "snap", label: "Whole numbers when I pull", type: "switch" }, { id: "tight", label: "SVG as small as the drawing", type: "switch" }],
  code: (s) => [["Short path", writePath(s.list, { digits: s.digits, short: true })], ["Plain path", writePath(s.list, { digits: s.digits })], ["SVG", pathSvg(s)], ["CSS", `background: ${cssUrl(pathSvg(s))} center / contain no-repeat;`]],
  saves: (s) => [["SVG", "drawing.svg", async () => svgFile(pathSvg(s))], ["PNG", "drawing.png", () => { const [, , w, h] = boundsOf(s.list), k = 1600 / Math.max(w + s.width, h + s.width); return png(pathSvg({ ...s, tight: true }).replace("<svg ", `<svg width="${round((w + s.width) * k)}" height="${round((h + s.width) * k)}" `), (w + s.width) * k, (h + s.width) * k); }]],
  titleOf: (s) => writePath(s.list, { digits: 0, short: true }),
});

// ── Waves ──────────────────────────────────────────────────────
const VW = 1440;
const hills = (seed, layers, bumps, wild) => { const go = dice(seed); return Array.from({ length: layers }, (_, l) => Array.from({ length: bumps + 1 }, () => round(((l + 0.75) / (layers + 0.6)) * 100 + (go() - 0.5) * wild, 1))); };
const edgeOf = (s, ys, h) => { const n = ys.length - 1, pts = ys.map((y, i) => [(i / n) * VW, (y / 100) * h]); return s.shape === "smooth" ? smooth(pts, { pull: 1.2 }) : s.shape === "peaks" ? pts.map((p, i) => ({ c: i ? "L" : "M", p })) : pts.flatMap((p, i) => (i ? [{ c: "V", p: [p[1]] }, { c: "H", p: [i === n ? VW : p[0] + VW / n / 2] }] : [{ c: "M", p }, { c: "H", p: [VW / n / 2] }])); };
const wavePath = (s, ys, h) => writePath([...edgeOf(s, ys, h), { c: "V", p: [h] }, { c: "H", p: [0] }, { c: "Z", p: [] }], { digits: 0, short: true });
const shade = (s, i) => hex(mix(read(s.from), read(s.to), s.rows.length > 1 ? i / (s.rows.length - 1) : 1, "oklab"));
const waveSvg = (s, h = s.h, back = false) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${h}" preserveAspectRatio="none"${s.flip ? ' style="transform:scaleY(-1)"' : ""}>\n${back ? `  <rect width="${VW}" height="${h}" fill="${safe(s.sky)}"/>\n` : ""}${s.rows.map((ys, i) => `  <path d="${wavePath(s, ys, h)}" fill="${shade(s, i)}"/>`).join("\n")}\n</svg>`;
const sea = (seed, layers, bumps, wild, from, to, sky, more) => ({ rows: hills(seed, layers, bumps, wild), from, to, sky, shape: "smooth", h: 320, flip: false, ...more });
export const svgWaves = studio({
  start: sea(7, 4, 5, 34, "#7cc6f2", "#1e3a8a", "#fdf3e0"),
  hint: "Pull the points of the front wave", hintAt: { bottom: "auto", top: "0.9rem" },
  presets: [["Sea", sea(7, 4, 5, 34, "#7cc6f2", "#1e3a8a", "#fdf3e0")], ["Dunes", sea(12, 5, 4, 30, "#f7c98b", "#a63d2f", "#fff1d6")], ["Mountains", sea(5, 4, 9, 34, "#a9b8d6", "#26324f", "#f6d9cf", { shape: "peaks" })], ["Skyline", sea(23, 3, 15, 46, "#7d6fb0", "#1d1636", "#ffb58a", { shape: "steps" })], ["One line", sea(3, 1, 3, 60, "#7c5cff", "#7c5cff", "#f5f2ff")], ["Forest", sea(31, 5, 6, 26, "#a7d7b0", "#0f4032", "#eef8ee")]],
  Thumb: ({ s }) => <span style={{ position: "absolute", inset: 0, background: s.sky }}><svg viewBox={`0 0 ${VW} ${s.h}`} preserveAspectRatio="none" width="100%" height="100%" aria-hidden>{s.rows.map((ys, i) => <path key={i} d={wavePath(s, ys, s.h)} fill={shade(s, i)} />)}</svg></span>,
  Stage: ({ s, set }) => {
    const l = s.rows.length - 1, front = s.rows[l], n = front.length - 1;
    return (
      <div className="ds-waves" style={{ background: safe(s.sky) }}>
        <div style={{ height: `min(92%, ${s.h}px)`, ...(s.flip ? { top: 0, bottom: "auto" } : {}) }}>
          <svg data-out viewBox={`0 0 ${VW} ${s.h}`} preserveAspectRatio="none" aria-hidden style={{ transform: s.flip ? "scaleY(-1)" : undefined }}>{s.rows.map((ys, i) => <path key={i} d={wavePath(s, ys, s.h)} fill={shade(s, i)} />)}</svg>
          {front.map((y, i) => <Handle key={i} label={`Point ${i + 1} of the front wave`} x={between((i / n) * 100, 2.5, 97.5)} y={s.flip ? 100 - y : y} step={2} style={{ "--dot": shade(s, l) }} onMove={(x, py) => set({ rows: patch2(s.rows, l, i, round(between(s.flip ? 100 - py : py, 0, 100), 1)) })} />)}
        </div>
      </div>
    );
  },
  Controls: ({ s, set }) => { const layers = s.rows.length, bumps = s.rows[0].length - 1, again = (a, b) => set({ rows: hills(1 + Math.floor(Math.random() * 1e6), a, b, s.shape === "smooth" ? 34 : 40) }); return <Fields values={{ layers, bumps }} onChange={(v) => again(v.layers, v.bumps)} fields={[{ id: "layers", label: "Waves", type: "slider", min: 1, max: 8 }, { id: "bumps", label: "Points in each", type: "slider", min: 2, max: 16 }]} />; },
  fields: [{ id: "shape", label: "Shape", type: "choice", options: [["smooth", "Soft"], ["peaks", "Peaks"], ["steps", "Steps"]] }, { id: "h", label: "Height", type: "slider", min: 60, max: 600, step: 10, unit: " px" }, { id: "from", label: "At the back", type: "color" }, { id: "to", label: "In front", type: "color" }, { id: "sky", label: "Behind them", type: "color", wide: true }, { id: "flip", label: "Hanging from the top", type: "switch" }],
  surprise: (s) => { const h = Math.random() * 360, d = 30 + Math.random() * 70, l = 2 + Math.floor(Math.random() * 4), b = 3 + Math.floor(Math.random() * 5); return { rows: hills(Math.floor(Math.random() * 1e6), l, s.shape === "steps" ? b * 3 : b, 34), from: hex(oklch(0.82, 0.1, h)), to: hex(oklch(0.38, 0.12, h + d)), sky: hex(oklch(0.96, 0.03, h - 60)) }; },
  code: (s) => [["SVG", waveSvg(s)], ["CSS", `.section {\n  position: relative;\n  padding-bottom: ${s.h}px;\n  background: ${safe(s.sky)};\n}\n\n.section::${s.flip ? "before" : "after"} {\n  content: "";\n  position: absolute;\n  inset: ${s.flip ? "0 0 auto" : "auto 0 0"};\n  height: ${s.h}px;\n  background: ${cssUrl(waveSvg({ ...s, flip: false }))} 0 0 / 100% 100% no-repeat;${s.flip ? "\n  transform: scaleY(-1);" : ""}\n}`]],
  saves: (s) => [["SVG", "waves.svg", async () => svgFile(waveSvg(s))], ["PNG", "waves.png", () => png(waveSvg({ ...s, flip: false }, 900, true).replace("<svg ", '<svg width="2880" height="1800" '), 2880, 1800)]],
});
const patch2 = (rows, l, i, y) => rows.map((r, a) => (a === l ? r.map((v, b) => (b === i ? y : v)) : r));

// ── Blobs ──────────────────────────────────────────────────────
const ringOf = (n, wild, seed) => { const go = dice(seed); return Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2, r = 90 - go() * wild * 0.62; return [round(100 + r * Math.cos(a), 1), round(100 + r * Math.sin(a), 1)]; }); };
const blobPath = (s, k = 1, digits = 1) => writePath(place(smooth(s.pts, { round: true }), k), { digits, short: true });
const blobSvg = (s) => { const line = s.style === "line", grad = s.a !== s.b; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${grad ? `\n  <defs>\n    <linearGradient id="blob" x1="0" y1="0" x2="1" y2="1">\n      <stop stop-color="${safe(s.a)}"/>\n      <stop offset="1" stop-color="${safe(s.b)}"/>\n    </linearGradient>\n  </defs>` : ""}\n  <path d="${blobPath(s)}" ${line ? `fill="none" stroke-width="${s.width}" stroke` : "fill"}="${grad ? "url(#blob)" : safe(s.a)}"/>\n</svg>`; };
const lump = (n, wild, seed, a, b, more) => ({ pts: ringOf(n, wild, seed), a, b, style: "fill", width: 4, ...more });
export const svgBlobs = studio({
  start: lump(6, 88, 19, "#ff9a5a", "#d6336c"),
  tall: true, hint: "Pull the points",
  presets: [["Sunny", lump(6, 88, 19, "#ff9a5a", "#d6336c")], ["Pebble", lump(4, 45, 8, "#94a3b8", "#475569")], ["Splash", lump(12, 95, 5, "#38bdf8", "#6366f1")], ["Cell", lump(8, 40, 21, "#4ade80", "#0f766e")], ["Outline", lump(7, 70, 14, "#c084fc", "#f472b6", { style: "line", width: 5 })], ["Ink", lump(9, 85, 40, "#1f1f2b", "#1f1f2b")]],
  Thumb: ({ s }) => <svg viewBox="0 0 200 200" width="50" height="50" aria-hidden><path d={blobPath(s)} fill={s.style === "line" ? "none" : mid(s)} stroke={s.style === "line" ? mid(s) : "none"} strokeWidth="9" /></svg>,
  Stage: ({ s, set }) => (
    <div className="ds-draw">
      <svg viewBox="0 0 200 200" aria-hidden className="ds-ease"><defs><linearGradient id="ds-blob" x1="0" y1="0" x2="1" y2="1"><stop stopColor={safe(s.a)} /><stop offset="1" stopColor={safe(s.b)} /></linearGradient></defs><path data-out d={blobPath(s)} fill={s.style === "line" ? "none" : "url(#ds-blob)"} stroke={s.style === "line" ? "url(#ds-blob)" : "none"} strokeWidth={s.width} /></svg>
      {s.pts.map((p, i) => <Handle key={i} label={`Point ${i + 1}`} x={p[0] / 2} y={p[1] / 2} style={{ "--dot": mid(s) }} onRemove={s.pts.length > 3 ? () => set({ pts: s.pts.filter((_, k) => k !== i) }) : undefined} onMove={(x, y) => set({ pts: s.pts.map((o, k) => (k === i ? [round(between(x, 0, 100) * 2, 1), round(between(y, 0, 100) * 2, 1)] : o)) })} />)}
    </div>
  ),
  Controls: ({ s, set }) => <Fields values={{ n: s.pts.length, wild: s.wild ?? 88 }} onChange={(v) => set({ wild: v.wild, pts: ringOf(v.n, v.wild, v.n !== s.pts.length ? 1 + Math.floor(Math.random() * 1e6) : s.seed ?? 19) })} fields={[{ id: "n", label: "Points", type: "slider", min: 3, max: 16 }, { id: "wild", label: "How wild", type: "slider", min: 0, max: 100, unit: "%" }]} />,
  fields: (s) => [{ id: "style", label: "Drawn as", type: "choice", options: [["fill", "Filled"], ["line", "Outline"]] }, ...(s.style === "line" ? [{ id: "width", label: "Thickness", type: "slider", min: 1, max: 20 }] : []), { id: "a", label: "From", type: "color" }, { id: "b", label: "To", type: "color" }],
  surprise: (s) => { const seed = 1 + Math.floor(Math.random() * 1e6), n = 5 + Math.floor(Math.random() * 6), wild = 35 + Math.round(Math.random() * 60), h = Math.random() * 360; return { seed, wild, pts: ringOf(n, wild, seed), a: hex(oklch(0.78, 0.16, h)), b: hex(oklch(0.55, 0.2, h + 40 + Math.random() * 50)), style: s.style }; },
  code: (s) => [["SVG", blobSvg(s)], ["Path", blobPath(s)], ["Cut a picture", `/* for a picture of 400 by 400 px */\n.picture {\n  width: 400px;\n  height: 400px;\n  object-fit: cover;\n  clip-path: path("${blobPath(s, 2, 0)}");\n}`], ["CSS", `background: ${cssUrl(blobSvg(s))} center / contain no-repeat;`]],
  saves: (s) => [["SVG", "blob.svg", async () => svgFile(blobSvg(s))], ["PNG", "blob.png", () => png(blobSvg(s).replace("<svg ", '<svg width="1600" height="1600" '), 1600, 1600)]],
});
const mid = (s) => hex(mix(read(s.a), read(s.b), 0.4, "oklab"));

// ── Icons ──────────────────────────────────────────────────────
const kebab = (n) => n.replace(/([a-z\d])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").replace(/([a-z])(\d)/gi, "$1-$2").toLowerCase();
const START_ICONS = ["Sailboat", "Heart", "Star", "House", "Search", "Settings", "User", "Bell", "Calendar", "Camera", "Mail", "MapPin", "Phone", "ShoppingCart", "Trash2", "Pencil", "Download", "Upload", "Share2", "Link", "Lock", "Eye", "Sun", "Moon", "Cloud", "Flame", "Leaf", "Anchor", "Compass", "Coffee", "Music", "Image", "Play", "Mic", "Gift", "Trophy", "Rocket", "Sparkles", "Lightbulb", "Globe", "Folder", "File", "Copy", "Check", "X", "Plus", "Menu", "ArrowRight"];
const shapesOf = (Icon) => Icon?.render?.({}, null)?.props?.iconNode ?? [];
const iconSvg = (s, nodes) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s.size}" height="${s.size}" viewBox="0 0 24 24" fill="none" stroke="${s.plain ? "currentColor" : safe(s.color)}" stroke-width="${s.line}" stroke-linecap="${s.square ? "butt" : "round"}" stroke-linejoin="${s.square ? "miter" : "round"}">\n${nodes.map(([tag, { key, ...a }]) => `  <${tag} ${Object.entries(a).map(([k, v]) => `${k.replace(/([A-Z])/g, "-$1").toLowerCase()}="${v}"`).join(" ")}/>`).join("\n")}\n</svg>`;
const PAGE = 180, known = (live) => live.icons ?? FIRST;
export const iconFinder = studio({
  allow: { name: START_ICONS },
  start: { find: "", name: "Sailboat", size: 24, line: 2, color: "#e11d48", square: false, plain: true },
  bare: true, flow: true,
  Stage: ({ s, set, live, tell }) => {
    const asked = useDeferredValue(s.find), [most, setMost] = useState(PAGE), [wrong, setWrong] = useState(false);
    useEffect(() => { let gone = false; import("lucide-react/dist/esm/icons/index.mjs").then((m) => { if (!gone) tell({ icons: m }); }).catch(() => setWrong(true)); return () => { gone = true; }; }, [tell]);
    useEffect(() => setMost(PAGE), [asked]);
    const names = useMemo(() => { const seen = new Map(), icons = live.icons ?? FIRST; for (const k of Object.keys(icons)) if (icons[k]?.render) seen.set(kebab(k), k); return seen; }, [live.icons]);
    const list = useMemo(() => (asked.trim() ? searchIcons([...names.keys()], asked).map((k) => names.get(k)) : [...START_ICONS, ...[...names.values()].filter((k) => !START_ICONS.includes(k))]), [names, asked]);
    return (
      <div className="ds-icons">
        <input className="tl-input" type="search" aria-label="Find an icon" placeholder="Find an icon: delete, boat, money" value={s.find} onChange={(e) => set({ find: e.target.value })} />
        {wrong && <Note kind="error">Only the first icons are here, the others could not be loaded. Look at your connection and open the page again.</Note>}
        {list.length > 0 ? <Roam key={asked} className="ds-iconwall" label="Icons" now={list.indexOf(s.name)} style={{ "--c": s.plain ? "currentColor" : safe(s.color) }}>{list.slice(0, most).map((k) => { const I = known(live)[k]; return <Button key={k} variant="bare" aria-pressed={k === s.name} title={kebab(k)} aria-label={kebab(k)} onClick={() => set({ name: k })}><I size={26} strokeWidth={s.line} aria-hidden /></Button>; })}</Roam>
          : <div className="ds-iconwall"><p className="ds-say">{live.icons || wrong ? "No icon is called that. Try another word, for example what you see in it." : "Looking through all of them."}</p></div>}
        {(!live.icons && !wrong) || list.length > most ? <Button className="!min-h-[44px]" disabled={!live.icons} onClick={() => setMost((v) => v + PAGE * 2)}>{live.icons ? `Show more of ${list.length.toLocaleString("en")}` : "The others are coming"}</Button> : <p className="tl-hint ds-iconend">{list.length === 1 ? "One icon" : `${list.length.toLocaleString("en")} icons`}</p>}
      </div>
    );
  },
  Controls: ({ s, live }) => { const I = known(live)[s.name]; return <div className="ds-iconbig" data-out>{I && <I size={168} strokeWidth={s.line} color={s.plain ? undefined : safe(s.color)} strokeLinecap={s.square ? "butt" : "round"} strokeLinejoin={s.square ? "miter" : "round"} aria-hidden />}<b>{kebab(s.name)}</b><small>{s.size} px: {I && <I size={s.size} strokeWidth={s.line} color={s.plain ? undefined : safe(s.color)} strokeLinecap={s.square ? "butt" : "round"} strokeLinejoin={s.square ? "miter" : "round"} aria-hidden />}</small></div>; },
  fields: (s) => [{ id: "size", label: "Size", type: "slider", min: 12, max: 96, unit: " px" }, { id: "line", label: "Thickness", type: "slider", min: 0.5, max: 4, step: 0.25 }, { id: "square", label: "Hard corners", type: "switch" }, { id: "plain", label: "Takes the colour of the text", type: "switch" }, ...(s.plain ? [] : [{ id: "color", label: "Colour", type: "color" }])],
  code: (s, work, live) => { const nodes = shapesOf(known(live)[s.name]); if (!nodes.length) return []; const svg = iconSvg(s, nodes), flat = iconSvg({ ...s, plain: false, color: "#000000" }, nodes).replace(/\n\s*/g, ""); return [["SVG", svg], ["React", `import { ${s.name} } from "lucide-react";\n\n<${s.name} size={${s.size}} strokeWidth={${s.line}}${s.plain ? "" : ` color="${safe(s.color)}"`} />`], ["CSS", rule({ display: "inline-block", width: `${s.size}px`, height: `${s.size}px`, background: s.plain ? "currentColor" : safe(s.color), "-webkit-mask": `${cssUrl(flat)} center / contain no-repeat`, mask: `${cssUrl(flat)} center / contain no-repeat` }, ".icon")]]; },
  saves: (s, work, live) => { const nodes = shapesOf(known(live)[s.name]); return nodes.length ? [["SVG", `${kebab(s.name)}.svg`, async () => svgFile(iconSvg(s, nodes))], ["PNG", `${kebab(s.name)}.png`, () => png(iconSvg({ ...s, size: 512, plain: false, color: s.plain ? "#000000" : s.color }, nodes), 512, 512)]] : []; },
  note: "Lucide icons, free for any use (ISC licence).",
  titleOf: (s) => kebab(s.name),
});
