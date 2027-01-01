// Regularisation: how flexible may a model be? The true curve is known here, so the same model is trained on many samples of it, and the
// error on new rows is taken apart into bias (wrong on average), variance (another answer for every sample) and noise.
// Five ways to hold a flexible model back: fewer columns, a penalty on squares, a penalty on sizes, noise on the columns, more rows.
import { dot, eigSym, gram, matVec, solveSpd, tMatVec } from '../../core/linalg.js';
import { flowOf, say as three } from '../../core/fit.js';

const SHAPES = { wave: (x) => Math.sin(1.5 * Math.PI * x), step: (x) => Math.tanh(6 * x), bump: (x) => 1.6 / (1 + 12 * x * x) - 0.6 };
const say = (v, digits = 3) => three(v, Math.abs(v) < 0.001 ? 2 : digits);
const PLACES = 100, CURVES = 10;                       // places where curves are compared, curves that are drawn

/** m places at equal distances in −1 … 1, each in the middle of its cell. */
const places = (m) => Float64Array.from({ length: m }, (_, i) => -1 + (2 * i + 1) / m);
/** The columns: a one, then √(2j+1)·Pⱼ(x) with the Legendre polynomials Pⱼ. Over −1 … 1 they have mean 0, spread 1 and are not alike. */
function columnsAt(x, p) {
  const c = p + 1, n = x.length, A = new Float64Array(n * c);
  for (let i = 0; i < n; i++) {
    let a = 1, b = x[i];
    A[i * c] = 1;
    for (let j = 1; j < c; j++) { A[i * c + j] = Math.sqrt(2 * j + 1) * b; const next = ((2 * j + 1) * x[i] * b - j * a) / (j + 1); a = b; b = next; }
  }
  return A;
}

/**
 * The matrix S (c × n) with θ = S·y for the smallest 1/(2n) Σ(y − Aθ)² + λ/2 Σⱼ θⱼ², j ≥ 1. Only the columns 0 … q are used.
 * If there are fewer rows than unknowns and no penalty: the shortest θ.
 */
function smoother(A, n, c, q, lam) {
  const k = q + 1, B = k === c ? A : cut(A, n, c, k), M = gram(B, n, k), S = new Float64Array(c * n);
  for (let a = 0; a < k * k; a++) M[a] /= n;
  for (let j = 1; j < k; j++) M[j * k + j] += lam;
  const { values, vectors } = eigSym(M, k);
  for (let e = 0; e < k; e++) {
    if (!(values[e] > 1e-11 * values[0])) continue;
    const v = vectors.subarray(e * k, e * k + k), u = matVec(B, v, n, k);
    for (let j = 0; j < k; j++) { const f = v[j] / values[e] / n; if (f !== 0) for (let i = 0; i < n; i++) S[j * n + i] += f * u[i]; }
  }
  return S;
}
function cut(A, n, c, k) {
  const B = new Float64Array(n * k);
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) B[i * k + j] = A[i * c + j];
  return B;
}

/** Coordinate descent for 1/(2n) Σ(y − Aθ)² + λ Σⱼ |θⱼ|, j ≥ 1, from G = AᵀA/n and r = Aᵀy/n. theta is the start and gets the answer. */
function lasso(G, r, c, lam, theta, { most = 4000, tol = 1e-10 } = {}) {
  const g = new Float64Array(c);                       // what is left of r
  for (let j = 0; j < c; j++) g[j] = r[j] - dot(G.subarray(j * c, j * c + c), theta);
  let sweeps = 0;
  for (let moved = Infinity; sweeps < most && moved > tol; sweeps++) {
    moved = 0;
    for (let j = 0; j < c; j++) {
      const own = G[j * c + j], old = theta[j], z = g[j] + own * old;
      const now = j === 0 ? z / own : Math.sign(z) * Math.max(0, Math.abs(z) - lam) / own, way = now - old;
      if (way === 0 || !(own > 0)) continue;
      theta[j] = now;
      for (let k = 0; k < c; k++) g[k] -= way * G[j * c + k];
      if (Math.abs(way) > moved) moved = Math.abs(way);
    }
  }
  return sweeps;
}

