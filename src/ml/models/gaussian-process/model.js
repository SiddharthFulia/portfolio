// Gaussian process regression: a probability for every possible curve. Each row makes the curves that miss it unlikely, and what is
// left is a mean with a band. Three ways to the settings of the kernel: climb the likelihood, L-BFGS from several starts, or leave them.
import { apply, standardise } from '../../core/data.js';
import { fitTo, say, someRows, thin } from '../../core/fit.js';
import { lbfgs } from '../../core/optim.js';
import { dotAt, down, enter, inLengths, kernelOf, SHAPES, tableOf, up } from '../_kernels/kernels.js';

const CLIMB = 200;                                                  // the settings are looked for on at most so many rows: each look takes n³ steps
const LAND = 160;                                                   // the picture of the likelihood is made from at most so many
const TAU = Math.log(2 * Math.PI), SURE = 1.959963984540054;        // 95 % of a bell curve lie within this many deviations
const LOW = { length: Math.log(0.01), signal: Math.log(0.01), noise: Math.log(0.001) }, HIGH = { length: Math.log(1000), signal: Math.log(100), noise: Math.log(10) };

/* ── −log p(y) / n and its slope by every setting. θ = (log ℓ₁ …, log σ_f, log σ_n) ── */
/** Squared differences that don't change while the settings do. one length for all: one number for each pair. */
function pairs(Z, n, d) {
  const D = new Float64Array(n * n);
  for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { let s = 0; for (let c = 0; c < d; c++) { const v = Z[i * d + c] - Z[j * d + c]; s += v * v; } D[i * n + j] = s; }
  return D;
}
function evidence({ Z, t, n, d, kernel, D }, theta, grad = null) {
  const q = theta.length - 2, each = q > 1, sf = Math.exp(2 * theta[q]), sn = Math.exp(2 * theta[q + 1]), { value, slope } = SHAPES[kernel];
  const w = Float64Array.from({ length: q }, (_, c) => Math.exp(-2 * theta[c])), T = new Float64Array(n * n), far = (i, j) => { let s = 0; for (let c = 0; c < d; c++) { const v = Z[i * d + c] - Z[j * d + c]; s += v * v * w[c]; } return s; };
  const S = each ? new Float64Array(n * n) : null;
  for (let i = 0; i < n; i++) { T[i * n + i] = sf; for (let j = 0; j < i; j++) { const s = each ? (S[i * n + j] = far(i, j)) : D[i * n + j] * w[0]; T[i * n + j] = sf * value(s); } }
  const half = new Float64Array(n);
  let sum = 0.5 * n * TAU;
  for (let i = 0; i < n; i++) { const p = enter(T, i, n, sn); half[i] = (t[i] - dotAt(T, i * n, half, 0, i)) / p; sum += Math.log(p) + 0.5 * half[i] * half[i]; }
  if (!grad) return sum / n;
  const alpha = up(T, n, n, half), P = inverseOf(T, n);
  grad.fill(0);
  // ∂(log p)/∂θ = ½ tr((ααᵀ − K⁻¹)·∂K/∂θ); both factors are symmetric, so the lower half counts twice
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      const e = alpha[i] * alpha[j] - P[i * n + j], s = each ? S[i * n + j] : D[i * n + j] * w[0], g = e * sf * slope(s);
      if (each) for (let c = 0; c < d; c++) { const v = Z[i * d + c] - Z[j * d + c]; grad[c] += g * v * v * w[c]; } else grad[0] += g * s;
      grad[q] += 2 * e * sf * value(s);
    }
    const e = alpha[i] * alpha[i] - P[i * n + i];
    grad[q] += e * sf; grad[q + 1] += e * sn;
  }
  for (let c = 0; c < grad.length; c++) grad[c] /= -n;
  return sum / n;
}
/** K⁻¹ (its lower half) from the triangle L of K. */
function inverseOf(T, n) {
  const M = new Float64Array(n * n), P = new Float64Array(n * n);   // M = L⁻¹, row by row
  for (let i = 0; i < n; i++) {
    const r = i * n, p = 1 / T[r + i];
    for (let k = 0; k < i; k++) { const v = T[r + k] * p, m = k * n; if (v !== 0) for (let j = 0; j <= k; j++) M[r + j] -= v * M[m + j]; }
    M[r + i] = p;
  }
  for (let k = 0; k < n; k++) { const m = k * n; for (let i = 0; i <= k; i++) { const v = M[m + i], r = i * n; for (let j = 0; j <= i; j++) P[r + j] += v * M[m + j]; } }
  return P;
}
const bounds = (q) => ({ low: [...Array(q).fill(LOW.length), LOW.signal, LOW.noise], high: [...Array(q).fill(HIGH.length), HIGH.signal, HIGH.noise] });

