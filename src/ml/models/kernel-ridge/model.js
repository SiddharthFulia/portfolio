// Kernel ridge regression: the answer is a sum of bumps, one on every row, and the sum must stay small.
// Three ways: solve the table of likenesses at once, walk downhill among functions, or put bumps on a few centres only.
import { apply, standardise } from '../../core/data.js';
import { eigSym } from '../../core/linalg.js';
import { fieldOf, fitTo, flowOf, say, sayPair, someRows, surfaceOf, thin } from '../../core/fit.js';
import { between, dotAt, down, enter, inLengths, kernelOf, tableOf, up } from '../_kernels/kernels.js';

const MOST = 2000;                                                  // so many rows the full table may have: n² numbers, n³/6 steps
const SEEN = 400;                                                   // up to here the table is taken apart into its directions for the pictures

/** Rows as the kernel reads them: on one scale and divided by the length. √d is in it, so that a length means the same in few and many columns. */
const ready = (X, n, d, { mean, scale, kernel, length }) => { const Z = apply(X, n, d, { mean, scale }); return kernel === 'poly' ? Z : inLengths(Z, n, d, length * Math.sqrt(d)); };

const predict = (state, X, n) => {
  const { A, m, alpha, middle, d } = state, k = kernelOf(state), Q = ready(X, n, d, state), out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = middle; for (let j = 0; j < m; j++) s += alpha[j] * k(Q, i * d, A, j * d, d); out[i] = s; }
  return out;
};

/** J(α) = ½|y − Kα|² + ½λ·αᵀKα and its gradient K((K + λ)α − y), for the test and for reading. */
function lossAt(K, y, n, lambda, alpha, grad) {
  const r = new Float64Array(n);
  let miss = 0, size = 0;
  for (let i = 0; i < n; i++) { const f = dotAt(K, i * n, alpha, 0, n), e = f - y[i]; miss += e * e; size += alpha[i] * f; r[i] = e + lambda * alpha[i]; }
  for (let i = 0; i < n; i++) grad[i] = dotAt(K, i * n, r, 0, n);
  return 0.5 * miss + 0.5 * lambda * size;
}

/* ── Pictures ── */
function painter({ X, y, n, d, columns, target, show }, base) {
  const rows = someRows(n, 1200), flat = d === 1, [u, v] = show, x = Float64Array.from(rows, (r) => X[r * d + u]), h = Float64Array.from(rows, (r) => (flat ? y[r] : X[r * d + v]));
  const box = fitTo({ x, y: h }, { air: flat ? 0.05 : 0.04 }), G = flat ? Float64Array.from({ length: 141 }, (_, i) => box.x0 + (i / 140) * (box.x1 - box.x0)) : null;
  const place = new Map(Array.from(rows, (r, i) => [r, i])), few = n <= SEEN, sorted = Array.from(someRows(n, 2000)).sort((a, b) => X[a * d + u] - X[b * d + u]), shown = Array.from(someRows(sorted.length, 24), (i) => sorted[i]);
  return {
    few, box,
    axes: { x: columns[u], y: flat ? target : columns[v] },
    points: (known = null) => ({ x, y: h, ...(flat ? { c: Float64Array.from(rows, (r) => (known && !known(r) ? -1 : 0)) } : { v: Float64Array.from(rows, (r) => y[r]) }) }),
    colours: (known) => (flat ? { points: { c: Float64Array.from(rows, (r) => (known(r) ? 0 : -1)) } } : {}),
    answer(state) {
      if (flat) { const p = predict(state, G, 141); return { lines: [{ points: Array.from(G, (g, i) => [g, p[i]]), tone: 'main', label: 'the answer' }] }; }
      return { field: fieldOf((Q, m) => predict(state, Q, m), box, n > 1000 ? 28 : 40, n > 1000 ? 21 : 30, { d, show, base: base.mean }) };
    },
    at: (r) => [X[r * d + u], flat ? y[r] : X[r * d + v]],
    lit: (r) => (place.has(r) ? [place.get(r)] : []),
    table(k, A) {
      const m = shown.length, V = new Float64Array(m * m);
      for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) V[i * m + j] = k(A, shown[i] * d, A, shown[j] * d, d);
      return { title: 'Likeness of rows', axes: { x: `${m} rows, by ${columns[u]}`, y: 'the same rows' }, rows: m, cols: m, values: V, tone: base.kernel === 'poly' ? 'two-sided' : 'one-sided' };
    },
    row: (r) => { const i = shown.indexOf(r); return i < 0 ? null : Array.from({ length: shown.length }, (_, j) => [i, j]); },
    bars(alpha, name) {
      const list = Array.from(alpha, (_, i) => i).sort((a, b) => Math.abs(alpha[b]) - Math.abs(alpha[a]) || a - b).slice(0, 14);
      return { title: 'Greatest weights', items: list.map((i) => ({ label: name(i), value: alpha[i], tone: alpha[i] < 0 ? 'b' : 'a' })) };
    },
  };
}

