// Early stopping: a model with more freedom than it needs is trained round by round, and rows it does not learn from say when it is enough.
// Three ways to learn (all rows, small batches, a small neural network), and the gradient flow beside ridge regression with λ = 1/t.
import { axpy, dot, eigSym, gram, matVec, tMatVec } from '../../core/linalg.js';
import { batches } from '../../core/data.js';
import { makeOptimiser } from '../../core/optim.js';
import { asFunction, makeNet } from '../../core/nn/index.js';
import { makeRng } from '../../core/rng.js';
import { fitTo, flowOf, say as three, thin } from '../../core/fit.js';

const say = (v, digits = 3) => three(v, Math.abs(v) < 0.001 ? 2 : digits);
const SHAPES = { wave: (x) => Math.sin(1.5 * Math.PI * (2 * x - 1)), step: (x) => Math.tanh(6 * (2 * x - 1)), bump: (x) => 1.6 / (1 + 12 * (2 * x - 1) ** 2) - 0.6 };
const GRID = 200, WIDE = 6;                            // places where curves are compared and drawn, width of the input of the network
const places = (m) => Float64Array.from({ length: m }, (_, i) => (i + 0.5) / m);

/** The columns: √2·cos(jπx)/j for j = 1 … p. Slow waves are strong, quick ones weak, so the quick ones are learned late. */
function wavesAt(u, p) {
  const A = new Float64Array(u.length * p);
  for (let i = 0; i < u.length; i++) for (let j = 0; j < p; j++) A[i * p + j] = (Math.SQRT2 * Math.cos((j + 1) * Math.PI * u[i])) / (j + 1);
  return A;
}
/** 1/(2n) Σ(Zw − t)² and its gradient, over all rows or some of them. */
function lossAt(Z, t, n, p, w, grad, rows = null) {
  const m = rows ? rows.length : n;
  let sum = 0;
  grad.fill(0);
  for (let q = 0; q < m; q++) {
    const i = (rows ? rows[q] : q) * p;
    let e = -t[rows ? rows[q] : q];
    for (let j = 0; j < p; j++) e += Z[i + j] * w[j];
    sum += e * e;
    for (let j = 0; j < p; j++) grad[j] += e * Z[i + j];
  }
  for (let j = 0; j < p; j++) grad[j] /= m;
  return sum / (2 * m);
}

/** The rows: made from a known curve, or handed in. Every third row (or fourth, …) is held back. u runs from 0 to 1. */
function rowsOf({ X, y, n: given, d, params, rng, data }) {
  const f = SHAPES[params.shape] ?? SHAPES.wave, own = !given, n = own ? params.rows : given, every = Math.min(params.every, n);
  if (!own && (d !== 1 || n < 4)) throw Object.assign(new Error('This lesson takes rows with one column, and at least four of them.'), { code: 'input' });
  const x = own ? places(n) : Float64Array.from(X), e = rng.fork('noise');
  const t = own ? (data?.Y?.length === n ? Float64Array.from(data.Y) : Float64Array.from(x, (v) => f(v) + params.noise * e.normal())) : Float64Array.from(y);
  let low = 0, high = 1;
  if (x.some((v) => v < 0 || v > 1)) { low = Math.min(...x); high = Math.max(...x); if (!(high > low)) high = low + 1; }
  const pick = (held) => Int32Array.from({ length: n }, (_, i) => i).filter((i) => (i % every === 1) === held), take = (a, rows) => Float64Array.from(rows, (i) => a[i]);
  const learn = pick(false), held = pick(true), u = Float64Array.from(x, (v) => (v - low) / (high - low)), grid = places(GRID);
  return { n, x, y: t, u: take(u, learn), t: take(t, learn), hu: take(u, held), ht: take(t, held), learn, held, low, high, grid, truth: own ? Float64Array.from(grid, f) : null, sigma: params.noise };
}
const meanSquare = (p, t) => { let s = 0; for (let i = 0; i < t.length; i++) s += (p[i] - t[i]) ** 2; return s / (t.length || 1); };

