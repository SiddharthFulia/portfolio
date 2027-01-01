// What ridge, lasso and elastic net share. All three make the same thing small, with another mix of two penalties:
//   J(w) = 1/(2n) Σ (y − x·w)² + λ·( mix·Σ|w_j| + (1 − mix)/2·Σ w_j² )        mix 0: ridge, mix 1: lasso
// The columns have mean 0 and deviation 1, and so has y. Then J only needs the small table G = XᵀX/n and the list c = Xᵀy/n:
//   J(w) = ½ (yy − 2 c·w + w·G·w) + penalty. One pass over the rows gives both, and the rows are not needed again.
//
//   const sums = sumsOf(d, { mean, scale }); sums.add(X, y, n); const P = sums.table(true)     rows may come in parts, in any number
//   P = { n, d, mean, scale, my, sy, G, c, yy }        plain(P, w) → { w, b, d } for the columns as they came
//   sweeps, leaps                                      coordinate descent and proximal steps, round by round
//   solveNet(P, { l1, l2 }, { start, rounds }) → { w, q, rounds, gap }      coordinate descent to the end
//   painterOf({ P, lambda, mix, goal, … })             the pictures of a run
//   gatherRows(input, told)                            the pass over the rows as frames, gives P back
import { dot, eigSym } from '../../core/linalg.js';
import { spread } from '../../core/data.js';
import { fitTo, flowOf, say, someRows, surfaceOf } from '../../core/fit.js';

export const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
/** v, drawn towards 0 by `cut`; 0 if it does not reach that far. */
export const soft = (v, cut) => (v > cut ? v - cut : v < -cut ? v + cut : 0);
/** A name short enough for a sentence. */
export const short = (name) => (name.length > 30 ? `${name.slice(0, 29).trimEnd()}…` : name);

/* ── from rows to the small table ── */

/**
 * Adds up products of columns while rows come in, in parts of any size. mean and scale only have to be near the truth: they keep the
 * sums small, table() takes out what is left. So the answer is that of all rows at once, to the last bit: rows wait in B until a block is full,
 * however they came in. `old` is what keep() gave.
 */
export function sumsOf(d, { mean, scale }, old = null) {
  const c = d + 2, size = Math.max(4, Math.floor(32768 / c) & ~3), B = new Float64Array(size * c);
  const A = old ? Float64Array.from(old.A) : new Float64Array(c * c);      // upper half of Σ zzᵀ for z = (columns, y, 1)
  let n = old?.n ?? 0, zero = old?.zero ?? null, fill = 0;
  if (old?.wait) { B.set(old.wait); fill = old.wait.length / c; }
  function addBlock(m, A) {
    const full = (m + 3) & ~3;                                            // four rows at a time, empty rows fill up the last four
    if (full > m) B.fill(0, m * c, full * c);
    for (let p = 0; p < full * c; p += 4 * c) {
      const q = p + c, r = q + c, s = r + c;
      for (let a = 0; a < c; a++) {
        const v0 = B[p + a], v1 = B[q + a], v2 = B[r + a], v3 = B[s + a], g = a * c;
        for (let b = a; b < c; b++) A[g + b] += v0 * B[p + b] + v1 * B[q + b] + v2 * B[r + b] + v3 * B[s + b];
      }
    }
  }
  return {
    get n() { return n; },
    add(X, y, rows, from = 0) {
      if (zero === null && rows > 0) zero = y[from];                      // any value near the others does, the mean is taken out in table()
      for (let at = 0; at < rows;) {
        const m = Math.min(size - fill, rows - at);
        for (let i = 0, o = fill * c; i < m; i++, o += c) {
          const p = (from + at + i) * d;
          for (let j = 0; j < d; j++) B[o + j] = (X[p + j] - mean[j]) / scale[j];
          B[o + d] = y[from + at + i] - zero;
          B[o + d + 1] = 1;
        }
        at += m; n += m; fill += m;
        if (fill === size) { addBlock(size, A); fill = 0; }
      }
    },
    /** The table of the rows so far. on: every column gets deviation 1. A column without spread gets zeros everywhere. */
    table(on = true) {
      let all = A;
      if (fill) { all = Float64Array.from(A); addBlock(fill, all); }        // the rows that still wait are added to a copy
      const G = new Float64Array(d * d), cy = new Float64Array(d), at = (a, b) => all[a * c + b] / n, one = d + 1;
      const out = { n, d, G, c: cy, yy: 0, mean: new Float64Array(d), scale: new Float64Array(d).fill(1), my: 0, sy: 1 }, unit = new Float64Array(d + 1);
      for (let j = 0; j <= d; j++) {
        const m = at(j, one), v = Math.sqrt(Math.max(0, at(j, j) - m * m)), size = j < d ? scale[j] : 1, real = (j < d ? mean[j] : zero) + size * m;
        const flat = !(v * size > 1e-12 * Math.max(1, Math.abs(real)));
        unit[j] = flat ? 0 : on || j === d ? 1 / v : size;
        if (j < d) { out.mean[j] = real; if (on && !flat) out.scale[j] = size * v; } else { out.my = real; if (!flat) { out.sy = v; out.yy = 1; } }
      }
      for (let a = 0; a < d; a++) {
        for (let b = a; b < d; b++) G[a * d + b] = G[b * d + a] = (at(a, b) - at(a, one) * at(b, one)) * unit[a] * unit[b];
        if (on && unit[a]) G[a * d + a] = 1;
        cy[a] = (at(a, d) - at(a, one) * at(d, one)) * unit[a] * unit[d];
      }
      return out;
    },
    keep: () => ({ n, zero, A, wait: B.slice(0, fill * c), mean, scale }),
  };
}

