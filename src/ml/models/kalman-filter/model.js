// The Kalman filter: a place (and a speed) that nobody sees, and measurements of the place that are all a little wrong.
// Predict, correct, row after row; then the smoother walks back. The two noise levels are set by hand or learned.
import { say, sayPair, surfaceOf, thin } from '../../core/fit.js';
import { eye, matMul } from '../../core/linalg.js';
import { lbfgs } from '../../core/optim.js';
import { before, clockOf, finite, openTimes, packTimes, timeScores, timesOf, windowOf } from '../_time/clock.js';

const LN2PI = Math.log(2 * Math.PI), Z = 1.959963984540054;
// Time is counted in mean steps of the clock. move = 1: place and speed, the speed is pushed at random. move = 0: the place itself is.
// What the pushes add to the covariance during a time h, for a push of strength 1: [place, place and speed, speed].
const pushed = (move, h) => (move ? [(h * h * h) / 3, (h * h) / 2, h] : [h, 0, 0]);

/** The state after the rows that fix the start: 1 row for a place, 2 for place and speed (nothing is known before them). */
function opening(y, h, move, q, r) {
  if (!move) return { i: 0, x: y[0], v: 0, a: r, b: 0, c: 0 };
  const g = h[1];
  return { i: 1, x: y[1], v: (y[1] - y[0]) / g, a: r, b: r / g, c: (2 * r) / (g * g) + (q * g) / 3 };
}

/**
 * One pass over the rows with q (strength of the pushes) and r (variance of a measurement). Gives −log likelihood per judged row.
 * keep: { x, v, a, b, c } get the state after each row, { px, pv, pa, pb, pc } the one before it, { s, e } variance and error of the guess.
 * grad gets the derivatives with respect to log q and log r.
 */
function pass(y, h, move, q, r, { keep = null, grad = null, from = null, until = y.length, sums = null } = {}) {
  let { i, x, v, a, b, c } = from ?? opening(y, h, move, q, r);
  const n = until, start = i + 1, g1 = h[1], count = Math.max(1, n - start);
  // derivatives of the state, [0] with respect to log q, [1] to log r: for the start they are read off opening()
  let xq = 0, vq = 0, aq = 0, bq = 0, cq = move ? (q * g1) / 3 : 0, xr = 0, vr = 0, ar = r, br = move ? r / g1 : 0, cr = move ? (2 * r) / (g1 * g1) : 0;
  let logs = 0, squares = 0, gq = 0, gr = 0;
  if (keep) { for (let k = 0; k <= i; k++) { keep.x[k] = y[k]; keep.a[k] = r; keep.px[k] = y[0]; keep.s[k] = k ? keep.s[0] : 0; } keep.v[i] = v; keep.b[i] = b; keep.c[i] = c; }
  for (let t = start; t < n; t++) {
    const g = h[t], f = move ? g : 0, q1 = move ? (g * g * g) / 3 : g, q2 = move ? (g * g) / 2 : 0, q3 = move ? g : 0;
    const px = x + f * v, pa = a + f * (2 * b + f * c) + q * q1, pb = b + f * c + q * q2, pc = c + q * q3;
    const s = pa + r, e = y[t] - px, k = pa / s, l = pb / s, u = e / s;
    logs += Math.log(s); squares += e * u;
    if (grad) {
      const paq = aq + f * (2 * bq + f * cq) + q * q1, pbq = bq + f * cq + q * q2, pcq = cq + q * q3, eq = -(xq + f * vq);
      const par = ar + f * (2 * br + f * cr), pbr = br + f * cr, er = -(xr + f * vr), sq = paq, sr = par + r;
      gq += sq / s - u * u * sq + 2 * u * eq; gr += sr / s - u * u * sr + 2 * u * er;
      const kq = (paq - k * sq) / s, lq = (pbq - l * sq) / s, kr = (par - k * sr) / s, lr = (pbr - l * sr) / s;
      xq = -eq + kq * e + k * eq; vq += lq * e + l * eq; xr = -er + kr * e + k * er; vr += lr * e + l * er;
      aq = r * kq; bq = r * lq; cq = pcq - lq * pb - l * pbq;
      ar = r * k + r * kr; br = r * l + r * lr; cr = cr - lr * pb - l * pbr;
    }
    x = px + k * e; v += l * e; a = r * k; b = r * l; c = pc - l * pb;
    if (keep) { keep.px[t] = px; keep.pa[t] = pa; keep.pb[t] = pb; keep.pc[t] = pc; keep.s[t] = s; keep.e[t] = e; keep.x[t] = x; keep.v[t] = v; keep.a[t] = a; keep.b[t] = b; keep.c[t] = c; }
  }
  if (grad) { grad[0] = gq / (2 * count); grad[1] = gr / (2 * count); }
  if (sums) { sums.logs = logs; sums.squares = squares; sums.count = count; sums.last = { i: n - 1, x, v, a, b, c }; }
  return (logs + squares + count * LN2PI) / (2 * count);
}
const room = (n) => Object.fromEntries(['x', 'v', 'a', 'b', 'c', 'px', 'pa', 'pb', 'pc', 's', 'e'].map((k) => [k, new Float64Array(n)]));

