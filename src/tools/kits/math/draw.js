// The drawings of the calculators. Plain functions that give back React
// elements, without JSX, so that the kits load in node too.
//
//   picture("A triangle with …", 260, (w, h) => [ … ])       drawn in real pixels: letters
//                                                            keep their size on a phone
//   graph({ label, x: [0, 10], series: [{ f: (x) => x * x }] })   curves with a reading line
import { createElement as h, useId, useLayoutEffect, useRef, useState } from "react";

if (typeof document !== "undefined") import("./look.css");

export { h };
export const HUES = ["var(--accent)", "var(--cat-eng)", "var(--cat-sim)", "var(--cat-game)", "var(--cat-tool)", "var(--rose)"];
const r1 = (v) => Math.round(v * 100) / 100;

function Stage({ label, height, draw, className = "", max }) {
  const box = useRef(null), id = useId();
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = box.current, read = () => setW(Math.round(el.clientWidth));
    read();
    const o = new ResizeObserver(read);
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const tall = typeof height === "function" ? height(w || 320) : height;
  return h("div", { ref: box, className: `ma-stage ${className}`, style: { minHeight: tall, maxWidth: max } },
    w > 0 && h("svg", { width: w, height: tall, viewBox: `0 0 ${w} ${tall}`, role: "img", "aria-labelledby": id }, h("title", { id }, label), ...[draw(w, tall)].flat(3).map((e, i) => (e?.key == null && e?.type ? h("g", { key: i }, e) : e))));
}
export const picture = (label, height, draw, more) => h(Stage, { label, height, draw, ...more });

// The classes set the width and the dashes of a line; what a drawing asks for goes before them.
const own = ({ strokeWidth, strokeDasharray, style, ...more } = {}) => ({ ...more, style: { ...(strokeWidth != null && { strokeWidth }), ...(strokeDasharray != null && { strokeDasharray }), ...style } });
// ── Marks. `cls` is a word of look.css: ink, thin, soft, dash, fill, grid
export const line = (x1, y1, x2, y2, cls = "ink", more) => h("line", { x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), className: `ma-${cls}`, ...own(more) });
export const text = (x, y, words, { anchor = "middle", cls = "t", ...more } = {}) => h("text", { x: r1(x), y: r1(y), textAnchor: anchor, dominantBaseline: "central", className: `ma-${cls}`, ...more }, words);
export const circle = (cx, cy, r, cls = "ink", more) => h("circle", { cx: r1(cx), cy: r1(cy), r: r1(Math.max(0, r)), className: `ma-${cls}`, ...own(more) });
export const rect = (x, y, w, tall, cls = "fill", more) => h("rect", { x: r1(x), y: r1(y), width: r1(Math.max(0, w)), height: r1(Math.max(0, tall)), className: `ma-${cls}`, ...own(more) });
export const path = (d, cls = "ink", more) => h("path", { d, className: `ma-${cls}`, ...own(more) });
export const poly = (points, cls = "shape", more) => h("polygon", { points: points.map((p) => p.map(r1).join(",")).join(" "), className: `ma-${cls}`, ...more });
export const group = (key, ...rest) => h("g", { key }, ...rest);
export const arc = (cx, cy, r, from, to) => { const p = (a) => `${r1(cx + r * Math.cos(a))} ${r1(cy - r * Math.sin(a))}`; return `M${p(from)}A${r1(r)} ${r1(r)} 0 ${Math.abs(to - from) > Math.PI ? 1 : 0} ${to > from ? 0 : 1} ${p(to)}`; };
/** A measured length beside an edge: the line, its two ends and the number. */
export function measure(x1, y1, x2, y2, words, { off = 0, cls = "t" } = {}) {
  const long = Math.hypot(x2 - x1, y2 - y1) || 1, nx = (-(y2 - y1) / long) * off, ny = ((x2 - x1) / long) * off, tx = (nx / (off || 1)) * 5, ty = (ny / (off || 1)) * 5;
  const [a, b, c, d] = [x1 + nx, y1 + ny, x2 + nx, y2 + ny];
  return h("g", null, off !== 0 && [line(a, b, c, d, "thin", { key: 1 }), line(a - tx, b - ty, a + tx, b + ty, "thin", { key: 2 }), line(c - tx, d - ty, c + tx, d + ty, "thin", { key: 3 })], text((a + c) / 2, (b + d) / 2, words, { cls }));
}
/** Points of the plane put into a box, same scale both ways, y upwards. */
export function fitted(points, w, tall, pad = 40) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((w - 2 * pad) / (b - a || 1e-9), (tall - 2 * pad) / (d - c || 1e-9), 1e9);
  const ox = (w - k * (b - a)) / 2, oy = (tall - k * (d - c)) / 2;
  const at = ([x, y]) => [ox + (x - a) * k, tall - oy - (y - c) * k];
  at.k = k;
  return at;
}

