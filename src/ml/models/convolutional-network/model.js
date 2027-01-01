// A convolutional network: small filters walk over the picture, and the same weights are used at every place.
// Layers: convolution, ReLU, pooling, the same once more with twice as many filters, then one dense layer.
//
// What save() gives, and the order of `theta` (each part row by row, the last axis runs quickest):
//   filters of layer 1 (F × 1 × kh × kw), their fixed numbers (F), filters of layer 2 (2F × F × kh × kw), fixed numbers (2F),
//   dense weights (inputs × classes), fixed numbers (classes). PyTorch: conv.weight, conv.bias, …, linear.weight.T, linear.bias.
import { spread } from '../../core/data.js';
import { say, sayPair, someRows, thin } from '../../core/fit.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet, norm } from '../../core/nn/index.js';
import { inPieces } from '../_pieces/classes.js';

const STEPS = { batch: 'gd', momentum: 'momentum', adam: 'adam' };
const RATE = { batch: 'rate', momentum: 'push', adam: 'pace' };

/** How the columns lie in the picture: [width, height]. Without a word about it 64, 81, 100 … columns are a square, others one row. */
function pictureOf(d, { picture, shape } = {}) {
  const [w, h] = picture ?? (shape ? [shape.w, shape.h] : [0, 0]), side = Math.round(Math.sqrt(d));
  if (w * h === d) return Math.min(w, h) > 1 ? [w, h] : [d, 1];
  return side * side === d && side >= 8 ? [side, side] : [d, 1];
}

/** Sizes of all layers. A picture keeps its size under the filter (a rim of zeros), a single row gets shorter. */
function plan({ w, h, classes, filters, window }) {
  const row = h === 1, next = (c, [ih, iw], n) => {
    const k = row ? [1, Math.min(window, iw)] : [window, window], pad = row ? 0 : (window - 1) / 2;
    const map = row ? [1, iw - k[1] + 1] : [ih, iw], cut = map.map((v) => Math.min(2, v)), out = map.map((v, i) => Math.floor(v / cut[i]));
    return { in: c, n, k, pad, map, cut, out, weights: n * (c * k[0] * k[1] + 1), products: map[0] * map[1] * n * c * k[0] * k[1] };
  };
  const one = next(1, [h, w], filters), two = next(filters, one.out, 2 * filters), flat = two.n * two.out[0] * two.out[1];
  return { one, two, flat, count: one.weights + two.weights + (flat + 1) * classes, products: one.products + two.products + flat * classes };
}
/** Rows that go through the net at the same time: fewer when the pictures are large. */
const partOf = ({ w, h, filters }) => Math.max(1, Math.min(512, Math.floor(2e6 / (w * h * filters))));

/** The net with its first weights. mean and scale: one number for the whole picture, or one for each column of a table. */
function build(s, rng = makeRng(1)) {
  const net = makeNet({ rng }), { one, two, flat } = plan(s), see = {};
  const c1 = net.conv(one.in, one.n, one.k, { pad: one.pad }), c2 = net.conv(two.in, two.n, two.k, { pad: two.pad }), out = net.dense(flat, s.classes);
  const pool = s.pool === 'mean' ? (a, size) => net.avgPool(a, size) : (a, size) => net.maxPool(a, size);
  const f = (x) => {                                     // `see` keeps what every layer made, until the next start()
    see.sum1 = c1(net.reshape(x, [x.shape[0], 1, s.h, s.w]));
    see.map1 = net.relu(see.sum1);
    see.sum2 = c2(pool(see.map1, one.cut));
    see.map2 = net.relu(see.sum2);
    see.out = out(net.flat(pool(see.map2, two.cut)));
    return see.out;
  };
  return { w: s.w, h: s.h, classes: s.classes, filters: s.filters, window: s.window, pool: s.pool, mean: s.mean, scale: s.scale, net, f, see, c1, c2, out };
}
/** Rows as they came, brought to the scale of the net. */
function scaled({ mean, scale }, X, from = 0, to = X.length) {
  const m = mean.length, Z = new Float64Array(to - from);
  for (let i = from, q = 0; i < to; i++, q++) Z[q] = (X[i] - mean[q % m]) / scale[q % m];
  return Z;
}
const best = (x, at, k) => { let c = 0; for (let j = 1; j < k; j++) if (x[at + j] > x[at + c]) c = j; return c; };

