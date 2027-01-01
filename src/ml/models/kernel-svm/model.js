// Support vector machine with kernels: a straight border in a space of many more columns, which is a bent one in the columns we see.
// What is solved is the dual, one weight α for each row:  W(α) = Σ α − ½ ΣΣ α α s s K  is made large, 0 ≤ α ≤ C, Σ α s = 0.
// Sequential minimal optimisation: two weights at a time, because one alone could not move. The three ways differ in which two.
// More than two classes: one border for each pair of them, and the pairs vote.
import { standardise, take, takeRows } from '../../core/data.js';
import { columnsOf, fitTo, flowOf, say, someRows } from '../../core/fit.js';
import { pairUp, shareOf, slopeOf } from '../_svm/sure.js';

const LOW = -1, HIGH = 3;                                  // margins beyond this are drawn at the edge
const TINY = 1e-12, ROOM = 8e7;                            // the least curvature, and the bytes that rows of the kernel matrix may take
const clip = (v, low, high) => (v < low ? low : v > high ? high : v);

/* ── Kernels ── */
/** γ as in scikit-learn's 'scale', times the setting: 1 / (columns · variance of all values). */
function kernelOf({ kernel, gamma, degree, coef0 }, Z, n, d) {
  let mean = 0, v = 0;
  for (let i = 0; i < n * d; i++) mean += Z[i] / (n * d);
  for (let i = 0; i < n * d; i++) v += (Z[i] - mean) ** 2 / (n * d);
  return { kind: kernel, g: gamma / (d * (v > TINY ? v : 1)), p: degree, r: coef0 };
}
/** k(z, row) for m rows of A into out. square: |row|² of each of them. */
function fill({ kind, g, p, r }, A, square, m, d, z, from, out) {
  let own = 0;
  for (let j = 0; j < d; j++) own += z[from + j] * z[from + j];
  for (let i = 0, q = 0; i < m; i++) { let s = 0; for (let j = 0; j < d; j++, q++) s += A[q] * z[from + j]; out[i] = s; }
  if (kind === 'rbf') for (let i = 0; i < m; i++) out[i] = Math.exp(-g * Math.max(0, square[i] + own - 2 * out[i]));
  else if (kind === 'poly') for (let i = 0; i < m; i++) out[i] = (g * out[i] + r) ** p;
  else if (kind === 'sigmoid') for (let i = 0; i < m; i++) out[i] = Math.tanh(g * out[i] + r);
  return out;
}
const squares = (A, m, d) => { const out = new Float64Array(m); for (let i = 0, q = 0; i < m; i++) for (let j = 0; j < d; j++, q++) out[i] += A[q] * A[q]; return out; };
/** The rows of the kernel matrix, worked out when they are asked for. When the room is used up, the one that was not needed longest goes. */
function matrixOf(kernel, A, m, d, room) {
  const square = squares(A, m, d), most = Math.min(m, Math.max(2, Math.floor(ROOM / (8 * m)))), all = room && room.length >= most * m ? room : new Float64Array(most * m);
  const place = new Int32Array(m).fill(-1), who = new Int32Array(most), used = new Float64Array(most);
  let clock = 0, full = 0;
  const row = (i) => {
    let p = place[i];
    if (p < 0) {
      if (full < most) p = full++; else { p = 0; for (let q = 1; q < most; q++) if (used[q] < used[p]) p = q; place[who[p]] = -1; }
      place[i] = p; who[p] = i; row.made++;
      fill(kernel, A, square, m, d, A, i * d, all.subarray(p * m, p * m + m));
    }
    used[p] = ++clock;
    return all.subarray(p * m, p * m + m);
  };
  row.made = 0; row.square = square;
  return row;
}

/* ── The work on two weights ── */
/**
 * Everything for one border. F = s − Σ α s K is what is missing to s at each row, without b. At the answer every row that may still push up
 * (α can move so that f grows) has F ≤ b, and every row that may push down has F ≥ b: then no pair can make W larger.
 */