// ── Curves ─────────────────────────────────────────────────────
export function ticks(a, b, n = 5) {
  const raw = (b - a) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find((s) => s * p >= raw * 0.999) * p, out = [];
  if (!(step > 0) || !Number.isFinite(step)) return [a];
  for (let i = Math.ceil(a / step - 1e-9); i * step <= b + step * 1e-9 && out.length < 40; i++) out.push(Number((i * step).toPrecision(12)));
  return out;
}
const tick = (v) => (Math.abs(v) >= 1e4 ? new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(v) : Math.abs(v) < 1e-3 && v !== 0 ? v.toExponential(0) : v.toLocaleString("en-US", { maximumFractionDigits: 4 }));
const plain = (v) => (Number.isFinite(v) ? v.toLocaleString("en-US", { maximumSignificantDigits: 6 }) : "no value");

/** One way through a function: where it jumps or has no value, the line stops. */
export function trace(f, [a, b], X, Y, [c, d], n = 400) {
  let out = "", pen = false, before = null;
  const far = (d - c) * 30;
  for (let i = 0; i <= n; i++) {
    const x = a + ((b - a) * i) / n, y = f(x);
    if (!Number.isFinite(y) || Math.abs(y - (c + d) / 2) > far) { pen = false; before = null; continue; }
    // from far below to far above within a step: a pole, not a line
    if (before != null && Math.abs(y - before) > (d - c) * 1.5 && Math.sign(y - (c + d) / 2) !== Math.sign(before - (c + d) / 2)) pen = false;
    out += `${pen ? "L" : "M"}${r1(X(x))} ${r1(Math.max(-1e4, Math.min(1e4, Y(y))))}`;
    pen = true; before = y;
  }
  return out;
}

