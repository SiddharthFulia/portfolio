// Linear algebra on flat arrays. A matrix with m rows and n columns is a Float64Array of m·n numbers, row after row.
// Nothing here changes what it is given, except where `out` or `y` is named as the place for the result.

/** Σ aᵢbᵢ */
export function dot(a, b, n = a.length) {
  let s = 0;
  for (let i = 0; i < n; i++) s += a[i] * b[i];
  return s;
}
/** y ← y + α·x, in place. */
export function axpy(alpha, x, y) {
  for (let i = 0; i < x.length; i++) y[i] += alpha * x[i];
  return y;
}
/** The length of a vector, √Σaᵢ². */
export const norm = (a) => Math.sqrt(dot(a, a));
/** The matrix of ones on the diagonal. */
export function eye(n) {
  const I = new Float64Array(n * n);
  for (let i = 0; i < n; i++) I[i * n + i] = 1;
  return I;
}
/** Aᵀ (n × m) of A (m × n). */
export function transpose(A, m, n) {
  const T = new Float64Array(m * n);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) T[j * m + i] = A[i * n + j];
  return T;
}
/** A·x for A (m × n). */
export function matVec(A, x, m, n, out = new Float64Array(m)) {
  for (let i = 0, p = 0; i < m; i++) {
    let s = 0;
    for (let j = 0; j < n; j++, p++) s += A[p] * x[j];
    out[i] = s;
  }
  return out;
}
/** Aᵀ·x for A (m × n). */
export function tMatVec(A, x, m, n, out = new Float64Array(n)) {
  out.fill(0);
  for (let i = 0, p = 0; i < m; i++) {
    const v = x[i];
    for (let j = 0; j < n; j++, p++) out[j] += A[p] * v;
  }
  return out;
}
/** XᵀX (d × d), or XᵀWX with one weight for each row. */
export function gram(X, n, d, weights = null) {
  const G = new Float64Array(d * d);
  for (let i = 0; i < n; i++) {
    const r = i * d, w = weights ? weights[i] : 1;
    for (let a = 0; a < d; a++) {
      const v = w * X[r + a];
      if (v === 0) continue;
      const g = a * d;
      for (let b = a; b < d; b++) G[g + b] += v * X[r + b];
    }
  }
  for (let a = 1; a < d; a++) for (let b = 0; b < a; b++) G[a * d + b] = G[b * d + a];
  return G;
}
/** A·B for A (m × k) and B (k × n). */
export function matMul(A, B, m, k, n, out = new Float64Array(m * n)) {
  out.fill(0);
  for (let i = 0; i < m; i++) {
    const o = i * n;
    for (let l = 0; l < k; l++) {
      const v = A[i * k + l];
      if (v === 0) continue;
      const b = l * n;
      for (let j = 0; j < n; j++) out[o + j] += v * B[b + j];
    }
  }
  return out;
}

/** L with L·Lᵀ = A, lower triangle. null when A is not positive definite. */
export function cholesky(A, n) {
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i * n + j];
      for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
      if (i === j) {
        if (!(s > 1e-14 * Math.abs(A[i * n + i]))) return null;
        L[i * n + i] = Math.sqrt(s);
      } else L[i * n + j] = s / L[j * n + j];
    }
  }
  return L;
}
/** x with L·x = b (L lower triangle). */
export function forward(L, b, n, out = new Float64Array(n)) {
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i * n + k] * out[k];
    out[i] = s / L[i * n + i];
  }
  return out;
}
/** x with Lᵀ·x = b (L lower triangle). */
export function backward(L, b, n, out = new Float64Array(n)) {
  if (out !== b) out.set(b.subarray ? b.subarray(0, n) : b);
  for (let i = n - 1; i >= 0; i--) {
    const v = (out[i] /= L[i * n + i]);
    for (let k = 0; k < i; k++) out[k] -= L[i * n + k] * v;
  }
  return out;
}
/** x with A·x = b, A symmetric and positive definite. If A is singular: the shortest x that fits best. */
export function solveSpd(A, b, n) {
  const L = cholesky(A, n);
  if (L) return backward(L, forward(L, b, n), n);
  const { values, vectors } = eigSym(A, n);
  const x = new Float64Array(n), small = 1e-12 * Math.max(Math.abs(values[0]), Math.abs(values[n - 1]));
  for (let k = 0; k < n; k++) {
    if (Math.abs(values[k]) <= small) continue;
    const v = vectors.subarray(k * n, k * n + n);
    axpy(dot(v, b, n) / values[k], v, x);
  }
  return x;
}