/* ── what learns ── */
// A sum of waves. Columns and values are centred on the rows trained on, so the fixed number is right from the start and only the waves are learned.
function waves(R, { waves: p, rate, size }, way, rng) {
  const n = R.u.length, A = wavesAt(R.u, p), mean = new Float64Array(p), w = new Float64Array(p), grad = new Float64Array(p);
  let base = 0;
  for (let i = 0; i < n; i++) { base += R.t[i] / n; for (let j = 0; j < p; j++) mean[j] += A[i * p + j] / n; }
  for (let i = 0; i < n; i++) for (let j = 0; j < p; j++) A[i * p + j] -= mean[j];
  const t = Float64Array.from(R.t, (v) => v - base), B = wavesAt(R.hu, p), G = wavesAt(R.grid, p), chance = rng.fork('batches');
  const at = (M, rows, v = w) => { const o = matVec(M, v, rows, p), b = base - dot(mean, v); for (let i = 0; i < rows; i++) o[i] += b; return o; };
  return {
    p, n, A, t, w, mean, base,
    round() {
      if (way === 'batch') for (const rows of batches(n, size, chance)) { lossAt(A, t, n, p, w, grad, rows); axpy(-rate, grad, w); }
      else { lossAt(A, t, n, p, w, grad); axpy(-rate, grad, w); }
    },
    steps: way === 'batch' ? Math.ceil(n / Math.min(n, size)) : 1,
    train: (v = w) => 2 * lossAt(A, t, n, p, v, grad),
    held: (v = w) => meanSquare(at(B, R.ht.length, v), R.ht),
    curve: (v = w) => at(G, GRID, v),
    keep: (v = w) => ({ kind: 'waves', w: Float64Array.from(v), b: base - dot(mean, v), low: R.low, high: R.high }),
  };
}
function buildNet(hidden, rng = makeRng(1)) { const net = makeNet({ rng }); return { net, f: net.mlp([1, hidden, 1], { act: 'tanh' }) }; }
const askNet = ({ net, f, base }, u) => { const X = Float64Array.from(u, (v) => WIDE * (2 * v - 1)), out = new Float64Array(u.length); net.inChunks(u.length, 1024, (a, b) => { const z = f(net.rows(X, 1, a, b)).data; for (let i = a; i < b; i++) out[i] = z[i - a] + base; }); return out; };
function network(R, { hidden, speed }, rng, start) {
  const s = buildNet(hidden, rng.fork('net')), n = R.u.length, X = Float64Array.from(R.u, (v) => WIDE * (2 * v - 1));
  s.base = R.t.reduce((a, b) => a + b, 0) / n;
  const t = Float64Array.from(R.t, (v) => v - s.base), go = makeOptimiser('adam', { rate: speed }, s.net.size), now = (v) => { if (v) s.net.theta.set(v); return s; };
  if (start?.length === s.net.size) s.net.theta.set(start);      // weights from outside, for comparing with others
  return {
    steps: 1, w: s.net.theta,
    round() { s.net.start(); const loss = s.net.scale(s.net.mse(s.f(s.net.rows(X, 1, 0, n)), s.net.input(t, [n, 1])), 0.5); s.net.backward(loss); go(s.net.theta, s.net.grad); },
    train: () => meanSquare(askNet(s, R.u), R.t),
    held: () => meanSquare(askNet(s, R.hu), R.ht),
    curve: (v) => { if (!v) return askNet(s, R.grid); const keep = Float64Array.from(s.net.theta), c = askNet(now(v), R.grid); now(keep); return c; },
    keep: (v) => ({ kind: 'network', w: Float64Array.from(now(v).net.theta), b: s.base, hidden, low: R.low, high: R.high }),
  };
}

/**
 * The gradient flow dw/dt = −(Hw − c) from w = 0, H = ZᵀZ/n, c = Zᵀt/n, solved along the eigenvectors of H: (1 − e^(−st))/s in place of 1/s.
 * Ridge with the strength λ has 1/(s + λ) there.
 */