/** For one ratio of the two noises the best size of both is known at once: r is the mean of e² / s, taken with r = 1. */
function sized(y, h, move, ratio) {
  const sums = {};
  pass(y, h, move, ratio, 1, { sums });
  const r = sums.squares / sums.count;
  return { q: ratio * r, r, ...sums };
}

/**
 * The smoother of Rauch, Tung and Striebel: backwards from the last row, each state is corrected by what came after it.
 * Gives the smoothed states, and with `both` the sums that EM needs: the expected squares of the pushes and of the measuring errors.
 */
function smooth(y, h, move, q, r, K, { to = 0, both = false } = {}) {
  const n = y.length, out = { x: Float64Array.from(K.x), v: Float64Array.from(K.v), a: Float64Array.from(K.a) };
  let x = K.x[n - 1], v = K.v[n - 1], a = K.a[n - 1], b = K.b[n - 1], c = K.c[n - 1], push = 0, pushes = 0, miss = (y[n - 1] - x) ** 2 + a;
  for (let t = n - 2; t >= to; t--) {
    const g = h[t + 1];
    let c11, c12, c21, c22, nx, nv, na, nb, nc;             // gain C, then mean and covariance of the state at t
    if (move && t === 0) {
      // before the second row the speed is unknown: the limit of the gain for a start of which nothing is known
      const w = (q * g * g * g) / 3, k = r / (r + w), m = (q * g * g) / 2 / (r + w), z = x - g * v - y[0];
      nx = y[0] + k * z; nv = v + m * z;
      c11 = k; c12 = -k * g; c21 = m; c22 = 1 - m * g;
      na = (r * w) / (r + w); nb = -r * m; nc = q * g - ((q * g * g) / 2) * m;
    } else {
      const f = move ? g : 0, A = K.a[t], B = K.b[t], C = K.c[t], P = K.pa[t + 1], Q = K.pb[t + 1], R = K.pc[t + 1];
      const u = A + f * B, w = B + f * C;                 // C = P_t Fᵀ P⁻¹, with P the covariance that was predicted for t + 1
      if (move) { const det = P * R - Q * Q; c11 = (u * R - B * Q) / det; c12 = (B * P - u * Q) / det; c21 = (w * R - C * Q) / det; c22 = (C * P - w * Q) / det; } else { c11 = A / P; c12 = c21 = c22 = 0; }
      const dx = x - K.px[t + 1], dv = move ? v - K.v[t] : 0;
      nx = K.x[t] + c11 * dx + c12 * dv; nv = K.v[t] + c21 * dx + c22 * dv;
      na = A - (c11 * (c11 * P + c12 * Q) + c12 * (c11 * Q + c12 * R)); nb = B - (c11 * (c21 * P + c22 * Q) + c12 * (c21 * Q + c22 * R)); nc = C - (c21 * (c21 * P + c22 * Q) + c22 * (c21 * Q + c22 * R));
    }
    na += c11 * (c11 * a + c12 * b) + c12 * (c11 * b + c12 * c); nb += c11 * (c21 * a + c22 * b) + c12 * (c21 * b + c22 * c); nc += c21 * (c21 * a + c22 * b) + c22 * (c21 * b + c22 * c);
    if (both) {
      miss += (y[t] - nx) ** 2 + na;
      // w = s(t+1) − F s(t). Its expected square, weighted with the inverse of what a push of strength 1 adds
      const f = move ? g : 0, d1 = x - nx - f * nv, d2 = v - nv;
      const k11 = c11 * a + c12 * b, k12 = c11 * b + c12 * c, k21 = c21 * a + c22 * b, k22 = c21 * b + c22 * c;   // covariance of s(t) and s(t+1)
      const v11 = d1 * d1 + a + na + 2 * f * nb + f * f * nc - 2 * (k11 + f * k21);
      if (move) {
        const v12 = d1 * d2 + b + nb + f * nc - k12 - f * k22 - k21, v22 = d2 * d2 + c + nc - 2 * k22;
        push += (12 * v11) / (g * g * g) - (12 * v12) / (g * g) + (4 * v22) / g; pushes += 2;
      } else { push += v11 / g; pushes += 1; }
    }
    x = nx; v = nv; a = na; b = nb; c = nc;
    out.x[t] = x; out.v[t] = v; out.a[t] = a;
  }
  if (both) { out.q = push / pushes; out.r = miss / n; }
  return out;
}

