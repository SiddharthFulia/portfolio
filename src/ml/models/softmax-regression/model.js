// Softmax regression: one weighted sum for every class, and the softmax turns them into shares that sum to 1. The true classes are made as
// likely as possible. Four ways: gradient descent, batches with momentum, Newton's method with the full table of second derivatives, L-BFGS.
import { axpy, dot, solveSpd } from '../../core/linalg.js';
import { batches, standardise } from '../../core/data.js';
import { lbfgs, makeOptimiser, schedules } from '../../core/optim.js';
import { columnsOf, fieldOf, fitTo, flowOf, rk4, say, sayPair, someRows, surfaceOf, thin } from '../../core/fit.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const TABLE = 420;                                       // up to so many weights Newton's table is written out, above it is only multiplied
const cutTo = (name, most) => (name.length > most ? `${name.slice(0, most - 1).trimEnd()}…` : name), short = (name) => cutTo(name, 22);

/** Scores to shares in place, e^z / Σ e^z. The greatest score is taken off first, so nothing overflows. Gives log Σ e^z. */
function softmax(z, from, k) {
  let top = -Infinity, sum = 0;
  for (let c = 0; c < k; c++) if (z[from + c] > top) top = z[from + c];
  for (let c = 0; c < k; c++) { const e = Math.exp(z[from + c] - top); z[from + c] = e; sum += e; }
  for (let c = 0; c < k; c++) z[from + c] /= sum;
  return top + Math.log(sum);
}

/**
 * J = −(1/n) Σ log p(true class) + λ/2 Σ w², without the fixed numbers b in the second sum. W has k rows of d weights and b. Fills grad, and if given
 * P (the shares of all rows) and tally.right (rows whose true class has the greatest share).
 */
function lossAt(X, y, n, d, k, lambda, W, grad, { rows = null, P = null, tally = null } = {}) {
  const m = rows ? rows.length : n, w = d + 1, p = new Float64Array(k);
  let sum = 0, right = 0;
  grad?.fill(0);
  for (let i = 0; i < m; i++) {
    const r = rows ? rows[i] : i, q = r * d, t = y[r];
    let best = 0;
    for (let c = 0, o = 0; c < k; c++, o += w) { let z = W[o + d]; for (let j = 0; j < d; j++) z += W[o + j] * X[q + j]; p[c] = z; if (z > p[best]) best = c; }
    const z = p[t];
    sum += softmax(p, 0, k) - z;
    if (best === t) right++;
    if (P) P.set(p, i * k);
    if (grad) for (let c = 0, o = 0; c < k; c++, o += w) { const e = p[c] - (c === t ? 1 : 0); for (let j = 0; j < d; j++) grad[o + j] += e * X[q + j]; grad[o + d] += e; }
  }
  let size = 0;
  for (let c = 0, o = 0; c < k; c++, o += w) for (let j = 0; j < w; j++) { const v = W[o + j]; if (grad) grad[o + j] = grad[o + j] / m + (j < d ? lambda * v : 0); if (j < d) size += v * v; }
  if (tally) tally.right = right / m;
  return sum / m + (lambda / 2) * size;
}

const plain = (W, S, d, k) => ({ W: Float64Array.from(W), d, k, mean: S.mean, scale: S.scale });
/** n × k shares. */
function proba({ W, d, k, mean, scale }, X, n) {
  const P = new Float64Array(n * k), w = d + 1, x = new Float64Array(d);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) x[j] = (X[i * d + j] - mean[j]) / scale[j];
    for (let c = 0, o = 0; c < k; c++, o += w) { let z = W[o + d]; for (let j = 0; j < d; j++) z += W[o + j] * x[j]; P[i * k + c] = z; }
    softmax(P, i * k, k);
  }
  return P;
}
function predict(state, X, n) {
  const { k } = state, P = proba(state, X, n), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let best = 0; for (let c = 1; c < k; c++) if (P[i * k + c] > P[i * k + best]) best = c; out[i] = best; }
  return out;
}

