// Batch norm, layer norm and dropout on the same net: what each does to the signals on their way through, to the gradient on its
// way back, and how a net that learns differs from a net in use. Plain steps downhill, so that nothing else changes the picture.
import { apply, spread } from '../../core/data.js';
import { fieldOf, fitTo, say, sayPair, someRows, thin } from '../../core/fit.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet, norm } from '../../core/nn/index.js';

const PART = 512, ASIDE = 0.25, ASKED = 12;               // rows at the same time, share kept aside, how often one row is asked

/** depth times (weights → norm → bend → dropout), then the outputs. f.sums, f.outs and f.acts hold what came out on the way. */
function build({ way, act, sizes, p, mean, scale }, rng = makeRng(1)) {
  const net = makeNet({ rng: rng.fork('weights') }), L = sizes.length - 2, layers = [];
  for (let l = 0; l < L; l++) {
    const dense = net.dense(sizes[l], sizes[l + 1], { start: act === 'relu' ? 'he' : 'xavier', bias: way !== 'batch' }); // a fixed number in front of batch norm would be taken out again
    layers.push({ dense, fix: way === 'batch' ? net.batchNorm(sizes[l + 1]) : way === 'layer' ? net.layerNorm(sizes[l + 1]) : null });
  }
  const last = net.dense(sizes[L], sizes[L + 1]);
  /** chance: where the dropped units and the shaking come from. Without it nothing is dropped. */
  const f = (x, { chance = null, shake = 0 } = {}) => {
    f.sums = []; f.outs = []; f.acts = [];
    for (const { dense, fix } of layers) {
      x = dense(x); f.sums.push(x);
      if (fix) x = fix(x);
      if (shake > 0 && chance) {                         // every unit is pushed and stretched by chance, all rows alike, in each step anew
        const c = x.shape[1], draw = (g) => Float64Array.from({ length: c }, () => g(shake * chance.normal()));
        const stretch = draw(Math.exp), push = draw((v) => v);
        x = net.add(net.mul(x, net.input(stretch, [c])), net.input(push, [c]));
      }
      f.outs.push(x);
      const bent = (x = net.activate(act, x));
      if (way === 'drop' && chance) x = net.dropout(x, p, chance);
      f.acts.push([bent, x]);
    }
    return last(x);
  };
  return { way, act, sizes, p, mean, scale, net, f, layers, last };
}
const best = (x, at, k) => { let c = 0; for (let j = 1; j < k; j++) if (x[at + j] > x[at + c]) c = j; return c; };
/** The kept means and variances of every batch norm, to put them back later. */
const statsOf = (s) => s.layers.map(({ fix }) => (fix?.stats ? [fix.stats.mean.slice(), fix.stats.variance.slice()] : null));
const putStats = (s, kept) => s.layers.forEach(({ fix }, l) => { if (kept[l]) { fix.stats.mean.set(kept[l][0]); fix.stats.variance.set(kept[l][1]); } });
const weightsOf = (s, l) => [s.layers[l].dense.W, s.layers[l].dense.b].filter(Boolean);
/** Squared length of the weights in front of the first norm, and of their gradient. */
const long = (s, kind) => weightsOf(s, 0).reduce((sum, t) => sum + norm(t[kind]) ** 2, 0);
const deviation = (x) => { let m = 0, q = 0; for (const v of x) m += v; m /= x.length; for (const v of x) q += (v - m) ** 2; return Math.sqrt(q / x.length); };