/** The gradient of the mean loss over the rows order[from … to), added up part after part. Gives the loss. */
function* gradient(s, Z, y, order, from, to) {
  const d = s.w * s.h, part = partOf(s), { net } = s;
  let loss = 0;
  for (let a = from; a < to; a += part) {
    const b = Math.min(to, a + part);
    net.start({ keep: a > from });
    const l = net.scale(net.crossEntropy(s.f(net.batch(Z, d, order, a, b)), net.batch(y, 1, order, a, b)), (b - a) / (to - from));
    net.backward(l);
    loss += l.item();
    yield b - a;
  }
  return loss;
}
/** Mean loss and share of right answers on some rows, without learning. */
function measure(s, Z, y, rows) {
  const d = s.w * s.h, k = s.classes;
  let loss = 0, right = 0;
  s.net.inChunks(rows.length, partOf(s), (a, b) => {
    const z = s.f(s.net.batch(Z, d, rows, a, b));
    loss += s.net.crossEntropy(z, s.net.batch(y, 1, rows, a, b)).item() * (b - a);
    for (let i = a; i < b; i++) if (best(z.data, (i - a) * k, k) === y[rows[i]]) right++;
  });
  return { loss: loss / rows.length, right: right / rows.length };
}
function proba(s, X, n) {
  const d = s.w * s.h, out = new Float64Array(n * s.classes);
  s.net.inChunks(n, partOf(s), (a, b) => out.set(s.net.softmax(s.f(s.net.rows(scaled(s, X, a * d, b * d), d, 0, b - a))).data, a * s.classes));
  return out;
}
const predict = (s, X, n) => { const P = proba(s, X, n); return Float64Array.from({ length: n }, (_, i) => best(P, i * s.classes, s.classes)); };

/**
 * Which pixels decided about one row: the slope of the lead (winning output minus the second one) by every pixel, on the scale of the net.
 * Above 0: more ink here helps the answer. Below 0: it helps the second one. Uses the gradient memory of the net.
 */
function decided(s, row) {
  const { net, classes } = s, d = s.w * s.h;
  net.start();
  const x = net.input(scaled(s, row, 0, d), [1, d], { grad: true }), z = s.f(x), first = best(z.data, 0, classes), sign = new Float64Array(classes);
  let second = first === 0 ? 1 : 0;
  for (let j = 0; j < classes; j++) if (j !== first && z.data[j] > z.data[second]) second = j;
  sign[first] = 1; sign[second] = -1;
  net.backward(net.sum(net.mul(z, net.input(sign, [1, classes]))));
  return Float64Array.from(x.grad);
}

