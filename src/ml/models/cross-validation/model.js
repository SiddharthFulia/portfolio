// Cross-validation: every row is held out once, and the model that is judged on it has never seen it.
// Six ways: plain folds, a rare class, one row at a time (with its shortcut), rows in time, a choice inside the folds, and a leak.
// The rows are made, so the true error is known, and the whole procedure is repeated on new rows to see how much its answer swings.
import { cholesky, dot, forward, solveSpd } from '../../core/linalg.js';
import { folds } from '../../core/data.js';
import { normalCdf } from '../../core/nn/index.js';
import { readable, say as three, thin } from '../../core/fit.js';

const say = (v, digits = 3) => three(v, Math.abs(v) < 0.001 ? 2 : digits), percent = (v) => `${three(100 * v, 3)} %`;
const truth = (x) => Math.sin(1.5 * Math.PI * x);
const PLACES = 100, GRID = Float64Array.from({ length: PLACES }, (_, i) => -1 + (2 * i + 1) / PLACES);
const MOST = 120;                                      // columns in the picture of the folds: with more rows, every second, third … one
const DEGREES = 10, PENALTIES = [0.1, 0.3, 1, 3, 10], INNER = 5;                     // the models that the nested way chooses from
const CANDIDATES = (DEGREES + 1) * PENALTIES.length;
const SHIFT = [1.6, 1.2];                                // where the rare class lies
const mean = (a) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; };
const swing = (a) => { const m = mean(a); let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - m) ** 2; return a.length ? Math.sqrt(s / a.length) : 0; };
const input = (text) => Object.assign(new Error(text), { code: 'input' });

/* ── fits ── */
/** One row of Legendre columns 1, √3·P₁, √5·P₂ … for each x: no column repeats another, and each has mean square 1. */
function curveColumns(x, p) {
  const n = x.length, c = p + 1, A = new Float64Array(n * c);
  for (let i = 0; i < n; i++) {
    let before = 1, now = x[i];
    A[i * c] = 1;
    for (let j = 1; j <= p; j++) { A[i * c + j] = Math.sqrt(2 * j + 1) * now; const next = ((2 * j + 1) * x[i] * now - j * before) / (j + 1); before = now; now = next; }
  }
  return A;
}
function plainColumns(X, n, d) { const A = new Float64Array(n * (d + 1)); for (let i = 0; i < n; i++) { A[i * (d + 1)] = 1; for (let j = 0; j < d; j++) A[i * (d + 1) + j + 1] = X[i * d + j]; } return A; }
/** AᵀA and Aᵀy over some rows, added to `out`. sign −1 takes them away again. */
function sums(A, y, c, rows, out = { G: new Float64Array(c * c), r: new Float64Array(c) }, sign = 1) {
  const { G, r } = out;
  for (let q = 0; q < rows.length; q++) {
    const i = rows[q], o = i * c;
    for (let a = 0; a < c; a++) { const v = sign * A[o + a]; r[a] += v * y[i]; for (let b = 0; b <= a; b++) G[a * c + b] += v * A[o + b]; }
  }
  return out;
}
/** The best weights of Σ(Aθ − y)² + α·Σθ² over the first k columns, the fixed number left free. */
function ridge({ G, r }, c, alpha, k = c) {
  const M = new Float64Array(k * k);
  for (let a = 0; a < k; a++) for (let b = 0; b <= a; b++) M[a * k + b] = M[b * k + a] = G[a * c + b] + (a === b && a ? alpha : 0);
  return solveSpd(M, r.subarray(0, k), k);
}
const at = (A, c, i, theta) => { let s = 0; for (let j = 0; j < theta.length; j++) s += A[i * c + j] * theta[j]; return s; };
const missOn = (A, y, c, rows, theta) => { let s = 0; for (let q = 0; q < rows.length; q++) s += (at(A, c, rows[q], theta) - y[rows[q]]) ** 2; return s; };
const every = (n) => Int32Array.from({ length: n }, (_, i) => i);
/** What is left over at row i when the fit never saw it, from one fit with all rows: e / (1 − h). null where a row decides its own answer. */
function shortcut(A, y, n, c, alpha) {
  const all = sums(A, y, c, every(n)), M = new Float64Array(c * c), errors = new Float64Array(n), h = new Float64Array(n), plain = new Float64Array(n), theta = ridge(all, c, alpha);
  for (let a = 0; a < c; a++) for (let b = 0; b <= a; b++) M[a * c + b] = M[b * c + a] = all.G[a * c + b] + (a === b && a ? alpha : 0);
  const L = cholesky(M, c);
  for (let i = 0; i < n; i++) {
    const q = L && forward(L, A.subarray(i * c, i * c + c), c);
    h[i] = q ? Math.min(1, dot(q, q)) : 1;
    plain[i] = y[i] - at(A, c, i, theta);
    errors[i] = 1 - h[i] > 1e-9 ? plain[i] / (1 - h[i]) : leftOut(A, y, n, c, alpha, i);
  }
  return { errors, h, plain, theta };
}
const leftOut = (A, y, n, c, alpha, i) => y[i] - at(A, c, i, ridge(sums(A, y, c, every(n).filter((q) => q !== i)), c, alpha));
/** The mean squared error of k folds: the held rows are taken out of the sums of all rows. */
function quickFolds(A, y, n, c, alpha, k, rng) {
  const all = sums(A, y, c, every(n));
  let s = 0;
  for (const { test } of folds({ n, k, rng })) { const part = sums(A, y, c, test, { G: Float64Array.from(all.G), r: Float64Array.from(all.r) }, -1); s += missOn(A, y, c, test, ridge(part, c, alpha)); }
  return s / n;
}
/** True mean squared error on new rows of a curve, by many places. */
function trueError(P, c, theta, sigma) { let s = 0; for (let i = 0; i < PLACES; i++) s += (at(P, c, i, theta) - truth(GRID[i])) ** 2; return s / PLACES + sigma * sigma; }

/** Linear discriminant of two classes: w·x + b > 0 says class 1. */
function discriminant(X, y, rows) {
  const m = [[0, 0], [0, 0]], count = [0, 0], S = [0, 0, 0];
  for (const i of rows) { const c = y[i]; count[c]++; m[c][0] += X[2 * i]; m[c][1] += X[2 * i + 1]; }
  if (!count[1] || !count[0]) return { w: [0, 0], b: count[1] ? 1 : -1 };
  for (const c of [0, 1]) { m[c][0] /= count[c]; m[c][1] /= count[c]; }
  for (const i of rows) { const c = y[i], u = X[2 * i] - m[c][0], v = X[2 * i + 1] - m[c][1]; S[0] += u * u; S[1] += u * v; S[2] += v * v; }
  const n = rows.length, u = m[1][0] - m[0][0], v = m[1][1] - m[0][1];
  for (let k = 0; k < 3; k++) S[k] /= n;
  let det = S[0] * S[2] - S[1] * S[1];
  if (!(det > 1e-12 * (S[0] * S[2] + 1e-300))) { S[0] += 1e-6; S[2] += 1e-6; det = S[0] * S[2] - S[1] * S[1]; }
  const w = [(S[2] * u - S[1] * v) / det, (S[0] * v - S[1] * u) / det];
  return { w, b: -(w[0] * (m[0][0] + m[1][0]) + w[1] * (m[0][1] + m[1][1])) / 2 + Math.log(count[1] / count[0]) };
}
const rareMissed = ({ w, b }, X, y, rows) => { let found = 0, all = 0; for (const i of rows) if (y[i]) { all++; if (w[0] * X[2 * i] + w[1] * X[2 * i + 1] + b > 0) found++; } return [all - found, all]; };