/**
 * The table taken apart: K = U·S·Uᵀ. Every direction is a function of length 1, and along each the descent is an equation of its own,
 * dh/dt = √s·(uᵀy) − (s + λ)·h, so the whole flow is known exactly.
 */
function directions(K, y, n, lambda, step = 0, rounds = 0) {
  const { values, vectors } = eigSym(K, n), s = values.map((v) => Math.max(0, v)), part = Float64Array.from(s, (_, j) => dotAt(vectors, j * n, y, 0, n));
  const goal = Float64Array.from(s, (v, j) => (Math.sqrt(v) * part[j]) / (v + lambda)), m = Math.min(n, 40);
  let b = Math.min(1, n - 1), most = -1;
  for (let j = 1; j < n; j++) if (s[j] < s[0] / 2.5 && Math.abs(goal[j]) * Math.sqrt(s[j]) > most) { most = Math.abs(goal[j]) * Math.sqrt(s[j]); b = j; }
  let low = 0;                                                      // J at the exact answer
  for (let j = 0; j < n; j++) low += (0.5 * part[j] * part[j] * lambda) / (s[j] + lambda);
  const T = step * rounds || 6 / (s[b] + lambda), curve = Array.from({ length: 81 }, (_, i) => { const t = T * (i / 80) ** 4; return [goal[0] * (1 - Math.exp(-(s[0] + lambda) * t)), goal[b] * (1 - Math.exp(-(s[b] + lambda) * t))]; });
  const far = fitTo([curve, [[2 * goal[0], 2 * goal[b]]]], { air: 0.15 }), x = [far.x0, far.x1], yy = [far.y0, far.y1], path = [], tell = (v) => say(v), axes = { x: `direction 1, eigenvalue ${tell(s[0])}`, y: `direction ${b + 1}, eigenvalue ${tell(s[b])}` };
  const inside = (v, [l, h]) => Math.min(h, Math.max(l, v)), coordinate = (alpha, j) => Math.sqrt(s[j]) * dotAt(vectors, j * n, alpha, 0, alpha.length);
  return {
    s, low, second: b,
    add(alpha) { path.push([inside(coordinate(alpha, 0), x), inside(coordinate(alpha, b), yy)]); },
    surface: (whole) => ({ ...(whole ? { title: 'J on two directions', ...surfaceOf((p, q) => (low + 0.5 * ((s[0] + lambda) * (p - goal[0]) ** 2 + (s[b] + lambda) * (q - goal[b]) ** 2)) / n, { x, y: yy }, 33, 33), axes, others: [{ label: 'gradient flow', path: curve }] } : {}), at: path[path.length - 1], path: path.slice() }),
    flow: (whole) => ({ ...(whole ? { title: 'Flow of the curve', x, y: yy, axes, arrows: flowOf((p, q) => [-(s[0] + lambda) * (p - goal[0]), -(s[b] + lambda) * (q - goal[b])], { x, y: yy }) } : {}), at: path[path.length - 1], paths: [{ points: curve, tone: 'quiet', label: 'gradient flow', dash: true }, { points: path.slice(), tone: 'main', label: step ? 'the steps' : 'the answers so far' }] }),
    /** How much of each direction of y is in the answer: by the formula, and after t rounds. */
    share: (t = null) => ({ title: 'What is kept of y', x: Float64Array.from({ length: m }, (_, j) => j + 1), axes: { x: 'direction, strongest first', y: 'share' }, lines: [{ label: 'exact answer, s / (s + λ)', y: Float64Array.from({ length: m }, (_, j) => s[j] / (s[j] + lambda)), tone: 'a', dash: t !== null }, ...(t === null ? [] : [{ label: `after ${t} rounds`, y: Float64Array.from({ length: m }, (_, j) => (s[j] / (s[j] + lambda)) * (1 - (1 - step * (s[j] + lambda)) ** t)).map((q) => Math.max(-2, Math.min(3, q))), tone: 'main' }])] }),
  };
}

