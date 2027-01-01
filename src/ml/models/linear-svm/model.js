// Linear support vector machine: the straight border with the widest margin. What is made small for each border is
//   J(w, b) = ½(‖w‖² + b²) + C Σ max(0, 1 − s(w·x + b)),   s = +1 or −1, the side on which a row belongs.
// Three ways: Pegasos (a few rows a step), subgradient steps with all rows, and coordinate ascent on the dual, which ends with a proof.
// Two classes need one border, more classes one each: this class against all others. θ holds (w, b) of every border, one after the other.
import { apply, spread, standardise, take, takeRows } from '../../core/data.js';
import { pairUp, shareOf, slopeOf } from '../_svm/sure.js';
import { columnsOf, fitTo, flowOf, say, sayPair, someRows, surfaceOf, thin } from '../../core/fit.js';

const WORK = 1e7;                                        // so many numbers are looked at between two frames that nobody watches
const ON = 1e-3;                                          // so near to 1 a margin counts as being at 1
const sideOf = (label, c, k) => ((k === 1 ? label === 1 : label === c) ? 1 : -1);
const clip = (v, low, high) => (v < low ? low : v > high ? high : v);

/** J and one of its subgradients (the one that does not push at the kink). Also how many rows have a margin of 1 or less somewhere. */
function lossAt(Z, y, n, d, k, C, theta, grad = null, tell = null) {
  const c1 = d + 1;
  let J = 0, held = 0;
  for (let j = 0; j < theta.length; j++) J += 0.5 * theta[j] * theta[j];
  if (grad) grad.set(theta);
  for (let i = 0, p = 0; i < n; i++, p += d) {
    let near = false;
    for (let c = 0, o = 0; c < k; c++, o += c1) {
      let f = theta[o + d];
      for (let j = 0; j < d; j++) f += theta[o + j] * Z[p + j];
      const s = sideOf(y[i], c, k), m = s * f;
      if (m <= 1 + ON) near = true;
      if (!(m < 1)) continue;
      J += C * (1 - m);
      if (grad) { for (let j = 0; j < d; j++) grad[o + j] -= C * s * Z[p + j]; grad[o + d] -= C * s; }
    }
    if (near) held++;
  }
  if (tell) tell.held = held;
  return J;
}

/* ── The dual: a weight α between 0 and C for each row, θ = Σ α s (x, 1) ── */
/** Everything coordinate ascent needs for border c over the rows of Z. */
function dualOf(Z, y, n, d, c, k, C) {
  const side = new Int8Array(n), square = new Float64Array(n);
  for (let i = 0, p = 0; i < n; i++) { side[i] = sideOf(y[i], c, k); let q = 1; for (let j = 0; j < d; j++, p++) q += Z[p] * Z[p]; square[i] = q; }
  return { Z, n, d, C, side, square, alpha: new Float64Array(n), theta: new Float64Array(d + 1) };
}
/** Rows order[from … to−1], one after the other: the best α of a row while all others stand still, cut to 0 … C. Gives the longest way an α went. `ease`: see flowPath. */
function sweep(D, order, from, to, ease = 1) {
  const { Z, d, C, side, square, alpha, theta } = D;
  let far = 0;
  for (let q = from; q < to; q++) {
    const i = order[q], p = i * d, s = side[i], old = alpha[i];
    let f = theta[d];
    for (let j = 0; j < d; j++) f += theta[j] * Z[p + j];
    const now = clip(old - (s * f - 1) / (ease * square[i]), 0, C);
    if (now === old) continue;
    const step = ease * (now - old) * s;
    far = Math.max(far, Math.abs(now - old));
    alpha[i] = now;
    for (let j = 0; j < d; j++) theta[j] += step * Z[p + j];
    theta[d] += step;
  }
  return far;
}
/**
 * Extra turns for the rows with α strictly between 0 and C. They are few and they decide where the border lies, so a turn of them alone costs
 * little and brings much. It ends when they stand still, or after looking at three times all rows (fewer in large tables).
 */
function settle(D, ease = 1) {
  const { n, d, C, alpha } = D, free = [], most = Math.min(3 * n, Math.ceil(WORK / (2 * (d + 4))));
  for (let i = 0; i < n; i++) if (alpha[i] > 0 && alpha[i] < C) free.push(i);
  let looked = 0;
  while (free.length && looked + free.length <= most) { looked += free.length; if (sweep(D, free, 0, free.length, ease) < 1e-9 * C) break; }
  return { looked, free: free.length };
}
/** The value of the dual: no weights at all can cost less than this. */
function floorOf({ alpha, theta }) {
  let D = 0;
  for (let i = 0; i < alpha.length; i++) D += alpha[i];
  for (let j = 0; j < theta.length; j++) D -= 0.5 * theta[j] * theta[j];
  return D;
}
/** One border solved quietly: { theta, alpha, floor, price }. At most `work` numbers are looked at. */
function solve(Z, y, n, d, c, k, C, rng, { tol = 1e-4, work = 3e7, rounds = 1000 } = {}) {
  const D = dualOf(Z, y, n, d, c, k, C), most = Math.min(rounds, Math.max(5, Math.floor(work / (4 * n * (d + 4)))));
  let floor = 0, price = 1e300;
  for (let r = 0; r < most && price - floor > tol * floor; r++) {
    sweep(D, rng.order(n), 0, n); settle(D);
    floor = floorOf(D); price = 0;
    for (let j = 0; j <= d; j++) price += 0.5 * D.theta[j] * D.theta[j];
    for (let i = 0, p = 0; i < n; i++, p += d) { let f = D.theta[d]; for (let j = 0; j < d; j++) f += D.theta[j] * Z[p + j]; price += C * Math.max(0, 1 - D.side[i] * f); }
  }
  return { theta: D.theta, alpha: D.alpha, floor, price };
}