/* ── Newton: the second derivatives ── */
// The k × k blocks are H(a, b) = (1/n) Σ pₐ(δₐᵦ − pᵦ) x xᵀ, with a 1 behind every x. The same vector added to all classes changes no share, so H is flat in
// those directions. τ(1/k) for every pair of classes lifts them, and because the slopes have no part in them the step stays the same.
function* tableOf(X, n, d, k, lambda, P) {
  const w = d + 1, m = k * w, H = new Float64Array(m * m), B = new Float64Array(w * w);
  let work = 0;
  for (let a = 0; a < k; a++) for (let b = a; b < k; b++) {
    B.fill(0);
    for (let i = 0; i < n; i++) {
      const s = (P[i * k + a] * ((a === b ? 1 : 0) - P[i * k + b])) / n, q = i * d;
      if (s === 0) continue;
      for (let j = 0; j < d; j++) { const v = s * X[q + j], o = j * w; for (let l = j; l < d; l++) B[o + l] += v * X[q + l]; B[o + d] += v; }
      B[w * w - 1] += s;
    }
    for (let j = 0; j < w; j++) for (let l = j; l < w; l++) { const v = B[j * w + l]; for (const [r, c] of [[a * w + j, b * w + l], [a * w + l, b * w + j], [b * w + l, a * w + j], [b * w + j, a * w + l]]) H[r * m + c] = v; }
    work += n * w * w;
    if (work > 1.5e8) { work = 0; yield null; }
  }
  let lift = 0;
  for (let j = 0; j < m; j++) { if (j % w < d) H[j * m + j] += lambda; lift += H[j * m + j] / m; }
  for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) for (let j = 0; j < w; j++) H[(a * w + j) * m + b * w + j] += (lift || 1) / k;
  return H;
}
// H·v without the table: for every row u = x·Vᵀ, then p∘u − p(p·u), then back to the weights
function bend(X, n, d, k, lambda, P, v, out) {
  const w = d + 1, u = new Float64Array(k);
  out.fill(0);
  for (let i = 0; i < n; i++) {
    const q = i * d;
    let mean = 0;
    for (let c = 0, o = 0; c < k; c++, o += w) { let s = v[o + d]; for (let j = 0; j < d; j++) s += v[o + j] * X[q + j]; u[c] = s; mean += P[i * k + c] * s; }
    for (let c = 0, o = 0; c < k; c++, o += w) { const e = (P[i * k + c] * (u[c] - mean)) / n; for (let j = 0; j < d; j++) out[o + j] += e * X[q + j]; out[o + d] += e; }
  }
  for (let c = 0, o = 0; c < k; c++, o += w) for (let j = 0; j < d; j++) out[o + j] += lambda * v[o + j];
}
/** H·x = g by conjugate gradients, which need only products H·v. The steps stop when what is left is small beside the slope. */
function* solveByProducts(X, n, d, k, lambda, P, g) {
  const m = g.length, x = new Float64Array(m), r = Float64Array.from(g), v = Float64Array.from(g), Hv = new Float64Array(m), each = 4 * n * m;
  let rr = dot(r, r), work = 0;
  const end = rr * Math.min(0.01, Math.sqrt(rr)) ** 2;     // rough at first and finer near the goal, where it pays
  for (let s = 0; s < 2 * m && s < 1000 && rr > end; s++) {
    bend(X, n, d, k, lambda, P, v, Hv);
    const c = dot(v, Hv);
    if (!(c > 0)) break;
    axpy(rr / c, v, x); axpy(-rr / c, Hv, r);
    const now = dot(r, r), f = now / rr;
    for (let i = 0; i < m; i++) v[i] = r[i] + f * v[i];
    rr = now; work += each;
    if (work > 1.5e8) { work = 0; yield null; }
  }
  return x;
}

/* ── Pictures ── */
// The loss over two weights of class a, all others fixed: of the other classes only log Σ e^z matters, so one look costs little.
function slice(F, t, m, d, k, lambda, W, a, i, j) {
  const w = d + 1, base = new Float64Array(m), rest = new Float64Array(m), truth = new Float64Array(m), z = new Float64Array(k);
  let fixed = 0;
  for (let c = 0; c < k; c++) for (let l = 0; l < d; l++) if (c !== a || (l !== i && l !== j)) fixed += (lambda / 2) * W[c * w + l] ** 2;
  for (let r = 0; r < m; r++) {
    for (let c = 0; c < k; c++) { let s = W[c * w + d]; for (let l = 0; l < d; l++) s += W[c * w + l] * F[r * d + l]; z[c] = s; }
    truth[r] = z[t[r]];
    base[r] = z[a] - W[a * w + i] * (i < d ? F[r * d + i] : 1) - W[a * w + j] * (j < d ? F[r * d + j] : 1);
    let top = -Infinity, s = 0;
    for (let c = 0; c < k; c++) if (c !== a && z[c] > top) top = z[c];
    for (let c = 0; c < k; c++) if (c !== a) s += Math.exp(z[c] - top);
    rest[r] = top + Math.log(s);
  }
  const at = (u, v, r) => base[r] + u * (i < d ? F[r * d + i] : 1) + v * (j < d ? F[r * d + j] : 1);
  return {
    loss(u, v) { let s = 0; for (let r = 0; r < m; r++) { const q = at(u, v, r), top = Math.max(q, rest[r]); s += top + Math.log1p(Math.exp(-Math.abs(q - rest[r]))) - (t[r] === a ? q : truth[r]); } return s / m + fixed + (lambda / 2) * ((i < d ? u * u : 0) + (j < d ? v * v : 0)); },
    slope(u, v) {
      let p = 0, q = 0;
      for (let r = 0; r < m; r++) { const e = 1 / (1 + Math.exp(rest[r] - at(u, v, r))) - (t[r] === a ? 1 : 0); p += e * (i < d ? F[r * d + i] : 1); q += e * (j < d ? F[r * d + j] : 1); }
      return [-p / m - (i < d ? lambda * u : 0), -q / m - (j < d ? lambda * v : 0)];
    },
  };
}