// Householder QR with row-wise loops. Makes W (m × n) upper triangular in place, gives the reflections back if asked for.
function reflect(W, m, n, steps, keep) {
  const w = new Float64Array(n);
  const store = keep ? [] : null;
  for (let k = 0; k < steps; k++) {
    let s = 0;
    for (let i = k; i < m; i++) s += W[i * n + k] * W[i * n + k];
    const len = Math.sqrt(s);
    if (!(len > 1e-140)) {                                // nothing is left of this column: its square would fall below the smallest number
      for (let i = k; i < m; i++) W[i * n + k] = 0;
      store?.push(null);
      continue;
    }
    const head = W[k * n + k], alpha = head > 0 ? -len : len;
    const v0 = head - alpha, tau = 1 / (len * (len + Math.abs(head)));   // H = I − τ·v·vᵀ, v = column − α·e₁
    w.fill(0);
    for (let j = k + 1; j < n; j++) w[j] = v0 * W[k * n + j];
    for (let i = k + 1; i < m; i++) {
      const p = i * n, v = W[p + k];
      if (v !== 0) for (let j = k + 1; j < n; j++) w[j] += v * W[p + j];
    }
    for (let j = k + 1; j < n; j++) { w[j] *= tau; W[k * n + j] -= v0 * w[j]; }
    const vs = store ? new Float64Array(m - k) : null;
    if (vs) vs[0] = v0;
    for (let i = k + 1; i < m; i++) {
      const p = i * n, v = W[p + k];
      if (vs) vs[i - k] = v;
      if (v !== 0) for (let j = k + 1; j < n; j++) W[p + j] -= v * w[j];
      W[p + k] = 0;
    }
    W[k * n + k] = alpha;
    store?.push({ v: vs, tau });
  }
  return store;
}
/** A = Q·R for A (m × n): Q (m × k) with orthogonal columns, R (k × n) upper triangle, k = min(m, n). */
export function qr(A, m, n) {
  const k = Math.min(m, n), W = Float64Array.from(A);
  const store = reflect(W, m, n, k, true);
  const Q = new Float64Array(m * k), w = new Float64Array(k);
  for (let i = 0; i < k; i++) Q[i * k + i] = 1;
  for (let s = k - 1; s >= 0; s--) {
    if (!store[s]) continue;
    const { v, tau } = store[s];
    w.fill(0);
    for (let i = s; i < m; i++) for (let j = s; j < k; j++) w[j] += v[i - s] * Q[i * k + j];
    for (let i = s; i < m; i++) { const f = tau * v[i - s]; if (f !== 0) for (let j = s; j < k; j++) Q[i * k + j] -= f * w[j]; }
  }
  return { Q, R: W.slice(0, k * n), k };
}
/**
 * Least squares for rows that come in parts: const q = gather(n); q.add(A, b, rows) as often as needed; q.solve() → { x, rank, rss }.
 * Householder QR, block after block: it keeps a triangle of (n + 1)² numbers whatever the number of rows, and squares no condition number.
 * After a pause gather(n, { triangle, rows }) goes on where triangle() and rows were taken, with the same bits.
 */
export function gather(n, old = null) {
  const c = n + 1, size = Math.max(64, c * 2), W = new Float64Array((c + size) * c);      // the triangle so far on top, new rows below
  let seen = old?.rows ?? 0;
  if (old) W.set(old.triangle);
  return {
    get rows() { return seen; },
    /** The triangle so far, c × c with c = n + 1: R, and Qᵀb in the last column. */
    triangle: () => W.slice(0, c * c),
    add(A, b, rows, from = 0) {
      for (let at = 0; at < rows;) {
        const now = Math.min(size, rows - at);
        for (let i = 0; i < now; i++) {
          const o = (c + i) * c, p = (from + at + i) * n;
          for (let j = 0; j < n; j++) W[o + j] = A[p + j];
          W[o + n] = b[from + at + i];
        }
        reflect(W, c + now, c, c, false);
        at += now; seen += now;
      }
    },
    solve: ({ tol = 1e-12 } = {}) => solveTriangle(W, n, tol, Math.min(n, seen)),
  };
}
function solveTriangle(W, n, tol, m) {                     // m: with fewer rows than columns only m rows of the triangle say something
  const c = n + 1, R = new Float64Array(n * n), q = new Float64Array(n);
  for (let i = 0; i < n; i++) { for (let j = i; j < n; j++) R[i * n + j] = W[i * c + j]; q[i] = W[i * c + n]; }
  const rest = W[n * c + n] * W[n * c + n];
  // the triangle is good unless its diagonal shows that columns depend on each other
  let most = 0, least = Infinity;
  for (let i = 0; i < n; i++) { const v = Math.abs(R[i * n + i]); if (v > most) most = v; if (v < least) least = v; }
  if (least > 1e-7 * most) {
    const x = Float64Array.from(q);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = i + 1; j < n; j++) x[i] -= R[i * n + j] * x[j];
      x[i] /= R[i * n + i];
    }
    return { x, rank: n, rss: rest };
  }
  const x = new Float64Array(n);
  if (!m) return { x, rank: 0, rss: rest };
  const { U, s, Vt } = svd(R.subarray(0, m * n), m, n);
  let rank = 0, missed = 0;
  for (let k = 0; k < m; k++) {
    let u = 0;
    for (let i = 0; i < m; i++) u += U[i * m + k] * q[i];
    if (s[k] > tol * s[0]) { rank++; axpy(u / s[k], Vt.subarray(k * n, k * n + n), x); } else missed += u * u;
  }
  return { x, rank, rss: rest + missed };
}
/**
 * The x that makes |A·x − b|² smallest, A (m × n). If columns depend on each other: the shortest such x, as numpy's lstsq gives it.
 * Gives { x, rank, rss } with rss = |A·x − b|².
 */