/**
 * The same answers for all strengths at once. Between two corners the weights of the lasso are straight lines in λ, so the path is walked from the
 * strongest to the weakest penalty, corner by corner: a weight joins, or one reaches 0 and leaves. Gives one row of c weights for each of `lams`
 * (weak to strong). lasso() goes over them once more, so an unlucky corner costs time and no accuracy.
 */
function lassoPath(G, r, c, lams) {
  const p = c - 1, out = new Float64Array(lams.length * c), C = new Float64Array(p * p), corr = new Float64Array(p), w = new Float64Array(p), on = [];
  for (let i = 0; i < p; i++) { corr[i] = r[i + 1] - G[i + 1] * r[0]; for (let j = 0; j < p; j++) C[i * p + j] = G[(i + 1) * c + j + 1] - G[i + 1] * G[j + 1]; }    // the free first weight is taken out
  const note = (k) => { let b = r[0]; for (let j = 0; j < p; j++) { out[k * c + j + 1] = w[j]; b -= G[j + 1] * w[j]; } out[k * c] = b; };
  let lam = 0, first = 0, left = -1, k = lams.length - 1;
  for (let j = 0; j < p; j++) if (Math.abs(corr[j]) > lam) { lam = Math.abs(corr[j]); first = j; }
  for (; k >= 0 && lams[k] >= lam; k--) note(k);
  if (k < 0) return out;
  on.push(first);
  for (let turn = 0; turn < 20 * p && k >= 0 && on.length; turn++) {
    const m = on.length, A = new Float64Array(m * m), sign = Float64Array.from(on, (j) => Math.sign(corr[j]) || 1);
    for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) A[a * m + b] = C[on[a] * p + on[b]];
    const go = solveSpd(A, sign, m), pull = new Float64Array(p);
    for (let j = 0; j < p; j++) for (let a = 0; a < m; a++) pull[j] += C[j * p + on[a]] * go[a];
    let way = lam, who = -1, leaves = false;
    for (let j = 0; j < p; j++) {
      if (on.includes(j)) { const a = on.indexOf(j), t = -w[j] / go[a]; if (t > 1e-14 && t < way && w[j] !== 0) { way = t; who = a; leaves = true; } continue; }
      const least = j === left ? 1e-9 * lam : 1e-14;      // the one that has just left stands on a border: only the other one counts for it
      for (const t of [(lam - corr[j]) / (1 - pull[j]), (lam + corr[j]) / (1 + pull[j])]) if (t > least && t < way) { way = t; who = j; leaves = false; }
    }
    const from = Float64Array.from(w);
    for (; k >= 0 && lams[k] >= lam - way; k--) { for (let a = 0; a < m; a++) w[on[a]] = from[on[a]] + (lam - lams[k]) * go[a]; note(k); }
    for (let a = 0; a < m; a++) w[on[a]] = from[on[a]] + way * go[a];
    for (let j = 0; j < p; j++) corr[j] -= way * pull[j];
    lam -= way; left = -1;
    if (who < 0) break;
    if (leaves) { left = on[who]; w[left] = 0; on.splice(who, 1); } else on.push(who);
  }
  for (; k >= 0; k--) note(k);
  return out;
}

/** The columns with fresh noise of deviation s on copies of every row (not on the column of ones), as G = ÃᵀÃ/m and the matrix S. */
function noisy(A, n, c, s, copies, rng) {
  const m = n * copies, G = new Float64Array(c * c), sum = new Float64Array(c * n), row = new Float64Array(c);
  for (let t = 0; t < copies; t++) for (let i = 0; i < n; i++) {
    row[0] = 1;
    for (let j = 1; j < c; j++) row[j] = A[i * c + j] + s * rng.normal();
    for (let a = 0; a < c; a++) { const v = row[a]; sum[a * n + i] += v / m; for (let b = a; b < c; b++) G[a * c + b] += (v * row[b]) / m; }
  }
  for (let a = 1; a < c; a++) for (let b = 0; b < a; b++) G[a * c + b] = G[b * c + a];
  const { values, vectors } = eigSym(G, c), S = new Float64Array(c * n);
  for (let e = 0; e < c; e++) {
    if (!(values[e] > 1e-11 * values[0])) continue;
    const v = vectors.subarray(e * c, e * c + c), u = new Float64Array(n);
    for (let j = 0; j < c; j++) for (let i = 0; i < n; i++) u[i] += v[j] * sum[j * n + i];
    for (let j = 0; j < c; j++) { const f = v[j] / values[e]; for (let i = 0; i < n; i++) S[j * n + i] += f * u[i]; }
  }
  return { G, S };
}