/* ── From a distance to a probability ── */
/**
 * The number a of _svm/sure.js. With many rows for each weight the rows of the training will do; else thirds of them are scored by borders
 * that have not seen them, because a row that holds the margin says nothing about new rows.
 */
function sureness(Z, y, n, d, k, C, theta, rng) {
  const c1 = d + 1, plenty = n > 50 * c1, size = Math.min(n, plenty ? 5000 : clip(Math.floor(1.5e8 / (k * c1 * 100)), 60, 2000)), rows = size < n ? rng.some(n, size) : rng.order(n), G = new Float64Array(size * k);
  const score = (w, row) => { let f = w[d]; for (let j = 0; j < d; j++) f += w[j] * Z[row * d + j]; return f; };
  if (plenty || n < 6) for (let c = 0; c < k; c++) { const w = theta.subarray(c * c1, c * c1 + c1); for (let i = 0; i < size; i++) G[i * k + c] = score(w, rows[i]); }
  else for (let part = 0; part < 3; part++) {
    const train = rows.filter((_, q) => q % 3 !== part), A = takeRows(Z, d, train), t = take(y, train);
    for (let c = 0; c < k; c++) { const w = solve(A, t, train.length, d, c, k, C, rng, { tol: 1e-3, work: 5e7 / k, rounds: 100 }).theta; for (let q = part; q < size; q += 3) G[q * k + c] = score(w, rows[q]); }
  }
  return k === 1 ? slopeOf(pairUp(G), take(y, rows), size, 2) : slopeOf(G, take(y, rows), size, k);
}

/* ── What a trained model is: weights for the columns as they came ── */
function plain(theta, { mean, scale }, d, k, seen) {
  const w = new Float64Array(k * d), b = new Float64Array(k);
  for (let c = 0; c < k; c++) { const o = c * (d + 1); b[c] = theta[o + d]; for (let j = 0; j < d; j++) { w[c * d + j] = theta[o + j] / scale[j]; b[c] -= w[c * d + j] * mean[j]; } }
  return { w, b, d, k, seen, sure: 1 };
}
const scoreAt = ({ w, b, d }, c, X, p) => { let f = b[c]; for (let j = 0; j < d; j++) f += w[c * d + j] * X[p + j]; return f; };
function predict(state, X, n) {
  const { d, k, seen } = state, out = new Float64Array(n);
  for (let i = 0, p = 0; i < n; i++, p += d) {
    if (k === 1) { out[i] = scoreAt(state, 0, X, p) > 0 ? 1 : 0; continue; }
    let best = -Infinity;
    for (let c = 0; c < k; c++) { const f = seen[c] ? scoreAt(state, c, X, p) : -Infinity; if (f > best) { best = f; out[i] = c; } }
  }
  return out;
}
function proba(state, X, n) {
  const { d, k, seen, sure } = state, G = new Float64Array(n * k);
  for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) G[i * k + c] = scoreAt(state, c, X, i * d);
  return k === 1 ? shareOf(pairUp(G), sure, n, 2, [1, 1]) : shareOf(G, sure, n, k, seen);
}