/** The pass over all rows as frames. told(rows, sums) gives the watched part of a frame. Gives { P, step, over } back. */
export function* gatherRows({ X, y, n, d, params, look }, { of, loss, parts }, told) {
  const sums = sumsOf(d, spread(X, n, d)), each = Math.ceil(n / parts);
  let step = 0, over = false;
  for (let from = 0; from < n; from += each) {
    const rows = Math.min(each, n - from);
    sums.add(X, y, rows, from);
    step++;
    over = yield look ? { phase: 'gather', step, of, values: loss, ...told(from + rows, sums) } : { phase: 'gather', step, of, values: loss };
    if (over) break;                                                      // the table of the rows so far gives a fair answer too
  }
  return { P: sums.table(params.scale), step, over };
}
/** In how many parts the rows are added up: a few for the eye, or parts of about a tenth of a second. */
export const partsOf = (n, d, look) => (look ? Math.min(n, 4) : Math.max(1, Math.min(n, Math.ceil((n * (d + 2) * (d + 2)) / 1.5e8))));

/** From weights for scaled columns and y back to the columns as they came. */
export function plain(P, v) {
  const w = new Float64Array(P.d);
  let b = P.my;
  for (let j = 0; j < P.d; j++) { w[j] = (v[j] * P.sy) / P.scale[j]; if (w[j] === 0) w[j] = 0; b -= w[j] * P.mean[j]; }
  return { w, b, d: P.d };
}
export function predict({ w, b, d }, X, n) {
  const out = new Float64Array(n), used = [];
  for (let j = 0; j < d; j++) if (w[j] !== 0) used.push(j);               // a column without a weight costs nothing
  for (let i = 0; i < n; i++) { let s = b; for (const j of used) s += w[j] * X[i * d + j]; out[i] = s; }
  return out;
}
export const save = ({ w, b }) => ({ w: Array.from(w), b });
export const load = ({ w, b }) => ({ w: Float64Array.from(w), b, d: w.length });

/* ── the loss and its slope ── */

