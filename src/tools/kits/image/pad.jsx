// Drawing by hand: a signature, and a sheet of paper with colours.
import { useCallback, useEffect, useRef, useState } from "react";
import { Eraser, Pen, Redo2, Trash2, Undo2 } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { canvas } from "../../parts/pictures";
import { drawn, fileOf, kinds } from "./lib";
import { Desk, Save, arrows, letGo } from "./parts";

// ── Strokes ──
// A stroke is { c colour, w width, e eraser, p: [x, y, force, …] }, places in parts of the width of the paper.
const round = (n) => Math.round(n * 1e5) / 1e5;
/** The width of the line at every point: thin where the pen was fast, or as hard as it was pressed. */
export function widths(p, w, lively) {
  const out = []; let last = 0.75;
  for (let i = 0; i < p.length; i += 3) {
    if (!lively) { out.push(w); continue; }
    const d = i ? Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2]) : 0, force = p[i + 2], goal = force > 0 ? 0.35 + force * 1.1 : Math.max(0.36, 1.12 - d * 34); last += (goal - last) * 0.32; out.push(w * last);
  }
  return out;
}
/** The outline of a stroke as one closed shape, so that it stays smooth at any size. */
export function strokePath(s, lively, k = 1) {
  const p = s.p, n = p.length / 3, ws = widths(p, s.w, lively), P = (i) => [p[i * 3] * k, p[i * 3 + 1] * k], f = (v) => v.toFixed(2);
  if (n === 1) { const [x, y] = P(0), r = (ws[0] * k) / 2; return `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`; }
  const L = [], R = [];
  for (let i = 0; i < n; i++) { const a = P(Math.max(0, i - 1)), b = P(Math.min(n - 1, i + 1)), [x, y] = P(i), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, r = (ws[i] * k) / 2, nx = (-(b[1] - a[1]) / l) * r, ny = ((b[0] - a[0]) / l) * r; L.push([x + nx, y + ny]); R.push([x - nx, y - ny]); }
  const soft = (pts) => { let d = ""; for (let i = 1; i < pts.length - 1; i++) d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f((pts[i][0] + pts[i + 1][0]) / 2)} ${f((pts[i][1] + pts[i + 1][1]) / 2)}`; const e = pts.at(-1); return `${d}L${f(e[0])} ${f(e[1])}`; };
  const end = (r) => f(Math.max(0.01, (r * k) / 2)), back = R.reverse();
  return `M${f(L[0][0])} ${f(L[0][1])}${soft(L)}A${end(ws[n - 1])} ${end(ws[n - 1])} 0 0 0 ${f(back[0][0])} ${f(back[0][1])}${soft(back)}A${end(ws[0])} ${end(ws[0])} 0 0 0 ${f(L[0][0])} ${f(L[0][1])}Z`;
}
export function paintStrokes(c, strokes, lively, k = c.width) { const x = c.getContext("2d"); for (const s of strokes) { if (s.p.length < 3) continue; x.globalCompositeOperation = s.e ? "destination-out" : "source-over"; x.fillStyle = s.c; x.fill(new Path2D(strokePath(s, lively, k))); } x.globalCompositeOperation = "source-over"; return c; }
/** The part of the paper with ink on it: [x0, y0, x1, y1]. */
export const inkBox = (strokes, shape) => { let b = [1, shape, 0, 0]; for (const s of strokes) if (!s.e) for (let i = 0; i < s.p.length; i += 3) { const r = s.w; b = [Math.min(b[0], s.p[i] - r), Math.min(b[1], s.p[i + 1] - r), Math.max(b[2], s.p[i] + r), Math.max(b[3], s.p[i + 1] + r)]; } return b[2] > b[0] ? [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(1, b[2]), Math.min(shape, b[3])] : null; };

/** The paper. New strokes are painted at once; finished ones are handed over. */
function Paper({ strokes, onStroke, shape, pen, lively, label, back, line, mirror, children }) {
  const ref = useRef(null), now = useRef(null), base = useRef(null), [cross, setCross] = useState(null), key = useRef(null);
  const size = useCallback(() => { const c = ref.current, r = c.getBoundingClientRect(), k = Math.min(2.5, window.devicePixelRatio || 1), W = Math.max(1, Math.round(r.width * k)); if (c.width !== W) { c.width = W; c.height = Math.round(W * shape); } }, [shape]);
  const all = useCallback(() => { size(); const c = ref.current; base.current = paintStrokes(canvas(c.width, c.height), strokes, lively); const x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); x.drawImage(base.current, 0, 0); }, [size, strokes, lively]);
  useEffect(() => { all(); const o = new ResizeObserver(all); o.observe(ref.current.parentElement); return () => o.disconnect(); }, [all]);
  const twins = (s) => (mirror ? [s, { ...s, p: s.p.map((n, i) => (i % 3 ? n : 1 - n)) }] : [s]);
  const show = () => { const c = ref.current, x = c.getContext("2d"); x.clearRect(0, 0, c.width, c.height); x.drawImage(base.current, 0, 0); paintStrokes(c, twins(now.current), lively); };
  const at = (e) => { const r = ref.current.getBoundingClientRect(); return [round((e.clientX - r.left) / r.width), round((e.clientY - r.top) / r.width), e.pointerType === "pen" ? round(e.pressure || 0.01) : 0]; };
  const down = (e) => { if (e.button > 0 || now.current) return; e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); setCross(null); e.currentTarget.setPointerCapture(e.pointerId); now.current = { ...pen, p: at(e), id: e.pointerId }; show(); };
  const move = (e) => { const s = now.current; if (!s || s.id !== e.pointerId) return; if (letGo(e)) { up(e); return; } for (const ev of e.nativeEvent.getCoalescedEvents?.() ?? [e]) { const q = at(ev), n = s.p.length; if (Math.hypot(q[0] - s.p[n - 3], q[1] - s.p[n - 2]) > 0.0012) s.p.push(...q); } requestAnimationFrame(() => now.current === s && show()); };
  const up = (e) => { const s = now.current; if (!s || s.id !== e.pointerId) return; now.current = null; const { id: _, ...done } = s; onStroke(twins(done)); };
  // without a pointer: the arrow keys move a cross, the space bar puts the pen down and lifts it
  const keys = (e) => {
    const d = arrows(e, 0.015); if (d) { const c = cross ?? [0.5, shape / 2], n = [Math.min(1, Math.max(0, c[0] + d[0])), Math.min(shape, Math.max(0, c[1] + d[1]))]; setCross(n); if (key.current) { key.current.p.push(round(n[0]), round(n[1]), 0); now.current = key.current; show(); now.current = null; } }
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (key.current) { const s = key.current; key.current = null; onStroke(twins(s)); } else { const c = cross ?? [0.5, shape / 2]; setCross(c); key.current = { ...pen, p: [round(c[0]), round(c[1]), 0] }; } }
  };
  return (
    <div className="im-paper" style={{ aspectRatio: 1 / shape, background: back }}>
      {line && <i aria-hidden className="im-paper-line" />}{mirror && <i aria-hidden className="im-paper-mirror" />}
      <canvas ref={ref} role="application" tabIndex={0} aria-label={`${label}. With the keyboard: arrow keys move, the space bar puts the pen down and lifts it.`} data-erase={pen.e || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys} onBlur={() => { setCross(null); }} />
      {cross && <b aria-hidden className="im-paper-cross" style={{ left: `${cross[0] * 100}%`, top: `${(cross[1] / shape) * 100}%` }} />}
      {children}
    </div>
  );
}
function useSteps(work) {
  const { strokes, gone = [] } = work.state;
  return {
    add: (list) => work.set((s) => ({ ...s, strokes: [...s.strokes, ...list], steps: [...(s.steps ?? []), list.length], gone: [] })),
    undo: () => work.set((s) => { const n = (s.steps ?? []).at(-1) ?? 1; return { ...s, strokes: s.strokes.slice(0, -n), steps: (s.steps ?? []).slice(0, -1), gone: [...(s.gone ?? []), s.strokes.slice(-n)] }; }),
    redo: () => work.set((s) => { const l = (s.gone ?? []).at(-1); return l ? { ...s, strokes: [...s.strokes, ...l], steps: [...(s.steps ?? []), l.length], gone: s.gone.slice(0, -1) } : s; }),
    clear: () => work.set((s) => ({ ...s, strokes: [], steps: [], gone: [] })), any: strokes.length > 0, back: gone.length > 0,
  };
}
const Steps = ({ steps }) => <div className="im-row"><Button variant="secondary" disabled={!steps.any} onClick={steps.undo} icon={<Undo2 size={16} aria-hidden />}>Undo</Button><Button variant="secondary" disabled={!steps.back} onClick={steps.redo} aria-label="Redo" icon={<Redo2 size={16} aria-hidden />} /><Button variant="subtle" disabled={!steps.any} onClick={steps.clear} icon={<Trash2 size={16} aria-hidden />}>Clear</Button></div>;
function useUndoKeys(steps) { const s = useRef(steps); s.current = steps; useEffect(() => { const k = (e) => { if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "z" || /INPUT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); if (e.shiftKey) s.current.redo(); else if (s.current.any) s.current.undo(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []); }

// ── Signature ──
const INKS = [["Blue", "#1a3fae"], ["Black", "#14141a"], ["Red", "#b3122f"]];
const Colors = ({ list, value, onPick, own }) => <div className="im-inks" role="group" aria-label="Colour">{list.map(([name, c]) => <Button variant="bare" key={c} aria-label={name} title={name} aria-pressed={value === c} onClick={() => onPick(c)}><i style={{ background: c }} /></Button>)}{own && <label title="Any other colour" data-any data-on={!list.some(([, c]) => c === value) || undefined}><input type="color" aria-label="Any other colour" value={value} onChange={(e) => onPick(e.target.value)} /></label>}</div>;
const SIGN = 0.42;
function SignaturePage({ def, tool, work }) {
  const { state } = work, v = state.values, set = (values) => work.set({ values }), steps = useSteps(work), box = inkBox(state.strokes, SIGN); useUndoKeys(steps);
  const strokes = state.strokes.map((s) => ({ ...s, c: v.color, w: v.width / 1000 }));
  const make = async () => {
    const [x0, y0, x1, y1] = box, pad = 0.012, w = x1 - x0 + 2 * pad, h = y1 - y0 + 2 * pad, k = Number(v.size) / w;
    if (v.to === "svg") { const d = strokes.map((s) => strokePath({ ...s, p: s.p.map((n, i) => (i % 3 === 0 ? n - x0 + pad : i % 3 === 1 ? n - y0 + pad : n)) }, true, 1000)).join(""); return { blob: new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${(w * 1000).toFixed(0)} ${(h * 1000).toFixed(0)}"><path fill="${v.color}" d="${d}"/></svg>\n`], { type: "image/svg+xml" }), name: "signature.svg", width: Math.round(w * k), height: Math.round(h * k) }; }
    const c = canvas(w * k, h * k); if (v.white) { const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
    paintStrokes(c, strokes.map((s) => ({ ...s, p: s.p.map((n, i) => (i % 3 === 0 ? n - x0 + pad : i % 3 === 1 ? n - y0 + pad : n)) })), true, k);
    return { blob: await fileOf(c, "png"), name: "signature.png", width: c.width, height: c.height };
  };
  return (
    <Desk side={<div className="tl-panel im-set"><div><p className="tl-label mb-2">Ink</p><Colors list={INKS} value={v.color} onPick={(color) => set({ ...v, color })} own /></div><Fields fields={def.fields.filter((f) => !["color", "to"].includes(f.id))} values={v} onChange={set} /><p className="tl-hint">With a finger, a mouse or a pen that feels pressure. Nothing of it is kept: leave the page and it is gone.</p></div>}>
      <div className="tl-panel im-stage"><Paper strokes={strokes} shape={SIGN} lively line back="#ffffff" pen={{ c: v.color, w: v.width / 1000 }} onStroke={steps.add} label="Sign here">{!state.strokes.length && <span aria-hidden className="im-paper-hint">Sign here</span>}</Paper><Steps steps={steps} /></div>
      <Save ready={!!box} make={make} deps={[state.strokes, v]} fields={def.fields.filter((f) => f.id === "to")} v={v} set={set} copy={v.to === "png"} waiting="Your signature can be saved as soon as there is one." label={tool ? "Download" : ""} />
    </Desk>
  );
}
export const signaturePad = { kind: "page", start: { strokes: [], steps: [], gone: [] }, Page: SignaturePage, fields: [
  { id: "color", label: "Ink", type: "color", default: "#1a3fae" }, { id: "width", label: "Pen", type: "slider", min: 2, max: 22, default: 8 }, { id: "size", label: "Width of the picture", type: "choice", options: [["1200", "1200 px"], ["600", "600 px"], ["2400", "2400 px"]] }, { id: "white", label: "White behind it", type: "switch", hint: "Without it the paper is see-through and fits on any document." }, { id: "to", label: "Save as", type: "choice", options: [["png", "PNG"], ["svg", "SVG"]] },
] };

