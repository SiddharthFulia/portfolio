// What the autoencoder and the variational autoencoder share: bringing rows to one scale, the map of a narrow middle layer,
// and the pictures of rows, rebuilt rows and rows that were made from a place on the map.
import { spread } from '../../core/data.js';
import { eigSym, gram, svd } from '../../core/linalg.js';
import { say, someRows } from '../../core/fit.js';

export const percent = (v) => `${say(100 * v)} %`;
/** The class of a row behind its number. A class that is a number itself gets the word, or “row 3 (3)” would say nothing. */
export const kindOf = (name) => (/^[\d.,−-]+$/.test(name) ? `class ${name}` : short(name));
export const short = (text, most = 16) => (text.length > most ? `${text.slice(0, most - 1)}…` : text);

/**
 * Every column with mean 0. each: every column gets deviation 1. one: all columns are divided by the same number, as the points of a
 * picture should be. auto: one for pictures, each for tables. total: the mean squared length of a row after that, the whole variation.
 */
export function scaleOf(X, n, d, how, data) {
  const { mean, scale } = spread(X, n, d), one = how === 'one' || (how === 'auto' && !!data?.picture), square = new Float64Array(d);
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) square[j] += (X[p] - mean[j]) ** 2;
  const all = square.reduce((a, b) => a + b, 0) / n;
  if (one) scale.fill(all > 1e-24 * (1 + mean.reduce((a, v) => a + v * v, 0)) ? Math.sqrt(all / d) : 1);
  let total = 0;
  for (let j = 0; j < d; j++) total += square[j] / n / (scale[j] * scale[j]);
  return { mean, scale, total: total > 1e-9 ? total : 1 };
}

/** The same from what is known of a whole file: stats = { mean, scale, min, max } of its columns. */
export function scaleFrom({ mean, scale, min, max }, how, picture = false) {
  const d = mean.length, one = how === 'one' || (how === 'auto' && !!picture), square = Float64Array.from(scale, (v, j) => (max[j] > min[j] ? v * v : 0)), all = square.reduce((a, b) => a + b, 0) / d, by = Float64Array.from(scale, (v) => (one ? (all > 0 ? Math.sqrt(all) : 1) : v));
  let total = 0;
  for (let j = 0; j < d; j++) total += square[j] / (by[j] * by[j]);
  return { mean: Float64Array.from(mean), scale: by, total: total > 1e-9 ? total : 1 };
}

/** The directions in which rows spread most, from S = mean xᵀx: { values, vectors, lost }, lost[q] = the share of the variation that q directions leave out. */
export function spectrumOf(S, d) {
  const { values, vectors } = eigSym(S, d), all = values.reduce((a, v) => a + Math.max(0, v), 0), lost = [1];
  for (let j = 0, left = all; j < d; j++) { left -= Math.max(0, values[j]); lost.push(all > 0 && j < d - 1 ? Math.max(0, left / all) : 0); }
  return { values, vectors, lost };
}
export function directions(Z, n, d) {
  const S = gram(Z, n, d);
  for (let i = 0; i < S.length; i++) S[i] /= n;
  return spectrumOf(S, d);
}