/** Loss and share of right rows as the net is in use: nothing dropped, the kept means and variances. */
function measure({ net, f, sizes }, Z, y, rows) {
  const d = sizes[0], k = sizes.at(-1);
  let loss = 0, right = 0;
  net.inChunks(rows.length, PART, (a, b) => {
    const out = f(net.batch(Z, d, rows, a, b));
    loss += net.crossEntropy(out, net.batch(y, 1, rows, a, b)).item() * (b - a);
    for (let i = a; i < b; i++) if (best(out.data, (i - a) * k, k) === y[rows[i]]) right++;
  });
  return { loss: loss / rows.length, right: right / rows.length };
}
function proba(s, X, n) {
  const { net, f, sizes, mean, scale } = s, d = sizes[0], k = sizes.at(-1), out = new Float64Array(n * k), row = new Float64Array(PART * d);
  net.inChunks(n, PART, (a, b) => {
    for (let i = a * d, q = 0; i < b * d; i++, q++) row[q] = (X[i] - mean[q % d]) / scale[q % d];
    out.set(net.softmax(f(net.rows(row, d, 0, b - a))).data, a * k);
  });
  return out;
}

/* ── Pictures ── */
function painter(s, { X, n, d, columns, show }, y, learn) {
  const { sizes, layers, way } = s, [i, j] = show, k = sizes.at(-1), flat = d === 1, rows = learn.slice(0, 1200), L = layers.length;
  const x = Float64Array.from(rows, (r) => X[r * d + i]), up = Float64Array.from(rows, (r) => (flat ? y[r] : X[r * d + j])), c = Float64Array.from(rows, (r) => y[r]);
  const box = fitTo({ x, y: up }, { air: 0.08 }), name = (l) => `layer ${l + 1}`;
  return {
    plane(whole) {
      let P = null;
      const field = fieldOf((Q, m) => { P = proba(s, Q, m); return Float64Array.from({ length: m }, (_, q) => best(P, q * k, k)); }, box, 48, flat ? 12 : 36, { d, show: flat ? [0, 0] : show, base: s.mean, classes: true, proba: () => P, k });
      return { field, ...(whole ? { title: 'The net in use and its rows', points: { x, y: up, c }, axes: { x: columns[i], y: flat ? 'class' : columns[j] } } : {}) };
    },
    loss: (curve) => ({ title: 'Loss by round', x: Float64Array.from(curve, (r) => r[0]), axes: { x: 'round', y: 'loss in use' }, lines: [{ label: 'learned', y: Float64Array.from(curve, (r) => r[1]), tone: 'main' }, { label: 'kept aside', y: Float64Array.from(curve, (r) => r[2]), tone: 'b' }] }),
    spread: (at) => ({ title: 'Spread of the signals', items: Array.from({ length: L }, (_, l) => ({ label: name(l), value: at ? at[l] : 0, tone: 'a' })) }),
    slopes: (at) => ({ title: 'Length of the gradient', items: Array.from({ length: L + 1 }, (_, l) => ({ label: l < L ? name(l) : 'output', value: at ? at[l] : 0, tone: l < L ? 'b' : 'main' })) }),
    /** The numbers of one unit over the batch, or of one row over the units, before and after. */
    inside(before, after) {
      const rowwise = way === 'layer' || way === 'drop', title = rowwise ? 'One row, unit by unit' : 'One unit, row by row', over = rowwise ? 'units, in order' : 'rows, in order';
      const order = Array.from(before, (_, q) => q).sort((a, b) => before[a] - before[b]);
      return { title, x: Float64Array.from(order, (_, q) => q + 1), axes: { x: over, y: 'signal' }, lines: [{ label: 'before', y: Float64Array.from(order, (q) => before[q]), tone: 'quiet', dots: true }, ...(after ? [{ label: 'after', y: Float64Array.from(order, (q) => after[q]), tone: 'main', dots: true }] : [])] };
    },
    use: (asked, fixed, cls) => ({ title: asked ? `One row, asked ${ASKED} times` : 'One row, not asked yet', items: [...Array.from({ length: ASKED }, (_, q) => ({ label: `learning ${q + 1}`, value: asked ? asked[q] : 0, tone: 'a' })), { label: 'in use', value: fixed ?? 0, tone: 'main' }], ...(asked ? { line: { value: 0.5, label: `share of ${cls}` } } : {}) }),
    lengths: (track) => ({ title: 'Squared length of the weights', x: Float64Array.from(track, (r) => r[0]), axes: { x: 'round', y: 'squared length, first layer' }, lines: [{ label: 'measured', y: Float64Array.from(track, (r) => r[1]), tone: 'main' }, { label: 'start plus all steps squared', y: Float64Array.from(track, (r) => r[2]), tone: 'quiet', dash: true }] }),
  };
}

