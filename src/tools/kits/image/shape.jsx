// The shape of a picture: cropping, turning, flipping, flattening, cutting out.
import { useEffect, useRef } from "react";
import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from "lucide-react";
import { Button } from "../../../components/ui";
import { canvas } from "../../parts/pictures";
import { problem } from "../../problem";
import CropBox, { Ratios, ratioOf, shaped } from "./CropBox";
import { PAGE_CORNERS } from "./examples";
import { asNumber, drawn } from "./lib";
import { Dot, arrows, boxOf, letGo } from "./parts";
import { studio } from "./Studio";

// ── Crop ──
const START = { x: 0.08, y: 0.08, w: 0.84, h: 0.84 };
/** The box in whole pixels of the picture. */
export function exact(b, W, H) {
  const x = Math.min(W - 1, Math.round(b.x * W)), y = Math.min(H - 1, Math.round(b.y * H));
  return { x, y, w: Math.max(1, Math.min(W - x, Math.round(b.w * W))), h: Math.max(1, Math.min(H - y, Math.round(b.h * H))) };
}
function CropOver({ v, state, work, width, height }) {
  const ratio = ratioOf(v.ratio, v.own), box = state.box, px = exact(box, width, height);
  return <CropBox box={box} ratio={ratio ? (ratio * height) / width : 0} onBox={(b) => work.set((s) => ({ ...s, box: b }))} label={`${px.w} × ${px.h}`} />;
}
function CropSet({ v, state, work, width, height }) {
  // another picture, or a shape from the address: the box takes the shape again
  useEffect(() => {
    const r = ratioOf(v.ratio, v.own); if (!r || !width) return;
    const want = (r * height) / width, { box } = state;
    if (Math.abs(box.w / box.h / want - 1) > 0.02) work.set((s) => ({ ...s, box: shaped(s.box, want, 0.94) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height]);
  const pick = (values) => {
    const r = ratioOf(values.ratio, values.own);
    work.set((s) => ({ ...s, values, box: r && width ? shaped(s.box, (r * height) / width, 0.94) : s.box }));
  };
  const px = width ? exact(state.box, width, height) : null;
  const typed = (key, text) => {
    const n = Math.round(asNumber(text)); if (!text || !Number.isFinite(n) || n < 0 || n === px[key]) return;
    const b = { ...px, [key]: n }; b.w = Math.max(1, Math.min(b.w, width)); b.h = Math.max(1, Math.min(b.h, height));
    if (key === "x" || key === "y") { b.x = Math.min(b.x, width - 1); b.y = Math.min(b.y, height - 1); b.w = Math.min(b.w, width - b.x); b.h = Math.min(b.h, height - b.y); } else { b.x = Math.min(b.x, width - b.w); b.y = Math.min(b.y, height - b.h); }
    work.set((s) => ({ ...s, values: ratioOf(v.ratio, v.own) ? { ...v, ratio: "free" } : v, box: { x: b.x / width, y: b.y / height, w: b.w / width, h: b.h / height } }));
  };
  return (
    <>
      <div><p className="tl-label mb-2">Shape</p><Ratios value={v.ratio} onChange={(ratio) => pick({ ...v, ratio })} /></div>
      {v.ratio === "own" && <label className="tl-field"><span className="tl-label mb-1">Width : height</span><input className="tl-input" value={v.own} placeholder="21 : 9" onChange={(e) => pick({ ...v, own: e.target.value })} /></label>}
      {px && <div className="im-four">{[["w", "Width"], ["h", "Height"], ["x", "From left"], ["y", "From top"]].map(([k, name]) => <Pixels key={k} name={name} value={px[k]} onChange={(t) => typed(k, t)} />)}</div>}
    </>
  );
}
/** A number that is taken over when somebody has finished typing it. */
function Pixels({ name, value, onChange }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current && document.activeElement !== ref.current) ref.current.value = value; }, [value]);
  const done = (e) => { onChange(e.target.value); };
  return <label className="tl-field"><span className="tl-label mb-1">{name}</span><span className="tl-with-unit"><input ref={ref} aria-label={name} className="tl-input" inputMode="numeric" defaultValue={value} onBlur={(e) => { done(e); e.target.value = value; }} onKeyDown={(e) => e.key === "Enter" && done(e)} /><span className="tl-unit">px</span></span></label>;
}
export const cropImage = studio({
  sample: "surfer", tag: "cropped", many: false, open: true, hold: false, start: { box: START }, state: (s) => s.box, Over: CropOver, Controls: CropSet,
  fields: [{ id: "ratio", label: "Shape", type: "text", default: "free", hidden: true }, { id: "own", label: "Own shape", type: "text", default: "21 : 9", hidden: true }],
  draw(pic, _, { full, state }) {
    if (!full) return drawn(pic, pic.width, pic.height);
    const b = exact(state.box, pic.width, pic.height), c = canvas(b.w, b.h);
    c.getContext("2d").drawImage(pic, b.x, b.y, b.w, b.h, 0, 0, b.w, b.h);
    return c;
  },
});

