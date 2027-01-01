// A neural network (multilayer perceptron) for classes or for numbers.
// Layers: z = a·W + b, then a = φ(z). Training: forward, loss, backward, step, with four ways to step.
import { apply, spread } from '../../core/data.js';
import { fieldOf, fitTo, readable, say, sayPair, someRows, thin } from '../../core/fit.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet, norm } from '../../core/nn/index.js';

const PART = 1024;                                       // rows that go through the net at the same time
const DRAWN = 32;                                        // units of a layer that are sent to the picture
const count = (k, word) => `${readable(k)} ${word}${k === 1 ? '' : 's'}`;
const fits = (...says) => says.find((text) => text.length <= 160) ?? says.at(-1);      // the longest sentence that there is room for, longest first
const STEPS = { descent: 'gd', batch: 'gd', momentum: 'momentum', adam: 'adam' };

/** The net with its first weights. base and unit bring a number to predict to one scale; for classes they are 0 and 1. */
function build({ d, classes, sizes, act, mean, scale, base = 0, unit = 1 }, rng = makeRng(1)) {
  const net = makeNet({ rng });
  return { d, classes, sizes, act, mean, scale, base, unit, net, f: net.mlp(sizes, { act }) };
}
const sizesOf = (d, classes, { depth, width }) => [d, ...Array.from({ length: depth }, () => width), classes || 1];
const countOf = (sizes) => sizes.slice(1).reduce((sum, s, i) => sum + (sizes[i] + 1) * s, 0);
/** Only the weights start at random, the fixed numbers start at 0. */
const begins = (sizes) => { const fixed = sizes.slice(1).reduce((a, b) => a + b, 0); return `The net starts with ${count(countOf(sizes) - fixed, 'random weight')} and ${count(fixed, 'fixed number')} at 0.`; };
const opsOf = (sizes) => 4 * countOf(sizes) + 60 * sizes.reduce((a, b) => a + b, 0);   // nanoseconds for one row, there and back

/** The mean loss of the rows order[from … to): −log of the share of the right class, or half the squared error. */
function lossOf({ net, f, d, classes }, Z, t, order, from, to) {
  const out = f(net.batch(Z, d, order, from, to)), truth = net.batch(t, 1, order, from, to);
  return classes ? net.crossEntropy(out, truth) : net.scale(net.mse(out, truth), 0.5);
}

/** Adds the gradient of the mean over `all` rows to net.grad, part after part. first: start from zero. Gives the loss. */
function* gradient(s, Z, t, order, from, to, all = to - from, first = true) {
  let loss = 0;
  for (let a = from; a < to; a += PART) {
    const b = Math.min(to, a + PART);
    s.net.start({ keep: !first || a > from });
    const part = s.net.scale(lossOf(s, Z, t, order, a, b), (b - a) / all);
    s.net.backward(part);
    loss += part.item();
    yield b - a;
  }
  return loss;
}

/** Loss and share of right classes on some rows, without learning. */
function measure(s, Z, t, rows) {
  let loss = 0, right = 0;
  s.net.inChunks(rows.length, 512, (a, b) => {
    loss += lossOf(s, Z, t, rows, a, b).item() * (b - a);
    right += hits(s, t, rows, a, b);
  });
  return { loss: loss / rows.length, right: right / rows.length };
}
/** How many of the rows that just went through the net got their true class. */
function hits({ f, classes: k }, t, rows, from, to) {
  if (!k) return 0;
  const out = f.acts.at(-1).data;
  let right = 0;
  for (let i = from; i < to; i++) if (best(out, (i - from) * k, k) === t[rows[i]]) right++;
  return right;
}
const best = (x, at, k) => { let c = 0; for (let j = 1; j < k; j++) if (x[at + j] > x[at + c]) c = j; return c; };