/* ── The pictures ── */
const GREY = { zero: 128, room: 127 };
/** Numbers as grey: from 0 (black) up to the greatest one, or around a middle grey when they have a sign. */
function grey(values, signed = false) {
  let top = 1e-12;
  for (const v of values) top = Math.max(top, signed ? Math.abs(v) : v);
  return Uint8Array.from(values, (v) => Math.round(signed ? GREY.zero + (GREY.room * v) / top : (255 * Math.max(0, v)) / top));
}
function painter(s, { X, y, names }) {
  const { w, h, classes, net, see, c1 } = s, d = w * h, { one } = plan(s), [kh, kw] = one.k, [mh, mw] = one.map, size = kh * kw;
  const short = (c) => (names[c].length > 16 ? `${names[c].slice(0, 15)}…` : names[c]), few = Math.min(s.filters, 16), places = mh * mw;
  const filterNames = Array.from({ length: few }, (_, i) => `filter ${i + 1}`);
  let k = 0;                                             // the filter that is followed: see follow()
  // one cell of the map looks at these pixels; those of the rim are outside
  const under = (r, c) => { const list = []; for (let a = 0; a < kh; a++) for (let b = 0; b < kw; b++) { const u = r + a - one.pad, v = c + b - one.pad; if (u >= 0 && u < h && v >= 0 && v < w) list.push([u, v]); } return list; };
  return {
    short, under,
    /** Follows the filter that answers loudest to this row. Many filters are silent for a single row. */
    follow(Z, row) {
      net.start({ train: false });
      s.f(net.rows(Z, d, row, row + 1));
      let most = 0;
      for (let i = 0; i < few; i++) { let sum = 0; for (let j = 0; j < places; j++) sum += see.map1.data[i * places + j]; if (sum > most) { most = sum; k = i; } }
      return k + 1;
    },
    picture: (row) => ({ title: 'The watched picture', rows: h, cols: w, values: Float32Array.from(X.subarray(row * d, row * d + d)), tone: 'one-sided', numbers: w <= 10, lit: null }),
    filters: () => ({ title: 'Filters', w: kw, h: kh, count: few, values: grey(c1.W.data.subarray(0, few * size), true), captions: filterNames }),
    /** The followed filter as a matrix: a row for each place, a column for each pixel. The same few numbers stand in every row. */
    shared() {
      if (places * d > 12000) return null;
      const values = new Float32Array(places * d);
      for (let r = 0; r < mh; r++) for (let c = 0; c < mw; c++) for (let a = 0; a < kh; a++) for (let b = 0; b < kw; b++) {
        const u = r + a - one.pad, v = c + b - one.pad;
        if (u >= 0 && u < h && v >= 0 && v < w) values[(r * mw + c) * d + u * w + v] = c1.W.data[k * size + a * kw + b];
      }
      return { title: `Filter ${k + 1} as a matrix`, rows: places, cols: d, values, tone: 'two-sided', axes: { x: 'Pixels', y: 'Places' }, lit: null };
    },
    /** One row forward and back, every number copied. slope: that of the middle weight of the followed filter. */
    inside(Z, row) {
      const middle = k * size + (size >> 1);
      net.start();
      const loss = net.crossEntropy(s.f(net.rows(Z, d, row, row + 1)), [y[row]]);
      net.backward(loss);
      return { row, loss: loss.item(), shares: Float64Array.from(loss.aux.subarray(0, classes)), sums: see.sum1.data.slice(k * places, (k + 1) * places), maps: see.map1.data.slice(0, few * places), zero: see.map1.data.reduce((t, v) => t + (v === 0 ? 1 : 0), 0), all: see.map1.size,
        error: see.sum1.grad.slice(k * places, (k + 1) * places), slope: c1.W.grad[middle] };
    },
    maps: (maps) => ({ title: 'Maps', w: mw, h: mh, count: few, values: grey(maps), captions: filterNames }),
    /** The slope of the same weight, as it stands in the gradient now. */
    slope: () => c1.W.grad[k * size + (size >> 1)],
    map: (values, title) => ({ title, rows: mh, cols: mw, values: Float32Array.from(values), tone: 'two-sided', numbers: mw <= 10 }),
    why: (row) => ({ title: 'Pixels that decided', rows: h, cols: w, values: Float32Array.from(decided(s, X.subarray(row * d, row * d + d))), tone: 'two-sided' }),
    shares: (P, truth) => ({ title: 'Shares', limit: 1, items: Array.from({ length: Math.min(classes, 40) }, (_, c) => ({ label: short(c), value: P[c], tone: c === truth ? 'good' : 'quiet' })) }),
    /** Rows kept aside that are read wrong, at most 24. */
    wrong(Z, rows) {
      const found = [], said = [], some = rows.length > 600 ? rows.subarray(0, 600) : rows;
      net.inChunks(some.length, partOf(s), (a, b) => { const z = s.f(net.batch(Z, d, some, a, b)).data; for (let i = a; i < b && found.length < 24; i++) { const c = best(z, (i - a) * classes, classes); if (c !== y[some[i]]) { found.push(some[i]); said.push(c); } } });
      if (!found.length || h === 1) return null;
      const values = new Float64Array(found.length * d);
      found.forEach((row, i) => values.set(Z.subarray(row * d, row * d + d), i * d));
      return { title: 'Read wrong', w, h, count: found.length, values: grey(values), captions: found.map((row, i) => `${short(y[row])}, read as ${short(said[i])}`) };
    },
  };
}

