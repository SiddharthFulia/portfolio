// What a curve does inside a window: where it crosses the axis, turns, or meets
// another one. Found by looking closely between samples, so these are numbers.
import { names, parse, run } from "./expr.js";
import { problem, show } from "./say.js";

/** "y = 2x + 1" -> a function of x that gives NaN where there is no value */
export function curve(text) {
  const t = String(text).replace(/^\s*(?:y|f\s*\(\s*x\s*\))\s*=\s*/i, "");
  if (!t.trim()) problem("Write a function of x, for example x² - 2.");
  const tree = parse(t), other = names(tree).find((n) => n !== "x");
  if (other) problem(`Only x can change here. What is “${other}”?`);
  const f = (x) => { const y = run(tree, { x }); return Number.isFinite(y) ? y : NaN; };
  f(0.5);
  return f;
}
const STEPS = 900;
function bisect(f, a, b) {
  let fa = f(a);
  for (let i = 0; i < 80; i++) { const m = (a + b) / 2, fm = f(m); if (fm === 0) return m; if (!Number.isFinite(fm)) return NaN; if (Math.sign(fm) === Math.sign(fa)) { a = m; fa = fm; } else b = m; }
  return (a + b) / 2;
}
const tidy = (x, size) => { const r = Number(x.toPrecision(9)); return Math.abs(r) < size * 1e-9 ? 0 : Math.abs(r - Math.round(r * 1000) / 1000) < size * 1e-9 ? Math.round(r * 1000) / 1000 : r; };
/** Where f is zero between a and b, with no pole taken for a zero. */
export function zeros(f, a, b) {
  // an odd number of steps off the grid, so that a zero in the middle is not hit by chance alone
  const out = [], w = b - a, h = w / STEPS, put = (x) => { if (Number.isFinite(x) && x >= a - h * 1e-6 && x <= b + h * 1e-6 && !out.some((o) => Math.abs(o - x) < h * 0.01)) out.push(tidy(x, w)); };
  let x0 = a, y0 = f(a), flat = 0;
  for (let i = 1; i <= STEPS; i++) {
    const x1 = a + i * h, y1 = f(x1);
    if (y1 === 0 && y0 === 0) flat++;
    if (y0 === 0) put(x0);
    if (Number.isFinite(y0) && Number.isFinite(y1) && y0 * y1 < 0) { const x = bisect(f, x0, x1); if (Number.isFinite(x) && Math.abs(f(x)) <= Math.min(Math.abs(y0), Math.abs(y1)) * 1.0001) put(x); }
    x0 = x1; y0 = y1;
  }
  if (y0 === 0) put(b);
  if (flat > 5) return [];
  // touching without crossing: x² or |x|
  for (const t of turns(f, a, b)) if (Math.abs(t.y) < 1e-9 * Math.max(1, Math.abs(f(t.x + h * 20)) || 0)) put(t.x);
  return out.sort((p, q) => p - q);
}
/** Highest and lowest points between a and b: [{ x, y, top }] */
export function turns(f, a, b) {
  const out = [], w = b - a, h = w / STEPS, y = Array.from({ length: STEPS + 1 }, (_, i) => f(a + i * h));
  for (let i = 1; i < STEPS; i++) {
    const [p, q, r] = [y[i - 1], y[i], y[i + 1]];
    if (![p, q, r].every(Number.isFinite)) continue;
    // two equal samples may be the top of a hill, a longer flat piece is a step
    const o = y[i - 2], top = q > r && (q > p || (q === p && o < p)), low = q < r && (q < p || (q === p && o > p));
    if (!top && !low) continue;
    let lo = a + (i - 1) * h - (q === p ? h : 0), hi = a + (i + 1) * h; const s = top ? 1 : -1, g = (Math.sqrt(5) - 1) / 2;
    for (let k = 0; k < 70; k++) { const c = hi - g * (hi - lo), d = lo + g * (hi - lo); if (s * f(c) >= s * f(d)) hi = d; else lo = c; }
    const x = (lo + hi) / 2, v = f(x);
    // near a pole the curve only looks as if it turned
    if (!Number.isFinite(v) || Math.abs(v - q) > 60 * (Math.abs(q - p) + Math.abs(q - r)) + 1e-12) continue;
    const X = Number(x.toPrecision(7)), near = Math.abs(X - Math.round(X * 1000) / 1000) < w * 2e-7 ? Math.round(X * 1000) / 1000 : X;
    out.push({ x: Math.abs(near) < w * 1e-7 ? 0 : near, y: Math.abs(v) < 1e-12 ? 0 : v, top });
  }
  return out;
}
/** 1.5707963 is π/2 to anyone who draws a sine. */
export function place(v) {
  for (const n of [1, 2, 3, 4, 6]) { const k = (v * n) / Math.PI; if (Math.abs(k) > 0.5 && Math.abs(k) < 60 && Math.abs(k - Math.round(k)) < 2e-6) { const m = Math.round(k); return `${m === 1 ? "" : m === -1 ? "-" : m}π${n > 1 ? `/${n}` : ""}`; } }
  return show(v, 5);
}