/* ── Pictures ── */
// where a·x + b·y + r = 0 crosses the box: two points, or null
function crossing(a, b, r, { x0, x1, y0, y1 }) {
  const at = [];
  const add = (x, y) => { if (x >= x0 - 1e-9 * (x1 - x0) && x <= x1 + 1e-9 * (x1 - x0) && y >= y0 - 1e-9 * (y1 - y0) && y <= y1 + 1e-9 * (y1 - y0) && !at.some((q) => Math.abs(q[0] - x) < 1e-6 * (x1 - x0) && Math.abs(q[1] - y) < 1e-6 * (y1 - y0))) at.push([x, y]); };
  if (b !== 0) { add(x0, -(a * x0 + r) / b); add(x1, -(a * x1 + r) / b); }
  if (a !== 0) { add(-(b * y0 + r) / a, y0); add(-(b * y1 + r) / a, y1); }
  return at.length > 1 ? [at[0], at[1]] : null;
}
const BINS = [[-Infinity, -1, 'below -1'], [-1, -0.5, '-1 to -0.5'], [-0.5, 0, '-0.5 to 0'], [0, 0.5, '0 to 0.5'], [0.5, 1 - ON, '0.5 to 1'], [1 - ON, 1 + ON, 'at 1'], [1 + ON, 1.5, '1 to 1.5'], [1.5, 2, '1.5 to 2'], [2, 3, '2 to 3'], [3, Infinity, 'above 3']];
function painter({ X, Z, y, n, d, k, columns, names, target, show, S, seen }) {
  const [a, b] = show, flat = d === 1, rows = someRows(n, 1200), pos = columnsOf(X, n, d, show), mean = S.mean, few = k > 1 && k <= 8;
  const points = { x: Float64Array.from(rows, (r) => pos.x[r]), y: Float64Array.from(rows, (r) => (flat ? y[r] : pos.y[r])), c: Float64Array.from(rows, (r) => y[r]) };
  const box = fitTo(points, { air: 0.06 }), w = 56, h = 42;
  if (flat) { box.y0 = -0.6; box.y1 = Math.max(1, k - 1) + 0.6; }
  const mid = S.on ? mean : spread(X, n, d).mean;
  const at = (row) => ({ x: X[row * d + a], y: flat ? y[row] : X[row * d + b] });
  // the bars keep one order: first the columns in which the two sides differ most, at most 16
  const pull = new Float64Array(k * (d + 1)), zero = new Float64Array(k * (d + 1)), bars = [];
  lossAt(Z, y, n, d, k, 1, zero, pull);
  for (let c = 0; c < k; c++) for (let j = 0; j < d; j++) bars.push([k === 1 ? columns[j] : `${names[c]}: ${columns[j]}`, c * (d + 1) + j]);
  if (bars.length > 16) bars.sort((u, v) => Math.abs(pull[v[1]]) - Math.abs(pull[u[1]])).length = 16;
  return {
    at,
    plane(state, theta, whole = false) {
      const parts = Array.from({ length: k }, (_, c) => { let r = state.b[c]; for (let j = 0; j < d; j++) if (j !== a && (flat || j !== b)) r += state.w[c * d + j] * mid[j]; return [state.w[c * d + a], flat ? 0 : state.w[c * d + b], r]; });
      const c = new Uint8Array(w * h), p = new Float32Array(w * h);
      for (let q = 0, i = 0; q < h; q++) for (let z = 0; z < w; z++, i++) {
        const u = box.x0 + ((z + 0.5) / w) * (box.x1 - box.x0), v = box.y0 + ((q + 0.5) / h) * (box.y1 - box.y0);
        if (k === 1) { const f = parts[0][0] * u + parts[0][1] * v + parts[0][2]; c[i] = f > 0 ? 1 : 0; p[i] = 0.5 + 0.5 * Math.min(1, Math.abs(f)); continue; }
        let best = -Infinity;
        for (let m = 0; m < k; m++) { const f = parts[m][0] * u + parts[m][1] * v + parts[m][2]; if (seen[m] && f > best) { best = f; c[i] = m; } }
        p[i] = clip((best + 1) / 2, 1 / k, 1);
      }
      const lines = [], line = (one, level, more, turn) => { const two = crossing(one[0], one[1], one[2] - level, box); if (two) lines.push({ points: turn ? two.reverse() : two, ...more }); };
      if (k === 1) { line(parts[0], 1, { tone: 'b', dash: true, label: 'f = 1' }); line(parts[0], -1, { tone: 'a', dash: true, label: 'f = -1' }); }
      else if (few) for (let m = 0; m < k; m++) line(parts[m], 0, { tone: 'abcdefgh'[m], dash: true, label: `${names[m]} or not` }, m % 2);      // the name stands at the last point: not all at the same side
      const lit = [];
      for (let q = 0; q < rows.length; q++) { const i = rows[q]; for (let m = 0; m < k; m++) { let f = theta[m * (d + 1) + d]; for (let j = 0; j < d; j++) f += theta[m * (d + 1) + j] * Z[i * d + j]; if (sideOf(y[i], m, k) * f <= 1 + ON) { lit.push(q); break; } } }
      const view = { field: { w, h, ...box, c, p }, lines, lit, marks: null };
      return whole ? { ...view, marks: [], points, axes: { x: columns[a], y: flat ? target : columns[b] } } : view;
    },
    bars(theta) {
      return { title: S.on ? 'Weights, scaled' : 'Weights', items: bars.map(([label, o]) => ({ label, value: theta[o], tone: theta[o] < 0 ? 'b' : 'a' })) };
    },
    margins(theta) {
      const count = new Float64Array(BINS.length);
      for (let i = 0; i < n; i++) { const c = k === 1 ? 0 : y[i], o = c * (d + 1); let f = theta[o + d]; for (let j = 0; j < d; j++) f += theta[o + j] * Z[i * d + j]; const m = f * sideOf(y[i], c, k); count[BINS.findIndex(([low, high]) => m >= low && m < high)]++; }
      return { title: 'Rows by their margin', items: BINS.map(([low, , label], i) => ({ label, value: count[i], tone: low < 0 ? 'bad' : i < 6 ? 'main' : 'good' })) };
    },
  };
}

/**
 * The gradient flow dθ/dt ∈ −∂J(θ) from 0, with implicit Euler steps: θ' = θ − h·(a subgradient at θ'). Each step is a small support vector
 * machine: θ' = (θ + h Σ α s (x, 1)) / (1 + h) with α between 0 and C, solved by the same sweeps. That holds at the kinks too.
 */
function flowPath(D, rng, end, steps, rounds) {
  const { n, d, C, alpha, theta } = D, path = [theta.slice()], first = 0.02 / (C * n + 1), old = theta.slice();
  let t = 0;
  alpha.fill(0);
  for (let q = 1; q <= steps; q++) {
    const next = first * (end / first) ** (q / steps), h = next - t, ease = h / (1 + h);
    for (let j = 0; j <= d; j++) theta[j] = old[j] / (1 + h);
    for (let i = 0; i < n; i++) if (alpha[i]) { const v = ease * alpha[i] * D.side[i]; for (let j = 0; j < d; j++) theta[j] += v * D.Z[i * d + j]; theta[d] += v; }
    for (let r = 0; r < rounds; r++) { sweep(D, rng.order(n), 0, n, ease); settle(D, ease); }
    old.set(theta); path.push(theta.slice()); t = next;
  }
  return path;
}
/** J over two weights of one border with the others at their best, the flow and the path of the steps. */
function landscape(Z, y, n, d, k, C, { columns, names, show, on, rng }) {
  const rows = someRows(n, clip(Math.floor(2e6 / (d + 4)), 60, 1000)), m = rows.length, A = takeRows(Z, d, rows), t = take(y, rows), much = (C * n) / m;
  const best = solve(A, t, m, d, 0, k, much, rng, { tol: 1e-5, work: 3e7 }).theta, D = dualOf(A, t, m, d, 0, k, much);
  const curve = flowPath(D, rng, 9, 48, clip(Math.floor(2e7 / (48 * 2 * m * (d + 4))), 2, 12));
  const a = d > 1 ? show[0] : 0, b = d > 1 && show[1] !== show[0] ? show[1] : d, rest = new Float64Array(m);
  for (let i = 0; i < m; i++) { rest[i] = (a === d || b === d ? 0 : best[d]); for (let j = 0; j < d; j++) if (j !== a && j !== b) rest[i] += best[j] * A[i * d + j]; rest[i] *= D.side[i]; }
  let fixed = 0;
  for (let j = 0; j <= d; j++) if (j !== a && j !== b) fixed += 0.5 * best[j] * best[j];
  const of = (i, j) => (j === d ? 1 : A[i * d + j]);
  const height = (u, v) => { let J = fixed + 0.5 * (u * u + v * v); for (let i = 0; i < m; i++) { const q = rest[i] + D.side[i] * (u * of(i, a) + v * of(i, b)); if (q < 1) J += much * (1 - q); } return J; };
  const down = (u, v) => { let p = -u, q = -v; for (let i = 0; i < m; i++) if (rest[i] + D.side[i] * (u * of(i, a) + v * of(i, b)) < 1) { p += much * D.side[i] * of(i, a); q += much * D.side[i] * of(i, b); } return [p, q]; };
  const reach = Math.max(1.6 * Math.abs(best[a]), 1.6 * Math.abs(best[b]), 0.35 * best.reduce((v, w) => Math.max(v, Math.abs(w)), 0), 1e-3);      // the same in both directions, the best place in the middle
  const seen = curve.map((q) => [q[a], q[b]]), box = fitTo([seen, [[0, 0], [best[a] - reach, best[b] - reach], [best[a] + reach, best[b] + reach]]], { air: 0.02 }), x = [box.x0, box.x1], yy = [box.y0, box.y1];
  const whose = k > 1 ? ` (${names[0]})` : '', name = (j) => `${j === d ? 'b' : `weight of ${columns[j]}${on ? ', scaled' : ''}`}${whose}`, axes = { x: name(a), y: name(b) };
  const path = [], inside = (v, [l, h]) => clip(v, l - 0.15 * (h - l), h + 0.15 * (h - l));      // the map cuts the way at its edge, far away need not be exact
  return {
    add(theta) { path.push([inside(theta[a], x), inside(theta[b], yy)]); },
    surface: (whole) => ({ ...(whole ? { title: d > 1 ? 'Price over two weights' : 'Price over w and b', ...surfaceOf(height, { x, y: yy }), axes, others: [{ label: 'gradient flow', path: seen }] } : {}), at: path.at(-1), path: path.slice() }),
    flow: (whole) => ({ ...(whole ? { title: 'The gradient flow', x, y: yy, axes, arrows: flowOf(down, { x, y: yy }) } : {}), at: path.at(-1), paths: [{ points: seen, tone: 'quiet', label: 'gradient flow', dash: true }, { points: path.slice(), tone: 'main', label: 'the steps' }] }),
  };
}

