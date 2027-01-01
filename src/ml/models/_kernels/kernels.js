// Kernels: how alike two rows are, as one number. Shared by kernel ridge regression and the Gaussian process.
//
// Every kernel of the distance is written over r, the distance with each column divided by its length:
//   r² = Σⱼ (aⱼ − bⱼ)² / ℓⱼ²
// value(s) gives k from s = r². slope(s) gives g with ∂k/∂log ℓⱼ = g(s) · (aⱼ − bⱼ)² / ℓⱼ², that is g = −k′(r)/r.
const R3 = Math.sqrt(3), R5 = Math.sqrt(5);

export const SHAPES = {
  rbf: { value: (s) => Math.exp(-0.5 * s), slope: (s) => Math.exp(-0.5 * s) },
  matern52: { value: (s) => { const a = R5 * Math.sqrt(s); return (1 + a + (a * a) / 3) * Math.exp(-a); }, slope: (s) => { const a = R5 * Math.sqrt(s); return (5 / 3) * (1 + a) * Math.exp(-a); } },
  matern32: { value: (s) => { const a = R3 * Math.sqrt(s); return (1 + a) * Math.exp(-a); }, slope: (s) => 3 * Math.exp(-R3 * Math.sqrt(s)) },
  matern12: { value: (s) => Math.exp(-Math.sqrt(s)), slope: (s) => { const r = Math.sqrt(s); return r > 0 ? Math.exp(-r) / r : 0; } },
};

/** Rows with every column divided by its length: then r² is the plain squared distance. lengths: one number or one for each column. */
export function inLengths(Z, n, d, lengths) {
  const out = new Float64Array(n * d), one = typeof lengths === 'number';
  for (let i = 0, p = 0; i < n; i++) for (let j = 0; j < d; j++, p++) out[p] = Z[p] / (one ? lengths : lengths[j]);
  return out;
}

/**
 * A kernel as a function of two rows: kernelOf({ kernel, degree }) → (A, p, B, q, d) → number. The rows are already divided by the lengths.
 * 'poly' is (1 + a·b/d)^degree, all others are shapes over the distance.
 */
export function kernelOf({ kernel, degree = 1 }) {
  if (kernel === 'poly') {
    return (A, p, B, q, d) => { let s = 0; for (let j = 0; j < d; j++) s += A[p + j] * B[q + j]; s = 1 + s / d; let v = 1; for (let e = 0; e < degree; e++) v *= s; return v; };
  }
  const { value } = SHAPES[kernel];
  return (A, p, B, q, d) => { let s = 0; for (let j = 0; j < d; j++) { const v = A[p + j] - B[q + j]; s += v * v; } return value(s); };
}

/** The table K with K[i, j] = k(row i, row j), n × n. */
export function tableOf(k, A, n, d) {
  const K = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) K[i * n + j] = K[j * n + i] = k(A, i * d, A, j * d, d);
  return K;
}
/** The table between two sets of rows, m × n. */
export function between(k, A, m, B, n, d, out = new Float64Array(m * n)) {
  for (let i = 0, o = 0; i < m; i++) for (let j = 0; j < n; j++, o++) out[o] = k(A, i * d, B, j * d, d);
  return out;
}

/** Σ A[p + i]·B[q + i] over m numbers, four at a time. */
export function dotAt(A, p, B, q, m) {
  let a = 0, b = 0, c = 0, e = 0, i = 0;
  for (; i + 3 < m; i += 4) { a += A[p + i] * B[q + i]; b += A[p + i + 1] * B[q + i + 1]; c += A[p + i + 2] * B[q + i + 2]; e += A[p + i + 3] * B[q + i + 3]; }
  for (; i < m; i++) a += A[p + i] * B[q + i];
  return a + b + c + e;
}
/**
 * One more row enters the triangle L with L·Lᵀ = K + extra·I. T (n × n) holds K above the diagonal and L on and below it, so the table
 * needs no second copy: row i below the diagonal still has K when this is called. Gives the pivot L[i, i].
 */
export function enter(T, i, n, extra) {
  const r = i * n, whole = T[r + i] + extra;
  for (let j = 0; j < i; j++) T[r + j] = (T[r + j] - dotAt(T, r, T, j * n, j)) / T[j * n + j];
  const left = whole - dotAt(T, r, T, r, i);
  return (T[r + i] = Math.sqrt(Math.max(left, 1e-14 * whole)));     // rounding must not make it negative
}
/** x with L·x = b for the first m rows of the triangle in T. */
export function down(T, n, m, b, x = new Float64Array(m)) {
  for (let i = 0; i < m; i++) x[i] = (b[i] - dotAt(T, i * n, x, 0, i)) / T[i * n + i];
  return x;
}
/** x with Lᵀ·x = b for the first m rows. */
export function up(T, n, m, b, x = new Float64Array(m)) {
  if (x !== b) for (let i = 0; i < m; i++) x[i] = b[i];
  for (let i = m - 1; i >= 0; i--) { const v = (x[i] /= T[i * n + i]), r = i * n; for (let j = 0; j < i; j++) x[j] -= T[r + j] * v; }
  return x;
}