// ── Rotate ──
/** The largest upright rectangle inside one that was turned. */
export function inside(w, h, a) {
  const s = Math.abs(Math.sin(a)), c = Math.abs(Math.cos(a)), long = Math.max(w, h), short = Math.min(w, h);
  if (short <= 2 * s * c * long || Math.abs(s - c) < 1e-10) { const x = short / 2; return w >= h ? [x / s, x / c] : [x / c, x / s]; }
  const d = c * c - s * s; return [(w * c - h * s) / d, (h * c - w * s) / d];
}
export function turned(pic, { quarter = 0, angle = 0, edge = "crop", back = "#ffffff" }) {
  const a = ((quarter * 90 + angle) * Math.PI) / 180, lying = quarter % 2, w = lying ? pic.height : pic.width, h = lying ? pic.width : pic.height, fine = (angle * Math.PI) / 180;
  const s = Math.abs(Math.sin(fine)), k = Math.abs(Math.cos(fine)), [W, H] = !angle ? [w, h] : edge === "crop" ? inside(w, h, fine) : [w * k + h * s, w * s + h * k], c = canvas(Math.max(1, angle && edge === "crop" ? Math.floor(W) : Math.round(W)), Math.max(1, angle && edge === "crop" ? Math.floor(H) : Math.round(H))), x = c.getContext("2d");
  if (edge === "color") { x.fillStyle = back; x.fillRect(0, 0, c.width, c.height); }
  x.imageSmoothingQuality = "high"; x.imageSmoothingEnabled = !!angle;
  x.translate(c.width / 2, c.height / 2); x.rotate(a); x.drawImage(pic, -pic.width / 2, -pic.height / 2);
  return c;
}
const Turn = ({ v, set }) => {
  const go = (by) => set({ ...v, quarter: (v.quarter + by + 4) % 4 });
  return <div className="im-tools"><Button variant="secondary" onClick={() => go(-1)} icon={<RotateCcw size={16} aria-hidden />}>Turn left</Button><Button variant="secondary" onClick={() => go(1)} icon={<RotateCw size={16} aria-hidden />}>Turn right</Button><Button variant="secondary" onClick={() => go(2)}>Upside down</Button></div>;
};
export const rotateImage = studio({
  sample: "tilted", tag: "turned", Controls: Turn, Over: ({ v }) => (v.angle ? <i aria-hidden className="im-lines" /> : null),
  said: (v, { width }) => (width && !v.angle && !v.quarter ? "Move the slider until the picture stands straight." : ""),
  fields: [
    { id: "quarter", label: "Quarter turns", type: "slider", min: 0, max: 3, default: 0, hidden: true },
    { id: "angle", label: "Straighten", type: "slider", min: -45, max: 45, step: 0.1, default: 0, unit: "°", wide: true },
    { id: "edge", label: "Corners that become empty", type: "choice", options: [["crop", "Cut off"], ["color", "Colour"], ["clear", "See-through"]], wide: true, when: (v) => v.angle },
    { id: "back", label: "Colour", type: "color", default: "#ffffff", when: (v) => v.angle && v.edge === "color" },
  ],
  draw: (pic, v) => turned(pic, v),
});

export const flipImage = studio({
  sample: "robot", tag: "mirrored", split: true,
  Controls: ({ v, set }) => <div className="im-tools">{[["x", "Left and right", FlipHorizontal2], ["y", "Top and bottom", FlipVertical2], ["both", "Both", null]].map(([id, name, Icon]) => <Button variant="bare" key={id} className="im-chip" aria-pressed={v.way === id} onClick={() => set({ ...v, way: id })}>{Icon && <Icon size={17} aria-hidden />}{name}</Button>)}</div>,
  fields: [{ id: "way", label: "Mirror", type: "choice", options: [["x", "Left and right"], ["y", "Top and bottom"], ["both", "Both"]], hidden: true }],
  draw(pic, { way }) {
    const c = canvas(pic.width, pic.height), x = c.getContext("2d"), a = way !== "y", b = way !== "x";
    x.setTransform(a ? -1 : 1, 0, 0, b ? -1 : 1, a ? c.width : 0, b ? c.height : 0); x.drawImage(pic, 0, 0);
    return c;
  },
});

