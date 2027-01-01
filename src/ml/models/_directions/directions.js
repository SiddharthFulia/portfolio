// What pca, kernel-pca and independent-components share: rows around their middle, directions of length 1 at right angles, sums that
// grow piece by piece, and the differential equation dw/dt = Cw − (wᵀCw)w, which all searches for a strongest direction follow.
import { axpy, dot, gram, norm } from '../../core/linalg.js';
import { apply, spread } from '../../core/data.js';
import { flowOf, say } from '../../core/fit.js';

export const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
/** 0.1234 → '12.3 %' */
export const percent = (v) => `${say(100 * v)} %`;
/** A name short enough for a sentence. */
export const short = (name) => (name.length > 30 ? `${name.slice(0, 29).trimEnd()}…` : name);
/** The two columns that the picture of the rows shows. In the corner of a small picture nothing ever happens: there the two points that differ most are taken. */
export function onShow({ X, n, d, show, data }) {
  if (!data?.picture || d < 3 || show[0] !== 0 || show[1] !== 1) return show;
  const { mean, scale } = spread(X, n, d), wide = Array.from({ length: d }, (_, j) => { let s = 0; for (let i = 0; i < n; i++) s += (X[i * d + j] - mean[j]) ** 2; return scale[j] ? s : 0; });
  return Array.from(wide.keys()).sort((p, q) => wide[q] - wide[p] || p - q).slice(0, 2).sort((p, q) => p - q);
}

/** Rows with their middle taken away, on request also brought to one scale: { Z, total, mean, scale }. total: the variance of all columns together. */
export function centre(X, n, d, on) {
  const S = spread(X, n, d);
  if (!on) S.scale.fill(1);
  const Z = apply(X, n, d, S);
  let total = dot(Z, Z) / n, far = 0;
  for (let j = 0; j < d; j++) far += (S.mean[j] / S.scale[j]) ** 2;
  if (!(total > 1e-28 * far)) { Z.fill(0); total = 0; }              // only rounding is left: all rows are equal
  return { Z, total, ...S };
}

/**
 * k rows of W, d long, made into directions of length 1 at right angles (Gram-Schmidt, twice), in place. A row without length gets the first
 * direction that is still free. sign: the greatest entry of each becomes positive, so that the same direction is always written the same way.
 */
export function straighten(W, k, d, sign = true) {
  for (let j = 0; j < k; j++) {
    const w = W.subarray(j * d, j * d + d);
    for (let free = -1, go = 0; go < 2; go++) {
      const before = norm(w);
      for (let l = 0; l < j; l++) { const v = W.subarray(l * d, l * d + d); axpy(-dot(v, w), v, w); }
      const length = norm(w);
      if (!(length > 1e-9 * before) || !(length > 1e-150)) { w.fill(0); w[++free] = 1; go = -1; continue; }
      for (let i = 0; i < d; i++) w[i] /= length;
    }
    if (!sign) continue;
    let best = 0;
    for (let i = 0; i < d; i++) if (Math.abs(w[i]) > Math.abs(best) * (1 + 1e-9)) best = w[i];
    if (best < 0) for (let i = 0; i < d; i++) w[i] = -w[i];
  }
  return W;
}

/** The places of n rows along k directions: Z·Wᵀ, n × k. */
export function project(W, k, d, Z, n) {
  const out = new Float64Array(n * k);
  for (let i = 0, p = 0; i < n; i++, p += d) for (let c = 0, q = 0; c < k; c++) { let s = 0; for (let j = 0; j < d; j++, q++) s += W[q] * Z[p + j]; out[i * k + c] = s; }
  return out;
}

/**
 * Sums over rows that come in parts of any size: add(X, n), then table(on) → { n, mean, scale, C, total } with the covariance C of the centred (and, with
 * on = true, scaled) columns. mean and scale at the start only have to be near the truth, they keep the sums small: table() takes out what is left.
 */