/** Mean of the m values nearest in time among the rows that may be used (the earlier one where two are as near). */
function nearest(y, free, t, m) {
  let l = Math.ceil(t) - 1, r = Math.ceil(t), s = 0, got = 0;
  while (got < m) {
    while (l >= 0 && !free[l]) l--;
    while (r < y.length && !free[r]) r++;
    if (l < 0 && r >= y.length) break;
    if (r >= y.length || (l >= 0 && t - l <= r - t)) s += y[l--]; else s += y[r++];
    got++;
  }
  return got ? s / got : 0;
}

/** The q columns whose class means lie furthest apart, measured in their own spread: the order of scikit-learn's f_classif. */
function bestColumns(X, y, d, rows, q) {
  const m0 = new Float64Array(d), m1 = new Float64Array(d), sq = new Float64Array(d), n = rows.length;
  let n1 = 0;
  for (const i of rows) { const to = y[i] ? m1 : m0, o = i * d; n1 += y[i]; for (let j = 0; j < d; j++) { const v = X[o + j]; to[j] += v; sq[j] += v * v; } }
  const score = new Float64Array(d), n0 = n - n1;
  if (n0 && n1) for (let j = 0; j < d; j++) { const all = (m0[j] + m1[j]) / n, vary = sq[j] / n - all * all; score[j] = vary > 0 ? (m1[j] / n1 - m0[j] / n0) ** 2 / vary : 0; }
  const order = every(d).sort((a, b) => score[b] - score[a] || a - b).subarray(0, Math.min(q, d));
  return { columns: Int32Array.from(order), r: Math.sqrt((score[order[0]] * n0 * n1) / (n * n)) };       // the correlation of the best one with the class
}
/** Nearest class mean over the chosen columns. */
function middles(X, y, d, rows, columns) {
  const m = [new Float64Array(columns.length), new Float64Array(columns.length)], count = [0, 0];
  for (const i of rows) { count[y[i]]++; for (let j = 0; j < columns.length; j++) m[y[i]][j] += X[i * d + columns[j]]; }
  for (const c of [0, 1]) for (let j = 0; j < columns.length; j++) m[c][j] /= count[c] || 1;
  return { columns, m };
}
function sideOf({ columns, m }, X, d, i) { let a = 0, b = 0; for (let j = 0; j < columns.length; j++) { const v = X[i * d + columns[j]]; a += (v - m[0][j]) ** 2; b += (v - m[1][j]) ** 2; } return b < a ? 1 : 0; }
const wrongOn = (s, X, y, d, rows) => { let w = 0; for (const i of rows) if (sideOf(s, X, d, i) !== y[i]) w++; return w; };

/* ── rows, folds, pictures ── */
/** Folds from outside (the number of the fold for each row), or drawn here. */
function given(place, n) {
  const k = Math.max(...place) + 1;
  return Array.from({ length: k }, (_, f) => ({ train: every(n).filter((i) => place[i] >= 0 && place[i] !== f), test: every(n).filter((i) => place[i] === f) }));
}
const byTime = (n, k) => { const size = Math.floor(n / (k + 1)); return Array.from({ length: k }, (_, j) => { const from = n - (k - j) * size; return { train: every(from), test: every(size).map((i) => i + from) }; }); };
/** Who is held out in which round: 1 held out, −1 learned from, 0 not used. Rounds to come are pale. */
function matrix(list, n, now, title, inside = null) {
  const step = Math.ceil(n / MOST), cols = Math.ceil(n / step), all = inside ? [...list, ...inside] : list, skip = all.length > 30 ? step : 1, shown = all.filter((_, r) => r % skip === 0), values = new Float32Array(shown.length * cols);
  shown.forEach(({ train, test }, r) => { const ink = r * skip <= now || r >= list.length ? 1 : 0.3, put = (rows, v) => { for (const i of rows) if (i % step === 0) values[r * cols + i / step] = v; }; put(train, -ink); put(test, ink); });
  return { rows: shown.length, cols, values, tone: 'two-sided', title, ...(shown.length <= 25 ? { rowNames: shown.map((_, r) => (r < list.length ? `round ${r + 1}` : `inner ${r - list.length + 1}`)) } : {}), axes: { x: step > 1 ? `rows, one in ${step} shown` : 'rows', y: 'rounds' } };
}
const bars = (items, title, line) => ({ items, title, ...(line ? { line } : {}) });
const spreadBar = (label, a, tone) => { const m = mean(a), s = swing(a); return { label, value: m, low: Math.max(0, m - s), high: m + s, tone }; };
/** Counts the steps. The scene (words and pictures) is made only when somebody watches. */
function teller(of, look) { let step = 0; return (phase, values, scene) => ({ phase, step: Math.min(of, step++), of, values, ...(look ? scene() : {}) }); }
const AGAIN = 24, rounds = (again) => Math.min(AGAIN, again);
/** When to show something while the work is repeated. */
const pauses = (again) => { const parts = rounds(again), at = new Set(Array.from({ length: parts }, (_, i) => Math.round(((i + 1) * again) / parts))); return (done) => at.has(done); };

