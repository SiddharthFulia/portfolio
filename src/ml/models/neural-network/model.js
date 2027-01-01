// A neural network (multilayer perceptron) for classes or for numbers.
// Layers: z = a·W + b, then a = φ(z). Training: forward, loss, backward, step, with four ways to step.
import { apply, spread } from '../../core/data.js';
import { fieldOf, fitTo, say, sayPair, someRows, thin } from '../../core/fit.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet, norm } from '../../core/nn/index.js';

const PART = 1024;                                       // rows that go through the net at the same time
const DRAWN = 32;                                        // units of a layer that are sent to the picture
const STEPS = { descent: 'gd', batch: 'gd', momentum: 'momentum', adam: 'adam' };

/** The net with its first weights. base and unit bring a number to predict to one scale; for classes they are 0 and 1. */
function build({ d, classes, sizes, act, mean, scale, base = 0, unit = 1 }, rng = makeRng(1)) {
  const net = makeNet({ rng });
  return { d, classes, sizes, act, mean, scale, base, unit, net, f: net.mlp(sizes, { act }) };
}
const sizesOf = (d, classes, { depth, width }) => [d, ...Array.from({ length: depth }, () => width), classes || 1];
const countOf = (sizes) => sizes.slice(1).reduce((sum, s, i) => sum + (sizes[i] + 1) * s, 0);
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
function painter(s, { X, y, n, d, columns, target, names, show }) {
  const { classes, net, f, sizes } = s, flat = d === 1, [i, j] = show, rows = someRows(n, 1200);
  const x = Float64Array.from(rows, (r) => X[r * d + i]), up = Float64Array.from(rows, (r) => (flat ? y[r] : X[r * d + j])), colour = Float64Array.from(rows, (r) => y[r]);
  const box = fitTo({ x, y: up }, { air: flat ? 0.12 : 0.06 }), axes = { x: columns[i], y: flat ? (classes ? 'class' : target) : columns[j] };
  const short = (text) => (text.length > 16 ? `${text.slice(0, 15)}…` : text);
  const cut = (from, rowsOf, colsOf) => {                // the first units of a matrix
    const r = Math.min(DRAWN, rowsOf), c = Math.min(DRAWN, colsOf), values = new Float32Array(r * c);
    for (let a = 0; a < r; a++) for (let b = 0; b < c; b++) values[a * c + b] = from[a * colsOf + b];
    return { rows: r, cols: c, values };
  };
  const label = (l) => (l === 0 ? 'inputs' : l === sizes.length - 1 ? 'outputs' : sizes.length === 3 ? 'hidden layer' : `hidden layer ${l}`);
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
        { d, show: flat ? [0, 0] : show, base: s.mean, classes: classes > 0, proba: classes ? () => P : null, k: classes });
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
        text: [i, ...(flat || i === j ? [] : [j])].map((c) => `${short(columns[c])} ${say(X[row * d + c])}`).join(' and '), truth: y[row] };
    },
    net: (acts, pass, lit) => ({ layers: layers(acts ?? []), weights: weights(pass === 'backward' ? 'grad' : 'data'), pass, lit }),
    slopes: () => ({ title: 'Length of the gradient in each layer', items: f.layers.map(({ W }, l) => ({ label: f.layers.length === 1 ? 'weights' : `into ${label(l + 1)}`, value: norm(W.grad), tone: l === f.layers.length - 1 ? 'b' : 'a' })) }),
    name: (c) => short(names[c]),
  };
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
  let now = measure(s, Z, t, some), slope = 0, work = 0, step = 0;
  const first = now.loss, valuesOf = () => (classes ? { loss: now.loss, right: now.right, slope } : { loss: now.loss, slope });
  const right = () => (classes ? ` ${say(100 * now.right)} % of the rows are right.` : '');
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `${net.size} weights start at random numbers. The mean loss is ${say(now.loss)}.${right()}`, eq: 'layer', put: { l: 1 }, values: valuesOf(), views: { plane: paint.plane(true), net: paint.net(null, null, 0), 'bars:slopes': paint.slopes() } }
    : { phase: 'start', step: 0, of: rounds, values: valuesOf() }) return s;

  for (let round = 1; round <= rounds; round++) {
    const close = look && (round <= 3 || round === middle), old = now.loss;
    let stop = false;
    before.set(net.theta);
    if (!all) chance.shuffle(order);
    for (let from = 0; from < n && !stop; from += size) {
      const to = Math.min(n, from + size), one = close && from === 0 ? paint.inside(Z, t, order[0]) : null, walk = gradient(s, Z, t, order, from, to);
      let part = walk.next();
      for (; !part.done; part = walk.next()) {
        work += part.value * net.size;
        if (!look && work > 3e7) { work = 0; if (yield { phase: 'step', step: round - 1, of: rounds, values: valuesOf() }) { stop = true; break; } }
      }
      if (stop) break;                                   // half a gradient is no gradient: this step is left out
      slope = norm(net.grad);
      if (one) for (const frame of closeUp(one, part.value, to - from)) if (yield { step: round - 1, of: rounds, values: valuesOf(), ...frame }) { stop = true; break; }
      if (stop) break;
      go(net.theta, net.grad, params.fall && !all ? schedules.cosine(step, total, rate) : rate);
      step++;
    }
    if (stop) return s;
    const slopes = look ? paint.slopes() : null;
    now = measure(s, Z, t, some);
    if (!(now.loss < 1e4 * (first + 1)) || !Number.isFinite(norm(net.theta))) {
      net.theta.set(before);
      now = measure(s, Z, t, some);
      yield look
        ? { phase: 'done', step: round, of: rounds, say: 'The steps are too long: the loss explodes instead of falling. The last good weights are kept. Take a smaller learning rate.', eq: 'step', put: { eta: rate }, values: valuesOf(), views: { plane: paint.plane(false), net: paint.net(null, null, null) } }
        : { phase: 'done', step: round, of: rounds, values: valuesOf() };
      return s;
    }
    const over = round === rounds, phase = over ? 'done' : 'step';
    if (!look) { if (over || round % Math.ceil(rounds / 100) === 0) { work = 0; if (yield { phase, step: round, of: rounds, values: valuesOf() }) return s; } continue; }
    if (!close && !over && !keep(round)) continue;
    const views = { plane: paint.plane(false), net: paint.net(null, null, null), 'bars:slopes': slopes };
    if (yield over
      ? { phase, step: round, of: rounds, say: `After ${round} rounds and ${step} steps the mean loss is ${say(now.loss)}, from ${say(first)} at the start.${right()}`, eq: classes ? 'cross' : 'square', put: { L: say(now.loss) }, values: valuesOf(), views }
      : { phase, step: round, of: rounds, say: `Round ${round}: ${all ? `one step with all ${n} rows` : `${many} ${many === 1 ? 'step' : 'steps'} with ${size} rows each`}. The mean loss ${sayPair(old, now.loss)}.${right()}`, eq: EQ[way], put: { eta: say(params.fall && !all ? schedules.cosine(step, total, rate) : rate) }, values: valuesOf(), views }) return s;
  }
  return s;

  // The three frames in front of a step: one row goes forward, costs something, and sends its error back.
  function* closeUp(one, loss, m) {
    const top = classes ? best(one.shares, 0, classes) : 0, share = classes ? one.shares[one.truth] : 0, L = sizes.length - 1;
    yield { phase: 'forward', say: `A row with ${one.text} goes in. ${classes ? `The net says ${paint.name(top)} with ${say(100 * one.shares[top])} %, true is ${paint.name(one.truth)}.` : `The net says ${say(one.out * unit + base)}, true is ${say(one.truth)}.`}`,
      eq: 'layer', put: { l: 1, 'z_1': say(one.z), 'a_1': say(one.a) }, views: { net: paint.net(one.acts, 'forward', L), plane: { marks: [one.mark] } } };
    yield { phase: 'loss', say: classes ? `The true class got a share of ${share > 0.9999 ? 'more than 0.9999' : say(share, share > 0.99 ? 4 : 3)}. Minus its logarithm is the cost: ${say(one.loss)}. The mean over ${m} rows is ${say(loss)}.` : `The error is ${say(one.out - (one.truth - base) / unit)} in units of the spread. That costs ${say(one.loss)}. The mean over ${m} rows is ${say(loss)}.`,
      eq: classes ? 'cross' : 'square', put: classes ? { p: say(share), L: say(one.loss) } : { L: say(one.loss) }, views: { net: paint.net(one.acts, 'forward', L) } };
    const ends = paint.slopes().items;
    yield { phase: 'backward', say: `The error ${say(one.deltas[L][classes ? one.truth : 0])} goes back layer by layer. The gradient has the length ${say(ends.at(-1).value)} in the last layer${ends.length > 1 ? ` and ${say(ends[0].value)} in the first` : ''}.`,
      eq: 'delta', put: { l: L, delta: say(one.deltas[L][classes ? one.truth : 0]) }, views: { net: paint.net(one.deltas, 'backward', 1), 'bars:slopes': paint.slopes() } };
  }
}
const EQ = { descent: 'step', batch: 'batch', momentum: 'momentum', adam: 'adam' };

