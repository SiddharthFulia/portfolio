// What the three recurrent nets share: how rows become input, one step of a cell, a passage with its loss, predicting, saving.
// A row is one moment. The rows are read in their order, and the state goes from row to row.
import { say } from '../../core/fit.js';
import { asFunction, makeNet } from '../../core/nn/index.js';
import { spread } from '../../core/data.js';
import { qr } from '../../core/linalg.js';
import { makeRng } from '../../core/rng.js';

/** The gates of each cell: [name, place in the numbers that the tape keeps, how many numbers it keeps for a unit, where they hang]. */
export const GATES = {
  rnn: [],
  gru: [['reset', 0, 3, 'h'], ['update', 1, 3, 'h'], ['new', 2, 3, 'h']],
  lstm: [['input', 0, 3, 'c'], ['forget', 1, 3, 'c'], ['new', 2, 3, 'c'], ['output', 0, 2, 'h']],
};
export const PIECES = { rnn: 1, gru: 3, lstm: 4 };

/** A share for a sentence: 37%. What is left after many steps can be far too small to be read as a number. */
export const percent = (share) => (share > 0 && share < 1e-4 ? 'less than 0.01%' : `${say(100 * share)}%`);

/* ── Rows → input ── */
/** What a row means: class columns become one number for each class, number columns get mean 0 and deviation 1. Plain data. */
export function readerOf(meta, X, n, d) {
  const sizes = Array.from({ length: d }, (_, j) => { const c = meta?.[j]; return c?.kind === 'class' && c.classes?.length ? c.classes.length : 0; });
  const { mean, scale } = spread(X, n, d);
  return { sizes, mean: Array.from(mean), scale: Array.from(scale), wide: sizes.reduce((a, s) => a + (s || 1), 0), signs: d === 1 && sizes[0] > 0 };
}
const place = (v, size) => Math.min(size - 1, Math.max(0, Math.round(v) || 0));
/** The input tensor of B rows: rowOf(b) is the row number of place b. */
function inputOf(s, X, rowOf, B) {
  const { net, core, reader: r, d } = s;
  if (r.signs) {                                         // one sign: x·W is one row of W, nothing has to be multiplied
    const ids = s.ids?.length === B ? s.ids : (s.ids = new Int32Array(B));
    for (let b = 0; b < B; b++) ids[b] = place(X[rowOf(b)], r.sizes[0]);
    return net.embed(core.W, ids, [B]);
  }
  const x = net.take(null, false, null, null, null, 2, B, r.wide), o = x.data;
  o.fill(0);
  for (let b = 0, at = 0; b < B; b++) {
    const p = rowOf(b) * d;
    for (let j = 0; j < d; j++) { const k = r.sizes[j]; if (k) { o[at + place(X[p + j], k)] = 1; at += k; } else o[at++] = (X[p + j] - r.mean[j]) / r.scale[j]; }
  }
  return net.affine(x, core.W);
}

/* ── One step of each cell. e = x·W ── */
const MOVE = {
  // h′ = tanh(x·W + h·U + b)
  rnn: ({ net, core }, e, s) => ({ h: net.tanh(net.add(net.affine(s.h, core.U, core.b), e)) }),
  // reset, update and new from x·W + b and h·U + bh
  gru: ({ net, core }, e, s) => ({ h: net.gruCell(net.add(e, core.b), net.affine(s.h, core.U, core.bh), s.h) }),
  // input, forget, new and output from x·W + h·U + b
  lstm: ({ net, core }, e, s) => { const z = net.add(net.affine(s.h, core.U, core.b), e), c = net.lstmCell(z, s.c); return { h: net.lstmOut(z, c), c }; },
};
export const move = (s, e, state) => MOVE[s.cell](s, e, state);
/** One step for B rows of X. */
export const readRow = (s, X, rowOf, B, state) => move(s, inputOf(s, X, rowOf, B), state);

/**
 * A net. shape: { cell, units, d, classes, reader, base, unit, remember, stretch }. remember: first bias of the gate that keeps (GRU, LSTM).
 * stretch: the first U of the plain cell turns the state and makes it this much longer or shorter; 0 takes random numbers in ±1/√H.
 */
