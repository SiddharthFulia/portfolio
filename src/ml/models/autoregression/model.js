// Autoregression: the next value is a weighted sum of the last ones, if wanted after taking differences (I) and with a memory for the last
// surprises (MA): ARIMA(p, d, q). Three ways to the weights: Yule and Walker, least squares, and the exact likelihood.
import { lbfgs } from '../../core/optim.js';
import { gather, matMul, solve, transpose } from '../../core/linalg.js';
import { say, sayPair, thin } from '../../core/fit.js';
import { before, clockOf, finite, openTimes, packTimes, stepsAhead, timeScores, timesOf, windowOf } from '../_time/clock.js';

const Z = 1.959963984540054, LN2PI = Math.log(2 * Math.PI), EDGE = 0.995;      // no partial number of θ beyond this in least squares

/* ── The series and its differences ── */
/** d differences one after the other: w[t] belongs to row t + d. */
function differences(y, d) {
  let w = Float64Array.from(y);
  for (let k = 0; k < d; k++) { const v = new Float64Array(w.length - 1); for (let t = 1; t < w.length; t++) v[t - 1] = w[t] - w[t - 1]; w = v; }
  return w;
}
const meanOf = (w) => { let m = 0; for (const v of w) m += v / w.length; return m; };
/** Autocovariances c[0 … K], divided by n as Yule and Walker need it, and the autocorrelations r. */
function correlations(w, K, mean = meanOf(w)) {
  const n = w.length, c = new Float64Array(K + 1);
  for (let k = 0; k <= K; k++) { let s = 0; for (let t = k; t < n; t++) s += (w[t] - mean) * (w[t - k] - mean); c[k] = s / n; }
  return { c, r: c.map((v) => (c[0] > 0 ? v / c[0] : 0)) };
}
/** Levinson and Durbin: the weights for 1, 2, … p past values, each from the ones before. steps[k − 1] = { phi, partial, rest: variance that is left }. */
function levinson(c, p) {
  const steps = [];
  let phi = new Float64Array(0), rest = c[0];
  for (let k = 1; k <= p; k++) {
    let s = c[k];
    for (let j = 1; j < k; j++) s -= phi[j - 1] * c[k - j];
    const partial = rest > 1e-14 * c[0] ? Math.min(1, Math.max(-1, s / rest)) : 0, next = new Float64Array(k);
    for (let j = 1; j < k; j++) next[j - 1] = phi[j - 1] - partial * phi[k - j - 1];
    next[k - 1] = partial; phi = next; rest *= 1 - partial * partial;
    steps.push({ phi, partial, rest });
  }
  return steps;
}

/* ── Errors one step ahead, when everything before the first row counts as 0 ── */
/** e_t = z_t − Σ φ z_{t−i} − Σ θ e_{t−j} with z = w − μ. from: the rows before it are not judged. J (if given) gets ∂e/∂(μ, φ, θ), row after row. */
function surprises(w, mu, phi, theta, { J = null } = {}) {
  const n = w.length, p = phi.length, q = theta.length, e = new Float64Array(n), c = 1 + p + q;
  let back = 1;
  for (const v of phi) back -= v;
  for (let t = 0; t < n; t++) {
    let v = w[t] - mu;
    for (let i = 1; i <= p && i <= t; i++) v -= phi[i - 1] * (w[t - i] - mu);
    for (let j = 1; j <= q && j <= t; j++) v -= theta[j - 1] * e[t - j];
    e[t] = v;
    if (!J) continue;
    const o = t * c;
    J[o] = t >= p ? -back : -1 + phi.reduce((s, f, i) => (i < t ? s + f : s), 0);
    for (let i = 1; i <= p; i++) J[o + i] = t >= i ? -(w[t - i] - mu) : 0;
    for (let j = 1; j <= q; j++) J[o + p + j] = t >= j ? -e[t - j] : 0;
    for (let j = 1; j <= q && j <= t; j++) { const f = theta[j - 1], u = (t - j) * c; for (let k = 0; k < c; k++) J[o + k] -= f * J[u + k]; }
  }
  return e;
}

/* ── The exact likelihood: a Kalman filter for the ARMA process ── */
/** X = A·X·Aᵀ + C, the sum over all AᵏC(Aᵏ)ᵀ: each round doubles the number of terms that are in it. Null when it has no end. */
function atRest(A, C, r) {
  let X = C;
  for (let round = 0; round < 64; round++) {
    const more = matMul(matMul(A, X, r, r, r), transpose(A, r, r), r, r, r);
    let big = 0, small = 0;
    X = X.map((v, i) => { const now = v + more[i]; big = Math.max(big, Math.abs(now)); small = Math.max(small, Math.abs(more[i])); return now; });
    if (!(big < 1e13)) return null;
    if (small <= 1e-17 * big) return X;
    A = matMul(A, A, r, r, r);
  }
  return null;
}
/**
 * −log likelihood per row of z = w − μ for weights φ, θ. The best σ² is known in closed form and put in. The state has r = max(p, q + 1)
 * numbers and moves by T: φ in the first column, ones above the diagonal. Its covariance at the start is that of the process at rest,
 * P = TPTᵀ + RRᵀ with R = (1, θ). Once P stands still only the errors are left to do.
 * grad gets the slope with respect to μ and to free numbers u: a second pass goes backwards and asks how the end would have changed.
 * D: how φ and θ change with u (rows: u, columns: φ then θ).
 * keep: { guess, wide } get the guess for z and its variance in units of σ²; then also x, the state for the row after the last, and doubt,
 * how uncertain that state still is beyond the next surprise (nothing, once P stands still).
 */