function problem(kernel, A, side, m, d, C, { tol, most, way, rng, room }) {
  const row = matrixOf(kernel, A, m, d, room), diag = new Float64Array(m), one = new Float64Array(1);
  for (let i = 0; i < m; i++) diag[i] = fill(kernel, A.subarray(i * d, i * d + d), row.square.subarray(i, i + 1), 1, d, A, i * d, one)[0];
  return { A, side, m, d, C, tol, most, way, rng, row, diag, alpha: new Float64Array(m), F: Float64Array.from(side), i: -1, j: -1, high: 1, low: -1, step: 0 };
}
/** Chooses the pair (i, j): i may push up, j may push down. False when no pair is off by more than tol. */
function pick(P) {
  const { m, side, alpha, F, C, diag, way, tol } = P;
  let i = -1, last = -1, high = -Infinity, low = Infinity;
  for (let t = 0; t < m; t++) {
    const a = alpha[t], plus = side[t] > 0;
    if ((plus ? a < C : a > 0) && F[t] > high) { high = F[t]; i = t; }
    if ((plus ? a > 0 : a < C) && F[t] < low) { low = F[t]; last = t; }
  }
  P.high = high; P.low = low;
  if (!(high - low > tol)) return false;
  let j = last;
  if (way === 'second') {                                   // the partner with which W grows most: (F_i − F_j)² / (2η)
    const K = P.row(i);
    let best = -Infinity;
    for (let t = 0; t < m; t++) {
      if (!(side[t] > 0 ? alpha[t] > 0 : alpha[t] < C) || !(F[t] < high)) continue;
      const gap = high - F[t], eta = Math.max(TINY, diag[i] + diag[t] - 2 * K[t]), gain = (gap * gap) / eta;
      if (gain > best) { best = gain; j = t; }
    }
  } else if (way === 'random') {                            // any row that is off, and any partner that fits it
    let seen = 0;
    for (let t = 0; t < m; t++) if ((side[t] > 0 ? alpha[t] < C : alpha[t] > 0) && F[t] > low + tol) seen++;
    let want = P.rng.int(seen);
    for (let t = 0; t < m; t++) if ((side[t] > 0 ? alpha[t] < C : alpha[t] > 0) && F[t] > low + tol && want-- === 0) { i = t; break; }
    seen = 0;
    for (let t = 0; t < m; t++) if ((side[t] > 0 ? alpha[t] > 0 : alpha[t] < C) && F[t] < F[i] - tol) seen++;
    want = P.rng.int(seen);
    for (let t = 0; t < m; t++) if ((side[t] > 0 ? alpha[t] > 0 : alpha[t] < C) && F[t] < F[i] - tol && want-- === 0) { j = t; break; }
  }
  P.i = i; P.j = j;
  return true;
}
/** The best step for the chosen pair, cut by the box: α_i + s_i δ and α_j − s_j δ keep Σ α s as it is. */
function move(P) {
  const { m, i, j, side, alpha, F, C, diag } = P, a = P.row(i), b = P.row(j), eta = diag[i] + diag[j] - 2 * a[j], off = F[i] - F[j];
  const free = off / Math.max(TINY, eta), left = side[i] > 0 ? C - alpha[i] : alpha[i], right = side[j] > 0 ? alpha[j] : C - alpha[j], delta = Math.min(free, left, right);
  P.was = [alpha[i], alpha[j]]; P.free = free; P.delta = delta; P.eta = eta; P.off = off;
  alpha[i] = delta === left ? (side[i] > 0 ? C : 0) : alpha[i] + side[i] * delta;
  alpha[j] = delta === right ? (side[j] > 0 ? 0 : C) : alpha[j] - side[j] * delta;
  for (let t = 0; t < m; t++) F[t] -= delta * (a[t] - b[t]);
  P.step++;
}
/** b: where the rows with 0 < α < C say it is, else the middle of what is allowed. */
function shift({ m, alpha, F, C, high, low }) {
  let sum = 0, count = 0;
  for (let t = 0; t < m; t++) if (alpha[t] > 0 && alpha[t] < C) { sum += F[t]; count++; }
  return count ? sum / count : Number.isFinite(high + low) ? (high + low) / 2 : 0;
}
/**
 * Is there a pair of rows with a squared distance K_ii + K_jj − 2 K_ij below 0? Then the kernel is no product of two vectors, W bends upwards in
 * places, and the run may end at one of several borders. Bell, line and polynomials with r ≥ 0 never do that, tanh often does.
 */
function bends(kernel, Z, n, d) {
  if (kernel.kind !== 'sigmoid' && !(kernel.kind === 'poly' && kernel.r < 0)) return false;
  const rows = someRows(n, 150), m = rows.length, A = takeRows(Z, d, rows), square = squares(A, m, d), K = Array.from({ length: m }, (_, i) => fill(kernel, A, square, m, d, A, i * d, new Float64Array(m)));
  for (let i = 0; i < m; i++) for (let j = 0; j < i; j++) if (K[i][i] + K[j][j] - 2 * K[i][j] < -1e-9) return true;
  return false;
}
/** How far the row that fits the conditions of Karush, Kuhn and Tucker least is off: margin ≥ 1 where α < C, margin ≤ 1 where α > 0. */
function missOf({ m, side, alpha, F, C }, b) {
  let miss = 0;
  for (let t = 0; t < m; t++) { const x = side[t] * (F[t] - b); if (alpha[t] < C && x > miss) miss = x; if (alpha[t] > 0 && -x > miss) miss = -x; }
  return miss;
}
/** Price J of the border as it is now, and W, which no price can be below. Both come out of α and F alone. */
function worth(P) {
  const { m, side, alpha, F, C } = P, b = shift(P);
  let square = 0, sum = 0, slack = 0, held = 0;
  for (let t = 0; t < m; t++) { if (alpha[t] > 0) { held++; sum += alpha[t]; square += alpha[t] * (1 - side[t] * F[t]); } const x = side[t] * (F[t] - b); if (x > 0) slack += x; }
  return { loss: 0.5 * square + C * slack, floor: sum - 0.5 * square, held, b, square };
}
const solve = (P) => { while (P.step < P.most && pick(P)) move(P); return P; };