export function build(shape, rng = makeRng(1)) {
  const { cell, units: H, classes, reader, remember = null, stretch = 0 } = shape, net = makeNet({ rng });
  const core = net[cell](reader.wide, H, cell === 'lstm' ? { remember: remember ?? 1 } : undefined), out = net.dense(H, classes || 1);
  if (cell === 'gru' && remember !== null) core.b.data.fill(remember, H, 2 * H);
  if (cell === 'rnn' && stretch > 0) { const r = rng.fork('turn'), { Q } = qr(Float64Array.from({ length: H * H }, () => r.normal()), H, H); core.U.data.set(Q.map((v) => stretch * v)); }
  return { ...shape, net, core, out };
}
/** The number of weights of a net. */
export const countOf = (cell, H, wide, outs) => PIECES[cell] * H * (wide + H + (cell === 'gru' ? 2 : 1)) + (H + 1) * outs;

/* ── State between passages ── */
export const emptyState = (s, B) => ({ h: new Float64Array(B * s.units), ...(s.cell === 'lstm' ? { c: new Float64Array(B * s.units) } : {}) });
export const open = (s, kept, B) => ({ h: s.net.input(kept.h, [B, s.units]), ...(kept.c ? { c: s.net.input(kept.c, [B, s.units]) } : {}) });
const close = (state) => ({ h: Float64Array.from(state.h.data), ...(state.c ? { c: Float64Array.from(state.c.data) } : {}) });

/** The loss of T steps in B streams on the tape: the mean of −log p(true class), or half the squared error. rowOf(b, t) → row. */
export function passage(s, { X, t: truth, rowOf, T, B, kept }) {
  const { net, out, classes } = s, list = [], want = s.want?.length === T * B ? s.want : (s.want = new Float64Array(T * B));
  let state = open(s, kept, B);
  for (let t = 0; t < T; t++) {
    state = readRow(s, X, (b) => rowOf(b, t), B, state);
    for (let b = 0; b < B; b++) want[t * B + b] = truth[rowOf(b, t)];
    list.push(state.h);
  }
  const all = list.length === 1 ? list[0] : net.reshape(net.stack(list), [T * B, s.units]), z = out(all), y = net.input(want, [T * B, 1]);
  return { loss: classes ? net.crossEntropy(z, y) : net.scale(net.mse(z, y), 0.5), z, want, close: () => close(state) };
}

/* ── A clock: the only column counts the time, so the net has to learn from the values before ── */
export function isClock(meta, X, y, n, d, classes) {
  if (d !== 1 || classes || n < 4 || (meta?.[0]?.kind === 'class')) return false;
  const step = (X[n - 1] - X[0]) / (n - 1);
  if (!(Math.abs(step) > 0)) return false;
  for (let i = 1; i < n; i++) if (Math.abs(X[i] - X[i - 1] - step) > 0.15 * Math.abs(step)) return false;
  return true;
}
/** Does y of every row stand in X of the next one? Then the net can go on alone: its answer is its next input. */
export function feedsItself(meta, target, X, y, n, d, classes) {
  if (d !== 1 || n < 3 || (meta?.[0]?.kind === 'class') !== classes > 0) return false;
  if (classes && meta[0].classes.join('\n') !== (target?.classes ?? []).join('\n')) return false;
  for (let i = 1; i < n; i++) if (X[i] !== y[i - 1]) return false;
  return true;
}
/** With a clock: input is the last change, the answer is the next one, both with mean 0 and deviation 1. */
export function changesOf(y, n) {
  const c = new Float64Array(n);
  for (let i = 1; i < n; i++) c[i] = y[i] - y[i - 1];
  const { mean, scale } = spread(c.subarray(1), n - 1, 1), x = new Float64Array(n), t = new Float64Array(n);
  for (let i = 1; i < n; i++) { t[i] = (c[i] - mean[0]) / scale[0]; if (i > 1) x[i] = t[i - 1]; }
  return { x, t, mean: mean[0], scale: scale[0] };
}

/* ── Predicting ── */
const PART = 256;                                        // steps before the tape is rewound
/** Reads rows one after the other and calls hear(i, z): z are the raw outputs. kept: the state to begin with. Gives the last state. */
function walk(s, X, n, hear, kept = emptyState(s, 1)) {
  const { net, out } = s;
  for (let a = 0; a < n; a += PART) {
    net.start({ train: false });
    let state = open(s, kept, 1);
    for (let i = a; i < Math.min(n, a + PART); i++) { state = readRow(s, X, () => i, 1, state); hear(i, out(state.h).data); }
    kept = close(state);
  }
  return kept;
}
function shares(z, k, out, at, warmth = 1) {
  let top = -Infinity, sum = 0;
  for (let c = 0; c < k; c++) if (z[c] > top) top = z[c];
  for (let c = 0; c < k; c++) sum += (out[at + c] = Math.exp((z[c] - top) / warmth));
  for (let c = 0; c < k; c++) out[at + c] /= sum;
}
export const best = (x, at, k) => { let c = 0; for (let j = 1; j < k; j++) if (x[at + j] > x[at + c]) c = j; return c; };