export function lstsq(A, b, m, n, options) {
  const q = gather(n);
  q.add(A, b, m);
  return q.solve(options);
}

/**
 * Eigenvalues and eigenvectors of a symmetric matrix, the greatest value first.
 * Gives { values, vectors }: vector k is ROW k of `vectors`, length 1, its greatest entry positive.
 * Householder steps to three diagonals, then QL with shifts.
 */
export function eigSym(A, n) {
  const V = Float64Array.from(A), d = new Float64Array(n), e = new Float64Array(n);
  for (let j = 0; j < n; j++) d[j] = V[j * n + n - 1];
  for (let i = n - 1; i > 0; i--) {
    let scale = 0, h = 0;
    for (let k = 0; k < i; k++) scale += Math.abs(d[k]);
    if (scale === 0) {
      e[i] = d[i - 1];
      for (let j = 0; j < i; j++) { d[j] = V[j * n + i - 1]; V[j * n + i] = 0; V[i * n + j] = 0; }
    } else {
      for (let k = 0; k < i; k++) { d[k] /= scale; h += d[k] * d[k]; }
      let f = d[i - 1], g = f > 0 ? -Math.sqrt(h) : Math.sqrt(h);
      e[i] = scale * g; h -= f * g; d[i - 1] = f - g;
      for (let j = 0; j < i; j++) e[j] = 0;
      for (let j = 0; j < i; j++) {
        const row = j * n;
        f = d[j]; V[i * n + j] = f; g = e[j] + V[row + j] * f;
        for (let k = j + 1; k < i; k++) { g += V[row + k] * d[k]; e[k] += V[row + k] * f; }
        e[j] = g;
      }
      f = 0;
      for (let j = 0; j < i; j++) { e[j] /= h; f += e[j] * d[j]; }
      const hh = f / (h + h);
      for (let j = 0; j < i; j++) e[j] -= hh * d[j];
      for (let j = 0; j < i; j++) {
        const row = j * n;
        f = d[j]; g = e[j];
        for (let k = j; k < i; k++) V[row + k] -= f * e[k] + g * d[k];
        d[j] = V[row + i - 1]; V[row + i] = 0;
      }
    }
    d[i] = h;
  }
  for (let i = 0; i < n - 1; i++) {
    const up = (i + 1) * n;
    V[i * n + n - 1] = V[i * n + i]; V[i * n + i] = 1;
    const h = d[i + 1];
    if (h !== 0) {
      for (let k = 0; k <= i; k++) d[k] = V[up + k] / h;
      for (let j = 0; j <= i; j++) {
        const row = j * n;
        let g = 0;
        for (let k = 0; k <= i; k++) g += V[up + k] * V[row + k];
        for (let k = 0; k <= i; k++) V[row + k] -= g * d[k];
      }
    }
    for (let k = 0; k <= i; k++) V[up + k] = 0;
  }
  for (let j = 0; j < n; j++) { d[j] = V[j * n + n - 1]; V[j * n + n - 1] = 0; }
  V[n * n - 1] = 1; e[0] = 0;

  for (let i = 1; i < n; i++) e[i - 1] = e[i];
  e[n - 1] = 0;
  let f = 0, tst = 0;
  for (let l = 0; l < n; l++) {
    tst = Math.max(tst, Math.abs(d[l]) + Math.abs(e[l]));
    let m = l;
    while (m < n - 1 && Math.abs(e[m]) > 2.3e-16 * tst) m++;
    for (let round = 0; m > l && round < 60; round++) {
      let g = d[l], p = (d[l + 1] - g) / (2 * e[l]), r = Math.hypot(p, 1);
      if (p < 0) r = -r;
      d[l] = e[l] / (p + r); d[l + 1] = e[l] * (p + r);
      const dl1 = d[l + 1];
      let h = g - d[l];
      for (let i = l + 2; i < n; i++) d[i] -= h;
      f += h; p = d[m];
      let c = 1, c2 = 1, c3 = 1, s = 0, s2 = 0;
      const el1 = e[l + 1];
      for (let i = m - 1; i >= l; i--) {
        c3 = c2; c2 = c; s2 = s;
        g = c * e[i]; h = c * p; r = Math.hypot(p, e[i]);
        e[i + 1] = s * r; s = e[i] / r; c = p / r;
        p = c * d[i] - s * g; d[i + 1] = h + s * (c * g + s * d[i]);
        const a = i * n, b = a + n;
        for (let k = 0; k < n; k++) { const t = V[b + k]; V[b + k] = s * V[a + k] + c * t; V[a + k] = c * V[a + k] - s * t; }
      }
      p = (-s * s2 * c3 * el1 * e[l]) / dl1;
      e[l] = s * p; d[l] = c * p;
      if (Math.abs(e[l]) <= 2.3e-16 * tst) break;
    }
    d[l] += f; e[l] = 0;
  }
  const order = Array.from(d.keys()).sort((a, b) => d[b] - d[a] || a - b);
  const values = new Float64Array(n), vectors = new Float64Array(n * n);
  order.forEach((from, k) => {
    values[k] = d[from];
    turn(V, from * n, vectors, k * n, n);
  });
  return { values, vectors };
}
// copies a vector so that its greatest entry is positive; gives the sign that was used
function turn(from, at, to, place, n) {
  let best = 0;
  for (let i = 0; i < n; i++) if (Math.abs(from[at + i]) > Math.abs(best) * (1 + 1e-9)) best = from[at + i];
  const sign = best < 0 ? -1 : 1;
  for (let i = 0; i < n; i++) to[place + i] = sign * from[at + i];
  return sign;
}

