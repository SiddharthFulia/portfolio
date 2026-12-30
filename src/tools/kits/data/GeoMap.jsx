// A map without tiles: the outlines of the countries, a grid of degrees, and
// what the visitor opened on top. Drag, pinch, + and -, or the arrow keys.
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Maximize, Minus, Plus } from "lucide-react";
import { Button } from "../../../components/ui";
import "./data.css";

const RAD = Math.PI / 180;
const X = (lng) => lng / 360 + 0.5, Y = (lat) => { const s = Math.sin(Math.max(-85, Math.min(85, lat)) * RAD); return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI); };
const LAT = (y) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / RAD), LNG = (x) => (x - 0.5) * 360;
const flat = (line) => { const out = new Float64Array(line.length * 2); line.forEach(([a, b], i) => { out[i * 2] = X(a); out[i * 2 + 1] = Y(b); }); return out; };

let land = null;
/** Outlines of the countries from this site itself. */
const loadLand = () => (land ??= fetch("/media/earth/countries.json").then((r) => r.json()).then((all) => Object.values(all).flatMap(([scale, ...rings]) => rings.map((r) => { let u = 0, v = 0; const out = new Float64Array(r.length); for (let i = 0; i < r.length; i += 2) { u += r[i]; v += r[i + 1]; out[i] = X(u / scale); out[i + 1] = Y(v / scale); } return out; }))).catch(() => { land = null; return []; }));

const STEPS = [30, 15, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005];
const degrees = (v, [a, b], step) => { const d = Math.max(0, Math.ceil(-Math.log10(step) - 1e-9)); return `${Math.abs(v).toFixed(d)}°${Math.abs(v) < 1e-9 ? "" : v > 0 ? ` ${a}` : ` ${b}`}`; };