/* ── a curve, or rows from outside: plain folds and one row at a time ── */
function* curve({ X, y, n: own, d, data, params, way, rng, look }) {
  const { top, alpha, noise: sigma, again } = params, loo = way === 'loo', made = !own, n = made ? params.rows : own, c = (made ? top : d) + 1;
  if (!made && n < 3) throw input('Cross-validation needs at least three rows.');
  const draw = (g) => { const x = Float64Array.from({ length: n }, () => g.next() * 2 - 1); return { x, A: curveColumns(x, top), y: Float64Array.from(x, (v) => truth(v) + sigma * g.normal()) }; };
  const R = made ? draw(rng.fork('rows')) : { x: Float64Array.from({ length: n }, (_, i) => X[i * d]), A: plainColumns(X, n, d), y: Float64Array.from(y) };
  const list = loo ? Array.from({ length: n }, (_, i) => ({ train: every(n).filter((q) => q !== i), test: Int32Array.of(i) })) : data?.folds?.length === n ? given(data.folds, n) : folds({ n, k: params.folds, rng: rng.fork('folds') });
  const k = list.length, whole = ridge(sums(R.A, R.y, c, every(n)), c, alpha), loss = missOn(R.A, R.y, c, every(n), whole) / n, P = curveColumns(GRID, top);
  const real = made ? trueError(P, c, whole, sigma) : null, short = loo ? shortcut(R.A, R.y, n, c, alpha) : null, ks = [...new Set([2, 5, 10, params.folds, n])].filter((v) => v <= n).sort((a, b) => a - b), study = Object.fromEntries(ks.map((v) => [v, []])), reals = [];
  const errors = new Float64Array(n), scores = [], show = loo ? thin(n, 34) : () => true, sweep = loo ? every(n).filter((i) => show(i + 1)).length : 2 * k, parts = made ? rounds(again) : 0, of = sweep + parts + 2, tell = teller(of, look);
  const save = () => ({ kind: made ? 'curve' : 'line', theta: whole, estimate: scores.length ? mean(loo ? scores : errorsSoFar()) : 0, loss, errors: errors.slice(), ...(loo ? { short: short.errors, leverage: short.h } : { scores: scores.slice() }), ...(made ? { real } : {}), ...(reals.length ? { studied: { k: ks, mean: ks.map((v) => mean(study[v])), swing: ks.map((v) => swing(study[v])), real: mean(reals), sets: reals.length } } : {}) });
  const errorsSoFar = () => { const e = []; for (let j = 0; j < scores.length; j++) for (const i of list[j].test) e.push(errors[i] ** 2); return e; };
  const line = (theta) => Array.from(GRID, (x, i) => [x, at(P, c, i, theta)]), lines = (theta, label) => (made ? [{ points: Array.from(GRID, (x) => [x, truth(x)]), tone: 'good', label: 'the truth' }, ...(theta ? [{ points: line(theta), tone: 'main', label }] : [])] : []);
  const foldBars = () => (loo ? bars(['really left out', 'by the shortcut', 'with the row kept in'].map((label) => ({ label, value: 0 })), 'This round') : bars(list.map((_, j) => ({ label: `fold ${j + 1}`, value: scores[j] ?? 0, tone: 'main' })), 'Each fold'));
  const nameOf = (v) => (v === n ? 'one row at a time' : `${v} folds`), againBars = () => bars(ks.map((v) => spreadBar(nameOf(v), study[v], v === (loo ? n : params.folds) ? 'main' : 'quiet')), 'On new rows', reals.length ? { value: mean(reals), label: 'true error' } : null);
  const grid = (now) => matrix(list, n, now, 'Folds');
  if (yield tell('split', { loss }, () => ({ say: loo ? `${n} rows make ${n} rounds. In each round one row is held out and the model learns from the other ${n - 1}.` : `${n} rows are cut by chance into ${k} folds. Each fold is held out once, while the model learns from the others.`, eq: 'folds', put: { n, k }, views: { plane: { title: 'Rows and curve', points: { x: R.x, y: R.y }, lines: lines(null), axes: { x: 'x', y: 'y' } }, matrix: grid(-1), 'bars:folds': foldBars(), 'bars:again': againBars() } }))) return save();
  for (let j = 0; j < k; j++) {
    const { train, test } = list[j], theta = ridge(sums(R.A, R.y, c, train), c, alpha);
    for (const i of test) errors[i] = R.y[i] - at(R.A, c, i, theta);
    const own = missOn(R.A, R.y, c, train, theta) / train.length, one = missOn(R.A, R.y, c, test, theta) / test.length;
    const plane = () => ({ lit: Array.from(test), lines: lines(theta, loo ? `without row ${j + 1}` : `without fold ${j + 1}`) });
    if (!loo && (yield tell('fold', { loss: own, ...(scores.length ? { held: mean(errorsSoFar()) } : {}) }, () => ({ say: `Round ${j + 1}: the model learns from ${train.length} rows. The ${test.length} ringed rows of fold ${j + 1} are kept away from it.`, eq: 'folds', put: { n, k, j: j + 1 }, views: { plane: plane(), matrix: grid(j) } })))) return save();
    scores.push(one);
    if (loo && !show(j + 1)) continue;
    const held = loo ? mean(scores) : mean(errorsSoFar());
    if (yield tell('fold', { loss: own, held }, () => (loo
      ? { say: `Without row ${j + 1} the curve misses it by ${say(errors[j])}. One fit with all rows gives the same: ${say(short.plain[j])} / (1 − ${say(short.h[j])}) = ${say(short.errors[j])}.`, eq: 'shortcut', put: { i: j + 1, 'e_i': say(short.plain[j]), 'h_{ii}': say(short.h[j]) }, views: { plane: plane(), matrix: grid(j), 'bars:folds': bars([['really left out', errors[j], 'main'], ['by the shortcut', short.errors[j], 'a'], ['with the row kept in', short.plain[j], 'quiet']].map(([label, value, tone]) => ({ label, value: Math.abs(value), tone })), 'This round') } }
      : { say: `Fold ${j + 1}: mean squared error ${say(one)} on rows the model has never seen, ${say(own)} on those it learned from.`, eq: 'folds', put: { n, k, j: j + 1 }, views: { 'bars:folds': foldBars() } }))) return save();
  }
  const estimate = loo ? mean(scores) : mean(errorsSoFar());
  let apart = 0;
  if (loo) for (let i = 0; i < n; i++) apart = Math.max(apart, Math.abs(errors[i] - short.errors[i]));
  if (yield tell('mean', { loss, held: estimate }, () => ({ say: `${loo ? `${n} rounds and the shortcut agree to ${say(apart, 2)}.` : 'Every row was held out once.'} The estimate is ${say(estimate)}, the error on rows learned from ${say(loss)}${made ? `, the true one ${say(real)}` : ''}.`, eq: 'folds', put: { n, k, 'E_{\\text{cv}}': say(estimate) }, views: { plane: { lit: [], lines: lines(whole, 'trained on all rows') }, matrix: grid(k) } }))) return save();
  const main = loo ? n : params.folds;
  if (made) {
    const pause = pauses(again);
    for (let b = 0; b < again; b++) {
      const g = rng.fork(`again ${b}`), Q = draw(g);
      reals.push(trueError(P, c, ridge(sums(Q.A, Q.y, c, every(n)), c, alpha), sigma));
      for (const v of ks) study[v].push(v === n ? mean(shortcut(Q.A, Q.y, n, c, alpha).errors.map((e) => e * e)) : quickFolds(Q.A, Q.y, n, c, alpha, v, g.fork(`folds ${v}`)));
      if (pause(b + 1) && (yield tell('repeat', { loss, held: mean(study[main]), truth: mean(reals) }, () => ({ say: `${b + 1} new sets of ${n} rows. With ${nameOf(main)}, the estimate is ${say(mean(study[main]))} on average and swings by ±${say(swing(study[main]))}. The true error is ${say(mean(reals))}.`, eq: 'spread', put: { M: b + 1, '\\bar E': say(mean(study[main])), S: say(swing(study[main])) }, views: { 'bars:again': againBars() } })))) return save();
    }
  }
  yield tell('done', { loss, held: made ? mean(study[main]) : estimate, ...(made ? { truth: mean(reals) } : {}) }, () => ({ say: made ? `On average: ${say(mean(study[2]))} with 2 folds, ${say(mean(study[n]))} with one row at a time. The truth is ${say(mean(reals))}. The model that is used learns from all ${n} rows.` : `The estimate is ${say(estimate)}. The model that is used afterwards learns from all ${n} rows.`, eq: 'folds', put: { n, k, 'E_{\\text{cv}}': say(estimate) } }));
  return save();
}

