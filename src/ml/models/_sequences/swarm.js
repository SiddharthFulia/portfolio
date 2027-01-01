// The layers of a transformer as time: the words of a sentence are particles on a sphere that pull each other (Geshkovski and others, 2023).
//   dxᵢ/dt = Pᵢ( Σⱼ softmaxⱼ(β⟨xᵢ, xⱼ⟩) xⱼ ),   Pᵢ(v) = v − ⟨v, xᵢ⟩ xᵢ
import { rk4 } from '../../core/fit.js';

/** All n points with d numbers made as long as 1. */
export function onSphere(P, n, d) {
  const x = Float64Array.from(P);
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < d; j++) s += x[i * d + j] ** 2; s = Math.sqrt(s) || 1; for (let j = 0; j < d; j++) x[i * d + j] /= s; }
  return x;
}
/** The velocities of all points: out = dx/dt. */
export function pull(x, n, d, beta, out) {
  const a = new Float64Array(n), v = new Float64Array(d);
  for (let i = 0; i < n; i++) {
    let high = -Infinity, all = 0, along = 0;
    for (let j = 0; j < n; j++) { let s = 0; for (let q = 0; q < d; q++) s += x[i * d + q] * x[j * d + q]; a[j] = beta * s; if (a[j] > high) high = a[j]; }
    for (let j = 0; j < n; j++) { a[j] = Math.exp(a[j] - high); all += a[j]; }
    v.fill(0);
    for (let j = 0; j < n; j++) for (let q = 0, w = a[j] / all; q < d; q++) v[q] += w * x[j * d + q];
    for (let q = 0; q < d; q++) along += v[q] * x[i * d + q];
    for (let q = 0; q < d; q++) out[i * d + q] = v[q] - along * x[i * d + q];
  }
  return out;
}
/** The points at the given times, from x at time 0. */
export function travel(x, n, d, beta, times, steps = 8) {
  let now = Float64Array.from(x), t = 0;
  return times.map((to) => {
    if (to > t) { const list = rk4((p, _, out) => { pull(p, n, d, beta, out); }, now, to - t, Math.max(1, Math.ceil(steps * (to - t)))); now = onSphere(list.at(-1), n, d); t = to; }
    return now;
  });
}
/** Groups of points that stand close together: every point belongs to the first one whose cosine with it is above `near`. */
export function groupsOf(x, n, d, near = 0.99) {
  const of = new Int32Array(n).fill(-1);
  let k = 0;
  for (let i = 0; i < n; i++) {
    if (of[i] >= 0) continue;
    of[i] = k;
    for (let j = i + 1; j < n; j++) { if (of[j] >= 0) continue; let s = 0; for (let q = 0; q < d; q++) s += x[i * d + q] * x[j * d + q]; if (s > near) of[j] = k; }
    k++;
  }
  return { of, k };
}