/** The settings that are tried, one after the other. */
function ladder(way, { top, rows, tries }) {
  const even = (low, high, k) => Array.from({ length: k }, (_, i) => low + (high - low) * (i / (k - 1)));
  const base = { q: top, lam: 0, n: rows, s: 0 };
  if (way === 'size') return Array.from({ length: top + 1 }, (_, q) => ({ ...base, q, at: q, name: q === 0 ? 'No column' : q === 1 ? '1 column' : `${q} columns` }));
  if (way === 'data') {
    const from = Math.log10(rows), list = [...new Set(even(from, from + 1.5, tries).map((v) => Math.round(10 ** v)))];
    return list.map((n) => ({ ...base, n, at: Math.log10(n), name: `${say(n)} rows` }));
  }
  return even(-4, way === 'l1' ? 0 : 0.5, tries).map((e) => {
    const lam = 10 ** e;
    if (way === 'noise') return { ...base, s: Math.sqrt(lam), lam: 0, at: Math.log10(Math.sqrt(lam)), name: `Noise of ${say(Math.sqrt(lam))}` };
    return { ...base, lam, at: e, name: `λ = ${say(lam)}` };
  });
}
const AXIS = { size: 'number of columns', l2: 'log₁₀ of λ', l1: 'log₁₀ of λ', noise: 'log₁₀ of the noise', data: 'log₁₀ of the rows' };

/**
 * One setting, trained on all samples. Y: samples × n. Gives the weights of every sample, the curves over the grid P, and bias², variance,
 * the error on the rows trained on, the error counted on new rows, and for the linear ways the exact expectation of bias² + variance.
 */
function trainAll({ set, way, A, Y, P, truth, sigma, lams, copies, rng }) {
  const { n, q, lam, s } = set, c = P.length / PLACES, B = Y.length / n, thetas = new Float64Array(B * c), curves = new Float64Array(B * PLACES);
  let S = null, G = null;
  if (way === 'l1') { G = gram(A, n, c); for (let a = 0; a < c * c; a++) G[a] /= n; } else if (way === 'noise') ({ S, G } = noisy(A, n, c, s, copies, rng)); else S = smoother(A, n, c, q, lam);
  let train = 0;
  for (let b = 0; b < B; b++) {
    const y = Y.subarray(b * n, b * n + n), theta = thetas.subarray(b * c, b * c + c);
    if (S) matVec(S, y, c, n, theta);
    else { const r = tMatVec(A, y, n, c); for (let j = 0; j < c; j++) r[j] /= n; theta.set(lassoPath(G, r, c, lams)); lasso(G, r, c, lam, theta); }
    matVec(P, theta, PLACES, c, curves.subarray(b * PLACES, b * PLACES + PLACES));
    for (let i = 0; i < n; i++) { let e = -y[i]; for (let j = 0; j < c; j++) e += A[i * c + j] * theta[j]; train += (e * e) / n / B; }
  }
  const mean = new Float64Array(PLACES), swing = new Float64Array(PLACES);
  for (let b = 0; b < B; b++) for (let i = 0; i < PLACES; i++) mean[i] += curves[b * PLACES + i] / B;
  let bias = 0, variance = 0, fresh = 0;
  const news = rng.fork('new rows');
  for (let i = 0; i < PLACES; i++) {
    let v = 0;
    for (let b = 0; b < B; b++) { const f = curves[b * PLACES + i]; v += (f - mean[i]) ** 2 / B; fresh += (truth[i] + sigma * news.normal() - f) ** 2 / B / PLACES; }
    bias += (mean[i] - truth[i]) ** 2 / PLACES; variance += v / PLACES; swing[i] = Math.sqrt(v);
  }
  const exact = S ? expected(S, P, n, truth, sigma) : null, twin = way === 'noise' ? expected(smoother(A, n, c, c - 1, s * s), P, n, truth, sigma) : null;
  return { ...(twin ? { twin: twin.bias + twin.variance + sigma * sigma } : {}), thetas, curves, mean, swing, bias, variance, train, fresh, exact, total: bias + variance + sigma * sigma, G };
}