/* ── two classes, one of them rare: plain folds beside stratified ones ── */
function* stratified({ X, y, n: own, d, data, params, rng, look }) {
  const made = !own, n = made ? params.rows : own, { again } = params;
  if (!made && (d !== 2 || !y || y.some((v) => v !== 0 && v !== 1))) throw input('The way with a rare class takes two columns and the classes 0 and 1.');
  const rare = made ? Math.max(2, Math.min(n - 2, Math.round(n * params.rare))) : y.reduce((a, v) => a + v, 0);
  const g = rng.fork('rows'), t = made ? (() => { const a = new Float64Array(n); for (const i of g.some(n, rare)) a[i] = 1; return a; })() : Float64Array.from(y);
  const Z = made ? Float64Array.from({ length: 2 * n }, (_, i) => g.normal() + (t[i >> 1] ? SHIFT[i % 2] : 0)) : Float64Array.from(X);
  const cut = (r, by) => folds({ n, k: params.folds, rng: r, by }), kinds = [['plain', data?.folds ? given(data.folds, n) : cut(rng.fork('folds'), null)], ['stratified', data?.strata ? given(data.strata, n) : cut(rng.fork('strata'), t)]], k = kinds[0][1].length;
  const whole = discriminant(Z, t, every(n)), loss = rareMissed(whole, Z, t, every(n))[0] / rare, size = Math.hypot(...whole.w);
  const real = made ? normalCdf(-(whole.w[0] * SHIFT[0] + whole.w[1] * SHIFT[1] + whole.b) / (size || 1e-9)) : null;
  const run = (list) => { const missed = [], there = []; for (const { train, test } of list) { const [m, a] = rareMissed(discriminant(Z, t, train), Z, t, test); missed.push(m); there.push(a); } return { missed, there }; };
  const score = ({ missed, there }) => mean(missed.map((m, j) => [m, there[j]]).filter(([, a]) => a).map(([m, a]) => m / a));
  const done = { plain: { missed: [], there: [] }, stratified: { missed: [], there: [] } }, study = { plain: [], stratified: [] };
  let empty = 0, sets = 0, none = 1;
  const first = kinds[0][1][0].test.length;
  for (let i = 0; i < first; i++) none *= Math.max(0, n - rare - i) / (n - i);
  const parts = made ? rounds(again) : 0, tell = teller(2 * k + parts + 2, look);
  const save = () => ({ kind: 'classes', w: whole.w, b: whole.b, loss, rare, none, plain: done.plain, stratified: done.stratified, ...(made ? { real } : {}), ...(sets ? { studied: { plain: [mean(study.plain), swing(study.plain)], stratified: [mean(study.stratified), swing(study.stratified)], empty: empty / sets, sets } } : {}) });
  const wall = ({ w, b }, label) => { const l = Math.hypot(...w); if (!(l > 0)) return []; const x0 = (-b * w[0]) / (l * l), y0 = (-b * w[1]) / (l * l), u = (12 * -w[1]) / l, v = (12 * w[0]) / l; return [{ points: [[x0 - u, y0 - v], [x0 + u, y0 + v]], tone: 'main', label }]; };
  const names = { plain: 'plain folds', stratified: 'stratified' }, rareBars = () => bars(kinds.flatMap(([kind]) => Array.from({ length: k }, (_, j) => ({ label: `${kind} ${j + 1}`, value: done[kind].there[j] ?? 0, tone: kind === 'plain' ? 'b' : 'a' }))), 'Rare rows per fold');
  const againBars = () => bars(['plain', 'stratified'].map((kind) => spreadBar(names[kind], study[kind], kind === 'plain' ? 'b' : 'a')), 'Rare rows missed', made ? { value: real, label: 'true share' } : null);
  if (yield tell('split', { loss }, () => ({ say: `${n} rows, ${2 * rare < n ? `only ${rare} of them from the rare class 1` : `${rare} of them from class 1`}. Cut into ${k} folds by chance, a fold has none of them with probability ${percent(none)}.`, eq: 'rare', put: { n, r: rare, m: first }, views: { plane: { title: 'Rows and border', points: { x: Z.filter((_, i) => i % 2 === 0), y: Z.filter((_, i) => i % 2 === 1), c: t }, lines: [], axes: { x: 'first column', y: 'second column' } }, matrix: matrix(kinds[0][1], n, -1, 'Folds'), 'bars:folds': rareBars(), 'bars:again': againBars() } }))) return save();
  for (const [kind, list] of kinds) for (let j = 0; j < k; j++) {
    const { train, test } = list[j], s = discriminant(Z, t, train), [m, a] = rareMissed(s, Z, t, test), [q, all] = rareMissed(s, Z, t, train), o = done[kind];
    o.missed.push(m); o.there.push(a);
    if (yield tell('fold', { loss: all ? q / all : 1, [kind === 'plain' ? 'plain' : 'held']: score(o) }, () => ({ say: a ? `${kind === 'plain' ? 'Plain' : 'Stratified'} fold ${j + 1} holds ${a} of the ${rare} rare rows. The model that never saw them misses ${m}.` : `Plain fold ${j + 1} holds no rare row at all. Nothing can be said about the rare class in this round.`, eq: 'rare', put: { n, r: rare, m: test.length }, views: { plane: { lit: Array.from(test), lines: wall(s, `without fold ${j + 1}`) }, matrix: matrix(list, n, j, kind === 'plain' ? 'Plain folds' : 'Stratified folds'), 'bars:folds': rareBars() } }))) return save();
  }
  if (yield tell('mean', { loss, held: score(done.stratified), plain: score(done.plain) }, () => ({ say: `Share of rare rows missed: ${percent(score(done.plain))} by plain folds, ${percent(score(done.stratified))} by stratified ones${made ? `. On endless new rows it is ${percent(real)}` : ''}.`, eq: 'folds', put: { n, k }, views: { plane: { lit: [], lines: wall(whole, 'trained on all rows') } } }))) return save();
  if (made) {
    const pause = pauses(again);
    for (let b = 0; b < again; b++) {
      const f = rng.fork(`again ${b}`), p = run(cut(f, null)), q = run(cut(f, t));
      sets++; study.plain.push(score(p)); study.stratified.push(score(q)); if (p.there.includes(0)) empty++;
      if (pause(b + 1) && (yield tell('repeat', { loss, held: mean(study.stratified), plain: mean(study.plain) }, () => ({ say: `The same rows, cut ${b + 1} times: plain folds swing by ±${percent(swing(study.plain))}, stratified ones by ±${percent(swing(study.stratified))}. ${percent(empty / sets)} of the plain cuts had an empty fold.`, eq: 'spread', put: { M: b + 1, '\\bar E': say(mean(study.stratified)), S: say(swing(study.stratified)) }, views: { 'bars:again': againBars() } })))) return save();
    }
  }
  yield tell('done', { loss, held: made ? mean(study.stratified) : score(done.stratified), plain: made ? mean(study.plain) : score(done.plain) }, () => ({ say: made ? `Same rows, same model: the cut alone moves the answer by ±${percent(swing(study.plain))} with plain folds and by ±${percent(swing(study.stratified))} with stratified ones.` : 'Every row was held out once by both kinds of folds.', eq: 'rare', put: { n, r: rare, m: first } }));
  return save();
}