/* ── A process that knows its rows ── */
const wide = ({ mean, scale, lengths }, X, n, d) => inLengths(apply(X, n, d, { mean, scale }), n, d, lengths);
/** The mean at new rows, in the units of y. */
function predict(state, X, n) {
  const { A, alpha, d, signal, middle, size } = state, m = alpha.length, k = kernelOf(state), Q = wide(state, X, n, d), out = new Float64Array(n), f = signal * signal * size;
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < m; j++) s += alpha[j] * k(Q, i * d, A, j * d, d); out[i] = middle + f * s; }
  return out;
}
/** The deviation at new rows: of the curve itself, or with the noise of a new row in it. */
function unsure(state, X, n, noisy = true) {
  const { A, d, signal, noise, size } = state, m = state.alpha.length, k = kernelOf(state), Q = wide(state, X, n, d), out = new Float64Array(n), sf = signal * signal, row = new Float64Array(m), v = new Float64Array(m);
  const T = (state.T ??= triangleOf(state));
  for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) row[j] = sf * k(Q, i * d, A, j * d, d); down(T, m, m, row, v); out[i] = size * Math.sqrt(Math.max(0, sf - dotAt(v, 0, v, 0, m)) + (noisy ? noise * noise : 0)); }
  return out;
}
function triangleOf({ A, alpha, d, signal, noise, kernel }) {
  const n = alpha.length, T = tableOf(kernelOf({ kernel }), A, n, d), sf = signal * signal;
  for (let i = 0; i < T.length; i++) T[i] *= sf;
  for (let i = 0; i < n; i++) enter(T, i, n, noise * noise);
  return T;
}

/* ── The likelihood over two settings, for the picture ── */
/** R turned into three diagonals by Householder steps, and t turned with it: then the likelihood for any σ_f and σ_n takes n steps. */
function threeDiagonals(R, t, n) {
  const a = new Float64Array(n), b = new Float64Array(n), z = Float64Array.from(t), v = new Float64Array(n), p = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    a[k] = R[k * n + k];
    if (k === n - 1) break;
    let s = 0;
    for (let i = k + 1; i < n; i++) { v[i] = R[i * n + k]; s += v[i] * v[i]; }
    const len = Math.sqrt(s), to = v[k + 1] > 0 ? -len : len;
    b[k + 1] = to;
    if (!(len > 0) || k === n - 2) { b[k + 1] = v[k + 1]; continue; }
    v[k + 1] -= to;
    const f = 1 / (len * (len + Math.abs(R[(k + 1) * n + k])));
    let pv = 0, zv = 0;
    for (let i = k + 1; i < n; i++) { p[i] = f * dotAt(R, i * n + k + 1, v, k + 1, n - k - 1); pv += p[i] * v[i]; zv += z[i] * v[i]; }
    for (let i = k + 1; i < n; i++) { p[i] -= 0.5 * f * pv * v[i]; z[i] -= f * zv * v[i]; }
    for (let i = k + 1; i < n; i++) { const e = v[i], g = p[i], r = i * n; for (let j = k + 1; j < n; j++) R[r + j] -= e * p[j] + g * v[j]; }
  }
  return { a, b, z };
}
function landscape({ Z, t, n, d, kernel }, start) {
  const m = Math.min(n, LAND), size = 25, x = [Math.min(-1.3, start[0] - 0.3), Math.max(1.3, start[0] + 0.3)], y = [Math.min(-2, start[1] - 0.3), Math.max(0.5, start[1] + 0.3)], z = new Float32Array(size * size);
  const D = pairs(Z, n, d), { value } = SHAPES[kernel];
  for (let c = 0; c < size; c++) {
    const w = 10 ** (-2 * (x[0] + (c / (size - 1)) * (x[1] - x[0]))), R = new Float64Array(m * m);
    for (let i = 0; i < m; i++) { R[i * m + i] = 1; for (let j = 0; j < i; j++) R[i * m + j] = R[j * m + i] = value(D[i * n + j] * w); }
    const T = threeDiagonals(R, t, m);
    for (let r = 0; r < size; r++) {
      const sn = 10 ** (2 * (y[0] + (r / (size - 1)) * (y[1] - y[0])));
      const at = (u) => { const sf = Math.exp(u); let s = 0.5 * m * TAU, e = 0, g = 1; for (let i = 0; i < m; i++) { const o = i ? (sf * T.b[i]) / g : 0; e = T.z[i] - (i ? o * e : 0); g = sf * T.a[i] + sn - (i ? o * sf * T.b[i] : 0); if (!(g > 1e-300)) g = 1e-300; s += 0.5 * (Math.log(g) + (e * e) / g); } return s / m; };
      let best = Infinity, who = 0;                                 // the best σ_f² for this place: a coarse look, then the golden section
      for (let u = -7; u <= 7; u += 1.4) { const v = at(u); if (v < best) { best = v; who = u; } }
      let l = who - 1.4, h = who + 1.4, p = h - 0.618034 * (h - l), q = l + 0.618034 * (h - l), vp = at(p), vq = at(q);
      for (let i = 0; i < 9; i++) if (vp < vq) { h = q; q = p; vq = vp; p = h - 0.618034 * (h - l); vp = at(p); } else { l = p; p = q; vp = vq; q = l + 0.618034 * (h - l); vq = at(q); }
      z[r * size + c] = Math.min(best, vp, vq);
    }
  }
  const few = (size - 1) / 2, dx = new Float32Array(few * few), dy = new Float32Array(few * few), hx = (x[1] - x[0]) / (size - 1), hy = (y[1] - y[0]) / (size - 1);
  for (let r = 0; r < few; r++) for (let c = 0; c < few; c++) { const i = (2 * r + 1) * size + 2 * c + 1; dx[r * few + c] = (z[i - 1] - z[i + 1]) / (2 * hx); dy[r * few + c] = (z[i - size] - z[i + size]) / (2 * hy); }
  // heights far above the lowest place say nothing more: the walls are cut so that the valley can be seen
  let low = Infinity;
  for (const v of z) if (v < low) low = v;
  const flat = z.map((v) => Math.min(v, low + 3));
  return { x, y, w: size, h: size, z: flat, arrows: { w: few, h: few, dx, dy }, axes: { x: 'log₁₀ length', y: 'log₁₀ noise' }, title: '−log p / n' };
}