/* ── Training ── */
function* train({ X, y, n, d, classes, names, params, way, rng, look, data }) {
  const [w, h] = pictureOf(d, data), { rounds } = params, table = h === 1;
  let most = Math.abs(data?.most ?? 0);
  if (!most && !table) for (let i = 0; i < X.length; i++) most = Math.max(most, Math.abs(X[i]));
  const s = build({ w, h, classes, filters: params.filters, window: Number(params.window), pool: params.pool, ...(table ? spread(X, n, d) : { mean: [0], scale: [most || 1] }) }, rng.fork('weights'));
  const { net } = s, Z = scaled(s, X), layers = plan(s);
  if (data?.start?.length === net.size) net.theta.set(data.start);   // given first weights: for the comparison with PyTorch
  const all = rng.fork('aside').order(n), cut = n >= 50 ? Math.round(n * params.aside) : 0, held = all.slice(0, cut), order = all.slice(cut), m = order.length;
  const size = Math.min(m, params.size), many = Math.ceil(m / size), total = rounds * many, rate = params[RATE[way]], go = makeOptimiser(STEPS[way], { rate }, net.size);
  const some = Int32Array.from(someRows(m, 500), (i) => order[i]), chance = rng.fork('order'), before = new Float64Array(net.size), heavy = 2.5e8 / (4 * layers.products);
  const paint = look ? painter(s, { X, y, names }) : null, keep = look ? thin(rounds, 90) : null, middle = Math.round(rounds / 2), watched = order[0], k = look ? paint.follow(Z, watched) : 0;
  let step = 0, work = 0, now, checked;
  const test = () => { now = measure(s, Z, y, some); checked = cut ? measure(s, Z, y, held) : null; };
  const valuesOf = () => (checked ? { loss: now.loss, held: checked.loss, right: checked.right } : { loss: now.loss });
  const right = () => (checked ? ` Of ${cut} rows kept aside ${say(100 * checked.right)} % are read right.` : ` ${say(100 * now.right)} % of the rows are read right.`);
  const rest = (one, map = true) => ({ ...(map ? { 'matrix:map': { ...paint.map(one.sums, `Map of filter ${k}`), lit: null } } : {}), 'pictures:filters': paint.filters(), 'pictures:maps': paint.maps(one.maps), bars: paint.shares(one.shares, y[one.row]), 'matrix:why': paint.why(one.row), ...(cut ? { 'pictures:wrong': paint.wrong(Z, held) } : {}) });
  test();
  const first = now.loss;
  if (look) {
    const one = paint.inside(Z, watched), shared = paint.shared();
    if (yield { phase: 'start', step: 0, of: rounds, say: `${table ? `The ${d} columns are read as one row` : `The ${d} columns are a picture of ${w} × ${h}`}. ${net.size} numbers to learn: weights start at random, fixed numbers at 0.${right()}`, eq: 'conv', put: { k }, values: valuesOf(),
      views: { 'matrix:picture': paint.picture(watched), 'matrix:map': paint.map(new Float32Array(one.sums.length), `Map of filter ${k}`), ...(shared ? { 'matrix:shared': shared } : {}), ...rest(one, false) } }) return s;
  } else if (yield { phase: 'start', step: 0, of: rounds, values: valuesOf() }) return s;

  for (let round = 1; round <= rounds; round++) {
    const close = look && (round <= 2 || round === middle), old = now.loss;
    let stop = false;
    before.set(net.theta);
    chance.shuffle(order);
    for (let from = 0; from < m && !stop; from += size) {
      const to = Math.min(m, from + size), one = close && from === 0 ? paint.inside(Z, watched) : null, walk = gradient(s, Z, y, order, from, to);
      let part = walk.next();
      for (; !part.done; part = walk.next()) {
        work += part.value;
        if (!look && work > heavy) { work = 0; if (yield { phase: 'step', step: round - 1, of: rounds, values: valuesOf() }) { stop = true; break; } }
      }
      if (stop) break;                                   // half a gradient is no gradient: this step is left out
      if (one) { for (const frame of closeUp(one, part.value, to - from, paint.slope(), round === 1)) if (yield { step: round - 1, of: rounds, values: valuesOf(), ...frame }) { stop = true; break; } }
      if (stop) break;
      go(net.theta, net.grad, params.fall ? schedules.cosine(step, total, rate) : rate);
      step++;
    }
    if (stop) return s;
    test();
    const lost = !(now.loss < 1e4 * (first + 1)) || !Number.isFinite(norm(net.theta)), over = lost || round === rounds;
    if (lost) { net.theta.set(before); test(); }
    if (!look) { if (over || round % Math.ceil(rounds / 100) === 0) { work = 0; if (yield { phase: over ? 'done' : 'step', step: round, of: rounds, values: valuesOf() }) return s; } if (over) return s; continue; }
    if (!close && !over && !keep(round)) continue;
    const views = { 'matrix:picture': { lit: null }, ...(paint.shared() ? { 'matrix:shared': { lit: null, ...(close || over ? paint.shared() : {}) } } : {}), ...rest(paint.inside(Z, watched)) };
    const eta = say(params.fall ? schedules.cosine(step - 1, total, rate) : rate), frame = { phase: over ? 'done' : 'step', step: round, of: rounds, values: valuesOf(), views };
    if (lost) Object.assign(frame, { say: 'The steps are too long: the loss explodes instead of falling. The weights of the round before are kept. Take a smaller learning rate.', eq: way, put: { eta: rate } });
    else if (over) Object.assign(frame, { say: `After ${round} rounds and ${step} steps the mean loss is ${say(now.loss)}, from ${say(first)} at the start.${right()}`, eq: 'loss', put: { '\\mathcal L': say(now.loss) } });
    else Object.assign(frame, { say: `Round ${round}: ${many === 1 ? `one step with all ${m} rows` : `${many} steps with ${size} ${size === 1 ? 'row' : 'rows'} each${m % size ? `, ${m % size} in the last` : ''}`}. The mean loss ${sayPair(old, now.loss)}.${right()}`, eq: way, put: { eta } });
    if (yield frame || over) return s;
  }
  return s;

  // What happens to one row before the step: the filter walks, the map is pooled, the shares, and the error on its way back.
  function* closeUp(one, loss, rows, slope, long) {
    const { k: [kh, kw], map: [mh, mw], cut: [ph, pw], out: [oh, ow] } = layers.one, sums = one.sums, filled = new Float32Array(sums.length), truth = y[one.row], top = best(one.shares, 0, classes), shared = mh * mw * d <= 12000;
    const places = [], across = Math.ceil(mw / 8), down = Math.ceil(mh / 7);
    if (long) for (let c = 0; c < mw; c += across) places.push([0, c]);
    if (long) for (let r = 1; r < mh; r += down) places.push([r, Math.floor(mw / 2)]);
    else { const most = best(sums, 0, sums.length); places.push([Math.floor(most / mw), most % mw]); }   // later on: where the sum is greatest
    if (!places.some(([r, c]) => r === mh - 1 && c === mw - 1)) places.push([mh - 1, mw - 1]);
    for (const [r, c] of places) {
      const at = r * mw + c, lit = paint.under(r, c);
      for (let i = 0; i <= at; i++) filled[i] = sums[i];
      yield { phase: 'walk', say: `Filter ${k} at row ${r + 1}, column ${c + 1}: ${kh * kw} products and the fixed number add up to ${say(sums[at])}.`, eq: 'conv', put: { k, r: r + 1, c: c + 1, z: say(sums[at]) },
        views: { 'matrix:picture': { lit }, 'matrix:map': { ...paint.map(filled, `Map of filter ${k}`), lit: [[r, c]] }, ...(shared ? { 'matrix:shared': { lit: lit.map(([u, v]) => [at, u * w + v]) } } : {}) } };
    }
    yield { phase: 'pool', say: `ReLU sets ${one.zero} of ${one.all} sums to 0. ${ph * pw > 1 ? `Then ${ph * pw} cells become one, and each map shrinks from ${mh} × ${mw} to ${oh} × ${ow}.` : 'The maps have only one cell, so there is nothing to pool.'}`, eq: s.pool === 'mean' ? 'mean' : 'pool', put: { z: say(sums[0]), a: say(Math.max(0, sums[0])) },
      views: { 'matrix:picture': { lit: null }, 'pictures:maps': paint.maps(one.maps), 'matrix:map': { lit: null }, ...(shared ? { 'matrix:shared': { lit: null } } : {}) } };
    yield { phase: 'decide', say: `${top === truth ? `The net says ${paint.short(top)} with ${say(100 * one.shares[top])} %, and that is right` : `The net says ${paint.short(top)} with ${say(100 * one.shares[top])} %, true is ${paint.short(truth)} with ${say(100 * one.shares[truth])} %`}. That costs ${say(one.loss)}. The mean over ${rows} rows is ${say(loss)}.`, eq: 'loss', put: { p_y: say(one.shares[truth]), '\\mathcal L': say(one.loss) }, views: { bars: paint.shares(one.shares, truth) } };
    yield { phase: 'back', say: `The error goes back to map ${k}. Its ${mh * mw} places add up to the slope of the middle weight: ${say(one.slope)}. For the whole batch it is ${say(slope)}.`, eq: 'slope', put: { k, g: say(one.slope) }, views: { 'matrix:map': paint.map(one.error, `Error on map ${k}`) } };
  }
}