export default function GeoMap({ shapes, box, picked = null, onPick, marker = null, handle, label }) {
  const frame = useRef(null), canvas = useRef(null), view = useRef(null), [outlines, setOutlines] = useState(null);
  const ready = useMemo(() => shapes.map((s) => ({ points: flat(s.points ?? []), lines: (s.lines ?? []).map(flat), areas: (s.areas ?? []).map((a) => a.map(flat)), tone: s.tone ?? (s.areas?.length ? 3 : s.lines?.length ? 1 : 2), names: s.names })), [shapes]);
  useEffect(() => { let here = true; loadLand().then((l) => here && setOutlines(l)); return () => { here = false; }; }, []);

  const draw = useCallback(() => {
    const c = canvas.current, v = view.current;
    if (!c || !v) return;
    const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), g = c.getContext("2d");
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const css = getComputedStyle(c), col = (n) => css.getPropertyValue(n).trim();
    const px = (x) => (x - v.x) * v.k + w / 2, py = (y) => (y - v.y) * v.k + h / 2;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const path = (r, close) => { let lx = NaN, ly = NaN; for (let i = 0; i < r.length; i += 2) { const x = px(r[i]), y = py(r[i + 1]); if (i === 0) g.moveTo(x, y); else if (i === r.length - 2 || Math.abs(x - lx) + Math.abs(y - ly) > 0.7) g.lineTo(x, y); else continue; lx = x; ly = y; } if (close) g.closePath(); };
    if (outlines) { g.beginPath(); for (const r of outlines) path(r, true); g.fillStyle = col("--map-land"); g.fill("evenodd"); g.strokeStyle = col("--map-border"); g.lineWidth = 1; g.stroke(); }
    // the grid: about five lines across
    const perDegree = v.k / 360, step = [...STEPS].reverse().find((s) => s * perDegree > w / 7) ?? 30;
    g.strokeStyle = col("--map-grid"); g.fillStyle = col("--text-2"); g.font = "12px system-ui, sans-serif"; g.lineWidth = 1; g.beginPath();
    const names = [];
    for (let d = Math.ceil(LNG(v.x - w / 2 / v.k) / step) * step; X(d) < v.x + w / 2 / v.k; d += step) { const x = px(X(d)); g.moveTo(x, 0); g.lineTo(x, h); if (Math.abs(d) <= 180.0001) names.push([degrees(d, ["E", "W"], step), x + 4, h - 8]); }
    for (let d = Math.ceil(LAT(v.y + h / 2 / v.k) / step) * step; d <= LAT(v.y - h / 2 / v.k); d += step) { const y = py(Y(d)); g.moveTo(0, y); g.lineTo(w, y); if (y > 170) names.push([degrees(d, ["N", "S"], step), 8, y - 5]); }
    g.stroke();
    const one = (s, on) => {
      const tone = col(`--dt-${s.tone}`);
      g.lineJoin = g.lineCap = "round";
      if (s.areas.length) { g.beginPath(); for (const a of s.areas) for (const r of a) path(r, true); g.globalAlpha = on ? 0.5 : 0.28; g.fillStyle = tone; g.fill("evenodd"); g.globalAlpha = 1; g.strokeStyle = tone; g.lineWidth = on ? 3.5 : 1.8; g.stroke(); }
      if (s.lines.length) { g.beginPath(); for (const l of s.lines) path(l); if (on) { g.strokeStyle = col("--text-1"); g.lineWidth = 7; g.stroke(); } g.strokeStyle = tone; g.lineWidth = 3.2; g.stroke(); }
      for (let i = 0; i < s.points.length; i += 2) { const x = px(s.points[i]), y = py(s.points[i + 1]); if (x < -12 || y < -12 || x > w + 12 || y > h + 12) continue; g.beginPath(); g.arc(x, y, on ? 9 : ready.length > 3000 ? 3 : 6, 0, 7); g.fillStyle = tone; g.fill(); g.strokeStyle = col("--surface-1"); g.lineWidth = 2; g.stroke(); }
    };
    ready.forEach((s, i) => i !== picked && s.areas.length && one(s)); ready.forEach((s, i) => i !== picked && !s.areas.length && one(s));
    if (picked !== null && ready[picked]) one(ready[picked], true);
    // names, as long as they do not lie on each other
    const taken = [];
    g.font = "600 13px system-ui, sans-serif"; g.lineWidth = 4; g.strokeStyle = col("--map-land"); g.fillStyle = col("--text-1");
    if (ready.length < 400) for (const s of ready) s.names?.forEach((n, i) => { if (!n) return; const t = n.length > 28 ? `${n.slice(0, 27)}…` : n, at = px(s.points[i * 2]), y = py(s.points[i * 2 + 1]) + 4.5, long = g.measureText(t).width, x = at + 12 + long > w - 4 ? at - 12 - long : at + 12; if (at < 0 || y < 0 || at > w || y > h || taken.some(([a, b, c]) => x < a + c + 6 && a < x + long + 6 && Math.abs(b - y) < 17)) return; taken.push([x, y, long]); g.strokeText(t, x, y); g.fillText(t, x, y); });
    g.font = "12px system-ui, sans-serif";
    if (marker) { const x = px(X(marker[0])), y = py(Y(marker[1])); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = col("--text-1"); g.fill(); g.strokeStyle = col("--surface-1"); g.lineWidth = 3; g.stroke(); }
    g.lineWidth = 4; g.strokeStyle = col("--map-sea"); g.fillStyle = col("--text-2");
    for (const [t, x, y] of names) { g.strokeText(t, x, y); g.fillText(t, x, y); }
    // how long 100 pixels are here
    const perPx = (40075016.7 * Math.cos(LAT(v.y) * RAD)) / v.k, ten = 10 ** Math.floor(Math.log10(perPx * 130)), m = [5, 2, 1].map((n) => n * ten).find((n) => n / perPx <= 130), long = m / perPx, text = m >= 1000 ? `${m / 1000} km` : m >= 1 ? `${m} m` : `${m * 100} cm`;
    g.strokeStyle = col("--text-1"); g.lineWidth = 2; g.beginPath(); g.moveTo(w - 16 - long, 14); g.lineTo(w - 16 - long, 20); g.lineTo(w - 16, 20); g.lineTo(w - 16, 14); g.stroke();
    g.textAlign = "right"; g.lineWidth = 4; g.strokeStyle = col("--map-sea"); g.fillStyle = col("--text-1"); g.strokeText(text, w - 16, 36); g.fillText(text, w - 16, 36); g.textAlign = "left";
  }, [ready, outlines, picked, marker]);
  const later = useRef(0);
  const redraw = useRef(draw);
  redraw.current = draw;
  const ask = useCallback(() => { cancelAnimationFrame(later.current); later.current = requestAnimationFrame(() => redraw.current()); }, []);
  const fit = useCallback((b = box) => {
    const c = canvas.current, x = [X(b[0]), X(b[2])], y = [Y(b[3]), Y(b[1])];
    const k = Math.min((c.clientWidth - 70) / Math.max(x[1] - x[0], 1e-9), (c.clientHeight - 80) / Math.max(y[1] - y[0], 1e-9));
    view.current = { x: (x[0] + x[1]) / 2, y: (y[0] + y[1]) / 2, k: Math.min(Math.max(k, 300), 3e7) }; ask();
  }, [box, ask]);
  useEffect(() => { fit(); }, [fit]);
  useEffect(() => { ask(); }, [draw, ask]);
  useImperativeHandle(handle, () => ({ fit }), [fit]);
  useEffect(() => {
    const size = new ResizeObserver(ask), theme = new MutationObserver(() => setTimeout(ask, 60));
    size.observe(canvas.current); theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
    return () => { size.disconnect(); theme.disconnect(); cancelAnimationFrame(later.current); };
  }, [ask]);

  const zoom = useCallback((by, at) => { const v = view.current, c = canvas.current, [ax, ay] = at ?? [c.clientWidth / 2, c.clientHeight / 2], k = Math.min(1e9, Math.max(200, v.k * by)), dx = ax - c.clientWidth / 2, dy = ay - c.clientHeight / 2; view.current = { x: v.x + dx / v.k - dx / k, y: Math.min(1, Math.max(0, v.y + dy / v.k - dy / k)), k }; ask(); }, [ask]);
  // the wheel turns the page, unless the map was touched before or Ctrl is held
  useEffect(() => {
    const c = canvas.current, wheel = (e) => { if (!e.ctrlKey && document.activeElement !== c) return; e.preventDefault(); const r = c.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), [e.clientX - r.left, e.clientY - r.top]); };
    c.addEventListener("wheel", wheel, { passive: false });
    return () => c.removeEventListener("wheel", wheel);
  }, [zoom]);
  const hit = (mx, my) => {
    const v = view.current, c = canvas.current, x = v.x + (mx - c.clientWidth / 2) / v.k, y = v.y + (my - c.clientHeight / 2) / v.k, near = 14 / v.k;
    let best = null, d = near * near;
    ready.forEach((s, i) => { for (let k = 0; k < s.points.length; k += 2) { const q = (s.points[k] - x) ** 2 + (s.points[k + 1] - y) ** 2; if (q < d) { d = q; best = i; } } });
    if (best !== null) return best;
    ready.forEach((s, i) => { for (const l of s.lines) for (let k = 2; k < l.length; k += 2) { const ax = l[k - 2], ay = l[k - 1], bx = l[k] - ax, by = l[k + 1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))), q = (ax + t * bx - x) ** 2 + (ay + t * by - y) ** 2; if (q < d) { d = q; best = i; } } });
    if (best !== null) return best;
    const inside = (r) => { let odd = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if (r[i + 1] > y !== r[j + 1] > y && x < ((r[j] - r[i]) * (y - r[i + 1])) / (r[j + 1] - r[i + 1]) + r[i]) odd = !odd; return odd; };
    for (let i = ready.length - 1; i >= 0; i--) if (ready[i].areas.some((a) => a.reduce((n, r) => n + inside(r), 0) % 2)) return i;
    return null;
  };
  const down = useRef(new Map()), moved = useRef(0);
  const spot = (e) => { const r = canvas.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const press = (e) => { canvas.current.setPointerCapture(e.pointerId); if (!down.current.size) moved.current = 0; down.current.set(e.pointerId, spot(e)); };
  const drag = (e) => {
    const was = down.current.get(e.pointerId);
    if (!was) return;
    const now = spot(e), all = [...down.current.entries()];
    if (all.length === 1) { const v = view.current; moved.current += Math.abs(now[0] - was[0]) + Math.abs(now[1] - was[1]); view.current = { ...v, x: v.x - (now[0] - was[0]) / v.k, y: Math.min(1, Math.max(0, v.y - (now[1] - was[1]) / v.k)) }; ask(); } else { const other = all.find(([id]) => id !== e.pointerId)[1]; moved.current += 99; const a = Math.hypot(was[0] - other[0], was[1] - other[1]), b = Math.hypot(now[0] - other[0], now[1] - other[1]); if (a > 5) zoom(b / a, [(now[0] + other[0]) / 2, (now[1] + other[1]) / 2]); }
    down.current.set(e.pointerId, now);
  };
  const lift = (e) => { const at = down.current.get(e.pointerId); if (down.current.delete(e.pointerId) && e.type === "pointerup" && moved.current < 6 && onPick) onPick(hit(...at)); };
  const keys = (e) => { const v = view.current, m = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[e.key]; if (m) view.current = { ...v, x: v.x + m[0] / v.k, y: v.y + m[1] / v.k }; else if (e.key === "+" || e.key === "=") zoom(1.6); else if (e.key === "-") zoom(1 / 1.6); else if (e.key === "0") fit(); else return; e.preventDefault(); ask(); };
  return (
    <div ref={frame} className="dt-map">
      <canvas ref={canvas} tabIndex={0} role="application" aria-label={`${label}. Move with the arrow keys, + and - for closer and further away, 0 for all of it.`} onKeyDown={keys} onPointerDown={press} onPointerMove={drag} onPointerUp={lift} onPointerCancel={lift} />
      <span className="dt-map-tools">
        <Button variant="secondary" onClick={() => zoom(1.6)} aria-label="Closer" icon={<Plus size={18} aria-hidden />} />
        <Button variant="secondary" onClick={() => zoom(1 / 1.6)} aria-label="Further away" icon={<Minus size={18} aria-hidden />} />
        <Button variant="secondary" onClick={() => fit()} aria-label="Show all of it" icon={<Maximize size={17} aria-hidden />} />
      </span>
    </div>
  );
}
