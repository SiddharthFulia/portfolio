// Cutting, scaling and batching of rows. X is n × d, row after row. Nothing here changes its input.

/** The rows with these numbers, as a new matrix. */
export function takeRows(X, d, rows) {
  const out = new Float64Array(rows.length * d);
  for (let i = 0; i < rows.length; i++) { const p = rows[i] * d, o = i * d; for (let j = 0; j < d; j++) out[o + j] = X[p + j]; }
  return out;
}
/** The values with these numbers. */
export function take(y, rows) {
  const out = new Float64Array(rows.length);
  for (let i = 0; i < rows.length; i++) out[i] = y[rows[i]];
  return out;
}

/**
 * Two lists of row numbers { train, test }, both sorted. share is the part that is held back. by: the class of each row, then every
 * class is split in the same way. At least one row stays on each side when n > 1 and share > 0.
 */
export function split({ n, share = 0.2, rng, by = null }) {
  if (!(share > 0) || n < 2) return { train: Int32Array.from({ length: n }, (_, i) => i), test: new Int32Array(0) };
  const held = new Uint8Array(n);
  const order = rng.order(n);
  const want = Math.min(n - 1, Math.max(1, Math.round(n * share)));
  if (by) {
    const size = new Map(), left = new Map();
    for (let i = 0; i < n; i++) size.set(by[i], (size.get(by[i]) ?? 0) + 1);
    // the greatest remainders get the rows that rounding leaves over
    const parts = [...size].sort((a, b) => a[0] - b[0]).map(([c, s]) => ({ c, s, get: Math.floor((s * want) / n), rest: ((s * want) / n) % 1 }));
    let over = want - parts.reduce((a, p) => a + p.get, 0);
    for (const p of [...parts].sort((a, b) => b.rest - a.rest || a.c - b.c)) { if (over > 0 && p.get < p.s - 1) { p.get++; over--; } }
    for (const p of parts) left.set(p.c, p.get);
    for (const i of order) { const l = left.get(by[i]); if (l > 0) { held[i] = 1; left.set(by[i], l - 1); } }
  } else for (let i = 0; i < want; i++) held[order[i]] = 1;
  let t = 0;
  for (let i = 0; i < n; i++) t += held[i];
  const train = new Int32Array(n - t), test = new Int32Array(t);
  for (let i = 0, a = 0, b = 0; i < n; i++) { if (held[i]) test[b++] = i; else train[a++] = i; }
  return { train, test };
}

/** k pairs { train, test } of row numbers; every row is in exactly one test part. by: the class of each row, to spread classes evenly. */
export function folds({ n, k = 5, rng, by = null }) {
  const parts = Math.max(2, Math.min(k, n)), place = new Int32Array(n), order = rng.order(n);
  if (by) { const next = new Map(); let shift = 0; for (const i of order) { const c = by[i]; if (!next.has(c)) next.set(c, shift++); place[i] = next.get(c) % parts; next.set(c, next.get(c) + 1); } }
  else order.forEach((row, i) => { place[row] = i % parts; });
  return Array.from({ length: parts }, (_, f) => {
    const train = [], test = [];
    for (let i = 0; i < n; i++) (place[i] === f ? test : train).push(i);
    return { train: Int32Array.from(train), test: Int32Array.from(test) };
  });
}

/** Mean and deviation (divided by n, as scikit-learn does) of every column. A column without spread gets scale 1. */
export function spread(X, n, d) {
  const mean = new Float64Array(d), scale = new Float64Array(d);
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) mean[j] += X[p];
  for (let j = 0; j < d; j++) mean[j] /= n || 1;
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) { const v = X[p] - mean[j]; scale[j] += v * v; }
  for (let j = 0; j < d; j++) { scale[j] = Math.sqrt(scale[j] / (n || 1)); if (!(scale[j] > 1e-12 * Math.max(1, Math.abs(mean[j])))) scale[j] = 1; }
  return { mean, scale };
}
/** Every column with mean 0 and deviation 1: { X, mean, scale }. With on = false the same matrix comes back with mean 0 and scale 1. */
export function standardise(X, n, d, on = true) {
  if (!on) return { X, mean: new Float64Array(d), scale: new Float64Array(d).fill(1) };
  const s = spread(X, n, d);
  return { X: apply(X, n, d, s), ...s };
}
/** The same shift and scale for other rows: (X − mean) / scale. */
export function apply(X, n, d, { mean, scale }) {
  const out = new Float64Array(n * d);
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) out[p] = (X[p] - mean[j]) / scale[j];
  return out;
}
/** The way back: X · scale + mean. */
export function unapply(X, n, d, { mean, scale }) {
  const out = new Float64Array(n * d);
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) out[p] = X[p] * scale[j] + mean[j];
  return out;
}

/** Class numbers as an n × k matrix of 0 and 1. */
export function oneHot(y, n, k) {
  const out = new Float64Array(n * k);
  for (let i = 0; i < n; i++) out[i * k + y[i]] = 1;
  return out;
}
/** How many rows each class has. */
export function counts(y, n, k) {
  const out = new Float64Array(k);
  for (let i = 0; i < n; i++) out[y[i]]++;
  return out;
}
/** All rows once, in random order, cut into parts of `size` (the last one may be smaller): a list of Int32Arrays. */
export function batches(n, size, rng) {
  const order = rng.order(n), step = Math.max(1, Math.min(n, Math.round(size))), out = [];
  for (let i = 0; i < n; i += step) out.push(order.subarray(i, Math.min(n, i + step)));
  return out;
}