// ── Flatten a photographed page ──
const NAMES = ["Top left", "Top right", "Bottom right", "Bottom left"];
function Corners({ state, work, own }) {
  const c = cornersOf(state, own);
  return (
    <>
      <svg className="im-quad" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path fillRule="evenodd" d={`M0 0H100V100H0ZM${c.map(([x, y]) => `${x * 100} ${y * 100}`).join("L")}Z`} /><polygon points={c.map(([x, y]) => `${x * 100},${y * 100}`).join(" ")} /></svg>
      {c.map(([x, y], i) => <Dot key={NAMES[i]} label={`${NAMES[i]} corner`} x={x} y={y} onMove={(a, b) => work.set((s) => ({ ...s, corners: c.map((p, k) => (k === i ? [a, b] : p)) }))} />)}
    </>
  );
}
const CORNERS = [[0.12, 0.12], [0.88, 0.12], [0.88, 0.88], [0.12, 0.88]];
const cornersOf = (state, own) => (!own && JSON.stringify(state.corners) === JSON.stringify(CORNERS) ? PAGE_CORNERS : state.corners);
/** Four corners must go around the page without crossing. */
const convex = (c) => { const s = c.map((p, i) => { const q = c[(i + 1) % 4], r = c[(i + 2) % 4]; return Math.sign((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])); }); return s.every((v) => v === s[0] && v !== 0); };
const PAPERS = { a4: 210 / 297, letter: 8.5 / 11, card: 85.6 / 54, square: 1 };
export async function straight(pic, corners, shape, at) {
  if (!convex(corners)) problem("The lines cross. Put each point on its own corner of the page.");
  const P = corners.map(([x, y]) => [x * pic.width, y * pic.height]), d = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  let w = Math.max(d(0, 1), d(3, 2)), h = Math.max(d(0, 3), d(1, 2));
  if (shape === "auto") { const r = trueRatio(P, pic.width, pic.height) ?? w / h; if (w / h > r) h = w / r; else w = h * r; } else { const r = w > h === PAPERS[shape] > 1 ? PAPERS[shape] : 1 / PAPERS[shape]; if (w / h > r) h = w / r; else w = h * r; }
  const k = Math.min(1, 6000 / Math.max(w, h));
  return at.px(pic, [["flatten", { corners, width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }]]);
}
/** Width : height of the real page, worked out from how its sides run together (Zhang and He). null when they hardly do. */
export function trueRatio(P, W, H) {
  const [m1, m2, m4, m3] = P.map(([x, y]) => [x - W / 2, y - H / 2, 1]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const k2 = dot(cross(m1, m4), m3) / dot(cross(m2, m4), m3), k3 = dot(cross(m1, m4), m2) / dot(cross(m3, m4), m2);
  const n2 = m2.map((v, i) => k2 * v - m1[i]), n3 = m3.map((v, i) => k3 * v - m1[i]);
  if (Math.abs(n2[2]) < 0.03 || Math.abs(n3[2]) < 0.03) return null;
  const f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]); if (!(f2 > 0.09 * W * W) || f2 > 100 * W * W) return null;
  const size = (n) => (n[0] * n[0] + n[1] * n[1]) / f2 + n[2] * n[2], r = Math.sqrt(size(n2) / size(n3));
  return r > 0.05 && r < 20 ? r : null;
}
export const straightenPage = studio({
  sample: "page", tag: "flat", many: false, start: { corners: CORNERS }, state: (s) => s.corners, open: true, hold: false, Over: Corners, show: true,
  said: () => "Put the four points on the corners of the page.",
  fields: [{ id: "shape", label: "The page is", type: "choice", options: [["auto", "Any"], ["a4", "A4"], ["letter", "Letter"], ["card", "Card"], ["square", "Square"]], wide: true }, { id: "scan", label: "White paper, black words", type: "switch", hint: "Takes the light of the room out, like a scanner.", default: true }],
  draw: async (pic, v, at) => {
    if (!at.full) return drawn(pic, pic.width, pic.height);
    const c = await straight(pic, cornersOf(at.state, at.own), v.shape, at);
    return v.scan ? at.px(c, [["clean", { strength: 45 }]]) : c;
  },
});
export const cleanScan = studio({
  sample: "page", tag: "scan", split: true,
  fields: [{ id: "look", label: "Result", type: "choice", options: [["color", "Colour"], ["gray", "Grey"], ["ink", "Black and white"]], wide: true }, { id: "strength", label: "Strength", type: "slider", min: 0, max: 100, default: 55, hint: "Higher makes the paper whiter and the words darker." }],
  draw: (pic, v, { px }) => px(pic, [["clean", v]]),
});