/** Which rows are support vectors of any border: each is kept once. enter(P, rowsOf) gives their places and the numbers α s. */
function ledger() {
  const place = new Map(), rows = [];
  return { rows, place, enter({ m, alpha, side }, rowsOf) {
    const at = [], coef = [];
    for (let t = 0; t < m; t++) if (alpha[t] > 0) { const r = rowsOf[t]; if (!place.has(r)) { place.set(r, rows.length); rows.push(r); } at.push(place.get(r)); coef.push(alpha[t] * side[t]); }
    return { at: Int32Array.from(at), coef: Float64Array.from(coef) };
  } };
}
/**
 * From the distances to all borders (n × pairs) to one score for each class: votes of the pairs, and between classes with equally many votes the
 * sum of the distances decides. The same as decision_function of scikit-learn. Two classes: 0 and f.
 */
function tally(f, n, pairs, k) {
  const P = pairs.length, G = new Float64Array(n * k), sum = new Float64Array(k);
  if (k === 2 && P === 1) return pairUp(f);
  for (let i = 0; i < n; i++) {
    sum.fill(0);
    for (let q = 0; q < P; q++) { const { a1, b1 } = pairs[q], v = f[i * P + q]; G[i * k + (v > 0 ? b1 : a1)]++; sum[b1] += v; sum[a1] -= v; }
    for (let c = 0; c < k; c++) G[i * k + c] += sum[c] / (3 * (Math.abs(sum[c]) + 1));
  }
  return G;
}
/** The number a of _svm/sure.js: at most 900 rows (more with many classes) in thirds, each scored by borders made from the other two. */
function sureness(kernel, Z, y, n, d, k, pairs, C, rng, room) {
  const size = Math.min(n, clip(300 * k, 900, 3000)), rows = size < n ? rng.some(n, size) : rng.order(n), G = new Float64Array(size * k);
  if (size < 6 || !pairs.length) return 1;
  const mean = new Float64Array(d), scale = new Float64Array(d).fill(1);
  for (let part = 0; part < 3; part++) {
    const train = rows.filter((_, i) => i % 3 !== part), test = rows.filter((_, i) => i % 3 === part), book = ledger();
    const made = pairs.map(({ a1, b1 }) => {
      const mine = train.filter((r) => y[r] === a1 || y[r] === b1), side = Int8Array.from(mine, (r) => (y[r] === b1 ? 1 : -1)), up = side.reduce((s, v) => s + (v > 0 ? 1 : 0), 0);
      if (!up || up === mine.length) return { at: [], coef: [], b: up ? 1 : -1 };
      const one = solve(problem(kernel, takeRows(Z, d, mine), side, mine.length, d, C, { tol: 1e-2, most: 20000, way: 'second', room }));
      return { ...book.enter(one, mine), b: shift(one) };
    });
    const V = votes({ kernel, mean, scale, d, k, sv: takeRows(Z, d, book.rows), m: book.rows.length, pairs: made.map((one, q) => ({ ...pairs[q], ...one })) }, takeRows(Z, d, test), test.length);
    for (let i = 0; i < test.length; i++) G.set(V.subarray(i * k, (i + 1) * k), (i * 3 + part) * k);
  }
  return slopeOf(G, take(y, rows), size, k);
}

/* ── The trained model ── */
/** The distance (in units of the margin) of each row of X to every border: n × pairs. */
function distances({ kernel, mean, scale, d, sv, m, pairs }, X, n, out = new Float64Array(n * pairs.length)) {
  const P = pairs.length, z = new Float64Array(d), K = new Float64Array(m), square = squares(sv, m, d);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) z[j] = (X[i * d + j] - mean[j]) / scale[j];
    fill(kernel, sv, square, m, d, z, 0, K);
    for (let q = 0; q < P; q++) { const { at, coef, b } = pairs[q]; let f = b; for (let t = 0; t < at.length; t++) f += coef[t] * K[at[t]]; out[i * P + q] = f; }
  }
  return out;
}
/** tally of the distances, in blocks of rows: 180 classes are 16,110 borders, and the distances of 3,000 rows to all of them would take 387 MB. */
function votes(state, X, n) {
  const { d, k, pairs } = state, size = Math.max(1, Math.floor(1e6 / pairs.length));
  if (n <= size) return tally(distances(state, X, n), n, pairs, k);
  const G = new Float64Array(n * k), room = new Float64Array(size * pairs.length);
  for (let at = 0; at < n; at += size) { const m = Math.min(size, n - at); G.set(tally(distances(state, X.subarray(at * d, (at + m) * d), m, room.subarray(0, m * pairs.length)), m, pairs, k), at * k); }
  return G;
}
function predict(state, X, n) {
  const { k, pairs, present } = state, out = new Float64Array(n).fill(present[0]);
  if (!pairs.length) return out;
  const G = votes(state, X, n);
  for (let i = 0; i < n; i++) for (const c of present) if (G[i * k + c] > G[i * k + out[i]]) out[i] = c;
  return out;
}
function proba(state, X, n) {
  const { k, pairs, present, sure } = state, seen = new Uint8Array(k);
  for (const c of present) seen[c] = 1;
  return shareOf(pairs.length ? votes(state, X, n) : new Float64Array(n * k), sure, n, k, seen);
}