/** n × classes shares, or n numbers. */
export function answer(s, X, n) {
  if (s.clock) return forecast(s, X, n);
  const k = s.classes || 1, out = new Float64Array(n * k);
  walk(s, X, n, s.classes ? (i, z) => shares(z, k, out, i * k) : (i, z) => { out[i] = s.base + s.unit * z[0]; });
  return out;
}
export function predict(s, X, n) {
  const P = answer(s, X, n), k = s.classes;
  return k ? Float64Array.from({ length: n }, (_, i) => best(P, i * k, k)) : P;
}

/** With a clock: one step ahead for the times it has seen, and after them the net feeds on its own answers. */
function forecast(s, X, n) {
  const { from, step, values: y } = s.clock, m = y.length, out = new Float64Array(n), places = Array.from({ length: n }, (_, i) => Math.round((X[i] - from) / step));
  const most = Math.min(m + 20000, Math.max(m - 1, ...places)), all = new Float64Array(most + 1), x = Float64Array.of(0);
  let kept = emptyState(s, 1);
  all[0] = s.clock.middle;                               // nothing stands before the first value
  for (let i = 1; i <= most; i++) {
    const last = i - 1 < m ? y[i - 1] : all[i - 1], old = i < 2 ? last - s.base : i - 2 < m ? y[i - 2] : all[i - 2];
    x[0] = (last - old - s.base) / s.unit;
    kept = walk(s, x, 1, (_, z) => { all[i] = last + s.base + s.unit * z[0]; }, kept);
  }
  for (let i = 0; i < n; i++) out[i] = all[Math.min(most, Math.max(0, places[i]))];
  return out;
}

/** Lets the net go on alone for `count` steps after the rows of `begin`. warmth 0 takes the likeliest class, else it draws with rng. */
export function goOn(s, begin, count, { rng = null, warmth = 1, known = 0 } = {}) {
  const k = s.classes || 1, made = new Float64Array(count), z = new Float64Array(k), share = new Float64Array(k);
  let kept = walk(s, begin, begin.length, (i, v) => z.set(v.subarray(0, k)));
  for (let i = 0; i < count; i++) {
    if (s.classes) { shares(z, k, share, 0, Math.max(warmth, 1e-3)); made[i] = rng && warmth > 0 ? rng.weighted(share) : best(share, 0, k); } else made[i] = s.base + s.unit * z[0];
    if (i + 1 < count) kept = walk(s, made.subarray(i, i + 1), 1, (_, v) => z.set(v.subarray(0, k)), kept);
  }
  return known ? made.subarray(known) : made;
}

/* ── Saving ── */
const KEYS = ['cell', 'units', 'd', 'classes', 'reader', 'base', 'unit', 'loops', 'names', 'usual', 'signs'];
export const save = (s) => ({ ...Object.fromEntries(KEYS.filter((k) => s[k] !== null).map((k) => [k, s[k]])), ...(s.clock ? { clock: { ...s.clock, values: Array.from(s.clock.values) } } : {}), theta: s.net.save().theta });
export function load(json) {
  const s = build({ ...Object.fromEntries(KEYS.map((k) => [k, json[k] ?? null])), clock: json.clock ? { ...json.clock, values: Float64Array.from(json.clock.values) } : null });
  s.net.load({ theta: json.theta });
  return s;
}

/* ── For the test: the loss of a whole sequence as a function of all weights ── */
export function gradsOf(cell) {
  return ({ X, y, n, d, classes, data, params, rng }) => {
    const reader = readerOf(data?.columns, X, n, d), { mean, scale } = classes ? { mean: [0], scale: [1] } : spread(y, n, 1);
    const s = build({ cell, units: 5, d, classes, reader, base: mean[0], unit: scale[0], remember: params.remember, stretch: params.stretch }, rng), t = classes ? y : Float64Array.from(y, (v) => (v - mean[0]) / scale[0]);
    return [asFunction(`loss of ${n} steps, all weights`, s.net, () => passage(s, { X, t, rowOf: (b, i) => i, T: n, B: 1, kept: emptyState(s, 1) }).loss)];
  };
}