/**
 * A = U·diag(s)·Vt for A (m × n), the greatest first. U (m × k), s (k), Vt (k × n), k = min(m, n). The greatest entry of each
 * row of Vt is positive. QR first, then Jacobi's rotations until all rows stand at right angles: slow but exact.
 */
export function svd(A, m, n) {
  if (m < n) {
    const { U, s, Vt, k } = svd(transpose(A, m, n), n, m);
    const left = transpose(Vt, k, m), right = transpose(U, n, k);
    for (let r = 0; r < k; r++) {
      const sign = turn(right, r * n, right, r * n, n);
      if (sign < 0) for (let i = 0; i < m; i++) left[i * k + r] *= -1;
    }
    return { U: left, s, Vt: right, k };
  }
  const { Q, R } = qr(A, m, n);
  const J = eye(n), sizes = new Float64Array(n);
  const none = (3e-16 * norm(R)) ** 2;                     // squared length of a row that is only rounding: it is not turned any more
  for (let sweep = 0; sweep < 40; sweep++) {
    let turned = false;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const a = p * n, b = q * n;
        let x = 0, y = 0, z = 0;
        for (let i = 0; i < n; i++) { const u = R[a + i], v = R[b + i]; x += u * u; y += v * v; z += u * v; }
        if (x < y) {                                      // keep the greater row above, it speeds the sweeps up
          for (let i = 0; i < n; i++) {
            let t = R[a + i]; R[a + i] = R[b + i]; R[b + i] = -t;
            t = J[a + i]; J[a + i] = J[b + i]; J[b + i] = -t;
          }
          const t = x; x = y; y = t; z = -z; if (x > none) turned = true;
        }
        if (y <= none || Math.abs(z) <= 1e-15 * Math.sqrt(x) * Math.sqrt(y)) continue;
        turned = true;
        const g = (y - x) / (2 * z), t = Math.sign(g || 1) / (Math.abs(g) + Math.sqrt(1 + g * g));
        const c = 1 / Math.sqrt(1 + t * t), s = c * t;
        for (let i = 0; i < n; i++) {
          const u = R[a + i], v = R[b + i]; R[a + i] = c * u - s * v; R[b + i] = s * u + c * v;
          const j = J[a + i], k = J[b + i]; J[a + i] = c * j - s * k; J[b + i] = s * j + c * k;
        }
      }
    }
    if (!turned) break;
  }
  for (let r = 0; r < n; r++) sizes[r] = norm(R.subarray(r * n, r * n + n));
  const order = Array.from(sizes.keys()).sort((a, b) => sizes[b] - sizes[a] || a - b);
  const s = new Float64Array(n), Vt = new Float64Array(n * n), T = new Float64Array(n * n);
  order.forEach((from, k) => {
    s[k] = sizes[from];
    if (s[k] * s[k] > none) for (let i = 0; i < n; i++) R[from * n + i] /= s[k];
    else fill(R, from * n, Vt, k, n);
    const sign = turn(R, from * n, Vt, k * n, n);
    for (let i = 0; i < n; i++) T[i * n + k] = sign * J[from * n + i];
  });
  return { U: matMul(Q, T, m, n, n), s, Vt, k: n };
}