/** f̂ = P·S·y is linear in y, so bias² and variance are known without any sample: the mean is P·S·f, the variance σ²·Σ(P·S)². */
function expected(S, P, n, truth, sigma) {
  const c = P.length / PLACES, f = Float64Array.from(places(n), truth.f), H = new Float64Array(n), out = { bias: 0, variance: 0 };
  for (let i = 0; i < PLACES; i++) {
    H.fill(0);
    for (let j = 0; j < c; j++) { const v = P[i * c + j]; for (let r = 0; r < n; r++) H[r] += v * S[j * n + r]; }
    out.bias += (dot(H, f) - truth[i]) ** 2 / PLACES; out.variance += (sigma * sigma * dot(H, H)) / PLACES;
  }
  return out;
}

/* ── the pictures ── */
function painter({ way, list, P, c, truth, sigma, samples }) {
  const x = places(PLACES), f = Array.from(x, (v, i) => [v, truth[i]]), line = (F, b = 0) => Array.from(x, (v, i) => [v, F[b * PLACES + i]]);
  const at = list.map((s) => s.at), done = { bias: [], variance: [], total: [], fresh: [], twin: [] };
  return {
    points: (px, y) => ({ title: 'Rows and curves', points: { x: Float64Array.from(px), y: Float64Array.from(y) }, axes: { x: 'x', y: 'y' } }),
    truth: { points: f, tone: 'good', label: 'the truth' },
    line,
    fits: (one, mean) => [...Array.from({ length: Math.min(CURVES, samples) }, (_, b) => ({ points: line(one.curves, b), tone: 'quiet' })), { points: f, tone: 'good', label: 'the truth' }, ...(mean ? [{ points: line(one.mean), tone: 'main', label: `mean of ${samples} curves` }] : [])],
    series(one, now) {
      if (one) { done.bias.push(one.bias); done.variance.push(one.variance); done.total.push(one.total); done.fresh.push(one.fresh); if (one.twin !== undefined) done.twin.push(one.twin); }
      return {
        title: 'Error on new rows', x: at, axes: { x: AXIS[way], y: 'mean squared error' }, at: now,
        lines: [
          { label: 'bias²', y: done.bias.slice(), tone: 'a' }, { label: 'variance', y: done.variance.slice(), tone: 'b' },
          { label: 'bias² + variance + noise', y: done.total.slice(), tone: 'main' }, { label: 'counted on new rows', y: done.fresh.slice(), tone: 'quiet', dash: true },
          ...(way === 'noise' ? [{ label: 'penalty on squares, λ = noise²', y: done.twin.slice(), tone: 'c', dash: true }] : []),
        ],
      };
    },
    bars(thetas) {
      const B = thetas.length / c;
      return {
        title: 'Weights',
        items: Array.from({ length: c - 1 }, (_, k) => {
          const j = k + 1;
          let m = 0, v = 0;
          for (let b = 0; b < B; b++) m += thetas[b * c + j] / B;
          for (let b = 0; b < B; b++) v += (thetas[b * c + j] - m) ** 2 / B;
          const s = Math.sqrt(v);
          return { label: `column ${j}`, value: m, low: m - s, high: m + s, tone: m < 0 ? 'b' : 'a' };
        }),
      };
    },
  };
}

/**
 * The pull on the two weights that matter most to the truth, for the first sample: dθ/dt = −∇L(θ) − λθ (or − λ·sign θ). The others stand at
 * their best. With squares the way from 0 is known exactly through the eigenvectors, with sizes it is walked in very small steps.
 */