/** Shares of the classes, or the predicted numbers, for rows as they came. */
function answer(s, X, n) {
  const { net, f, d, classes, mean, scale, base, unit } = s, k = classes || 1, out = new Float64Array(n * k), row = new Float64Array(PART * d);
  net.inChunks(n, PART, (a, b) => {
    for (let i = a * d, q = 0; i < b * d; i++, q++) row[q] = (X[i] - mean[q % d]) / scale[q % d];
    const z = f(net.rows(row, d, 0, b - a));
    out.set((classes ? net.softmax(z) : net.scale(z, unit, base)).data, a * k);
  });
  return out;
}
function predict(s, X, n) {
  const P = answer(s, X, n), k = s.classes;
  return k ? Float64Array.from({ length: n }, (_, i) => best(P, i * k, k)) : P;
}

/* ── The pictures ── */
function painter(s, { X, y, n, d, columns, target, names, show, data }) {
  const { classes, net, f, sizes } = s, flat = d === 1, rows = someRows(n, 1200), [i, j] = telling(X, d, rows, show);
  const x = Float64Array.from(rows, (r) => X[r * d + i]), up = Float64Array.from(rows, (r) => (flat ? y[r] : X[r * d + j])), colour = Float64Array.from(rows, (r) => y[r]);
  const box = fitTo({ x, y: up }, { air: flat ? 0.12 : 0.06 }), axes = { x: columns[i], y: flat ? (classes ? 'class' : target) : columns[j] };
  const short = (text) => (text.length > 16 ? `${text.slice(0, 15)}…` : text);
  const cut = (from, rowsOf, colsOf) => {                // the first units of a matrix
    const r = Math.min(DRAWN, rowsOf), c = Math.min(DRAWN, colsOf), values = new Float32Array(r * c);
    for (let a = 0; a < r; a++) for (let b = 0; b < c; b++) values[a * c + b] = from[a * colsOf + b];
    return { rows: r, cols: c, values };
  };
  const label = (l) => (l === 0 ? 'inputs' : l === sizes.length - 1 ? 'outputs' : sizes.length === 3 ? 'hidden' : `hidden ${l}`);
  const layers = (acts) => sizes.map((size, l) => ({ label: label(l), size, ...(acts[l] ? { act: Float32Array.from(acts[l].subarray(0, DRAWN)) } : {}) }));
  const weights = (kind) => f.layers.map(({ W }, l) => ({ from: l, to: l + 1, ...cut(W[kind], sizes[l], sizes[l + 1]) }));
  return {
    plane(whole) {
      const view = whole ? { points: classes || !flat ? { x, y: up, [classes ? 'c' : 'v']: colour } : { x, y: up }, axes } : {};
      if (flat && !classes) {
        const at = Float64Array.from({ length: 121 }, (_, q) => box.x0 + (q / 120) * (box.x1 - box.x0)), guess = answer(s, at, 121);
        return { ...view, lines: [{ points: Array.from(at, (v, q) => [v, guess[q]]), tone: 'main', label: 'the net' }], marks: null };
      }
      let P = null;                                      // the shares are worked out once and used for the class and for how sure it is
      const field = fieldOf((Q, m) => { P = answer(s, Q, m); return classes ? Float64Array.from({ length: m }, (_, q) => best(P, q * classes, classes)) : P; }, box, 56, flat ? 12 : 42,
        { d, show: flat ? [0, 0] : [i, j], base: s.mean, classes: classes > 0, proba: classes ? () => P : null, k: classes });
      return { ...view, field, marks: null };
    },
    /** One row through the net and back: what it makes in every layer, and what the loss says about it. */
    inside(Z, t, row) {
      net.start();
      const loss = lossOf(s, Z, t, [row], 0, 1);
      net.backward(loss);
      const out = f.acts.at(-1), shares = classes ? net.softmax(net.stop(out)).data.slice() : null, acts = f.acts.map((a) => a.data.slice());
      if (shares) acts[acts.length - 1] = shares;
      return { loss: loss.item(), acts, shares, deltas: [null, ...f.sums.map((z) => z.grad.slice())], z: f.sums[0].data[0], a: f.acts[1].data[0], out: out.data[0],
        mark: { x: X[row * d + i], y: flat ? y[row] : X[row * d + j], label: 'this row', tone: 'main' },
        text: data?.picture ? `A picture of ${data.picture.join(' × ')} points` : `A row with ${[i, ...(flat || i === j ? [] : [j])].map((c) => `${short(columns[c])} ${say(X[row * d + c])}`).join(' and ')}`, truth: y[row] };
    },
    net: (acts, pass, lit) => ({ layers: layers(acts ?? []), weights: weights(pass === 'backward' ? 'grad' : 'data'), pass, lit }),
    slopes: (share = 1) => ({ title: 'Length of the gradient in each layer', items: f.layers.map(({ W }, l) => ({ label: f.layers.length === 1 ? 'weights' : `into ${label(l + 1)}`, value: share * norm(W.grad), tone: l === f.layers.length - 1 ? 'b' : 'a' })) }),
    /** The weight of the first layer with the steepest slope: what a step does to it is told with its numbers. */
    steepest() {
      const { W } = f.layers[0], cols = sizes[1];
      let k = 0;
      for (let q = 1; q < W.size; q++) if (Math.abs(W.grad[q]) > Math.abs(W.grad[k])) k = q;
      return { slope: W.grad[k], old: W.data[k], now: () => W.data[k], from: short(columns[Math.floor(k / cols)]), unit: (k % cols) + 1 };
    },
    name: (c) => short(names[c]),
  };
}
/** The two columns of the picture. One that is the same in every row shows nothing: the column with the most spread takes its place. */
function telling(X, d, rows, [i, j]) {
  const wide = (c) => { let sum = 0, two = 0; for (const r of rows) { const v = X[r * d + c] - X[rows[0] * d + c]; sum += v; two += v * v; } return two - (sum * sum) / rows.length; };
  if (d < 3 || (wide(i) > 0 && wide(j) > 0)) return [i, j];
  const all = Array.from({ length: d }, (_, c) => [c, wide(c)]).filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const a = wide(i) > 0 ? i : all.find((c) => c !== j) ?? i;
  return [a, wide(j) > 0 ? j : all.find((c) => c !== a) ?? j];
}