function exact(w, mu, phi, theta, { D = null, count = 0, grad = null, keep = null } = {}) {
  const n = w.length, p = phi.length, q = theta.length, r = Math.max(p, q + 1), F = new Float64Array(r), R = new Float64Array(r), T = new Float64Array(r * r);
  F.set(phi); R[0] = 1; R.set(theta, 1);
  for (let i = 0; i < r; i++) { T[i * r] = F[i]; if (i + 1 < r) T[i * r + i + 1] = 1; }
  let P = atRest(T, Float64Array.from({ length: r * r }, (_, i) => R[Math.floor(i / r)] * R[i % r]), r), next = new Float64Array(r * r);
  if (!P || !(P[0] >= 1 - 1e-9) || !(P[0] < 1e12)) return Infinity;
  const x = new Float64Array(r), K = new Float64Array(r), v1 = grad ? new Float64Array(n) : null, x1 = grad ? new Float64Array(n) : null, gains = [], sizes = [];
  let logs = 0, sum = 0, still = false, f = 1;
  for (let t = 0; t < n; t++) {
    if (!still) {
      f = P[0];                                                                          // the gain: K = T·(first column of P) / f
      for (let i = 0; i < r; i++) K[i] = (F[i] * f + (i + 1 < r ? P[(i + 1) * r] : 0)) / f;
      if (grad) { gains.push(Float64Array.from(K)); sizes.push(f); }
    }
    const a = x[0], v = w[t] - mu - a;
    if (keep) { keep.guess[t] = a; keep.wide[t] = f; }
    if (grad) { v1[t] = v; x1[t] = a; }
    logs += Math.log(f); sum += (v * v) / f;
    for (let i = 0; i < r; i++) x[i] = F[i] * a + (i + 1 < r ? x[i + 1] : 0) + K[i] * v;
    if (still) continue;
    // P ← TPTᵀ + RRᵀ − f·KKᵀ, with TPTᵀ written out for this T
    let moved = 0;
    for (let i = 0; i < r; i++) for (let j = i; j < r; j++) {
      const now = (j + 1 < r ? P[(i + 1) * r + j + 1] + F[i] * P[j + 1] : 0) + (i + 1 < r ? F[j] * P[(i + 1) * r] : 0) + F[i] * F[j] * f + R[i] * R[j] - f * K[i] * K[j];
      moved = Math.max(moved, Math.abs(now - P[i * r + j])); next[i * r + j] = next[j * r + i] = now;
    }
    [P, next] = [next, P];
    if (moved < 1e-13) still = true;
  }
  const s2 = sum / n;
  if (!(s2 > 0) || !Number.isFinite(logs)) return Infinity;
  if (keep) { keep.s2 = s2; keep.x = x; keep.doubt = P.map((v, i) => { const d = v - R[Math.floor(i / r)] * R[i % r]; return Math.abs(d) < 1e-12 ? 0 : d; }); }
  if (grad) {
    // backwards: how L changes with the state (xb), with its covariance (Pb), and through them with F, R and μ
    const cs = 1 / (2 * n * s2), cl = 1 / (2 * n), Fb = new Float64Array(r), Rb = new Float64Array(r), xb = new Float64Array(r), Kb = new Float64Array(r), PK = new Float64Array(r), PF = new Float64Array(r);
    let Pb = new Float64Array(r * r), old = new Float64Array(r * r), mb = 0;
    for (let t = n - 1; t >= 0; t--) {
      const k = Math.min(t, gains.length - 1), g = gains[k], f = sizes[k], v = v1[t];
      let along = 0, twice = 0, FPF = 0, Fx = 0, FK = 0;
      for (let i = 0; i < r; i++) { let a = 0, b = 0; for (let j = 0; j < r; j++) { const c = Pb[i * r + j]; a += c * g[j]; b += c * F[j]; } PK[i] = a; PF[i] = b; along += xb[i] * g[i]; twice += a * g[i]; FPF += b * F[i]; Fx += F[i] * xb[i]; }
      const vb = 2 * cs * v / f + along, fb = cl / f - (cs * v * v) / (f * f) - (along * v) / f + twice;      // with M = K·f held fast
      for (let i = 0; i < r; i++) { let a = 0; for (let j = 0; j < r; j++) a += Pb[i * r + j] * R[j]; Rb[i] += 2 * a; Kb[i] = (xb[i] * v) / f - 2 * PK[i]; Fb[i] += xb[i] * x1[t] + 2 * PK[i] * f + Kb[i] * f; FK += F[i] * Kb[i]; }
      mb -= vb;
      // the same one row earlier: xb ← Tᵀxb − vb in its first number, Pb ← TᵀPbT + what comes through the gain and through f
      for (let i = r - 1; i > 0; i--) xb[i] = xb[i - 1];
      xb[0] = Fx - vb;
      [Pb, old] = [old, Pb];
      for (let i = 1; i < r; i++) { for (let j = 1; j < r; j++) Pb[i * r + j] = old[(i - 1) * r + j - 1]; Pb[i * r] = Pb[i] = PF[i - 1] + Kb[i - 1] / 2; }
      Pb[0] = FPF + FK + fb;
    }
    // the covariance at the start depends on F and R too
    const back = atRest(transpose(T, r, r), Pb, r);
    if (!back) return Infinity;
    for (let i = 0; i < r; i++) { let a = 0, b = 0; for (let j = 0; j < r; j++) { a += back[i * r + j] * gains[0][j] * sizes[0]; b += back[i * r + j] * R[j]; } Fb[i] += 2 * a; Rb[i] += 2 * b; }
    grad[0] = mb;
    for (let u = 0; u < count; u++) { let g = 0; for (let i = 0; i < p; i++) g += D[u * (p + q) + i] * Fb[i]; for (let j = 0; j < q; j++) g += D[u * (p + q) + p + j] * Rb[j + 1]; grad[u + 1] = g; }
  }
  return (Math.log(s2) + LN2PI + 1 + logs / n) / 2;
}

/* ── Free numbers for weights that keep the series at rest: u → partial autocorrelation tanh(u) → weights ── */
/** The weights for the partial autocorrelations, and with D their derivatives (rows: partial, columns: weight). */
function fromPartials(r, D = null) {
  const p = r.length, phi = new Float64Array(p), old = new Float64Array(p);
  const d = D ? Array.from({ length: p }, () => new Float64Array(p)) : null, was = new Float64Array(p);
  for (let k = 0; k < p; k++) {
    old.set(phi);
    for (let j = 0; j < k; j++) phi[j] = old[j] - r[k] * old[k - 1 - j];
    phi[k] = r[k];
    if (!d) continue;
    for (let u = 0; u < k; u++) { was.set(d[u]); for (let j = 0; j < k; j++) d[u][j] = was[j] - r[k] * was[k - 1 - j]; }
    for (let j = 0; j < k; j++) d[k][j] = -old[k - 1 - j];
    d[k][k] = 1;
  }
  if (D) for (let u = 0; u < p; u++) for (let j = 0; j < p; j++) D[u * p + j] = d[u][j];
  return phi;
}
/** The way back: partial autocorrelations of given weights, null when a root lies on or outside the unit circle. */
function toPartials(phi) {
  const p = phi.length, r = new Float64Array(p);
  let a = Float64Array.from(phi);
  for (let k = p - 1; k >= 0; k--) { const v = a[k]; if (!(Math.abs(v) < 1)) return null; r[k] = v; const b = new Float64Array(k); for (let j = 0; j < k; j++) b[j] = (a[j] + v * a[k - 1 - j]) / (1 - v * v); a = b; }
  return r;
}
/** −log likelihood per row as a function of (μ in units of `unit`, free numbers for φ, free numbers for θ), with its slope. */
function freely(w, p, q, { mean, unit, constant }) {
  const Dp = new Float64Array(p * p), Dq = new Float64Array(q * q), D = new Float64Array((p + q) * (p + q)), off = constant ? 1 : 0, g = new Float64Array(p + q + 1);
  const read = (u) => { const a = Float64Array.from({ length: p }, (_, i) => Math.tanh(u[off + i])), b = Float64Array.from({ length: q }, (_, j) => Math.tanh(u[off + p + j])); return { mu: constant ? mean + u[0] * unit : 0, a, b }; };
  const weights = (u) => { const { mu, a, b } = read(u); return { mu, phi: fromPartials(a), theta: fromPartials(b).map((v) => -v) }; };
  const f = (u, grad) => {
    const { mu, a, b } = read(u), phi = fromPartials(a, Dp), theta = fromPartials(b, Dq).map((v) => -v);      // 1 + θz + … has the same form with the other sign
    for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) D[i * (p + q) + j] = Dp[i * p + j] * (1 - a[i] * a[i]);
    for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) D[(p + i) * (p + q) + p + j] = -Dq[i * q + j] * (1 - b[i] * b[i]);
    const L = exact(w, mu, phi, theta, { D, count: p + q, grad: g });
    if (constant) grad[0] = g[0] * unit;
    for (let i = 0; i < p + q; i++) grad[off + i] = g[i + 1];
    return L;
  };
  return { f, weights };
}