function solved({ A, t, n, p }) {
  const H = gram(A, n, p), c = tMatVec(A, t, n, p);
  for (let k = 0; k < H.length; k++) H[k] /= n;
  for (let j = 0; j < p; j++) c[j] /= n;
  const { values, vectors } = eigSym(H, p), part = new Float64Array(p), s = values.map((v) => Math.max(0, v));
  for (let k = 0; k < p; k++) part[k] = dot(vectors.subarray(k * p, k * p + p), c);
  const sum = (weight) => { const w = new Float64Array(p); for (let k = 0; k < p; k++) axpy(part[k] * weight(s[k]), vectors.subarray(k * p, k * p + p), w); return w; };
  return { H, c, s, flow: (time) => sum((v) => (v * time < 1e-9 ? time : -Math.expm1(-v * time) / v)), ridge: (lam) => sum((v) => 1 / (v + lam)) };
}

/* ── the pictures ── */
function painter(R, L, E, { way, rate, T, real }) {
  const x = (u) => R.low + u * (R.high - R.low), line = (c) => Array.from(R.grid, (u, i) => [x(u), c[i]]);
  const c = new Float64Array(R.n);
  for (const i of R.held) c[i] = 1;
  const truth = R.truth ? [{ points: line(R.truth), tone: 'good', label: 'the truth' }] : [];
  let pair = null;
  if (E) {
    const end = E.flow(T), best = (from, to) => { let b = from; for (let j = from; j < to; j++) if (Math.abs(end[j]) > Math.abs(end[b])) b = j; return b; };
    if (L.p > 1) pair = L.p > 8 ? [best(0, 4), best(4, Math.min(12, L.p))] : [0, L.p - 1];
  }
  const spot = (w) => [w[pair[0]], w[pair[1]]], path = [], known = E ? E.s.filter((v) => v > 1e-9 * E.s[0]) : null;
  let box = null;
  const times = Array.from({ length: 61 }, (_, k) => T * (k / 60) ** 4);
  return {
    line,
    rows: () => ({ title: 'Rows and curve', points: { x: R.x, y: R.y, c }, axes: { x: 'x', y: 'y' } }),
    curves: (...list) => [...truth, ...list],
    shares(time, rounds) {
      const k = known.length, x1 = Float64Array.from({ length: k }, (_, i) => i + 1), steps = rounds !== null;
      return {
        title: 'Share learned', x: x1, axes: { x: 'direction, from steep to flat', y: 'share' },
        lines: [
          ...(steps ? [{ label: 'the steps so far', y: Float64Array.from(known, (s) => 1 - (1 - rate * s) ** rounds), tone: 'a' }] : []),
          { label: 'the flow at this time', y: Float64Array.from(known, (s) => -Math.expm1(-s * time)), tone: 'main' },
          { label: 'ridge with λ = 1/t', y: Float64Array.from(known, (s) => (time > 0 ? (s * time) / (1 + s * time) : 0)), tone: 'c', dash: true },
        ],
      };
    },
    flow(w, whole, aside) {                              // aside: the kept weights, beside the path of the steps
      if (!pair) return undefined;
      const [a, b] = pair, now = spot(w), walk = times.map((t) => spot(E.flow(t))), rope = times.map((t) => spot(t > 0 ? E.ridge(1 / t) : new Float64Array(L.p)));
      if (!box) {
        const corners = [...walk, ...rope, ...(real ? [[real[a], real[b]]] : [])], r = fitTo([corners], { air: 0.18 });
        box = { x: [r.x0, r.x1], y: [r.y0, r.y1] };
      }
      const inside = ([u, v]) => [Math.min(box.x[1], Math.max(box.x[0], u)), Math.min(box.y[1], Math.max(box.y[0], v))], g = E.flow(1e12), { H } = E, p = L.p;
      if (!aside) path.push(inside(now));
      const paths = [{ points: walk, tone: 'quiet', label: 'gradient flow', dash: true }, { points: rope, tone: 'c', label: 'ridge, λ from strong to weak', dash: true }, { points: path.slice(), tone: 'main', label: way === 'flow' ? 'the flow so far' : 'the steps' }];
      if (real) paths.push({ points: [[real[a], real[b]], [real[a] + 1e-4 * (box.x[1] - box.x[0]), real[b]]], tone: 'good', label: 'true weights' });
      return {
        ...(whole ? { title: 'Two weights', ...box, axes: { x: `weight of wave ${a + 1}`, y: `weight of wave ${b + 1}` }, arrows: flowOf((u, v) => { const q = u - g[a], r = v - g[b]; return [-(H[a * p + a] * q + H[a * p + b] * r), -(H[b * p + a] * q + H[b * p + b] * r)]; }, box) } : {}),
        at: inside(now), paths,
      };
    },
  };
}
// what the curve looks like in waves: the true weights, by a sum over many places
function trueWeights(shape, p) {
  const m = 4000, u = places(m), f = SHAPES[shape] ?? SHAPES.wave, w = new Float64Array(p);
  for (let i = 0; i < m; i++) { const v = f(u[i]); for (let j = 0; j < p; j++) w[j] += (v * Math.SQRT2 * Math.cos((j + 1) * Math.PI * u[i]) * (j + 1)) / m; }
  return w;
}
const clean = (o) => { for (const k in o) if (o[k] === undefined) delete o[k]; return o; };