// ── Cut out shapes ──
const poly = (n, turn = 0, inner = 0) => { const p = new Path2D(), m = inner ? n * 2 : n; for (let i = 0; i < m; i++) { const a = (i / m) * 2 * Math.PI - Math.PI / 2 + turn, r = inner && i % 2 ? inner : 0.5; p[i ? "lineTo" : "moveTo"](0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r); } p.closePath(); return p; };
const SHAPES = {
  circle: ["Circle", () => { const p = new Path2D(); p.arc(0.5, 0.5, 0.5, 0, 7); return p; }],
  soft: ["Soft square", () => { const p = new Path2D(); for (let i = 0; i <= 120; i++) { const a = (i / 120) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), f = (v) => 0.5 + 0.5 * Math.sign(v) * Math.abs(v) ** 0.5; p[i ? "lineTo" : "moveTo"](f(c), f(s)); } p.closePath(); return p; }],
  heart: ["Heart", () => new Path2D("M.5 .97C.2 .74 0 .55 0 .31C0 .14 .12 .04 .26 .04C.37 .04 .46 .1 .5 .2C.54 .1 .63 .04 .74 .04C.88 .04 1 .14 1 .31C1 .55 .8 .74 .5 .97Z")],
  star: ["Star", () => poly(5, 0, 0.23)], hexagon: ["Hexagon", () => poly(6)], diamond: ["Diamond", () => poly(4)], flower: ["Flower", () => { const p = new Path2D(); for (let i = 0; i <= 240; i++) { const a = (i / 240) * 2 * Math.PI, r = 0.43 + 0.07 * Math.cos(a * 8); p[i ? "lineTo" : "moveTo"](0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r); } p.closePath(); return p; }],
  blob: ["Pebble", () => new Path2D("M.52 .01C.74 -.02 .93 .12 .98 .34C1.04 .6 .92 .9 .66 .98C.42 1.05 .12 .94 .03 .68C-.05 .44 .06 .2 .24 .09C.33 .04 .42 .02 .52 .01Z")],
};
/** Moves the picture under a shape: drag, two fingers, the wheel or the arrow keys. */
export function Pan({ label, onPan, onZoom }) {
  const fingers = useRef(new Map()), ref = useRef(null), zoom = useRef(onZoom); zoom.current = onZoom;
  useEffect(() => { const el = ref.current, wheel = (e) => { if (!e.ctrlKey && !el.matches(":focus-visible, :active, :hover")) return; e.preventDefault(); zoom.current?.(Math.exp(-e.deltaY * 0.0015)); }; el.addEventListener("wheel", wheel, { passive: false }); return () => el.removeEventListener("wheel", wheel); }, []);
  const move = (e) => {
    const all = fingers.current, was = all.get(e.pointerId); if (!was) return; if (letGo(e)) { all.delete(e.pointerId); return; }
    const r = boxOf(e).getBoundingClientRect(), now = [e.clientX, e.clientY];
    if (all.size === 1) onPan((now[0] - was[0]) / r.width, (now[1] - was[1]) / r.height);
    else { const other = [...all].find(([id]) => id !== e.pointerId)[1], d = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]) || 1; onZoom?.(d(now) / d(was)); onPan((now[0] - was[0]) / 2 / r.width, (now[1] - was[1]) / 2 / r.height); }
    all.set(e.pointerId, now);
  };
  const end = (e) => fingers.current.delete(e.pointerId);
  return <Button variant="bare" ref={ref} className="im-pad" data-pan aria-label={label} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); fingers.current.set(e.pointerId, [e.clientX, e.clientY]); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onKeyDown={(e) => { const d = arrows(e); if (d) onPan(...d); if (e.key === "+" || e.key === "=") onZoom?.(1.1); if (e.key === "-") onZoom?.(1 / 1.1); }} />;
}
/** Where a picture lies that fills a square and can be moved and enlarged: x and y from 0 to 1. */
export function lies(pic, side, { x, y, zoom }) { const k = (side / Math.min(pic.width, pic.height)) * (zoom / 100), w = pic.width * k, h = pic.height * k; return [(side - w) * x, (side - h) * y, w, h]; }
const Under = ({ small, work }) => {
  const act = (fn) => work.set((s) => ({ ...s, values: { ...s.values, ...fn(s.values) } }));
  return <Pan label="The picture in the shape. Drag it, or use the arrow keys, plus and minus." onZoom={(f) => act((v) => ({ zoom: Math.round(Math.min(500, Math.max(100, v.zoom * f))) }))}
    onPan={(dx, dy) => act((v) => { const [, , w, h] = lies(small, 1, v), c = (n) => Math.min(1, Math.max(0, n)); return { x: w > 1.001 ? c(v.x + dx / (1 - w)) : v.x, y: h > 1.001 ? c(v.y + dy / (1 - h)) : v.y }; })} />;
};
const cutter = (sample, shape) => studio({
  sample, tag: "cut", clear: true, many: false, Over: Under, said: () => "Drag the picture to move it. Pinch or use the slider to come closer.",
  Controls: shape === "circle" ? undefined : ({ v, set }) => <div className="im-presets" role="group" aria-label="Shape">{Object.entries(SHAPES).map(([id, [name]]) => <Button variant="bare" key={id} aria-pressed={v.shape === id} onClick={() => set({ ...v, shape: id })}>{name}</Button>)}</div>,
  fields: [
    { id: "shape", label: "Shape", type: "choice", default: shape, options: Object.entries(SHAPES).map(([id, [n]]) => [id, n]), hidden: true },
    { id: "zoom", label: "Closer", type: "slider", min: 100, max: 500, default: 100, unit: "%" }, { id: "x", label: "Across", type: "slider", min: 0, max: 1, step: 0.001, default: 0.5, hidden: true }, { id: "y", label: "Down", type: "slider", min: 0, max: 1, step: 0.001, default: 0.5, hidden: true },
    { id: "ring", label: "Edge", type: "slider", min: 0, max: 12, step: 0.5, default: 3, unit: "%" }, { id: "ringColor", label: "Colour of the edge", type: "color", default: "#f6b23c", when: (v) => v.ring > 0 },
    { id: "size", label: "Size", type: "choice", options: [["0", "As it is"], ["1080", "1080"], ["512", "512"], ["256", "256"]] },
  ],
  draw(pic, v, { full }) {
    const natural = Math.round((Math.min(pic.width, pic.height) * 100) / v.zoom), side = full ? Number(v.size) || natural : 700, c = canvas(side, side), x = c.getContext("2d"), path = new Path2D(), ring = (v.ring / 100) * side, inner = side - (ring > 0 ? ring * 2 : 0);
    path.addPath(SHAPES[v.shape][1](), new DOMMatrix([side, 0, 0, side, 0, 0]));
    if (ring) { x.fillStyle = v.ringColor; x.fill(path); }
    const hole = new Path2D(); hole.addPath(SHAPES[v.shape][1](), new DOMMatrix([inner, 0, 0, inner, ring, ring]));
    x.save(); x.clip(hole); x.imageSmoothingQuality = "high"; const [a, b, w, h] = lies(pic, side, v); x.drawImage(w < pic.width / 2 ? drawn(pic, w, h) : pic, a, b, w, h); x.restore();
    return c;
  },
});
export const circleCrop = cutter("robot", "circle");
export const shapeCrop = cutter("samurai", "heart");

