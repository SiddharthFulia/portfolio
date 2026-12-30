// The function plotter: up to six curves, moved with the finger or the mouse,
// with the points that matter found and named.
import { useEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff, House, Minus, MoveVertical, Plus, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { curve, place, turns, zeros } from "./curves.js";
import { HUES, circle, group, h, line, picture, text, ticks, trace } from "./draw.js";
import { show } from "./say.js";
import "./look.css";
import "./timers.css";
import "./plot.css";

const HOME = { cx: 0, cy: 0, ux: 8, k: 1 }, MOST = 6;
const START = { list: [{ id: 1, f: "x² - 3", on: true }, { id: 2, f: "2 sin(x)", on: true }], view: HOME };
const TRY = ["x³ - 4x", "1/x", "e^(-x²)", "√x", "|x - 2|", "ln(x)", "tan(x)", "x sin(x)"];
const sized = (w) => Math.round(Math.min(540, Math.max(300, w * 0.68))), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const label = (v) => (Math.abs(v) >= 1e5 || (v !== 0 && Math.abs(v) < 1e-3) ? show(v, 3).replace(/,/g, "").replace(/^(-?)(\d+)$/, (_, s, d) => (d.length > 5 ? `${s}${Number(d).toExponential(1).replace("e+", "e").replace(".0", "")}` : s + d)) : v.toLocaleString("en-US", { maximumFractionDigits: 6 }));

export const functionPlotter = {
  kind: "page", start: START, titleOf: (s) => s.list.filter((l) => l.f.trim()).map((l) => l.f).join(", ").slice(0, 60) || "No function yet",
  Page({ work }) {
    const { state: s, set } = work, box = useRef(null), touches = useRef(new Map()), later = useRef(0), [live, setLive] = useState(null), [at, setAt] = useState(null), [wide, setWide] = useState(0);
    const view = live ?? s.view, now = useRef(view); now.current = view;
    const tall = sized(wide || 320), uy = view.ux * view.k * (tall / (wide || 320));
    const x0 = view.cx - view.ux, x1 = view.cx + view.ux, y0 = view.cy - uy, y1 = view.cy + uy;
    const list = useMemo(() => s.list.map((l, i) => { try { return { ...l, hue: HUES[i % HUES.length], fn: l.f.trim() ? curve(l.f) : null }; } catch (e) { return { ...l, hue: HUES[i % HUES.length], fn: null, wrong: e.message }; } }), [s.list]);
    const drawn = list.filter((l) => l.on && l.fn);

    // the window moves at once, and is saved when it has come to rest
    const go = (next) => { const v = typeof next === "function" ? next(now.current) : next; if (!(v.ux > 1e-9 && v.ux < 1e9) || Math.abs(v.cx) > 1e10 || Math.abs(v.cy) > 1e12) return; now.current = v; setLive(v); clearTimeout(later.current); later.current = setTimeout(() => { set((x) => ({ ...x, view: now.current })); setLive(null); }, 300); };
    useEffect(() => () => clearTimeout(later.current), []);
    const zoom = (f, px = 0.5, py = 0.5) => go((v) => { const w = wide || 320, t = sized(w), uy0 = v.ux * v.k * (t / w), X = v.cx + (px * 2 - 1) * v.ux, Y = v.cy - (py * 2 - 1) * uy0; return { ...v, ux: v.ux * f, cx: X - (X - v.cx) * f, cy: Y - (Y - v.cy) * f }; });
    const slide = (dx, dy) => go((v) => ({ ...v, cx: v.cx - dx * 2 * v.ux, cy: v.cy + dy * 2 * v.ux * v.k * (sized(wide || 320) / (wide || 320)) }));
    const fit = () => { const ys = drawn.flatMap((l) => Array.from({ length: 301 }, (_, i) => l.fn(x0 + ((x1 - x0) * i) / 300))).filter(Number.isFinite).sort((a, b) => a - b); if (!ys.length) return; const lo = ys[Math.floor(ys.length * 0.02)], hi = ys[Math.ceil(ys.length * 0.98) - 1], half = Math.max((hi - lo) / 2, Math.abs(hi) * 1e-3, 1e-6) * 1.15; go((v) => ({ ...v, cy: (lo + hi) / 2, k: half / (v.ux * (tall / (wide || 320))) })); };
    const zoomer = useRef(zoom); zoomer.current = zoom;
    useEffect(() => {
      const el = box.current, read = () => setWide(el.clientWidth), o = new ResizeObserver(read); read(); o.observe(el);
      // the wheel zooms once the plot was pressed, before that it scrolls the page
      const wheel = (e) => { if (!e.ctrlKey && !el.contains(document.activeElement)) return; e.preventDefault(); const b = el.getBoundingClientRect(); zoomer.current(Math.exp(clamp(e.deltaY, -120, 120) * 0.0022), (e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); };
      el.addEventListener("wheel", wheel, { passive: false });
      return () => { o.disconnect(); el.removeEventListener("wheel", wheel); };
    }, []);

    const spot = (e) => { const b = box.current.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
    const down = (e) => { box.current.focus({ preventScroll: true }); e.currentTarget.setPointerCapture?.(e.pointerId); touches.current.set(e.pointerId, spot(e)); setAt(spot(e)); };
    const move = (e) => {
      const p = spot(e), old = touches.current.get(e.pointerId); setAt(p);
      if (!old) return;
      const other = [...touches.current].find(([id]) => id !== e.pointerId)?.[1];
      touches.current.set(e.pointerId, p);
      if (!other) return slide(p[0] - old[0], p[1] - old[1]);
      const gap = (a) => Math.hypot(a[0] - other[0], (a[1] - other[1]) * (tall / (wide || 320))), f = gap(old) / Math.max(0.02, gap(p));
      zoom(clamp(f, 0.7, 1.4), (p[0] + other[0]) / 2, (p[1] + other[1]) / 2); slide((p[0] - old[0]) / 2, (p[1] - old[1]) / 2);
    };
    const up = (e) => { touches.current.delete(e.pointerId); if (e.pointerType !== "mouse") setAt((a) => a); };
    const keys = (e) => { const k = { ArrowLeft: () => slide(0.08, 0), ArrowRight: () => slide(-0.08, 0), ArrowUp: () => slide(0, 0.08), ArrowDown: () => slide(0, -0.08), "+": () => zoom(0.8), "=": () => zoom(0.8), "-": () => zoom(1.25), 0: () => go(HOME) }[e.key]; if (k && !e.ctrlKey && !e.metaKey) { e.preventDefault(); k(); } };

    const rest = live == null, points = useMemo(() => {
      if (!rest || !wide) return null;
      const all = [], put = (p) => { const same = all.find((q) => q.f === p.f && Math.abs(q.x - p.x) < view.ux * 1e-6 && Math.abs(q.y - p.y) < uy * 1e-6); if (same) same.what += `, ${p.what}`; else all.push(p); }, seen = (y) => y >= y0 - uy * 0.001 && y <= y1 + uy * 0.001;
      for (const l of drawn) {
        const z = zeros(l.fn, x0, x1), t = turns(l.fn, x0, x1);
        z.slice(0, 40).forEach((x) => put({ x, y: 0, hue: l.hue, what: "on the x axis", f: l.f }));
        t.slice(0, 40).forEach((p) => put({ ...p, hue: l.hue, what: p.top ? "highest point nearby" : "lowest point nearby", f: l.f }));
        if (x0 <= 0 && x1 >= 0 && Number.isFinite(l.fn(0))) put({ x: 0, y: l.fn(0), hue: l.hue, what: "on the y axis", f: l.f });
      }
      drawn.forEach((a, i) => drawn.slice(i + 1).forEach((b) => zeros((x) => a.fn(x) - b.fn(x), x0, x1).slice(0, 40).forEach((x) => all.push({ x, y: a.fn(x), hue: "var(--text-1)", what: "they meet", f: `${a.f} and ${b.f}` }))));
      return all.filter((p) => seen(p.y));
    }, [rest, wide, s.list, view.cx, view.cy, view.ux, view.k]); // eslint-disable-line react-hooks/exhaustive-deps
    const change = (id, more) => set((x) => ({ ...x, list: x.list.map((l) => (l.id === id ? { ...l, ...more } : l)) }));
    const more = (f) => set((x) => { const free = x.list.find((l) => !l.f.trim()); if (f && free) return { ...x, list: x.list.map((l) => (l === free ? { ...l, f, on: true } : l)) }; return x.list.length >= MOST ? x : { ...x, list: [...x.list, { id: Math.max(0, ...x.list.map((l) => l.id)) + 1, f, on: true }] }; });

    const draw = (w, t) => {
      const X = (v) => ((v - x0) / (x1 - x0)) * w, Y = (v) => t - ((v - y0) / (y1 - y0)) * t, ax = clamp(X(0), 0, w), ay = clamp(Y(0), 0, t), near = at && !touches.current.size ? points?.map((p) => ({ p, d: Math.hypot(X(p.x) - at[0] * w, Y(p.y) - at[1] * t) })).sort((a, b) => a.d - b.d)[0] : null, hit = near?.d < 16 ? near.p : null, v = hit ? hit.x : at ? x0 + at[0] * (x1 - x0) : null;
      return [
        group("g", ticks(x0, x1, Math.max(3, Math.round(w / 90))).map((n) => h("g", { key: `x${n}` }, line(X(n), 0, X(n), t, n === 0 ? "axis" : "grid"), n !== 0 && X(n) > 16 && X(n) < w - 16 && text(X(n), clamp(ay + 15, 14, t - 12), label(n), { cls: "t2" }))), ticks(y0, y1, Math.max(3, Math.round(t / 70))).map((n) => h("g", { key: `y${n}` }, line(0, Y(n), w, Y(n), n === 0 ? "axis" : "grid"), n !== 0 && Y(n) > 12 && Y(n) < t - 12 && text(ax < 46 ? ax + 8 : ax - 8, Y(n), label(n), { cls: "t2", anchor: ax < 46 ? "start" : "end" })))),
        group("f", drawn.map((l) => h("path", { key: l.id, d: trace(l.fn, [x0, x1], X, Y, [y0, y1], Math.min(1600, Math.round(w * 1.5))), className: "ma-curve", style: { stroke: l.hue } }))),
        group("p", (points ?? []).slice(0, 120).map((p, i) => circle(X(p.x), Y(p.y), 4.5, "dot", { key: i, style: { fill: p.hue } }))),
        v != null && group("at", line(X(v), 0, X(v), t, "thin"), drawn.map((l) => { const y = l.fn(v), py = Y(y); return Number.isFinite(y) && py > -4 && py < t + 4 ? circle(X(v), py, 5.5, "dot", { key: l.id, style: { fill: l.hue } }) : null; }), hit && text(clamp(X(hit.x), 90, w - 90), Y(hit.y) < 40 ? Y(hit.y) + 24 : Y(hit.y) - 18, `${place(hit.x)}, ${place(hit.y)}`)),
      ];
    };
    const touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches, atX = at ? x0 + at[0] * (x1 - x0) : null, digits = Math.max(3, Math.ceil(Math.log10(Math.max(Math.abs(x0), Math.abs(x1)) / view.ux)) + 4);
    return (
      <div className="ma-plot">
        <div className="tl-panel ma-plot-list">
          <h2 className="tl-label">Functions of x</h2>
          {list.map((l, i) => (
            <div key={l.id} className="ma-fn">
              <Button variant="bare" aria-pressed={l.on} aria-label={`${l.on ? "Hide" : "Show"} function ${i + 1}`} style={{ color: l.on ? l.hue : undefined }} onClick={() => change(l.id, { on: !l.on })}>{l.on ? <Eye size={19} aria-hidden /> : <EyeOff size={19} aria-hidden />}</Button>
              <label><span>y =</span><input className="tl-input" aria-label={`Function ${i + 1}`} value={l.f} placeholder="x² - 3" autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={!!l.wrong || undefined} onChange={(e) => change(l.id, { f: e.target.value })} style={{ borderColor: l.on ? l.hue : undefined }} /></label>
              <Button variant="bare" aria-label={`Remove function ${i + 1}`} onClick={() => set((x) => ({ ...x, list: x.list.filter((o) => o.id !== l.id) }))}><X size={18} aria-hidden /></Button>
              {l.wrong && <p role="status">{l.wrong}</p>}
            </div>
          ))}
          <Button variant="secondary" className="!min-h-[44px]" disabled={s.list.length >= MOST} onClick={() => more("")} icon={<Plus size={17} aria-hidden />}>Another function</Button>
          <p className="tl-label ma-plot-try">Or try</p>
          <div className="ma-chips" data-left>{TRY.map((f) => <Button variant="bare" key={f} disabled={s.list.length >= MOST && !s.list.some((l) => !l.f.trim())} onClick={() => more(f)}>{f}</Button>)}</div>
        </div>
        <div className="tl-panel">
          <div ref={box} className="ma-plot-stage" role="application" tabIndex={0} aria-label="The curves. Arrow keys move the window, plus and minus zoom, 0 goes back." onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={(e) => { if (e.pointerType === "mouse") setAt(null); }} onKeyDown={keys}>
            {picture(`${drawn.map((l) => `y = ${l.f}`).join(", ") || "An empty graph"}, x from ${show(x0, 4)} to ${show(x1, 4)}`, sized, draw)}
          </div>
          <div className="ma-plot-bar">
            <p className="ma-legend">{atX != null ? <><span>x = <b>{show(atX, digits)}</b></span>{drawn.map((l) => { const y = l.fn(atX); return <span key={l.id}><i style={{ background: l.hue }} /><b>{Number.isFinite(y) ? show(y, 5) : "no value"}</b></span>; })}</> : <span>{touch ? "Drag to move, and zoom with two fingers." : "Drag to move. Press the graph, then use the wheel to zoom."}</span>}</p>
            <div className="ma-plot-keys">
              {[["Zoom out", <Minus key="i" size={18} aria-hidden />, () => zoom(1.4)], ["Zoom in", <Plus key="i" size={18} aria-hidden />, () => zoom(1 / 1.4)], ["Fit the height", <MoveVertical key="i" size={18} aria-hidden />, fit], ["Back to the start", <House key="i" size={18} aria-hidden />, () => go(HOME)]].map(([name, icon, fn]) => <Button variant="bare" key={name} aria-label={name} title={name} onClick={fn}>{icon}</Button>)}
            </div>
          </div>
          {points?.length > 0 && (
            <details className="ma-points" open={points.length <= 12}>
              <summary>{points.length} points in this window</summary>
              <ul>{points.slice(0, 60).map((p, i) => <li key={i}><i style={{ background: p.hue }} /><b>{`${place(p.x)}, ${place(p.y)}`}</b><span>{p.what}<small>{p.f}</small></span></li>)}</ul>
            </details>
          )}
          <p className="tl-hint">Sines and cosines are in radians. The points are found by trying numbers, so very narrow peaks can be missed.</p>
        </div>
      </div>
    );
  },
};
