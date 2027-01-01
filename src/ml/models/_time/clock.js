// What the models for values over time share: which column is the clock, where a time falls among the rows, the part of the
// series that is drawn, and the scores of a forecast.
import { fitTo } from '../../core/fit.js';

const fail = (text) => Object.assign(new Error(text), { code: 'input' });

/** The clock: the first column that grows from row to row. { col, d, name, t, unit (mean step), even, left: how many columns are not used } */
export function clockOf({ X, n, d, columns }) {
  let twice = -1, back = false;
  for (let j = 0; j < d; j++) {
    let up = 0, down = 0, same = -1;
    for (let i = 1; i < n; i++) { const s = X[i * d + j] - X[(i - 1) * d + j]; if (s > 0) up++; else if (s < 0) down++; else same = i; }
    if (up < n - 1) { if (!down && up > (n - 1) / 2 && twice < 0) twice = same; if (!up && down === n - 1) back = true; continue; }
    const t = new Float64Array(n);
    for (let i = 0; i < n; i++) t[i] = X[i * d + j];
    const unit = (t[n - 1] - t[0]) / (n - 1);
    let even = true;
    for (let i = 1; i < n && even; i++) if (Math.abs(t[i] - t[i - 1] - unit) > 0.15 * unit) even = false;
    return { col: j, d, name: columns?.[j] ?? 'time', t, unit, even, left: d - 1 };
  }
  if (back) throw fail('The rows run backwards in time. Sort them from the oldest to the newest.');
  if (twice > 0) throw fail(`Row ${twice + 1} has the same time as the row before it. Keep one row for each time.`);
  throw fail('No column grows from row to row, so there is no clock. Sort the rows by time, or add a column that counts them.');
}

/** How many of the sorted times lie before v: the rows that are known when somebody asks about v. */
export function before(t, v) {
  let lo = 0, hi = t.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (t[m] < v) lo = m + 1; else hi = m; }
  return lo;
}
/** The times of a matrix X with d columns, the clock in column col. */
export const timesOf = (X, n, { col, d }) => { const v = new Float64Array(n); for (let i = 0; i < n; i++) v[i] = X[i * d + col]; return v; };
/** How many steps after the last row a time lies, at least 1. */
export const stepsAhead = ({ t, unit }, v) => Math.min(200000, Math.max(1, Math.round((v - t[t.length - 1]) / unit)));

/** For save(): times as start and step when they are even to the last bit, else one by one. */
export function packTimes(t) {
  const n = t.length, step = n > 1 ? t[1] - t[0] : 1;
  for (let i = 0; i < n; i++) if (t[0] + i * step !== t[i]) return Array.from(t);
  return { from: t[0], step, n };
}
export const openTimes = (p) => (Array.isArray(p) ? Float64Array.from(p) : Float64Array.from({ length: p.n }, (_, i) => p.from + i * p.step));

/** A value that all arithmetic survives: forecasts of an unstable model may leave the range of numbers. */
export const finite = (v, spare = 0) => (Number.isFinite(v) ? Math.min(1e150, Math.max(-1e150, v)) : spare);

/**
 * The part of the series that is drawn: the last 400 rows and `ahead` steps after them. Gives { from, count, size, x, real, clip, line, trace, axes, cut }.
 * line and trace take a function (i, row) → number over the drawn places, or stop early with `until`.
 */
export function windowOf({ t, unit, name }, y, ahead, target, most = 400) {
  const n = t.length, count = Math.min(n, most), from = n - count, size = count + ahead;
  const x = Float64Array.from({ length: size }, (_, i) => (i < count ? t[from + i] : t[n - 1] + (i - count + 1) * unit));
  const real = Float32Array.from({ length: count }, (_, i) => y[from + i]);
  const { y0, y1 } = fitTo({ x: real, y: real }), room = 0.5 * (y1 - y0), low = y0 - room, high = y1 + room;
  const clip = (v) => (v > low ? (v < high ? v : high) : v === v ? low : low);       // a band without an end must not flatten the picture
  const line = (f, until = size) => { const out = new Float32Array(until); for (let i = 0; i < until; i++) out[i] = clip(f(i, from + i)); return out; };
  /** The same, but it ends where it leaves the picture for good: a band may run along the edge, a line that does looks like a forecast. */
  const trace = (f, until = size) => { let end = 1; const out = new Float32Array(until); for (let i = 0; i < until; i++) { const v = f(i, from + i); out[i] = clip(v); if (v >= low && v <= high) end = i + 1; } return out.slice(0, end); };
  return { from, count, size, x, real, clip, line, trace, axes: { x: name, y: target }, cut: from > 0 ? `the last ${count} of ${n} rows` : '' };
}

/**
 * Scores beside the usual ones. ask(i) → { mean, sd } for row i of the rows that are judged; next: predictions one step ahead where
 * every row is fed in after it was guessed; last: the value somebody would repeat who has no model.
 */
export function timeScores({ y, n, ask, next = null, last = null }) {
  const out = {};
  let inside = 0;
  for (let i = 0; i < n; i++) { const { mean, sd } = ask(i); if (Math.abs(y[i] - mean) <= 1.959963984540054 * sd + 1e-12 * Math.abs(y[i])) inside++; }
  out.coverage = inside / n;
  if (next) { let s = 0; for (let i = 0; i < n; i++) s += (y[i] - next[i]) ** 2; out.ahead = Math.sqrt(s / n); }
  if (last !== null) { let s = 0; for (let i = 0; i < n; i++) s += (y[i] - last) ** 2; out.naive = Math.sqrt(s / n); }
  return out;
}