/* ── The run ── */
function* train({ X, y, n, d, classes, names, columns, target, params, way, rng, show, look, data }) {
  const { C, rounds, scale: on } = params, k = classes > 2 ? classes : 1, c1 = d + 1, S = { ...standardise(X, n, d, on), on }, Z = S.X;
  const seen = new Uint8Array(classes);
  for (let i = 0; i < n; i++) seen[y[i]] = 1;
  const paint = look ? painter({ X, Z, y, n, d, k, columns, names, target, show, S, seen }) : null;
  const world = look ? landscape(Z, y, n, d, k, C, { columns, names, show, on, rng: rng.fork('picture') }) : null;
  const tell = { held: 0 }, width = (theta) => { let q = 0; for (let j = 0; j < d; j++) q += theta[j] * theta[j]; return 2 / Math.sqrt(q); };
  let theta = new Float64Array(k * c1), price = lossAt(Z, y, n, d, k, C, theta, null, tell), over = false;
  const numberOf = (i) => (data?.rows?.[i] ?? i) + 1;         // the number of a row in the whole set
  const first = price, state = () => plain(theta, S, d, k, seen);
  const views = (whole = false) => { world.add(theta); return { plane: paint.plane(state(), theta, whole), 'bars:margins': paint.margins(theta), 'bars:weights': paint.bars(theta), surface: world.surface(whole), flow: world.flow(whole) }; };
  const values = (more) => { const v = { loss: price, support: tell.held, ...more }, q = k === 1 ? width(theta) : Infinity; if (q < 1e6) v.width = q; return v; };
  const walk = { pegasos, subgradient, dual }[way], of = walk === subgradient ? rounds : walk === dual ? 4 * rounds * n * k : rounds * Math.ceil(n / Math.min(n, params.size));
  const start = { phase: 'start', step: 0, of, values: values() };
  if (look) Object.assign(start, { say: `All weights are 0, so every row lies inside the margin. ${n} rows cost ${say(C)} each${k > 1 ? `, once for each of ${k} borders` : ''}.`, eq: 'objective', put: { J: say(price), C, n }, views: views(true) });
  let end = null;
  if (yield start) over = true;
  // `bring` is how a way hands over its weights: it measures them and keeps them
  const bring = (now) => { theta.set(now); price = lossAt(Z, y, n, d, k, C, theta, null, tell); return values(); };
  if (!over) end = yield* walk({ Z, y, n, d, k, c1, C, params, rng, look, names, columns, show, paint, views, bring, of, numberOf });
  const step = Math.min(of, end?.step ?? 0);
  if (!over && !end?.stopped) {
    const frame = { phase: 'check', step, of, values: values(end.values) };
    if (look) Object.assign(frame, { say: end.say ?? `${tell.held} of ${n} rows lie on the margin, inside it or on the wrong side. They alone hold the border.`, eq: end.eq ?? (k === 1 ? 'width' : 'objective'), put: end.put ?? (k === 1 ? { '\\lVert w \\rVert': say(2 / width(theta)) } : { J: say(price), C, n }) });
    if (yield frame) over = true;
  }
  const out = state();
  out.sure = sureness(Z, y, n, d, k, C, theta, rng.fork('sure'));
  if (over || end?.stopped) return out;
  const frame = { phase: 'sure', step, of, values: values(end.values) };
  if (look) {
    const at = (f) => say(100 / (1 + Math.exp(-out.sure * f)));
    Object.assign(frame, { say: k > 1 ? `The price ${sayPair(first, price)}. A row whose best class leads by 1 gets ${at(1)} % against the second one.` : `The price ${sayPair(first, price)}. At f = 1 the class ${names[1]} has the probability ${at(1)} %, on the border 50 %.`, eq: 'sure', put: { a: say(out.sure) }, views: views() });
  }
  yield frame;
  return out;
}