/* ── Training ── */
function* train(input) {
  const { X, y, n, d, classes, params, way, rng, look } = input, { rounds, decay, beta } = params;
  const { mean, scale } = spread(X, n, d), aim = classes ? { mean: [0], scale: [1] } : spread(y, n, 1), base = aim.mean[0], unit = aim.scale[0];
  const sizes = sizesOf(d, classes, params), s = build({ d, classes, sizes, act: params.act, mean, scale, base, unit }, rng.fork('weights'));
  const Z = apply(X, n, d, s), t = classes ? y : Float64Array.from(y, (v) => (v - base) / unit);
  const { net } = s, all = way === 'descent', size = all ? n : Math.min(n, params.size), many = Math.ceil(n / size), total = rounds * many;
  const rate = way === 'adam' ? params.pace : params.rate, go = makeOptimiser(STEPS[way], { rate, decay, momentum: beta }, net.size);
  const order = Int32Array.from({ length: n }, (_, i) => i), some = someRows(n, look ? 4000 : 2000), chance = rng.fork('order'), before = new Float64Array(net.size);
  const paint = look ? painter(s, input) : null, keep = look ? thin(rounds, 100) : null, middle = Math.round(rounds / 2);
  let now = measure(s, Z, t, some), slope = 0, work = 0, step = 0, used = rate;
  const early = Int32Array.from(someRows(n, 512));
  for (const done of gradient(s, Z, t, early, 0, early.length)) work += done * net.size;
  slope = norm(net.grad);                                // how long the gradient is before the first step
  const first = now.loss, bar = limitOf(first), valuesOf = () => (classes ? { loss: now.loss, right: now.right, slope } : { loss: now.loss, slope });
  const right = (which = 'rows') => (classes ? ` ${say(100 * now.right)} % of the ${which} are right.` : '');
  const last = n % size, steps = many === 1 ? `one step with ${n === 1 ? 'the only row' : `all ${readable(n)} rows`}` : `${readable(many)} steps with ${count(size, 'row')} each${last ? `, ${readable(last)} in the last` : ''}`;
  const eta = way === 'descent' ? '\\eta' : '\\eta_t';
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `${begins(sizes)} The mean loss is ${say(now.loss)}.${right()}`, eq: 'layer', put: { l: 1 }, values: valuesOf(), views: { plane: paint.plane(true), net: paint.net(null, null, 0), 'bars:slopes': paint.slopes() } }
    : { phase: 'start', step: 0, of: rounds, values: valuesOf() }) return s;

  for (let round = 1; round <= rounds; round++) {
    const close = look && (round <= 3 || round === middle), old = now.loss;
    let stop = false, blown = false;
    before.set(net.theta);
    if (!all) chance.shuffle(order);
    for (let from = 0; from < n && !stop && !blown; from += size) {
      const to = Math.min(n, from + size), one = close && from === 0 ? paint.inside(Z, t, order[0]) : null, walk = gradient(s, Z, t, order, from, to);
      let part = walk.next();
      for (; !part.done; part = walk.next()) {
        work += part.value * net.size;
        if (!look && work > 3e7) { work = 0; if (yield { phase: 'step', step: round - 1, of: rounds, values: valuesOf() }) { stop = true; break; } }
      }
      if (stop) break;                                   // half a gradient is no gradient: this step is left out
      slope = norm(net.grad);
      if (!(part.value < bar)) { blown = true; break; }
      if (one) for (const frame of closeUp(one, part.value, to - from)) if (yield { step: round - 1, of: rounds, values: valuesOf(), ...frame }) { stop = true; break; }
      if (stop) break;
      const weight = one ? paint.steepest() : null;
      used = params.fall && !all ? schedules.cosine(step, total, rate) : rate;
      go(net.theta, net.grad, used);
      step++;
      if (weight?.slope && (yield { phase: 'step', step: round - 1, of: rounds, say: moved(weight, way), eq: EQ[way], put: { [eta]: say(used) }, values: valuesOf(), views: { net: paint.net(null, null, 1) } })) stop = true;
    }
    if (stop) return s;
    const slopes = look ? paint.slopes() : null;
    now = measure(s, Z, t, some);
    if (blown || !(now.loss < bar) || !Number.isFinite(norm(net.theta))) {
      net.theta.set(before);
      for (const done of gradient(s, Z, t, early, 0, early.length)) work += done * net.size;
      slope = norm(net.grad);
      now = measure(s, Z, t, some);
      yield look
        ? { phase: 'done', step: round, of: rounds, say: `${BLOWN} The last good weights are kept. Take a smaller learning rate.`, eq: EQ[way], put: { [eta]: say(used) }, values: valuesOf(), views: { plane: paint.plane(false), net: paint.net(null, null, null), 'bars:slopes': paint.slopes() } }
        : { phase: 'done', step: round, of: rounds, values: valuesOf() };
      return s;
    }
    const over = round === rounds, phase = over ? 'done' : 'step';
    if (!look) { if (over || round % Math.ceil(rounds / 100) === 0) { work = 0; if (yield { phase, step: round, of: rounds, values: valuesOf() }) return s; } continue; }
    if (!close && !over && !keep(round)) continue;
    const views = { plane: paint.plane(false), net: paint.net(null, null, null), 'bars:slopes': slopes };
    if (yield over
      ? { phase, step: round, of: rounds, say: `After ${count(round, 'round')} and ${count(step, 'step')} the mean loss is ${say(now.loss)}, from ${say(first)} at the start.${right('training rows')}`, eq: classes ? 'cross' : 'square', put: { [LOSS]: say(now.loss) }, values: valuesOf(), views }
      : { phase, step: round, of: rounds, say: `Round ${round}: ${steps}. The mean loss ${sayPair(old, now.loss)}.${right()}`, eq: EQ[way], put: { [eta]: say(used) }, values: valuesOf(), views }) return s;
  }
  return s;

  // The three frames in front of a step: one row goes forward, costs something, and sends its error back.
  function* closeUp(one, loss, m) {
    const top = classes ? best(one.shares, 0, classes) : 0, share = classes ? one.shares[one.truth] : 0, L = sizes.length - 1;
    const goes = `${one.text} is scaled and goes in.`, sums = ` Unit 1 adds up ${say(one.z)} and bends it to ${say(one.a)}.`, tail = m === 1 ? '' : ` The mean over ${readable(m)} rows is ${say(loss)}.`;
    const says = classes ? ` The net says ${paint.name(top)} with ${say(100 * one.shares[top])} %, true is ${paint.name(one.truth)}.` : ` The net says ${say(one.out * unit + base)}, true is ${say(one.truth)}.`;
    yield { phase: 'forward', say: fits(goes + sums + says, goes + says),
      eq: 'layer', put: { l: 1, 'z_1': say(one.z), 'a_1': say(one.a) }, views: { net: paint.net(one.acts, 'forward', L), plane: { marks: [one.mark] } } };
    yield { phase: 'loss', say: classes ? `The true class got a share of ${share > 0.9999 ? 'more than 0.9999' : say(share, share > 0.99 ? 4 : 3)}. Minus its logarithm is the cost: ${say(one.loss)}.${tail}` : `The error is ${say(one.out - (one.truth - base) / unit)} in units of the spread. Half its square is the cost: ${say(one.loss)}.${tail}`,
      eq: classes ? 'cross' : 'square', put: classes ? { [SHARE]: say(share), [LOSS]: say(loss) } : { 'z_i - t_i': say(one.out - (one.truth - base) / unit), [LOSS]: say(loss) }, views: { net: paint.net(one.acts, 'forward', L) } };
    const ends = paint.slopes().items, error = one.deltas[L][classes ? one.truth : 0];
    const back = `${classes && share > 1e-4 && share < 0.99 ? `Share minus truth is ${say(share)} − 1 = ${say(error)}. This error` : `The error ${say(error)}`} goes back layer by layer.`;
    yield { phase: 'backward', say: fits(`${back} The slopes have the length ${say(ends.at(-1).value)} in the last layer, ${say(ends[0].value)} in the first.`, back),
      eq: 'delta', put: { l: L, delta: say(error) }, views: { net: paint.net(one.deltas, 'backward', 1), 'bars:slopes': paint.slopes() } };
  }
}
/** What one step did to one weight, and why. */
function moved({ slope, old, now, from, unit }, way) {
  const text = sayPair(old, now()), against = (now() - old) * slope < 0;
  const lead = text.startsWith('stays') ? 'It' : against ? 'So it' : way === 'momentum' || way === 'adam' ? 'Earlier steps still carry it: it' : 'The pull towards 0 is stronger: it';
  const has = `The weight from ${from} (scaled) to unit ${unit} has the slope ${say(slope)}`, then = text.startsWith('hardly') ? `This step hardly moves it, it is ${say(now())}` : `${lead} ${text}`;
  return fits(`${has}: a larger weight would ${slope > 0 ? 'raise' : 'lower'} the loss. ${then}.`, `${has}. ${then}.`);
}
const limitOf = (loss) => 1e4 * (loss + 1), BLOWN = 'The steps are too long: the loss explodes instead of falling.';
const LOSS = '\\mathcal L', SHARE = 'p_{i,\\,y_i}';      // signs as page.js writes them, so that they light up in the formula
const EQ = { descent: 'step', batch: 'batch', momentum: 'momentum', adam: 'adam' };