/* ── The run ── */
function* train(input) {
  const { y, d, params, way, rng, look } = input, many = input.n > MOST && way !== 'centres';
  let { X, n } = input, target = y;
  const S = standardise(X, n, d, true), base = { mean: S.mean, scale: S.scale, kernel: params.kernel, degree: params.degree, length: params.length, d };
  if (many) {                                                       // the full table would not fit: a fair sample of the rows
    const rows = rng.fork('sample').some(n, MOST).sort();
    X = new Float64Array(MOST * d); target = new Float64Array(MOST);
    rows.forEach((r, i) => { target[i] = y[r]; for (let j = 0; j < d; j++) X[i * d + j] = input.X[r * d + j]; });
    n = MOST;
  }
  const A = ready(X, n, d, base), k = kernelOf(base);
  let middle = 0, spread = 0;
  for (let i = 0; i < n; i++) middle += target[i] / n;
  const t = Float64Array.from(target, (v) => v - middle);
  for (let i = 0; i < n; i++) spread += (t[i] * t[i]) / (2 * n);
  const own = { ...input, X, y: target, n, t, A, k, base, middle, spread, all: input.n };
  own.pack = (rows, alpha) => ({ ...base, X: rows.X, A: rows.A, m: alpha.length, alpha, middle, used: n });
  own.paint = look ? painter(own, base) : null;
  own.start = (of) => `${n < input.n ? `A full table of ${input.n} rows is too large, so ${n} rows are drawn by chance. ` : ''}Without any bump the answer is the mean of ${input.target}, ${say(middle)}, everywhere.`;
  return yield* (way === 'centres' ? centres(own) : way === 'descent' ? descend(own) : solve(own));
}
/** For the last sentence: a large table was not used as a whole. */
const drawnOf = (n, all) => (n < all ? `Learned from ${n} of ${all} rows, drawn by chance. ` : '');
const first = (X, A, d, m) => ({ X: X.slice(0, m * d), A: A.slice(0, m * d) });