// which updates of a run get a picture: the first six one by one, then at even distances of their logarithm, at most `most`
const pace = (of, most = 130) => { const f = Math.max(1.001, (of / 6) ** (1 / most)); let next = 7; return (t) => { if (t <= 6) return true; if (t < next) return false; next = Math.max(t + 1, Math.ceil(t * f)); return true; }; };

/** Pegasos: step t has the length 1/(λt), λ = 1/(nC). Shrinking by 1 − 1/t, a push from every drawn row inside the margin, a ball for the weights. */
function* pegasos({ Z, y, n, d, k, c1, C, params, rng, look, names, paint, views, bring, of, numberOf }) {
  const size = Math.min(n, params.size), many = Math.ceil(n / size), theta = new Float64Array(k * c1), mean = params.mean ? new Float64Array(k * c1) : null, push = new Float64Array(k * c1), ball = Math.sqrt(n * C);
  const shown = look ? pace(of) : null, fresh = (round) => round <= 5 || round % Math.ceil(params.rounds / 40) === 0;
  let t = 0, work = 0, now = null;
  for (let round = 1; round <= params.rounds; round++) {
    const order = rng.order(n);
    for (let part = 0; part < many; part++) {
      const from = part * size, to = Math.min(n, from + size), m = to - from;
      t++;
      push.fill(0);
      let inside = 0, one = 0;
      for (let q = from; q < to; q++) {
        const p = order[q] * d;
        for (let c = 0, o = 0; c < k; c++, o += c1) {
          let f = theta[o + d];
          for (let j = 0; j < d; j++) f += theta[o + j] * Z[p + j];
          const s = sideOf(y[order[q]], c, k);
          if (c === 0) one = s * f;
          if (!(s * f < 1)) continue;
          inside++;
          for (let j = 0; j < d; j++) push[o + j] += s * Z[p + j];
          push[o + d] += s;
        }
      }
      const near = look && t <= 6, row = order[from];
      if (near) {
        const whose = k > 1 ? ` for ${names[0]}` : '';
        const frame = { phase: 'measure', step: t - 1, of, say: m === 1 ? `Row ${numberOf(row)} is drawn. Its margin${whose} is ${say(one)}, so it lies ${one < 1 ? 'inside and pushes' : 'outside and does not push'}.` : `${m} rows are drawn. ${inside} margins are below 1, these rows push.`, eq: 'hinge', put: m === 1 ? { m_i: say(one) } : { 'm_i < 1': `${inside} times` }, values: now ?? bring(theta), views: { plane: { marks: Array.from(order.subarray(from, Math.min(to, from + 6)), (r) => ({ ...paint.at(r), label: `row ${numberOf(r)}`, tone: 'main' })) } } };
        if (yield frame) return { stopped: true };
      }
      const keep = 1 - 1 / t, a = (n * C) / (t * m);
      for (let j = 0; j < theta.length; j++) theta[j] = keep * theta[j] + a * push[j];
      let cut = false;
      for (let c = 0; c < k; c++) { const v = theta.subarray(c * c1, c * c1 + c1); let q = 0; for (let j = 0; j < c1; j++) q += v[j] * v[j]; q = Math.sqrt(q); if (q > ball) { cut = true; for (let j = 0; j < c1; j++) v[j] *= ball / q; } }
      if (mean) for (let j = 0; j < theta.length; j++) mean[j] += (2 / (t + 1)) * (theta[j] - mean[j]);
      work += 2 * m * k * (d + 2);
      const final = t === of, due = look ? shown(t) || final : work > WORK || final || (part === many - 1 && fresh(round));
      if (!due) continue;
      work = 0;
      if (look || !now || final || (part === many - 1 && fresh(round))) { const raw = mean ? bring(theta).loss : 0; now = bring(mean ?? theta); if (mean) now.raw = raw; }
      const frame = { phase: 'step', step: t, of, values: now };
      if (look) Object.assign(frame, {
        say: near ? `Step ${t}: the weights shrink to ${say(100 * keep)} %, ${!inside ? 'nothing is added' : k > 1 && m === 1 ? `then the push is added to ${inside} of ${k} borders` : 'then the push is added'}.${cut ? ` They are cut to the length ${say(ball)}.` : ''} The price${mean ? ' of the mean' : ''} is ${say(now.loss)}.`
          : `Step ${t}, round ${round}: a step has the length 1/${t} now. The price${mean ? ' of the mean' : ''} is ${say(now.loss)}.`,
        eq: near || !mean || t % 2 ? 'pegasos' : 'mean', put: near || !mean || t % 2 ? { t, n } : { t, rho: say(2 / (t + 1)) }, views: views(),
      });
      if (yield frame) return { stopped: true };
    }
  }
  return yield* proof({ Z, y, n, d, k, C, rng, look, now, step: of });
}
// for the two ways that don't know how good they are: the dual says what the best price is, when that is quickly found
function* proof({ Z, y, n, d, k, C, rng, look, now, step }) {
  const out = { step, values: now.raw === undefined ? {} : { raw: now.raw } };
  if (!look || n * d * k > 2e5) return out;
  let floor = 0;
  for (let c = 0; c < k; c++) floor += solve(Z, y, n, d, c, k, C, rng.fork(`proof ${c}`), { tol: 1e-5, work: 2e7 / k }).floor;
  const over = 100 * (now.loss / floor - 1);
  return { ...out, eq: 'gap', put: { J: say(now.loss, 5), D: say(floor, 5) }, say: `The dual proves that no weights cost less than ${say(floor, 4)}. This run ended at ${say(now.loss, 4)}, ${over < 0.01 ? 'the same to 0.01 %' : `${say(over, 2)} % above`}.` };
}