function Graph({ label, x, y, height = 280, series, marks = [], shades = [], lines = [], xName, fx = plain, fy = plain, ax = tick, ay = tick, equal, zero, read = true }) {
  const id = useId(), [at, setAt] = useState(null);
  const [x0, x1] = x;
  const all = series.flatMap((s) => (s.data ? s.data.map((p) => p[1]) : Array.from({ length: 121 }, (_, i) => s.f(x0 + ((x1 - x0) * i) / 120)))).filter(Number.isFinite).concat(marks.map((m) => m.y));
  let [y0, y1] = y ?? [Math.min(...all, ...(zero ? [0] : [])), Math.max(...all, ...(zero ? [0] : []))];
  if (!(y1 > y0)) { y0 -= 1; y1 += 1; }
  if (!y) { const room = (y1 - y0) * 0.07; if (y0 !== 0) y0 -= room; y1 += room; }
  const value = (s, v) => (s.f ? s.f(v) : s.data.reduce((a, p) => (Math.abs(p[0] - v) < Math.abs(a[0] - v) ? p : a))[1]);
  const snap = (v) => { const d = series.find((s) => s.data)?.data; return d ? d.reduce((a, p) => (Math.abs(p[0] - v) < Math.abs(a - v) ? p[0] : a), d[0][0]) : v; };
  const draw = (w, tall) => {
    const L = Math.min(64, 14 + 8 * Math.max(...ticks(y0, y1, 4).map((v) => ay(v).length))), R = 14, T = 14, B = 30;
    const X = (v) => L + ((v - x0) / (x1 - x0)) * (w - L - R), Y = (v) => tall - B - ((v - y0) / (y1 - y0)) * (tall - T - B);
    const move = (e) => { const b = e.currentTarget.getBoundingClientRect(), v = x0 + ((e.clientX - b.left - L) / (w - L - R)) * (x1 - x0); setAt(v < x0 || v > x1 ? null : snap(v)); };
    const base = Math.max(y0, Math.min(y1, 0));
    return [
      h("defs", { key: "d" }, h("clipPath", { id: `${id}c` }, h("rect", { x: L, y: T, width: w - L - R, height: tall - T - B })), series.map((s, i) => h("linearGradient", { key: i, id: `${id}g${i}`, x1: 0, x2: 0, y1: 0, y2: 1 }, h("stop", { offset: 0, stopColor: s.hue ?? HUES[i], stopOpacity: 0.34 }), h("stop", { offset: 1, stopColor: s.hue ?? HUES[i], stopOpacity: 0.03 })))),
      group("y", ticks(y0, y1, Math.max(2, Math.round(tall / 70))).map((v) => h("g", { key: v }, line(L, Y(v), w - R, Y(v), v === 0 ? "axis" : "grid"), text(L - 9, Y(v), ay(v), { anchor: "end", cls: "t2" })))),
      group("x", ticks(x0, x1, Math.max(2, Math.round(w / 110))).map((v) => h("g", { key: v }, x0 < 0 && x1 > 0 && v === 0 ? line(X(0), T, X(0), tall - B, "axis") : null, text(X(v), tall - 11, ax(v), { cls: "t2", anchor: X(v) > w - 24 ? "end" : "middle" })))),
      xName && h("text", { key: "n", x: w - R, y: tall - B - 8, textAnchor: "end", className: "ma-t2" }, xName),
      h("g", { key: "s", clipPath: `url(#${id}c)` },
        shades.map((s, i) => { const f = series[s.of ?? 0].f, a = Math.max(x0, s.from), b = Math.min(x1, s.to); if (!(b > a)) return null; const p = Array.from({ length: 101 }, (_, k) => { const v = a + ((b - a) * k) / 100; return `L${r1(X(v))} ${r1(Y(f(v)))}`; }).join(""); return h("path", { key: `h${i}`, d: `M${r1(X(a))} ${r1(Y(0))}${p}L${r1(X(b))} ${r1(Y(0))}Z`, fill: s.hue ?? HUES[0], opacity: 0.3 }); }),
        lines.map((l, i) => (l.x != null ? line(X(l.x), T, X(l.x), tall - B, "dash", { key: `l${i}`, style: { stroke: l.hue } }) : line(L, Y(l.y), w - R, Y(l.y), "dash", { key: `l${i}`, style: { stroke: l.hue } }))),
        series.map((s, i) => { const d = s.f ? trace(s.f, x, X, Y, [y0, y1], Math.min(900, Math.max(300, w))) : s.data.map((p, k) => `${k ? (s.step ? `H${r1(X(p[0]))}V${r1(Y(p[1]))}` : `L${r1(X(p[0]))} ${r1(Y(p[1]))}`) : `M${r1(X(p[0]))} ${r1(Y(p[1]))}`}`).join(""); return h("g", { key: `s${i}` }, s.area && s.data && h("path", { d: `${d}L${r1(X(s.data.at(-1)[0]))} ${r1(Y(base))}L${r1(X(s.data[0][0]))} ${r1(Y(base))}Z`, fill: `url(#${id}g${i})` }), h("path", { d, className: s.dash ? "ma-curve ma-dashed" : "ma-curve", style: { stroke: s.hue ?? HUES[i] } })); })),
      lines.map((l, i) => l.label && (l.left ? text(L + 4, Y(l.y) - 11, l.label, { key: `t${i}`, anchor: "start" }) : l.x != null ? text(Math.max(L + 4, Math.min(w - R - 4, X(l.x))), T + 8 + (l.row ?? 0) * 18, l.label, { key: `t${i}`, anchor: X(l.x) > w * 0.6 ? "end" : "start", dx: X(l.x) > w * 0.6 ? -6 : 6 }) : text(w - R - 4, Y(l.y) - 11, l.label, { key: `t${i}`, anchor: "end" }))),
      marks.map((m, i) => { const mx = X(m.x), my = Y(m.y); if (mx < L - 1 || mx > w - R + 1 || my < T - 4 || my > tall - B + 4) return null; const right = m.side ? m.side === "left" : mx > w * 0.72, low = m.below ?? my < T + 26; return h("g", { key: `m${i}` }, circle(mx, my, 5, "dot", { style: { fill: m.hue ?? HUES[0] } }), m.label && text(mx + (right ? -10 : 10), my + (low ? 16 : -14), m.label, { anchor: right ? "end" : "start" })); }),
      read && at != null && h("g", { key: "at", pointerEvents: "none" }, line(X(at), T, X(at), tall - B, "thin"), series.map((s, i) => { const v = value(s, at), py = Y(v); return Number.isFinite(v) && py >= T - 2 && py <= tall - B + 2 ? circle(X(at), py, 5, "dot", { key: i, style: { fill: s.hue ?? HUES[i] } }) : null; })),
      read && h("rect", { key: "hit", x: 0, y: 0, width: w, height: tall, fill: "transparent", onPointerMove: move, onPointerDown: move, onPointerLeave: () => setAt(null) }),
    ];
  };
  const named = series.filter((s) => s.label);
  return h("figure", { className: "ma-graph" },
    h(Stage, { label, height: equal ? (w) => Math.min(height * 1.5, Math.max(220, ((y1 - y0) / (x1 - x0)) * w)) : height, draw }),
    (read || named.length > 0) && h("figcaption", { className: "ma-legend" },
      at != null && h("span", null, `${xName ? `${xName} ` : ""}${fx(at)}`),
      named.length || at != null ? series.map((s, i) => (s.label || at != null) && h("span", { key: i }, series.length > 1 && h("i", { style: { background: s.hue ?? HUES[i] } }), s.label ? `${s.label} ` : "", at != null && h("b", null, fy(value(s, at))))) : h("span", null, "Point at the curve to read it.")));
}
export const graph = (props) => h(Graph, props);