/* solve: the rows enter the triangle one after the other, and for the rows so far the answer is exact at any time */
function* solve({ X, t, n, all, d, A, k, params, look, spread, pack, paint, start, columns }) {
  const { lambda } = params, T = tableOf(k, A, n, d), own = Float64Array.from({ length: n }, (_, i) => T[i * n + i]), keep = thin(n, 60), of = n + 1;
  const world = look && paint.few ? directions(T, t, n, lambda) : null, half = new Float64Array(n);
  const upTo = (m) => up(T, n, m, half);
  // J of the answer that knows m rows, over all rows
  const judge = (alpha) => {
    const m = alpha.length;
    let miss = 0, size = 0;
    for (let i = 0; i < n; i++) { let f = 0; for (let j = 0; j < m; j++) f += alpha[j] * (i === j ? own[i] : i < j ? T[i * n + j] : T[j * n + i]); miss += (f - t[i]) ** 2; if (i < m) size += alpha[i] * f; }
    return { loss: (0.5 * miss + 0.5 * lambda * size) / n, error: miss / n, size };
  };
  const places = (alpha, whole) => { if (!world) return {}; world.add(alpha); return { surface: world.surface(whole), flow: world.flow(whole) }; };
  let stop = yield look
    ? { phase: 'start', step: 0, of, say: start(), eq: 'model', put: { n }, values: { loss: spread, error: 2 * spread }, views: { ...places(new Float64Array(0), true), plane: { points: paint.points(() => false), axes: paint.axes, none: 'not seen yet', ...paint.answer(pack(first(X, A, d, 0), new Float64Array(0))) }, matrix: paint.table(k, A), bars: paint.bars(new Float64Array(Math.min(n, 14)), (i) => `row ${i + 1}`), ...(world ? { 'series:share': world.share() } : {}) } }
    : { phase: 'start', step: 0, of, values: { loss: spread } };
  let m = 0;
  for (let work = 0; m < n && !stop;) {
    const pivot = enter(T, m, n, lambda);
    half[m] = (t[m] - dotAt(T, m * n, half, 0, m)) / pivot;
    m++; work += m * m * 0.5;
    if (look ? !keep(m) : work < 8e7) continue;
    work = 0;
    if (!look) { stop = yield { phase: 'enter', step: m, of, values: { loss: spread } }; continue; }
    const alpha = upTo(m), now = judge(alpha), left = (pivot * pivot - lambda) / own[m - 1];
    stop = yield { phase: 'enter', step: m, of, eq: 'pivot', put: { i: m, 'L_{ii}': say(pivot) }, values: { loss: now.loss, error: now.error }, say: m === 1 ? 'Row 1 enters the triangle: one bump stands on it.' : `Row ${m} enters. The rows before it explain ${left > 0.999 ? 'almost nothing' : `${say(100 * Math.min(1, 1 - left))} %`} of what it is like. J / n over all rows is ${say(now.loss)}.`, views: { plane: { ...paint.colours((r) => r < m), lit: paint.lit(m - 1), ...paint.answer(pack(first(X, A, d, m), alpha)) }, matrix: { lit: paint.row(m - 1) }, bars: paint.bars(alpha, (i) => `row ${i + 1}`), ...places(alpha) } };
  }
  const alpha = upTo(m), now = judge(alpha);
  if (stop) return pack(first(X, A, d, m), alpha);
  yield look
    ? { phase: 'done', step: of, of, eq: 'solution', put: { lambda, n }, values: { loss: now.loss, error: now.error }, say: `${drawnOf(n, all)}All ${n} weights are known. The mean squared error ${sayPair(2 * spread, now.error)}, and the squared size of the function is ${say(now.size)}.`, views: { plane: { lit: [] }, matrix: { lit: null } } }
    : { phase: 'done', step: of, of, values: { loss: now.loss, error: now.error } };
  return pack({ X, A }, alpha);
}