/* ── Pictures ── */
/** The lines where v, given at the middle of the cells of a box, has the value `level`: a list of lists of points, longest first. */
function heightLines(v, { w, h, x0, x1, y0, y1 }, level) {
  const next = new Map(), place = new Map(), join = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) { if (!next.has(p)) next.set(p, []); next.get(p).push(q); } };
  const spot = (r, q, up) => {                              // where the line crosses the edge from cell (r, q) to the right or upwards
    const key = 2 * (r * w + q) + up;
    if (!place.has(key)) { const a = v[r * w + q] - level, b = v[up ? (r + 1) * w + q : r * w + q + 1] - level, t = a / (a - b); place.set(key, [x0 + ((q + 0.5 + (up ? 0 : t)) / w) * (x1 - x0), y0 + ((r + 0.5 + (up ? t : 0)) / h) * (y1 - y0)]); }
    return key;
  };
  for (let r = 0; r + 1 < h; r++) for (let q = 0; q + 1 < w; q++) {
    const a = v[r * w + q] > level, b = v[r * w + q + 1] > level, c = v[(r + 1) * w + q + 1] > level, e = v[(r + 1) * w + q] > level, hit = [];
    if (a !== b) hit.push(spot(r, q, 0)); if (b !== c) hit.push(spot(r, q + 1, 1)); if (c !== e) hit.push(spot(r + 1, q, 0)); if (e !== a) hit.push(spot(r, q, 1));
    for (let t = 0; t + 1 < hit.length; t += 2) join(hit[t], hit[t + 1]);
  }
  const seen = new Set(), lines = [];
  const walk = (key) => { const line = []; for (let at = key; at !== undefined;) { seen.add(at); line.push(place.get(at).map((x) => Number(x.toPrecision(5)))); const to = next.get(at).find((n) => !seen.has(n)); if (to === undefined && next.get(at).includes(key) && line.length > 2) line.push(line[0]); at = to; } return line; };
  for (const [key, list] of next) if (list.length === 1 && !seen.has(key)) lines.push(walk(key));
  for (const key of next.keys()) if (!seen.has(key)) lines.push(walk(key));
  return lines.sort((a, b) => b.length - a.length);
}