/* ── The map: where the rows lie in the middle layer, in two directions ── */
/** codes: n × k. Up to two numbers are shown as they are; more are seen along the two directions in which they spread most. old: the map before, so that nothing flips over. */
export function mapOf(codes, n, k, old = null) {
  const mean = new Float64Array(k), dirs = new Float64Array(2 * k);
  if (k <= 2) { dirs[0] = 1; if (k === 2) dirs[3] = 1; } else {
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) mean[j] += codes[i * k + j] / n;
    const C = new Float64Array(n * k);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) C[i * k + j] = codes[i * k + j] - mean[j];
    dirs.set(eigSym(gram(C, n, k), k).vectors.subarray(0, 2 * k));
    if (old) {                                           // the turn that brings the new directions nearest to the old ones
      const M = new Float64Array(4), turned = new Float64Array(2 * k);
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let j = 0; j < k; j++) M[a * 2 + b] += old.dirs[a * k + j] * dirs[b * k + j];
      const { U, Vt } = svd(M, 2, 2);
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const r = U[a * 2] * Vt[b] + U[a * 2 + 1] * Vt[2 + b]; for (let j = 0; j < k; j++) turned[a * k + j] += r * dirs[b * k + j]; }
      dirs.set(turned);
    }
  }
  const map = { k, mean, dirs }, { x, y } = placesOf(map, codes, n), a = ends(x), b = k > 1 ? ends(y) : [-1, 1];
  return Object.assign(map, { x: a, y: b });
}
// from the 1st to the 99th of a hundred rows, with some air: a single row far away does not make the map small
function ends(v) {
  const s = Float64Array.from(v).sort(), low = s[Math.floor(0.01 * (s.length - 1))], high = s[Math.ceil(0.99 * (s.length - 1))], air = 0.12 * (high - low);
  return high - low > 1e-9 * (1 + Math.abs(high)) ? [low - air, high + air] : [low - 1, high + 1];
}
/** Where rows lie on the map: { x, y }. */
export function placesOf({ k, mean, dirs }, codes, n) {
  const x = new Float32Array(n), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { let a = 0, b = 0; for (let j = 0; j < k; j++) { const v = codes[i * k + j] - mean[j]; a += v * dirs[j]; b += v * dirs[k + j]; } x[i] = a; y[i] = b; }
  return { x, y };
}
/** The numbers of the middle layer that belong to m places [x, y] of the map. */
export function codesAt({ k, mean, dirs }, places, m) {
  const out = new Float64Array(m * k);
  for (let i = 0; i < m; i++) for (let j = 0; j < k; j++) out[i * k + j] = mean[j] + places[2 * i] * dirs[j] + places[2 * i + 1] * dirs[k + j];
  return out;
}
export const axesOf = (k) => (k === 1 ? { x: 'the one number of the middle', y: 'share of the row that is lost' } : k === 2 ? { x: 'middle, number 1', y: 'middle, number 2' } : { x: `middle of ${k}, widest direction`, y: 'second direction' });
export const packMap = ({ k, mean, dirs, x, y }) => ({ k, mean: Array.from(mean), dirs: Array.from(dirs), x, y });
export const openMap = ({ k, mean, dirs, x, y }) => ({ k, mean: Float64Array.from(mean), dirs: Float64Array.from(dirs), x, y });
/** A grid of places over the map, row after row, the highest y first, as pictures are laid out. */
export function gridOf({ k, x, y }, side = 15) {
  const high = k === 1 ? 1 : side, out = new Float64Array(side * high * 2);
  for (let r = 0, i = 0; r < high; r++) for (let c = 0; c < side; c++, i += 2) { out[i] = x[0] + ((c + 0.5) / side) * (x[1] - x[0]); out[i + 1] = k === 1 ? 0 : y[1] - ((r + 0.5) / high) * (y[1] - y[0]); }
  return { places: out, count: side * high, cols: side };
}

/* ── Rows as pictures or as a small table ── */
/** Which rows stand side by side with their copies: one of each class when there are classes, else rows at even distances. */
export function examplesOf(y, n, classes, most = 10) {
  if (!classes || !y) return Array.from(someRows(n, most));
  const out = [], seen = new Map();
  for (let i = 0; i < n && out.length < Math.min(most, classes); i++) if (!seen.has(y[i])) { seen.set(y[i], i); out.push(i); }
  return out.sort((a, b) => y[a] - y[b]);
}
/** Rows of numbers from 0 to `most` as grey pictures. */
export function greyOf(rows, most, out = new Uint8Array(rows.length), at = 0) {
  for (let i = 0; i < rows.length; i++) out[at + i] = Math.max(0, Math.min(255, Math.round((255 * rows[i]) / most)));
  return out;
}
/** Numbers around zero as grey pictures: 0 is the middle grey, each picture has its own scale. */
export function reliefOf(rows, d) {
  const out = new Uint8Array(rows.length);
  for (let p = 0; p < rows.length; p += d) { let m = 1e-12; for (let j = 0; j < d; j++) m = Math.max(m, Math.abs(rows[p + j])); for (let j = 0; j < d; j++) out[p + j] = Math.round(127.5 + (127.5 * rows[p + j]) / m); }
  return out;
}
/** Real rows and their copies as a table, two lines for each row, at most 12 columns. X and Y: m rows in scaled numbers. */
export function tableOf(X, Y, m, d, columns, names) {
  const cols = Math.min(d, 12), few = Math.min(m, 6), values = new Float32Array(2 * few * cols);
  for (let i = 0; i < few; i++) for (let j = 0; j < cols; j++) { values[2 * i * cols + j] = X[i * d + j]; values[(2 * i + 1) * cols + j] = Y[i * d + j]; }
  return { title: 'Rows and their copies, in deviations from the mean', rows: 2 * few, cols, values, tone: 'two-sided', rowNames: Array.from({ length: 2 * few }, (_, r) => (r % 2 ? 'rebuilt' : names[r >> 1])), colNames: columns.slice(0, cols).map((c) => short(c)) };
}