/** Steps against a subgradient of all rows. The best weights so far are kept, because a step may also go up. */
function* subgradient({ Z, y, n, d, k, c1, C, params, rng, look, columns, show, views, bring, of }) {
  const theta = new Float64Array(k * c1), grad = new Float64Array(k * c1), best = theta.slice(), lambda = 1 / (n * C), { rate, fall } = params, tell = { held: 0 }, keep = look ? thin(of, 130) : null, cells = n * (d + 2) * k;
  let price = lossAt(Z, y, n, d, k, C, theta, grad, tell), low = price, work = 0, now = bring(best), moved = false;
  for (let round = 1; round <= of; round++) {
    const eta = Math.min(1 / lambda, fall ? rate / (1 + lambda * rate * round) : rate), near = look && round <= 4;
    if (near) {
      const j = show[0];
      if (yield { phase: 'measure', step: round - 1, of, say: `${tell.held} of ${n} rows are inside and push. Together they move the weight of ${columns[j]} ${grad[j] <= 0 ? 'up' : 'down'}: the subgradient is ${say(grad[j])}.`, eq: 'slope', put: { '\\partial J / \\partial w_j': say(grad[j]), '\\partial J / \\partial b': say(grad[d]) }, values: now }) return { stopped: true };
    }
    for (let j = 0; j < theta.length; j++) theta[j] -= eta * lambda * grad[j];
    price = lossAt(Z, y, n, d, k, C, theta, grad, tell);
    work += 2 * cells;
    if (price < low) { low = price; best.set(theta); moved = true; }
    const final = round === of;
    if (look ? !(near || keep(round) || final) : !(work > WORK || final || cells < 20000 && round % 100 === 0)) continue;
    work = 0;
    if (moved) { now = bring(best); moved = false; }
    now = { ...now, raw: price };
    const frame = { phase: 'step', step: round, of, values: now };
    if (look) Object.assign(frame, { say: `Round ${round}: a step of length ${say(eta)} leads to the price ${say(price)}. ${price > low ? `The best so far is ${say(low)}.` : 'That is the best so far.'}`, eq: 'step', put: { eta: say(eta), w_j: say(theta[show[0]]) }, views: views() });
    if (yield frame) return { stopped: true };
  }
  return yield* proof({ Z, y, n, d, k, C, rng, look, now, step: of });
}

/** Coordinate ascent on the dual: one row after the other gets the α that is best for it. Price and floor meet at the answer. */
function* dual({ Z, y, n, d, k, c1, C, params, rng, look, names, paint, views, bring, of, numberOf }) {
  const parts = Array.from({ length: k }, (_, c) => dualOf(Z, y, n, d, c, k, C)), all = new Float64Array(k * c1), shown = look ? pace(of) : null, turns = look ? pace(params.rounds, 50) : null, cells = n * (d + 4) * k;
  const bound = () => parts.reduce((a, D) => a + floorOf(D), 0), join = () => { parts.forEach((D, c) => all.set(D.theta, c * c1)); return all; };
  let t = 0, work = 0, now = bring(all), floor = 0, round = 0, done = false;
  const measure = () => { now = bring(join()); floor = bound(); now.floor = floor; now.gap = Math.max(0, now.loss - floor); };
  measure();
  while (!done && round < params.rounds) {
    round++;
    for (let c = 0; c < k; c++) {
      const D = parts[c], order = rng.order(n);
      for (let q = 0; q < n;) {
        // a stretch of rows up to the next picture (watched) or up to some work (not watched)
        const near = look && t < 6, i = order[q];
        let stop = near ? q + 1 : look ? q : Math.min(n, q + Math.max(1, Math.floor((WORK - work) / (2 * (d + 4)))));
        if (look && !near) while (stop < n) { stop++; if (shown(t + stop - q)) break; }
        const before = D.alpha[i];
        let m = D.theta[d];
        if (near) {
          for (let j = 0; j < d; j++) m += D.theta[j] * Z[i * d + j];
          m *= D.side[i];
          const who = k > 1 ? ` for ${names[c]}` : '';
          if (yield { phase: 'measure', step: t, of, say: `Row ${numberOf(i)} has the margin ${say(m)}${who}. ${m < 1 ? 'That is below 1, so its weight should grow.' : before > 0 ? 'That is more than 1, so its weight should fall.' : 'That is enough, its weight stays 0.'}`, eq: 'hinge', put: { m_i: say(m) }, values: now, views: { plane: { marks: [{ ...paint.at(i), label: `row ${numberOf(i)}`, tone: 'main' }] } } }) return { stopped: true };
        }
        sweep(D, order, q, stop);
        t += stop - q; work += 2 * (stop - q) * (d + 4); q = stop;
        if (look) {
          measure();
          const free = before - (m - 1) / D.square[i], after = D.alpha[i];
          const frame = { phase: near ? 'clip' : 'round', step: t, of, values: now, views: views() };
          if (near) Object.assign(frame, { say: `The best weight for row ${numberOf(i)} alone is ${say(free)}. ${free > C ? `More than C is not allowed, so it gets ${say(C)}.` : free < 0 ? 'Less than 0 is not allowed, so it gets 0.' : 'That lies between 0 and C, so it gets it.'}`, eq: 'clip', put: { alpha_i: say(after), m_i: say(m), C } });
          else Object.assign(frame, { say: `Round ${round}, ${t} rows looked at: the price is ${say(now.loss, 4)}, and no weights can cost less than ${say(floor, 4)}.`, eq: 'gap', put: { J: say(now.loss, 4), D: say(floor, 4) } });
          if (yield frame) return { stopped: true };
        } else if (work >= WORK && (q < n || c < k - 1)) { work = 0; if (yield { phase: 'round', step: t, of, values: now }) { bring(join()); return { stopped: true }; } }
      }
    }
    let extra = 0, free = 0;
    for (const D of parts) {
      const s = settle(D);
      extra += s.looked; free += s.free; t += s.looked; work += 2 * s.looked * (d + 4);
      if (!look && work >= WORK) { work = 0; if (yield { phase: 'free', step: t, of, values: now }) { bring(join()); return { stopped: true }; } }
    }
    if (look && turns(round)) {
      measure();
      if (yield { phase: 'free', step: t, of, values: now, views: views(), eq: 'gap', put: { J: say(now.loss, 4), D: say(floor, 4) }, say: !extra ? `Round ${round}: no row lies strictly between 0 and C, so none gets extra turns.` : `Round ${round}: ${free === 1 ? 'one row lies' : `${free} rows lie`} strictly between 0 and C. ${extra} extra turns for ${free === 1 ? 'it' : 'them'} alone bring the price to ${say(now.loss, 4)}.` }) return { stopped: true };
    }
    if (cells < 2e6 || round % 5 === 0 || round === params.rounds) { measure(); work += 2 * cells; done = now.gap <= params.tol * floor; }
    if (!look && (done || cells > 20000 || round % 50 === 0 || round === params.rounds)) { work = 0; if (yield { phase: 'round', step: t, of, values: now }) return { stopped: true }; }
  }
  const out = { step: t, values: { floor, gap: now.gap } };
  if (!look) return out;
  let none = 0, free = 0, full = 0;
  for (const D of parts) for (const v of D.alpha) if (v <= 0) none++; else if (v >= C) full++; else free++;
  const share = (100 * now.gap) / floor;                   // the best price is at least the floor
  return { ...out, eq: 'gap', put: { J: say(now.loss, 5), D: say(floor, 5) }, say: done ? `Done after ${round} ${round === 1 ? 'round' : 'rounds'}: at most ${say(share, 2)} % above the best price. Weights α at 0: ${none}, between: ${free}, at C: ${full}.` : share < 100 ? `The rounds are over. The price may still be ${say(share, 2)} % above the best one. More rounds or a smaller C help.` : `The rounds are over, and price and floor are still far apart: ${say(now.loss, 3)} and ${say(floor, 3)}. More rounds or a smaller C help.` };
}

