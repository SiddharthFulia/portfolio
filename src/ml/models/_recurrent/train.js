// Training a recurrent net: passages of some steps, backpropagation through time inside each, and the state handed on to the next one.
import { counts, spread } from '../../core/data.js';
import { say, thin } from '../../core/fit.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { norm } from '../../core/nn/index.js';
import { PIECES, build, changesOf, countOf, emptyState, feedsItself, isClock, passage, percent, readerOf } from './net.js';
import { painter } from './paint.js';

const PLAIN = { sizes: [0], mean: [0], scale: [1], wide: 1, signs: false };

/** What is learned from these rows: the numbers X and t of the passages, and everything a net has to know about them. */
export function lessonOf({ X, y, n, d, classes, names, data }) {
  if (isClock(data?.columns, X, y, n, d, classes)) {
    const { x, t, mean, scale } = changesOf(y, n);
    return { X: x, t, n, shape: { d: 1, classes: 0, reader: PLAIN, base: mean, unit: scale, loops: false, names: null, signs: null, usual: null, clock: { from: X[0], step: (X[n - 1] - X[0]) / (n - 1), values: Float64Array.from(y), middle: spread(y, n, 1).mean[0] } } };
  }
  const reader = readerOf(data?.columns, X, n, d), loops = feedsItself(data?.columns, data?.target, X, y, n, d, classes), signs = reader.signs ? Array.from(data.columns[0].classes) : null;
  if (classes) {
    const c = counts(y, n, classes), top = c.indexOf(Math.max(...c));
    return { X, t: y, n, shape: { d, classes, reader, base: 0, unit: 1, loops, names: Array.from(names), signs, usual: c[top] > 0.6 * n && c[top] < n ? top : null, clock: null } };
  }
  const { mean, scale } = spread(y, n, 1);
  return { X, t: Float64Array.from(y, (v) => (v - mean[0]) / scale[0]), n, shape: { d, classes: 0, reader, base: mean[0], unit: scale[0], loops, names: null, signs, usual: null, clock: null } };
}

export const rateOf = (params, way) => (way === 'adam' ? params.pace : params.rate);
export const optimiserOf = (s, params, way) => makeOptimiser(way === 'adam' ? 'adam' : 'gd', { rate: rateOf(params, way) }, s.net.size);

/** How the rows are laid out: B streams of S rows each, read side by side in passages of at most T steps. */
export const layout = (n, { back, size }) => { const T = Math.min(back, n), B = Math.max(1, Math.min(size, Math.floor(n / T))); return { T, B, S: Math.floor(n / B) }; };

/** Passage after passage: look() gives the loss and the gradient of the next one, step() changes the weights. go, begin: an optimiser and a state that go on from before. */
export function learnerOf(s, { X, t, n }, params, way, { go = optimiserOf(s, params, way), begin = null } = {}) {
  const { T, B, S } = layout(n, params), usual = rateOf(params, way);
  let at = 0, kept = begin ?? emptyState(s, B), now = null, k = 0;
  return {
    T, B, S,
    look() {
      if (at >= S) { at = 0; kept = emptyState(s, B); }
      const from = at, rows = Math.min(T, S - from);
      s.net.start();
      const p = passage(s, { X, t, rowOf: (b, i) => b * S + from + i, T: rows, B, kept });
      s.net.backward(p.loss);
      now = { next: p.close(), rows, from };
      let hit = 0, asked = 0;
      if (s.classes) { const z = p.z.data, K = s.classes; for (let i = 0; i < p.want.length; i++) { const w = p.want[i]; if (w === s.usual) continue; asked++; let c = 0; for (let j = 1; j < K; j++) if (z[i * K + j] > z[i * K + c]) c = j; if (c === w) hit++; } }
      return { loss: p.loss.item(), length: norm(s.net.grad), hit, asked, rows: rows * B };
    },
    get state() { return kept; },
    step(rate = params.fall ? schedules.cosine(k, params.steps, usual) : usual) {
      if (way !== 'free') s.net.clip(params.clip);
      kept = now.next; at = now.from + now.rows;
      go(s.net.theta, s.net.grad, rate);
      k++;
      return rate;
    },
  };
}

