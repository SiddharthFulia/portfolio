// Shapes made with CSS: corners and blobs, cut-out pictures, triangles, speech bubbles.
import { Plus } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import DropZone from "../../parts/DropZone";
import { baseName } from "../../parts/files.js";
import { canvas, decode, toBlob } from "../../parts/pictures.js";
import useUrl from "../../parts/useUrl";
import { hex, oklch, safe } from "./color.js";
import { Handle, Shown, between, follow, round, useSize } from "./drag";
import { SCENE, sceneUrl } from "./scene.js";
import { rule, studio, styled, tailwind, openPicture } from "./studio";

const pct = (v) => between(round(v), 0, 100);

// ── Corners and blobs ──────────────────────────────────────────
const four = ([a, b, c, d]) => (a === b && b === c && c === d ? a : a === c && b === d ? `${a} ${b}` : b === d ? `${a} ${b} ${c}` : `${a} ${b} ${c} ${d}`);
/** The four corners in pixels; the first one counts for all when they are to be the same. */
const corners = (s) => (s.same ? s.px.map(() => s.px[0]) : s.px);
export function radiusCss(s) {
  if (s.mode === "corners") return four(corners(s).map((v) => (v ? `${v}px` : "0")));
  const [a, r, b, l] = s.edge, across = s.mode === "blob" ? [a, 100 - a, 100 - b, b] : s.across, down = s.mode === "blob" ? [l, r, 100 - r, 100 - l] : s.down;
  const x = four(across.map((v) => `${v}%`)), y = four(down.map((v) => `${v}%`));
  return x === y ? x : `${x} / ${y}`;
}
const blob = (edge, color, w = 320, h = 320) => ({ mode: "blob", edge, color, w, h });
const CORNERS = ["top left", "top right", "bottom right", "bottom left"];
export const borderRadius = studio({
  start: { mode: "blob", edge: [38, 32, 62, 58], px: [96, 24, 96, 24], same: false, across: [30, 40, 60, 25], down: [55, 30, 45, 60], w: 330, h: 300, color: "#ff6b57" },
  hint: "Pull the points along the edges",
  presets: [["Pebble", blob([38, 32, 62, 58], "#ff6b57", 330, 300)], ["Drop", blob([50, 60, 50, 60], "#38bdf8", 260, 330)], ["Egg", blob([50, 62, 50, 62], "#fbbf24", 250, 320)], ["Leaf", { mode: "corners", same: false, px: [0, 160, 0, 160], color: "#22c55e", w: 300, h: 220 }], ["Ticket", { mode: "corners", same: false, px: [90, 24, 90, 24], color: "#a855f7", w: 380, h: 200 }], ["Tab", { mode: "corners", same: false, px: [32, 32, 0, 0], color: "#64748b", w: 360, h: 170 }], ["Pill", { mode: "corners", same: true, px: [200, 200, 200, 200], color: "#ec4899", w: 380, h: 130 }]],
  Thumb: ({ s }) => <i style={{ width: 40, height: (40 * s.h) / s.w, background: s.color, borderRadius: radiusCss({ ...s, px: s.px.map((v) => (v * 40) / s.w) }) }} />,
  Stage: function Shape({ s, set }) {
    const [ref, W, H] = useSize(), k = W ? Math.min(1, (W - 76) / s.w, (H - 100) / s.h) : 1, limit = Math.min(s.w, s.h);
    const points = s.mode === "corners"
      ? corners(s).map((v, i) => { const d = Math.min(v, limit) * 0.42 + 14, right = i === 1 || i === 2, low = i > 1; return { label: `Corner ${CORNERS[i]}, ${v} px`, x: right ? 100 - (d / s.w) * 100 : (d / s.w) * 100, y: low ? 100 - (d / s.h) * 100 : (d / s.h) * 100, step: 100 / s.w, move: (x, y) => { const dx = ((right ? 100 - x : x) / 100) * s.w, dy = ((low ? 100 - y : y) / 100) * s.h, now = between(round(((dx + dy) / 2 - 14) / 0.42), 0, round(limit)); set({ px: s.px.map((o, k) => (k === i || s.same ? now : o)) }); } }; })
      : s.mode === "blob"
        ? s.edge.map((v, i) => ({ label: `${["Top", "Right", "Bottom", "Left"][i]} edge, ${v}%`, x: [v, 100, v, 0][i], y: [0, v, 100, v][i], move: (x, y) => set({ edge: s.edge.map((o, k) => (k === i ? pct(i % 2 ? y : x) : o)) }) }))
        : [...s.across.map((v, i) => ({ label: `Corner ${CORNERS[i]}, across ${v}%`, x: i === 0 || i === 3 ? v : 100 - v, y: i < 2 ? 0 : 100, move: (x) => set({ across: s.across.map((o, k) => (k === i ? pct(i === 0 || i === 3 ? x : 100 - x) : o)) }) })), ...s.down.map((v, i) => ({ label: `Corner ${CORNERS[i]}, down ${v}%`, x: i === 0 || i === 3 ? 0 : 100, y: i < 2 ? v : 100 - v, move: (x, y) => set({ down: s.down.map((o, k) => (k === i ? pct(i < 2 ? y : 100 - y) : o)) }) }))];
    return (
      <div ref={ref} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", visibility: W ? undefined : "hidden" }}>
        <Shown k={k} />
        <div style={{ position: "relative", width: s.w * k, height: s.h * k }}>
          <div aria-hidden style={{ position: "absolute", inset: 0, border: "1.5px dashed rgb(var(--ink-1-c) / 0.25)" }} />
          <div data-out className="ds-ease" style={{ width: s.w, height: s.h, transform: k < 1 ? `scale(${k})` : undefined, transformOrigin: "0 0", background: safe(s.color), borderRadius: radiusCss(s) }} />
          {points.map((p, i) => <Handle key={i} label={p.label} x={p.x} y={p.y} step={p.step ?? 1} style={{ "--dot": safe(s.color) }} onMove={p.move} />)}
        </div>
      </div>
    );
  },
  fields: [
    { id: "mode", label: "How to shape it", type: "choice", options: [["corners", "Corners"], ["blob", "Blob"], ["all", "All eight"]] }, { id: "same", label: "All corners the same", type: "switch", when: (v) => v.mode === "corners" },
    { id: "w", label: "Width", type: "slider", min: 80, max: 520, unit: " px" }, { id: "h", label: "Height", type: "slider", min: 80, max: 380, unit: " px" }, { id: "color", label: "Colour", type: "color", wide: true },
  ],
  Controls: ({ s, set }) => s.mode === "corners" && <Fields values={corners(s)} onChange={(v) => set({ px: s.px.map((o, i) => { const n = Number(String(v[i]).replace(",", ".")); return Number.isFinite(n) ? between(round(n), 0, 260) : o; }) })} fields={(s.same ? ["every corner"] : CORNERS).map((c, i) => ({ id: i, label: c[0].toUpperCase() + c.slice(1), type: "number", unit: "px" }))} />,
  surprise: (s) => { const r = () => round(22 + Math.random() * 56); return { mode: s.mode === "corners" ? "blob" : s.mode, edge: [r(), r(), r(), r()], across: [r(), r(), r(), r()].map((v) => round(v * 0.6)), down: [r(), r(), r(), r()].map((v) => round(v * 0.6)), color: hex(oklch(0.72, 0.17, Math.random() * 360)) }; },
  code: (s) => [["CSS", `border-radius: ${radiusCss(s)};`], ["Whole shape", rule({ width: `${s.w}px`, height: `${s.h}px`, background: safe(s.color), "border-radius": radiusCss(s) }, ".shape")], ["Tailwind", `rounded-[${radiusCss(s).replace(/ /g, "_")}]`]],
  titleOf: (s) => radiusCss(s),
});