/** q = c − G·w: what the errors still have in common with each column, the slope downhill. */
export function pullOf(P, w, out = new Float64Array(P.d)) {
  const { G, c, d } = P;
  out.set(c);
  for (let k = 0; k < d; k++) { const v = w[k]; if (v !== 0) for (let j = 0, g = k * d; j < d; j++) out[j] -= G[g + j] * v; }
  return out;
}
/** Half the mean squared error, in units of the variance of y. It is ½ without weights. */
export const fitOf = (P, w, q) => Math.max(0, 0.5 * (P.yy - dot(P.c, w) - dot(q, w)));
export function penaltyOf(w, l1, l2) { let a = 0, s = 0; for (let j = 0; j < w.length; j++) { a += Math.abs(w[j]); s += w[j] * w[j]; } return l1 * a + 0.5 * l2 * s; }
export const used = (w) => { let k = 0; for (let j = 0; j < w.length; j++) if (w[j] !== 0) k++; return k; };
/** The greatest eigenvalue of G: no direction of the loss bends more. From 200 columns on a bound from the power method, 2 % on the safe side. */
export function bendOf({ G, d }) {
  if (d <= 200) return Math.max(1e-12, eigSym(G, d).values[0]);
  let v = Float64Array.from({ length: d }, (_, i) => 1 + (i % 7) / 7), size = 0;
  for (let round = 0; round < 100; round++) {
    const u = new Float64Array(d);
    for (let k = 0; k < d; k++) for (let j = 0, g = k * d; j < d; j++) u[j] += G[g + j] * v[k];
    size = Math.sqrt(dot(u, u));
    if (!(size > 0)) return 1e-12;
    v = u.map((x) => x / size);
  }
  return size * 1.02;
}
/** How far the loss can at most be above the lowest one: the gap to a dual point, or the slope divided by the least bend. */
export function gapOf(P, w, q, { l1, l2 }) {
  let most = 0, slope = 0;
  for (let j = 0; j < P.d; j++) {
    const r = q[j] - l2 * w[j], a = Math.abs(r), g = w[j] > 0 ? r - l1 : w[j] < 0 ? r + l1 : Math.max(0, a - l1);
    if (a > most) most = a;
    slope += g * g;
  }
  const s = most > l1 ? l1 / most : 1, left = P.yy - dot(P.c, w), sq = Math.max(0, 2 * fitOf(P, w, q)) + l2 * dot(w, w);
  const dual = fitOf(P, w, q) + penaltyOf(w, l1, l2) - (s * left - 0.5 * s * s * sq), strong = l2 > 0 ? slope / (2 * l2) : Infinity;
  return Math.max(0, Math.min(dual, strong));
}

/** The best weight of column j while all others stand still. Changes w and q, gives how far the weight moved. */
export function moveOne(P, w, q, j, l1, l2) {
  const { G, d } = P, bend = G[j * d + j];
  if (!(bend > 0)) return 0;
  const old = w[j], now = soft(q[j] + bend * old, l1) / (bend + l2), move = now - old;
  if (move !== 0) { w[j] = now; for (let k = 0, g = j * d; k < d; k++) q[k] -= G[g + k] * move; }
  return Math.abs(move);
}
/** When a run has arrived: no weight moves more than this, and the loss is at most this far above the lowest one. */
export const CLOSE = { move: 1e-8, gap: 1e-9 };
export const arrived = (P, w, q, l, most) => most === 0 || (most <= CLOSE.move && gapOf(P, w, q, l) <= CLOSE.gap);
/** Coordinate descent round by round, until nothing moves: { round, w, q, most: the greatest move, who: its column, over, there: it ends because it has arrived }. w and q live on. */
export function* sweeps(P, { l1, l2 }, { w = new Float64Array(P.d), q = pullOf(P, w), from = 0, rounds = 5000 } = {}) {
  for (let round = from + 1; round <= rounds; round++) {
    let most = 0, who = 0;
    for (let j = 0; j < P.d; j++) { const m = moveOne(P, w, q, j, l1, l2); if (m > most) { most = m; who = j; } }
    if (round % 50 === 0) pullOf(P, w, q);                                // takes the rounding of many small changes out again
    const there = arrived(P, w, q, { l1, l2 }, most), over = there || round === rounds;
    yield { round, w, q, most, who, over, there };
    if (over) return;
  }
}
/**
 * Proximal steps: one step down the slope of the loss, then the penalty pulls every weight towards 0. fast: from a point ahead of the last move (FISTA).
 * { round, w, q, most, who, over, there, beta: how far ahead, lost: the steps are too long }.
 */