/* walk: every round all weights move by what their row still misses */
function* descend({ X, t, n, all, d, A, k, params, look, spread, pack, paint, start }) {
  const { lambda, rate, rounds } = params, K = tableOf(k, A, n, d), keep = look ? thin(rounds, 110) : () => true;
  let alpha = new Float64Array(n), v = new Float64Array(n).fill(1 / Math.sqrt(n)), top = 1, stop = false, work = 0;
  for (let r = 0; r < 200 && !stop; r++) {                          // the greatest eigenvalue, by multiplying again and again
    const w = new Float64Array(n);
    for (let i = 0; i < n; i++) w[i] = dotAt(K, i * n, v, 0, n);
    const now = Math.sqrt(dotAt(w, 0, w, 0, n)), calm = Math.abs(now - top) <= 1e-10 * now;
    top = now || 1; v = now > 0 ? w.map((e) => e / now) : v;
    if (calm) break;
    if ((work += n * n) > 8e7 && !look) { work = 0; stop = yield { phase: 'start', step: 0, of: rounds, values: { loss: spread } }; }
  }
  const step = rate / (top + lambda), world = look && paint.few ? directions(K, t, n, lambda, step, rounds) : null, f = new Float64Array(n), old = new Float64Array(n);
  const measure = () => { let miss = 0, size = 0, far = 0; for (let i = 0; i < n; i++) { f[i] = dotAt(K, i * n, alpha, 0, n); const e = t[i] - f[i]; miss += e * e; size += alpha[i] * f[i]; if (Math.abs(e) > Math.abs(t[far] - f[far])) far = i; } return { loss: (0.5 * miss + 0.5 * lambda * size) / n, error: miss / n, far }; };
  const views = (round, whole) => {
    const out = { plane: paint.answer(pack({ X, A }, alpha)), bars: paint.bars(alpha, (i) => `row ${i + 1}`) };
    if (world) { world.add(alpha); Object.assign(out, { surface: world.surface(whole), flow: world.flow(whole), 'series:share': world.share(round) }); }
    return out;
  };
  let now = measure(), best = now.loss, kept = alpha.slice();
  const opening = look ? views(0, true) : null;
  stop = (yield look
    ? { phase: 'start', step: 0, of: rounds, say: start(), eq: 'model', put: { n }, values: { loss: now.loss, error: now.error }, views: { ...opening, plane: { points: paint.points(), axes: paint.axes, none: 'not seen yet', ...opening.plane }, matrix: paint.table(k, A) } }
    : { phase: 'start', step: 0, of: rounds, values: { loss: now.loss, error: now.error } }) || stop;
  work = 0;
  for (let round = 1; round <= rounds && !stop; round++) {
    const far = now.far, miss = t[far] - f[far], before = now.loss;
    old.set(alpha);
    let moved = 0;
    for (let i = 0; i < n; i++) { const g = step * (t[i] - f[i] - lambda * alpha[i]); alpha[i] += g; moved = Math.max(moved, Math.abs(g)); }
    now = measure();
    const lost = !(now.loss < 1e6 * (spread + 1e-300)) && now.loss > before, calm = moved <= 1e-13 * (1 + Math.sqrt(2 * spread)), over = lost || calm || round === rounds;
    if (lost) { alpha = kept.slice(); now = { ...now, loss: best, error: best }; } else if (now.loss <= best) { best = now.loss; kept.set(alpha); }
    if (lost && look) now = measure();
    if (!look) { if (over || (work += n * n) > 8e7 || round % 50 === 0) { work = 0; stop = yield { phase: over ? 'done' : 'descend', step: round, of: rounds, values: { loss: now.loss, error: now.error } }; } if (over) break; continue; }
    if (!keep(round) && !over) continue;
    const frame = { phase: over ? 'done' : 'descend', step: round, of: rounds, values: { loss: now.loss, error: now.error }, views: views(round, false) };
    if (lost) Object.assign(frame, { eq: 'step', put: { eta: say(step) }, say: `The steps are too long: the error grows with every round. The best function so far is kept.` });
    else if (over) Object.assign(frame, { eq: 'objective', put: { 'J / n': say(now.loss) }, say: `${drawnOf(n, all)}After ${round} ${round === 1 ? 'round' : 'rounds'} J / n is ${say(now.loss)}.${world ? ` The exact answer has ${say(world.low / n)}.` : ''}` });
    else Object.assign(frame, { eq: 'step', put: { eta: say(step), 'y_i - f(x_i)': say(miss), 'alpha_i': say(alpha[far]) }, say: `Round ${round}: row ${far + 1} missed by ${say(miss)}, the most of all. Its weight ${sayPair(old[far], alpha[far])}. J / n is ${say(now.loss)}.` });
    stop = yield frame;
    if (over) break;
  }
  return pack({ X, A }, now.loss <= best * (1 + 1e-12) ? alpha : kept);
}