// ── Cut out ────────────────────────────────────────────────────
const ring = (n, r = 50, turn = -90, cx = 50, cy = 50) => Array.from({ length: n }, (_, i) => { const a = ((turn + (360 * i) / n) * Math.PI) / 180; return [round(cx + r * Math.cos(a), 1), round(cy + r * Math.sin(a), 1)]; });
const star = (n, inner) => ring(n).flatMap((p, i) => [p, ring(n, inner, -90 + 180 / n)[i]]);
const poly = (pts) => ({ kind: "polygon", pts });
const CUTS = [
  ["Hexagon", poly(ring(6))], ["Star", poly(star(5, 22))], ["Slant", poly([[0, 0], [100, 0], [100, 78], [0, 100]])], ["Arrow", poly([[0, 22], [60, 22], [60, 0], [100, 50], [60, 100], [60, 78], [0, 78]])], ["Diamond", poly([[50, 0], [100, 50], [50, 100], [0, 50]])], ["Parallel", poly([[22, 0], [100, 0], [78, 100], [0, 100]])], ["Chevron", poly([[0, 0], [75, 0], [100, 50], [75, 100], [0, 100], [25, 50]])],
  ["Burst", poly(star(12, 38))], ["Message", poly([[0, 0], [100, 0], [100, 76], [42, 76], [22, 100], [24, 76], [0, 76]])], ["Cross", poly([[33, 0], [67, 0], [67, 33], [100, 33], [100, 67], [67, 67], [67, 100], [33, 100], [33, 67], [0, 67], [0, 33], [33, 33]])], ["Circle", { kind: "circle", at: [50, 50], r: 46 }], ["Ellipse", { kind: "ellipse", at: [50, 50], rx: 48, ry: 34 }], ["Frame", { kind: "inset", box: [10, 8, 10, 8], round: 7 }],
];
const list = (pts) => pts.map(([x, y]) => `${round(x, 1)}% ${round(y, 1)}%`).join(", ");
export function clipCss(s) {
  if (s.kind === "circle") return `circle(${s.r}% at ${s.at[0]}% ${s.at[1]}%)`;
  if (s.kind === "ellipse") return `ellipse(${s.rx}% ${s.ry}% at ${s.at[0]}% ${s.at[1]}%)`;
  if (s.kind === "inset") return `inset(${four(s.box.map((v) => `${v}%`))}${s.round ? ` round ${s.round}%` : ""})`;
  return `polygon(${list(s.pts)})`;
}
const CutSvg = (s) => {
  const u = (v) => round(v / 100, 3), inner = s.kind === "polygon" ? `<polygon points="${s.pts.map(([x, y]) => `${u(x)} ${u(y)}`).join(", ")}"/>` : s.kind === "ellipse" ? `<ellipse cx="${u(s.at[0])}" cy="${u(s.at[1])}" rx="${u(s.rx)}" ry="${u(s.ry)}"/>` : s.kind === "circle" ? `<circle cx="${u(s.at[0])}" cy="${u(s.at[1])}" r="${u(s.r)}"/>` : `<rect x="${u(s.box[3])}" y="${u(s.box[0])}" width="${u(100 - s.box[1] - s.box[3])}" height="${u(100 - s.box[0] - s.box[2])}"${s.round ? ` rx="${u(s.round)}"` : ""}/>`;
  return `<svg width="0" height="0" aria-hidden="true">\n  <clipPath id="cut" clipPathUnits="objectBoundingBox">\n    ${inner}\n  </clipPath>\n</svg>\n\n<img src="picture.jpg" alt="" style="clip-path: url(#cut)">`;
};
async function cutPng(s, file) {
  const pic = await decode(file ?? new File([SCENE], "scene.svg", { type: "image/svg+xml" })), side = Math.min(pic.width, pic.height), k = Math.min(1, 4000 / side), w = side * k, c = canvas(w, w), x = c.getContext("2d");
  const X = (v) => (v / 100) * w;
  x.beginPath();
  if (s.kind === "polygon") s.pts.forEach(([a, b], i) => (i ? x.lineTo(X(a), X(b)) : x.moveTo(X(a), X(b))));
  else if (s.kind === "inset") x.roundRect(X(s.box[3]), X(s.box[0]), X(Math.max(0, 100 - s.box[1] - s.box[3])), X(Math.max(0, 100 - s.box[0] - s.box[2])), X(s.round));
  else x.ellipse(X(s.at[0]), X(s.at[1]), X(s.kind === "circle" ? s.r : s.rx), X(s.kind === "circle" ? s.r : s.ry), 0, 0, 7);
  x.closePath(); x.clip();
  x.drawImage(pic, (pic.width - side) / 2, (pic.height - side) / 2, side, side, 0, 0, w, w);
  return toBlob(c);
}
export const clipPath = studio({
  start: { kind: "polygon", pts: ring(6), at: [50, 50], r: 46, rx: 48, ry: 34, box: [10, 8, 10, 8], round: 7, ghost: true },
  tall: true, hint: "Pull a point, or a small plus for a new one",
  presets: CUTS,
  Thumb: ({ s }) => <i style={{ width: 42, height: 42, background: "var(--accent)", clipPath: clipCss(s) }} />,
  Stage: ({ s, set, work }) => {
    const url = useUrl(work.files[0]) ?? sceneUrl, pic = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };
    const add = (e, i) => {
      e.stopPropagation(); e.preventDefault();
      const box = e.currentTarget.parentElement.getBoundingClientRect(), [a, b] = [s.pts[i], s.pts[(i + 1) % s.pts.length]], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const place = (p) => set({ pts: [...s.pts.slice(0, i + 1), p, ...s.pts.slice(i + 1)] });
      place(mid.map((v) => round(v, 1)));
      follow({ currentTarget: e.currentTarget.parentElement, pointerId: e.pointerId, button: 0 }, (m) => place([round(between(((m.clientX - box.left) / box.width) * 100, 0, 100), 1), round(between(((m.clientY - box.top) / box.height) * 100, 0, 100), 1)]));
    };
    const [t, r, b, l] = s.box;
    return (
      <div className="ds-cut" onPointerDown={(e) => e.stopPropagation()}>
        {s.ghost && <img src={url} alt="" style={{ ...pic, opacity: 0.18 }} />}
        <img data-out src={url} alt="The picture, cut out" className="ds-ease" style={{ ...pic, clipPath: clipCss(s) }} />
        {s.kind === "polygon" && <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" style={{ ...pic, pointerEvents: "none", overflow: "visible" }}><polygon points={s.pts.map((p) => p.join()).join(" ")} fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" /></svg>}
        {s.kind === "polygon" && s.pts.length < 24 && s.pts.map((p, i) => { const q = s.pts[(i + 1) % s.pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 21 && <Button key={`m${i}`} variant="bare" className="ds-handle ds-mid" aria-label={`New point after point ${i + 1}`} title="New point" style={{ left: `${(p[0] + q[0]) / 2}%`, top: `${(p[1] + q[1]) / 2}%` }} onPointerDown={(e) => add(e, i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set({ pts: [...s.pts.slice(0, i + 1), [round((p[0] + q[0]) / 2, 1), round((p[1] + q[1]) / 2, 1)], ...s.pts.slice(i + 1)] }); } }}><b aria-hidden><Plus size={12} strokeWidth={3} /></b></Button>; })}
        {s.kind === "polygon" && s.pts.map((p, i) => <Handle key={i} label={`Point ${i + 1}, ${round(p[0])}% ${round(p[1])}%`} x={p[0]} y={p[1]} onRemove={s.pts.length > 3 ? () => set({ pts: s.pts.filter((_, k) => k !== i) }) : undefined} onMove={(x, y) => set({ pts: s.pts.map((o, k) => (k === i ? [round(between(x, 0, 100), 1), round(between(y, 0, 100), 1)] : o)) })} />)}
        {(s.kind === "circle" || s.kind === "ellipse") && <Handle label="Middle" x={s.at[0]} y={s.at[1]} onMove={(x, y) => set({ at: [pct(x), pct(y)] })} />}
        {s.kind === "circle" && <Handle label={`Radius ${s.r}%`} x={s.at[0] + s.r} y={s.at[1]} onMove={(x) => set({ r: between(round(x - s.at[0]), 2, 100) })} />}
        {s.kind === "ellipse" && <><Handle label={`Half width ${s.rx}%`} x={s.at[0] + s.rx} y={s.at[1]} onMove={(x) => set({ rx: between(round(x - s.at[0]), 2, 100) })} /><Handle label={`Half height ${s.ry}%`} x={s.at[0]} y={s.at[1] + s.ry} onMove={(x, y) => set({ ry: between(round(y - s.at[1]), 2, 100) })} /></>}
        {s.kind === "inset" && [["Top", (l + 100 - r) / 2, t, (x, y) => [pct(Math.min(y, 98 - b)), r, b, l]], ["Right", 100 - r, (t + 100 - b) / 2, (x) => [t, pct(Math.min(100 - x, 98 - l)), b, l]], ["Bottom", (l + 100 - r) / 2, 100 - b, (x, y) => [t, r, pct(Math.min(100 - y, 98 - t)), l]], ["Left", l, (t + 100 - b) / 2, (x) => [t, r, b, pct(Math.min(x, 98 - r))]]].map(([label, x, y, to]) => <Handle key={label} label={`${label} edge`} x={x} y={y} onMove={(a, c) => set({ box: to(a, c) })} />)}
      </div>
    );
  },
  Controls: ({ s, work }) => (
    <>
      <DropZone small accept="image/*" open={openPicture(work)} title={work.files.length ? "Another picture" : "Try it on your picture"} note="" />
      <p className="tl-hint">{s.kind === "polygon" ? "Double click a point, or press Delete, to take it away." : "Pull the middle to move it and the edge to change its size."}</p>
    </>
  ),
  fields: (s) => [{ id: "kind", label: "Shape", type: "choice", options: [["polygon", "Points"], ["circle", "Circle"], ["ellipse", "Ellipse"], ["inset", "Frame"]] }, ...(s.kind === "inset" ? [{ id: "round", label: "Corners", type: "slider", min: 0, max: 50, unit: "%" }] : []), { id: "ghost", label: "Show what is cut away", type: "switch" }],
  code: (s) => [["CSS", `clip-path: ${clipCss(s)};`], ["SVG", CutSvg(s)], ["Tailwind", tailwind({ "clip-path": clipCss(s) })]],
  saves: (s, work) => [["PNG", `${work.files[0] ? baseName(work.files[0].name) : "picture"}-cut.png`, () => cutPng(s, work.files[0])]],
  note: "The percentages follow the box: the shape is made for a square one. On a wide picture it gets wide. The PNG takes the middle square of your picture, up to 4000 px.",
  titleOf: (s, files) => files[0]?.name ?? clipCss(s),
});