/* ── Roots, forecasts ── */
/** The numbers z with z^p = φ₁z^(p−1) + … + φ_p, by the method of Aberth: [[re, im] …], the greatest first. */
function rootsOf(phi) {
  let p = phi.length;
  while (p > 0 && Math.abs(phi[p - 1]) < 1e-13) p--;
  const size = Math.max(...Array.from(phi.subarray(0, p), (v, i) => Math.abs(v) ** (1 / (i + 1))), 1e-9), z = Array.from({ length: p }, (_, k) => { const a = (2 * Math.PI * k) / p + 0.4; return [size * Math.cos(a), size * Math.sin(a)]; });
  for (let round = 0; round < 200; round++) {
    let moved = 0;
    for (let k = 0; k < p; k++) {
      const [x, y] = z[k];
      let a = 1, b = 0, c = 0, e = 0;                    // value and derivative by Horner
      for (let i = 0; i < p; i++) { const c1 = c * x - e * y + a, e1 = c * y + e * x + b; c = c1; e = e1; const a1 = a * x - b * y - phi[i], b1 = a * y + b * x; a = a1; b = b1; }
      const m = c * c + e * e;
      if (a === 0 && b === 0) continue;
      let nx = m ? (a * c + b * e) / m : 1e-3, ny = m ? (b * c - a * e) / m : 1e-3, sx = 0, sy = 0;
      for (let j = 0; j < p; j++) if (j !== k) { const u = x - z[j][0], v = y - z[j][1], g = u * u + v * v || 1e-30; sx += u / g; sy -= v / g; }
      const dx = 1 - (nx * sx - ny * sy), dy = -(nx * sy + ny * sx), g = dx * dx + dy * dy || 1e-30;
      [nx, ny] = [(nx * dx + ny * dy) / g, (ny * dx - nx * dy) / g];
      z[k] = [x - nx, y - ny]; moved = Math.max(moved, Math.abs(nx) + Math.abs(ny));
    }
    if (moved < 1e-15 * size) break;
  }
  return z.map(([x, y]) => [x, Math.abs(y) < 1e-9 * (Math.abs(x) + 1e-9) ? 0 : y]).sort((a, b) => Math.hypot(...b) - Math.hypot(...a) || b[1] - a[1]);
}
/** The weights ψ of past surprises: ψ₀ = 1, ψ_j = θ_j + Σ φ_i ψ_{j−i}. With d every difference is summed up again. */
function echoes(phi, theta, d, H) {
  const psi = new Float64Array(H);
  for (let j = 0; j < H; j++) { let v = j ? theta[j - 1] ?? 0 : 1; for (let i = 1; i <= phi.length && i <= j; i++) v += phi[i - 1] * psi[j - i]; psi[j] = finite(v, psi[j - 1]); }
  for (let k = 0; k < d; k++) for (let j = 1; j < H; j++) psi[j] = finite(psi[j] + psi[j - 1], psi[j - 1]);
  return psi;
}

/** The usual error one step ahead, over the rows that are judged. */
const errorOf = ({ e, from }) => { let s = 0; for (let t = from; t < e.length; t++) s += e[t] * e[t]; return Math.sqrt(s / Math.max(1, e.length - from)); };

/**
 * The differential equation behind the weights: every root z is one solution e^(λt) with λ = log z, and the echo of a surprise is their sum
 * Σ c_i z_i^t with c_i = z_i^(p−1−q)·(z_i^q + θ₁z_i^(q−1) + …) / Π (z_i − z_j). Gives the function of a time t, or null without roots.
 */
function solution(phi, theta) {
  const z = rootsOf(phi), p = z.length, mul = ([a, b], [c, d]) => [a * c - b * d, a * d + b * c], div = ([a, b], [c, d]) => { const m = c * c + d * d || 1e-300; return [(a * c + b * d) / m, (b * c - a * d) / m]; };
  const pow = ([a, b], t) => { const s = Math.hypot(a, b) ** t, w = Math.atan2(b, a) * t; return [s * Math.cos(w), s * Math.sin(w)]; };
  if (!p) return null;
  const parts = z.map((v, i) => {
    let top = [1, 0], low = [1, 0];
    for (const g of theta) { top = mul(top, v); top[0] += g; }
    z.forEach((w, j) => { if (j !== i) low = mul(low, [v[0] - w[0], v[1] - w[1]]); });
    return div(mul(top, pow(v, p - 1 - theta.length)), low);
  });
  return (t) => parts.reduce((s, c, i) => s + mul(c, pow(z[i], t))[0], 0);
}