/* ── Pictures ── */
function painter({ X, y, n, d, columns, target, show, rng, kernel }, { mean, scale, middle, size }, rows, startLength) {
  const flat = d === 1, [u, v] = show, seen = rows.length < n ? rows : someRows(n, 1200), x = Float64Array.from(seen, (r) => X[r * d + u]), h = Float64Array.from(seen, (r) => (flat ? y[r] : X[r * d + v]));
  const box = fitTo({ x, y: h }, { air: 0.05 }), w = flat ? 96 : 28, high = flat ? 52 : 21, m = flat ? w : w * high;
  if (flat) { const e = 0.3 * (box.y1 - box.y0); box.y0 -= e; box.y1 += e; }
  const G = new Float64Array(m * d);                                // the places where the curve is drawn
  for (let r = 0, i = 0; r < (flat ? 1 : high); r++) for (let c = 0; c < w; c++, i++) { for (let j = 0; j < d; j++) G[i * d + j] = mean[j]; if (!flat) G[i * d + v] = box.y0 + ((r + 0.5) / high) * (box.y1 - box.y0); G[i * d + u] = box.x0 + ((c + 0.5) / w) * (box.x1 - box.x0); }
  const chance = rng.fork('picture'), xi = Array.from({ length: 3 }, () => Float64Array.from({ length: 96 }, () => chance.normal())), place = new Map(Array.from(seen, (r, i) => [r, i]));
  const many = Array.from(rows).sort((a, b) => X[a * d + u] - X[b * d + u]), few = Array.from(someRows(many.length, 24), (i) => many[i]), ground = { x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1 };
  const back = (f) => middle + size * f;
  /** Three functions drawn from N(mean, C) over 96 places, always with the same chance, so that they bend and do not jump. */
  const draws = (C, mu) => { const L = Float64Array.from(C); for (let i = 0; i < 96; i++) enter(L, i, 96, 1e-9 * C[0]); return xi.map((e) => Float64Array.from({ length: 96 }, (_, i) => (mu ? mu[i] : 0) + dotAt(L, i * 96, e, 0, i + 1))); };
  return {
    box, G, m, flat, axes: { x: columns[u], y: flat ? target : columns[v] },
    points: (known, whole) => ({ ...(whole ? { x, y: h } : {}), ...(flat ? { c: Float64Array.from(seen, (r) => (known(r) ? 0 : -1)) } : whole ? { v: Float64Array.from(seen, (r) => y[r]) } : {}) }),
    lit: (r) => (place.has(r) ? [place.get(r)] : []),

    /** mu and left: mean and variance of the curve over the places, both in deviations of y. C: their covariance, only when flat. */
    plane(mu, left, noise, C) {
      if (!flat) return { plane: { field: { w, h: high, ...ground, v: Float32Array.from(mu, back) } }, 'plane:unsure': { title: 'Doubt', field: { w, h: high, ...ground, v: Float32Array.from(left, (e) => size * Math.sqrt(Math.max(0, e))) } } };
      const p = new Float32Array(w * high), spread = Float64Array.from(left, (e) => Math.sqrt(Math.max(0, e) + noise * noise));
      for (let r = 0; r < high; r++) { const e = (box.y0 + ((r + 0.5) / high) * (box.y1 - box.y0) - middle) / size; for (let c = 0; c < w; c++) { const s = (e - mu[c]) / spread[c]; p[r * w + c] = Math.exp(-0.5 * s * s); } }
      const line = (f) => Array.from({ length: w }, (_, c) => [G[c], back(f(c))]), lines = draws(C, mu).map((e) => ({ points: line((c) => e[c]), tone: 'c' }));
      return { plane: { field: { w, h: high, ...ground, p }, lines: [...lines, { points: line((c) => mu[c] - SURE * spread[c]), tone: 'a', dash: true }, { points: line((c) => mu[c] + SURE * spread[c]), tone: 'a', dash: true, label: '95 % of new rows' }, { points: line((c) => mu[c]), tone: 'main', label: 'the mean' }] } };
    },
    table(A, sf) {
      const k = kernelOf({ kernel }), t = few.length, V = new Float64Array(t * t);
      for (let i = 0; i < t; i++) for (let j = 0; j < t; j++) V[i * t + j] = sf * k(A, few[i] * d, A, few[j] * d, d);
      return { title: 'Covariance before', axes: { x: `${t} rows, by ${columns[u]}`, y: 'the same rows' }, rows: t, cols: t, values: V, tone: 'one-sided' };
    },
    /** Three solutions of df = −f/ℓ dt + σ√(2/ℓ) dW, step by step and without error: f(t + h) = e^(−h/ℓ)·f(t) + σ√(1 − e^(−2h/ℓ))·ξ. */
    equation(length, signal) {
      const l = flat ? length * scale[0] : length, x0 = flat ? box.x0 : 0, x1 = flat ? box.x1 : 8 * startLength, step = (x1 - x0) / 96, keep = Math.exp(-step / l), push = signal * Math.sqrt(1 - keep * keep), top = 3.2 * signal;
      const paths = xi.map((e, i) => { let f = signal * e[0]; const points = [[x0 + step / 2, back(f)]]; for (let c = 1; c < 96; c++) { f = keep * f + push * e[c]; points.push([x0 + (c + 0.5) * step, back(Math.max(-top, Math.min(top, f)))]); } return { points, tone: ['a', 'b', 'c'][i], label: `solution ${i + 1}` }; });
      const a = 14, b = 11, dx = new Float32Array(a * b).fill(1), dy = new Float32Array(a * b);
      for (let r = 0; r < b; r++) for (let c = 0; c < a; c++) dy[r * a + c] = (-(((r + 0.5) / b) * 2 - 1) * top * size) / l;
      return { title: 'Its equation', x: [x0, x1], y: [back(-top), back(top)], arrows: { w: a, h: b, dx, dy }, paths, axes: { x: flat ? columns[0] : 'distance, in deviations', y: 'f' } };
    },
  };
}
/** What the rows so far say about the places G: taken in one by one, each costs as many steps as there are rows and places. */
function learner(Q, m, flat, { kernel, lengths, signal, noise }, d) {
  const k = kernelOf({ kernel }), sf = signal * signal, mu = new Float64Array(m), left = new Float64Array(m).fill(sf), V = [], L = [], half = [], A = [], C = flat ? tableOf(k, Q, m, d).map((v) => v * sf) : null;
  return {
    mu, left, C,
    /** Row a (divided by the lengths) with value t. Gives what was expected there before, and its deviation with and without noise. */
    add(a, t) {
      const i = A.length, l = new Float64Array(i + 1), v = new Float64Array(m);
      for (let j = 0; j < i; j++) l[j] = (sf * k(a, 0, A[j], 0, d) - dotAt(l, 0, L[j], 0, j)) / L[j][j];
      const own = Math.max(0, sf - dotAt(l, 0, l, 0, i)), p = (l[i] = Math.sqrt(own + noise * noise));
      let expect = 0;
      for (let j = 0; j < i; j++) expect += l[j] * half[j];
      const b = (t - expect) / p;
      for (let g = 0; g < m; g++) v[g] = sf * k(a, 0, Q, g * d, d);
      for (let j = 0; j < i; j++) { const e = l[j], w = V[j]; for (let g = 0; g < m; g++) v[g] -= e * w[g]; }
      for (let g = 0; g < m; g++) { v[g] /= p; mu[g] += b * v[g]; left[g] -= v[g] * v[g]; }
      if (C) for (let g = 0; g < m; g++) { const e = v[g], r = g * m; for (let h = 0; h < m; h++) C[r + h] -= e * v[h]; }
      A.push(a); L.push(l); half.push(b); V.push(v);
      return { expect, pivot: p, own, surprise: 0.5 * TAU + Math.log(p) + 0.5 * b * b };
    },
  };
}