function painter({ X, y, n, d, k, columns, names, show, params, data }, S, Z) {
  const rows = someRows(n, 1200), flat = d === 1, all = columnsOf(X, n, d, show), w = d + 1, x = Float64Array.from(rows, (r) => all.x[r]), c = Float64Array.from(rows, (r) => y[r]), { lambda } = params;
  const up = flat ? Float64Array.from(rows, (r) => y[r] / (k - 1)) : Float64Array.from(rows, (r) => all.y[r]), box = flat ? { ...fitTo({ x, y: up }), y0: -0.12, y1: 1.12 } : fitTo({ x, y: up });
  const few = someRows(n, 400), m = few.length, F = new Float64Array(m * d), t = new Float64Array(m);
  for (let i = 0; i < m; i++) { t[i] = y[few[i]]; for (let j = 0; j < d; j++) F[i * d + j] = Z[few[i] * d + j]; }
  // where it will end, for the part of the bowl that is drawn
  let goal = null;
  for (const r of lbfgs((T, g) => lossAt(F, t, m, d, k, lambda, T, g), new Float64Array(k * w), { rounds: 25, tol: 1e-6 })) goal = r.theta;
  // the row that is watched: right in the end, and the hardest of those
  const P = new Float64Array(m * k), path = [];
  lossAt(F, t, m, d, k, lambda, goal, null, { P });
  let pick = 0, least = Infinity;
  for (let i = 0; i < m; i++) { const p = P[i * k + t[i]]; let top = 0; for (let g = 0; g < k; g++) top = Math.max(top, P[i * k + g]); if (p >= top && p < least) { least = p; pick = i; } }
  const row = few[pick], own = y[row], i = flat ? 0 : show[0], j = flat || show[1] === show[0] ? d : show[1], name = (l) => `${l === d ? 'fixed number' : `weight of ${short(columns[l])}`} for ${short(names[own])}`;
  const lit = rows.indexOf(row), classes = Array.from({ length: k }, (_, g) => g), some = k <= 16 ? classes : classes.slice(0, 16);
  // with many columns: those whose weights will differ most
  const spreadOf = (l) => { let s = 0; for (let g = 0; g < k; g++) s += goal[g * w + l] ** 2; return s; }, cols = Array.from({ length: d }, (_, l) => l);
  if (d > 16) { const s = cols.map(spreadOf); cols.sort((a, b) => s[b] - s[a] || a - b); cols.length = 16; cols.sort((a, b) => a - b); }
  const [wide, high] = data?.picture ?? [0, 0], drawn = wide * high === d && k <= 64;
  const fine = k > 2 && k * d <= 60 ? 1.5 : 1;            // small cells keep the borders between more than two classes straight
  let ranges = null, smooth = null, still = null;
  return {
    row, own, number: (data?.rows?.[row] ?? row) + 1, lit: lit < 0 ? null : [lit],
    plane(state, whole) {
      const view = whole ? { ...(d > 2 ? { title: 'Two of the columns, all others at their mean' } : {}), points: { x, y: up, c }, axes: { x: columns[show[0]], y: flat ? 'probability' : columns[show[1]] } } : {};
      if (flat) { const at = Float64Array.from({ length: 61 }, (_, q) => box.x0 + (q / 60) * (box.x1 - box.x0)), Q = proba(state, at, 61); view.lines = some.map((g) => ({ points: Array.from(at, (v, q) => [v, Q[q * k + g]]), tone: TONES[g % 8], label: names[g] })); }
      else view.field = fieldOf((G, q) => predict(state, G, q), box, 64 * fine, 48 * fine, { d, show, base: S.mean, classes: true, proba: (G, q) => proba(state, G, q), k });
      return view;
    },
    shares(p) { const list = classes.slice(); if (k > 16) { list.sort((a, b) => p[b] - p[a] || a - b); list.length = 16; } return { title: `Row ${this.number}, in truth ${short(names[own])}: share of each class`, limit: 1, items: list.map((g) => ({ label: names[g], value: p[g], tone: g === own ? 'good' : 'quiet' })) }; },
    /** ∂pₐ / ∂zᵦ = pₐ(δₐᵦ − pᵦ) for the watched row. */
    jacobian(p) { const s = k <= 12 ? classes : classes.slice(0, 12), q = s.length, v = new Float64Array(q * q); for (let a = 0; a < q; a++) for (let b = 0; b < q; b++) v[a * q + b] = p[a] * ((a === b ? 1 : 0) - p[b]); return { title: 'How each share changes with each score', rows: q, cols: q, values: v, tone: 'two-sided', numbers: q <= 5, rowNames: s.map((g) => `p ${short(names[g])}`), colNames: s.map((g) => `z ${short(names[g])}`) }; },
    weights(W) { const v = new Float64Array(some.length * cols.length); some.forEach((g, a) => cols.forEach((l, b) => { v[a * cols.length + b] = W[g * w + l]; })); return { title: d > 16 ? 'Weights, the 16 columns that matter most' : 'Weights', rows: some.length, cols: cols.length, values: v, tone: 'two-sided', numbers: some.length * cols.length <= 30, rowNames: some.map((g) => short(names[g])), colNames: cols.map((l) => short(columns[l])) }; },
    /** With rows that are pictures the weights of each class are one too: grey is 0, light speaks for the class, dark against it. */
    faces(W) {
      if (!drawn) return {};
      let most = 1e-12;
      for (let g = 0; g < k; g++) for (let l = 0; l < d; l++) most = Math.max(most, Math.abs(W[g * w + l]));
      const v = new Uint8Array(k * d);
      for (let g = 0; g < k; g++) for (let l = 0; l < d; l++) v[g * d + l] = 127.5 + (127 * W[g * w + l]) / most;
      return { 'pictures:weights': { title: 'The weights of each class as a picture', w: wide, h: high, count: k, values: v, captions: names.slice(0, k) } };
    },
    /** The bowl over two weights of the class of the watched row, the steps, and the gradient flow by Runge and Kutta's method. */
    bowl(W, whole) {
      const u = own * w + i, v = own * w + j;
      if (whole) {
        let trace = 0;
        for (let r = 0; r < F.length; r++) trace += (F[r] * F[r]) / m;
        const f = (q, _, out) => { lossAt(F, t, m, d, k, lambda, q, out); for (let r = 0; r < out.length; r++) out[r] = -out[r]; }, top = 0.5 * (trace + 1) + lambda, steps = 160;
        smooth = rk4(f, W, Math.min((params.rate || 1) * params.rounds, (2.4 * steps) / top), steps).map((q) => [q[u], q[v]]);
        const g = [goal[u], goal[v]], r = fitTo([smooth, [g, [-0.35 * g[0], -0.35 * g[1]], [1.2 * g[0], 1.2 * g[1]], [0.3, 0.3], [-0.3, -0.3]]], { air: 0.15 }), { loss, slope } = slice(F, t, m, d, k, lambda, goal, own, i, j), axes = { x: name(i), y: name(j) };
        ranges = { x: [r.x0, r.x1], y: [r.y0, r.y1] };
        still = { surface: { title: 'The loss over two weights', ...surfaceOf(loss, ranges, 37, 37), axes, others: [{ label: 'gradient flow', path: smooth }] }, flow: { title: 'The flow downhill', ...ranges, axes, arrows: flowOf(slope, ranges, 17, 13) } };
      }
      const inside = (q, [l, h]) => Math.min(h, Math.max(l, q));
      path.push([inside(W[u], ranges.x), inside(W[v], ranges.y)]);
      const here = { at: path[path.length - 1] };
      return { surface: { ...(whole ? still.surface : {}), ...here, path: path.slice() }, flow: { ...(whole ? still.flow : {}), ...here, paths: [{ points: smooth, tone: 'quiet', label: 'gradient flow', dash: true }, { points: path.slice(), tone: 'main', label: 'the steps' }] } };
    },
  };
}