/* ── rows in time: random folds beside folds that only look back ── */
function* time({ y, n: own, data, params, rng, look }) {
  const made = !own, n = made ? params.length : own, { near: m, again } = params, k = Math.min(params.folds, Math.floor(n / 2) - 1);
  if (!made && (!y || n < 6)) throw input('The way in time takes at least six values in their order.');
  const size = Math.floor(n / (k + 1));
  const draw = (g) => { const a = new Float64Array(n + size); let e = g.normal() * 3; for (let i = 0; i < a.length; i++) { e = 0.95 * e + g.normal(); a[i] = e + 2 * Math.sin((2 * Math.PI * i) / 30); } return a; };
  const all = made ? draw(rng.fork('rows')) : Float64Array.from(y), Y = all.subarray(0, n), kinds = [['random', data?.folds ? given(data.folds, n) : folds({ n, k, rng: rng.fork('folds') })], ['forward', byTime(n, k)]];
  const guess = (v, train, test) => { const free = new Uint8Array(v.length); for (const i of train) free[i] = 1; return Float64Array.from(test, (t) => nearest(v, free, t, m)); };
  const off = (v, test, p) => { let s = 0; test.forEach((t, i) => { s += (v[t] - p[i]) ** 2; }); return s / test.length; };
  const later = every(size).map((i) => i + n), final = (v) => off(v, later, guess(v, every(n), later)), real = made ? final(all) : null;
  const own0 = guess(Y, every(n), every(n)), loss = off(Y, every(n), own0), done = { random: [], forward: [] }, study = { random: [], forward: [], real: [] };
  const parts = made ? rounds(again) : 0, tell = teller(2 * k + parts + 2, look);
  const save = () => ({ kind: 'nearest', near: m, values: Float64Array.from(Y), loss, random: done.random.slice(), forward: done.forward.slice(), ...(made ? { real } : {}), ...(study.real.length ? { studied: { random: [mean(study.random), swing(study.random)], forward: [mean(study.forward), swing(study.forward)], real: [mean(study.real), swing(study.real)], sets: study.real.length } } : {}) });
  const foldBars = () => bars(kinds.flatMap(([kind]) => Array.from({ length: k }, (_, j) => ({ label: `${kind} ${j + 1}`, value: done[kind][j] ?? 0, tone: kind === 'random' ? 'b' : 'a' }))), 'Each round');
  const againBars = () => bars([['random', 'random folds', 'b'], ['forward', 'forward folds', 'a']].map(([kind, label, tone]) => spreadBar(label, study[kind], tone)), 'On new series', study.real.length ? { value: mean(study.real), label: 'the next values' } : null);
  const names = { random: 'Random', forward: 'Forward' };
  if (yield tell('split', { loss }, () => ({ say: `${n} values in order. Each one is guessed by the ${m === 1 ? 'one' : `mean of the ${m}`} nearest in time that may be used. Random folds come first.`, eq: 'folds', put: { n, k }, views: { plane: { title: 'The series', points: { x: Float64Array.from({ length: n }, (_, i) => i), y: Float64Array.from(Y) }, lines: [{ points: Array.from(Y, (v, i) => [i, v]), tone: 'quiet', label: 'the series' }], axes: { x: 'time', y: 'value' } }, matrix: matrix(kinds[0][1], n, -1, 'Folds'), 'bars:folds': foldBars(), 'bars:again': againBars() } }))) return save();
  for (const [kind, list] of kinds) for (let j = 0; j < k; j++) {
    const { train, test } = list[j], p = guess(Y, train, test), e = off(Y, test, p);
    done[kind].push(e);
    if (yield tell('fold', { loss: off(Y, train, guess(Y, train, train)), [kind === 'random' ? 'random' : 'held']: mean(done[kind]) }, () => ({ say: kind === 'random' ? `Random fold ${j + 1}: almost every held-out value has neighbours in time that were learned from. Error ${say(e)}.` : `Forward round ${j + 1}: learns from the first ${train.length} values and guesses the next ${test.length}. Error ${say(e)}.`, eq: kind === 'random' ? 'folds' : 'forward', put: kind === 'random' ? { n, k, j: j + 1 } : { j: j + 1, 't_j': train.length, h: test.length }, views: { plane: { lit: Array.from(test), lines: [{ points: Array.from(Y, (v, i) => [i, v]), tone: 'quiet', label: 'the series' }, { points: Array.from(test, (t, i) => [t, p[i]]), tone: kind === 'random' ? 'b' : 'a', label: 'the guesses' }] }, matrix: matrix(list, n, j, `${names[kind]} folds`), 'bars:folds': foldBars() } }))) return save();
  }
  if (yield tell('mean', { loss, held: mean(done.forward), random: mean(done.random) }, () => ({ say: `Random folds say ${say(mean(done.random))}, forward folds ${say(mean(done.forward))}.${made ? ` Then the next ${size} values arrive, and the error on them is ${say(real)}.` : ''}`, eq: 'forward', put: { k, h: size }, views: { plane: { lit: [], lines: [{ points: Array.from(Y, (v, i) => [i, v]), tone: 'quiet', label: 'the series' }] } } }))) return save();
  if (made) {
    const pause = pauses(again);
    for (let b = 0; b < again; b++) {
      const g = rng.fork(`again ${b}`), a = draw(g), v = a.subarray(0, n);
      study.random.push(mean(folds({ n, k, rng: g }).map(({ train, test }) => off(v, test, guess(v, train, test))))); study.forward.push(mean(byTime(n, k).map(({ train, test }) => off(v, test, guess(v, train, test))))); study.real.push(final(a));
      if (pause(b + 1) && (yield tell('repeat', { loss, held: mean(study.forward), random: mean(study.random), truth: mean(study.real) }, () => ({ say: `${b + 1} new series: random folds say ${say(mean(study.random))}, forward folds ${say(mean(study.forward))}. The error on the values that really come next is ${say(mean(study.real))}.`, eq: 'spread', put: { M: b + 1, '\\bar E': say(mean(study.forward)), S: say(swing(study.forward)) }, views: { 'bars:again': againBars() } })))) return save();
    }
  }
  yield tell('done', { loss, held: made ? mean(study.forward) : mean(done.forward), random: made ? mean(study.random) : mean(done.random), ...(made ? { truth: mean(study.real) } : {}) }, () => ({ say: made ? `Random folds promise an error of ${say(mean(study.random))}, folds that only look back ${say(mean(study.forward))}. On the values that really came next it was ${say(mean(study.real))}.` : `Random folds say ${say(mean(done.random))}, folds that only look back ${say(mean(done.forward))}.`, eq: 'forward', put: { k, h: size } }));
  return save();
}

