// What is kept of a trained map: the places of all rows, and the rows themselves as far as there is room, to place other rows beside them.
import { reach } from './reach.js';
import { finder, judgeMap, keepRows, shortOf } from './numbers.js';

/** The state of a map. map: n × 2. mean, scale: how the columns were brought to one scale. more: plain numbers of the model. */
export function pack({ X, n, d }, map, { mean, scale }, more = {}) {
  const { rows, kept } = keepRows(X, n, d);
  return wake({ k: 2, n, d, map: Float64Array.from(map), rows, kept: kept.length === n ? null : kept, mean, scale, more });
}
function wake(state) {
  const { rows, d, mean, scale } = state, m = rows.length / d, Z = new Float64Array(m * d);
  for (let i = 0; i < m; i++) for (let j = 0; j < d; j++) Z[i * d + j] = (rows[i * d + j] - mean[j]) / scale[j];
  let find = null;
  return { ...state, m, Z, find: (X, p) => (find ??= finder(rows, m, d))(X, p) };
}

/**
 * The places of any rows, n × 2. A row the map knows gets its own place. Another one gets the mean of the places of its nearest known rows,
 * with the shares they have for it at a perplexity of 5 (fewer when there are few rows).
 */
export function space(state, X, n) {
  const { d, m, Z, map, kept, mean, scale, find } = state, out = new Float64Array(2 * n), K = Math.min(m, 15), at = new Int32Array(K), far = new Float64Array(K), p = new Float64Array(K), z = new Float64Array(d);
  for (let i = 0; i < n; i++) {
    const same = find(X, i * d);
    if (same >= 0) { const r = kept ? kept[same] : same; out[2 * i] = map[2 * r]; out[2 * i + 1] = map[2 * r + 1]; continue; }
    for (let j = 0; j < d; j++) z[j] = (X[i * d + j] - mean[j]) / scale[j];
    far.fill(Infinity);
    for (let r = 0; r < m; r++) {
      let s = 0;
      for (let j = 0, o = r * d; j < d; j++) { const v = z[j] - Z[o + j]; s += v * v; if (s >= far[K - 1]) break; }
      if (!(s < far[K - 1])) continue;
      let q = K - 1;
      while (q > 0 && far[q - 1] > s) { far[q] = far[q - 1]; at[q] = at[q - 1]; q--; }
      far[q] = s; at[q] = r;
    }
    if (!(far[K - 1] < Infinity)) { at[0] = 0; p.fill(0); p[0] = 1; } else reach(far, 0, K, Math.min(5, Math.max(1.5, K / 3)), p);
    for (let q = 0; q < K; q++) { const r = kept ? kept[at[q]] : at[q]; out[2 * i] += p[q] * map[2 * r]; out[2 * i + 1] += p[q] * map[2 * r + 1]; }
  }
  return out;
}
/** The place along the first direction of the map: one number for each row. */
export const predict = (state, X, n) => { const s = space(state, X, n), out = new Float64Array(n); for (let i = 0; i < n; i++) out[i] = s[2 * i]; return out; };

/** Is row i of X row i of the map? A row may have equal ones before it. With only some rows kept the number of rows has to do. */
const same = ({ rows, kept, d }, X, i) => { if (kept) return true; for (let j = 0; j < d; j++) if (rows[i * d + j] !== Math.fround(X[i * d + j])) return false; return true; };
/** Scores of a map on rows: of the map itself when they are the rows it was made from. */
export function judge(state, X, n) {
  if (n < 5) return {};
  const { d, mean, scale, more } = state, Z = new Float64Array(n * d);
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) Z[i * d + j] = (X[i * d + j] - mean[j]) / scale[j];
  return { ...judgeMap(Z, n, d, n === state.n && same(state, X, 0) && same(state, X, n - 1) ? state.map : space(state, X, n)), ...(more.kl === undefined ? {} : { kl: more.kl }) };
}

const two = (A, n, d) => Array.from({ length: n }, (_, i) => Array.from(A.subarray(i * d, i * d + d)));
export const save = ({ map, rows, kept, m, n, d, mean, scale, more }) => ({ map: two(map, n, 2), rows: two(rows, m, d).map((r) => r.map(shortOf)), ...(kept ? { kept: Array.from(kept) } : {}), mean: Array.from(mean), scale: Array.from(scale), ...more });
export function load({ map, rows, kept, mean, scale, ...more }) {
  return wake({ k: 2, n: map.length, d: mean.length, map: Float64Array.from(map.flat()), rows: Float32Array.from(rows.flat()), kept: kept ? Int32Array.from(kept) : null, mean: Float64Array.from(mean), scale: Float64Array.from(scale), more });
}