const plain = ({ w, h, classes, filters, window, pool, mean, scale, net }) => ({ w, h, classes, filters, window, pool, mean: Array.from(mean), scale: Array.from(scale), theta: net.save().theta });
function revive(json) { const s = build(json); s.net.load(json); return s; }
/** Nanoseconds for one row, there and back, as if it were a picture: the most that d columns can need. */
const opsOf = ({ d, classes, params: { filters: F, window } }) => 5 * (d * Number(window) ** 2 * F * (1 + F / 2) + F * Math.max(1, d / 2) * classes) + 60 * d * F + 400;

/* ── Learning in pieces, from a file of any size ── */
const stream = inPieces({
  steps: STEPS, rates: RATE, plain, revive, scaled, ops: opsOf,
  open({ d, classes, params, stats, rng }) {             // the greatest number of the file gives the scale of a picture, a table is brought to mean 0 and spread 1
    const [w, h] = pictureOf(d), most = h > 1 ? Math.max(...Array.from(stats.max, Math.abs), ...Array.from(stats.min, Math.abs)) || 1 : 0;
    return build({ w, h, classes, filters: params.filters, window: Number(params.window), pool: params.pool, ...(most ? { mean: [0], scale: [most] } : { mean: Array.from(stats.mean), scale: Array.from(stats.scale) }) }, rng.fork('weights'));
  },
  lossOf: (s, Z, y, order, from, to) => s.net.crossEntropy(s.f(s.net.batch(Z, s.w * s.h, order, from, to)), s.net.batch(y, 1, order, from, to)),
  draw(s, { sample, names }) {                           // one row of the sample is watched for the whole run
    const paint = painter(s, { X: sample.X, y: sample.y, names }), Z = scaled(s, sample.X, 0, s.w * s.h);
    paint.follow(Z, 0);
    const next = () => { const one = paint.inside(Z, 0), shared = paint.shared(); return { 'pictures:filters': paint.filters(), 'pictures:maps': paint.maps(one.maps), bars: paint.shares(one.shares, sample.y[0]), 'matrix:why': paint.why(0), ...(shared ? { 'matrix:shared': shared } : {}) }; };
    return { next, first: () => ({ 'matrix:picture': paint.picture(0), ...next() }) };
  },
});