export function* leaps(P, { l1, l2 }, { eta, fast = false, rounds = 5000 } = {}) {
  const { d } = P, first = 0.5 * P.yy + 1e-300;
  let w = new Float64Array(d), q = pullOf(P, w), old = w, oldPull = q, t = 1, beta = 0;
  for (let round = 1; round <= rounds; round++) {
    const next = new Float64Array(d);
    let most = 0, who = 0;
    for (let j = 0; j < d; j++) {
      const from = w[j] + beta * (w[j] - old[j]), pull = q[j] + beta * (q[j] - oldPull[j]);     // the slope is straight in w, so it can be carried ahead too
      next[j] = soft(from + eta * pull, eta * l1) / (1 + eta * l2);
      const m = Math.abs(next[j] - w[j]);
      if (m > most) { most = m; who = j; }
    }
    old = w; oldPull = q; w = next; q = pullOf(P, w);
    const lost = !(fitOf(P, w, q) + penaltyOf(w, l1, l2) < 1e6 * first);
    const there = !lost && arrived(P, w, q, { l1, l2 }, most), over = lost || there || round === rounds;
    yield { round, w: lost ? old : w, q: lost ? oldPull : q, most, who, beta, over, there, lost };
    if (over) return;
    if (fast) { const s = (1 + Math.sqrt(1 + 4 * t * t)) / 2; beta = (t - 1) / s; t = s; }
  }
}
/** Coordinate descent to the end. */
export function solveNet(P, l, { start = null, rounds = 5000 } = {}) {
  let end = null;
  for (end of sweeps(P, l, { w: start ? Float64Array.from(start) : undefined, rounds }));
  return { w: end.w, q: end.q, rounds: end.round, gap: gapOf(P, end.w, end.q, l) };
}
/** The weakest λ that leaves every weight at 0. */
export const killsAll = (P, mix) => { let m = 0; for (let j = 0; j < P.d; j++) m = Math.max(m, Math.abs(P.c[j])); return m / Math.max(mix, 1e-3); };

/* ── the differential equation ── */

/**
 * dw/dt ∈ c − G·w − l2·w − l1·∂|w|, from 0, walked in very short steps that are explicit in the loss and implicit in the penalty.
 * That is how a weight can arrive at 0 and stay there. Gives the list of states.
 */
export function flowPath(P, { l1, l2 }, bend = bendOf(P)) {
  const { d } = P, w = new Float64Array(d), q = new Float64Array(d), path = [Float64Array.from(w)], most = d <= 60 ? 3000 : 300;
  let h = 0.02 / (bend + l2), gone = 0;
  for (let s = 0; s < most; s++) {
    pullOf(P, w, q);
    let move = 0;
    for (let j = 0; j < d; j++) { const now = soft(w[j] + h * q[j], h * l1) / (1 + h * l2); move = Math.max(move, Math.abs(now - w[j])); w[j] = now; }
    gone += move;
    if (gone > 0.004) { path.push(Float64Array.from(w)); gone = 0; }
    if (move < 1e-7 * h) break;
    h = Math.min(h * 1.01, 0.4 / (bend + l2));
  }
  path.push(Float64Array.from(w));
  return path;
}

/* ── pictures ── */

/** All weights for a grid of λ, the strongest first: { x: −log₁₀ λ, W: [weights…], lambdas }. */
export function pathOf(P, mix, { high, low, count = 49 }) {
  const lambdas = Array.from({ length: count }, (_, k) => high * (low / high) ** (k / (count - 1))), W = [];
  let w = null;
  for (const l of lambdas) { ({ w } = solveNet(P, { l1: l * mix, l2: l * (1 - mix) }, { start: w, rounds: P.d > 60 ? 100 : 1000 })); W.push(w); }
  return { x: lambdas.map((l) => -Math.log10(l)), W, lambdas };
}

const inside = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/**
 * The pictures of a run. lambda and mix belong to the answer `goal`, whose loss is drawn over the two columns in `show` while the other weights stand where the
 * goal has them. path: what pathOf gave. flow: what flowPath gave, or null.
 */
