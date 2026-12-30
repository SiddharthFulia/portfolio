// The waves of a sound with a marked part, to zoom into and to mark with the
// mouse, a finger or the arrow keys. Times are seconds.
import { useCallback, useEffect, useRef } from "react";
import { Button } from "../../../components/ui";
import { clockOf } from "./clock.js";
import { columns } from "./soundEdit.js";

const NEAR = { mouse: 9, pen: 14, touch: 24 };
const colours = (el) => { const s = getComputedStyle(el), v = (n) => s.getPropertyValue(n).trim(); return { on: v("--accent"), off: v("--text-2"), line: v("--line-strong"), text: v("--text-2") }; };
function useCanvas(draw) {
  const ref = useRef(null), now = useRef(draw);
  now.current = draw;
  const paint = useCallback(() => {
    const c = ref.current;
    if (!c) return;
    const k = Math.min(3, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    if (!w) return;
    if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
    const x = c.getContext("2d");
    x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
    now.current(x, w, h, colours(c));
  }, []);
  useEffect(() => { const id = requestAnimationFrame(paint); return () => cancelAnimationFrame(id); });
  useEffect(() => { const size = new ResizeObserver(paint), theme = new MutationObserver(paint); size.observe(ref.current); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] }); return () => { size.disconnect(); theme.disconnect(); }; }, [paint]);
  return ref;
}

function waves(x, w, h, sound, pyr, a, b, on) {
  const each = h / sound.chs.length, n = Math.max(1, Math.floor(w));
  sound.chs.forEach((c, k) => {
    const p = columns(c, pyr[k], a * sound.rate, b * sound.rate, n), mid = each * (k + 0.5), high = each * 0.46;
    x.beginPath();
    for (let i = 0; i < n; i++) { const y0 = mid - p[i * 2 + 1] * high, y1 = mid - p[i * 2] * high; x.rect(i, Math.min(y0, mid - 0.5), 1, Math.max(1, y1 - y0)); }
    x.fillStyle = on; x.fill();
  });
}

