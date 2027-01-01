// The losses that boosting makes small, each as a function of the score F of every row. For numbers F is the prediction itself. For two
// classes F is the log-odds of the second one, for more classes each has a score and softmax turns them into shares.
// Scores stand score after score: F[k * n + i] is score k of row i, so one tree sees one piece without gaps.

const sigma = (z) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));
const soft = (z) => (z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z)));      // ln(1 + e^z)
/** The value below which `share` of the list lies: the smallest one that reaches it, as scikit-learn takes it. */
export function middle(list, share = 0.5) {
  const s = Float64Array.from(list).sort();
  return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.ceil(share * s.length - 1e-9) - 1))] : 0;
}
/** The median; of an even number the middle of the two in the middle. The start uses this one, the leaves the lower of the two, both as scikit-learn. */
const median = (y) => { const s = Float64Array.from(y).sort(), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// shares of the classes for one row from its scores
function shares(F, n, i, K, out) {
  let top = -Infinity, sum = 0;
  for (let k = 0; k < K; k++) if (F[k * n + i] > top) top = F[k * n + i];
  for (let k = 0; k < K; k++) { out[k] = Math.exp(F[k * n + i] - top); sum += out[k]; }
  for (let k = 0; k < K; k++) out[k] /= sum;
}

const numbers = {
  outs: 1,
  predict: (F, n) => Float64Array.from(F.subarray(0, n)),
  limit() {},
};
const squares = {
  ...numbers, id: 'squares',
  start: (y) => { let s = 0; for (const v of y) s += v; return Float64Array.of(s / y.length); },
  /** ∂L/∂F and ∂²L/∂F² of every row. */
  slopes(y, F, n, g, h) { for (let i = 0; i < n; i++) { g[i] = F[i] - y[i]; h[i] = 1; } },
  mean(y, F, n) { let s = 0; for (let i = 0; i < n; i++) { const e = F[i] - y[i]; s += e * e; } return s / (2 * n); },
  one: (y, F) => (F - y) ** 2 / 2,
  /** What one leaf answers: the number w that makes the loss of its rows least. */
  leaf(rows, y, F) { let s = 0; for (const i of rows) s += y[i] - F[i]; return s / rows.length; },
};
const absolute = {
  ...numbers, id: 'absolute',
  start: (y) => Float64Array.of(median(y)),
  slopes(y, F, n, g, h) { for (let i = 0; i < n; i++) { g[i] = Math.sign(F[i] - y[i]); h[i] = 1; } },
  mean(y, F, n) { let s = 0; for (let i = 0; i < n; i++) s += Math.abs(F[i] - y[i]); return s / n; },
  one: (y, F) => Math.abs(F - y),
  leaf: (rows, y, F) => middle(Array.from(rows, (i) => y[i] - F[i])),
};
/** Squares for small errors, straight lines for the greatest tenth. The border moves with the errors of each round; the loss that is shown keeps the first one. */
const huber = () => ({
  ...numbers, id: 'huber', border: 1, first: null,
  start: (y) => Float64Array.of(median(y)),
  limit(y, F, n) { const e = new Float64Array(n); for (let i = 0; i < n; i++) e[i] = Math.abs(y[i] - F[i]); this.border = middle(e, 0.9); this.first ??= this.border; },
  slopes(y, F, n, g, h) { const b = this.border; for (let i = 0; i < n; i++) { const e = F[i] - y[i]; g[i] = Math.abs(e) <= b ? e : b * Math.sign(e); h[i] = 1; } },
  mean(y, F, n) { let s = 0; for (let i = 0; i < n; i++) s += this.one(y[i], F[i]); return s / n; },
  one(y, F) { const e = Math.abs(F - y), b = this.first ?? this.border; return e <= b ? (e * e) / 2 : b * (e - b / 2); },
  leaf(rows, y, F) { const r = Array.from(rows, (i) => y[i] - F[i]), m = middle(r), b = this.border; let s = 0; for (const v of r) s += Math.sign(v - m) * Math.min(b, Math.abs(v - m)); return m + s / r.length; },
});
const two = {
  id: 'classes', outs: 1, limit() {},
  start: (y) => { const p = counted(y, 2); return Float64Array.of(Math.log(p[1] / p[0])); },
  slopes(y, F, n, g, h) { for (let i = 0; i < n; i++) { const p = sigma(F[i]); g[i] = p - y[i]; h[i] = p * (1 - p); } },
  mean(y, F, n) { let s = 0; for (let i = 0; i < n; i++) s += soft(y[i] ? -F[i] : F[i]); return s / n; },
  predict(F, n) { const out = new Float64Array(n); for (let i = 0; i < n; i++) out[i] = F[i] > 0 ? 1 : 0; return out; },
  proba(F, n) { const P = new Float64Array(n * 2); for (let i = 0; i < n; i++) { P[2 * i + 1] = sigma(F[i]); P[2 * i] = sigma(-F[i]); } return P; },
};
const many = (K) => {
  const p = new Float64Array(K);
  return {
    id: 'classes', outs: K, limit() {},
    start: (y) => counted(y, K).map(Math.log),
    slopes(y, F, n, g, h) { for (let i = 0; i < n; i++) { shares(F, n, i, K, p); for (let k = 0; k < K; k++) { g[k * n + i] = p[k] - (y[i] === k ? 1 : 0); h[k * n + i] = p[k] * (1 - p[k]); } } },
    mean(y, F, n) { let s = 0; for (let i = 0; i < n; i++) { let top = -Infinity, sum = 0; for (let k = 0; k < K; k++) if (F[k * n + i] > top) top = F[k * n + i]; for (let k = 0; k < K; k++) sum += Math.exp(F[k * n + i] - top); s += top + Math.log(sum) - F[y[i] * n + i]; } return s / n; },
    predict(F, n) { const out = new Float64Array(n); for (let i = 0; i < n; i++) { let c = 0; for (let k = 1; k < K; k++) if (F[k * n + i] > F[c * n + i]) c = k; out[i] = c; } return out; },
    proba(F, n) { const P = new Float64Array(n * K); for (let i = 0; i < n; i++) { shares(F, n, i, K, p); P.set(p, i * K); } return P; },
  };
};
// the share of each class; one that has no row counts as a thousandth of a row, so that its logarithm exists
function counted(y, K) { const c = new Float64Array(K); for (const v of y) c[v]++; for (let k = 0; k < K; k++) c[k] = Math.max(c[k], 1e-3) / y.length; return c; }

/** lossOf('squares' | 'absolute' | 'huber') for numbers, lossOf('classes', K) for classes. */
export const lossOf = (id, K = 0) => (id === 'classes' ? (K === 2 ? two : many(K)) : id === 'absolute' ? absolute : id === 'huber' ? huber() : squares);