/* ── learning with one eye on the rows held back ── */
function* learn(input, R) {
  const { params, way, rng, look, n: given } = input, { rounds, patience, gain, rate, beyond } = params, net = way === 'network';
  const L = net ? network(R, params, rng, input.data?.start) : waves(R, params, way, rng), E = look && !net ? solved(L) : null, held = R.ht.length;
  const unit = net ? 0 : rate * L.steps, paint = look ? painter(R, L, E, { way, rate, T: unit * rounds, real: given ? null : trueWeights(params.shape, L.p ?? 0) }) : null, shown = look ? thin(rounds, 130) : null;
  const heavy = R.n * (net ? params.hidden * 3 : L.p) > 8000;
  const error = (curve) => (R.truth ? meanSquare(curve, R.truth) + R.sigma ** 2 : null);
  const measure = () => ({ loss: L.train(), held: L.held() });
  let now = measure(), best = now.held, at = 0, kept = Float64Array.from(L.w), waited = 0, waits = 0;
  const first = now.loss;
  const state = (stopped) => {
    const last = Float64Array.from(L.w), out = L.keep(kept);
    L.w.set(last);
    return { ...out, round: at, ...(stopped ? { stopped } : {}), heldBest: best, ...extra };
  };
  const extra = {};
  const values = (m, curve = null) => { const e = curve && error(curve); return { loss: m.loss, held: m.held, ...(e === null || curve === null ? {} : { newRows: e }), waited }; };
  const views = (round, curve, whole = false, more = [], aside = false) => clean({
    plane: { ...(whole ? paint.rows() : {}), lines: paint.curves(...more, { points: paint.line(curve), tone: 'main', label: 'the model' }) },
    series: net ? undefined : paint.shares(unit * round, way === 'descent' ? round : null),
    flow: net ? undefined : paint.flow(L.w, whole, aside),
  });
  const curve0 = L.curve();
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `${R.learn.length} rows to learn from, ${held} are held back. ${net ? `${L.w.length} weights, all small and random` : L.p === 1 ? '1 weight, at 0' : `${L.p} weights, all 0`}: the held-out error is ${say(best)}.`, eq: 'objective', put: { n: R.learn.length, p: L.w.length }, values: values(now, curve0), views: views(0, curve0, true) }
    : { phase: 'start', step: 0, of: rounds, values: values(now) }) return state(null);

  let round = 0, ended = false, lost = false, stopped = null;
  const safe = new Float64Array(L.w.length);
  const advance = () => { round++; safe.set(L.w); L.round(); const m = measure(); if (!(m.loss < 1e4 * (first + 1e-9)) || !Number.isFinite(m.held)) { lost = true; L.w.set(safe); round--; } else now = m; };
  while (round < rounds && !ended) {
    advance();
    if (lost) break;
    const fresh = now.held < best - gain;
    if (fresh) { best = now.held; at = round; kept.set(L.w); waited = 0; } else waited++;
    const over = waited >= patience;
    if (look ? shown(round) || over : heavy || over || round % 50 === 0) {
      const curve = look ? L.curve() : null;
      if (look && waited) waits++;
      ended = yield look
        ? { phase: fresh ? 'learn' : 'wait', step: round, of: rounds, eq: fresh ? (net ? 'adam' : way === 'batch' ? 'batch' : 'step') : 'patience', values: values(now, curve), views: views(round, curve),
          put: fresh ? (net ? { eta: params.speed } : { eta: rate, k: round }) : { k: round, 'k^*': at, P: patience },
          say: fresh ? `Round ${say(round)}: training error ${say(now.loss)}, error on the ${held} held-out rows ${say(now.held)}. The best so far, these weights are kept.` : `Round ${say(round)}: held-out error ${say(now.held)}, the best was ${say(best)} in round ${say(at)}. ${waited} of ${patience} ${patience === 1 ? 'round' : 'rounds'} waited.` }
        : { phase: fresh ? 'learn' : 'wait', step: round, of: rounds, values: values(now) };
    }
    if (over) { stopped = round; break; }
  }
  const was = Float64Array.from(L.w), kindOfStop = lost ? 'lost' : stopped ? 'patience' : 'rounds';
  L.w.set(kept);
  const good = measure(), goodCurve = L.curve(), goodError = error(goodCurve);
  Object.assign(extra, { trainBest: good.loss, ...(goodError === null ? {} : { newRowsBest: goodError }) });
  if (ended) return state(stopped);
  if (look && stopped) {
    ended = yield { phase: 'back', step: stopped, of: rounds, eq: 'patience', put: { k: stopped, 'k^*': at, P: patience }, values: values(now, L.curve(was)), say: `${patience === 1 ? 'One round' : `${patience} rounds`} without a new best. Training stops, and the weights of round ${say(at)} come back: held-out error ${say(best)}.`, views: views(at, goodCurve, false, [], true) };
    if (ended) return state(stopped);
  }
  /* what would have come: the same training goes on from where it stood, only to compare */
  if (beyond && stopped && !lost) {
    L.w.set(was); waited = 0;
    const from = { points: null, tone: 'c', label: `kept, round ${say(at)}`, dash: true };
    if (look) from.points = paint.line(goodCurve);
    const later = look ? thin(Math.max(1, rounds - stopped), 60) : null;
    while (round < rounds && !ended && !lost) {
      advance();
      if (lost) break;
      if (look ? later(round - stopped) : heavy || round % 50 === 0 || round === rounds) {
        const curve = look ? L.curve() : null;
        ended = yield look
          ? { phase: 'beyond', step: round, of: rounds, eq: net ? 'adam' : way === 'batch' ? 'batch' : 'step', put: net ? { eta: params.speed } : { eta: rate, k: round }, values: values(now, curve), say: `If it had gone on, round ${say(round)}: training error ${say(now.loss)}, held-out error ${say(now.held)}. The kept weights had ${say(best)}.`, views: views(round, curve, false, [from]) }
          : { phase: 'beyond', step: round, of: rounds, values: values(now) };
      }
    }
    const e = error(L.curve());
    Object.assign(extra, { trainEnd: now.loss, heldEnd: now.held, ...(e === null ? {} : { newRowsEnd: e }) });
  }
  const end = { ...extra }, text = lost && !stopped ? `The steps are too long, the error grows without end. The weights of round ${say(at)} are kept, held-out error ${say(best)}.`
    : end.newRowsEnd !== undefined ? `Error on new rows, kept weights of round ${say(at)}: ${say(end.newRowsBest)}. Last weights, round ${say(round)}: ${say(end.newRowsEnd)}. The noise alone is ${say(R.sigma ** 2)}.`
      : end.heldEnd !== undefined ? `Held-out error, kept weights of round ${say(at)}: ${say(best)}. Last weights, round ${say(round)}: ${say(end.heldEnd)}.`
        : `The best held-out error is ${say(best)}, in round ${say(at)}. These weights are kept. ${stopped ? `Training stopped in round ${say(stopped)}.` : `The rounds ended before ${patience} had passed without a new best.`}`;
  waited = 0; L.w.set(kept);                             // the last frame shows what comes back: picture, sentence and numbers of the kept weights
  yield look
    ? { phase: 'done', step: rounds, of: rounds, eq: 'patience', put: { 'k^*': at, P: patience }, values: values(good, goodCurve), say: text, views: views(at, goodCurve, false, [], true) }
    : { phase: 'done', step: rounds, of: rounds, values: values(good) };
  return { ...state(stopped), end: kindOfStop };
}