/* ── Training in pieces: every call brings some rows, and none of them is kept ── */
const fresh = ({ params, way, passes, names, columns, target, show }, net) => ({ params, way, passes, rate: way === 'adam' ? params.pace : params.rate, steps: 0, rows: 0, loss: 0, right: 0, slope: 0, bar: Infinity,
  go: makeOptimiser(STEPS[way], { rate: params.rate, decay: params.decay, momentum: params.beta }, net.size), paint: null, words: { names, columns, target, show }, Z: new Float64Array(0), t: null, order: null });
/** The rows of a call on the scale of the net, in arrays that are used again. */
function bring({ d, classes, mean, scale, base, unit, learn: l }, { X, y, n }) {
  if (l.order === null || l.order.length < n) { l.Z = new Float64Array(n * d); l.t = new Float64Array(n); l.order = new Int32Array(n); }
  for (let i = 0, p = 0; i < n; i++) { for (let j = 0; j < d; j++, p++) l.Z[p] = (X[p] - mean[j]) / scale[j]; l.t[i] = classes ? y[i] : (y[i] - base) / unit; l.order[i] = i; }
  return l;
}
const pieces = {
  passes: ({ way }) => (way === 'descent' ? [1, 300, 60] : [1, 50, 5]),
  mix: ({ way }) => way !== 'descent',
  rows({ d, classes, params }) {                         // as many as take about 0.15 s, so that a run can be stopped
    const sizes = sizesOf(d, classes, params);
    return [1, Math.max(params.size, Math.min(8192, Math.floor(1.5e8 / opsOf(sizes))))];
  },
  begin(context) {
    const { d, classes, stats, params, rng } = context, { mean: base, scale: unit } = classes ? { mean: 0, scale: 1 } : stats.target;
    const s = build({ d, classes, sizes: sizesOf(d, classes, params), act: params.act, mean: Float64Array.from(stats.mean), scale: Float64Array.from(stats.scale), base, unit }, rng.fork('weights'));
    return { ...s, learn: fresh(context, s.net) };
  },
  first(s, { look, sample }) {
    if (!look) return null;
    const halfway = s.net.grad.slice();                            // after a pause some gradients are added up already
    if (sample) {
      s.learn.paint = painter(s, { ...s.learn.words, ...sample, d: s.d });
      const { Z, t } = bring(s, sample), some = Int32Array.from(someRows(sample.n, 512));
      s.net.start();
      s.net.backward(lossOf(s, Z, t, some, 0, some.length));       // only for the picture
    }
    const paint = s.learn.paint ?? painter(s, { ...s.learn.words, X: new Float64Array(s.d), y: new Float64Array(1), n: 1, d: s.d });
    const out = { phase: 'start', say: `${begins(s.sizes)} Now the rows come in pieces.`, eq: 'layer', put: { l: 1 }, views: { ...(sample ? { plane: paint.plane(true) } : {}), net: paint.net(null, null, 0), 'bars:slopes': paint.slopes() } };
    s.net.grad.set(halfway);
    return out;
  },
  piece(s, { X, y, n }, c) {
    const { net, d, classes, learn: l } = s, { way, go, params } = l, all = way === 'descent', rateAt = (share) => (params.fall && !all ? schedules.cosine(c.step + share, c.steps, l.rate) : l.rate);
    const { Z, t, order } = bring(s, { X, y, n });
    const many = n ? Math.max(1, Math.round(n / (all ? PART : Math.min(PART, params.size)))) : 0;
    if (!all) { c.rng.shuffle(order.subarray(0, n)); l.rows = l.loss = l.right = 0; }
    for (let q = 0; q < many; q++) {
      const from = Math.floor((n * q) / many), to = Math.floor((n * (q + 1)) / many);
      net.start({ keep: all && l.rows > 0 });
      const cost = lossOf(s, Z, t, order, from, to);
      if (l.bar === Infinity) l.bar = limitOf(cost.item());
      if (!(cost.item() < l.bar)) throw Object.assign(new Error(`${BLOWN} Take a smaller learning rate.`), { code: 'numbers' });
      l.loss += cost.item() * (to - from); l.right += hits(s, t, order, from, to); l.rows += to - from;
      net.backward(all ? net.scale(cost, to - from) : cost);
      if (all) continue;                                 // the gradients of all pieces are added up first
      l.slope = norm(net.grad); l.steps++;
      go(net.theta, net.grad, rateAt(q / many));
    }
    const over = c.last && c.pass === c.passes - 1, { rows } = l, loss = rows ? l.loss / rows : 0, right = rows ? l.right / rows : 0, step = !all || c.last;
    if (all && c.last && rows) {
      for (let i = 0; i < net.size; i++) net.grad[i] /= rows;
      l.slope = norm(net.grad); l.steps++;
      go(net.theta, net.grad, l.rate);
      l.rows = l.loss = l.right = 0;
    }
    const share = all && !c.last && rows ? 1 / rows : 1;         // while the gradient is half added up, its mean so far
    if (all && !c.last) l.slope = share * norm(net.grad);
    if (rows) l.values = classes ? { loss, right, slope: l.slope } : { loss, slope: l.slope };
    const phase = over ? 'done' : step ? 'step' : 'backward';
    if (!c.look) return { phase, values: l.values };
    const whole = !l.paint && n > 0;
    if (whole) l.paint = painter(s, { ...l.words, X, y, n, d });
    const { paint } = l, pass = `Pass ${c.pass + 1} of ${c.passes}`, hit = classes && rows ? ` ${say(100 * right)} % were right.` : '', eq = step ? EQ[way] : 'delta';
    const text = over ? `After ${c.passes} ${c.passes === 1 ? 'pass' : 'passes'} and ${count(l.steps, 'step')} the last ${count(rows, 'row')} cost ${say(loss)} on average.${hit}`
      : all ? (step ? `${pass}: all ${count(rows, 'row')} together gave one step. They cost ${say(loss)} on average.${hit}` : `${pass}: ${count(rows, 'row')} ${rows === 1 ? 'has' : 'have'} sent back ${rows === 1 ? 'its error' : 'their errors'}. The step waits for the others.`)
        : `${pass}: ${many} ${many === 1 ? 'step' : 'steps'}. ${n === 1 ? 'Before learning from it, this row' : `Before learning from them, these ${readable(n)} rows`} cost ${say(loss)} on average.${hit}`;
    return { phase, values: l.values, say: text, eq, put: step ? { [way === 'descent' ? '\\eta' : '\\eta_t']: say(rateAt(many ? (many - 1) / many : 1)) } : {}, ...(paint ? { views: { plane: paint.plane(whole), net: paint.net(null, null, null), 'bars:slopes': paint.slopes(share) } } : {}) };
  },
  end: ({ learn, ...s }) => s,
  keep: (s) => { const { go, steps, rows, loss, right, slope, bar, values } = s.learn; return { ...plain(s), theta: s.net.theta, go: go.keep(), steps, rows, loss, right, slope, bar: Number.isFinite(bar) ? bar : null, values, grad: rows && s.learn.way === 'descent' ? s.net.grad : null }; },
  back({ go, steps, rows, loss, right, slope, bar, values, grad, ...json }, context) {
    const s = revive(json), learn = { ...fresh(context, s.net), steps, rows, loss, right, slope, bar: bar ?? Infinity, values };
    learn.go.back(go);
    if (grad) s.net.grad.set(grad);
    return { ...s, learn };
  },
};
const plain = ({ d, classes, sizes, act, mean, scale, base, unit, net }) => ({ d, classes, sizes, act, mean: Array.from(mean), scale: Array.from(scale), base, unit, theta: net.save().theta });
function revive(json) { const s = build({ ...json, mean: Float64Array.from(json.mean), scale: Float64Array.from(json.scale) }); s.net.load(json); return s; }