/**
 * dP/dt = FP + PFᵀ + Q − PHᵀR⁻¹HP, for a measurement that never pauses: the variance of the place at the times 0 … T.
 * With P = Y·X⁻¹ it becomes the linear equation (X, Y)' = M·(X, Y), M = [[−Fᵀ, HᵀR⁻¹H], [Q, F]], which is solved exactly by exp(M·dt).
 */
function riccati(move, q, r, start, T, parts) {
  const out = new Float64Array(T * parts + 1), ratio = q / r, steady = move ? Math.SQRT2 * ratio ** 0.25 * r : Math.sqrt(ratio) * r;
  out[0] = start.a;
  if (!(steady / r < 2000)) return { a: out.fill(steady, 1), steady };             // settled long before the first point of the picture
  const E = exp4(Float64Array.of(0, 0, 1, 0, -move, 0, 0, 0, move ? 0 : ratio, 0, 0, move, 0, move ? ratio : 0, 0, 0), 1 / parts);
  let a = start.a / r, b = start.b / r, c = start.c / r;                           // P in units of r
  for (let i = 1; i < out.length; i++) {
    const at = (k, x, y, u, v) => E[4 * k] * x + E[4 * k + 1] * y + E[4 * k + 2] * u + E[4 * k + 3] * v;      // row k times a column of (1, P)
    const x11 = at(0, 1, 0, a, b), x12 = at(0, 0, 1, b, c), x21 = at(1, 1, 0, a, b), x22 = at(1, 0, 1, b, c), y11 = at(2, 1, 0, a, b), y12 = at(2, 0, 1, b, c), y21 = at(3, 1, 0, a, b), y22 = at(3, 0, 1, b, c);
    const det = x11 * x22 - x12 * x21;
    a = (y11 * x22 - y12 * x21) / det; b = (y12 * x11 - y11 * x12) / det; c = (y22 * x11 - y21 * x12) / det;
    out[i] = a * r;
  }
  return { a: out, steady };
}
/** exp(M·t) for 4 × 4 numbers: halve t until the series is short, then square back. */
function exp4(M, t) {
  let size = 0;
  for (const v of M) size = Math.max(size, Math.abs(v) * t);
  const halves = Math.max(0, Math.ceil(Math.log2(size * 8 + 1e-300))), A = M.map((v) => (v * t) / 2 ** halves);
  let E = eye(4), term = eye(4);
  for (let k = 1; k <= 14; k++) { term = matMul(term, A, 4, 4, 4).map((v) => v / k); E = E.map((v, i) => v + term[i]); }
  for (let k = 0; k < halves; k++) E = matMul(E, E, 4, 4, 4);
  return E;
}

const gaps = (t, unit) => { const h = new Float64Array(t.length); for (let i = 1; i < t.length; i++) h[i] = (t[i] - t[i - 1]) / unit; return h; };
// the trained state: everything predict() needs, rebuilt from the series and the two noise levels
function settle({ clock, y, move, q, r }) {
  const n = y.length, h = gaps(clock.t, clock.unit), K = room(n);
  pass(y, h, move, q, r, { keep: K });
  K.s[0] = r; if (move) { K.s[1] = 2 * r; K.px[1] = y[0]; }
  return { clock, y, h, move, q, r, mean: K.x, rate: K.v, guess: K.px, wide: K.s, last: { a: K.a[n - 1], b: K.b[n - 1], c: K.c[n - 1] }, K };
}
/** What is thought about a later time: h steps after the last row. */
function later({ y, mean, rate, last, move, q }, h) {
  const n = y.length, f = move ? h : 0, [q1] = pushed(move, h);
  return { x: mean[n - 1] + f * rate[n - 1], a: last.a + 2 * f * last.b + f * f * last.c + q * q1 };
}
// one step ahead from the rows before a time
function guessAt(state, v) {
  const { clock, y, mean, rate, guess, move } = state, k = before(clock.t, v), n = y.length;
  if (k === 0) return y[0];
  if (k < n && clock.t[k] === v) return guess[k];
  const g = (v - clock.t[k - 1]) / clock.unit;
  return finite(mean[k - 1] + (move && k > 1 ? g * rate[k - 1] : 0));
}