/* ── a choice among many models, judged inside and outside ── */
const C = DEGREES + 1, nameOf = (i) => `degree ${Math.floor(i / PENALTIES.length)} with penalty ${PENALTIES[i % PENALTIES.length]}`;
const fitOf = (A, y, rows, i) => ridge(sums(A, y, C, rows), C, PENALTIES[i % PENALTIES.length], Math.floor(i / PENALTIES.length) + 1);
/** The cross-validated error of all candidates. */
function table(A, y, list) {
  const out = new Float64Array(CANDIDATES);
  let n = 0;
  for (const { train, test } of list) {
    const s = sums(A, y, C, train);
    n += test.length;
    for (let i = 0; i < CANDIDATES; i++) out[i] += missOn(A, y, C, test, ridge(s, C, PENALTIES[i % PENALTIES.length], Math.floor(i / PENALTIES.length) + 1));
  }
  for (let i = 0; i < CANDIDATES; i++) out[i] /= n;
  return out;
}
const lowest = (a) => { let b = 0; for (let i = 1; i < a.length; i++) if (a[i] < a[b]) b = i; return b; };
function inside(train, rng) { const list = folds({ n: train.length, k: INNER, rng }); return list.map(({ train: a, test: b }) => ({ train: a.map((i) => train[i]), test: b.map((i) => train[i]) })); }
function* nested({ X, y, n: own, d, data, params, rng, look }) {
  const made = !own, n = made ? params.rows : own, { again, noise: sigma } = params;
  if (!made && (d !== 1 || n < 8)) throw input('The nested way takes one column and at least eight rows.');
  const draw = (g) => { const x = Float64Array.from({ length: n }, () => g.next() * 2 - 1); return { x, A: curveColumns(x, DEGREES), y: Float64Array.from(x, (v) => truth(v) + sigma * g.normal()) }; };
  const R = made ? draw(rng.fork('rows')) : { x: Float64Array.from(X), A: curveColumns(X, DEGREES), y: Float64Array.from(y) }, P = curveColumns(GRID, DEGREES);
  const outer = data?.folds?.length === n ? given(data.folds, n) : folds({ n, k: params.folds, rng: rng.fork('folds') }), k = outer.length, deep = rng.fork('inner');
  const scores = table(R.A, R.y, outer), pick = lowest(scores), whole = fitOf(R.A, R.y, every(n), pick), loss = missOn(R.A, R.y, C, every(n), whole) / n, real = made ? trueError(P, C, whole, sigma) : null;
  const errors = [], picks = [], innerBest = [], study = { best: [], nested: [], real: [] };
  let sum = 0, seen = 0;
  const parts = made ? rounds(again) : 0, tell = teller(2 * k + parts + 3, look);
  const save = () => ({ kind: 'curve', theta: whole, pick, scores, best: scores[pick], loss, errors: errors.slice(), picks: picks.slice(), inner: innerBest.slice(), ...(seen ? { estimate: sum / seen } : {}), ...(made ? { real } : {}), ...(study.real.length ? { studied: { best: [mean(study.best), swing(study.best)], nested: [mean(study.nested), swing(study.nested)], real: [mean(study.real), swing(study.real)], sets: study.real.length } } : {}) });
  const line = (theta) => Array.from(GRID, (x, i) => [x, at(P, C, i, theta)]), back = made ? [{ points: Array.from(GRID, (x) => [x, truth(x)]), tone: 'good', label: 'the truth' }] : [];
  const foldBars = () => bars(outer.map((_, j) => ({ label: `outer fold ${j + 1}`, value: errors[j] ?? 0, tone: 'main' })), 'Each outer fold', picks.length || errors.length ? { value: scores[pick], label: 'best score' } : null);
  const againBars = () => bars([spreadBar(`best score of ${CANDIDATES}`, study.best, 'b'), spreadBar('nested', study.nested, 'a')], 'On new rows', study.real.length ? { value: mean(study.real), label: 'true error' } : null);
  if (yield tell('split', { loss }, () => ({ say: `${n} rows in ${k} outer folds. Each time, ${INNER} inner folds will choose one of ${CANDIDATES} models, without the outer fold.`, eq: 'nested', put: { k, m: CANDIDATES }, views: { plane: { title: 'Rows and curves', points: { x: R.x, y: R.y }, lines: back, axes: { x: 'x', y: 'y' } }, matrix: matrix(outer, n, -1, 'Outer and inner folds'), 'bars:folds': foldBars(), 'bars:again': againBars() } }))) return save();
  if (yield tell('pick', { loss, held: scores[pick] }, () => ({ say: `The short way: of ${CANDIDATES} models, ${nameOf(pick)} has the lowest error over the folds, ${say(scores[pick])}. It was picked for being low.`, eq: 'least', put: { m: CANDIDATES, 'c^*': pick + 1 }, views: { plane: { lines: [...back, { points: line(whole), tone: 'b', label: 'best over the folds' }] } } }))) return save();
  for (let j = 0; j < k; j++) {
    const { train, test } = outer[j], list = data?.inner?.[j]?.length === n ? given(data.inner[j], n) : inside(train, deep), t = table(R.A, R.y, list), i = lowest(t), theta = fitOf(R.A, R.y, train, i), e = missOn(R.A, R.y, C, test, theta), own = missOn(R.A, R.y, C, train, theta) / train.length;
    picks.push(i); innerBest.push(t[i]);
    if (yield tell('pick', { loss: own, held: seen ? sum / seen : t[i] }, () => ({ say: `Outer round ${j + 1}: on the other ${train.length} rows, the inner folds choose ${nameOf(i)}. Its inner score is ${say(t[i])}.`, eq: 'least', put: { m: CANDIDATES, 'c^*': i + 1 }, views: { plane: { lit: [], lines: [...back, { points: line(theta), tone: 'main', label: `chosen without fold ${j + 1}` }] }, matrix: matrix(outer, n, j, 'Outer and inner folds', list) } }))) return save();
    errors.push(e / test.length); sum += e; seen += test.length;
    if (yield tell('fold', { loss: own, held: sum / seen }, () => ({ say: `Outer fold ${j + 1} now judges that model: ${say(e / test.length)}. These ${test.length} rows had no say in the choice.`, eq: 'nested', put: { k, j: j + 1 }, views: { plane: { lit: Array.from(test) }, 'bars:folds': foldBars() } }))) return save();
  }
  if (yield tell('mean', { loss, held: sum / seen }, () => ({ say: `The best score says ${say(scores[pick])}, the nested one ${say(sum / seen)}${made ? `. The true error of the chosen model is ${say(real)}` : ''}.`, eq: 'nested', put: { k, m: CANDIDATES }, views: { plane: { lit: [], lines: [...back, { points: line(whole), tone: 'main', label: 'the model that is used' }] } } }))) return save();
  if (made) {
    const pause = pauses(again);
    for (let b = 0; b < again; b++) {
      const g = rng.fork(`again ${b}`), Q = draw(g), list = folds({ n, k, rng: g }), t = table(Q.A, Q.y, list), i = lowest(t);
      let s = 0;
      for (const { train, test } of list) s += missOn(Q.A, Q.y, C, test, fitOf(Q.A, Q.y, train, lowest(table(Q.A, Q.y, inside(train, g)))));
      study.best.push(t[i]); study.nested.push(s / n); study.real.push(trueError(P, C, fitOf(Q.A, Q.y, every(n), i), sigma));
      if (pause(b + 1) && (yield tell('repeat', { loss, held: mean(study.nested), truth: mean(study.real), best: mean(study.best) }, () => ({ say: `${b + 1} new sets: the best score is ${say(mean(study.best))} on average, the nested one ${say(mean(study.nested))}. The chosen model really has ${say(mean(study.real))}.`, eq: 'spread', put: { M: b + 1, '\\bar E': say(mean(study.nested)), S: say(swing(study.nested)) }, views: { 'bars:again': againBars() } })))) return save();
    }
  }
  yield tell('done', { loss, held: made ? mean(study.nested) : sum / seen, ...(made ? { truth: mean(study.real), best: mean(study.best) } : {}) }, () => ({ say: made ? `The best of ${CANDIDATES} scores promises ${say(mean(study.best))}, the truth is ${say(mean(study.real))}. Nested folds say ${say(mean(study.nested))}, they judge models made from fewer rows.` : `The best of ${CANDIDATES} scores is ${say(scores[pick])}, nested folds say ${say(sum / seen)}.`, eq: 'nested', put: { k, m: CANDIDATES } }));
  return save();
}