// Everything predict() needs, rebuilt from the series and the weights
function settle({ clock, y, d, mu, phi, theta, whole }) {
  const n = y.length, w = differences(y, d), N = w.length;
  let guess = new Float64Array(N), wide = new Float64Array(N).fill(1), s2 = null, state = null;
  const keep = { guess, wide };
  if (whole && Number.isFinite(exact(w, mu, phi, theta, { keep }))) { s2 = keep.s2; state = { x: keep.x, doubt: keep.doubt }; }
  const e = new Float64Array(N);
  if (s2 === null) { wide = wide.fill(1); const u = surprises(w, mu, phi, theta); guess = u.map((v, t) => w[t] - mu - v); }
  // without the exact start the first p rows are guessed from a past that was made up: they don't count for the spread
  const used = phi.length + theta.length + (mu ? 1 : 0), from = s2 === null ? Math.min(phi.length, Math.max(0, N - 2 * used)) : 0;
  let sum = 0;
  for (let t = 0; t < N; t++) { e[t] = w[t] - mu - guess[t]; if (t >= from) sum += (e[t] * e[t]) / wide[t]; }
  s2 = finite(sum / Math.max(1, N - from - (from || !whole ? used : 0)), 0);
  // back to the series itself: y_t = difference + what is known from the rows before. The first d rows have nothing to lean on
  const fit = new Float64Array(n);
  for (let t = 0; t < n; t++) fit[t] = t < d ? y[0] : finite(y[t] - e[t - d], y[t - 1] ?? y[0]);
  return { clock, y, w, d, mu, phi: Float64Array.from(phi), theta: Float64Array.from(theta), whole: !!whole, state, from, guess: fit, wide, e, s2, n };
}
/** The next H steps: their means, and the spread of what comes around them. */
function forecast({ y, w, e, d, mu, phi, theta, state, s2 }, H) {
  const p = phi.length, q = theta.length, N = w.length, r = Math.max(p, q + 1), z = new Float64Array(p + H), s = new Float64Array(q + H), mean = new Float64Array(H), sd = new Float64Array(H), lastOnes = [], psi = echoes(phi, theta, d, H);
  for (let i = 0; i < p; i++) z[i] = N - p + i >= 0 ? w[N - p + i] - mu : 0;
  for (let j = 0; j < q; j++) s[j] = N - q + j >= 0 ? e[N - q + j] : 0;
  let level = y.subarray(Math.max(0, N - 1), N + d), x = state?.x;                    // the last d + 1 values give the last value of each difference
  for (let k = 0; k < d; k++) { lastOnes.push(level[level.length - 1]); const v = new Float64Array(level.length - 1); for (let t = 1; t < level.length; t++) v[t - 1] = level[t] - level[t - 1]; level = v; }
  // how the state now moves the value h steps on: the first row of T^(h−1), summed up once for each difference
  const doubt = state?.doubt.some((v) => v !== 0) ? state.doubt : null, sums = Array.from({ length: d }, () => new Float64Array(r));
  let pull = new Float64Array(r); pull[0] = 1;
  for (let h = 0, sum = 0; h < H; h++) {
    let v = 0;
    if (x) { v = x[0]; const next = new Float64Array(r); for (let i = 0; i < r; i++) next[i] = (phi[i] ?? 0) * v + (i + 1 < r ? x[i + 1] : 0); x = next; }
    else { for (let i = 1; i <= p; i++) v += phi[i - 1] * z[p + h - i]; for (let j = 1; j <= q; j++) v += theta[j - 1] * s[q + h - j]; z[p + h] = finite(v, 0); }
    let now = finite(v, 0) + mu;
    for (let k = d - 1; k >= 0; k--) now = lastOnes[k] = finite(lastOnes[k] + now, lastOnes[k]);
    mean[h] = now;
    sum = finite(sum + psi[h] * psi[h], sum);
    let more = 0;
    if (doubt) {
      let c = pull;
      for (const t of sums) { for (let i = 0; i < r; i++) t[i] += c[i]; c = t; }
      for (let i = 0; i < r; i++) for (let j = 0; j < r; j++) more += c[i] * doubt[i * r + j] * c[j];
      const next = new Float64Array(r); for (let j = 0; j < r; j++) next[j] = (j ? pull[j - 1] : 0); for (let i = 0; i < p; i++) next[0] += pull[i] * phi[i]; pull = next;
    }
    sd[h] = Math.sqrt(s2 * Math.max(0, sum + finite(more)));
  }
  return { mean, sd };
}