/* ── Training ── */
function* train(input) {
  const { X, y, n, d, classes, names, params, way, rng, look } = input, { rounds, rate, shake, act } = params;
  const mixed = rng.fork('aside').order(n), held = n >= 8 ? Math.round(ASIDE * n) : 0, learn = mixed.slice(held).sort(), aside = held ? mixed.slice(0, held).sort() : learn, m = learn.length;
  const taught = Float64Array.from(y), lie = rng.fork('wrong');
  let wrong = 0;
  if (params.wrong > 0 && classes > 1) for (const r of learn) if (lie.next() < params.wrong) { taught[r] = (y[r] + 1 + lie.int(classes - 1)) % classes; wrong++; }
  const { mean, scale } = spread(Float64Array.from({ length: m * d }, (_, q) => X[learn[Math.floor(q / d)] * d + (q % d)]), m, d), Z = apply(X, n, d, { mean, scale });
  const sizes = [d, ...Array.from({ length: params.depth }, () => params.width), Math.max(2, classes)], s = build({ way, act, sizes, p: params.p, mean, scale }, rng);
  const { net, f } = s, L = params.depth, size = Math.min(m, params.size), many = Math.max(1, Math.floor(m / size) + (m % size > 1 ? 1 : 0)), chance = rng.fork('chance'), shuffle = rng.fork('order'), order = Int32Array.from(learn);
  const paint = look ? painter(s, input, taught, learn) : null, mark = thin(rounds, 60), before = new Float64Array(net.size), short = (t) => (t.length > 18 ? `${t.slice(0, 17)}…` : t);
  let now = measure(s, Z, taught, learn), out = measure(s, Z, y, aside), step = 0;
  const signals = () => ({ spread: f.outs.map((t) => deviation(t.data)), slopes: [...s.layers.map((_, l) => Math.sqrt(weightsOf(s, l).reduce((sum, t) => sum + norm(t.grad) ** 2, 0))), norm(s.last.W.grad)] });
  /** The bars for the weights as they are now: one batch goes there and back, no weight moves, and the kept means stay what they were. */
  const bars = () => {
    const kept = statsOf(s), some = Int32Array.from(someRows(m, size), (r) => learn[r]), w = sizes[1];
    net.start();
    net.backward(net.crossEntropy(f(net.batch(Z, d, some, 0, size), { chance: rng.fork('bars'), shake }), net.batch(taught, 1, some, 0, size)));
    const at = signals(), a = f.sums[0].data, one = way === 'layer' || way === 'drop' ? a.slice(0, w) : Float64Array.from({ length: size }, (_, q) => a[q * w]);
    putStats(s, kept);
    return { 'bars:spread': paint.spread(at.spread), 'bars:slopes': paint.slopes(at.slopes), 'series:inside': paint.inside(one, null) };
  };
  const begin = long(s, 'data'), first = now.loss, curve = [[0, now.loss, out.loss, now.right, out.right]], track = [[0, begin, begin]];
  let paid = begin, last = 0;                          // last: the round that was shown before
  Object.assign(s, { aside: held ? Array.from(aside) : [], curve, lengths: { start: begin, now: begin, steps: 0 }, asked: [] });
  const valuesOf = () => ({ loss: now.loss, aside: out.loss, right: out.right }), pct = (v) => `${say(100 * v)} %`;
  if (yield look ? {
    phase: 'start', step: 0, of: rounds, eq: 'layer', put: { L }, values: valuesOf(),
    say: `${net.size} weights in ${L} hidden ${L === 1 ? 'layer' : 'layers'}. ${m} rows to learn from${wrong ? `, ${wrong} of them with a wrong class` : ''}${held ? `, ${held} kept aside` : ''}. The loss is ${say(now.loss)}.`,
    views: { plane: paint.plane(true), 'series:loss': paint.loss(curve), ...bars(), 'bars:use': paint.use(null), 'series:length': paint.lengths(track) },
  } : { phase: 'start', step: 0, of: rounds, values: valuesOf() }) return s;

  for (let round = 1; round <= rounds; round++) {
    const close = look && (round === 1 || (round === Math.ceil(rounds / 2) && rounds > 5)), old = now.loss;
    const stats = statsOf(s), spent = paid;
    let seen = null, stop = false;
    before.set(net.theta);
    shuffle.shuffle(order);
    for (let q = 0; q < many; q++) {
      const from = q * size, to = Math.min(m, from + size);
      net.start();
      const z = f(net.batch(Z, d, order, from, to), { chance, shake }), loss = net.crossEntropy(z, net.batch(taught, 1, order, from, to));
      net.backward(loss);
      if (look && q === 0) seen = signals();
      if (close && q === 0) for (const frame of closeUp(to - from, seen, loss.item())) if (yield { step: round - 1, of: rounds, values: valuesOf(), ...frame }) { stop = true; break; }
      if (stop) return s;
      const one = close && q === 0 ? steepest() : null;
      paid += rate * rate * long(s, 'grad');
      for (let i = 0; i < net.size; i++) net.theta[i] -= rate * net.grad[i];
      step++;
      if (one && (yield { phase: 'step', step: round - 1, of: rounds, eq: 'step', put: { eta: rate }, values: valuesOf(), say: `The weight from input ${one.from + 1} to unit ${one.unit + 1} of layer 1 has the slope ${say(one.slope)}. The step goes against it: the weight ${sayPair(one.old, one.now())}.` })) return s;
    }
    const over = round === rounds, shown = mark(round) || over, whole = norm(net.theta);
    if (!shown && whole < 1e8) { if (!look && round % 25 === 0 && (yield { phase: 'step', step: round, of: rounds, values: valuesOf() })) return s; continue; }
    now = measure(s, Z, taught, learn); out = measure(s, Z, y, aside);
    if (!(now.loss < 1e6) || !(whole < 1e8) || !Number.isFinite(out.loss)) {
      step -= many; paid = spent; net.theta.set(before); putStats(s, stats);
      now = measure(s, Z, taught, learn); out = measure(s, Z, y, aside);
      if (!Number.isFinite(now.loss) || !Number.isFinite(out.loss)) { now = { loss: first, right: 0 }; out = { loss: first, right: 0 }; }
      if (yield look ? { phase: 'step', step: round, of: rounds, eq: 'step', put: { eta: rate }, values: valuesOf(), say: 'The steps are too long: the weights explode. The weights of the round before are kept. Take a smaller learning rate.', views: { plane: paint.plane(false), ...bars() } } : { phase: 'step', step: round, of: rounds, values: valuesOf() }) return s;
      break;
    }
    curve.push([round, now.loss, out.loss, now.right, out.right]); track.push([round, long(s, 'data'), paid]);
    s.lengths = { start: begin, now: long(s, 'data'), steps: paid - begin };
    if (yield look
      ? { phase: 'step', step: round, of: rounds, eq: 'step', put: { eta: rate }, values: valuesOf(), say: `${round - last > 1 ? `Rounds ${last + 1} to ${round}, ${many} ${many === 1 ? 'step' : 'steps'} each` : `Round ${round}, ${many} ${many === 1 ? 'step' : 'steps'}`}: the loss ${sayPair(old, now.loss)}.${held ? ` Of the rows kept aside ${pct(out.right)} are right.` : ''}`,
        views: { plane: paint.plane(false), 'series:loss': paint.loss(curve), 'bars:spread': paint.spread(seen.spread), 'bars:slopes': paint.slopes(seen.slopes), 'series:length': paint.lengths(track) } }
      : { phase: 'step', step: round, of: rounds, values: valuesOf() }) return s;
    last = round;
  }

  // The same row while the net learns, with other rows and other dropped units each time, and in use
  const row = aside[0], cls = y[row], ask = rng.fork('ask'), kept = statsOf(s), k = sizes.at(-1);
  s.asked = Array.from({ length: ASKED }, () => {
    const others = Int32Array.from({ length: Math.max(2, size) }, (_, q) => (q ? learn[ask.int(m)] : row));
    net.start();
    return net.softmax(f(net.batch(Z, d, others, 0, others.length), { chance: ask, shake })).data[cls];
  });
  putStats(s, kept);                                   // asking leaves no trace
  const fixed = proba(s, X.subarray(row * d, row * d + d), 1)[cls], low = Math.min(...s.asked), high = Math.max(...s.asked), called = names ? short(String(names[cls])) : `class ${cls + 1}`;
  if (look && (yield {
    phase: 'use', step: rounds, of: rounds, eq: { batch: 'kept', drop: 'drop', layer: 'layernorm', plain: 'layer' }[way], put: {}, values: valuesOf(),
    say: high - low < 1e-9 ? `One row asked ${ASKED} times while learning: always ${say(low)} for ${called}, ${Math.abs(fixed - low) < 1e-9 ? 'as in use' : `in use ${say(fixed)}`}. ${shake > 0 ? 'The shaking changes nothing for this row.' : way === 'batch' ? 'The rows beside it change nothing here.' : way === 'drop' ? 'The switches change nothing for this row.' : 'Nothing here depends on chance or on other rows.'}` : say(low) === say(high) ? `One row asked ${ASKED} times while learning: its share of ${called} hardly changes, it is ${say(low)}. In use it is ${say(fixed)}.` : `One row asked ${ASKED} times while learning: its share of ${called} goes from ${say(low)} to ${say(high)}. In use it is always ${say(fixed)}.`,
    views: { 'bars:use': paint.use(s.asked, fixed, called) },
  })) return s;
  yield look
    ? { phase: 'done', step: rounds, of: rounds, eq: 'loss', put: { J: say(now.loss) }, values: valuesOf(), say: `${step ? `After ${step} ${step === 1 ? 'step' : 'steps'} the loss is ${say(now.loss)}, from ${say(first)}.` : `No step was kept, so the loss is still ${say(now.loss)}.`}${held ? ` Kept aside: loss ${say(out.loss)}, ${pct(out.right)} right.` : ''}`, views: { plane: paint.plane(false) } }
    : { phase: 'done', step: rounds, of: rounds, values: valuesOf() };
  return s;

  /** The weight of the first layer with the steepest slope, to follow it through a step. */
  function steepest() {
    const { data, grad } = s.layers[0].dense.W, w = sizes[1];
    let i = 0;
    for (let q = 1; q < grad.length; q++) if (Math.abs(grad[q]) > Math.abs(grad[i])) i = q;
    return grad[i] ? { from: Math.floor(i / w), unit: i % w, slope: grad[i], old: data[i], now: () => data[i] } : null;
  }
  // One batch on its way there and back: signals, what the norm or the dropout does, and the gradient
  function* closeUp(b, { spread: wide, slopes }, loss) {
    const w = sizes[1], a = f.sums[0].data, h = f.outs[0].data, c = (data, unit) => Float64Array.from({ length: b }, (_, q) => data[q * w + unit]);
    yield { phase: 'signals', eq: 'layer', put: { l: 1, L }, say: `${b} rows go through. The signals at the bend have the spread ${say(wide[0])} in the first layer${L > 1 ? ` and ${say(wide.at(-1))} in layer ${L}` : ''}. The loss of these rows is ${say(loss)}.`, views: { 'bars:spread': paint.spread(wide), ...(way === 'plain' ? { 'series:inside': paint.inside(c(a, 0), null) } : {}) } };
    if (way === 'batch') {
      let unit = 0; for (let q = 1; q < w; q++) if (Math.abs(mid(c(a, q))) > Math.abs(mid(c(a, unit)))) unit = q; // the unit that sits furthest off
      const u = c(a, unit), g = s.layers[0].fix;
      yield { phase: 'norm', eq: 'batch', put: { mu: say(mid(u)), sigma: say(deviation(u)), gamma: say(g.scale.data[unit]), beta: say(g.shift.data[unit]) }, say: `Unit ${unit + 1} of layer 1: over the ${b} rows its mean is ${say(mid(u))}, its spread ${say(deviation(u))}. ${deviation(u) > 0 ? 'Each row: minus the mean, divided by the spread.' : 'All rows give the same, so only the shift β is left of it.'}`, views: { 'series:inside': paint.inside(u, c(h, unit)) } };
    }
    if (way === 'layer') {
      const u = a.slice(0, w);
      yield { phase: 'norm', eq: 'layernorm', put: { mu: say(mid(u)), sigma: say(deviation(u)) }, say: `The first row: its ${w} ${w === 1 ? 'unit has' : 'units have'} the mean ${say(mid(u))} and the spread ${say(deviation(u))}. ${deviation(u) > 0 ? 'They are brought to 0 and 1, without looking at any other row.' : 'Nothing is left of them, only the shift β.'}`, views: { 'series:inside': paint.inside(u, h.slice(0, w)) } };
    }
    if (way === 'drop') {
      const [bent, next] = f.acts[0].map((x) => x.data.slice(0, w)), off = Array.from(f.acts[0][1].aux?.slice(0, w) ?? []).filter((v) => v === 0).length;
      yield { phase: 'drop', eq: 'drop', put: { p: s.p }, say: `The first row: ${off} of ${w} units of layer 1 ${off === 1 ? 'is' : 'are'} switched off. The others are multiplied by 1 / (1 − ${say(s.p)}) = ${say(1 / (1 - s.p))}.`, views: { 'series:inside': paint.inside(bent, next) } };
    }
    yield { phase: 'backward', eq: way === 'batch' ? 'batchback' : 'loss', put: way === 'batch' ? {} : { J: say(loss) }, say: L > 1 ? `The gradient has the length ${say(slopes[L - 1])} in layer ${L} and ${say(slopes[0])} in layer 1${times(slopes[0], slopes[L - 1])}.` : `The gradient has the length ${say(slopes[0])} in the hidden layer and ${say(slopes[1])} in the output.`, views: { 'bars:slopes': paint.slopes(slopes) } };
  }
}
const times = (a, b) => (!(a > 0) || !(b > 0) ? '' : a < b / 1.5 ? `, ${say(b / a)} times less` : a > 1.5 * b ? `, ${say(a / b)} times more` : ', about as much');
const mid = (v) => v.reduce((a, b) => a + b, 0) / v.length;