/* centres: the row that is explained worst becomes the next centre; then all rows pass by once */
function* centres({ X, t, n, d, A, k, params, rng, look, spread, pack, paint, start, all }) {
  const { lambda } = params, asked = Math.min(n, 2000), rows = asked < n ? rng.fork('candidates').some(n, asked).sort() : Int32Array.from({ length: n }, (_, i) => i), most = Math.min(params.centres, asked);
  const parts = look ? Math.min(12, n) : Math.max(1, Math.ceil((n * (most + 8) * (most + 4 * d)) / 8e7)), of = most + parts + 1;
  const left = Float64Array.from(rows, (r) => k(A, r * d, A, r * d, d)), whole = left.reduce((a, v) => Math.max(a, v), 0), G = new Float64Array(asked * most), picked = [], curve = [];
  const sum = () => left.reduce((a, v) => a + Math.max(0, v), 0) / asked, total = sum();
  let stop = yield look
    ? { phase: 'start', step: 0, of, say: start(), eq: 'model', put: { n }, values: { loss: spread, error: 2 * spread, unexplained: 1 }, views: { plane: { points: paint.points(() => false), axes: paint.axes, none: 'not seen yet', ...paint.answer(pack(first(X, A, d, 0), new Float64Array(0))) }, matrix: paint.table(k, A), bars: paint.bars(new Float64Array(Math.min(n, 14)), (i) => `row ${i + 1}`), 'series:share': { title: 'Not explained yet', x: [0], lines: [{ label: 'mean over the rows', y: [1], tone: 'main' }], axes: { x: 'centres', y: 'share' } } } }
    : { phase: 'start', step: 0, of, values: { loss: spread, unexplained: 1 } };
  curve.push(1);
  const keep = thin(most, 50);
  let work = 0;
  for (let c = 0; c < most && !stop; c++) {
    let who = 0;
    for (let i = 1; i < asked; i++) if (left[i] > left[who]) who = i;
    const rest = left[who];
    if (!(rest > 1e-9 * whole)) break;                              // nothing is left that a further centre could explain
    const root = Math.sqrt(rest);
    for (let i = 0; i < asked; i++) { const v = (k(A, rows[i] * d, A, rows[who] * d, d) - dotAt(G, i * most, G, who * most, c)) / root; G[i * most + c] = v; left[i] -= v * v; }
    left[who] = 0; picked.push(who);
    const share = sum() / total;
    curve.push(share);
    if (!look) { if ((work += asked * (c + 4 * d)) > 8e7) { work = 0; stop = yield { phase: 'pick', step: c + 1, of, values: { loss: spread, unexplained: share } }; } continue; }
    if (!keep(c + 1)) continue;
    stop = yield { phase: 'pick', step: c + 1, of, eq: 'left', put: { c: c + 1, r: say(rest / whole) }, values: { loss: spread, unexplained: share }, say: c === 0 ? `Row ${rows[who] + 1} becomes the first centre.` : `Row ${rows[who] + 1} is explained worst: ${say((100 * rest) / whole)} % of it is missing. It becomes centre ${c + 1}.`, views: { plane: { lit: paint.lit(rows[who]), marks: picked.slice(0, 60).map((p) => ({ x: paint.at(rows[p])[0], y: paint.at(rows[p])[1], tone: 'c' })) }, matrix: { lit: paint.row(rows[who]) }, 'series:share': { x: curve.map((_, i) => i), lines: [{ label: 'mean over the rows', y: curve.slice(), tone: 'main' }] } } };
  }
  const m = Math.max(1, picked.length), C = { X: new Float64Array(m * d), A: new Float64Array(m * d) }, L = new Float64Array(m * m);
  if (!picked.length) { picked.push(0); L[0] = Math.sqrt(whole) || 1; }
  picked.forEach((p, c) => { for (let j = 0; j < d; j++) { C.X[c * d + j] = X[rows[p] * d + j]; C.A[c * d + j] = A[rows[p] * d + j]; } for (let e = 0; e <= c && curve.length > 1; e++) L[c * m + e] = G[p * most + e]; });
  if (stop) return pack(C, new Float64Array(m));
  /* φ = L⁻¹·k(centres, x) makes an ordinary ridge regression with m columns of it */
  const B = new Float64Array(m * m), g = new Float64Array(m), phi = new Float64Array(m), row = new Float64Array(m);
  let yy = 0, seen = 0, alpha = new Float64Array(m), step = most, loss = spread, error = 2 * spread;
  const finish = () => {
    const H = new Float64Array(m * m), w = new Float64Array(m);
    for (let i = 0; i < m; i++) for (let j = 0; j <= i; j++) H[i * m + j] = H[j * m + i] = B[i * m + j];
    for (let i = 0; i < m; i++) { const p = enter(H, i, m, lambda); w[i] = (g[i] - dotAt(H, i * m, w, 0, i)) / p; }
    up(H, m, m, w, w);
    let size = 0, miss = yy;
    for (let i = 0; i < m; i++) { size += w[i] * w[i]; miss -= 2 * w[i] * g[i]; for (let j = 0; j < m; j++) miss += w[i] * w[j] * B[Math.max(i, j) * m + Math.min(i, j)]; }
    alpha = up(L, m, m, w); error = Math.max(0, miss) / seen; loss = 0.5 * error + (0.5 * lambda * size) / seen;
  };
  for (let p = 0; p < parts && !stop; p++) {
    const to = Math.round(((p + 1) * n) / parts), from = seen;
    for (; seen < to; seen++) {
      between(k, A.subarray(seen * d, seen * d + d), 1, C.A, m, d, row);
      down(L, m, m, row, phi);
      const v = t[seen];
      for (let i = 0; i < m; i++) { const q = phi[i], r = i * m; g[i] += q * v; for (let j = 0; j <= i; j++) B[r + j] += q * phi[j]; }
      yy += v * v;
    }
    finish(); step++;
    if (!look) { stop = yield { phase: 'gather', step, of, values: { loss, error, unexplained: curve[curve.length - 1] } }; continue; }
    stop = yield { phase: 'gather', step, of, eq: 'few', put: { m, n: seen }, values: { loss, error, unexplained: curve[curve.length - 1] }, say: `Rows ${from + 1} to ${seen} are added to a table of ${m} × ${m} numbers. It keeps its size. J / n over the rows so far is ${say(loss)}.`, views: { plane: { lit: [], ...paint.colours((r) => r < seen), ...paint.answer(pack(C, alpha)) }, bars: paint.bars(alpha, (i) => `centre ${i + 1}`) } };
  }
  if (stop) return pack(C, alpha);
  yield look
    ? { phase: 'done', step: of, of, eq: 'few', put: { m, n }, values: { loss, error, unexplained: curve[curve.length - 1] }, say: `${m === 1 ? '1 bump stands' : `${m} bumps stand`} for ${n} rows. ${m === 1 ? 'It explains' : 'They explain'} ${say(100 * (1 - curve[curve.length - 1]), curve[curve.length - 1] < 0.01 ? 5 : 3)} % of the table, and the mean squared error is ${say(error)}.`, views: { plane: paint.answer(pack(C, alpha)) } }
    : { phase: 'done', step: of, of, values: { loss, error, unexplained: curve[curve.length - 1] } };
  return pack(C, alpha);
}