export function momentsOf(d, { mean, scale }, old = null) {
  const A = old ? Float64Array.from(old.A) : new Float64Array(d * d), sum = old ? Float64Array.from(old.sum) : new Float64Array(d);
  let n = old?.n ?? 0;
  return {
    get n() { return n; },
    add(X, rows) {
      const Z = apply(X.subarray(0, rows * d), rows, d, { mean, scale });
      axpy(1, gram(Z, rows, d), A);
      for (let i = 0, p = 0; i < rows; i++) for (let j = 0; j < d; j++, p++) sum[j] += Z[p];
      n += rows;
    },
    table(on) {
      const C = new Float64Array(d * d), real = new Float64Array(d), size = new Float64Array(d), m = n || 1;
      for (let a = 0; a < d; a++) { real[a] = mean[a] + (scale[a] * sum[a]) / m; for (let b = 0; b < d; b++) C[a * d + b] = A[a * d + b] / m - (sum[a] / m) * (sum[b] / m); }
      for (let a = 0; a < d; a++) { const s = scale[a] * Math.sqrt(Math.max(0, C[a * d + a])); size[a] = on ? (s > 1e-12 * Math.max(1, Math.abs(real[a])) ? s : 1) : 1; }
      let total = 0;
      for (let a = 0; a < d; a++) { for (let b = 0; b < d; b++) C[a * d + b] *= (scale[a] / size[a]) * (scale[b] / size[b]); total += C[a * d + a] = Math.max(0, C[a * d + a]); }
      return { n, mean: real, scale: size, C, total };
    },
    keep: () => ({ A: A.slice(), sum: sum.slice(), n }),
  };
}

/** Row numbers for pictures: one of each class first, as far as there are classes, then the first rows. */
export function pickRows(y, n, count, classes) {
  const out = [];
  if (y) for (let c = 0; c < classes && out.length < count; c++) for (let i = 0; i < n; i++) if (y[i] === c) { out.push(i); break; }
  for (let i = 0; i < n && out.length < count; i++) if (!out.includes(i)) out.push(i);
  return out;
}

/**
 * The flow dw/dt = Cw − (wᵀCw)w in the plane of the two strongest directions, as the `flow` view. values: the eigenvalues, start: the parts of the start
 * along all eigenvectors (length 1). The solution is known exactly: every part grows like exp(λt), and the whole is brought back to length 1.
 *   add([a, b]) a step of the run · view(whole) the picture, whole for the first time
 */
export function circleFlow(values, start, { title, axes }) {
  const l1 = Math.max(0, values[0] ?? 0), l2 = Math.max(0, values[1] ?? 0), box = [-1.25, 1.25], gap = Math.max(l1 - l2, 0.02 * l1) || 1, curve = [], trail = [];
  for (let s = 0; s <= 90; s++) {
    const t = (14 / gap) * (s / 90) ** 2;
    let size = 0;
    for (let j = 0; j < start.length; j++) size += (start[j] * Math.exp((Math.max(0, values[j]) - l1) * t)) ** 2;
    size = Math.sqrt(size) || 1;
    curve.push([start[0] / size, start.length > 1 ? (start[1] * Math.exp((l2 - l1) * t)) / size : 0]);
  }
  const circle = Array.from({ length: 73 }, (_, i) => [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)]);
  const inside = (v) => Math.min(1.25, Math.max(-1.25, v));
  return {
    add: ([a, b]) => { trail.push([inside(a), inside(b)]); },
    view: (whole = false) => ({
      ...(whole ? { title, x: box, y: box, axes, arrows: flowOf((a, b) => { const s = l1 * a * a + l2 * b * b; return [(l1 - s) * a, (l2 - s) * b]; }, { x: box, y: box }, 15, 15) } : {}),
      at: trail[trail.length - 1] ?? curve[0],
      paths: [{ points: circle, tone: 'quiet', label: 'length 1', dash: true }, { points: curve, tone: 'b', label: 'exact flow' }, ...(trail.length > 1 ? [{ points: trail.slice(), tone: 'main', label: 'the steps' }] : [])],
    }),
  };
}