const countOf = ({ depth, width }, d, k) => d * width + (depth - 1) * width * width + width * k;
export default {
  slug: 'batch-norm-and-dropout',
  task: 'lesson',
  split: 'random',
  needs: { y: 'class', rows: [2, 20000], features: [1, 1024] },
  params: [
    { id: 'depth', label: 'Hidden layers', sign: 'L', kind: 'whole', min: 1, max: 16, step: 1, def: 12, say: 'Deep nets show what a norm is for.' },
    { id: 'p', label: 'Share dropped', sign: 'p', kind: 'number', min: 0, max: 0.9, step: 0.05, def: 0.2, ways: ['drop'], say: 'The chance of each unit to be switched off in a step.' },
    { id: 'width', label: 'Units in a layer', sign: 'm', kind: 'whole', min: 1, max: 64, step: 1, def: 16, say: 'Wide nets learn the training rows by heart more easily.' },
    { id: 'wrong', label: 'Wrong classes', kind: 'number', min: 0, max: 0.4, step: 0.05, def: 0, say: 'This share of the rows to learn from gets a wrong class. Rows kept aside stay right.' },
    { id: 'act', label: 'Bend', sign: '\\varphi', kind: 'choice', choices: [['relu', 'ReLU'], ['tanh', 'tanh'], ['sigmoid', 'sigmoid']], def: 'relu', say: 'With the sigmoid, deep nets are hardest to train.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 3, step: 0.001, def: 0.1, log: true, say: 'How far each step goes. Try which rates a way can stand.' },
    { id: 'size', label: 'Rows in a batch', sign: 'B', kind: 'whole', min: 2, max: 512, step: 1, def: 32, say: 'Batch norm takes its mean and spread from these rows.' },
    { id: 'shake', label: 'Shake the signals', kind: 'number', min: 0, max: 1, step: 0.05, def: 0, say: 'In each step all units are pushed and stretched by chance, after the norm.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 300, step: 1, def: 60, say: 'How many times all rows are seen.' },
  ],
  ways: [
    { id: 'plain', label: 'Without', say: 'The bare net, to compare with.' },
    { id: 'batch', label: 'Batch norm', say: 'Each unit is brought to mean 0 and spread 1 over the rows of the batch.' },
    { id: 'layer', label: 'Layer norm', say: 'Each row is brought to mean 0 and spread 1 over its units.' },
    { id: 'drop', label: 'Dropout', say: 'Units are switched off by chance in every step.' },
  ],
  where: ['browser'],
  cost({ n, d, params, classes = 2, look }) {
    const count = countOf(params, d, classes), units = params.depth * params.width;
    const row = 2.5 * count + 40 * units + 20 * d + 800, step = 6000 * (params.depth + 1), ask = count + 12 * units + 200;   // a row there and back, a batch besides its rows, a row in use
    return { ops: 0.62 * (params.rounds * (n * row + Math.ceil(n / params.size) * step) + Math.min(61, params.rounds + 1) * n * ask) + (look ? 9 * 1728 * (3 * count + 60 * units) : 0) + 3e7, bytes: 8 * (n * (d + 3) + 8 * count + 10 * PART * (units + d)) + 4e6 + (look ? 2e7 : 0) };
  },
  grads({ X, y, n, d, classes, rng }) {
    const rows = Math.min(n, 24), { mean, scale } = spread(X, n, d), Z = apply(X, rows, d, { mean, scale }), order = Int32Array.from({ length: rows }, (_, i) => i);
    return [['plain', 'tanh'], ['batch', 'tanh'], ['batch', 'sigmoid'], ['layer', 'tanh'], ['drop', 'tanh']].map(([way, act]) => {
      const s = build({ way, act, sizes: [d, 6, 5, classes], p: 0.4, mean, scale }, rng.fork(way)), { net, f } = s;
      for (let i = 0; i < net.size; i++) net.theta[i] += 0.1 * rng.normal();
      return asFunction(`${way} with ${act}`, net, () => net.crossEntropy(f(net.batch(Z, d, order, 0, rows), { chance: makeRng(5) }), net.batch(y, 1, order, 0, rows))); // the same units dropped each time
    });
  },
  train,
  predict(s, X, n) { const P = proba(s, X, n), k = s.sizes.at(-1); return Float64Array.from({ length: n }, (_, i) => best(P, i * k, k)); },
  proba,
  save: ({ way, act, sizes, p, mean, scale, net, aside, curve, lengths, asked }) => ({ way, act, sizes, p, mean: Array.from(mean), scale: Array.from(scale), ...net.save(), aside, curve, lengths, asked }),
  load({ theta, stats, mean, scale, ...rest }) {
    const s = build({ ...rest, mean: Float64Array.from(mean), scale: Float64Array.from(scale) });
    s.net.load({ theta, stats });
    return { ...rest, ...s };
  },
};