export default function Waves({ sound, pyr, view, setView, mark, setMark, cursor, setCursor, head, onKey }) {
  const long = sound.chs[0].length / sound.rate, [v0, v1] = view, drag = useRef(null), fingers = useRef(new Map());
  const X = (t, w) => ((t - v0) / (v1 - v0)) * w;
  const canvas = useCanvas((x, w, h, c) => {
    waves(x, w, h, sound, pyr, v0, v1, c.off);
    const a = Math.max(0, X(mark[0], w)), b = Math.min(w, X(mark[1], w));
    if (b > a) { x.save(); x.beginPath(); x.rect(a, 0, b - a, h); x.clip(); x.clearRect(a, 0, b - a, h); x.globalAlpha = 0.14; x.fillStyle = c.on; x.fillRect(a, 0, b - a, h); x.globalAlpha = 1; waves(x, w, h, sound, pyr, v0, v1, c.on); x.restore(); }
    // times along the bottom
    const step = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find((s) => ((v1 - v0) / s) * 74 <= w) ?? 1200, places = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;
    x.font = "12px Inter, Arial, sans-serif"; x.fillStyle = c.text; x.textBaseline = "alphabetic";
    for (let t = Math.ceil(v0 / step) * step; t <= v1; t += step) { const p = X(t, w); x.globalAlpha = 0.5; x.fillRect(Math.round(p), h - 5, 1, 5); x.globalAlpha = 1; if (p > 16 && p < w - 20) { x.textAlign = "center"; x.fillText(clockOf(t, places, true), p, h - 8); } }
  });
  const small = useCanvas((x, w, h, c) => { waves(x, w, h, sound, pyr, 0, long, c.off); });
  const at = (e, el = canvas.current) => { const r = el.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), r.width]; };
  const time = (e) => Math.max(0, Math.min(long, v0 + at(e)[0] * (v1 - v0)));
  const show = (a, span) => { const s = Math.max(Math.min(0.01, long), Math.min(long, span)), from = Math.max(0, Math.min(long - s, a)); setView([from, from + s]); };
  const zoom = (k, around) => { const t = around ?? (v0 + v1) / 2, s = (v1 - v0) * k; show(t - ((t - v0) / (v1 - v0)) * s, s); };

  const down = (e) => {
    if (e.button > 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingers.current.set(e.pointerId, e.clientX);
    if (fingers.current.size === 2) { const [p, q] = [...fingers.current.values()]; drag.current = { pinch: Math.max(20, Math.abs(p - q)), view: [v0, v1], mid: v0 + at({ clientX: (p + q) / 2 })[0] * (v1 - v0) }; return; }
    const [, w] = at(e), px = X(time(e), w), near = NEAR[e.pointerType] ?? 9, da = Math.abs(px - X(mark[0], w)), db = Math.abs(px - X(mark[1], w));
    drag.current = Math.min(da, db) <= near ? { edge: da < db || (da === db && px < X(mark[0], w)) ? 0 : 1 } : { from: time(e), x: e.clientX };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || !fingers.current.has(e.pointerId)) return;
    fingers.current.set(e.pointerId, e.clientX);
    if (d.pinch) { if (fingers.current.size === 2) { const [p, q] = [...fingers.current.values()], s = ((d.view[1] - d.view[0]) * d.pinch) / Math.max(20, Math.abs(p - q)); show(d.mid - ((d.mid - d.view[0]) / (d.view[1] - d.view[0])) * s, s); } return; }
    if (d.from !== undefined) { if (Math.abs(e.clientX - d.x) < 4 && !d.on) return; d.on = true; const t = time(e); setMark([Math.min(d.from, t), Math.max(d.from, t)]); return; }
    const t = time(e), other = mark[1 - d.edge];
    if ((d.edge === 0) !== t < other) { d.edge = 1 - d.edge; }
    setMark([Math.min(t, other), Math.max(t, other)]);
  };
  const up = (e) => { const d = drag.current; fingers.current.delete(e.pointerId); if (d?.pinch) { if (!fingers.current.size) drag.current = null; return; } if (d?.from !== undefined && !d.on && e.type === "pointerup") setCursor(d.from); drag.current = null; };
  useEffect(() => { // React listens to the wheel without being able to stop the page
    const el = canvas.current, wheel = (e) => { if (!e.ctrlKey && !e.shiftKey && !e.altKey && Math.abs(e.deltaX) < Math.abs(e.deltaY)) return; e.preventDefault(); if (e.ctrlKey || e.altKey) zoom(1.0025 ** e.deltaY, time(e)); else show(v0 + ((e.deltaX || e.deltaY) / 700) * (v1 - v0), v1 - v0); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  });
  const edge = (i) => (e) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step) return; e.preventDefault(); e.stopPropagation(); const t = Math.max(0, Math.min(long, mark[i] + (step * (v1 - v0)) / (e.shiftKey ? 20 : 400))), o = mark[1 - i]; setMark(i ? [Math.min(o, t), t] : [t, Math.max(o, t)]); };
  const scroll = (e) => { if (!e.buttons && e.type !== "pointerdown") return; e.currentTarget.setPointerCapture(e.pointerId); const t = at(e, small.current)[0] * long; show(t - (v1 - v0) / 2, v1 - v0); };
  const p = (t) => `${(100 * (t - v0)) / (v1 - v0)}%`, inside = (t) => t >= v0 - 1e-6 && t <= v1 + 1e-6;
  return (
    <div className="md-waves" onKeyDown={onKey}>
      <div className="md-waves-box">
        <canvas ref={canvas} tabIndex={0} role="img" aria-label={`Waves from ${clockOf(v0)} to ${clockOf(v1)}. Marked: ${clockOf(mark[0], 2)} to ${clockOf(mark[1], 2)}.`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onDoubleClick={() => setMark([0, long])} />
        {[0, 1].map((i) => inside(mark[i]) && <Button variant="bare" key={i} role="slider" className="md-edge" data-end={i || undefined} style={{ left: p(mark[i]) }} aria-label={i ? "End of the part" : "Start of the part"} aria-valuemin={0} aria-valuemax={Math.round(long * 100) / 100} aria-valuenow={Math.round(mark[i] * 100) / 100} aria-valuetext={clockOf(mark[i], 2)} onKeyDown={edge(i)}><b /></Button>)}
        {inside(cursor) && <i className="md-cursor" style={{ left: p(cursor) }} />}
        <i ref={head} className="md-head" hidden />
      </div>
      {v1 - v0 < long * 0.999 && (
        <div className="md-map" onPointerDown={scroll} onPointerMove={scroll}><canvas ref={small} aria-hidden /><i style={{ left: `${(100 * v0) / long}%`, width: `${Math.max(0.6, (100 * (v1 - v0)) / long)}%` }} /></div>
      )}
      {v1 - v0 >= long * 0.999 && <canvas ref={small} hidden aria-hidden />}
    </div>
  );
}