function current({ way, A, y, n, c, two: [a, b], real, paths }) {
  const G0 = gram(A, n, c), r = tMatVec(A, y, n, c);
  for (let k = 0; k < G0.length; k++) G0[k] /= n;
  for (let j = 0; j < c; j++) r[j] /= n;
  const u = Math.max(0.15, Math.abs(real[a])) * 1.7, v = Math.max(0.15, Math.abs(real[b])) * 1.7, su = Math.sign(real[a]) || 1, sv = Math.sign(real[b]) || 1;
  const x = su > 0 ? [-0.35 * u, u] : [-u, 0.35 * u], yy = sv > 0 ? [-0.35 * v, v] : [-v, 0.35 * v], inside = (w, [l, h]) => Math.min(h, Math.max(l, w));
  const spot = (t) => [inside(t[a], x), inside(t[b], yy)];
  return (set, theta, own) => {
    const G = own?.G ?? G0, rr = own?.r ?? r, { q, lam } = set, free = (j) => j <= q, pull = (j) => (j > 0 ? lam : 0), walk = [], size = way === 'l1';
    const slope = (t, out) => {                         // −∇L(θ) without the penalty
      for (let j = 0; j < c; j++) out[j] = free(j) ? rr[j] - dot(G.subarray(j * c, j * c + c), t) : 0;
      return out;
    };
    if (size) {
      const t = new Float64Array(c), g = new Float64Array(c), h = 0.01;
      for (let k = 0; k <= 1200; k++) {
        if (k % 30 === 0) walk.push(spot(t));
        slope(t, g);
        for (let j = 0; j < c; j++) { const z = t[j] + h * g[j]; t[j] = j === 0 ? z : Math.sign(z) * Math.max(0, Math.abs(z) - h * lam); }
      }
    } else {
      const k = q + 1, M = new Float64Array(k * k);
      for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) M[i * k + j] = G[i * c + j] + (i === j ? pull(i) : 0);
      const { values, vectors } = eigSym(M, k), part = Float64Array.from(values, (_, e) => dot(vectors.subarray(e * k, e * k + k), rr, k));
      for (let s = 0; s <= 48; s++) {
        const time = 30 * (s / 48) ** 3, t = new Float64Array(c);
        for (let e = 0; e < k; e++) { const g = values[e] > 1e-11 * values[0] ? (part[e] * -Math.expm1(-values[e] * time)) / values[e] : part[e] * time; for (let j = 0; j < k; j++) t[j] += g * vectors[e * k + j]; }
        walk.push(spot(t));
      }
    }
    const t = Float64Array.from(theta), g = new Float64Array(c);
    const arrows = flowOf((p, w) => {
      t[a] = p; t[b] = w; slope(t, g);
      const soft = (j, z) => (!free(j) ? 0 : size ? g[j] - lam * Math.sign(z) : g[j] - lam * z);
      return [soft(a, p), soft(b, w)];
    }, { x, y: yy }, 15, 11);
    paths.push(spot(theta));
    return {
      title: 'Two weights', x, y: yy, arrows, at: spot(theta), axes: { x: `weight of column ${a}`, y: `weight of column ${b}` },
      paths: [{ points: paths.slice(), tone: 'quiet', label: 'answers so far', dash: true }, { points: walk, tone: 'main', label: 'the flow from 0' }],
    };
  };
}