/* ── The run ── */
function* train(input) {
  const { X, y, n, d, columns, target, params, way, rng, show, look } = input, { kernel } = params, { mean, scale } = standardise(X, n, d, true);
  let middle = 0, size = 0;
  for (let i = 0; i < n; i++) middle += y[i] / n;
  for (let i = 0; i < n; i++) size += (y[i] - middle) ** 2 / n;
  size = Math.sqrt(size);
  if (!(size > 1e-12 * Math.max(1, Math.abs(middle)))) size = 1;
  const S = { mean, scale, middle, size }, each = params.each && d > 1 && way !== 'fixed', q = each ? d : 1, t = Float64Array.from(y, (v) => (v - middle) / size), Z = apply(X, n, d, S);
  // the settings are looked for on these rows, in this order they arrive in the picture
  const rows = rng.fork('order').order(n).slice(0, CLIMB), few = rows.length, part = { Z: new Float64Array(few * d), t: new Float64Array(few), n: few, d, kernel };
  rows.forEach((r, i) => { part.t[i] = t[r]; for (let j = 0; j < d; j++) part.Z[i * d + j] = Z[r * d + j]; });
  if (!each) part.D = pairs(part.Z, few, d);
  const { low, high } = bounds(q), clean = (th) => th.map((v, i) => Math.min(high[i], Math.max(low[i], v)));
  const begin = clean(Float64Array.from([...Array(q).fill(Math.log(params.length * Math.sqrt(d))), Math.log(params.signal), Math.log(params.noise)]));
  const settings = (th) => ({ kernel, lengths: Float64Array.from({ length: d }, (_, j) => Math.exp(th[each ? j : 0])), signal: Math.exp(th[q]), noise: Math.exp(th[q + 1]) });
  const climbs = way === 'fixed' ? 0 : params.rounds, starts = way === 'lbfgs' ? params.starts : 1, of = (look ? few : 1) + climbs * starts + 1;
  const root = Math.sqrt(d);                                        // inside, √d is part of each length. What is shown is ℓ, as on the slider and in the formula
  const loss0 = evidence(part, begin), nums = (th, loss) => ({ loss, length: Math.exp(th[0]) / root, signal: Math.exp(th[q]), noise: Math.exp(th[q + 1]) });
  const finish = function* (th, step, loss, stop) {                 // all rows, in their own order, with the settings that were found
    const now = settings(th), A = inLengths(Z, n, d, now.lengths), T = tableOf(kernelOf(now), A, n, d), half = new Float64Array(n), sf = now.signal ** 2;
    for (let i = 0; i < T.length; i++) T[i] *= sf;
    for (let i = 0, work = 0; i < n; i++) {
      const p = enter(T, i, n, now.noise ** 2);
      half[i] = (t[i] - dotAt(T, i * n, half, 0, i)) / p;
      if (!look && !stop && (work += i * i * 0.5) > 1e8) { work = 0; yield { phase: way === 'fixed' ? 'arrive' : 'climb', step, of, values: nums(th, loss) }; }
    }
    return { X: Float64Array.from(X), A, T, alpha: up(T, n, n, half), d, mean, scale, middle, size, ...now };
  };
  const word = (j) => columns[j], ell = (th) => { const s = settings(th); return d === 1 ? say(s.lengths[0] * scale[0]) : each ? null : say(s.lengths[0] / root); };

  /* the prior: what is likely before any row is known */
  const paint = look ? painter({ ...input, kernel }, S, rows, params.length) : null, wideG = (s) => inLengths(apply(paint.G, paint.m, d, S), paint.m, d, s.lengths), world = look && !each ? landscape(part, [begin[0] / Math.LN10, begin[2] / Math.LN10]) : null, others = [];
  if (world) world.x = world.x.map((v) => v - Math.log10(root));
  let path = [], flow = null;
  const spot = (th) => [Math.min(world.x[1], Math.max(world.x[0], (th[0] - Math.log(root)) / Math.LN10)), Math.min(world.y[1], Math.max(world.y[0], th[q + 1] / Math.LN10))];
  const ground = (whole) => (world ? {
    surface: { ...(whole ? { title: world.title, x: world.x, y: world.y, w: world.w, h: world.h, z: world.z, axes: world.axes } : {}), at: path[path.length - 1], path: path.slice(), ...(flow || others.length ? { others: [...(flow ? [{ label: 'gradient flow', path: flow }] : []), ...others] } : {}) },
    flow: { ...(whole ? { title: 'Flow of settings', x: world.x, y: world.y, arrows: world.arrows, axes: world.axes } : {}), at: path[path.length - 1], paths: [...(flow ? [{ points: flow, tone: 'quiet', label: 'gradient flow', dash: true }] : []), ...others.map((o) => ({ points: o.path, tone: o.tone, label: o.label })), { points: path.slice(), tone: 'main', label: 'the steps' }] },
  } : {});
  const bars = (th, grad) => {
    if (each) { const l = settings(th).lengths, list = Array.from(l, (_, j) => j).sort((a, b) => l[a] - l[b] || a - b).slice(0, 16); return { title: '1 / length', items: list.map((j) => ({ label: word(j), value: root / l[j], tone: 'a' })) }; }
    return { title: 'Slopes', items: ['log length', 'log signal', 'log noise'].map((label, i) => ({ label, value: -grad[i], tone: grad[i] > 0 ? 'b' : 'a' })) };
  };
  const grad = new Float64Array(q + 2);
  let stop = false, step = 0;
  if (!look) stop = yield { phase: 'prior', step: 0, of, values: nums(begin, loss0) };
  else {
    const s = settings(begin), know = learner(wideG(s), paint.m, paint.flat, s, d), A = inLengths(Z, n, d, s.lengths), known = new Set(), keep = thin(few, 48);
    evidence(part, begin, grad);
    if (world) path.push(spot(begin));
    if (world && way === 'ascent' && few <= 110) flow = trueFlow(part, begin, params.rate * params.rounds, clean).map(spot);
    const drawn = paint.plane(know.mu, know.left, s.noise, know.C), surprises = { x: [], y: [] };
    drawn.plane = { ...drawn.plane, points: paint.points(() => false, true), axes: paint.axes, none: 'not seen yet' };
    if (drawn['plane:unsure']) Object.assign(drawn['plane:unsure'], { points: paint.points(() => true, true), axes: paint.axes, none: 'not seen yet' });
    stop = yield { phase: 'prior', step: 0, of, eq: 'prior', put: { 'sigma_f': say(s.signal), ell: ell(begin) ?? say(s.lengths[0] / root) }, say: `No row is known yet. Every curve has the mean ${say(middle)}, and ${target} lies within ± ${say(SURE * size * Math.hypot(s.signal, s.noise))} of it in 95 % of cases.${few < n ? ` The picture shows ${few} of ${n} rows.` : ''}`, values: nums(begin, loss0), views: { ...drawn, matrix: paint.table(A, s.signal ** 2), bars: bars(begin, grad), ...ground(true), 'flow:process': paint.equation(s.lengths[0] / root, s.signal) } };
    /* row after row arrives */
    let sum = 0;
    for (let i = 0; i < few && !stop; i++) {
      const r = rows[i], got = know.add(A.slice(r * d, r * d + d), t[r]), before = SURE * size * got.pivot, after = SURE * size * Math.sqrt((got.own * s.noise ** 2) / (got.pivot ** 2));
      sum += got.surprise; known.add(r); step++;
      if (!keep(i + 1)) continue;
      const where = paint.flat ? ` at ${word(0)} ${say(X[r * d], 4)}` : '', shown = paint.plane(know.mu, know.left, s.noise, know.C);
      shown.plane = { ...shown.plane, points: paint.points((e) => known.has(e), false), lit: paint.lit(r) };
      if (!paint.flat) shown['plane:unsure'].lit = paint.lit(r);
      stop = yield { phase: 'arrive', step, of, eq: 'arrive', put: { i: i + 1, 'mu_{i-1}(x_i)': say(middle + size * got.expect), s_i: say(size * got.pivot), y_i: say(y[r]) }, say: `Row ${i + 1}${where}: ${say(middle + size * got.expect)} ± ${say(before)} was expected, it is ${say(y[r])}. Here the curve is now known to ± ${say(after)}.`, values: { ...nums(begin, sum / (i + 1)) }, views: shown };
    }
  }

  /* the settings climb */
  let theta = begin, best = { loss: loss0, theta: begin, go: 1 };
  const show1 = function* (round, rounds, th, loss, g, text, eq, put, over) {
    const s = settings(th), A = inLengths(Z, n, d, s.lengths), know = learner(wideG(s), paint.m, paint.flat, s, d);
    for (const r of rows) know.add(A.slice(r * d, r * d + d), t[r]);
    const drawn = paint.plane(know.mu, know.left, s.noise, know.C);
    drawn.plane = { ...drawn.plane, lit: [] };
    if (!paint.flat) drawn['plane:unsure'].lit = [];
    return yield { phase: over ? 'done' : 'climb', step, of, eq, put, say: text, values: nums(th, loss), views: { ...drawn, matrix: paint.table(A, s.signal ** 2), bars: bars(th, g), ...ground(false), 'flow:process': paint.equation(s.lengths[0] / root, s.signal) } };
  };
  const told = (th) => { const s = settings(th); return `${each ? '' : `length ${ell(th)}, `}signal ${say(s.signal * size)}, noise ${say(s.noise * size)}`; };
  if (way === 'ascent' && !stop) {
    const { rate, rounds } = params, keep = look ? thin(rounds, 42) : null, now = Float64Array.from(begin);
    let loss = evidence(part, now, grad);
    for (let round = 1; round <= rounds && !stop; round++) {
      const old = Float64Array.from(now), slopes = Float64Array.from(grad);
      for (let c = 0; c < now.length; c++) now[c] -= rate * grad[c];
      now.set(clean(now));
      loss = evidence(part, now, grad); step++;
      if (loss < best.loss) best = { loss, theta: Float64Array.from(now), go: 1 };
      let moved = 0;
      for (let c = 0; c < now.length; c++) moved = Math.max(moved, Math.abs(now[c] - old[c]));
      if (world) path.push(spot(now));
      const end = moved < 1e-9;
      if (!look) { stop = yield { phase: 'climb', step, of, values: nums(now, loss) }; if (end) break; continue; }
      if (!keep(round) && !end) continue;
      stop = yield* show1(round, rounds, now, loss, grad, `Round ${round}: ${told(now)}. log p / n is now ${say(-loss)}.`, 'climb', { eta: rate, 'g_ell': say(-slopes[0]), g_f: say(-slopes[q]), g_n: say(-slopes[q + 1]) }, false);
      if (end) break;
    }
  } else if (way === 'lbfgs' && !stop) {
    const chance = rng.fork('starts'), box = (th, g) => {           // outside of the box of sensible settings a price is added, so the search comes back
      for (const v of th) if (!(Math.abs(v) < 14)) { g.fill(0); return Infinity; }
      let f = evidence(part, th, g);
      for (let c = 0; c < th.length; c++) { const out = th[c] > high[c] ? th[c] - high[c] : th[c] < low[c] ? th[c] - low[c] : 0; f += 5 * out * out; g[c] += 10 * out; }
      return f;
    };
    best = { loss: Infinity };
    for (let go = 1; go <= starts && !stop; go++) {
      // every third start is short, every third one middle, every third one long: hills lie at very different lengths
      const from = go === 1 ? begin : clean(begin.map((_, c) => (c < q ? Math.log(0.05 * Math.sqrt(d)) + (((2 * go) % 3 + chance.next()) / 3) * Math.log(100) : c === q ? 0.5 * chance.normal() : Math.log(0.05) + chance.next() * Math.log(20))));
      if (world && go > 1) { others.push({ label: `start ${go - 1}`, path, tone: ['a', 'b', 'c', 'd', 'e', 'f', 'g'][go - 2] }); path = []; }
      let last = null;
      for (const r of lbfgs(box, from, { rounds: params.rounds, tol: 1e-7 })) {
        theta = clean(r.theta); last = r;
        if (world) path.push(spot(theta));
        if (r.round) step++;
        if (r.value < best.loss) best = { loss: r.value, theta, go };
        if (!look) { stop = yield { phase: 'climb', step, of, values: nums(theta, r.value) }; if (stop) break; continue; }
        if (!r.round && go === 1) continue;
        if (r.round > 12 && r.round % 4 && !r.done) continue;
        if (go > 1 && r.round > 1 && r.round % 3 && !r.done) continue;
        evidence(part, theta, grad);
        stop = yield* show1(r.round, params.rounds, theta, r.value, grad, r.round ? `Start ${go}, round ${r.round}: ${told(theta)}. log p / n is now ${say(-r.value)}.` : `Start ${go}: ${told(theta)}, drawn by chance. log p / n is ${say(-r.value)}.`, 'climb', { eta: say(r.step), 'g_ell': say(-grad[0]), g_f: say(-grad[q]), g_n: say(-grad[q + 1]) }, false);
        if (stop) break;
      }
      if (!last) break;
    }
    if (!best.theta) best = { loss: loss0, theta: begin, go: 1 };
  }

  const state = yield* finish(best.theta, step, best.loss, stop);
  if (stop) return state;
  step++;
  if (!look) { yield { phase: 'done', step: Math.min(step, of), of, values: nums(best.theta, best.loss) }; return state; }
  evidence(part, best.theta, grad);
  if (world && way !== 'fixed') path.push(spot(best.theta));
  const order = each ? Array.from(state.lengths, (_, j) => j).sort((a, b) => state.lengths[a] - state.lengths[b]) : null;
  const text = way === 'fixed' ? `${few < n ? `The answers use all ${n} rows, the picture shows ${few}. With these ${few} log p / n` : `${few} rows are known, log p / n`} is ${say(-best.loss)}. The settings stay as they were: ${told(best.theta)}.`
    : `${starts > 1 ? `Start ${best.go} of ${starts} ends highest` : 'The best settings are kept'}: ${told(best.theta)}. log p / n rose from ${say(-loss0)} to ${say(-best.loss)}.${each ? ` ${word(order[0])} counts most.` : ''}${few < n ? ` Learned from ${few} of ${n} rows${each ? '.' : ', the answers use all.'}` : ''}`;
  step = Math.min(step, of);
  yield* show1(0, 0, best.theta, best.loss, grad, text, 'evidence', { n: few, 'log p / n': say(-best.loss) }, true);
  return state;
}
/** dθ/dt = ∇ log p / n up to time T, by the pair of Bogacki and Shampine: two answers of order 2 and 3, whose difference sets the next step. */
function trueFlow(part, start, T, clean) {
  const c = start.length, out = [start], slope = (th) => { const g = new Float64Array(c); evidence(part, th, g); return g.map((v) => -v); }, go = (h, ...list) => clean(z.map((v, i) => v + h * list.reduce((s, [w, k]) => s + w * k[i], 0)));
  let z = start, t = 0, h = 0.1, a = slope(z);
  for (let looks = 1; t < T && looks < 240;) {
    h = Math.min(h, T - t);
    const b = slope(go(h, [1 / 2, a])), e = slope(go(h, [3 / 4, b])), next = go(h, [2 / 9, a], [1 / 3, b], [4 / 9, e]), last = slope(next);
    let off = 0;
    for (let i = 0; i < c; i++) off = Math.max(off, Math.abs(h * ((-5 / 72) * a[i] + b[i] / 12 + e[i] / 9 - last[i] / 8)));
    looks += 3;
    if (off <= 1e-3) { t += h; z = next; a = last; out.push(z); }
    h *= Math.min(3, Math.max(0.2, 0.8 * Math.cbrt(1e-3 / (off + 1e-12))));
  }
  return out;
}