function* train(input) {
  const { X, y, n, d, classes: k, names, columns, params, way, rng, look } = input, { lambda, rate } = params, S = standardise(X, n, d, params.scale), Z = S.X, w = d + 1, m = k * w, tally = {};
  const rounds = way === 'newton' ? Math.min(params.rounds, 60) : params.rounds, heavy = n * m > 20000, each = 3 * n * (m + 8 * k), W = new Float64Array(m), G = new Float64Array(m), P = way === 'newton' ? new Float64Array(n * k) : null;
  let loss = lossAt(Z, y, n, d, k, lambda, W, G, { tally, P }), slope = Math.sqrt(dot(G, G)), step = 0;
  const first = loss, values = () => ({ loss, slope, accuracy: tally.right }), pack = () => plain(W, S, d, k);

  const paint = look ? painter({ ...input, k }, S, Z) : null, row = look ? paint.row : 0, own = look ? paint.own : 0, number = look ? paint.number : 0, told = short(names[own] ?? ''), p = new Float64Array(k), z = new Float64Array(k);
  const ask = () => { for (let c = 0; c < k; c++) { let s = W[c * w + d]; for (let j = 0; j < d; j++) s += W[c * w + j] * Z[row * d + j]; z[c] = s; } p.set(z); softmax(p, 0, k); return p[own]; };
  const draw = (whole = false) => { const s = pack(); ask(); return { plane: paint.plane(s, whole), bars: paint.shares(p), 'matrix:jacobian': paint.jacobian(p), 'matrix:weights': paint.weights(W), ...paint.faces(W), ...paint.bowl(W, whole) }; };
  const three = (v) => { const list = Array.from({ length: k }, (_, c) => c).filter((c) => c !== own).sort((a, b) => v[b] - v[a] || a - b).slice(0, 2); return [own, ...list]; };
  if (yield look
    ? { phase: 'start', step, of: rounds, eq: 'objective', put: { J: say(loss) }, values: values(), views: draw(true), say: `All weights are 0, so each of the ${k} classes gets the share ${say(1 / k)}. The log loss is ${say(loss)}, the logarithm of ${k}.` }
    : { phase: 'start', step, of: rounds, values: values() }) return pack();

  /* what one round does, told at the watched row */
  function* tell() {
    ask();
    const frame = (phase, more) => ({ phase, step, of: rounds, values: values(), ...more }), list = three(z), up = three(p)[1], g = { c: 0, j: 0, v: 0 };
    if (yield frame('scores', { eq: 'score', put: { 'z_{ik}': say(z[own]) }, views: { plane: { lit: paint.lit } }, say: `Row ${number} is ${told}. Its scores: ${list.map((c) => `${short(names[c])} (${say(z[c])})`).join(', ')}.` })) return true;
    if (yield frame('share', { eq: 'softmax', put: { 'p_{ik}': say(p[own]) }, views: { bars: paint.shares(p), 'matrix:jacobian': paint.jacobian(p) }, say: `The softmax turns them into shares: ${list.map((c) => `${short(names[c])} (${say(p[c])})`).join(', ')}.` })) return true;
    if (yield frame('miss', { eq: 'miss', put: { 'p_{ik}': say(p[own]), 't_{ik}': 1 }, say: `The share of ${told} should be 1, so its score is pushed up by ${say(1 - p[own])}. That of ${short(names[up])} is pushed down by ${say(p[up])}.` })) return true;
    for (let c = 0; c < k; c++) for (let j = 0; j < d; j++) if (Math.abs(G[c * w + j]) > Math.abs(g.v)) Object.assign(g, { c, j, v: G[c * w + j] });
    return yield frame('slope', { eq: 'slope', put: { '\\partial J / \\partial w_{kj}': say(g.v) }, say: `The mean over all rows is the slope. Steepest is the ${params.scale ? 'scaled weight' : 'weight'} of ${short(columns[g.j])} for ${short(names[g.c])}, with ${say(g.v)}.` });
  }

  const keep = look ? thin(rounds, 100) : null, many = way === 'batch' ? Math.ceil(n / Math.min(n, params.size)) : 1, fast = way === 'batch' ? makeOptimiser('momentum', { rate, momentum: params.beta }, m) : null, mine = fast ? new Float64Array(m) : null;
  const walk = way === 'lbfgs' ? lbfgs((T, g) => lossAt(Z, y, n, d, k, lambda, T, g, { tally }), W, { rounds, tol: 1e-9 }) : null, lowest = Float64Array.from(W);
  let best = loss, calm = 0, stop = false, seen = 1;
  walk?.next();
  for (let round = 1, t = 0; round <= rounds; round++) {
    const near = look && round <= 3, was = look ? ask() : 0;
    if (near && (yield* tell())) break;
    const before = loss;
    let length = 1, work = 0, ended = false;
    if (way === 'newton') {
      const rest = () => brief(round - 1);
      const solving = m <= TABLE ? tableOf(Z, n, d, k, lambda, P) : solveByProducts(Z, n, d, k, lambda, P, G);
      let found = solving.next();
      while (!found.done) { if (!look && (yield rest())) return pack(); found = solving.next(); }
      const dir = m <= TABLE ? solveSpd(found.value, G, m) : found.value, start = Float64Array.from(W);
      let tries = 0;
      for (; tries < 40; tries++, length /= 2) {
        for (let i = 0; i < m; i++) W[i] = start[i] - length * dir[i];
        loss = lossAt(Z, y, n, d, k, lambda, W, G, { P, tally }); work += each;
        if (loss <= before + 1e-14 * Math.abs(before)) break;
        if (!look && work > 1.5e8) { work = 0; if (yield brief(round - 1, before)) { W.set(start); return pack(); } }
      }
      if (tries === 40) { W.set(start); loss = lossAt(Z, y, n, d, k, lambda, W, G, { P, tally }); length = 0; }
    } else if (walk) {
      const found = walk.next();
      if (found.value) { W.set(found.value.theta); length = found.value.step; ended = found.value.done; } else ended = true;
      loss = lossAt(Z, y, n, d, k, lambda, W, G, { tally });
    } else {
      if (fast) {
        for (const rows of batches(n, params.size, rng)) {
          lossAt(Z, y, n, d, k, lambda, W, mine, { rows });
          fast(W, mine, schedules.cosine(t++, rounds * many, rate));
          work += 3 * rows.length * (m + 8 * k) + 4 * m;
          if (!look && work > 1.5e8) { work = 0; if (yield brief(round - 1)) { stop = true; break; } }
        }
      } else axpy(-rate, G, W);
      loss = lossAt(Z, y, n, d, k, lambda, W, G, { tally });
    }
    slope = Math.sqrt(dot(G, G)); step = round;
    const lost = !(loss < 1e3 * (first + 1));
    if (lost) { W.set(lowest); loss = lossAt(Z, y, n, d, k, lambda, W, G, { tally }); slope = Math.sqrt(dot(G, G)); } else if (loss <= best) { best = loss; lowest.set(W); }
    calm = Math.abs(before - loss) <= 1e-15 * (1 + loss) ? calm + 1 : 0; seen++;
    const over = stop || lost || ended || length === 0 || slope <= 1e-10 || round === rounds || (way !== 'batch' && calm >= 3);
    if (over && loss > best && !lost) { W.set(lowest); loss = lossAt(Z, y, n, d, k, lambda, W, G, { tally }); slope = Math.sqrt(dot(G, G)); }
    if (look ? near || over || keep(round) : over || heavy || round % 50 === 0) {
      const frame = { phase: over ? 'done' : PHASE[way], step: round, of: rounds, values: values() };
      if (look) {
        const views = draw(), now = p[own], pair = sayPair(was, now);
        Object.assign(frame, { views }, over
          ? { eq: 'objective', put: { J: say(loss) }, say: lost ? 'The steps are too long: the loss grows instead of falling. The best weights so far are kept.' : `After ${seen === 2 ? '1 round' : `${seen - 1} rounds`} the loss is ${say(loss)}, equal shares have ${say(first)}. ${say(100 * tally.right)} % of the training rows are right.` }
          : way === 'newton' ? { eq: 'newton', put: { H: `${m} × ${m}` }, say: `Round ${round}: ${m} × ${m} second derivatives set the step${length < 1 ? `, cut to ${say(length)} of its length` : ''}. Row ${number} ${pair} for ${told}, the loss is ${say(loss)}.` }
            : walk ? { eq: 'lbfgs', put: { alpha: say(length) }, say: `Round ${round}: ${round === 1 ? 'the first step follows the slope' : round === 2 ? 'the last step tells how the slope bends' : `the last ${Math.min(10, round - 1)} steps tell how the slope bends`}. Row ${number} ${pair} for ${told}, the loss is ${say(loss)}.` }
              : { eq: fast ? 'momentum' : 'step', put: { eta: rate }, say: `Round ${round}${fast ? `, ${many} ${many === 1 ? 'batch' : 'batches'}` : ''}: row ${number} ${pair} for ${told}. The loss is ${say(loss)}.` });
      }
      if (yield frame) break;
    }
    if (over) break;
  }
  if (loss > best) W.set(lowest);
  return pack();

  function brief(at, now = loss) { return { phase: PHASE[way], step: at, of: rounds, values: { loss: now, slope, accuracy: tally.right } }; }
}
const PHASE = { descent: 'step', batch: 'step', newton: 'jump', lbfgs: 'guess' };