function* train({ params, way, rng, look, data }) {
  const given = way !== 'data' && data?.Y?.length === params.samples ? Float64Array.from(data.Y.flat()) : null;     // rows from outside, for comparing with others
  const { top, noise: sigma, samples } = params, f = SHAPES[params.shape] ?? SHAPES.wave, c = top + 1, list = ladder(way, params);
  const grid = places(PLACES), truth = Float64Array.from(grid, f), P = columnsAt(grid, top);
  truth.f = f;
  const starts = look ? Math.min(3, samples) : 0, of = (look ? 2 : 1) * list.length + starts + 1;
  const draw = (n) => {                                 // every sample: the same places, new noise on y
    const x = places(n), Y = given ?? new Float64Array(samples * n);
    if (!given) for (let b = 0; b < samples; b++) { const e = rng.fork(`sample ${b}`); for (let i = 0; i < n; i++) Y[b * n + i] = f(x[i]) + sigma * e.normal(); }
    return { x, Y, A: columnsAt(x, top) };
  };
  let now = draw(list[0].n), step = 0, best = null, first = null, ended = false;
  const table = [], paint = look ? painter({ way, list, P, c, truth, sigma, samples }) : null;
  const pack = () => {
    const one = best ?? first, t = (k) => table.map((r) => r[k]);
    return { way, theta: one ? one.thetas.slice(0, c) : new Float64Array(c), best: best?.set.at ?? list[0].at, at: t('at'), bias: t('bias'), variance: t('variance'), train: t('train'), total: t('total'), fresh: t('fresh'), ...(table.every((r) => r.expected !== null) ? { expected: t('expected') } : {}) };
  };
  let flow = null;
  if (look) {
    const fine = places(4000), F = columnsAt(fine, top), real = tMatVec(F, Float64Array.from(fine, f), 4000, c), order = Array.from({ length: top }, (_, j) => j + 1).sort((a, b) => Math.abs(real[b]) - Math.abs(real[a]) || a - b);
    for (let j = 0; j < c; j++) real[j] /= 4000;
    const paths = [], aim = Float64Array.from(real);
    let two = null;
    const choose = (theta) => {                         // the two that matter most. With sizes: the one that matters most, and the one that only follows the noise
      let idle = 0;
      if (way === 'l1') for (let j = 1; j <= top; j++) if (Math.abs(real[j]) < 0.05 * Math.abs(real[order[0]]) && (!idle || Math.abs(theta[j]) > Math.abs(theta[idle]))) idle = j;
      if (idle) aim[idle] = theta[idle] * 0.75;
      return [order[0], idle || order[1]].sort((a, b) => a - b);
    };
    flow = top > 1 ? (set, one, s) => current({ way, A: s.A, y: s.Y.subarray(0, set.n), n: set.n, c, two: (two ??= choose(one.thetas)), real: aim, paths })(set, one.thetas.subarray(0, c), one.G && way === 'noise' ? { G: one.G, r: one.r } : null) : () => undefined;
  }
  const view = (o) => { for (const k in o) if (o[k] === undefined) delete o[k]; return o; };

  /* the first sample, and the first answers one after the other */
  const open = trainAll({ set: list[0], way, A: now.A, Y: now.Y, P, truth, sigma, lams: [list[0].lam], copies: params.copies, rng: rng.fork('try 0') });
  if (way === 'noise') open.r = pulled(now, list[0].n, c);
  first = { ...open, set: list[0] };
  let middle = 0, alone = 0;
  for (let i = 0; i < list[0].n; i++) middle += now.Y[i] / list[0].n;
  for (let i = 0; i < list[0].n; i++) alone += (now.Y[i] - middle) ** 2 / list[0].n;
  if (yield look
    ? { phase: 'draw', step, of, say: `Sample 1: ${list[0].n} rows around the true curve, each with chance noise of deviation ${say(sigma)}.`, eq: 'rows', put: { n: list[0].n, sigma }, values: { loss: alone }, views: view({ plane: { ...paint.points(now.x, now.Y.subarray(0, list[0].n)), lines: [paint.truth] }, series: paint.series(null, list[0].at), bars: paint.bars(new Float64Array(c)), flow: flow(list[0], open, now) }) }
    : { phase: 'draw', step, of, values: { loss: alone } }) return pack();
  for (let b = 0; b < starts && !ended; b++) {
    const n = list[0].n, y = now.Y.subarray(b * n, b * n + n), theta = open.thetas.subarray(b * c, b * c + c);
    step++;
    let e = 0;
    for (let i = 0; i < n; i++) { let d = -y[i]; for (let j = 0; j < c; j++) d += now.A[i * c + j] * theta[j]; e += (d * d) / n; }
    ended = yield {
      phase: 'draw', step, of, say: `${list[0].name}: trained on sample ${b + 1}, the curve misses its own ${n} rows by ${say(Math.sqrt(e))}. Another sample, another curve.`, eq: 'model', put: { p: list[0].q },
      values: { loss: e },
      views: { plane: { ...paint.points(now.x, y), lines: [paint.truth, { points: paint.line(open.curves, b), tone: 'main', label: `curve of sample ${b + 1}` }] }, bars: paint.bars(theta) },
    };
  }

  const law = { size: 'objective', l2: 'ridge', l1: 'lasso', noise: 'noise', data: 'objective' }[way];
  for (let k = 0; k < list.length && !ended; k++) {
    const set = list[k];
    if (set.n * samples !== now.Y.length) now = draw(set.n);
    const one = k ? trainAll({ set, way, A: now.A, Y: now.Y, P, truth, sigma, lams: [set.lam], copies: params.copies, rng: rng.fork(`try ${k}`) }) : open;
    if (way === 'noise') one.r = pulled(now, set.n, c);
    table.push({ at: set.at, bias: one.bias, variance: one.variance, train: one.train, total: one.total, fresh: one.fresh, expected: one.exact ? one.exact.bias + one.exact.variance : null });
    if (!best || one.total < best.total) best = { ...one, set };
    const values = { loss: one.train, held: one.total, bias: one.bias, variance: one.variance };
    if (look) {
      let zero = 0;
      for (let t = 0; t < samples * c; t++) if (t % c && one.thetas[t] === 0) zero++;
      step++;
      ended = yield {
        phase: 'train', step, of, values, eq: law, put: way === 'size' ? { p: set.q, n: set.n } : way === 'data' ? { n: set.n } : way === 'noise' ? { s: say(set.s) } : { lambda: say(set.lam) },
        say: `${set.name}: ${samples} samples give ${samples} curves. At the right end they swing by ±${say(one.swing[PLACES - 1])}, in the middle by ±${say(one.swing[PLACES / 2])}.${way === 'l1' ? ` On average ${say(zero / samples, 2)} of ${top} ${top === 1 ? 'weight is' : 'weights are'} 0.` : ''}`,
        views: view({ plane: { ...paint.points(now.x, now.Y.subarray(0, set.n)), lines: paint.fits(one, false) }, bars: paint.bars(one.thetas), series: { at: set.at }, flow: flow(set, one, now) }),
      };
      if (ended) break;
    }
    step++;
    ended = yield look
      ? { phase: 'measure', step, of, values, eq: 'split', put: { 'B^2': say(one.bias), V: say(one.variance), 'sigma^2': say(sigma * sigma) }, say: `${set.name}: bias² ${say(one.bias)}, variance ${say(one.variance)}, noise ${say(sigma * sigma)}. Together the error on new rows is ${say(one.total)}.`, views: { plane: { lines: paint.fits(one, true) }, series: paint.series(one, set.at) } }
      : { phase: 'measure', step, of, values };
  }
  const last = table[table.length - 1], start = table[0];
  if (!ended) {
    yield look
      ? { phase: 'choose', step: of, of, values: { loss: best.train, held: best.total, bias: best.bias, variance: best.variance }, eq: 'split', put: { 'B^2': say(best.bias), V: say(best.variance), 'sigma^2': say(sigma * sigma) },
        say: `Kept: ${best.set.name.replace(/^[NL](?=o)/, (s) => s.toLowerCase())}, with the lowest error on new rows, ${say(best.total)}. The first setting had ${say(start.total)}, the last ${say(last.total)}.`,
        views: view({ plane: { ...paint.points(places(best.set.n), best.set.n === now.x.length ? now.Y.subarray(0, best.set.n) : draw(best.set.n).Y.subarray(0, best.set.n)), lines: paint.fits(best, true) }, bars: paint.bars(best.thetas), series: { at: best.set.at } }) }
      : { phase: 'choose', step: of, of, values: { loss: best.train, held: best.total, bias: best.bias, variance: best.variance } };
  }
  return pack();
}
// Aᵀy/n of the first sample, what the noisy copies pull to on average
function pulled({ A, Y }, n, c) { const r = tMatVec(A, Y.subarray(0, n), n, c); for (let j = 0; j < c; j++) r[j] /= n; return r; }