/* ── Rows in pieces: always by Pegasos, which does not care where its rows come from. The other two ways need all rows at once ── */
const picturesOf = (s, whole = false) => ({ plane: s.paint.plane(plain(s.avg, s, s.d, s.k, s.seen), s.avg, whole), 'bars:margins': s.paint.margins(s.avg), 'bars:weights': s.paint.bars(s.avg) });
const stream = {
  passes: [1, 20, 2], exact: false, rows: ({ d, classes }) => [1, clip(Math.floor(1e7 / ((d + 6) * (classes > 2 ? classes : 1))), 256, 65536)],
  begin({ d, classes, params, way, stats, rows }) {
    const k = classes > 2 ? classes : 1, c1 = d + 1, n = Math.max(1, rows), on = params.scale;
    return { d, k, c1, n, C: params.C, way, mean: on ? Float64Array.from(stats.mean) : new Float64Array(d), scale: on ? Float64Array.from(stats.scale, (v) => (v > 0 ? v : 1)) : new Float64Array(d).fill(1), seen: new Uint8Array(classes), theta: new Float64Array(k * c1), avg: new Float64Array(k * c1), t: 0, size: Math.max(8, params.size), pass: -1, kept: [], sides: [], met: 0, loss: 0, count: 0 };
  },
  first(s, { rows, sample, look, names, columns, target, show, params }) {
    const loss = s.C * s.n * s.k;
    if (look && sample?.n) { const { X, y, n } = sample, { d, k } = s, S = { X: apply(X, n, d, s), mean: s.mean, scale: s.scale, on: params.scale }; s.paint = painter({ X, Z: S.X, y, n, d, k, columns, names, target, show, S, seen: s.seen }); }
    return { phase: 'start', values: { loss }, say: `All weights are 0. ${say(rows, 9)} rows come piece by piece${s.way === 'pegasos' ? '' : ', and Pegasos learns from them'}.`, eq: 'objective', put: { J: say(loss), C: s.C, n: s.n }, ...(s.paint ? { views: picturesOf(s, true) } : {}) };
  },
  piece(s, { X, y, n }, { pass, rng, look }) {
    if (!n) return { phase: s.way === 'dual' ? 'measure' : 'step', values: {} };
    const { d, k, c1, C, theta, avg, mean, scale, seen, size } = s, ball = Math.sqrt(s.n * C), z = new Float64Array(d), push = new Float64Array(k * c1), order = rng.order(n);
    if (pass !== s.pass) { s.pass = pass; s.kept = []; s.sides = []; s.met = 0; s.loss = 0; s.count = 0; }
    let hinge = 0, wrong = 0;
    const before = s.t + 1;
    for (let from = 0; from < n; from += size) {
      const to = Math.min(n, from + size), m = to - from;
      s.t++; push.fill(0);
      for (let q = from; q < to; q++) {
        const r = order[q], p = r * d, place = s.met++ < 3000 ? s.sides.length : rng.int(s.met);       // a fair sample of the scores before a row was learned
        let best = -Infinity, said = 0;
        seen[y[r]] = 1;
        for (let j = 0; j < d; j++) z[j] = (X[p + j] - mean[j]) / scale[j];
        for (let c = 0, o = 0; c < k; c++, o += c1) {
          let f = theta[o + d], g = avg[o + d];
          for (let j = 0; j < d; j++) { f += theta[o + j] * z[j]; g += avg[o + j] * z[j]; }
          const side = sideOf(y[r], c, k);
          hinge += Math.max(0, 1 - side * g);
          if (g > best) { best = g; said = c; }
          if (place < 3000) s.kept[place * k + c] = g;
          if (side * f < 1) { for (let j = 0; j < d; j++) push[o + j] += side * z[j]; push[o + d] += side; }
        }
        if (place < 3000) s.sides[place] = y[r];
        if ((k === 1 ? +(best > 0) : said) !== y[r]) wrong++;
      }
      const keep = 1 - 1 / s.t, a = (s.n * C) / (s.t * m);
      for (let j = 0; j < theta.length; j++) theta[j] = keep * theta[j] + a * push[j];
      for (let c = 0; c < k; c++) { const v = theta.subarray(c * c1, c * c1 + c1); let q = 0; for (let j = 0; j < c1; j++) q += v[j] * v[j]; q = Math.sqrt(q); if (q > ball) for (let j = 0; j < c1; j++) v[j] *= ball / q; }
      for (let j = 0; j < theta.length; j++) avg[j] += (2 / (s.t + 1)) * (theta[j] - avg[j]);
    }
    s.loss += hinge; s.count += n;
    let size2 = 0;
    for (const v of avg) size2 += v * v;
    const loss = 0.5 * size2 + C * s.n * (s.loss / s.count);
    const frame = { phase: s.way === 'dual' ? 'measure' : 'step', values: { loss, wrong: wrong / n } };
    if (look) Object.assign(frame, { say: `Steps ${before} to ${s.t}: ${say((100 * wrong) / n)} % of these ${n} rows were on the wrong side before they were learned.`, eq: 'pegasos', put: { t: s.t, n: s.n }, ...(s.paint ? { views: picturesOf(s) } : {}) });
    return frame;
  },
  end(s) {
    const out = plain(s.avg, s, s.d, s.k, s.seen), m = s.sides.length, G = Float64Array.from(s.kept);
    if (m) out.sure = s.k === 1 ? slopeOf(pairUp(G), s.sides, m, 2) : slopeOf(G, s.sides, m, s.k);
    return out;
  },
  keep: ({ paint, ...s }) => ({ ...s, kept: [...s.kept], sides: [...s.sides] }),
  back: (j) => ({ ...j }),
};