export function painterOf({ P, X, y, n, d, columns, target, show, lambda, mix, goal, path, flow = null, flowName = 'gradient flow' }) {
  const alone = d === 1, a = show[0], b = alone ? 1 : show[1] !== a ? show[1] : a === 0 ? 1 : 0;
  const rows = someRows(n, 400), real = Float64Array.from(rows, (r) => y[r]), name = (j) => short(columns[j]);
  const width = new Float64Array(d);
  for (const w of path.W) for (let j = 0; j < d; j++) width[j] = Math.max(width[j], Math.abs(w[j]));
  const order = Array.from({ length: d }, (_, j) => j).sort((p, q) => width[q] - width[p] || p - q);
  const inBars = d <= 16 ? Array.from({ length: d }, (_, j) => j) : order.slice(0, 16).sort((p, q) => p - q), inSeries = order.slice(0, 8);
  const pairOf = (w) => [w[a], alone ? 0 : w[b]], walk = [];
  const axes = { x: `weight of ${name(a)}`, y: alone ? 'shift of the fixed number' : `weight of ${name(b)}` };

  /** The loss over the two weights, with the others where `rest` has them. */
  function slice(rest) {
    const zero = Float64Array.from(rest);
    zero[a] = 0; if (!alone) zero[b] = 0;
    const q = pullOf(P, zero), low = fitOf(P, zero, q), gaa = P.G[a * d + a], gbb = alone ? 1 : P.G[b * d + b], gab = alone ? 0 : P.G[a * d + b], qa = q[a], qb = alone ? 0 : q[b];
    const det = gaa * gbb - gab * gab, sure = det > 1e-9 * Math.max(gaa * gbb, 1e-300);
    const centre = sure ? [(qa * gbb - qb * gab) / det, (qb * gaa - qa * gab) / det] : null;
    const fit = (u, v) => low - qa * u - qb * v + 0.5 * (gaa * u * u + 2 * gab * u * v + gbb * v * v);
    const pull = (u, v) => [qa - gaa * u - gab * v, qb - gab * u - gbb * v];
    return { fit, pull, centre, gaa, gab, gbb };
  }
  const toll = (u, v, l, m) => l * (m * (Math.abs(u) + (alone ? 0 : Math.abs(v))) + ((1 - m) / 2) * (u * u + (alone ? 0 : v * v)));
  /** Where the penalty of two weights has the same value as at (u, v): a diamond, a circle, or something between. */
  function shapeOf(u, v, m, box) {
    const size = m * (Math.abs(u) + (alone ? 0 : Math.abs(v))) + ((1 - m) / 2) * (u * u + (alone ? 0 : v * v));
    if (!(size > 1e-12)) return [[0, 0]];
    if (alone) { const t = u > 0 ? -u : Math.abs(u), h = 9 * (box.y1 - box.y0), at = 0.6 * box.y1; return [[t, at], [t, h], [-t, h], [-t, at], [-t, -h], [t, -h], [t, at]]; }   // two lines that go on far beyond the picture
    const from = (Math.round(Math.atan2(-v, -u) / (Math.PI / 48)) + 96) % 96;   // it begins and ends across from the answer, where its name has room
    return Array.from({ length: 97 }, (_, i) => {
      const k = (from + i) % 96, t = (k / 96) * 2 * Math.PI, cos = k % 48 === 24 ? 0 : Math.cos(t), sin = k % 48 === 0 ? 0 : Math.sin(t), p = m * (Math.abs(cos) + Math.abs(sin)), s = (1 - m) / 2;
      const r = s > 1e-9 ? (2 * size) / (p + Math.sqrt(p * p + 4 * s * size)) : size / p;
      return [r * cos, r * sin];
    });
  }
  // the line of equal loss through (u, v)
  function ringOf(S, u, v, box) {
    if (!S.centre) return [];
    const over = S.fit(u, v) - S.fit(...S.centre), mid = (S.gaa + S.gbb) / 2, half = Math.hypot((S.gaa - S.gbb) / 2, S.gab), big = mid + half, small = mid - half;
    const rx = Math.sqrt((2 * over) / small), ry = Math.sqrt((2 * over) / big);
    if (!(over > 1e-10) || !(rx < 20 * (box.x1 - box.x0))) return [];
    return [{ x: S.centre[0], y: S.centre[1], rx, ry, angle: 0.5 * Math.atan2(2 * S.gab, S.gaa - S.gbb) + Math.PI / 2, tone: 'quiet' }];
  }
  const shapeName = alone ? 'the same penalty' : mix >= 1 ? 'the diamond' : mix <= 0 ? 'the circle' : 'the rounded diamond';
  const first = slice(goal), spots = [[0, 0], pairOf(goal)];
  if (first.centre && Math.hypot(...first.centre) < 4) spots.push(first.centre);
  if (flow) for (const w of flow) spots.push(pairOf(w));
  const loose = path.W[path.W.length - 1];
  if (Math.hypot(...pairOf(loose)) < 4) spots.push(pairOf(loose));
  const most = Math.max(0.1, ...spots.map(([u, v]) => Math.max(Math.abs(u), Math.abs(v))));
  if (!alone) { const s = shapeOf(...pairOf(goal), mix, null); if (Math.max(...s.map(([u, v]) => Math.hypot(u, v))) < 2 * most) spots.push(...s); }
  const box = fitTo([...spots, [-0.35 * most, -0.35 * most], [0.35 * most, 0.35 * most]], { air: 0.1, square: true }), more = 0.25 * (box.x1 - box.x0);
  box.x0 -= more; box.x1 += more;                                          // the picture is wider than high
  const held = ([u, v]) => [inside(u, box.x0, box.x1), inside(v, box.y0, box.y1)];   // only for the surface, which ends there. The flat pictures keep the true places, and the stage cuts them at the edge
  const xs = [box.x0, box.x1], ys = [box.y0, box.y1], stream = flow ? flow.map(pairOf) : [], back = stream.slice().reverse();      // back: a name stands at the end of its line, and the other end is free

  const view = {
    /** The plane of two weights for an answer: loss as heights, the shape of the penalty, the line of equal loss that touches it. */
    plane(answer = goal, S = first, m = mix) {
      const [u, v] = pairOf(answer), W = 72, H = 48, field = { w: W, h: H, x0: box.x0, x1: box.x1, y0: box.y0, y1: box.y1, v: new Float32Array(W * H) };
      for (let r = 0, i = 0; r < H; r++) for (let q = 0; q < W; q++, i++) field.v[i] = S.fit(box.x0 + ((q + 0.5) / W) * (box.x1 - box.x0), box.y0 + ((r + 0.5) / H) * (box.y1 - box.y0));
      return { title: 'Loss and penalty', equal: true, points: { x: [], y: [] }, axes, field, rings: ringOf(S, u, v, box), shape: shapeOf(u, v, m, box), centre: S.centre };
    },
    lines: (shape, steps) => [
      { points: shape.length > 1 ? shape : [[0, 0], [0, 0]], tone: 'a', label: shapeName },
      ...(stream.length ? [{ points: back, tone: 'quiet', dash: true, label: flowName }] : []),
      { points: steps.length > 1 ? steps : [[0, 0], [0, 0]], tone: 'main' },
    ],
    marks: (centre, w) => { const now = pairOf(w); return [...(centre ? [{ x: centre[0], y: centre[1], label: 'without penalty', tone: 'quiet' }] : []), { x: now[0], y: now[1], label: 'now', tone: 'main' }]; },
  };
  const firstPlane = view.plane();
  view.now = firstPlane;                                                   // now() may come before all(): a run that goes on after a pause

  function bars(w) { return { title: d > 16 ? `Weights, 16 of ${d}` : 'Weights', items: inBars.map((j) => ({ label: columns[j], value: w[j], tone: w[j] === 0 ? 'quiet' : w[j] < 0 ? 'b' : 'a' })) }; }
  function fitted(w, whole, Q = P) {
    const s = plain(Q, w), guess = Float64Array.from(rows, (r) => { let t = s.b; for (let j = 0; j < d; j++) t += s.w[j] * X[r * d + j]; return t; });
    if (alone) {
      const x = Float64Array.from(rows, (r) => X[r]), ends = fitTo({ x, y: real }, { air: 0.04 }), line = [{ points: [[ends.x0, s.b + s.w[0] * ends.x0], [ends.x1, s.b + s.w[0] * ends.x1]], tone: 'main', label: 'the model' }];
      return whole ? { title: 'The line', points: { x, y: real }, axes: { x: columns[0], y: target }, lines: line } : { lines: line };
    }
    const { x0, x1 } = fitTo({ x: real, y: real }, { air: 0.02 });
    return whole ? { title: 'Predicted and true', points: { x: real, y: guess }, axes: { x: `${target}, true`, y: `${target}, predicted` }, lines: [{ points: [[x0, x0], [x1, x1]], tone: 'quiet', dash: true, label: 'no error' }] } : { points: { y: guess } };
  }
  const rangeFor = (x) => { const on = path.W.filter((_, i) => i < 2 || path.x[i] <= x[x.length - 1] + 0.1), e = fitTo([on.flatMap((w) => inSeries.map((j) => [0, w[j]]))], { air: 0.08 }); return [e.y0, e.y1]; };
  // y may be shorter than x: the axis stands still and the lines grow
  const along = (x, W) => ({ x: x.slice(), lines: inSeries.map((j, k) => ({ label: columns[j], y: Float64Array.from(W, (w) => w[j]), tone: TONES[k] })) });
  const weights = (x = path.x, W = path.W) => ({ title: 'Weights against λ', range: rangeFor(x), axes: { x: 'weaker penalty, −log₁₀ λ', y: 'weight' }, ...along(x, W) });
  const table = d <= 16 ? inBars : inBars.slice(0, 12);
  function alike(Q = P) {
    const m = table.length + 1, v = new Float64Array(m * m), names = [...table.map((j) => columns[j]), target];
    const size = (j) => Math.sqrt(Q.G[j * d + j]) || 1;
    for (let p = 0; p < m; p++) for (let r = 0; r < m; r++) {
      if (p === m - 1 && r === m - 1) v[p * m + r] = Q.yy;
      else if (p === m - 1 || r === m - 1) { const j = table[Math.min(p, r)]; v[p * m + r] = Q.c[j] / size(j); } else v[p * m + r] = Q.G[table[p] * d + table[r]] / (size(table[p]) * size(table[r]));
    }
    return { title: 'Which are alike', rows: m, cols: m, values: v, tone: 'two-sided', rowNames: names, colNames: names, numbers: m <= 8 };
  }
  const arrows = (S, l, m) => flowOf((u, v) => { const [p, q] = S.pull(u, v), one = (g, w) => { const r = g - l * (1 - m) * w; return w > 0 ? r - l * m : w < 0 ? r + l * m : soft(r, l * m); }; return [one(p, u), alone ? q : one(q, v)]; }, { x: xs, y: ys });

  return {
    table, alike, weights, along,
    at: (l) => ({ at: -Math.log10(l) }),
    add(w) { const p = pairOf(w), last = walk[walk.length - 1]; if (!last || Math.max(Math.abs(p[0] - last[0]), Math.abs(p[1] - last[1])) > 0.006 * (xs[1] - xs[0])) walk.push(p); },
    /** Every picture, complete. */
    all(w, { series = weights(), strength = lambda, matrix = alike() } = {}) {
      view.now = firstPlane;
      this.add(w);
      const { shape, centre, ...plane } = firstPlane, here = pairOf(w), steps = [...walk, here];
      return {
        plane: { ...plane, lines: view.lines(shape, steps), marks: view.marks(centre, w) }, bars: bars(w), series: { ...series, ...this.at(strength) }, 'plane:fit': fitted(w, true), matrix,
        surface: { title: 'The whole loss', ...surfaceOf((u, v) => first.fit(u, v) + toll(u, v, lambda, mix), { x: xs, y: ys }), at: held(here), path: steps.map(held), axes, ...(stream.length ? { others: [{ label: flowName, path: stream.map(held) }] } : {}) },
        flow: { title: 'The pull', x: xs, y: ys, axes, arrows: arrows(first, lambda, mix), at: here, paths: this.paths(steps) },
      };
    },
    paths: (steps) => [...(stream.length ? [{ points: stream, tone: 'quiet', label: flowName, dash: true }] : []), { points: steps, tone: 'main', label: 'the steps' }],
    /** What changes from one state to the next. Q: the table w was worked out with, when it is another one. */
    now(w, Q = P) {
      this.add(w);
      const { shape, centre } = view.now, here = pairOf(w), steps = [...walk, here];
      return { plane: { lines: view.lines(shape, steps), marks: view.marks(centre, w) }, bars: bars(w), 'plane:fit': fitted(w, false, Q), surface: { at: held(here), path: steps.map(held) }, flow: { at: here, paths: this.paths(steps) } };
    },
    /** For another λ everything over the two weights is drawn anew: the other weights stand elsewhere now. */
    anew(w, l) {
      const S = slice(w), plane = view.plane(w, S);
      view.now = plane;
      const out = this.now(w), z = surfaceOf((u, v) => S.fit(u, v) + toll(u, v, l, mix), { x: xs, y: ys }).z;
      return { ...out, plane: { ...out.plane, field: plane.field, rings: plane.rings }, surface: { ...out.surface, z }, flow: { ...out.flow, arrows: arrows(S, l, mix) } };
    },
  };
}
/* ── rows that come in pieces ── */