/* ── Training in pieces: every call brings some rows, and none of them is kept ── */
const fresh = ({ params, way, passes, names, columns, target, show }, net) => ({ params, way, passes, rate: way === 'adam' ? params.pace : params.rate, steps: 0, rows: 0, loss: 0, right: 0, slope: 0,
  go: makeOptimiser(STEPS[way], { rate: params.rate, decay: params.decay, momentum: params.beta }, net.size), paint: null, words: { names, columns, target, show }, Z: new Float64Array(0), t: null, order: null });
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
    if (sample) s.learn.paint = painter(s, { ...s.learn.words, ...sample, d: s.d });
    const paint = s.learn.paint ?? painter(s, { ...s.learn.words, X: new Float64Array(s.d), y: new Float64Array(1), n: 1, d: s.d });
    return { phase: 'start', say: `${s.net.size} weights start at random numbers. Now the rows come in pieces.`, eq: 'layer', put: { l: 1 }, views: { ...(sample ? { plane: paint.plane(true) } : {}), net: paint.net(null, null, 0), 'bars:slopes': paint.slopes() } };
  },
  piece(s, { X, y, n }, c) {
    const { net, d, classes, mean, scale, base, unit, learn: l } = s, { way, go, params } = l, all = way === 'descent', rateAt = (share) => (params.fall && !all ? schedules.cosine(c.step + share, c.steps, l.rate) : l.rate);
    if (l.Z.length < n * d) { l.Z = new Float64Array(n * d); l.t = new Float64Array(n); l.order = new Int32Array(n); }
    const { Z, t, order } = l;
    for (let i = 0, p = 0; i < n; i++) { for (let j = 0; j < d; j++, p++) Z[p] = (X[p] - mean[j]) / scale[j]; t[i] = classes ? y[i] : (y[i] - base) / unit; order[i] = i; }
    const many = n ? Math.max(1, Math.round(n / (all ? PART : Math.min(PART, params.size)))) : 0;
    if (!all) { c.rng.shuffle(order.subarray(0, n)); l.rows = l.loss = l.right = 0; }
    for (let q = 0; q < many; q++) {
      const from = Math.floor((n * q) / many), to = Math.floor((n * (q + 1)) / many);
      net.start({ keep: all && l.rows > 0 });
      const cost = lossOf(s, Z, t, order, from, to);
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
    if (rows) l.values = classes ? { loss, right, slope: l.slope } : { loss, slope: l.slope };
    const phase = over ? 'done' : step ? 'step' : 'backward';
    if (!c.look) return { phase, values: l.values };
    const whole = !l.paint && n > 0;
    if (whole) l.paint = painter(s, { ...l.words, X, y, n, d });
    const { paint } = l, pass = `Pass ${c.pass + 1} of ${c.passes}`, hit = classes && rows ? ` ${say(100 * right)} % were right.` : '', eq = step ? EQ[way] : 'delta';
    const text = over ? `After ${c.passes} ${c.passes === 1 ? 'pass' : 'passes'} and ${l.steps} steps the last ${rows} rows cost ${say(loss)} on average.${hit}`
      : all ? (step ? `${pass}: all ${rows} rows together gave one step. They cost ${say(loss)} on average.${hit}` : `${pass}: ${rows} rows have sent back their errors. The step waits for the others.`)
        : `${pass}: ${many} ${many === 1 ? 'step' : 'steps'}. Before learning from them, these ${n} rows cost ${say(loss)} on average.${hit}`;
    return { phase, values: l.values, say: text, eq, put: step ? { eta: say(rateAt(1)) } : {}, ...(paint ? { views: { plane: paint.plane(whole), net: paint.net(null, null, null), 'bars:slopes': paint.slopes() } } : {}) };
  },
  end: ({ learn, ...s }) => s,
  keep: (s) => { const { go, steps, rows, loss, right, slope, values } = s.learn; return { ...plain(s), theta: s.net.theta, go: go.keep(), steps, rows, loss, right, slope, values, grad: rows && s.learn.way === 'descent' ? s.net.grad : null }; },
  back({ go, steps, rows, loss, right, slope, values, grad, ...json }, context) {
    const s = revive(json), learn = { ...fresh(context, s.net), steps, rows, loss, right, slope, values };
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
    { id: 'depth', label: 'Hidden layers', sign: 'L', kind: 'whole', min: 1, max: 4, step: 1, def: 2, say: 'How often the net bends the plane before it decides.' },
    { id: 'width', label: 'Units in a layer', sign: 'm', kind: 'whole', min: 1, max: 128, step: 1, def: 12, say: 'More units can draw finer borders and need more rows.' },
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
    const sizes = sizesOf(d, classes, params), count = countOf(sizes), units = sizes.reduce((a, b) => a + b, 0), rows = way === 'descent' ? Math.min(n, PART) : Math.max(512, params.size);
    const steps = params.rounds * (way === 'descent' ? 1 : Math.ceil(n / params.size)), seen = look ? 110 * 2352 * (count * 2 + units * 20) : 0;
    return { ops: params.rounds * n * opsOf(sizes) + steps * (20 * count + 30000) + 6 * n * d + seen + 1e6, bytes: 8 * (n * (d + 2) + 8 * count + 10 * Math.max(rows, PART) * units) + 4 * n + 4e6 + (look ? 2e7 + 110 * 4 * 2 * sizes.length * 1024 : 0) };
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