// ── Drawing ──
const PAINT = [["Black", "#16161c"], ["White", "#ffffff"], ["Red", "#e23b4b"], ["Orange", "#f58a2c"], ["Yellow", "#f9ce3a"], ["Green", "#2fa866"], ["Teal", "#18a0ab"], ["Blue", "#2f6fe4"], ["Violet", "#8453e0"], ["Pink", "#ec5fa6"], ["Brown", "#8b5a3c"], ["Grey", "#8d8a96"]];
const PAPERS = { wide: 0.625, square: 1, tall: 1.4142 };
function DrawingPage({ def, work }) {
  const { state } = work, v = state.values, set = (values) => work.set({ values }), steps = useSteps(work), [erase, setErase] = useState(false), shape = PAPERS[v.paper]; useUndoKeys(steps);
  const make = async () => { const W = Number(v.size), H = Math.round(W * shape), c = paintStrokes(canvas(W, H), state.strokes, v.lively), kind = v.to, done = kind === "png" && v.clear ? c : drawn(c, W, H, { back: v.back }); return { blob: await fileOf(done, kind), name: `drawing.${kind === "jpeg" ? "jpg" : kind}`, width: W, height: H }; };
  return (
    <Desk side={<div className="tl-panel im-set">
      <div className="im-row" role="group" aria-label="Pen or eraser"><Button variant="bare" className="im-chip" aria-pressed={!erase} onClick={() => setErase(false)}><Pen size={17} aria-hidden />Pen</Button><Button variant="bare" className="im-chip" aria-pressed={erase} onClick={() => setErase(true)}><Eraser size={17} aria-hidden />Eraser</Button></div>
      <Colors list={PAINT} value={v.color} onPick={(color) => { setErase(false); set({ ...v, color }); }} own /><Fields fields={def.fields.filter((f) => !["color", "to"].includes(f.id))} values={v} onChange={set} />
    </div>}>
      <div className="tl-panel im-stage"><Paper strokes={state.strokes} shape={shape} lively={v.lively} mirror={v.mirror} back={v.back} pen={{ c: v.color, w: ((erase ? 2.2 : 1) * v.width) / 1000, ...(erase && { e: 1 }) }} onStroke={steps.add} label="Draw here">{!state.strokes.length && <span aria-hidden className="im-paper-hint">Draw something</span>}</Paper><Steps steps={steps} /></div>
      <Save ready={state.strokes.length > 0} make={make} deps={[state.strokes, v]} fields={def.fields.filter((f) => f.id === "to")} v={v} set={set} waiting="Draw something and save it here." />
    </Desk>
  );
}
export const drawingPad = { kind: "page", start: { strokes: [], steps: [], gone: [] }, titleOf: (s) => (s.strokes.length ? `Drawing with ${s.strokes.length} lines` : ""), Page: DrawingPage, fields: [
  { id: "color", label: "Colour", type: "color", default: "#16161c" }, { id: "width", label: "Width", type: "slider", min: 1, max: 80, default: 7 }, { id: "lively", label: "Thinner when fast, like ink", type: "switch", default: true }, { id: "mirror", label: "Mirror left and right", type: "switch" }, { id: "paper", label: "Paper", type: "choice", options: [["wide", "Wide"], ["square", "Square"], ["tall", "Tall"]] }, { id: "back", label: "Colour of the paper", type: "color", default: "#ffffff" }, { id: "size", label: "Width of the picture", type: "choice", options: [["2000", "2000 px"], ["1000", "1000 px"], ["4000", "4000 px"]] }, { id: "clear", label: "Save without the paper", type: "switch", hint: "Only PNG can be see-through.", when: (v) => v.to === "png" }, { id: "to", label: "Save as", type: "choice", options: kinds(["png", "PNG"], ["jpeg", "JPG"], ["webp", "WebP"]) },
] };
