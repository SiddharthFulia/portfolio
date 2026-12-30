// Easing curves as plain functions: how far (0 to 1) after which part of the time (0 to 1).
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d + 0;

export const css = (p) => `cubic-bezier(${p.map((v) => round(v, 3)).join(", ")})`;

/** The curve of cubic-bezier(x1, y1, x2, y2), solved for time as a browser does. */
export function bezierAt([x1, y1, x2, y2]) {
  const at = (a, b, t) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 40; i++) { const v = at(x1, x2, t); if (Math.abs(v - x) < 1e-7) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return at(y1, y2, t);
  };
}

/** A damped spring from 0 to 1, let go at rest: at(seconds), the time until it rests, how far it overshoots. */
export function spring({ stiffness, damping, mass = 1 }) {
  const w = Math.sqrt(stiffness / mass), z = damping / (2 * Math.sqrt(stiffness * mass));
  let at;
  if (z < 0.9999) { const d = w * Math.sqrt(1 - z * z); at = (t) => 1 - Math.exp(-z * w * t) * (Math.cos(d * t) + ((z * w) / d) * Math.sin(d * t)); }
  else if (z < 1.0001) at = (t) => 1 - Math.exp(-w * t) * (1 + w * t);
  else { const q = Math.sqrt(z * z - 1), a = -w * (z - q), b = -w * (z + q); at = (t) => 1 - (b * Math.exp(a * t) - a * Math.exp(b * t)) / (b - a); }
  // at rest when it stays within half a percent of the end
  let s = 0;
  const step = 1 / 500;
  for (let t = 0; t < 30; t += step) if (Math.abs(at(t) - 1) > 0.005) s = t;
  const ms = Math.max(50, Math.ceil(((s + step) * 1000) / 10) * 10);
  return { at, ms, ratio: z, over: z < 1 ? Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) : 0 };
}

/** The spring as linear(): as few points as keep it within half a percent. */
export function linearOf({ at, ms }, tolerance = 0.004) {
  const n = 400, all = Array.from({ length: n + 1 }, (_, i) => [i / n, i === n ? 1 : at((i / n) * (ms / 1000))]), keep = [0, n];
  const split = (a, b) => {
    let worst = tolerance, k = -1;
    for (let i = a + 1; i < b; i++) { const [x0, y0] = all[a], [x1, y1] = all[b], [x, y] = all[i], off = Math.abs(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) - y); if (off > worst) { worst = off; k = i; } }
    if (k > 0) { keep.push(k); split(a, k); split(k, b); }
  };
  split(0, n);
  return `linear(${keep.sort((a, b) => a - b).map((i) => (i === 0 ? "0" : i === n ? "1" : `${round(all[i][1])} ${round(all[i][0] * 100, 1)}%`)).join(", ")})`;
}
