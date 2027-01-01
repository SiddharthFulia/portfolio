// The differential equation behind boosting: every row carries its own score, and all scores flow downhill at the same time. Two rows are
// picked, and the picture shows their two scores as a plane.
import { fitTo, flowOf } from '../../core/fit.js';

/** Solves dF/dt = slope(F) up to time T with Runge-Kutta steps that are as short as the speed asks for. Gives the points of two entries. */
function solve(slope, start, T, unit, [a, b]) {
  const n = start.length, z = Float64Array.from(start), k = [0, 1, 2, 3].map(() => new Float64Array(n)), q = new Float64Array(n), path = [[z[a], z[b]]];
  for (let t = 0, step = 0; t < T && step < 1500; step++) {
    slope(z, k[0]);
    let top = 0;
    for (const v of k[0]) top = Math.max(top, Math.abs(v));
    if (top < 1e-9 * unit) break;
    const dt = Math.min(T - t, 0.1, (0.08 * unit) / top);
    for (let s = 1; s < 4; s++) { const f = s === 3 ? dt : dt / 2; for (let i = 0; i < n; i++) q[i] = z[i] + f * k[s - 1][i]; slope(q, k[s]); }
    for (let i = 0; i < n; i++) z[i] += (dt / 6) * (k[0][i] + 2 * k[1][i] + 2 * k[2][i] + k[3][i]);
    t += dt;
    path.push([z[a], z[b]]);
  }
  return path;
}

// the row of this class (or end of the scale) that stands nearest to the middle of its like
function typical(X, n, d, is) {
  const mean = new Float64Array(d), size = new Float64Array(d), all = new Float64Array(d);
  let m = 0;
  for (let i = 0; i < n; i++) { for (let j = 0; j < d; j++) all[j] += X[i * d + j] / n; if (is(i)) { m++; for (let j = 0; j < d; j++) mean[j] += X[i * d + j]; } }
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) size[j] += (X[i * d + j] - all[j]) ** 2 / n;
  let best = -1, near = Infinity;
  for (let i = 0; i < n; i++) if (is(i)) { let s = 0; for (let j = 0; j < d; j++) s += size[j] > 0 ? (X[i * d + j] - mean[j] / m) ** 2 / size[j] : 0; if (s < near) { near = s; best = i; } }
  return best;
}

/**
 * The flow for two rows. loss: of loss.js. newton: each score is divided by its own curvature. T: the time all steps together last.
 * add(F) puts the scores after a round on the path, view(whole, F) gives the view.
 */
export function flowFor({ X, y, n, d, loss, start, newton, T, target, names, numbers }) {
  const K = loss.outs, two = loss.id === 'classes';
  let a, b, k = 0;
  if (two) { const count = new Map(); for (const v of y) count.set(v, (count.get(v) ?? 0) + 1); const [first, second] = [...count.keys()].sort((p, q) => p - q); k = K === 1 ? 0 : first ?? 0; const own = K === 1 ? 1 : k; a = typical(X, n, d, (i) => y[i] === own); b = typical(X, n, d, (i) => y[i] === (K === 1 ? 0 : second)); } else { a = 0; b = 0; for (let i = 1; i < n; i++) { if (y[i] > y[a]) a = i; if (y[i] < y[b]) b = i; } }
  if (a < 0) a = b < 0 ? 0 : b;
  if (b < 0 || b === a) b = n > 1 ? (a + 1) % n : a;
  // both rows with all their scores: z = [row a, score 0 … K−1, row b, score 0 … K−1]
  const yy = Float64Array.of(y[a], y[b]), F2 = new Float64Array(2 * K), g = new Float64Array(2 * K), h = new Float64Array(2 * K);
  const slope = (z, out) => {
    for (let c = 0; c < K; c++) { F2[2 * c] = z[c]; F2[2 * c + 1] = z[K + c]; }
    loss.slopes(yy, F2, 2, g, h);
    for (let c = 0; c < K; c++) for (let r = 0; r < 2; r++) { const q = 2 * c + r; out[r * K + c] = -(newton ? g[q] / Math.max(h[q], 1e-9) : g[q]); }
  };
  const begin = new Float64Array(2 * K);
  for (let c = 0; c < K; c++) begin[c] = begin[K + c] = start[c];
  const unit = two ? 1 : Math.max(1e-9, Math.abs(y[a] - start[0]), Math.abs(y[b] - start[0])), at = [k, K + k], time = Math.min(T, two ? 400 : 40);
  const curve = solve(slope, begin, time, unit, at), plain = newton && two ? solve((z, out) => { slope(z, out); for (let c = 0; c < K; c++) for (let r = 0; r < 2; r++) out[r * K + c] = -g[2 * c + r]; }, begin, time, unit, at) : null;
  const far = two ? 6 + Math.max(...start.map(Math.abs)) : unit * 1.25, clip = ([p, q]) => [Math.max(start[k] - far, Math.min(start[k] + far, p)), Math.max(start[k] - far, Math.min(start[k] + far, q))];
  const box = fitTo([curve.map(clip), two ? [[start[k] + 2, start[k] - 2]] : [[y[a], y[b]]]], { air: 0.14 }), x = [box.x0, box.x1], yr = [box.y0, box.y1], inside = ([p, q]) => [Math.min(x[1], Math.max(x[0], p)), Math.min(yr[1], Math.max(yr[0], q))];
  const seen = (list) => { const end = list.findIndex(([p, q]) => p < x[0] || p > x[1] || q < yr[0] || q > yr[1]); return end < 0 ? list : list.slice(0, Math.max(2, end)); };
  const path = [[start[k], start[k]]], what = two ? `score of ${names[K === 1 ? 1 : k]}` : target;
  const thinned = (list) => (list.length <= 160 ? list : list.filter((_, i) => i % Math.ceil(list.length / 160) === 0 || i === list.length - 1));
  return {
    a, b, k,
    add(F) { path.push(inside([F[k * n + a], F[k * n + b]])); },
    view(whole, F = null) {
      const now = Float64Array.from(begin), out = new Float64Array(2 * K);
      if (F) for (let c = 0; c < K; c++) { now[c] = F[c * n + a]; now[K + c] = F[c * n + b]; }
      const arrows = whole || K > 1 ? flowOf((p, q) => { now[at[0]] = p; now[at[1]] = q; slope(now, out); return [out[at[0]], out[at[1]]]; }, { x, y: yr }, 15, 11) : null;
      const paths = [{ points: thinned(seen(curve)), tone: 'b', label: newton ? 'Newton flow' : 'gradient flow', dash: true }];
      if (plain) paths.push({ points: thinned(seen(plain)), tone: 'quiet', label: 'gradient flow', dash: true });
      paths.push({ points: path.slice(), tone: 'main', label: 'the trees' });
      return { ...(whole ? { title: 'Scores of two rows', x, y: yr, axes: two ? { x: `${what}, a row of ${names[y[a]]}`, y: `${what}, a row of ${names[y[b]]}` } : { x: `${what} of row ${numbers[a] + 1}`, y: `${what} of row ${numbers[b] + 1}` } } : {}), ...(arrows ? { arrows } : {}), at: path[path.length - 1], paths };
    },
  };
}