// A direction at right angles to the first k rows of V, for a row of which nothing but rounding is left.
function fill(to, at, V, k, n) {
  const v = new Float64Array(n);
  let best = 0, least = Infinity;                          // the axis that the rows so far use least
  for (let j = 0; j < n; j++) { let u = 0; for (let r = 0; r < k; r++) u += V[r * n + j] * V[r * n + j]; if (u < least) { least = u; best = j; } }
  v[best] = 1;
  for (let twice = 0; twice < 2; twice++) for (let r = 0; r < k; r++) { const row = V.subarray(r * n, r * n + n); axpy(-dot(row, v, n), row, v); }
  const len = norm(v);
  for (let j = 0; j < n; j++) to[at + j] = v[j] / len;
}

// LU with row exchanges, in place. Gives { order, sign } or null when singular.
function lu(W, n) {
  const order = new Int32Array(n);
  let sign = 1;
  for (let i = 0; i < n; i++) order[i] = i;
  for (let k = 0; k < n; k++) {
    let best = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(W[i * n + k]) > Math.abs(W[best * n + k])) best = i;
    if (W[best * n + k] === 0 || W[best * n + k] !== W[best * n + k]) return null;
    if (best !== k) {
      for (let j = 0; j < n; j++) { const t = W[k * n + j]; W[k * n + j] = W[best * n + j]; W[best * n + j] = t; }
      const t = order[k]; order[k] = order[best]; order[best] = t; sign = -sign;
    }
    const pivot = W[k * n + k];
    for (let i = k + 1; i < n; i++) {
      const f = (W[i * n + k] /= pivot);
      if (f !== 0) for (let j = k + 1; j < n; j++) W[i * n + j] -= f * W[k * n + j];
    }
  }
  return { order, sign };
}
/** x with A·x = b for any square A (LU). null when A is singular. */
export function solve(A, b, n) {
  const W = Float64Array.from(A), f = lu(W, n);
  if (!f) return null;
  const x = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = b[f.order[i]]; for (let k = 0; k < i; k++) s -= W[i * n + k] * x[k]; x[i] = s; }
  for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < n; k++) s -= W[i * n + k] * x[k]; x[i] = s / W[i * n + i]; }
  return x;
}
/** A⁻¹ for a square A. null when A is singular. To solve A·x = b use solveSpd or solve, it is faster and more exact. */
export function inverse(A, n) {
  const W = Float64Array.from(A), f = lu(W, n);
  if (!f) return null;
  const out = new Float64Array(n * n), x = new Float64Array(n);
  for (let c = 0; c < n; c++) {
    for (let i = 0; i < n; i++) { let s = f.order[i] === c ? 1 : 0; for (let k = 0; k < i; k++) s -= W[i * n + k] * x[k]; x[i] = s; }
    for (let i = n - 1; i >= 0; i--) { let s = x[i]; for (let k = i + 1; k < n; k++) s -= W[i * n + k] * x[k]; x[i] = s / W[i * n + i]; }
    for (let i = 0; i < n; i++) out[i * n + c] = x[i];
  }
  return out;
}
/** log |det A| of any square A: through Cholesky when A is symmetric and positive, else LU. −Infinity when A is singular. */
export function logDet(A, n) {
  let even = true;                                         // cholesky reads one triangle only, so it has to be asked first
  for (let i = 1; i < n && even; i++) for (let j = 0; j < i; j++) if (A[i * n + j] !== A[j * n + i]) { even = false; break; }
  const L = even ? cholesky(A, n) : null;
  let s = 0;
  if (L) { for (let i = 0; i < n; i++) s += Math.log(L[i * n + i]); return 2 * s; }
  const W = Float64Array.from(A);
  if (!lu(W, n)) return -Infinity;
  for (let i = 0; i < n; i++) s += Math.log(Math.abs(W[i * n + i]));
  return s;
}