function painter({ X, y, n, d, k, columns, names, target, show, S, kernel, C, numberOf }) {
  const [a, b] = show, flat = d === 1, rows = someRows(n, 1200), pos = columnsOf(X, n, d, show), w = 52, h = 39, cells = w * h;
  const points = { x: Float64Array.from(rows, (r) => pos.x[r]), y: Float64Array.from(rows, (r) => (flat ? y[r] : pos.y[r])), c: Float64Array.from(rows, (r) => y[r]) };
  const box = { w, h, ...fitTo(points, { air: 0.06 }) }, placeOf = new Map(Array.from(rows, (r, i) => [r, i]));
  if (flat) { box.y0 = -0.6; box.y1 = Math.max(1, k - 1) + 0.6; }
  // the cells of the field in the scaled columns, all other columns at their mean
  const mid = S.on ? null : standardise(X, n, d).mean, G = new Float64Array(cells * d), raw = new Float64Array(cells * d), mean = S.on ? S.mean : mid;
  for (let r = 0, i = 0; r < h; r++) for (let q = 0; q < w; q++, i++) {
    for (let j = 0; j < d; j++) raw[i * d + j] = mean[j];
    if (!flat) raw[i * d + b] = box.y0 + ((r + 0.5) / h) * (box.y1 - box.y0);
    raw[i * d + a] = box.x0 + ((q + 0.5) / w) * (box.x1 - box.x0);
    for (let j = 0; j < d; j++) G[i * d + j] = (raw[i * d + j] - S.mean[j]) / S.scale[j];
  }
  const square = squares(G, cells, d), out = new Float64Array(cells), wide = [0, C, C, 0, 0].map((x, i) => [x, [0, 0, C, C, 0][i]]);
  const at = (row) => ({ x: X[row * d + a], y: flat ? y[row] : X[row * d + b] });
  // how two weights flow while all others rest: uphill on W, along the line that keeps Σ α s. F, α and K as they are now
  const arrows = (si, sj, fi, fj, ai, aj, kii, kjj, kij) => flowOf((u, v) => { const du = si * (u - ai), dv = sj * (v - aj), q = (fi - du * kii - dv * kij - fj + du * kij + dv * kjj) / 2; return [si * q, -sj * q]; }, { x: [0, C], y: [0, C] }, 11, 9);
  const example = ([low, top]) => {                         // for the first picture: the first row of each class, all weights 0
    const two = [y.indexOf(top), y.indexOf(low)], A = new Float64Array(2 * d), K = [0, 1].map(() => new Float64Array(2));
    two.forEach((r, i) => { for (let j = 0; j < d; j++) A[i * d + j] = (X[r * d + j] - S.mean[j]) / S.scale[j]; });
    for (const i of [0, 1]) fill(kernel, A, squares(A, 2, d), 2, d, A, i * d, K[i]);
    return { arrows: arrows(1, -1, 1, -1, 0, 0, K[0][0], K[1][1], K[0][1]) };
  };
  return {
    first(pair) {
      const list = Array.from(someRows(n, 44)).sort((p, q) => y[p] - y[q] || p - q), m = list.length, A = new Float64Array(m * d), K = new Float64Array(m * m);
      list.forEach((r, i) => { for (let j = 0; j < d; j++) A[i * d + j] = (X[r * d + j] - S.mean[j]) / S.scale[j]; });
      const q = squares(A, m, d);
      for (let i = 0; i < m; i++) K.set(fill(kernel, A, q, m, d, A, i * d, new Float64Array(m)), i * m);
      return {
        plane: { points, marks: [], lines: [], lit: [], axes: { x: columns[a], y: flat ? target : columns[b] }, field: { ...box, c: new Uint8Array(cells), p: new Float32Array(cells).fill(1 / Math.max(2, k)) } },
        'plane:box': { title: 'Box of the two weights', points: { x: [], y: [] }, axes: { x: 'weight α of the first row', y: 'weight α of the second row' }, box: [-0.35 * C, 1.35 * C, -0.35 * C, 1.35 * C], lines: [{ points: wide, tone: 'quiet', label: 'the box' }] },
        matrix: { title: `Kernel of ${m} rows`, rows: m, cols: m, values: K, tone: kernel.kind === 'rbf' ? 'one-sided' : 'two-sided' },
        'plane:kkt': { title: 'Weight and margin', points: { x: [], y: [] }, axes: { x: 'weight α of a row', y: `its margin, cut at ${LOW} and ${HIGH}` }, box: [-0.06 * C, 1.06 * C, LOW - 0.15, HIGH + 0.15], lines: [{ points: [[0, HIGH], [0, 1], [C, 1], [C, LOW]], tone: 'quiet', wide: 1, dash: true, label: 'where every row must end' }] },
        ...(pair ? { flow: { title: 'Flow of the two weights', x: [0, C], y: [0, C], axes: { x: 'weight α of the first row', y: 'weight α of the second row' }, ...example(pair), at: [0, 0], paths: [] } } : {}),
      };
    },
    /** The pictures of one border while it is made. rowsOf: the row numbers of the problem in the table. */
    border(P, rowsOf, [low, top]) {
      const f = new Float64Array(cells), done = new Float64Array(P.m), { side, alpha } = P;
      const who = (t) => `row ${numberOf(rowsOf[t])}`;
      return (pair = true, marked = false) => {
        for (let t = 0; t < P.m; t++) { if (alpha[t] === done[t]) continue; fill(kernel, G, square, cells, d, P.A, t * d, out); const v = (alpha[t] - done[t]) * side[t]; for (let i = 0; i < cells; i++) f[i] += v * out[i]; done[t] = alpha[t]; }
        const shiftBy = shift(P), g = Float64Array.from(f, (v) => v + shiftBy), c = Uint8Array.from(g, (v) => (v > 0 ? top : low)), p = Float32Array.from(g, (v) => 0.5 + 0.5 * Math.min(1, Math.abs(v)));
        const lines = [[1, top], [-1, low]].flatMap(([level, whose]) => heightLines(g, box, level).filter((l) => l.length > 2).slice(0, 12).map((pts, i) => ({ points: pts, tone: 'abcdefgh'[whose % 8], dash: true, ...(i ? {} : { label: `f = ${level}` }) })));
        const lit = [];
        for (let t = 0; t < P.m; t++) if (alpha[t] > 0) { const i = placeOf.get(rowsOf[t]); if (i !== undefined) lit.push(i); }
        const view = { plane: { field: { ...box, c, p }, lines, lit, marks: marked ? [P.i, P.j].map((t, i) => ({ ...at(rowsOf[t]), label: `${i ? 'second' : 'first'}: ${who(t)}`, tone: 'main' })) : null } };
        const few = someRows(P.m, 200);
        view['plane:kkt'] = { points: { x: Float32Array.from(few, (t) => alpha[t]), y: Float32Array.from(few, (t) => clip(1 - side[t] * (P.F[t] - shiftBy), LOW, HIGH)), c: Uint8Array.from(few, (t) => (side[t] > 0 ? top : low)) } };
        if (!pair) return view;
        const { i, j, was, delta, free } = P, si = side[i], sj = side[j], go = (v) => [was[0] + si * v, was[1] - sj * v];
        const far = (s, v, edge) => (s > 0 ? C - v : v) + edge * C, ahead = (edge) => Math.min(far(si, was[0], edge), far(-sj, was[1], edge)), back = Math.min(far(-si, was[0], 0.35), far(sj, was[1], 0.35)), most = ahead(0.2);
        const marks = [{ x: was[0], y: was[1], label: 'before', tone: 'quiet' }];
        if (free > delta) { const [x, v] = go(Math.min(free, most)); marks.push({ x, y: v, label: free > most ? 'best, far outside' : 'best without the box', tone: 'bad' }); }
        marks.push({ x: alpha[i], y: alpha[j], label: 'after', tone: 'main' });
        view['plane:box'] = { lines: [{ points: wide, tone: 'quiet', label: 'the box' }, { points: [go(-back), go(ahead(0.35))], tone: 'main', dash: true, label: 'where the sum stays 0' }], marks };
        view.flow = { arrows: arrows(si, sj, P.F[i], P.F[j], alpha[i], alpha[j], P.diag[i], P.diag[j], P.row(i)[j]), at: [alpha[i], alpha[j]], paths: [{ points: [was.slice(), [alpha[i], alpha[j]]], tone: 'main', label: 'this step' }] };
        return view;
      };
    },
    whole(state) {
      const c = predict(state, raw, cells), q = proba(state, raw, cells), p = new Float32Array(cells);
      for (let i = 0; i < cells; i++) for (let t = 0; t < k; t++) p[i] = Math.max(p[i], q[i * k + t]);
      return { plane: { field: { ...box, c: Uint8Array.from(c), p }, marks: null, lit: [...state.rows].map((r) => placeOf.get(r)).filter((i) => i !== undefined), ...(k > 2 ? { lines: null } : {}) } };
    },
  };
}