/* ── the leak: columns chosen before the rows are cut into folds ── */
function* leak({ X, y, n: own, d: width, data, params, rng, look }) {
  const made = !own, n = made ? params.rows : own, d = made ? params.wide : width, { again } = params, q = Math.min(params.pick, d), all = every(n);
  if (!made && (!y || y.some((v) => v !== 0 && v !== 1))) throw input('The way with the leak takes the classes 0 and 1.');
  const draw = (g) => { const t = new Float64Array(n); for (const i of g.some(n, Math.floor(n / 2))) t[i] = 1; const Z = new Float64Array(n * d); for (let i = 0; i < Z.length; i++) Z[i] = g.normal(); return { X: Z, y: t }; };
  const R = made ? draw(rng.fork('rows')) : { X: Float64Array.from(X), y: Float64Array.from(y) }, list = data?.folds?.length === n ? given(data.folds, n) : folds({ n, k: params.folds, rng: rng.fork('folds') }), k = list.length;
  const early = bestColumns(R.X, R.y, d, all, q), whole = middles(R.X, R.y, d, all, early.columns), loss = wrongOn(whole, R.X, R.y, d, all) / n, wrong = { leak: [], honest: [] }, study = { leak: [], honest: [] };
  const share = (a) => { let w = 0, m = 0; a.forEach((v, j) => { w += v; m += list[j].test.length; }); return m ? w / m : 0; };
  const parts = made ? rounds(again) : 0, tell = teller(3 * k + parts + 3, look);
  const save = () => ({ kind: 'middles', columns: Array.from(early.columns), middles: whole.m.map((v) => Array.from(v)), r: early.r, loss, leak: wrong.leak.slice(), honest: wrong.honest.slice(), ...(study.leak.length ? { studied: { leak: [mean(study.leak), swing(study.leak)], honest: [mean(study.honest), swing(study.honest)], sets: study.leak.length } } : {}) });
  const plane = (s, test) => { const a = s.columns[0], b = s.columns[Math.min(1, q - 1)]; return { points: { x: Float64Array.from(all, (i) => R.X[i * d + a]), y: Float64Array.from(all, (i) => R.X[i * d + b]), c: R.y }, lit: test ? Array.from(test) : [], marks: [0, 1].map((c) => ({ x: s.m[c][0], y: s.m[c][Math.min(1, q - 1)], label: `mean of class ${c}`, tone: c ? 'b' : 'a' })), axes: { x: `column ${a + 1}`, y: `column ${b + 1}` }, title: 'Two best columns' }; };
  const foldBars = () => bars([['leak', 'early', 'b'], ['honest', 'inside', 'a']].flatMap(([kind, label, tone]) => list.map(({ test }, j) => ({ label: `${label} ${j + 1}`, value: (wrong[kind][j] ?? 0) / test.length, tone }))), 'Wrong in each fold', { value: 0.5, label: 'a coin' });
  const againBars = () => bars([spreadBar('chosen before the cut', study.leak, 'b'), spreadBar('chosen inside the folds', study.honest, 'a')], 'On new rows', { value: 0.5, label: 'the truth' }), grid = (j) => matrix(list, n, j, 'Folds');
  if (yield tell('split', { loss }, () => ({ say: `${n} rows with ${readable(d)} columns of pure chance, and classes as by a coin. On new rows, every model is wrong half the time.`, eq: 'folds', put: { n, k }, views: { plane: plane(middles(R.X, R.y, d, all, Int32Array.from({ length: q }, (_, j) => j)), null), matrix: grid(-1), 'bars:folds': foldBars(), 'bars:again': againBars() } }))) return save();
  if (yield tell('pick', { loss }, () => ({ say: `The mistake: the ${q === 1 ? 'column that fits the classes best is' : `${q} columns that fit the classes best are`} chosen on all rows. The best one correlates by ${say(early.r)}, by pure chance.`, eq: 'leak', put: { d, n, 'r_{\\max}': say(early.r) }, views: { plane: plane(whole, null) } }))) return save();
  for (let j = 0; j < k; j++) {
    const { train, test } = list[j], s = middles(R.X, R.y, d, train, early.columns), w = wrongOn(s, R.X, R.y, d, test);
    wrong.leak.push(w);
    if (yield tell('fold', { loss: wrongOn(s, R.X, R.y, d, train) / train.length, leak: share(wrong.leak) }, () => ({ say: `Columns chosen early, round ${j + 1}: ${w} of ${test.length} held-out rows are wrong. It looks very good, but these rows helped to choose.`, eq: 'folds', put: { n, k, j: j + 1 }, views: { plane: plane(s, test), matrix: grid(j), 'bars:folds': foldBars() } }))) return save();
  }
  for (let j = 0; j < k; j++) {
    const { train, test } = list[j], c = bestColumns(R.X, R.y, d, train, q), s = middles(R.X, R.y, d, train, c.columns), w = wrongOn(s, R.X, R.y, d, test), own = wrongOn(s, R.X, R.y, d, train) / train.length, same = c.columns.filter((v) => early.columns.includes(v)).length;
    if (yield tell('pick', { loss: own, ...(j ? { held: share(wrong.honest) } : {}), leak: share(wrong.leak) }, () => ({ say: `Done right, round ${j + 1}: the columns are chosen from the ${train.length} rows learned from. Only ${same} of the ${q} are the same as before.`, eq: 'leak', put: { d, n: train.length, 'r_{\\max}': say(c.r) }, views: { plane: plane(s, null), matrix: grid(j) } }))) return save();
    wrong.honest.push(w);
    if (yield tell('fold', { loss: own, held: share(wrong.honest), leak: share(wrong.leak) }, () => ({ say: `Columns chosen inside, round ${j + 1}: ${w} of ${test.length} held-out rows are wrong.`, eq: 'folds', put: { n, k, j: j + 1 }, views: { plane: plane(s, test), 'bars:folds': foldBars() } }))) return save();
  }
  if (yield tell('mean', { loss, held: share(wrong.honest), leak: share(wrong.leak) }, () => ({ say: `Same rows, same folds, same model: ${percent(share(wrong.leak))} wrong with the leak, ${percent(share(wrong.honest))} without it. The truth is 50 %.`, eq: 'folds', put: { n, k }, views: { plane: plane(whole, null) } }))) return save();
  if (made) {
    const pause = pauses(again);
    for (let b = 0; b < again; b++) {
      const g = rng.fork(`again ${b}`), Q = draw(g), cut = folds({ n, k, rng: g }), c = bestColumns(Q.X, Q.y, d, all, q).columns;
      let u = 0, v = 0;
      for (const { train, test } of cut) { u += wrongOn(middles(Q.X, Q.y, d, train, c), Q.X, Q.y, d, test); v += wrongOn(middles(Q.X, Q.y, d, train, bestColumns(Q.X, Q.y, d, train, q).columns), Q.X, Q.y, d, test); }
      study.leak.push(u / n); study.honest.push(v / n);
      if ((pause(b + 1) || n * d > 2e5) && (yield tell('repeat', { loss, held: mean(study.honest), leak: mean(study.leak) }, () => ({ say: `${b + 1} new sets of pure chance: ${percent(mean(study.leak))} wrong with the leak, ${percent(mean(study.honest))} without.`, eq: 'spread', put: { M: b + 1, '\\bar E': say(mean(study.honest)), S: say(swing(study.honest)) }, views: { 'bars:again': againBars() } })))) return save();
    }
  }
  yield tell('done', { loss, held: made ? mean(study.honest) : share(wrong.honest), leak: made ? mean(study.leak) : share(wrong.leak) }, () => ({ say: made ? `There is nothing to learn here. With the columns chosen too early ${percent(1 - mean(study.leak))} of the answers look right, chosen inside each round ${percent(1 - mean(study.honest))}.` : `${percent(share(wrong.leak))} wrong with the leak, ${percent(share(wrong.honest))} without.`, eq: 'leak', put: { d, n, 'r_{\\max}': say(early.r) } }));
  return save();
}