export default {
  slug: 'neural-network',
  task: 'classification',
  needs: { y: 'either', rows: [2, 200000], features: [1, 1024] },
  params: [
    { id: 'depth', label: 'Hidden layers', sign: 'L - 1', kind: 'whole', min: 1, max: 4, step: 1, def: 2, say: 'How often the net bends the plane before it decides.' },
    { id: 'width', label: 'Units in a layer', sign: 'n_l', kind: 'whole', min: 1, max: 128, step: 1, def: 12, say: 'More units can draw finer borders and need more rows.' },
    { id: 'act', label: 'Activation', sign: '\\varphi', kind: 'choice', choices: [['tanh', 'tanh'], ['relu', 'ReLU'], ['gelu', 'GELU'], ['sigmoid', 'sigmoid']], def: 'tanh', say: 'The bend in every unit. Without it all layers together are one straight line.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 3, step: 0.001, def: 0.1, log: true, ways: ['descent', 'batch', 'momentum'], say: 'How far each step goes.' },
    { id: 'pace', label: 'Learning rate of Adam', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.3, step: 0.0001, def: 0.01, log: true, ways: ['adam'], say: 'About how far each weight moves in one step.' },
    { id: 'beta', label: 'Momentum', sign: '\\beta', kind: 'number', min: 0, max: 0.99, step: 0.01, def: 0.9, ways: ['momentum'], say: 'How much of the last step goes on in this one.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 2000, step: 1, def: 150, say: 'How many times all rows are seen.' },
    { id: 'size', label: 'Rows in a batch', sign: '|B|', kind: 'whole', min: 1, max: 512, step: 1, def: 16, ways: ['batch', 'momentum', 'adam'], say: 'Few rows make quick steps that shake, many rows make calm ones.' },
    { id: 'fall', label: 'Let the rate fall', kind: 'switch', def: true, ways: ['batch', 'momentum', 'adam'], say: 'The steps become shorter along a cosine, so the shaking ends.' },
    { id: 'decay', label: 'Weight decay', sign: '\\lambda', kind: 'number', min: 0, max: 0.1, step: 0.0005, def: 0, say: 'Pulls all weights towards zero, which makes the borders smoother.' },
  ],
  ways: [
    { id: 'adam', label: 'Adam', say: 'Every weight gets a step length of its own.' },
    { id: 'momentum', label: 'Momentum', say: 'Small batches, and each step keeps part of the last one.' },
    { id: 'batch', label: 'Small batches', say: 'A few random rows decide each step.' },
    { id: 'descent', label: 'Gradient descent', say: 'All rows decide each step, so a round is one step.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, classes = 2, look }) {
    const sizes = sizesOf(d, classes, params), count = countOf(sizes), units = sizes.reduce((a, b) => a + b, 0), rows = way === 'descent' ? Math.min(n, PART) : Math.max(512, params.size), one = 0.62 * opsOf(sizes);
    const steps = params.rounds * (way === 'descent' ? 1 : Math.ceil(n / params.size)), seen = look ? 50 * 2352 * (count * 2 + units * 20) : 0;
    return { ops: params.rounds * n * one + steps * (4 * count + 4000) + Math.min(n, 512) * one + 6 * n * d + seen + 1e7, bytes: 8 * (n * (d + 2) + 8 * count + 10 * Math.max(rows, PART) * units) + 4 * n + 4e6 + (look ? 2e7 + 110 * 4 * 2 * sizes.length * 1024 : 0) };
  },
  grads({ X, y, n, d, classes, rng }) {
    const list = [];
    for (const act of ['tanh', 'gelu', 'sigmoid']) {
      const rows = Math.min(n, 40), { mean, scale } = spread(X, n, d), s = build({ d, classes, sizes: [d, 5, 4, classes || 1], act, mean, scale }, rng), Z = apply(X, rows, d, s);
      const t = classes ? y : Float64Array.from(y.subarray(0, rows), (v) => (v - y[0]) / (Math.abs(y[0]) + 1)), order = Int32Array.from({ length: rows }, (_, i) => i);
      list.push(asFunction(`mean loss of a net with ${act}`, s.net, () => lossOf(s, Z, t, order, 0, rows)));
    }
    return list;
  },
  train,
  predict,
  proba: answer,
  save: plain,
  load: revive,
  stream: pieces,
};