// ── Triangle ───────────────────────────────────────────────────
const WAYS = [["up", "Up"], ["right", "Right"], ["down", "Down"], ["left", "Left"], ["nw", "Corner, top left"], ["ne", "Corner, top right"], ["se", "Corner, bottom right"], ["sw", "Corner, bottom left"]];
export function trianglePoints({ to, tip }) { return { up: [[tip, 0], [100, 100], [0, 100]], down: [[0, 0], [100, 0], [tip, 100]], right: [[0, 0], [100, tip], [0, 100]], left: [[100, 0], [100, 100], [0, tip]], nw: [[0, 0], [100, 0], [0, 100]], ne: [[0, 0], [100, 0], [100, 100]], se: [[100, 0], [100, 100], [0, 100]], sw: [[0, 0], [100, 100], [0, 100]] }[to]; }
function triangleBorders({ to, w, h, tip, color }) {
  const c = safe(color), wide = to === "up" || to === "down", a = round(((wide ? w : h) * tip) / 100), b = (wide ? w : h) - a, clear = (n) => `${n}px solid transparent`, base = { width: "0", height: "0" };
  if (to === "up") return { ...base, "border-left": clear(a), "border-right": clear(b), "border-bottom": `${h}px solid ${c}` };
  if (to === "down") return { ...base, "border-left": clear(a), "border-right": clear(b), "border-top": `${h}px solid ${c}` };
  if (to === "right") return { ...base, "border-top": clear(a), "border-bottom": clear(b), "border-left": `${w}px solid ${c}` };
  if (to === "left") return { ...base, "border-top": clear(a), "border-bottom": clear(b), "border-right": `${w}px solid ${c}` };
  return { ...base, [to[0] === "n" ? "border-top" : "border-bottom"]: `${h}px solid ${c}`, [to[1] === "w" ? "border-right" : "border-left"]: clear(w) };
}
export const cssTriangle = studio({
  start: { to: "up", w: 260, h: 200, tip: 50, color: "#f6b23c" },
  hint: "Pull the points",
  Stage: function Triangle({ s, set }) {
    const [ref, W, H] = useSize(), k = W ? Math.min(1, (W - 64) / s.w, (H - 90) / s.h) : 1;
    const pts = trianglePoints(s), tipAt = { up: 0, down: 2, right: 1, left: 2 }[s.to];
    const size = (x, y) => set({ w: between(round((Math.abs(x - 50) / 50) * s.w), 10, 420), h: between(round((Math.abs(y - 50) / 50) * s.h), 10, 320) });
    return (
      <div ref={ref} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", visibility: W ? undefined : "hidden" }}>
      <Shown k={k} />
      <div style={{ position: "relative", width: s.w * k, height: s.h * k }}>
        <div data-out style={{ ...styled(triangleBorders(s)), transform: k < 1 ? `scale(${k})` : undefined, transformOrigin: "0 0" }} />
        {pts.map(([x, y], i) => i === tipAt
          ? <Handle key={i} label={`Tip at ${s.tip}%`} x={x} y={y} onMove={(px, py) => set({ tip: pct(s.to === "up" || s.to === "down" ? px : py) })} />
          : <Handle key={i} label={`Corner ${i + 1}, ${s.w} by ${s.h} px`} x={x} y={y} step={1} onMove={size} />)}
      </div>
      </div>
    );
  },
  fields: (s) => [{ id: "to", label: "Points to", type: "choice", options: WAYS }, { id: "w", label: "Width", type: "slider", min: 10, max: 420, unit: " px" }, { id: "h", label: "Height", type: "slider", min: 10, max: 320, unit: " px" }, ...(["up", "down", "left", "right"].includes(s.to) ? [{ id: "tip", label: "Tip", type: "slider", min: 0, max: 100, unit: "%" }] : []), { id: "color", label: "Colour", type: "color", wide: true }],
  code: (s) => { const p = trianglePoints(s); return [["Borders", rule(triangleBorders(s), ".triangle")], ["clip-path", rule({ width: `${s.w}px`, height: `${s.h}px`, background: safe(s.color), "clip-path": `polygon(${list(p)})` }, ".triangle")], ["SVG", `<svg xmlns="http://www.w3.org/2000/svg" width="${s.w}" height="${s.h}" viewBox="0 0 ${s.w} ${s.h}">\n  <path d="M${p.map(([x, y]) => `${round((x * s.w) / 100, 1)} ${round((y * s.h) / 100, 1)}`).join(" L")} Z" fill="${safe(s.color)}"/>\n</svg>`]]; },
  titleOf: (s) => `${WAYS.find(([k]) => k === s.to)[1]}, ${s.w} by ${s.h}`,
});