export default {
  slug: 'convolutional-network',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [2, 1024] },
  params: [
    { id: 'filters', label: 'Filters', sign: 'F', kind: 'whole', min: 1, max: 32, step: 1, def: 8, say: 'Patterns the first layer looks for. The second layer has twice as many.' },
    { id: 'window', label: 'Size of a filter', kind: 'choice', choices: [['3', '3 × 3'], ['5', '5 × 5']], def: '3', say: 'How much of the picture one filter sees at a time.' },
    { id: 'pool', label: 'Pooling', kind: 'choice', choices: [['max', 'greatest'], ['mean', 'mean']], def: 'max', say: 'What is kept of four neighbouring cells.' },
    { id: 'pace', label: 'Learning rate of Adam', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.1, step: 0.0001, def: 0.005, log: true, ways: ['adam'], say: 'About how far each weight moves in one step.' },
    { id: 'push', label: 'Learning rate with momentum', sign: '\\eta', kind: 'number', min: 0.0005, max: 0.5, step: 0.0005, def: 0.05, log: true, ways: ['momentum'], say: 'Momentum makes steps about ten times as long, so this rate is smaller.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 2, step: 0.001, def: 0.2, log: true, ways: ['batch'], say: 'How far each step goes.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 200, step: 1, def: 15, say: 'How many times all rows are seen.' },
    { id: 'size', label: 'Rows in a batch', sign: '|B|', kind: 'whole', min: 1, max: 512, step: 1, def: 32, say: 'Few rows make quick steps that shake, many rows make calm ones.' },
    { id: 'fall', label: 'Let the rate fall', kind: 'switch', def: true, say: 'The steps become shorter along a cosine, so the shaking ends.' },
    { id: 'aside', label: 'Rows kept aside', kind: 'number', min: 0, max: 0.3, step: 0.05, def: 0.1, say: 'This share of the training rows is never learned. It only tests the net after every round.' },
  ],
  ways: [
    { id: 'adam', label: 'Adam', say: 'Every weight gets a step length of its own.' },
    { id: 'momentum', label: 'Momentum', say: 'Each step keeps nine tenths of the last one.' },
    { id: 'batch', label: 'Small batches', say: 'A few random rows decide each step.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, classes = 2, look }) {
    const F = params.filters, k = Number(params.window) ** 2, flat = F * Math.max(1, d / 2), count = (k + 1) * F + (k * F + 1) * 2 * F + (flat + 1) * classes, one = 0.34 * opsOf({ d, classes, params }) + 8 * d * F + 2400;
    const cells = d * F, rows = Math.min(partOf({ w: d, h: 1, filters: F }), Math.max(params.size, Math.min(n, 500))), steps = params.rounds * Math.ceil(n / params.size);
    return { ops: params.rounds * (n + Math.min(n, 1000)) * one + steps * (12 * count + 4000) + 4 * n * d + (look ? 100 * (4 * one + 40 * d * d + 2e5) : 0) + 1e6,
      bytes: 8 * (n * d + 8 * count + 9 * rows * cells * 2 + 64 * d * F) + 12 * n + 5e6 + (look ? 3e7 : 0) };
  },
  grads({ X, y, n, d, classes, rng, data }) {
    const [w, h] = pictureOf(d, data), rows = Math.min(n, 12), order = Int32Array.from({ length: rows }, (_, i) => i);
    return ['max', 'mean'].map((pool) => {
      const s = build({ w, h, classes, filters: 2, window: 3, pool, ...(h === 1 ? spread(X, n, d) : { mean: [0], scale: [data?.most ?? 1] }) }, rng), Z = scaled(s, X);
      return asFunction(`mean loss, pooling by the ${pool === 'max' ? 'greatest' : 'mean'}`, s.net, () => s.net.crossEntropy(s.f(s.net.batch(Z, d, order, 0, rows)), s.net.batch(y, 1, order, 0, rows)));
    });
  },
  train,
  predict,
  proba,
  decided,
  save: plain,
  load: revive,
  stream,
};