/* ── Three ways to the weights. Each step gives { mu, phi, theta, loss, … } ── */
function* byYuleWalker(w, p, constant) {
  const mu = constant ? meanOf(w) : 0, { c } = correlations(w, p, mu), steps = levinson(c, p);
  yield { round: 0, mu, phi: new Float64Array(0), theta: new Float64Array(0), rest: c[0], partial: 0, loss: c[0] / 2 };
  for (let k = 1; k <= p; k++) yield { round: k, mu, phi: steps[k - 1].phi, theta: new Float64Array(0), rest: steps[k - 1].rest, partial: steps[k - 1].partial, loss: steps[k - 1].rest / 2 };
}
/** Least squares on the errors one step ahead. Without a moving average this is one linear system, with it Gauss and Newton solve one in each round. */
function* byLeastSquares(w, p, q, constant, rounds) {
  const N = w.length, c = 1 + p + q, k0 = constant ? 0 : 1, from = Math.min(p, Math.max(0, N - 2 * c));                     // rows without a full past are not judged
  // θ runs through free numbers u as in the likelihood below, so its roots stay inside the circle and old surprises fade
  const Dq = new Float64Array(q * q), thetaOf = (u) => fromPartials(Float64Array.from(u, (v) => EDGE * Math.tanh(v)), Dq).map((v) => -v);
  const inward = (theta) => { let t = Float64Array.from(theta); for (let i = 0; i < 60; i++) { const r = toPartials(t.map((v) => -v)); if (r && r.every((v) => Math.abs(v) < 0.98)) return r.map((v) => Math.atanh(v / EDGE)); t = t.map((v, j) => v * 0.9 ** (j + 1)); } return new Float64Array(q); };
  const sse = (e) => { let s = 0; for (let t = from; t < N; t++) s += e[t] * e[t]; return s / (2 * (N - from)); };
  let u = new Float64Array(q), at = { mu: constant ? meanOf(w) : 0, phi: new Float64Array(p), theta: new Float64Array(q) };
  let loss = sse(surprises(w, at.mu, at.phi, at.theta));
  yield { round: 0, ...at, loss };
  if (!(loss > 0)) return;
  const size = Math.sqrt(2 * loss) || 1;
  if (p || constant) {
    // the linear part: w_t = a + Σ φ w_{t−i}. Columns are centred at the mean, so the fixed number is that of the shifted series
    const m = at.mu, sys = gather(p + 1 - k0), row = new Float64Array(p + 1 - k0), t1 = new Float64Array(1);
    for (let t = from; t < N; t++) { for (let i = 1; i <= p; i++) row[i - 1] = t >= i ? (w[t - i] - m) / size : 0; if (constant) row[p] = 1; t1[0] = (w[t] - m) / size; sys.add(row, t1, 1); }
    if (p + 1 - k0 > 0) {
      const { x } = sys.solve(), phi = x.slice(0, p), left = 1 - phi.reduce((a, v) => a + v, 0);
      const mu = constant ? (Math.abs(left) > 1e-6 ? m + (x[p] * size) / left : m) : 0, next = { mu, phi, theta: at.theta }, now = sse(surprises(w, mu, phi, at.theta));
      if (now <= loss * (1 + 1e-12)) { at = next; loss = now; }
    }
  }
  yield { round: 1, ...at, loss };
  if (!q) return;
  // a start for θ: the errors of a long autoregression stand in for the surprises (Hannan and Rissanen)
  const long = Math.min(Math.max(8, 2 * (p + q)), Math.floor(N / 4));
  if (long > 0) {
    const mu = at.mu, { c: cov } = correlations(w, long, mu), pre = surprises(w, mu, levinson(cov, long).at(-1).phi, []), sys = gather(p + q), row = new Float64Array(p + q), t1 = new Float64Array(1);
    for (let t = Math.min(N - 1, long + q); t < N; t++) { for (let i = 1; i <= p; i++) row[i - 1] = t >= i ? (w[t - i] - mu) / size : 0; for (let j = 1; j <= q; j++) row[p + j - 1] = t >= j ? pre[t - j] / size : 0; t1[0] = (w[t] - mu) / size; sys.add(row, t1, 1); }
    const { x } = sys.solve(), phi = x.slice(0, p), v = inward(x.slice(p)), theta = thetaOf(v), now = sse(surprises(w, mu, phi, theta));
    if (now < loss) { at = { mu, phi, theta }; u = v; loss = now; }
  }
  yield { round: 2, ...at, loss };
  let damp = 1e-6;
  for (let round = 3; round <= Math.max(3, rounds); round++) {
    const J = new Float64Array(N * c), e = surprises(w, at.mu, at.phi, at.theta, { J }), old = loss;
    // from ∂e/∂θ to ∂e/∂u
    thetaOf(u);
    const H = new Float64Array(c * c), g = new Float64Array(c), turn = Array.from(u, (v, i) => Array.from({ length: q }, (_, j) => -Dq[i * q + j] * EDGE * (1 - Math.tanh(v) ** 2)));
    for (let t = from; t < N; t++) { const o = t * c + 1 + p, old = J.slice(o, o + q); for (let i = 0; i < q; i++) { let v = 0; for (let j = 0; j < q; j++) v += turn[i][j] * old[j]; J[o + i] = v; } }
    for (let t = from; t < N; t++) for (let a = k0; a < c; a++) { const v = J[t * c + a]; g[a] += v * e[t]; for (let b = a; b < c; b++) H[a * c + b] += v * J[t * c + b]; }
    // a free number at its end that wants to go further stays there, and the others are solved without it
    u.forEach((v, j) => { const k = 1 + p + j; if (Math.abs(v) < 9 || g[k] * v > 0) return; g[k] = 0; for (let i = 0; i < c; i++) H[i * c + k] = H[k * c + i] = 0; });
    let found = false;
    for (let tries = 0; tries < 12 && !found; tries++) {
      const A = new Float64Array(c * c), b = new Float64Array(c);
      for (let a = 0; a < c; a++) for (let k = a; k < c; k++) A[a * c + k] = A[k * c + a] = H[a * c + k];
      for (let a = 0; a < c; a++) { A[a * c + a] = A[a * c + a] * (1 + damp) || 1; b[a] = -g[a]; }
      const step = solve(A, b, c);
      if (step) {
        const v = u.map((a, j) => Math.max(-9, Math.min(9, a + step[1 + p + j]))), next = { mu: at.mu + step[0], phi: at.phi.map((a, i) => a + step[1 + i]), theta: thetaOf(v) }, now = sse(surprises(w, next.mu, next.phi, next.theta));
        if (now < loss) { at = next; u = v; loss = now; found = true; damp = Math.max(1e-12, damp / 10); break; }
      }
      damp *= 10;
    }
    yield { round, ...at, loss };
    if (!found || old - loss <= 1e-11 * old) return;
  }
}
function* byLikelihood(w, p, q, constant, rounds) {
  // the start: Yule and Walker for φ, nothing for θ
  const mean = constant ? meanOf(w) : 0, { c } = correlations(w, p, mean), unit = Math.sqrt(c[0]) || 1, { f, weights } = freely(w, p, q, { mean, unit, constant }), off = constant ? 1 : 0, u = new Float64Array(off + p + q);
  const inside = (r) => Math.atanh(Math.min(0.97, Math.max(-0.97, r)));
  levinson(c, p).forEach(({ partial }, k) => { u[off + k] = inside(partial); });
  if (q) {
    // a moving average can have more than one valley: a few rounds of least squares give a second start, the likelier one is taken
    let at = null;
    for (const s of byLeastSquares(w, p, q, constant, 12)) at = s;
    let phi = Float64Array.from(at.phi), r = toPartials(phi);
    for (let i = 0; i < 60 && !r; i++) { phi = phi.map((v, j) => v * 0.9 ** (j + 1)); r = toPartials(phi); }
    const other = Float64Array.from([...(constant ? [(at.mu - mean) / unit] : []), ...Array.from(r ?? new Float64Array(p), inside), ...Array.from(toPartials(at.theta.map((v) => -v)) ?? new Float64Array(q), inside)]), g = new Float64Array(u.length);
    u[off + p] = 0.1;
    if (f(other, g) < f(u, g)) u.set(other);
  }
  if (!u.length) { const g = new Float64Array(0); yield { round: 0, ...weights(u), loss: f(u, g), done: true }; return; }
  let old = Infinity, calm = 0;
  for (const s of lbfgs(f, u, { rounds, tol: 1e-9 })) {
    yield { round: s.round, ...weights(s.theta), loss: s.value, done: s.done };
    calm = old - s.value <= 1e-13 ? calm + 1 : 0; old = s.value;
    if (calm > 2) return;
  }
}