const stories = { kfold: curve, loo: curve, stratified, time, nested, leak };
const FOLDED = ['kfold', 'stratified', 'time', 'nested', 'leak'];
/** Plain lists for JSON, and typed ones to work with. */
const plain = (v) => (ArrayBuffer.isView(v) ? Array.from(v) : Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, plain(q)])) : v);

export default {
  slug: 'cross-validation',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'rows', label: 'Rows', sign: 'n', kind: 'whole', min: 12, max: 200, step: 1, def: 50, ways: ['kfold', 'loo', 'stratified', 'nested', 'leak'], say: 'All rows there are. Few rows make every estimate swing more.' },
    { id: 'folds', label: 'Folds', sign: 'k', kind: 'whole', min: 2, max: 12, step: 1, def: 5, ways: FOLDED, say: 'Into how many parts the rows are cut. Each part is held out once.' },
    { id: 'top', label: 'Columns', sign: 'p', kind: 'whole', min: 1, max: 10, step: 1, def: 6, ways: ['kfold', 'loo'], say: 'How flexible the curve is. Each column has one bend more than the one before.' },
    { id: 'alpha', label: 'Penalty', sign: '\\alpha', kind: 'number', min: 0, max: 10, step: 0.1, def: 1, ways: ['kfold', 'loo'], say: 'Strength of the ridge penalty on the weights. The shortcut holds for every value.' },
    { id: 'noise', label: 'Noise on y', sign: '\\sigma', kind: 'number', min: 0, max: 1.5, step: 0.05, def: 0.4, ways: ['kfold', 'loo', 'nested'], say: 'How far the rows lie from the true curve.' },
    { id: 'rare', label: 'Share of the rare class', kind: 'number', min: 0.02, max: 0.5, step: 0.01, def: 0.1, ways: ['stratified'], say: 'At least two rows are rare, whatever the share.' },
    { id: 'length', label: 'Values in the series', sign: 'n', kind: 'whole', min: 40, max: 400, step: 10, def: 120, ways: ['time'], say: 'How long the series is that the folds are cut from.' },
    { id: 'near', label: 'Nearest values used', sign: 'm', kind: 'whole', min: 1, max: 10, step: 1, def: 3, ways: ['time'], say: 'A guess is the mean of this many values that lie nearest in time.' },
    { id: 'wide', label: 'Columns of chance', sign: 'd', kind: 'whole', min: 10, max: 3000, step: 10, def: 1000, log: true, ways: ['leak'], say: 'The more columns there are to choose from, the better the best of them fits by chance.' },
    { id: 'pick', label: 'Columns chosen', sign: 'q', kind: 'whole', min: 1, max: 100, step: 1, def: 20, ways: ['leak'], say: 'How many of the best-looking columns the model gets.' },
    { id: 'again', label: 'Repeats', sign: 'M', kind: 'whole', min: 10, max: 300, step: 10, def: 100, say: 'How often everything is done again on new rows, to see how much the answer swings.' },
  ],
  ways: [
    { id: 'kfold', label: 'k folds', say: 'The rows are cut into k parts. Each part is held out once.' },
    { id: 'stratified', label: 'Stratified folds', say: 'With a rare class, every fold gets its share of the rare rows.' },
    { id: 'loo', label: 'Leave one out', say: 'One row at a time, and the shortcut that needs a single training.' },
    { id: 'time', label: 'Folds in time', say: 'For rows in an order: learn from the past, measure on what comes next.' },
    { id: 'nested', label: 'Nested folds', say: 'Choosing among many models happens inside, judging outside.' },
    { id: 'leak', label: 'A leak', say: 'The columns are chosen before the cut, and pure chance looks like a good model.' },
  ],
  where: ['browser', 'server'],
  cost({ n: own, params: q, way, look }) {
    const n = own || (way === 'time' ? q.length : q.rows), M = own ? 0 : q.again, c = q.top + 1, k = q.folds, show = look ? 2e7 : 0;
    const ops = way === 'kfold' || way === 'loo' ? n * n * c * c * 0.8 + 30 * n * n + (M + 1) * (5 * (n * c * c + 30 * n * c + 12 * 3 * c ** 3 + 6000) + n * (3 * c * c + 400) + 40 * n * n * 0.1)
      : way === 'stratified' ? (M + 2) * 2 * (k * n * 60 + 200 * n)
        : way === 'time' ? (M + 2) * 2 * (k * n * 12 + n * (q.near * 12 + 120))
          : way === 'nested' ? (M + 2) * (k * INNER + 2 * k + 2) * (n * 90 + CANDIDATES * 1400 + CANDIDATES * n * 8 / INNER + 2000)
            : (M + 2) * (n * q.wide * (14 + 5 * (k + 1)) + (k + 2) * q.wide * 260 + 2 * k * n * q.pick * 6);
    return { ops: 1.5 * ops + show + 3e6, bytes: 8 * (way === 'leak' ? 3 * n * q.wide + 20 * q.wide : 6 * n * 12 + (way === 'loo' ? n * n : 0)) + 3e6 + (look ? 4e7 : 0) };
  },
  grads: 'none: every model here is solved in one go, no step follows a gradient',
  * train(given) { return yield* stories[given.way](given); },
  /** The model trained on all rows, as it would be used afterwards. */
  predict(s, X, n) {
    const d = n ? X.length / n : 1, out = new Float64Array(n);
    if (s.kind === 'curve') { const c = s.theta.length, A = curveColumns(Float64Array.from({ length: n }, (_, i) => X[i * d]), c - 1); for (let i = 0; i < n; i++) out[i] = at(A, c, i, s.theta); }
    else if (s.kind === 'line') { const A = plainColumns(X, n, d); for (let i = 0; i < n; i++) out[i] = at(A, d + 1, i, s.theta); }
    else if (s.kind === 'classes') for (let i = 0; i < n; i++) out[i] = s.w[0] * X[i * d] + s.w[1] * X[i * d + 1] + s.b > 0 ? 1 : 0;
    else if (s.kind === 'nearest') { const free = new Uint8Array(s.values.length).fill(1); for (let i = 0; i < n; i++) out[i] = nearest(s.values, free, X[i * d], s.near); }
    else for (let i = 0; i < n; i++) out[i] = sideOf({ columns: s.columns, m: s.middles }, X, d, i);
    return out;
  },
  save: plain,
  load: (s) => ({ ...s, ...(s.theta ? { theta: Float64Array.from(s.theta) } : {}), ...(s.values ? { values: Float64Array.from(s.values) } : {}) }),
};