/* ── Rows in pieces: the batches come out of them, whichever way is chosen for data in memory ── */
const stream = {
  passes: [1, 20, 3], exact: false,
  rows: ({ d, classes }) => [1, Math.max(256, Math.min(65536, Math.floor(1.2e8 / (4 * classes * (d + 9)))))],
  begin({ d, classes: k, params, way, stats, names, columns, show }) {
    const on = params.scale, m = k * (d + 1);
    return { way, d, k, names, columns, show, t: 0, loss: Math.log(k), W: new Float64Array(m), v: new Float64Array(m), mean: on ? Float64Array.from(stats.mean) : new Float64Array(d), scale: on ? Float64Array.from(stats.scale, (s) => (s > 0 ? s : 1)) : new Float64Array(d).fill(1), params: { rate: params.rate, beta: params.beta, size: params.size, lambda: params.lambda } };
  },
  first: (s, { rows }) => ({ phase: 'start', values: { loss: s.loss }, eq: 'objective', put: { J: say(s.loss) }, say: `About ${rows} rows come in pieces. All ${s.k} classes start with the same share, ${say(1 / s.k)}.` }),
  piece(s, { X, y, n }, { step, steps, look, rng }) {
    const { d, k, names, columns, show, W, v, mean, scale, params: { rate, beta, size, lambda } } = s, m = W.length, G = new Float64Array(m), tally = {}, Z = new Float64Array(n * d), share = (q) => Math.min(1, Math.max(0, (step + q) / Math.max(1, steps)));
    const phase = s.way === 'newton' || s.way === 'lbfgs' ? 'slope' : 'step';         // these two need all rows at once: in pieces they learn with batches too
    if (!n) return { phase, values: { loss: s.loss }, ...(look ? { say: 'All rows of this part are held back for the test, so there is nothing new to learn from.' } : {}) };
    for (let i = 0, q = 0; i < n; i++) for (let j = 0; j < d; j++, q++) Z[q] = (X[q] - mean[j]) / scale[j];
    const order = rng.order(n);
    let sum = 0, right = 0;
    for (let from = 0; from < n; from += size) {
      const rows = order.subarray(from, Math.min(n, from + size)), now = lossAt(Z, y, n, d, k, lambda, W, G, { rows, tally }), a = schedules.cosine(share(from / n), 1, rate);
      if (!(now < 1e6)) break;
      sum += now * rows.length; right += tally.right * rows.length; s.t++;
      for (let i = 0; i < m; i++) { v[i] = beta * v[i] + G[i]; W[i] -= a * v[i]; }
    }
    s.loss = sum / n;
    const views = {};
    if (look) {
      if (!s.box) { const all = columnsOf(X, n, d, show), few = someRows(n, 800), x = Float64Array.from(few, (i) => all.x[i]), z = Float64Array.from(few, (i) => (d === 1 ? y[i] / (k - 1) : all.y[i])); s.box = fitTo({ x, y: z }); views.plane = { points: { x, y: z, c: Float64Array.from(few, (i) => y[i]) }, axes: { x: columns[show[0]], y: d === 1 ? 'class' : columns[show[1]] } }; }
      if (d > 1) { const now = plain(W, s, d, k); views.plane = { ...views.plane, field: fieldOf((G, q) => predict(now, G, q), s.box, 48, 36, { d, show, base: mean, classes: true, proba: (G, q) => proba(now, G, q), k }) }; }
      if (d <= 16 && k <= 16) { const values = new Float64Array(k * d); for (let c = 0; c < k; c++) for (let j = 0; j < d; j++) values[c * d + j] = W[c * (d + 1) + j]; views['matrix:weights'] = { title: 'Weights', rows: k, cols: d, values, tone: 'two-sided', numbers: k * d <= 30, rowNames: names.map(short), colNames: columns.map(short) }; }
    }
    return { phase, values: { loss: s.loss, accuracy: right / n }, ...(look ? { views, eq: 'momentum', put: { '\\eta_t': say(schedules.cosine(share(0), 1, rate)) }, say: `${n} more rows, ${s.t} ${s.t === 1 ? 'step' : 'steps'} so far${phase === 'slope' ? ', taken in small batches' : ''}. Before they were learned, ${say((100 * right) / n)} % of them got their true class.` } : {}) };
  },
  end: ({ W, d, k, mean, scale }) => plain(W.every(Number.isFinite) ? W : new Float64Array(W.length), { mean, scale }, d, k),
  keep: ({ box, ...rest }) => rest,
  back: (kept) => kept,
};