/* ── The run ── */
function* train({ X, y, n, d, classes: k, names, columns, target, params, way, rng, show, look, data }) {
  const { C, scale: on, tol } = params, S = { ...standardise(X, n, d, on), on }, Z = S.X, kernel = kernelOf(params, Z, n, d), count = new Float64Array(k);
  for (let i = 0; i < n; i++) count[y[i]]++;
  const present = Array.from({ length: k }, (_, c) => c).filter((c) => count[c] > 0), list = [];
  for (let p = 0; p < present.length; p++) for (let q = p + 1; q < present.length; q++) list.push([present[p], present[q]]);
  const numberOf = (i) => (data?.rows?.[i] ?? i) + 1;        // the number of a row in the whole set
  const of = Math.max(1, list.length * params.steps), paint = look ? painter({ X, y, n, d, k, columns, names, target, show, S, kernel, C, numberOf }) : null;
  const pairs = [], book = ledger();
  let total = { loss: 0, floor: 0, held: 0 }, rest = 0, step = 0, over = false;
  for (const [a, b] of list) rest += C * (count[a] + count[b]);
  const widest = list.reduce((m, [a, b]) => Math.max(m, count[a] + count[b]), 0), room = new Float64Array(Math.min(ROOM / 8, widest * widest));      // one block of memory for the kernel rows of all borders
  const values = (now, off) => ({ loss: total.loss + rest + now.loss, floor: total.floor + now.floor, support: book.rows.length + now.held, off });
  const pack = () => ({ kernel, mean: S.mean, scale: S.scale, d, k, present, m: book.rows.length, sv: takeRows(Z, d, book.rows), pairs: list.map(([a1, b1], q) => pairs[q] ?? { a1, b1, at: new Int32Array(0), coef: new Float64Array(0), b: 0 }), sure: 1 });
  const none = { loss: 0, floor: 0, held: 0 }, start = { phase: 'start', step: 0, of, values: values(none, list.length ? 2 : 0) };
  if (look) Object.assign(start, {
    say: !list.length ? `All rows are ${names[present[0]]}. There is nothing to tell apart.` : `All ${n} weights α are 0. ${kernel.kind === 'linear' ? 'The kernel is the plain product of two rows.' : `The kernel uses γ = ${say(kernel.g)}.`}${list.length > 1 ? ` There are ${list.length} pairs of classes.` : ''}`,
    eq: { sigmoid: 'tanh', linear: 'product' }[kernel.kind] ?? kernel.kind, put: kernel.kind === 'linear' ? { d } : { gamma: say(kernel.g), ...(kernel.kind === 'poly' ? { p: kernel.p, r: kernel.r } : kernel.kind === 'sigmoid' ? { r: kernel.r } : {}) }, views: paint.first(list[0]),
  });
  if (yield start) return pack();

  // pictures: the first steps one by one, then at growing distances
  const close = Math.max(1, Math.floor(60 / Math.max(1, list.length))), grow = Math.max(1.02, (params.steps / close) ** (1 / clip(Math.floor(200 / Math.max(1, list.length)), 2, 130)));
  let late = false, worst = 0;
  for (let q = 0; q < list.length && !over; q++) {
    const [a1, b1] = list[q], rows = Int32Array.from({ length: n }, (_, i) => i).filter((i) => y[i] === a1 || y[i] === b1), m = rows.length;
    const A = list.length === 1 ? Z : takeRows(Z, d, rows), side = Int8Array.from(rows, (r) => (y[r] === b1 ? 1 : -1));
    const P = problem(kernel, A, side, m, d, C, { tol, most: params.steps, way, rng, room }), draw = look ? paint.border(P, rows, [a1, b1]) : null, whose = list.length > 1 ? `${names[a1]} against ${names[b1]}: ` : '';
    rest -= C * m;
    let next = 1, work = 0, now = worth(P);
    const begin = step;
    while (P.step < P.most && pick(P)) {
      const t = P.step + 1, near = look && !q && t <= 6, due = look && (near || t >= next);
      if (near && (yield { phase: 'pick', step: begin + P.step, of, say: `${whose}rows ${numberOf(rows[P.i])} and ${numberOf(rows[P.j])} are chosen. ${way === 'random' ? 'They are' : 'The worst pair is'} off by ${say(way === 'random' ? P.F[P.i] - P.F[P.j] : P.high - P.low)}.`.replace(/^r/, 'R'), eq: { second: 'second', first: 'pick', random: 'clip' }[way], put: way === 'second' ? { i: numberOf(rows[P.i]), j: numberOf(rows[P.j]) } : way === 'first' ? { F_i: say(P.F[P.i]), F_j: say(P.F[P.j]) } : { 'F_i - F_j': say(P.F[P.i] - P.F[P.j]) }, values: values(now, P.high - P.low), views: { plane: draw(false, true).plane } })) { over = true; break; }
      const off = P.high - P.low;
      move(P);
      work += m * (way === 'second' ? 7 : 5) + (P.row.made > (P.seen ?? 0) ? 2 * m * (d + 12) : 0); P.seen = P.row.made;
      if (due) {
        next = t < close ? t + 1 : Math.max(t + 1, Math.ceil(t * grow)); now = worth(P);
        const cut = P.free > P.delta;
        if (yield { phase: 'clip', step: begin + t, of, say: `${whose}step ${t}, rows ${numberOf(rows[P.i])} and ${numberOf(rows[P.j])}: ${cut ? `the best step is ${say(P.free)}, and the box allows ${say(P.delta)}.` : `the best step ${say(P.delta)} lies inside the box.`}`.replace(/^s/, 'S'), eq: 'clip', put: { 'F_i - F_j': say(P.off), eta: say(P.eta), delta: say(P.delta) }, values: values(now, off), views: draw(true, near) }) { over = true; break; }
      } else if (!look && work > 1.5e7) { work = 0; now = worth(P); if (yield { phase: 'clip', step: begin + P.step, of, values: values(now, off) }) { over = true; break; } }
    }
    step = begin + P.step;
    now = worth(P);
    const off = Number.isFinite(P.high - P.low) ? Math.max(0, P.high - P.low) : 0;
    if (off > tol) late = true;
    worst = Math.max(worst, off);
    let zero = 0, free = 0, full = 0;
    for (const v of P.alpha) if (v <= 0) zero++; else if (v >= C) full++; else free++;
    total = { loss: total.loss + now.loss, floor: total.floor + now.floor };
    pairs.push({ a1, b1, ...book.enter(P, rows), b: now.b });
    if (over) break;
    const frame = { phase: 'check', step, of, values: values(none, off) };
    if (look) Object.assign(frame, { say: off > tol ? `${whose}the steps are used up. The worst pair is still off by ${say(off)}.`.replace(/^t/, 'T') : `${whose}after ${P.step} ${P.step === 1 ? 'step' : 'steps'} all rows keep the conditions to within ${say(missOf(P, now.b), 2)}. α = 0: ${zero}, between: ${free}, at C: ${full}.`.replace(/^a/, 'A'), eq: 'kkt', put: { b: say(now.b), C }, views: draw(false) });
    if (yield frame) over = true;
  }
  const state = pack();
  state.sure = sureness(kernel, Z, y, n, d, k, state.pairs, C, rng.fork('sure'), room);
  if (over) {                                               // the time is over or somebody pressed stop: say how far it came
    if (look && worst > tol) yield { phase: 'check', step, of, values: values(none, worst), say: `It ended early, after ${step} ${step === 1 ? 'step' : 'steps'}${list.length > 1 ? ` and with ${pairs.length} of ${list.length} borders` : ''}. The worst pair is still off by ${say(worst)}. Fewer rows or a smaller C need fewer steps.`, eq: 'pick', put: {} };
    return state;
  }
  const note = !look ? '' : late ? ' Some pairs used up their steps.' : bends(kernel, Z, n, d) ? ' This kernel is no true product: another way to choose pairs may end at another border.' : '';
  const frame = { phase: 'sure', step, of, values: values(none, worst) };
  if (look) Object.assign(frame, {
    say: !list.length ? 'Every new row gets the only class there is.' : list.length > 1 ? `The ${list.length} pairs vote. ${book.rows.length} of ${n} rows are kept as support vectors${note ? `.${note}` : ', all others are no longer needed.'}`
      : `${book.rows.length} of ${n} rows are kept as support vectors.${note || ` At f = 1 the class ${names[1]} has the probability ${say(100 / (1 + Math.exp(-state.sure)))} %, on the border 50 %.`}`,
    eq: list.length > 1 ? 'vote' : 'sure', put: list.length > 1 ? { k: present.length } : { a: say(state.sure) }, views: paint.whole({ ...state, rows: book.rows }),
  });
  yield frame;
  return state;
}