export default {
  slug: 'kalman-filter',
  task: 'sequence',
  split: 'time',
  needs: { y: 'number', rows: [4, 200000], features: [1, 500] },
  params: [
    { id: 'motion', label: 'What moves', kind: 'choice', choices: [['speed', 'Place and speed'], ['place', 'Place only']], def: 'speed', say: 'With a speed the thing keeps its direction. Without one it wanders.' },
    { id: 'ratio', label: 'Motion against measuring noise', sign: '\\lambda', kind: 'number', min: 1e-6, max: 100, step: 1e-6, def: 0.01, log: true, say: 'Large: trust the measurements. Small: trust the motion. When learning it is the start.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 300, step: 1, def: 60, ways: ['likelihood', 'em'], say: 'The most rounds that the learning of the noise may take.' },
    { id: 'ahead', label: 'Steps ahead', sign: 'h', kind: 'whole', min: 1, max: 120, step: 1, def: 24, say: 'How far the picture looks past the last row.' },
  ],
  ways: [
    { id: 'likelihood', label: 'Likelihood, downhill', say: 'The noise levels that make the measurements most likely, found with exact derivatives.' },
    { id: 'em', label: 'EM with the smoother', say: 'Smooth, read both noise levels off the result, and begin again.' },
    { id: 'fixed', label: 'Noise by hand', say: 'You set the ratio of the two noises, the filter runs once.' },
  ],
  where: ['browser', 'server'],
  cost({ n, params, way, look }) {
    // downhill the search ends by itself after some 10 rounds, EM does all that are asked for
    const passes = way === 'fixed' ? 10 : way === 'em' ? params.rounds * 3 + 10 : Math.min(params.rounds, 12) * 4 + 20, seen = look ? 90 : 0;
    return { ops: (params.motion === 'speed' || way === 'em' ? 90 : 40) * n * (passes + seen) + 1e5 + (look ? 6e6 : 0), bytes: 8 * n * 34 + 2e6 + (look ? 5e6 : 0) };
  },
  grads: ({ X, y, n, d, params, columns }) => {
    const clock = clockOf({ X, n, d, columns }), h = gaps(clock.t, clock.unit), move = params.motion === 'speed' ? 1 : 0;
    const { q, r } = sized(y, h, move, params.ratio);
    return [{ name: 'minus log likelihood per row', start: Float64Array.of(Math.log(q) + 0.4, Math.log(r) - 0.3), f: (theta, grad) => pass(y, h, move, Math.exp(theta[0]), Math.exp(theta[1]), { grad }) }];
  },

  * train({ X, y: given, n, d, columns, target, params, way, look, data }) {
    const clock = clockOf({ X, n, d, columns }), y = Float64Array.from(given), h = gaps(clock.t, clock.unit), move = params.motion === 'speed' ? 1 : 0;
    const learns = way !== 'fixed', first = move ? 2 : 1;
    let { q, r } = sized(y, h, move, params.ratio);
    // a series the motion follows without any error has no noise to learn
    let size = 0;
    for (let i = 0; i < n; i++) size = Math.max(size, Math.abs(y[i]));
    const calm = !(r > 1e-28 * (size * size + 1e-300));
    if (calm) { r = Math.max(1e-30 * size * size, 1e-200); q = params.ratio * r; }
    const done = () => settle({ clock, y, move, q, r });
    const walk = learns && !calm ? (way === 'em' ? byEm : byLikelihood)(y, h, move, q, r, params.rounds) : [];

    if (!look) {
      let step = 0;
      if (yield { phase: 'start', step, of: params.rounds, values: { loss: pass(y, h, move, q, r) } }) return done();
      for (const now of walk) { ({ q, r } = now); step = now.round; if (yield { phase: 'learn', step, of: params.rounds, values: { loss: now.loss } }) break; }
      yield { phase: 'forecast', step: params.rounds, of: params.rounds, values: { loss: pass(y, h, move, q, r) } };
      return done();
    }

    const paint = painter({ clock, y, h, move, target, params, data, learns });
    const rows = [], W = paint.win, firstRow = Math.max(first, W.from), many = n - firstRow;
    const keep = thin(Math.max(1, many), learns ? 44 : 84);
    for (let k = 0; k < many; k++) if (k < 6 || keep(k + 1) || k === many - 1) rows.push(firstRow + k);
    const back = [], parts = Math.min(28, W.count - 1);
    for (let k = 1; k <= parts; k++) { const to = Math.round(n - 1 - (k / parts) * (W.count - 1)); if (to !== back[back.length - 1]) back.push(to); }
    const of = rows.length + 6 + (learns ? params.rounds : 0) + back.length + 1;
    let K = room(n), loss = pass(y, h, move, q, r, { keep: K }), step = 0;
    const note = clock.left ? ` ${clock.name} is the clock, ${clock.left === 1 ? 'one other column is' : `${clock.left} other columns are`} not used.` : '';
    const level = () => ({ loss, gain: K.a[n - 1] / r });
    const i0 = firstRow - 1;
    if (yield {
      phase: 'start', step, of, eq: 'motion', put: { p_t: say(K.x[i0]), ...(move ? { v_t: say(K.v[i0] / clock.unit) } : {}) }, values: { loss, gain: 1 },
      say: W.from ? `The first ${W.from} rows are already filtered. The picture shows ${W.cut}.${note}` : `${move ? `The first two measurements give the start: place ${say(K.x[i0])}, speed ${say(K.v[i0] / clock.unit)}.` : `The first measurement is the start: ${say(y[0])}.`}${note}`,
      views: { series: paint.series(K, q, r, i0), surface: paint.surface(q, r, true), 'series:variance': paint.variance(q, r), bars: paint.bars(K, r, Math.min(n - 1, firstRow), 'start') },
    }) return done();

    /* the filter, row after row */
    for (let k = 0; k < rows.length; k++) {
      const t = rows[k], e = K.e[t], gain = K.pa[t] / K.s[t], close = k < 6;
      if (close) {
        step++;
        if (yield {
          phase: 'predict', step, of, eq: 'predict', put: { '\\hat p_t^-': say(K.px[t], 4), 'P_{t,11}^-': say(K.pa[t]) }, values: { loss, gain: K.a[t - 1] / r },
          say: `Before row ${t + 1} is read, the guess is ${say(K.px[t], 4)}, give or take ${say(Z * Math.sqrt(K.pa[t]))}.`,
          views: { series: paint.series(K, q, r, t - 1), bars: paint.bars(K, r, t, 'predict') },
        }) return done();
      }
      step++;
      if (yield {
        phase: 'correct', step, of, eq: 'correct', put: { 'K_{t,1}': say(gain), e_t: say(e), '\\hat p_t': say(K.x[t], 4) }, values: { loss, gain },
        say: `Row ${t + 1} says ${say(y[t], 4)}, that is ${say(Math.abs(e))} ${e < 0 ? 'less' : 'more'}. ${say(100 * gain)} % of it is believed: ${say(K.x[t], 4)}.`,
        views: { series: paint.series(K, q, r, t), bars: paint.bars(K, r, t, 'correct') },
      }) return done();
    }
    step = rows.length + 6;

    /* the two noise levels */
    if (learns) {
      if (calm) yield { phase: 'learn', step, of, eq: 'likelihood', put: { L: say(loss) }, values: level(), say: 'The motion follows every row without an error. There is no noise to learn.' };
      let last = null;
      for (const now of walk) {
        if (!now.round) continue;
        const was = { q, r }, drop = loss - now.loss;
        ({ q, r } = now); loss = pass(y, h, move, q, r, { keep: K }); last = now;
        if (now.round > 40 && now.round % 5 && !now.done) continue;
        if (yield {
          phase: 'learn', step: step + now.round, of, eq: way === 'em' ? 'em' : 'slope', put: way === 'em' ? { q: say(q), r: say(r) } : { '\\partial L/\\partial\\log q': say(now.slope[0], 2), '\\partial L/\\partial\\log r': say(now.slope[1], 2) }, values: level(),
          say: now.round > 1 && drop < 5e-7 ? `Round ${now.round}: almost nothing is won any more. Measuring noise ${say(Math.sqrt(r))}, push ${say(Math.sqrt(q))} per step.`
            : `Round ${now.round}: the measuring noise ${sayPair(Math.sqrt(was.r), Math.sqrt(r))}, the push ${sayPair(Math.sqrt(was.q), Math.sqrt(q))}.`,
          views: { series: paint.series(K, q, r, n - 1), surface: paint.surface(q, r), 'series:variance': paint.variance(q, r) },
        }) return done();
      }
      if (last || calm) step += params.rounds;
    }

    /* backwards */
    const B = smooth(y, h, move, q, r, K);
    for (const to of back) {
      step++;
      const less = 1 - Math.sqrt(B.a[to] / (K.a[to] || 1)), gone = to < first ? 0 : to;
      if (yield {
        phase: 'smooth', step, of, eq: 'smoother', put: { '\\hat p_t^s': say(B.x[to], 4), 'P_{t,11}^s': say(B.a[to]) }, values: level(),
        say: less > 0.005 ? `Back at row ${to + 1}: later rows move ${say(K.x[to], 4)} to ${say(B.x[to], 4)}, and the band gets ${say(100 * less, 2)} % narrower.` : `Back at row ${to + 1}: what came later changes ${say(K.x[to], 4)} to ${say(B.x[to], 4)}.`,
        views: { series: paint.series(K, q, r, n - 1, B, gone) },
      }) return done();
    }
    const state = done(), far = later(state, params.ahead);
    yield {
      phase: 'forecast', step: of, of, eq: 'ahead', put: { h: params.ahead, '\\hat p_{n+h}': say(far.x, 4), 'P_{n+h,11}': say(far.a) }, values: level(),
      say: `${params.ahead} ${params.ahead === 1 ? 'step' : 'steps'} after the last row the place should be ${say(far.x, 4)}, give or take ${say(Z * Math.sqrt(far.a))}.`,
      views: { series: paint.series(K, q, r, n - 1, B, 0), 'series:variance': paint.variance(q, r) },
    };
    return state;
  },

  predict(state, X, n) { const v = timesOf(X, n, state.clock), out = new Float64Array(n); for (let i = 0; i < n; i++) out[i] = guessAt(state, v[i]); return out; },
  /** How sure the forecast is, and how good the filter stays when the held-out rows are fed in one by one. */
  score(state, { X, y, n }) {
    const { clock, r } = state, v = timesOf(X, n, clock), m = clock.t.length, end = clock.t[m - 1];
    if (v[0] <= end) return timeScores({ y, n, ask: (i) => { const k = Math.min(m - 1, before(clock.t, v[i])); return { mean: state.guess[k], sd: Math.sqrt(Math.max(state.wide[k], r)) }; } });
    const next = new Float64Array(n);
    let at = { x: state.mean[m - 1], v: state.rate[m - 1], ...state.last }, t = end;
    for (let i = 0; i < n; i++) {
      const g = Math.max(0, (v[i] - t) / clock.unit), f = state.move ? g : 0, [q1, q2, q3] = pushed(state.move, g);
      const x = at.x + f * at.v, a = at.a + 2 * f * at.b + f * f * at.c + state.q * q1, b = at.b + f * at.c + state.q * q2, c = at.c + state.q * q3, s = a + r, e = y[i] - x;
      next[i] = x; at = { x: x + (a / s) * e, v: at.v + (b / s) * e, a: (a * r) / s, b: (b * r) / s, c: c - (b * b) / s }; t = Math.max(t, v[i]);
    }
    return timeScores({ y, n, next, last: state.y[m - 1], ask: (i) => { const { x, a } = later(state, (v[i] - end) / clock.unit); return { mean: x, sd: Math.sqrt(a + r) }; } });
  },
  save: ({ clock, y, move, q, r }) => ({ times: packTimes(clock.t), unit: clock.unit, col: clock.col, d: clock.d, name: clock.name, y: Array.from(y), move, q, r }),
  load: ({ times, unit, col, d, name, y, move, q, r }) => settle({ clock: { t: openTimes(times), unit, col, d, name }, y: Float64Array.from(y), move, q, r }),
};

/* ── Learning the two noise levels ── */
function* byLikelihood(y, h, move, q, r, rounds) {
  const edge = Math.log(r), f = (theta, grad) => {
    const lq = Math.min(edge + 60, Math.max(edge - 60, theta[0])), lr = Math.min(edge + 60, Math.max(edge - 60, theta[1]));
    return pass(y, h, move, Math.exp(lq), Math.exp(lr), { grad });
  }, grad = new Float64Array(2);
  for (const s of lbfgs(f, Float64Array.of(Math.log(q), Math.log(r)), { rounds, tol: 1e-9 })) {
    f(s.theta, grad);
    yield { round: s.round, q: Math.exp(s.theta[0]), r: Math.exp(s.theta[1]), loss: s.value, slope: [grad[0], grad[1]], done: s.done };
  }
}
function* byEm(y, h, move, q, r, rounds) {
  const K = room(y.length);
  let loss = pass(y, h, move, q, r, { keep: K });
  yield { round: 0, q, r, loss, done: false };
  for (let round = 1; round <= rounds; round++) {
    const S = smooth(y, h, move, q, r, K, { both: true }), old = loss;
    if (!(S.q > 0) || !(S.r > 0)) return;
    q = S.q; r = S.r; loss = pass(y, h, move, q, r, { keep: K });
    const done = Math.abs(old - loss) < 1e-12 || round === rounds;
    yield { round, q, r, loss, done };
    if (done) return;
  }
}

/* ── The pictures ── */
function painter({ clock, y, h, move, target, params, data, learns }) {
  const n = y.length, ahead = params.ahead, W = windowOf(clock, y, ahead, target), { from, count, size } = W;
  const truth = hiddenPlace(data?.hidden, y), title = W.cut ? `Place and band, ${W.cut}` : 'Place and its band';
  const past = W.line((i, row) => y[row], count), real = truth ? W.line((i, row) => truth[row], count) : null;
  // the loss over both noise levels. For one ratio λ it is logs + N log r + squares / r, so the whole relief needs few passes
  const path = [], log10 = Math.log10;
  let relief = null, memory = new Map();
  const heights = (ratio) => { const key = ratio.toFixed(9); if (!memory.has(key)) { const s = {}; pass(y, h, move, 10 ** ratio, 1, { sums: s }); memory.set(key, s); } return memory.get(key); };
  function ground(q, r) {
    const spots = [[log10(q), log10(r)]];
    let best = null;
    for (const s of byLikelihood(y, h, move, q, r, 60)) { best = s; spots.push([log10(s.q), log10(s.r)]); }
    const mid = spots[spots.length - 1], cell = 0.1 * Math.ceil(Math.max(1, Math.abs(spots[0][0] - mid[0]) / 2.2, Math.abs(spots[0][1] - mid[1]) / 1.6));
    const w = 41, tall = 31, near = [Math.min(Math.max(mid[0], spots[0][0] - 20 * cell), spots[0][0] + 20 * cell), mid[1]];
    const x0 = Math.round(((near[0] + spots[0][0]) / 2) / cell) * cell - 20 * cell, y0 = Math.round(((near[1] + spots[0][1]) / 2) / cell) * cell - 15 * cell;
    const grid = surfaceOf((lq, lr) => { const s = heights(Math.round((lq - lr) / cell) * cell), v = (s.logs + s.squares / 10 ** lr + s.count * (lr * Math.LN10 + LN2PI)) / (2 * s.count); return v; }, { x: [x0, x0 + 40 * cell], y: [y0, y0 + 30 * cell] }, w, tall);
    // high walls are cut, or the valley would look flat
    let low = Infinity;
    for (const z of grid.z) if (z < low) low = z;
    const high = low + Math.max(1.5, 1.3 * (pass(y, h, move, q, r) - low));
    for (let i = 0; i < grid.z.length; i++) if (!(grid.z[i] < high)) grid.z[i] = high;
    memory = new Map();
    return { ...grid, axes: { x: 'log10 of the push q', y: 'log10 of the measuring noise r' }, title: 'Both noise levels' };
  }
  const inside = (v, [l, u]) => Math.min(u, Math.max(l, v));
  const T = Math.max(4, Math.min(30, n - 1)), parts = 8;
  return {
    win: W,
    /** Known up to row t, from there on guessed. With B: smoothed from row `to` on. */
    series(K, q, r, t, B = null, to = 0) {
      const f = move, last = { x: K.x[t], v: K.v[t], a: K.a[t], b: K.b[t], c: K.c[t] };
      const mean = (i, row) => { if (row <= t) return B && row >= to ? B.x[row] : K.x[row]; const g = (W.x[i] - clock.t[t]) / clock.unit; return last.x + f * g * last.v; };
      const wide = (i, row) => { if (row <= t) return Z * Math.sqrt(Math.max(0, B && row >= to ? B.a[row] : K.a[row])); const g = (W.x[i] - clock.t[t]) / clock.unit, [q1] = pushed(move, g); return Z * Math.sqrt(Math.max(0, last.a + f * g * (2 * last.b + g * last.c) + q * q1)); };
      const lines = [{ label: 'measured', y: past, tone: 'quiet' }];
      if (real) lines.push({ label: 'the true place', y: real, tone: 'c', dash: true });
      lines.push({ label: B ? 'smoothed, then forecast' : 'filtered, then forecast', y: W.trace(mean), tone: 'main' });
      return { title, x: W.x, axes: W.axes, lines, band: { low: W.line((i, row) => mean(i, row) - wide(i, row)), high: W.line((i, row) => mean(i, row) + wide(i, row)), tone: 'main' }, at: clock.t[B ? to : t] };
    },
    surface(q, r, whole = false) {
      if (whole) relief = ground(q, r);
      path.push([inside(log10(q), relief.x), inside(log10(r), relief.y)]);
      return { ...(whole ? relief : {}), at: path[path.length - 1], path: learns ? path.slice() : [path[path.length - 1]] };
    },
    /** The variance of the place for even steps: the filter's saw teeth, the Riccati equation between them, and where both end. */
    variance(q, r) {
      const s = move ? { a: r, b: r, c: 2 * r + q / 3 } : { a: r, b: 0, c: 0 }, R = riccati(move, q, r, s, T, parts), x = Float64Array.from({ length: T * parts + 1 }, (_, i) => i / parts), saw = new Float64Array(x.length);
      let { a, b, c } = s;
      saw[0] = a;
      for (let t = 1; t <= T; t++) {
        for (let k = 1; k < parts; k++) { const g = k / parts, [q1] = pushed(move, g); saw[(t - 1) * parts + k] = a + (move ? g * (2 * b + g * c) : 0) + q * q1; }
        const [q1, q2, q3] = pushed(move, 1), pa = a + (move ? 2 * b + c : 0) + q * q1, pb = b + (move ? c : 0) + q * q2, pc = c + q * q3, z = pa + r;
        a = (pa * r) / z; b = (pb * r) / z; c = pc - (pb * pb) / z;
        saw[t * parts] = a;
      }
      return { title: 'How uncertain', x, axes: { x: 'steps of even length', y: 'variance of the place' }, lines: [{ label: 'the filter: grows, then a measurement', y: saw, tone: 'b' }, { label: 'Riccati equation', y: R.a, tone: 'main' }, { label: 'its steady state', y: new Float64Array(x.length).fill(R.steady), tone: 'quiet', dash: true }] };
    },
    bars(K, r, t, phase) {
      const e = K.e[t], p = Z * Math.sqrt(K.pa[t]), m = Z * Math.sqrt(r), x = (K.pa[t] / K.s[t]) * e, a = Z * Math.sqrt(K.a[t]), items = [{ label: 'predicted', value: 0, low: -p, high: p, tone: 'b' }];
      if (phase === 'correct') items.push({ label: 'measured', value: e, low: e - m, high: e + m, tone: 'd' }, { label: 'corrected', value: x, low: x - a, high: x + a, tone: 'main' });
      return { title: 'One row, close up', items };
    },
  };
}
/**
 * The true places of a made set, for the picture only. `hidden` holds one number a row or two (place, speed): the reading that lies nearer
 * to the measurements is the right one, and when none does there is no line.
 */
function hiddenPlace(hidden, y) {
  const n = y.length, mean = y.reduce((a, v) => a + v / n, 0);
  let best = null, least = y.reduce((a, v) => a + (v - mean) ** 2, 0);
  for (const k of [1, 2]) {
    if (!hidden || hidden.length < n * k) continue;
    let sum = 0;
    for (let i = 0; i < n; i++) sum += (y[i] - hidden[i * k]) ** 2;
    if (sum < least) { least = sum; best = Float64Array.from({ length: n }, (_, i) => hidden[i * k]); }
  }
  return best;
}

export const inside = { pass, sized, smooth, riccati, room, gaps, settle, later };      // for the tests of the parts