/* ── the flow beside ridge ── */
function* compare(input, R) {
  const { params, rng, look, n: given } = input, L = waves(R, params, 'flow', rng), E = solved(L), of = 80, low = -2, T = Math.max(10, params.horizon), high = Math.log10(T);
  const paint = look ? painter(R, L, E, { way: 'flow', rate: 0, T, real: given ? null : trueWeights(params.shape, L.p) }) : null;
  const error = (curve) => (R.truth ? meanSquare(curve, R.truth) + R.sigma ** 2 : null), table = { time: [], flowHeld: [], ridgeHeld: [], gap: [], ...(R.truth ? { flowNew: [], ridgeNew: [] } : {}) };
  let best = Infinity, kept = new Float64Array(L.p), at = 0, ridgeBest = Infinity, ridgeAt = 0;
  const pack = () => ({ ...L.keep(kept), stop: at, heldBest: Number.isFinite(best) ? best : L.held(kept), ...table });
  const zero = L.curve(kept);
  if (yield look
    ? { phase: 'start', step: 0, of, say: `${R.learn.length} rows to learn from, ${R.ht.length} are held back. At time 0 ${L.p === 1 ? 'the one weight is' : `all ${L.p} weights are`} 0 and the curve is flat at ${say(L.base)}.`, eq: 'objective', put: { n: R.learn.length, p: L.p }, values: { loss: L.train(kept), held: L.held(kept), gap: 0 }, views: clean({ plane: { ...paint.rows(), lines: paint.curves({ points: paint.line(zero), tone: 'main', label: 'the flow' }) }, series: paint.shares(0, null), flow: paint.flow(kept, true) }) }
    : { phase: 'start', step: 0, of, values: { loss: L.train(kept), held: L.held(kept), gap: 0 } }) return pack();
  let most = 0;
  let ending = {}, good = {};                            // the last time, and the kept one
  for (let k = 1; k <= of; k++) {
    const t = 10 ** (low + ((high - low) * (k - 1)) / (of - 1)), w = E.flow(t), r = E.ridge(1 / t), cw = L.curve(w), cr = L.curve(r), held = L.held(w), other = L.held(r), gap = Math.sqrt(meanSquare(cw, cr));
    table.time.push(t); table.flowHeld.push(held); table.ridgeHeld.push(other); table.gap.push(gap);
    if (R.truth) { table.flowNew.push(error(cw)); table.ridgeNew.push(error(cr)); }
    if (held < best) { best = held; at = t; kept = w; }
    if (other < ridgeBest) { ridgeBest = other; ridgeAt = 1 / t; }
    most = Math.max(most, gap); ending = { loss: L.train(w), held, gap };
    if (kept === w) good = ending;
    if (yield look
      ? { phase: 'compare', step: k, of, eq: k % 2 ? 'shares' : 'both', put: k % 2 ? { t: say(t), lambda: say(1 / t) } : { t: say(t) }, values: ending,
        say: `Time ${say(t)}: held-out error ${say(held)}. Ridge with λ = 1/${say(t)} = ${say(1 / t)} has ${say(other)}. The two curves are ${say(gap)} apart.`,
        views: clean({ plane: { lines: paint.curves({ points: paint.line(cw), tone: 'main', label: 'the flow' }, { points: paint.line(cr), tone: 'c', label: 'ridge, λ = 1/t', dash: true }) }, series: paint.shares(t, null), flow: paint.flow(w, false) }) }
      : { phase: 'compare', step: k, of, values: ending }) return pack();
  }
  yield look
    ? { phase: 'done', step: of, of, eq: 'both', put: { t: say(at) }, values: good, say: `Held-out error, kept at time ${say(at)}: ${say(best)}. Last, at time ${say(T)}: ${say(ending.held)}. Best ridge: ${say(ridgeBest)}, λ = ${say(ridgeAt)}. Widest gap of the curves: ${say(most)}.`,
      views: clean({ plane: { lines: paint.curves({ points: paint.line(L.curve(kept)), tone: 'main', label: 'the flow' }, { points: paint.line(L.curve(E.ridge(ridgeAt))), tone: 'c', label: 'best ridge', dash: true }) }, series: paint.shares(at, null), flow: paint.flow(kept, false, true) }) }
    : { phase: 'done', step: of, of, values: good };
  return pack();
}