export default {
  slug: 'gaussian-process',
  task: 'regression',
  needs: { y: 'number', rows: [2, 2000], features: [1, 500] },
  params: [
    { id: 'kernel', label: 'Kernel', sign: 'k', kind: 'choice', choices: [['rbf', 'Gauss bell'], ['matern52', 'Matérn 5/2'], ['matern32', 'Matérn 3/2'], ['matern12', 'Matérn 1/2']], def: 'rbf', say: 'How smooth the curves are: the bell makes the smoothest, Matérn 1/2 the roughest.' },
    { id: 'length', label: 'Length', sign: '\\ell', kind: 'number', min: 0.05, max: 10, step: 0.01, def: 1, log: true, say: 'How far a row reaches, in deviations of a column. Here the climb begins.' },
    { id: 'signal', label: 'Signal', sign: '\\sigma_f', kind: 'number', min: 0.1, max: 10, step: 0.01, def: 1, log: true, say: 'How far the curve goes up and down, in deviations of y. Here the climb begins.' },
    { id: 'noise', label: 'Noise', sign: '\\sigma_n', kind: 'number', min: 0.01, max: 3, step: 0.01, def: 1, log: true, say: 'How far rows lie off the curve, in deviations of y. Here the climb begins.' },
    { id: 'each', label: 'A length for each column', kind: 'switch', def: false, ways: ['ascent', 'lbfgs'], say: 'A column that says nothing gets a great length, and so it drops out by itself.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.01, max: 3, step: 0.01, def: 0.5, log: true, ways: ['ascent'], say: 'How far each round goes uphill.' },
    { id: 'rounds', label: 'Most rounds', sign: 'T', kind: 'whole', min: 1, max: 300, step: 1, def: 100, ways: ['ascent', 'lbfgs'], say: 'The climb ends here even if the slope is not zero yet.' },
    { id: 'starts', label: 'Starts', kind: 'whole', min: 1, max: 8, step: 1, def: 3, ways: ['lbfgs'], say: 'The likelihood can have several hills. The highest end is kept.' },
  ],
  ways: [
    { id: 'ascent', label: 'Climb the likelihood', say: 'Steps along the slope make the settings fit the rows better and better.' },
    { id: 'lbfgs', label: 'L-BFGS, several starts', say: 'Learns the bend of the hill from its steps, and tries again from other places.' },
    { id: 'fixed', label: 'Settings as they are', say: 'Only the rows are taken in. Length, signal and noise stay where you put them.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const m = Math.min(n, CLIMB), q = params.each && d > 1 && way !== 'fixed' ? 2.5 * d : 0, one = m ** 3 * 0.75 + m * m * (35 + q) + 2e4, looks = way === 'fixed' ? 1 : way === 'ascent' ? params.rounds + 2 : params.starts * Math.min(params.rounds * 1.6, 90);
    const places = d === 1 ? 96 : 588, land = Math.min(m, LAND), draw = look ? 100 * (m * m * places * 0.7 + m * places * (40 + 3 * d) + m ** 3 / 4) * 0.6 + 25 * (2 * land ** 3 + land * land * 30 + 25 * 22 * land * 20) + (way === 'ascent' && m <= 110 ? 240 * one : 0) + 3e7 : 0;
    return { ops: looks * one + n ** 3 / 3 + n * n * (40 + 2 * d) + 30 * n * d + draw + 3e6, bytes: 8 * (n * n * 1.1 + 4 * m * m + 6 * n * d + 10 * n) + 2e7 + (look ? 3e7 + 8 * m * places : 0) };
  },
  grads({ X, y, n, d, params }) {
    const S = standardise(X, n, d, true), t = standardise(y, n, 1, true).X, part = { Z: S.X, t, n, d, kernel: params.kernel };
    const list = [{ name: `log p by length, signal and noise, ${params.kernel}`, kernel: params.kernel }, ...Object.keys(SHAPES).map((kernel) => ({ name: `log p, ${kernel}`, kernel }))].map(({ name, kernel }) => ({ name, start: Float64Array.of(0.2, 0.1, -0.7), f: (th, g) => evidence({ ...part, kernel, D: pairs(S.X, n, d) }, th, g) }));
    const more = Float64Array.from({ length: n * 3 }, (_, i) => Math.sin(i * i * 0.37 + 1)), own = { ...part, Z: more, d: 3 };
    return [...list, ...Object.keys(SHAPES).map((kernel) => ({ name: `log p by a length for each of three columns, ${kernel}`, start: Float64Array.of(0.3, -0.2, 0.6, 0.1, -0.7), f: (th, g) => evidence({ ...own, kernel }, th, g) }))];
  },
  train,
  predict,
  /** How often new rows fall into the band, and how likely they were. */
  score(state, { X, y, n }) {
    if (!n || !y) return {};
    const m = Math.min(n, 1000), p = predict(state, X.subarray(0, m * state.d), m), s = unsure(state, X.subarray(0, m * state.d), m);
    let inside = 0, sum = 0;
    for (let i = 0; i < m; i++) { const e = (y[i] - p[i]) / s[i]; if (Math.abs(e) <= SURE) inside++; sum += 0.5 * (TAU + e * e) + Math.log(s[i]); }
    return { coverage: inside / m, surprise: sum / m };
  },
  scoreNames: { surprise: { label: 'Mean of −log p for a row', better: 'down', form: 'number' } },
  save: ({ X, alpha, mean, scale, middle, size, kernel, lengths, signal, noise }) => ({ rows: Array.from(X), alpha: Array.from(alpha), mean: Array.from(mean), scale: Array.from(scale), middle, size, kernel, lengths: Array.from(lengths), signal, noise }),
  load({ rows, alpha, mean, scale, middle, size, kernel, lengths, signal, noise }) {
    const state = { X: Float64Array.from(rows), alpha: Float64Array.from(alpha), d: mean.length, mean: Float64Array.from(mean), scale: Float64Array.from(scale), middle, size, kernel, lengths: Float64Array.from(lengths), signal, noise };
    return { ...state, A: wide(state, state.X, alpha.length, state.d), T: null };
  },
};