/** The training of one cell. tell: how the page of this cell speaks about one step, see the model.js of each. */
export function trainer(cell, tell) {
  return function* train(input) {
    const { params, way, rng, look, data } = input, { steps } = params, lesson = lessonOf(input), others = look && params.beside ? ['rnn', 'gru', 'lstm'].filter((c) => c !== cell) : [];
    const netOf = (c, chance) => build({ cell: c, units: params.units, ...lesson.shape, remember: c === cell ? params.remember : null, stretch: c === cell ? params.stretch : 0 }, chance);
    const s = netOf(cell, rng.fork('weights'));
    if (data?.begin) s.net.load({ theta: data.begin });  // first weights from outside: the references begin where PyTorch begins
    const all = [{ cell, s, main: true }, ...others.map((c) => ({ cell: c, s: netOf(c, rng.fork(`beside/${c}`)) }))].map((a) => ({ ...a, learner: learnerOf(a.s, lesson, params, way), loss: null, race: [], lost: false }));
    const [own] = all, paint = look ? painter(all, input, lesson, rng.fork('picture')) : null, keep = look ? thin(steps, 72) : null, middle = Math.max(2, Math.round(steps / 3));
    const before = new Float64Array(s.net.size), start = Float64Array.from(s.net.theta), eq = way === 'adam' ? 'adam' : 'step';
    let slope = 0, steep = 0, right = s.classes ? 1 / s.classes : 0, first = 0, work = 0, cut = 0;
    const valuesOf = () => ({ loss: own.loss, slope, ...(s.classes ? { right } : {}) });
    const note = (a, l) => { a.loss = a.loss === null ? l.loss : 0.9 * a.loss + 0.1 * l.loss; if (look) a.race.push(a.loss); };

    for (const a of all) { a.now = a.learner.look(); a.loss = a.now.loss; a.race.push(a.loss); }
    first = own.loss; slope = steep = own.now.length;
    if (yield look
      ? { phase: 'start', step: 0, of: steps, values: valuesOf(), views: paint.all(0, true), ...paint.begin(own, s.net.size) }
      : { phase: 'start', step: 0, of: steps, values: valuesOf() }) return s;

    for (let k = 1; k <= steps; k++) {
      const close = look && (k === 1 || k === middle);
      if (k > 1) for (const a of all) if (!a.lost) { a.now = a.learner.look(); note(a, a.now); }
      const l = own.now;
      slope = l.length;
      if (l.asked && k > 1) right = 0.9 * right + (0.1 * l.hit) / l.asked;
      if (l.length > params.clip) cut++;
      if (close) for (const frame of paint.closeUp(tell, l)) if (yield { step: k - 1, of: steps, values: valuesOf(), ...frame }) return s;
      before.set(s.net.theta);
      let rate = 0;
      for (const a of all) if (!a.lost) { const r = a.learner.step(); if (a.main) rate = r; else if (!(a.now.loss < 1e4 * (first + 1)) || !Number.isFinite(norm(a.s.net.theta))) a.lost = true; }
      const wild = !(l.loss < 1e4 * (first + 1)) || !Number.isFinite(l.length);          // the weights before this update were bad already
      if (wild || !Number.isFinite(norm(s.net.theta))) {
        s.net.theta.set(wild ? start : before);
        if (wild) { own.loss = first; slope = steep; }   // loss and slope belong to the weights that are kept
        const done = wild ? k - 1 : k;
        yield look
          ? { phase: 'done', step: k, of: steps, say: `The steps are too long: after ${done} update${done === 1 ? '' : 's'} the loss explodes. The ${wild ? 'first weights' : 'weights before the last update'} are kept. Take a smaller learning rate, or a shorter longest gradient.`, eq, put: { eta: say(rate) }, values: valuesOf(), views: paint.all(k, true) }
          : { phase: 'done', step: k, of: steps, values: valuesOf() };
        return s;
      }
      work += l.rows * s.net.size;
      if (!look) { if (k === steps || work > 2e7 || k % Math.ceil(steps / 100) === 0) { work = 0; if (yield { phase: k === steps ? 'done' : 'step', step: k, of: steps, values: valuesOf() }) return s; } continue; }
      if (k < steps && !close && !keep(k)) continue;
      const shorter = way !== 'free' && l.length > params.clip;
      if (yield { phase: 'step', step: k, of: steps, values: valuesOf(), views: paint.all(k, k === steps), eq: shorter ? 'clip' : eq, put: shorter ? { '\\lVert g \\rVert': say(l.length), c: params.clip } : { eta: say(rate) },
        say: `Update ${k}: the gradient is ${say(l.length)} long${shorter ? ` and is cut to ${say(params.clip)}` : ''}. The loss is ${say(own.loss)}.${s.classes ? ` ${percent(right)} of the ${s.usual === null ? '' : 'asked '}answers are right.` : ''}` }) return s;
    }
    if (!look) return s;
    for (const frame of paint.closeUp(tell, null)) if (yield { step: steps, of: steps, values: valuesOf(), ...frame }) return s;
    for (const frame of paint.alone()) if (yield { step: steps, of: steps, values: valuesOf(), ...frame }) return s;
    yield { phase: 'done', step: steps, of: steps, values: valuesOf(), eq: s.classes ? 'loss' : 'square', put: { L: say(own.loss) }, say: paint.end(first, cut), views: paint.rest() };
    return s;
  };
}

/* ── What a run costs ── */
/** Nanoseconds for one row, there and back. */
export const perRow = (cell, H, inputs, outs) => 3.5 * PIECES[cell] * H * (H + inputs) + 4 * H * outs + 90 * PIECES[cell] * H + 400 + 30 * outs;
export function costOf(cell) {
  return ({ n, d, classes = 0, params, look }) => {
    const { units: H, steps } = params, { T, B } = layout(n, params), wide = Math.max(d, d === 1 ? Math.max(4, classes) : d), outs = classes || 1, count = countOf(cell, H, wide, outs);
    const gates = PIECES[cell], one = perRow(cell, H, d === 1 && classes ? 2 : wide, outs);
    const three = look && params.beside ? 9 / gates : 1, pictures = look ? 60 * (5e6 + 2500 * H * (H + 20) * gates) : 0, read = n * (one + 1500);
    return {
      ops: 0.36 * (steps * (T * B * one * three + T * 4000 * three + 25 * count * three) + read) + pictures + 1e7,
      bytes: 8 * (6 * count * three + 2 * n) + T * 8 * (B * (gates * H * 7 + 6 * wide + 8 * outs + 20 * H) + 600) * three + 3e6 + (look ? 2.5e7 + 40 * 200 * 8 * gates * H * 8 : 0) + 2048 * 8 * gates * H,
    };
  };
}