export default {
  slug: 'softmax-regression',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'lambda', label: 'Hold weights small', sign: '\\lambda', kind: 'number', min: 0.000001, max: 1, step: 0.000001, def: 0.001, log: true, say: 'A price on large weights. Without it they grow without end when the classes can be separated.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 10, step: 0.001, def: 0.5, log: true, ways: ['descent', 'batch'], say: 'How far each step goes downhill.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 5, max: 2000, step: 5, def: 200, log: true, say: 'How many times all rows are seen. Newton and L-BFGS stop earlier when the slope is 0.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 1, max: 512, step: 1, def: 32, log: true, ways: ['batch'], say: 'How many rows decide one step.' },
    { id: 'beta', label: 'Momentum', sign: '\\beta', kind: 'number', min: 0, max: 0.99, step: 0.01, def: 0.9, ways: ['batch'], say: 'How much of the last step is kept in the next one.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1 before the training.' },
  ],
  ways: [
    { id: 'descent', label: 'Gradient descent', say: 'All rows decide each step downhill.' },
    { id: 'batch', label: 'Batches with momentum', say: 'A few rows decide each step, and every step keeps some of the last one.' },
    { id: 'newton', label: 'Newton', say: 'All second derivatives together say where the lowest point should be.' },
    { id: 'lbfgs', label: 'L-BFGS', say: 'The last ten steps stand in for the second derivatives.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look, classes: k = 3 }) {
    const w = d + 1, m = k * w, pass = n * (3 * m + 25 * k + 20), seen = look ? 3e7 + 110 * 3072 * k * (1.3 * w + 20) + 750 * 400 * (3 * m + 25 * k) + 2000 * 400 * 30 : 0;
    const table = m <= TABLE ? (k * (k + 1)) / 2 * n * (0.7 * w * w + 10) + m * m * m * 0.5 : 300 * n * (4 * m + 10 * k), walk = way === 'newton' ? Math.min(25, params.rounds) * (table + 1.5 * pass) : way === 'lbfgs' ? Math.min(params.rounds, 150) * (2.2 * pass + 50 * m) : way === 'batch' ? params.rounds * (2.4 * pass + (n / params.size) * (12 * m + 400) + 15 * n) : params.rounds * (pass + 3 * m);
    return { ops: walk + n * d * 15 + seen + 1e5, bytes: 8 * n * d + (way === 'newton' ? 8 * n * k + (m <= TABLE ? 24 * m * m : 0) : 16 * n) + 300 * m + 3e6 + (look ? 3e7 : 0) };
  },
  grads: ({ X, y, n, d, classes: k, rng }) => [
    ...[0.1, 0].map((lambda) => ({ name: `log loss, lambda ${lambda}`, start: Float64Array.from({ length: k * (d + 1) }, () => rng.normal()), f: (W, grad) => lossAt(X, y, n, d, k, lambda, W, grad) })),
    // the Jacobian of the softmax, one share after the other
    ...Array.from({ length: k }, (_, a) => ({ name: `share of class ${a + 1}`, start: Float64Array.from({ length: k }, () => rng.normal()), f(z, grad) { const p = Float64Array.from(z); softmax(p, 0, k); for (let b = 0; b < k; b++) grad[b] = p[a] * ((a === b ? 1 : 0) - p[b]); return p[a]; } })),
  ],
  train,
  predict,
  proba,
  stream,
  save: ({ W, d, k, mean, scale }) => ({ weights: Array.from({ length: k }, (_, c) => Array.from(W.subarray(c * (d + 1), c * (d + 1) + d))), b: Array.from({ length: k }, (_, c) => W[c * (d + 1) + d]), mean: Array.from(mean), scale: Array.from(scale) }),
  load: ({ weights, b, mean, scale }) => ({ W: Float64Array.from(weights.flatMap((row, c) => [...row, b[c]])), d: mean.length, k: weights.length, mean: Float64Array.from(mean), scale: Float64Array.from(scale) }),
};