const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');
/**
 * The `stream` part of the three models. All they need of the rows is the table, and it can be added up piece by piece: one pass, and the same answer as with all rows at once.
 *   mixOf(params)            how the penalty is shared
 *   now(P, params, start)    the answer for the rows so far: { w, values, tell: a few words }
 *   path(P, params)          all weights against λ for the picture
 *   last(input, P)           the run of the chosen way on the finished table, a generator that gives the state
 */
export const streamOf = ({ mixOf, now, path, last }) => ({
  passes: [1, 1],
  exact: true,
  rows: ({ d }) => [1, Math.max(256, Math.min(65536, Math.floor(2e8 / ((d + 2) * (d + 2)))))],
  begin({ d, columns, target, params, way, stats, look, show, sample }) {
    const s = { d, params, way, columns, target, w: new Float64Array(d), sums: sumsOf(d, { mean: Float64Array.from(stats.mean), scale: Float64Array.from(stats.scale) }) };
    if (!look || !sample?.n) return s;
    // the pictures are drawn for some rows that are known from the beginning. The weights on them are those of all rows so far
    const few = sumsOf(d, { mean: stats.mean, scale: stats.scale });
    few.add(sample.X, sample.y, sample.n);
    const P = few.table(params.scale), { w: goal } = now(P, params, null);
    s.paint = painterOf({ P, X: sample.X, y: sample.y, n: sample.n, d, columns, target, show, lambda: params.strength, mix: mixOf(params), goal, path: path(P, params) });
    return s;
  },
  first: (s, { rows }) => ({ phase: 'start', values: { loss: 0.5, penalty: 0 }, say: `${many(rows)} rows come piece by piece. Every piece is added to the table and let go.`, ...(s.paint ? { views: s.paint.all(s.w) } : {}) }),
  piece(s, { X, y, n }, { look }) {
    s.sums.add(X, y, n);
    if (!s.sums.n) return { phase: 'gather', values: { loss: 0.5, penalty: 0 } };
    const P = s.sums.table(s.params.scale), { w, values, tell } = now(P, s.params, s.w);
    s.w = w;
    const out = { phase: 'gather', values };
    if (look) Object.assign(out, { say: `${many(s.sums.n)} rows are in the table, it has kept its size. ${tell}, the loss is ${say(values.loss)}.`, eq: 'table', put: { n: s.sums.n } }, s.paint ? { views: { ...s.paint.now(w, P), matrix: s.paint.alike(P) } } : {});
    return out;
  },
  end(s) {
    const run = last({ n: s.sums.n, d: s.d, columns: s.columns, target: s.target, params: s.params, way: s.way, look: false }, s.sums.table(s.params.scale));
    for (;;) { const { done, value } = run.next(false); if (done) return value; }
  },
  keep: ({ w, sums }) => ({ w, sums: sums.keep() }),
  back(json, context) { const s = this.begin(context); s.w = json.w; s.sums = sumsOf(s.d, json.sums, json.sums); return s; },
});

/** How strong two columns are bound to each other, as a word and number for a sentence. */
export const closest = (P) => { let best = [0, 0, 0]; for (let a = 0; a < P.d; a++) for (let b = a + 1; b < P.d; b++) { const s = Math.sqrt(P.G[a * P.d + a] * P.G[b * P.d + b]), v = s > 0 ? P.G[a * P.d + b] / s : 0; if (Math.abs(v) > Math.abs(best[2])) best = [a, b, v]; } return best; };