export default {
  slug: 'linear-svm',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'C', label: 'Price of a row inside the margin', sign: 'C', kind: 'number', min: 0.001, max: 100, step: 0.001, def: 1, log: true, say: 'Small: a wide margin, and many rows may lie in it. Large: a narrow margin that few rows break.' },
    { id: 'rounds', label: 'Rounds at most', sign: 'T', kind: 'whole', min: 1, max: 2000, step: 1, def: 200, log: true, say: 'How many times all rows are seen. The dual stops earlier when it is done.' },
    { id: 'size', label: 'Rows in a step', sign: 'm', kind: 'whole', min: 1, max: 256, step: 1, def: 1, log: true, ways: ['pegasos'], say: 'How many rows are drawn for one step.' },
    { id: 'mean', label: 'Take the mean of the steps', kind: 'switch', def: true, ways: ['pegasos'], say: 'The answer is a mean of all weights on the way, and late ones count more.' },
    { id: 'rate', label: 'First step length', sign: '\\eta_0', kind: 'number', min: 0.01, max: 10, step: 0.01, def: 1, log: true, ways: ['subgradient'], say: 'How far the first step goes against the subgradient.' },
    { id: 'fall', label: 'Let the steps shrink', kind: 'switch', def: true, ways: ['subgradient'], say: 'Steps of one length never come to rest at a kink, shrinking ones do.' },
    { id: 'tol', label: 'Good enough', sign: '\\varepsilon', kind: 'number', min: 1e-9, max: 0.1, step: 1e-9, def: 1e-3, log: true, ways: ['dual'], say: 'Stop when the price is proven to be at most this share above the best one.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1 first, so the margin treats them alike.' },
  ],
  ways: [
    { id: 'dual', label: 'Dual, row by row', say: 'Every row gets a weight between 0 and C, and the run knows when it is done.' },
    { id: 'pegasos', label: 'Pegasos', say: 'One or a few rows decide each step, and the steps get shorter like 1/t.' },
    { id: 'subgradient', label: 'Subgradient, all rows', say: 'All rows inside the margin push together in each step.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, classes = 2, look }) {
    const k = classes > 2 ? classes : 1, cell = n * (d + 6) * k, rounds = params.rounds, pictures = look ? 140 * (5 * cell + 4e4 * k + 1200 * d * k) + 6e7 : 0;
    // the dual ends by itself. So many looks at each row it needs, measured on 42 made tables and above nearly all of them; raw columns may need every round
    const looks = (most) => (params.scale ? Math.min(most, (12 + 7 * d * params.C ** 0.85) * Math.max(1, 1e-3 / (params.tol || 1e-3)) ** 0.3) : most), dual = (rows, most) => 2.2 * rows * looks(most) * (d + 10);
    const walk = { dual: () => k * dual(n, 4 * rounds), pegasos: () => rounds * (6 * cell + 14 * (n / params.size) * k * (d + 4)) + k * Math.min(6e7, dual(n, 4000)), subgradient: () => rounds * 3 * cell + k * Math.min(6e7, dual(n, 4000)) }[way ?? 'dual']();
    const sure = n > 50 * (d + 1) ? 0 : Math.min(2.2e8, 2 * k * dual(Math.min(n, 2000), 400));      // borders from two thirds of the rows, three times
    return { ops: walk + sure + pictures + 4e7 + 8 * n * d, bytes: 8 * n * d + (way === 'dual' || !way ? 21 * n * k : 8 * n) + 64 * k * d + 1.2e7 + Math.min(4e7, 24000 * d) + (look ? 1.2e7 : 0) };
  },
  grads: ({ X, y, n, d, classes, rng }) => {
    const k = classes > 2 ? classes : 1, Z = standardise(X, n, d).X;
    return [{ name: 'the price J', start: Float64Array.from({ length: k * (d + 1) }, () => rng.normal()), f: (theta, grad) => lossAt(Z, y, n, d, k, 0.5, theta, grad) }];
  },
  train, predict, proba, stream,
  save: ({ w, b, d, k, seen, sure }) => ({ w: [...w], b: [...b], d, k, seen: [...seen], sure }),
  load: ({ w, b, d, k, seen, sure }) => ({ w: Float64Array.from(w), b: Float64Array.from(b), d, k, seen: Uint8Array.from(seen), sure }),
};