export default {
  slug: 'kernel-ridge',
  task: 'regression',
  needs: { y: 'number', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'kernel', label: 'Kernel', sign: 'k', kind: 'choice', choices: [['rbf', 'Gauss bell'], ['matern52', 'Matérn 5/2'], ['matern32', 'Matérn 3/2'], ['matern12', 'Matérn 1/2'], ['poly', 'Polynomial']], def: 'rbf', say: 'The shape of a bump. The bell is the smoothest, Matérn 1/2 has a sharp tip.' },
    { id: 'length', label: 'Length', sign: '\\ell', kind: 'number', min: 0.02, max: 20, step: 0.01, def: 0.5, log: true, say: 'How wide a bump is, in deviations of a column. The polynomial does not use it.' },
    { id: 'lambda', label: 'Keep it small', sign: '\\lambda', kind: 'number', min: 0.000001, max: 1000, step: 0.000001, def: 0.3, log: true, say: 'The price for a large function. More of it gives a calmer curve.' },
    { id: 'degree', label: 'Degree', sign: 'p', kind: 'whole', min: 1, max: 6, step: 1, def: 3, say: 'Only for the polynomial: its highest power. 1 is ridge regression with straight lines.' },
    { id: 'rate', label: 'Step', sign: '\\eta', kind: 'number', min: 0.02, max: 2.2, step: 0.01, def: 1, ways: ['descent'], say: '1 brings the strongest direction home in one round. Above 2 the steps run away.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 3000, step: 1, def: 300, ways: ['descent'], say: 'To stop early keeps the function small, like a greater λ does.' },
    { id: 'centres', label: 'Centres', sign: 'm', kind: 'whole', min: 1, max: 400, step: 1, def: 100, ways: ['centres'], say: 'On how many rows a bump may stand.' },
  ],
  ways: [
    { id: 'solve', label: 'Solve at once', say: 'One bump on every row, all weights from one system of equations.' },
    { id: 'descent', label: 'Steps among functions', say: 'Each round lifts or lowers every bump by what its row still misses.' },
    { id: 'centres', label: 'Few centres', say: 'Bumps only on the rows that say the most. For large tables.' },
  ],
  where: ['browser', 'server'],
  cost({ n: all, d, params, way, look }) {
    const n = way === 'centres' ? all : Math.min(all, MOST), one = 6 * d + 30, eig = look && n <= SEEN ? 14 * n ** 3 : 0, ready = 20 * all * d;
    if (way === 'centres') {
      const m = Math.min(params.centres, n), c = Math.min(n, 2000), draw = look ? 20 * 1200 * m * one + 24 * 24 * one : 0;
      return { ops: ready + c * m * (one + m) + n * m * (one + 1.6 * m) + 20 * m ** 3 + draw + 3e6, bytes: 8 * (4 * all * d + 2 * all + c * m + 8 * m * m + 4 * m * d) + 3e6 + (look ? 2e7 : 0) };
    }
    const draw = look ? 130 * 1200 * n * one + 60 * n * n * 4 : 0, work = way === 'solve' ? n ** 3 / 4 + 4 * n * n : (params.rounds + 200) * n * n * 0.9;
    return { ops: ready + n * n * one + work + eig + draw + 3e6, bytes: 8 * (n * n * (eig ? 3 : 1) + 4 * all * d + 2 * all + 20 * n) + 3e6 + (look ? 2e7 : 0) };
  },
  grads({ X, y, n, d, params, rng }) {
    const S = standardise(X, n, d, true), state = { ...params, mean: S.mean, scale: S.scale, d }, K = tableOf(kernelOf(state), ready(X, n, d, state), n, d);
    return [{ name: 'J, by every weight', start: Float64Array.from({ length: n }, () => rng.normal()), f: (alpha, grad) => lossAt(K, y, n, params.lambda, alpha, grad) }];
  },
  train,
  predict,
  score: ({ used }) => ({ used }),
  scoreNames: { used: { label: 'Rows in the table', better: 'up', form: 'number' } },
  save: ({ X, alpha, middle, kernel, degree, length, mean, scale, used }) => ({ rows: Array.from(X), alpha: Array.from(alpha), middle, kernel, degree, length, mean: Array.from(mean), scale: Array.from(scale), used }),
  load: ({ rows, alpha, middle, kernel, degree, length, mean, scale, used }) => {
    const state = { X: Float64Array.from(rows), m: alpha.length, alpha: Float64Array.from(alpha), middle, kernel, degree, length, mean: Float64Array.from(mean), scale: Float64Array.from(scale), d: mean.length, used };
    return { ...state, A: ready(state.X, state.m, state.d, state) };
  },
};