export default {
  slug: 'kernel-svm',
  task: 'classification',
  needs: { y: 'class', rows: [2, 20000], features: [1, 500] },
  params: [
    { id: 'C', label: 'Price of a row inside the margin', sign: 'C', kind: 'number', min: 0.01, max: 1000, step: 0.01, def: 1, log: true, say: 'It is also the edge of the box: no row may get a weight above C.' },
    { id: 'kernel', label: 'Kernel', kind: 'choice', def: 'rbf', choices: [['rbf', 'Bell (RBF)'], ['poly', 'Polynomial'], ['sigmoid', 'Sigmoid'], ['linear', 'Linear']], say: 'How the likeness of two rows is measured.' },
    { id: 'gamma', label: 'Gamma, 1 is the usual value', sign: '\\gamma', kind: 'number', min: 0.01, max: 100, step: 0.01, def: 1, log: true, say: 'Small: every row reaches far, the border is smooth. Large: each row only speaks for its surroundings.' },
    { id: 'degree', label: 'Degree', sign: 'p', kind: 'whole', min: 1, max: 8, step: 1, def: 3, say: 'For the polynomial kernel: up to how many columns are multiplied with each other.' },
    { id: 'coef0', label: 'Added number', sign: 'r', kind: 'number', min: -2, max: 5, step: 0.1, def: 1, say: 'Polynomial: how much the lower powers count. Sigmoid: 0 or below fits it best.' },
    { id: 'tol', label: 'Good enough', sign: '\\varepsilon', kind: 'number', min: 1e-9, max: 0.1, step: 1e-9, def: 1e-3, log: true, say: 'Stop when no pair of rows is off by more than this.' },
    { id: 'steps', label: 'Steps at most', kind: 'whole', min: 10, max: 1000000, step: 10, def: 100000, log: true, say: 'For each pair of classes. One step changes two weights.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1 first, else the one with the greatest numbers decides alone.' },
  ],
  ways: [
    { id: 'second', label: 'The pair that gains most', say: 'The worst row, and the partner with which the dual grows most. LIBSVM does it like this.' },
    { id: 'first', label: 'The pair that is off most', say: 'The two rows that break the conditions most, whatever the step will bring.' },
    { id: 'random', label: 'Any pair that is off', say: 'Two rows by chance among those that break the conditions.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, classes = 2, look }) {
    const pairs = Math.max(1, (classes * (classes - 1)) / 2), m = Math.min(n, Math.ceil((2.5 * n) / classes)), kept = Math.min(n, Math.ceil(ROOM / (8 * n)));
    // steps for each row: measured with every kernel on tables with groups and on pure noise, above nearly all of them
    const hard = { second: { linear: 2.2, poly: 4.5 }, first: { rbf: 1.2, sigmoid: 1.2, linear: 4, poly: 8 }, random: { rbf: 6.5, sigmoid: 6.5, linear: 21, poly: 26 } }[way ?? 'second'][params.kernel] ?? 1, one = way === 'random' ? 17 : 7;
    const steps = Math.min(params.steps, 500 + m * (0.5 + 2.2 * params.C ** 0.55) * hard), again = way === 'random' ? 2 : clip(0.3 * params.C ** 0.3, 0.3, 1) * Math.max(0, 1 - kept / m), rows = Math.max(Math.min(m, 2 * steps), m <= kept ? 0 : again * steps);      // again: share of the steps whose row is no longer kept. Measured on ten data sets, above all of them
    return { ops: (look && way === 'random' ? 2 : 1) * pairs * (one * m * steps + 1.6 * rows * m * (d + 5)) + 2e7 + 100 * Math.min(n, 3000) * (d + 14) * (pairs + 4) + (look ? 1.2e8 + 4 * n * 2000 * (d + 14) * (classes - 1) : 0) + 10 * n * d, bytes: 8 * n * kept + 8 * n * d * 3 + 200 * n + 1e7 + 40000 * d + (pairs > 1 ? 8e6 + pairs * (1300 + 12 * m) : 0) + (look ? 1.5e7 + 2028 * 8 * 2 * d : 0) };
  },
  grads: ({ X, y, n, d, params, rng }) => {                 // what SMO climbs, as something to go down: ½ Σ Σ α α s s K − Σ α
    const Z = standardise(X, n, d).X, m = Math.min(n, 40), A = Z.subarray(0, m * d), kernel = kernelOf(params, Z, n, d), row = matrixOf(kernel, A, m, d), s = Array.from(take(y, Array.from({ length: m }, (_, i) => i)), (v) => (v > 0 ? 1 : -1));
    return [{ name: 'the dual', start: Float64Array.from({ length: m }, () => rng.next()), f: (alpha, grad) => {
      let W = 0;
      for (let i = 0; i < m; i++) { const K = row(i); let f = 0; for (let t = 0; t < m; t++) f += alpha[t] * s[t] * K[t]; grad[i] = s[i] * f - 1; W += alpha[i] * (0.5 * s[i] * f - 1); }
      return W;
    } }];
  },
  train, predict, proba,
  save: ({ kernel, mean, scale, d, k, present, m, sv, pairs, sure }) => ({ kernel: { ...kernel }, mean: [...mean], scale: [...scale], d, k, present: [...present], m, sv: Array.from(sv), pairs: pairs.map(({ a1, b1, at, coef, b }) => ({ a1, b1, at: [...at], coef: [...coef], b })), sure }),
  load: (j) => ({ ...j, mean: Float64Array.from(j.mean), scale: Float64Array.from(j.scale), sv: Float64Array.from(j.sv), pairs: j.pairs.map((p) => ({ ...p, at: Int32Array.from(p.at), coef: Float64Array.from(p.coef) })) }),
};