export default {
  slug: 'autoregression',
  task: 'sequence',
  split: 'time',
  needs: { y: 'number', rows: [8, 200000], features: [1, 500] },
  params: [
    { id: 'p', label: 'Past values', sign: 'p', kind: 'whole', min: 0, max: 24, step: 1, def: 12, say: 'How many of the last values are weighed for the next one.' },
    { id: 'd', label: 'Differences', sign: 'd', kind: 'whole', min: 0, max: 2, step: 1, def: 1, say: '1 works on the steps from row to row, which takes a trend away.' },
    { id: 'q', label: 'Past surprises', sign: 'q', kind: 'whole', min: 0, max: 4, step: 1, def: 0, ways: ['least', 'likelihood'], say: 'How many of the last errors are remembered, the moving average part.' },
    { id: 'constant', label: 'Keep a mean', kind: 'switch', def: true, say: 'With differences the mean is the trend that the forecast carries on.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 5, max: 200, step: 5, def: 60, ways: ['least', 'likelihood'], say: 'The most rounds that the search for the weights may take.' },
    { id: 'ahead', label: 'Steps ahead', sign: 'h', kind: 'whole', min: 1, max: 120, step: 1, def: 24, say: 'How far the forecast looks past the last row.' },
  ],
  ways: [
    { id: 'likelihood', label: 'Exact likelihood', say: 'The weights that make all rows most likely, the first ones included.' },
    { id: 'least', label: 'Least squares', say: 'The smallest squared errors one step ahead, as in a linear regression on the past.' },
    { id: 'yule', label: 'Yule and Walker', say: 'Read the weights off the autocorrelations, without looking at the rows again.' },
  ],
  where: ['browser', 'server'],
  cost({ n, params: { p, q, rounds }, way, look }) {
    const r = Math.max(p, q + 1), c = 1 + p + q, seen = look ? 4e7 + n * 40 * (p + q + 4) * 4 : 0;
    const one = way === 'likelihood' ? n * (13 * r * r + 25 * r + 60) + 250 * r * r * r + 1e5 : n * (8 * c * c + 150);
    return { ops: 2e6 + n * (p + 30) * 45 + seen + (way === 'yule' ? 0 : (way === 'least' ? (q ? rounds : 2) : rounds * 1.6) * one), bytes: 2e6 + 8 * n * 10 + (way === 'least' && q ? 16 * n * c : 0) + (way === 'likelihood' ? 4e6 + 8 * n * (r + 3) : 0) + (look ? 6e6 : 0) };
  },
  grads: ({ X, y, n, d: cols, params, way, rng, columns }) => {
    clockOf({ X, n, d: cols, columns });
    const w = differences(y, 1), p = Math.min(params.p, 3), out = [], unit = Math.sqrt(correlations(w, 1).c[0]) || 1, mean = meanOf(w);
    if (way === 'yule') return [];
    if (way === 'least') {
      for (const q of [0, 2]) out.push({ name: `half the mean square error, ARMA(${p}, ${q})`, start: Float64Array.from({ length: 1 + p + q }, () => 0.2 * rng.normal()), f: (u, grad) => {
        const c = 1 + p + q, J = new Float64Array(w.length * c), e = surprises(w.map((v) => v / unit), u[0], u.subarray(1, 1 + p), u.subarray(1 + p), { J });
        let s = 0; grad.fill(0);
        for (let t = 0; t < e.length; t++) { s += e[t] * e[t]; for (let k = 0; k < c; k++) grad[k] += (J[t * c + k] * e[t]) / e.length; }
        return s / (2 * e.length);
      } });
      return out;
    }
    for (const [a, b] of [[p, 0], [0, 2], [2, 1], [1, 3]]) { const { f } = freely(w, a, b, { mean, unit, constant: true }); out.push({ name: `minus log likelihood, ARMA(${a}, ${b})`, start: Float64Array.from({ length: 1 + a + b }, () => 0.4 * rng.normal()), f }); }
    return out;
  },

  * train({ X, y: given, n, d: cols, columns, target, params, way, look }) {
    const clock = clockOf({ X, n, d: cols, columns }), y = Float64Array.from(given), d = params.d;
    // short series carry few weights: at least three rows for each
    const most = Math.max(0, Math.floor((n - d) / 3) - 1), p = Math.min(params.p, most), q = way === 'yule' ? 0 : Math.min(params.q, Math.max(0, most - p)), constant = params.constant;
    const w = differences(y, d), mean = constant ? meanOf(w) : 0, { c } = correlations(w, 0, mean);
    let size = 0;
    for (const v of y) size = Math.max(size, Math.abs(v));
    const calm = !(c[0] > 1e-28 * size * size);                                       // the differences are all the same: nothing is left to explain
    const walk = calm ? [] : way === 'yule' ? byYuleWalker(w, p, constant) : way === 'least' ? byLeastSquares(w, p, q, constant, params.rounds) : byLikelihood(w, p, q, constant, params.rounds);
    let at = { mu: mean, phi: new Float64Array(0), theta: new Float64Array(0) };
    const whole = way === 'likelihood', done = () => settle({ clock, y, d, ...at, whole });
    // what this way makes small, before there is any weight
    const loss0 = calm ? 0 : whole ? exact(w, mean, [], []) : c[0] / 2;
    let loss = loss0;
    const rounds = way === 'yule' ? Math.max(1, p) : params.rounds;
    if (!look) {
      if (yield { phase: 'difference', step: 0, of: rounds, values: { loss: loss0 } }) return done();
      for (const now of walk) { at = { mu: now.mu, phi: now.phi, theta: now.theta }; if (yield { phase: 'fit', step: Math.min(now.round, rounds), of: rounds, values: { loss: loss = finite(now.loss, loss0) } }) return done(); }
      yield { phase: 'forecast', step: rounds, of: rounds, values: { loss } };
      return done();
    }

    const K = Math.min(24, Math.max(1, Math.floor(w.length / 2) - 1)), paint = painter({ clock, y, w, d, target, params }), of = d + K + rounds + 3 + 8 + Math.min(12, params.ahead) + 1;
    const notes = [], name = `ARIMA(${p}, ${d}, ${q})`;
    if (p < params.p || q < (way === 'yule' ? 0 : params.q)) notes.push(`${n} rows are few: ${p} past values are used.`);
    if (!clock.even) notes.push('The steps of the clock differ, the rows are counted instead.');
    if (clock.left) notes.push(`${clock.name} is the clock, ${clock.left === 1 ? 'one other column is' : `${clock.left} other columns are`} not used.`);
    let step = 0, S = done();
    const R = correlations(w, K, meanOf(w)), part = levinson(R.c, K), limit = Z / Math.sqrt(w.length), values = () => ({ loss, error: errorOf(S) });
    const views = () => ({ series: paint.series(S), 'plane:roots': paint.roots(at.phi), 'series:echo': paint.echo(at.phi, at.theta) });
    const wideRaw = Math.sqrt(correlations(y, 0).c[0]);
    if (yield {
      phase: 'difference', step, of, eq: 'difference', put: { d: 0 }, values: values(), say: [`${n} rows. The values (${target}) have a spread of ${say(wideRaw)}.`, ...notes].join(' ').slice(0, 160),
      views: { series: paint.raw(0), 'bars:lags': paint.lags(correlations(y, K).r, 0), 'plane:roots': paint.roots([]), 'series:echo': paint.echo([], []) },
    }) return S;
    for (let k = 1; k <= d; k++) {
      const v = differences(y, k), sd = Math.sqrt(correlations(v, 0).c[0]); step++;
      if (yield { phase: 'difference', step, of, eq: 'difference', put: { d: k }, values: values(), say: `${k === 1 ? 'Each row minus the one before' : 'And the same once more'}: the mean step is ${say(meanOf(v))}, the spread ${say(sd)}.`, views: { series: paint.raw(k), 'bars:lags': paint.lags(correlations(v, K).r, 0) } }) return S;
    }

    /* how each value goes with earlier ones */
    const shown = new Set([1, 2, 3, 4, 6, 12, K].filter((k) => k <= K));
    let strong = 1;
    for (let k = 1; k <= K; k++) if (Math.abs(R.r[k]) > Math.abs(R.r[strong])) strong = k;
    shown.add(strong);
    for (let k = 1; k <= K; k++) {
      step++;
      if (!shown.has(k)) continue;
      const v = R.r[k];
      if (yield { phase: 'correlate', step, of, eq: 'acf', put: { k, r_k: say(v) }, values: values(), say: `${k} ${k === 1 ? 'row' : 'rows'} apart the values have correlation ${say(v, 2)}, ${Math.abs(v) > limit ? 'more than chance would give' : 'which may be chance'} (limit ${say(limit, 2)}).`, views: { 'bars:lags': paint.lags(R.r, k) } }) return S;
    }
    step = d + K;

    /* the weights */
    if (calm) yield { phase: 'fit', step: step + 1, of, eq: 'model', put: { '\\mu': say(mean) }, values: values(), say: `All ${d ? 'steps' : 'values'} are the same. There is nothing left to explain.` };
    const list = (v, sign) => Array.from(v.slice(0, 3), (x, i) => `${sign}${i + 1} ${say(x, 2)}`).join(', ');
    let old = loss, first = true;
    for (const now of walk) {
      at = { mu: now.mu, phi: now.phi, theta: now.theta }; loss = finite(now.loss, loss0);
      const words = [list(at.phi, 'φ'), list(at.theta, 'θ')].filter(Boolean).join(', ') || `mean ${say(at.mu)}`;
      const last = now.done, skip = now.round > 30 && now.round % 5 && !last;
      if (!skip) {
        S = done();
        const frame = { phase: 'fit', step: step + Math.min(rounds, now.round), of, values: values(), views: views() };
        if (way === 'yule') Object.assign(frame, now.round ? { eq: 'levinson', put: { k: now.round, '\\phi_{kk}': say(now.partial), v_k: say(now.rest) }, say: `Order ${now.round}: the value ${now.round} ${now.round === 1 ? 'row' : 'rows'} back gets weight ${say(now.partial, 2)}. The variance left is ${say(now.rest)}.` } : { eq: 'yule', put: { c_0: say(now.rest) }, say: `Without weights the variance to explain is ${say(now.rest)}.` });
        else if (way === 'least') Object.assign(frame, { ...(now.round < 2 ? { eq: 'least', put: { J: say(now.loss, 4) } } : { eq: 'gauss' }), say: !now.round ? `All weights are 0. The mean square error is ${say(2 * now.loss)}.` : now.round === 1 ? `One linear system gives ${words}. The mean square error is ${say(2 * now.loss)}.` : `Round ${now.round}: ${words}. The mean square error ${sayPair(2 * old, 2 * loss)}.` });
        else Object.assign(frame, { eq: 'likelihood', put: { L: say(loss, 5) }, say: first ? `Start at ${words}. Minus log likelihood per row: ${say(loss, 4)}.` : `Round ${now.round}: ${words}. Minus log likelihood per row ${sayPair(old, loss)}.` });
        if (frame.say.length > 160) frame.say = frame.say.replace(/, φ3[^,.]*/, '').replace(/, θ3[^,.]*/, '');
        if (yield frame) return S;
        old = loss; first = false;
      }
    }
    S = done(); step += rounds;

    /* does it come to rest? */
    const z = rootsOf(at.phi), far = z.length ? Math.hypot(...z[0]) : 0, turn = z.filter(([, im]) => im > 1e-6).sort((a, b) => Math.hypot(...b) - Math.hypot(...a))[0];
    step++;
    if (yield {
      phase: 'roots', step, of, eq: 'roots', ...(z.length ? { put: { '|z|': say(far, 3) } } : {}), values: values(), views: views(),
      say: !z.length ? 'There are no weights of past values, so nothing can swing or grow.' : far >= 1 ? `A root lies at distance ${say(far)} from the middle, on or outside the circle: the forecast will run away.` : `All roots lie inside the circle, the outermost at ${say(far)}.${turn ? ` One pair turns once in ${say((2 * Math.PI) / Math.atan2(turn[1], turn[0]))} rows.` : ''}`,
    }) return S;
    const left = correlations(S.e, K, 0);
    let out = 0;
    for (let k = 1; k <= K; k++) if (Math.abs(left.r[k]) > limit) out++;
    step++;
    if (yield { phase: 'check', step, of, eq: 'acf', put: { k: 1, r_k: say(left.r[1]) }, values: values(), say: `What is left over: ${out} of ${K} correlations pass the limit. Chance alone gives about ${say(K * 0.05, 2)}.`, views: { 'bars:lags': paint.lags(left.r, 0) } }) return S;
    step++;

    /* a few rows by hand, then ahead */
    const rows = Math.min(6, n - d), e = S.e, N = w.length;
    for (let k = rows; k >= 1; k--) {
      const t = N - k, row = t + d; step++;
      if (yield { phase: 'predict', step, of, eq: 'model', put: { '\\mu': say(at.mu), '\\varepsilon_t': say(e[t]) }, values: values(), say: `Row ${row + 1}, from the rows before it: ${say(S.guess[row], 4)}. It was ${say(y[row], 4)}, an error of ${say(e[t])}.`, views: { series: paint.series(S, row) } }) return S;
    }
    step = d + K + rounds + 3 + 8;
    const H = params.ahead, { mean: ahead, sd } = forecast(S, H), steps = Math.min(12, H);
    for (let h = 1; h <= H; h++) {
      if (h > steps && h < H) continue;
      step = Math.min(of, d + K + rounds + 3 + 8 + Math.min(h, steps) + (h === H && H > steps ? 1 : 0));
      if (yield { phase: 'forecast', step: h === H ? of : step, of, eq: h === 1 ? 'ahead' : 'band', put: h === 1 ? { h, '\\hat y_{n+h}': say(ahead[0], 4) } : { h, '\\sigma_h': say(sd[h - 1]) }, values: values(), say: `${h === 1 ? 'The next row' : `${h} steps ahead`}: ${say(ahead[h - 1], 4)}, give or take ${say(Z * sd[h - 1])}.${h === H ? ` This is ${name}.` : ''}`, views: { series: paint.series(S, n - 1, h) } }) return S;
    }
    return S;
  },

  predict(state, X, n) {
    const { clock, guess } = state, v = timesOf(X, n, clock), m = clock.t.length, out = new Float64Array(n), h = new Int32Array(n);
    let most = 0;
    for (let i = 0; i < n; i++) { const k = before(clock.t, v[i]); if (k < m) out[i] = guess[k]; else { h[i] = stepsAhead(clock, v[i]); if (h[i] > most) most = h[i]; } }
    if (most) { const f = forecast(state, most); for (let i = 0; i < n; i++) if (h[i]) out[i] = f.mean[h[i] - 1]; }
    return out;
  },
  score(state, { X, y, n }) {
    const { clock, n: rows, s2, wide, d, phi, theta, mu } = state, v = timesOf(X, n, clock), end = clock.t[rows - 1];
    if (v[0] <= end) return timeScores({ y, n, ask: (i) => { const k = Math.min(rows - 1, before(clock.t, v[i])); return { mean: state.guess[k], sd: k < d ? Infinity : Math.sqrt(s2 * wide[k - d]) }; } });
    const h = Array.from(v, (t) => stepsAhead(clock, t)), most = h.reduce((a, b) => Math.max(a, b), 1), { mean, sd } = forecast(state, most);
    // the held-out rows are fed in one by one: the errors go on from where they stood
    const all = new Float64Array(rows + n), e = new Float64Array(rows - d + n), next = new Float64Array(n);
    all.set(state.y); all.set(y, rows); e.set(state.e);
    const w = differences(all, d), keep = { guess: new Float64Array(w.length), wide: new Float64Array(w.length) };
    if (state.state && Number.isFinite(exact(w, mu, phi, theta, { keep }))) for (let i = 0; i < n; i++) next[i] = finite(y[i] - (w[rows - d + i] - mu - keep.guess[rows - d + i]));
    else for (let i = 0; i < n; i++) {
      const t = rows - d + i;
      let g = mu;
      for (let k = 1; k <= phi.length && k <= t; k++) g += phi[k - 1] * (w[t - k] - mu);
      for (let k = 1; k <= theta.length && k <= t; k++) g += theta[k - 1] * e[t - k];
      e[t] = finite(w[t] - g); next[i] = finite(y[i] - e[t]);
    }
    return timeScores({ y, n, next, last: state.y[rows - 1], ask: (i) => ({ mean: mean[h[i] - 1], sd: sd[h[i] - 1] }) });
  },
  save: ({ clock, y, d, mu, phi, theta, whole }) => ({ times: packTimes(clock.t), unit: clock.unit, col: clock.col, cols: clock.d, name: clock.name, y: Array.from(y), d, mu, phi: Array.from(phi), theta: Array.from(theta), whole }),
  load: ({ times, unit, col, cols, name, y, d, mu, phi, theta, whole }) => settle({ clock: { t: openTimes(times), unit, col, d: cols, name }, y: Float64Array.from(y), d, mu, phi: Float64Array.from(phi), theta: Float64Array.from(theta), whole }),
};

/* ── The pictures ── */
function painter({ clock, y, w, d, target, params }) {
  const n = y.length, H = params.ahead, W = windowOf(clock, y, H, target), past = W.line((i, row) => y[row], W.count), circle = Array.from({ length: 65 }, (_, k) => [Math.cos((k * Math.PI) / 32), Math.sin((k * Math.PI) / 32)]);
  const title = W.cut ? `The series, ${W.cut}` : 'The series';
  return {
    /** The series before the fit, or its differences. */
    raw(k) {
      if (!k) return { title: W.cut ? `The series, ${W.cut}` : 'The series', x: W.x.slice(0, W.count), axes: W.axes, lines: [{ label: 'measured', y: past, tone: 'main' }], band: null, at: null };
      const v = differences(y, k), from = Math.max(0, W.from - k), x = clock.t.slice(from + k);
      return { title: k === 1 ? 'The steps' : 'Steps of the steps', x, axes: { x: W.axes.x, y: 'step' }, lines: [{ label: k === 1 ? 'row minus the row before' : 'step minus the step before', y: Float32Array.from(v.subarray(from)), tone: 'main' }, { label: 'mean', y: new Float32Array(x.length).fill(meanOf(v)), tone: 'quiet', dash: true }], band: null, at: null };
    },
    /** Guesses for the rows, and the forecast with h steps shown. */
    series(S, row = n - 1, h = H) {
      const { mean: ahead, sd } = forecast(S, H);
      const stop = W.count + (row < n - 1 ? 0 : h), mean = (i, r) => (r < n ? S.guess[r] : ahead[Math.min(r - n, h - 1)]), wide = (i, r) => Z * (r < n ? (r < d ? 0 : Math.sqrt(S.s2 * S.wide[r - d])) : sd[Math.min(r - n, h - 1)]);
      return {
        title, x: W.x, axes: W.axes, at: clock.t[row],
        lines: [{ label: 'measured', y: past, tone: 'quiet' }, { label: 'guessed from the rows before', y: W.trace(mean, stop), tone: 'main' }],
        band: { low: W.line((i, r) => mean(i, r) - wide(i, r)), high: W.line((i, r) => mean(i, r) + wide(i, r)), tone: 'main' },
      };
    },
    /** Correlations at 1 … K rows apart, up to `upto` lit. The bounds are where chance alone ends in 95 of 100 cases. */
    lags(r, upto) {
      const limit = Z / Math.sqrt(w.length);
      return { title: 'Autocorrelation', limit: 1, items: Array.from({ length: r.length - 1 }, (_, k) => ({ label: `${k + 1}`, value: r[k + 1], tone: upto && k + 1 > upto ? 'quiet' : Math.abs(r[k + 1]) > limit ? 'main' : 'quiet' })) };
    },
    roots(phi) {
      const z = rootsOf(Float64Array.from(phi)), far = Math.max(1.15, ...z.map(([a, b]) => Math.hypot(a, b) * 1.1)), box = Math.min(far, 3);
      const inside = z.filter(([a, b]) => Math.hypot(a, b) <= 3);
      return { title: 'The roots', points: { x: Float64Array.from(inside, (v) => v[0]), y: Float64Array.from(inside, (v) => v[1]), c: Float64Array.from(inside, ([a, b]) => (Math.hypot(a, b) < 1 ? 0 : 1)) }, lines: [{ points: circle, tone: 'quiet', label: 'distance 1' }, { points: [[-box, 0], [box, 0]], tone: 'quiet', dash: true }, { points: [[0, -box], [0, box]], tone: 'quiet', dash: true }], axes: { x: 'real part', y: 'imaginary part' } };
    },
    /** One surprise of size 1 and how it lives on in the rows after it; the curve is the differential equation that the roots stand for. */
    echo(phi, theta) {
      const T = 24, parts = 8, psi = echoes(Float64Array.from(phi), Float64Array.from(theta), 0, T + 1).map((v) => Math.max(-1e6, Math.min(1e6, v))), x = Float64Array.from({ length: T * parts + 1 }, (_, i) => i / parts), f = solution(Float64Array.from(phi), theta);
      const lines = [{ label: 'row by row', y: Float64Array.from(x, (t) => { const k = Math.min(T - 1, Math.floor(t)), g = t - k; return psi[k] * (1 - g) + psi[k + 1] * g; }), tone: 'b' }];
      // two roots on one spot have no such sum: then only the rows are drawn
      if (f && psi.every((v, k) => k < theta.length - phi.length + 1 || Math.abs(f(k) - v) < 1e-5 * (1 + Math.abs(v)))) lines.push({ label: 'its differential equation', y: Float64Array.from(x, (t) => Math.max(-1e6, Math.min(1e6, f(t)))), tone: 'main', dash: true });
      return { title: 'One surprise of 1', x, axes: { x: 'rows later', y: 'share that is left' }, lines };
    },
  };
}
export const inside = { differences, correlations, levinson, surprises, exact, fromPartials, toPartials, freely, rootsOf, echoes, forecast, settle, byLikelihood, byLeastSquares, byYuleWalker, solution };      // for the tests of the parts