const unitOf = (s, X, n) => Float64Array.from({ length: n }, (_, i) => (X[i] - s.low) / (s.high - s.low));

export default {
  slug: 'early-stopping',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'shape', label: 'True curve', kind: 'choice', choices: [['wave', 'A wave'], ['step', 'A soft step'], ['bump', 'A bump']], def: 'wave', say: 'Where the rows come from. The model never sees this curve, only rows around it.' },
    { id: 'rows', label: 'Rows', sign: 'n', kind: 'whole', min: 12, max: 400, step: 1, def: 60, say: 'All rows, those held back among them.' },
    { id: 'every', label: 'Hold back one row in', kind: 'whole', min: 2, max: 10, step: 1, def: 3, say: 'These rows are never learned from. They only say when to stop.' },
    { id: 'noise', label: 'Noise on y', sign: '\\sigma', kind: 'number', min: 0, max: 1.5, step: 0.05, def: 0.4, say: 'How far the rows lie from the true curve.' },
    { id: 'waves', label: 'Waves', sign: 'p', kind: 'whole', min: 1, max: 60, step: 1, def: 40, ways: ['descent', 'batch', 'flow'], say: 'How many columns the model has. Each one is a cosine with half a turn more than the one before.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.01, max: 3, step: 0.01, def: 0.3, log: true, ways: ['descent', 'batch'], say: 'How far each step goes downhill. Rate times steps is the time of the flow.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 1, max: 64, step: 1, def: 4, ways: ['batch'], say: 'Small batches make the curves shake, so patience matters more.' },
    { id: 'hidden', label: 'Hidden units', sign: 'H', kind: 'whole', min: 2, max: 60, step: 1, def: 40, ways: ['network'], say: 'Units in the one hidden layer of the network.' },
    { id: 'speed', label: 'Learning rate of Adam', sign: '\\eta', kind: 'number', min: 0.001, max: 0.1, step: 0.001, def: 0.02, log: true, ways: ['network'], say: 'How far Adam moves each weight in a round.' },
    { id: 'rounds', label: 'Most rounds', sign: 'K', kind: 'whole', min: 50, max: 5000, step: 50, def: 2000, ways: ['descent', 'batch', 'network'], say: 'Training ends here even if nobody stops it.' },
    { id: 'patience', label: 'Patience', sign: 'P', kind: 'whole', min: 1, max: 500, step: 1, def: 50, ways: ['descent', 'batch', 'network'], say: 'How many rounds without a new best are allowed before training stops.' },
    { id: 'gain', label: 'Least gain that counts', kind: 'number', min: 0, max: 0.05, step: 0.001, def: 0, ways: ['descent', 'batch', 'network'], say: 'A new best must be better than the old one by more than this.' },
    { id: 'beyond', label: 'Show what would have come', kind: 'switch', def: true, ways: ['descent', 'batch', 'network'], say: 'After the stop the training goes on to the last round, only to compare.' },
    { id: 'horizon', label: 'Last time of the flow', sign: 't', kind: 'number', min: 10, max: 100000, step: 10, def: 2000, log: true, ways: ['flow'], say: 'How long the flow is watched. Ridge gets weaker all the while, with λ = 1/t.' },
  ],
  ways: [
    { id: 'descent', label: 'Gradient descent', say: 'All rows decide each step, so both curves are smooth.' },
    { id: 'batch', label: 'Small batches', say: 'A few rows decide each step. The held-out error shakes, and patience has to bridge it.' },
    { id: 'network', label: 'A small neural network', say: 'One hidden layer, trained with Adam. Here early stopping is used most.' },
    { id: 'flow', label: 'The flow beside ridge', say: 'The differential equation solved exactly, and at each time t ridge regression with λ = 1/t.' },
  ],
  where: ['browser', 'server'],
  cost({ n: given, params: q, way, look }) {
    const n = given || q.rows, p = q.waves, views = look ? 250 * (GRID * p * 4 + 400 * p * 3) + 130 * p * p * 120 : 0;
    if (way === 'flow') return { ops: 81 * (6 * p * p + 8 * (n + 2 * GRID) * p + 4000) + 12 * p ** 3 + 2 * n * p * p + 30 * (n + GRID) * p + views + 1e6, bytes: 8 * (3 * n * p + GRID * p + 6 * p * p + 4000) + 2e6 + (look ? 2e7 : 0) };
    const one = way === 'network' ? 2 * n * (q.hidden * 30 + 60) + q.hidden * 60 + 60000 : 6 * n * p + (way === 'batch' ? 8 * n * p + (n / q.size) * p * 6 + 60 * n : 0) + 3000;
    return { ops: q.rounds * one + 60 * (n + GRID) * p + views + 2e6, bytes: 8 * (4 * n * p + GRID * p + 8 * p * p + (way === 'network' ? n * q.hidden * 20 + q.hidden * 40 : 0)) + 4e6 + (look ? 3e7 : 0) };
  },
  grads: ({ params, way, rng }) => {
    const R = rowsOf({ n: 0, params: { ...params, rows: 24 }, rng });
    if (way === 'network') { const s = buildNet(6, rng), X = Float64Array.from(R.u, (v) => WIDE * (2 * v - 1)); return [asFunction('half the mean square error of the network', s.net, () => s.net.scale(s.net.mse(s.f(s.net.rows(X, 1, 0, R.u.length)), s.net.input(R.t, [R.u.length, 1])), 0.5))]; }
    const p = 9, A = wavesAt(R.u, p);
    return [{ name: 'half the mean square error', start: Float64Array.from({ length: p }, () => rng.normal()), f: (w, g) => lossAt(A, R.t, R.u.length, p, w, g) }];
  },
  * train(input) { const R = rowsOf(input); return yield* (input.way === 'flow' ? compare(input, R) : learn(input, R)); },
  /** The curve with the weights that were kept. X has one column. */
  predict(s, X, n) {
    const u = unitOf(s, X, n);
    if (s.kind === 'network') { const net = buildNet(s.hidden); net.net.theta.set(s.w); net.base = s.b; return askNet(net, u); }
    const p = s.w.length, out = matVec(wavesAt(u, p), s.w, n, p);
    for (let i = 0; i < n; i++) out[i] += s.b;
    return out;
  },
  save: ({ w, ...rest }) => ({ w: Array.from(w), ...rest }),
  load: ({ w, ...rest }) => ({ w: Float64Array.from(w), ...rest }),
};