const CORNER = { all: [1, 1, 1, 1], top: [1, 1, 0, 0], bottom: [0, 0, 1, 1], left: [1, 0, 0, 1], right: [0, 1, 1, 0], leaf: [1, 0, 1, 0] };
export const roundCorners = studio({
  sample: "mountain", tag: "round", clear: true,
  fields: [
    { id: "radius", label: "Roundness", type: "slider", min: 0, max: 50, default: 12, unit: "%", hint: "Of the shorter side. At 50% the ends are half circles." }, { id: "which", label: "Corners", type: "choice", options: [["all", "All four"], ["top", "Top"], ["bottom", "Bottom"], ["left", "Left"], ["right", "Right"], ["leaf", "Two opposite ones"]] },
    { id: "back", label: "Behind it", type: "choice", options: [["clear", "See-through"], ["color", "Colour"]] }, { id: "color", label: "Colour", type: "color", default: "#ffffff", when: (v) => v.back === "color" },
  ],
  draw(pic, v) {
    const c = canvas(pic.width, pic.height), x = c.getContext("2d"), r = (v.radius / 100) * Math.min(c.width, c.height);
    if (v.back === "color") { x.fillStyle = v.color; x.fillRect(0, 0, c.width, c.height); }
    x.beginPath(); x.roundRect(0, 0, c.width, c.height, CORNER[v.which].map((k) => k * r)); x.clip(); x.drawImage(pic, 0, 0);
    return c;
  },
});