/** The two objectives with their slopes: 1/(2n) Σ(Aθ − y)² + λ/2 Σθⱼ², or + λ Σ|θⱼ| (the first weight is free). */
function penalised(A, y, n, c, lam, size, theta, grad) {
  const e = matVec(A, theta, n, c);
  let sum = 0;
  for (let i = 0; i < n; i++) { e[i] -= y[i]; sum += (e[i] * e[i]) / (2 * n); }
  tMatVec(A, e, n, c, grad);
  for (let j = 0; j < c; j++) grad[j] /= n;
  for (let j = 1; j < c; j++) { sum += size ? lam * Math.abs(theta[j]) : (lam / 2) * theta[j] * theta[j]; grad[j] += size ? lam * Math.sign(theta[j]) : lam * theta[j]; }
  return sum;
}

export default {
  slug: 'regularisation',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'shape', label: 'True curve', kind: 'choice', choices: [['wave', 'A wave'], ['step', 'A soft step'], ['bump', 'A bump']], def: 'wave', say: 'Where the rows come from. The model never sees this curve, only rows around it.' },
    { id: 'top', label: 'Columns', sign: 'p', kind: 'whole', min: 1, max: 15, step: 1, def: 12, say: 'How many columns the model has at most. Each one has one bend more than the one before.' },
    { id: 'rows', label: 'Rows in a sample', sign: 'n', kind: 'whole', min: 8, max: 200, step: 1, def: 20, say: 'Few rows leave much room for chance. With more rows each way, this is where it starts.' },
    { id: 'noise', label: 'Noise on y', sign: '\\sigma', kind: 'number', min: 0, max: 1.5, step: 0.05, def: 0.4, say: 'How far the rows lie from the true curve.' },
    { id: 'samples', label: 'Samples', sign: 'B', kind: 'whole', min: 10, max: 500, step: 10, def: 200, say: 'How often the same training is done on new rows. More samples measure bias and variance better.' },
    { id: 'tries', label: 'Settings tried', kind: 'whole', min: 5, max: 41, step: 2, def: 21, ways: ['l2', 'l1', 'noise', 'data'], say: 'How finely the range from very weak to very strong is walked through.' },
    { id: 'copies', label: 'Noisy copies of each row', sign: 'K', kind: 'whole', min: 1, max: 100, step: 1, def: 30, ways: ['noise'], say: 'Each row is used this many times, every time with other noise on its columns.' },
  ],
  ways: [
    { id: 'l2', label: 'Penalty on squares (L2)', say: 'Large weights cost more. All weights become smaller, none becomes 0.' },
    { id: 'l1', label: 'Penalty on sizes (L1)', say: 'Every weight costs in proportion to its size. Weights of little use become exactly 0.' },
    { id: 'size', label: 'Fewer columns', say: 'From a model that is too simple to one that is too flexible.' },
    { id: 'noise', label: 'Noise on the columns', say: 'Each row is seen many times with a little noise. On average that is the penalty on squares.' },
    { id: 'data', label: 'More rows', say: 'The model stays as flexible as it is, and gets more to learn from.' },
  ],
  where: ['browser', 'server'],
  cost({ params: { top, rows, samples, tries, copies }, way, look }) {
    const c = top + 1, m = way === 'size' ? c : tries, n = way === 'data' ? Math.ceil(rows * 32) : rows, B = samples;
    const fit = way === 'l1' ? B * (60 * c * c + 2 * c * (c ** 3 / 3 + 800) + n * c) : way === 'noise' ? copies * rows * c * (c + 24) + 80 * c ** 3 + 2 * B * n * c + 4 * B * PLACES * (c + 12) : 40 * c ** 3 + 4 * n * c * c + B * n * c;
    return { ops: m * (fit + 4 * B * PLACES * (c + 12) + 3 * n * B * c + PLACES * n * c * 2 + 12 * B * n + (look ? 4e5 : 0)) + 2e6, bytes: 8 * (3 * B * n + 4 * B * PLACES + 4 * n * c + 2000 * c) + 2e6 + (look ? m * (CURVES + 2) * PLACES * 2 * 60 : 0) };
  },
  grads: ({ rng }) => {
    const n = 24, c = 7, A = columnsAt(places(n), c - 1), y = Float64Array.from(places(n), (x) => SHAPES.wave(x) + 0.4 * rng.normal()), start = () => Float64Array.from({ length: c }, () => { const v = rng.normal(); return v + Math.sign(v) * 0.2; });
    return [{ name: 'squares of the errors and of the weights', start: start(), f: (t, g) => penalised(A, y, n, c, 0.3, false, t, g) }, { name: 'squares of the errors and sizes of the weights', start: start(), f: (t, g) => penalised(A, y, n, c, 0.3, true, t, g) }];
  },
  train,
  /** The curve of sample 1 at the best setting. X has one column, x from −1 to 1. */
  predict: ({ theta }, X, n) => matVec(columnsAt(X.subarray(0, n), theta.length - 1), theta, n, theta.length),
  save: ({ theta, ...rest }) => ({ theta: Array.from(theta), ...rest }),
  load: ({ theta, ...rest }) => ({ theta: Float64Array.from(theta), ...rest }),
};