// ── Speech bubble ──────────────────────────────────────────────
const SIDES = { top: ["top", "left"], right: ["right", "top"], bottom: ["bottom", "left"], left: ["left", "top"] };
export function bubbleCss(s, name = "bubble") {
  const [edge, along] = SIDES[s.side], line = s.line, near = round(s.radius + s.tail * 0.75), width = { top: `${line}px 0 0 ${line}px`, right: `${line}px ${line}px 0 0`, bottom: `0 ${line}px ${line}px 0`, left: `0 0 ${line}px ${line}px` }[s.side];
  const body = { position: "relative", "max-width": "320px", padding: "18px 22px", border: line ? `${line}px solid ${safe(s.edge)}` : "", "border-radius": `${s.radius}px`, color: safe(s.ink), background: safe(s.back), filter: s.shadow ? "drop-shadow(0 10px 18px rgb(0 0 0 / 0.22))" : "" };
  const tail = { content: '""', position: "absolute", [edge]: `${round(-s.tail / 2 - line / 2, 1)}px`, [along]: `clamp(min(${near}px, 50%), ${s.at}%, max(100% - ${near}px, 50%))`, [`margin-${along}`]: `${round(-s.tail / 2, 1)}px`, "box-sizing": "border-box", width: `${s.tail}px`, height: `${s.tail}px`, border: line ? "inherit" : "", "border-width": line ? width : "", background: "inherit", rotate: "45deg" };
  return `${rule(body, `.${name}`)}\n\n${rule(tail, `.${name}::after`)}`;
}
const say = (o) => ({ side: "bottom", at: 24, tail: 24, radius: 20, line: 2, shadow: false, ...o });
export const speechBubble = studio({
  start: { text: "Shall we meet at the harbour at seven?", back: "#fff7e6", ink: "#3b2410", edge: "#3b2410", ...say({}) },
  hint: "Pull the tail to any side",
  presets: [["Comic", { back: "#fff7e6", ink: "#3b2410", edge: "#3b2410", ...say({ line: 3 }) }], ["Chat", { back: "#0a84ff", ink: "#ffffff", edge: "#0a84ff", ...say({ side: "right", at: 82, tail: 16, line: 0, radius: 22 }) }], ["Tooltip", { back: "#1b1b24", ink: "#ffffff", edge: "#1b1b24", ...say({ side: "bottom", at: 50, tail: 12, line: 0, radius: 9 }) }], ["Card", { back: "#ffffff", ink: "#1f2937", edge: "#d8dee8", ...say({ side: "left", at: 30, tail: 18, line: 1, radius: 14, shadow: true }) }], ["Note", { back: "#ffe45c", ink: "#1a1a1a", edge: "#1a1a1a", ...say({ side: "top", at: 80, tail: 22, line: 2, radius: 0 }) }]],
  Thumb: ({ s }) => <span style={{ position: "relative", width: 44, height: 26, borderRadius: Math.min(9, s.radius / 2.2), background: s.back, border: s.line ? `1.5px solid ${s.edge}` : "1px solid rgb(127 127 127 / 0.2)" }}><i style={{ position: "absolute", [SIDES[s.side][0]]: -5, [SIDES[s.side][1]]: `${s.at * 0.7}%`, width: 9, height: 9, rotate: "45deg", background: s.back }} /></span>,
  Stage: ({ s, set }) => {
    const where = (x, y) => { const d = { top: -y, bottom: y - 100, left: -x, right: x - 100 }, side = Object.entries(d).sort((a, b) => b[1] - a[1])[0][0]; set({ side, at: pct(side === "top" || side === "bottom" ? x : y) }); };
    const out = 34, across = s.side === "top" || s.side === "bottom";
    return (
      <>
        <style>{bubbleCss(s, "ds-bubble")}</style>
        <div style={{ position: "relative", width: "fit-content", maxWidth: "min(320px, 74cqw)" }}>
          <div data-out className="ds-bubble" style={{ fontSize: "1.0625rem", lineHeight: 1.45 }}>{s.text || "Your words"}</div>
          <Handle label={`Tail: ${s.side}, ${s.at}%`} x={across ? s.at : s.side === "left" ? 0 : 100} y={across ? (s.side === "top" ? 0 : 100) : s.at} style={{ translate: { top: `0 -${out}px`, bottom: `0 ${out}px`, left: `-${out}px 0`, right: `${out}px 0` }[s.side], "--dot": safe(s.edge) }} step={2} onMove={where} />
        </div>
      </>
    );
  },
  fields: [
    { id: "text", label: "Words", type: "area", rows: 2 }, { id: "side", label: "Tail on the", type: "choice", options: [["top", "Top"], ["right", "Right"], ["bottom", "Bottom"], ["left", "Left"]] }, { id: "at", label: "Along that side", type: "slider", min: 0, max: 100, unit: "%" },
    { id: "tail", label: "Size of the tail", type: "slider", min: 6, max: 48, unit: " px" }, { id: "radius", label: "Corners", type: "slider", min: 0, max: 40, unit: " px" }, { id: "line", label: "Line", type: "slider", min: 0, max: 6, unit: " px" },
    { id: "back", label: "Inside", type: "color" }, { id: "ink", label: "Words", type: "color" }, { id: "edge", label: "Line", type: "color", wide: true }, { id: "shadow", label: "Soft shadow", type: "switch" },
  ],
  code: (s) => [["CSS", bubbleCss(s)], ["HTML", `<div class="bubble">${(s.text || "Your words").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</div>`]],
  titleOf: (s) => s.text,
});
