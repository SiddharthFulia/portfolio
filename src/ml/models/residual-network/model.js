// A residual network: every block adds something to what comes in, instead of replacing it: h ← h + τ·φ(W·h + b).
// Without the sums it is a plain deep net of the same size: h ← φ(W·h + b). Both are trained side by side while somebody looks.
//
// What save() gives, and the order of `theta` (each part row by row):
//   first layer (d × m), its fixed numbers (m), then for each block its weights (m × m) and fixed numbers (m), last layer (m × classes), fixed numbers.
//   PyTorch: linear.weight.T, linear.bias, layer after layer.
import { apply, spread } from '../../core/data.js';
import { fieldOf, fitTo, say, sayPair, someRows, thin } from '../../core/fit.js';
import { eigSym } from '../../core/linalg.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet, norm } from '../../core/nn/index.js';
import { inPieces } from '../_pieces/classes.js';

const STEPS = { batch: 'gd', momentum: 'momentum', adam: 'adam' };
const RATE = { batch: 'rate', momentum: 'push', adam: 'pace' };
const FINE = 16;                                         // pieces of a block when its equation is solved finely

/** The net with its first weights. hop: length of a block, only used by the sums. */
function build(s, rng = makeRng(1)) {
  const net = makeNet({ rng }), { d, width, sums, act, hop } = s, see = { states: [] };
  const into = net.dense(d, width), blocks = Array.from({ length: s.depth }, () => net.dense(width, width, { start: act === 'relu' ? 'he' : 'xavier' })), out = net.dense(width, s.classes);
  const f = (x) => {                                     // `see.states` keeps the row after every block, until the next start()
    let h = into(x);
    see.states = [h];
    for (const block of blocks) {
      const g = net.activate(act, block(h));
      h = sums ? net.add(h, hop === 1 ? g : net.scale(g, hop)) : g;
      see.states.push(h);
    }
    return (see.out = out(h));
  };
  return { d, classes: s.classes, depth: s.depth, width, sums, act, hop, mean: s.mean, scale: s.scale, net, f, see, blocks, out };
}
const best = (x, at, k) => { let c = 0; for (let j = 1; j < k; j++) if (x[at + j] > x[at + c]) c = j; return c; };
const lossOf = (s, Z, y, rows, a, b) => s.net.crossEntropy(s.f(s.net.batch(Z, s.d, rows, a, b)), s.net.batch(y, 1, rows, a, b));

/** Mean loss and share of right answers on some rows, without learning. */
function measure(s, Z, y, rows) {
  const k = s.classes;
  let loss = 0, right = 0;
  s.net.inChunks(rows.length, 512, (a, b) => {
    const z = s.f(s.net.batch(Z, s.d, rows, a, b));
    loss += s.net.crossEntropy(z, s.net.batch(y, 1, rows, a, b)).item() * (b - a);
    for (let i = a; i < b; i++) if (best(z.data, (i - a) * k, k) === y[rows[i]]) right++;
  });
  return { loss: loss / rows.length, right: right / rows.length };
}
/** Length of the gradient that arrives at the state after every block: [in front of block 1, after block 1, …]. Uses the gradient memory. */
function arriving(s, Z, y, rows) {
  s.net.start();
  s.net.backward(lossOf(s, Z, y, rows, 0, rows.length));
  return Float64Array.from(s.see.states, (h) => norm(h.grad));
}
function proba(s, X, n) {
  const { net, d, classes } = s, out = new Float64Array(n * classes);
  net.inChunks(n, 512, (a, b) => out.set(net.softmax(s.f(net.rows(apply(X.subarray(a * d, b * d), b - a, d, s), d, 0, b - a))).data, a * classes));
  return out;
}
const predict = (s, X, n) => { const P = proba(s, X, n); return Float64Array.from({ length: n }, (_, i) => best(P, i * s.classes, s.classes)); };

/** Which columns decided about one row: the slope of the lead (winning output minus the second one) by every column, on the scale of the net. */
function decided(s, row) {
  const { net, classes, d } = s;
  net.start();
  const x = net.input(apply(row, 1, d, s), [1, d], { grad: true }), z = s.f(x), first = best(z.data, 0, classes), sign = new Float64Array(classes);
  let second = first === 0 ? 1 : 0;
  for (let j = 0; j < classes; j++) if (j !== first && z.data[j] > z.data[second]) second = j;
  sign[first] = 1; sign[second] = -1;
  net.backward(net.sum(net.mul(z, net.input(sign, [1, classes]))));
  return Float64Array.from(x.grad);
}

/** The move of one block for the state h, in plain numbers: f(h) = φ(W·h + b). */
function pushOf(s, l, h, out = new Float64Array(s.width)) {
  const { W, b } = s.blocks[l], m = s.width;
  for (let j = 0; j < m; j++) { let z = b.data[j]; for (let i = 0; i < m; i++) z += h[i] * W.data[i * m + j]; out[j] = s.act === 'relu' ? Math.max(0, z) : Math.tanh(z); }
  return out;
}
/** The state after all blocks when each of them is cut into `parts` shorter steps. Gives every state on the way. */
function solved(s, start, parts) {
  const way = [Float64Array.from(start)], g = new Float64Array(s.width);
  for (let l = 0; l < s.depth; l++) for (let p = 0; p < parts; p++) { const h = way.at(-1).slice(); pushOf(s, l, h, g); for (let j = 0; j < h.length; j++) h[j] += (s.hop / parts) * g[j]; way.push(h); }
  return way;
}

/* ── The pictures ── */
const tone = (c) => 'abcdefgh'[c % 8];
function painter(s, { X, y, n, d, columns, names, show, rounds }, Z, watched) {
  const { classes, width: m, depth: L } = s, flat = d === 1, [i, j] = show, rows = someRows(n, 1200), short = (c) => (names[c].length > 16 ? `${names[c].slice(0, 15)}…` : names[c]);
  const x = Float64Array.from(rows, (r) => X[r * d + i]), up = Float64Array.from(rows, (r) => (flat ? y[r] : X[r * d + j])), box = fitTo({ x, y: up }, { air: flat ? 0.12 : 0.06 });
  const few = Int32Array.from([watched, ...Array.from(someRows(n, 14)).filter((r) => r !== watched).slice(0, 13)]), called = [s.sums ? 'with sums' : 'without sums', s.sums ? 'without sums' : 'with sums'];
  const blocks = Float64Array.from({ length: L + 1 }, (_, l) => l), time = Float64Array.from({ length: rounds + 1 }, (_, t) => t), curves = [0, 1].map(() => new Float64Array(rounds + 1));
  let E = null;                                          // the two directions of the picture, kept steady from frame to frame
  const dot = (a, b) => { let t = 0; for (let q = 0; q < m; q++) t += a[q] * b[q]; return t; };
  return {
    short, called,
    plane(whole) {
      let P = null;                                      // the shares are worked out once, for the class and for how sure it is
      const field = fieldOf((Q, q) => { P = proba(s, Q, q); return Float64Array.from({ length: q }, (_, a) => best(P, a * classes, classes)); }, box, 48, flat ? 12 : 36, { d, show: flat ? [0, 0] : show, base: s.mean, classes: true, proba: () => P, k: classes });
      return { title: 'Borders', ...(whole ? { points: { x, y: up, c: Float64Array.from(rows, (r) => y[r]) }, axes: { x: columns[i], y: flat ? 'class' : columns[j] }, marks: [{ x: X[watched * d + i], y: flat ? y[watched] : X[watched * d + j], label: 'watched row', tone: 'main' }] } : {}), field };
    },
    /** States of the few rows after every block: [block][row × m]. */
    states() {
      s.net.start({ train: false });
      s.f(s.net.batch(Z, d, few, 0, few.length));
      return s.see.states.map((h) => Float64Array.from(h.data));
    },
    /** The rows on their way through the blocks up to `to`, in the two directions in which they differ most. The arrows are those of one block. */
    flow(states, to, at) {
      const many = few.length, mean = new Float64Array(m), C = new Float64Array(m * m), count = many * (L + 1);
      for (const h of states) for (let q = 0; q < h.length; q++) mean[q % m] += h[q] / count;
      for (const h of states) for (let r = 0; r < many; r++) for (let a = 0; a < m; a++) { const v = h[r * m + a] - mean[a]; for (let b = 0; b < m; b++) C[a * m + b] += (v * (h[r * m + b] - mean[b])) / count; }
      const { vectors } = eigSym(C, m);
      let now = [vectors.slice(0, m), vectors.slice(m, 2 * m)];
      if (E) {
        if (Math.abs(dot(E[0], now[1])) > Math.abs(dot(E[0], now[0]))) now = [now[1], now[0]];
        now = now.map((e, q) => (dot(e, E[q]) < 0 ? e.map((v) => -v) : e));
      }
      E = now;
      const place = (h, from = 0) => E.map((e) => { let t = 0; for (let q = 0; q < m; q++) t += e[q] * (h[from + q] - mean[q]); return t; });
      const ways = Array.from(few, (_, r) => states.map((h) => place(h, r * m))), fine = s.sums ? solved(s, states[0].subarray(0, m), FINE).filter((_, q) => q % 4 === 0).map((h) => place(h)) : null, named = new Set();
      const b = fitTo([...ways, ...(fine ? [fine] : [])], { air: 0.08 }), w = 15, h = 11, dx = new Float32Array(w * h), dy = new Float32Array(w * h), p = new Float64Array(m), g = new Float64Array(m);
      for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) {
        const u = b.x0 + ((q + 0.5) / w) * (b.x1 - b.x0), v = b.y0 + ((r + 0.5) / h) * (b.y1 - b.y0);
        for (let a = 0; a < m; a++) p[a] = mean[a] + u * E[0][a] + v * E[1][a];
        pushOf(s, at - 1, p, g);
        for (let a = 0; a < m; a++) { const move = s.sums ? s.hop * g[a] : g[a] - p[a]; dx[r * w + q] += move * E[0][a]; dy[r * w + q] += move * E[1][a]; }
      }
      const paths = ways.map((points, r) => { const c = y[few[r]], first = r > 0 && !named.has(c) && named.add(c); return { points: points.slice(0, to + 1), tone: r ? tone(c) : 'main', ...(r === 0 ? { label: 'watched row' } : first ? { label: short(c) } : {}) }; });
      if (fine) paths.push({ points: fine.slice(0, Math.max(1, to * (FINE / 4) + 1)), tone: 'quiet', dash: true, label: 'watched row, solved finely' });
      return { title: 'Way of the rows', x: [b.x0, b.x1], y: [b.y0, b.y1], axes: { x: 'first direction', y: 'second direction' }, arrows: { w, h, dx, dy }, paths };
    },
    /** Lengths of the gradient by block, as powers of ten. from: blocks that are not reached yet on the way back are left out. */
    arrive: (own, other, from = 0) => ({ title: 'Gradient by block', x: blocks, span: [0, L], axes: { x: 'block', y: 'length, power of ten' }, at: from,
      lines: [own, other].filter(Boolean).map((a, q) => { const there = blocks.filter((l) => l >= from && a[l] > 0); return { label: called[q], tone: q ? 'quiet' : 'main', x: there, y: there.map((l) => Math.log10(a[l])) }; }) }),
    both(round, own, other) {
      curves[0][round] = own; curves[1][round] = other;
      return { title: 'Loss of both nets', x: time, axes: { x: 'round', y: 'loss' }, lines: curves.map((c, q) => ({ label: called[q], tone: q ? 'quiet' : 'main', y: c.slice(0, round + 1) })) };
    },
  };
}

/* ── Training ── */
function* train({ X, y, n, d, classes, names, columns, params, way, rng, look, show, data }) {
  const { rounds } = params, picture = data?.picture, most = picture ? Math.abs(data.most ?? 0) || X.reduce((a, v) => Math.max(a, Math.abs(v)), 0) || 1 : 0;
  const aim = picture ? { mean: new Float64Array(d), scale: new Float64Array(d).fill(most) } : spread(X, n, d);
  const s = build({ d, classes, depth: params.depth, width: params.width, sums: params.sums, act: params.act, hop: params.hop, ...aim }, rng.fork('weights')), { net } = s, L = s.depth;
  if (data?.start?.length === net.size) net.theta.set(data.start);   // given first weights: for the comparison with PyTorch
  const Z = apply(X, n, d, s), size = Math.min(n, params.size), many = Math.ceil(n / size), total = rounds * many, rate = params[RATE[way]], go = makeOptimiser(STEPS[way], { rate }, net.size);
  const order = Int32Array.from({ length: n }, (_, i) => i), some = someRows(n, 2000), probe = Int32Array.from(someRows(n, 200)), chance = rng.fork('order'), before = new Float64Array(net.size), heavy = 3e7;
  // The twin: the same first weights, the same batches, but without the sums (or with them, if this net has none). Only for the pictures.
  const twin = look ? build({ ...s, sums: !s.sums }) : null, goTwin = look ? makeOptimiser(STEPS[way], { rate }, net.size) : null, old = look ? new Float64Array(net.size) : null;
  if (twin) twin.net.theta.set(net.theta);
  const watched = order[0], paint = look ? painter(s, { X, y, n, d, columns, names, show, rounds }, Z, watched) : null, keep = look ? thin(rounds, 70) : null, middle = Math.round(rounds / 2);
  let now = measure(s, Z, y, some), other = look ? measure(twin, Z, y, some) : null, step = 0, work = 0, alive = true;
  const first = now.loss, valuesOf = () => (look ? { loss: now.loss, right: now.right, twin: other.right } : { loss: now.loss, right: now.right });
  const views = (round, extra = {}) => ({ flow: paint.flow(paint.states(), L, Math.ceil(L / 2)), 'series:arrive': paint.arrive(arriving(s, Z, y, probe), arriving(twin, Z, y, probe)), plane: paint.plane(round === 0), 'series:both': paint.both(round, now.loss, other.loss), ...extra });
  const share = (v) => `${say(100 * v)} %`, scores = () => `${share(now.right)} of the rows are right, ${share(other.right)} ${paint.called[1]}.`;
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `${L} ${L === 1 ? 'block' : 'blocks'}, ${net.size} numbers to learn: weights start at random, fixed numbers at 0. ${scores()}`, eq: s.sums ? 'block' : 'plain', put: { l: 1 }, values: valuesOf(), views: views(0) }
    : { phase: 'start', step: 0, of: rounds, values: valuesOf() }) return s;

  for (let round = 1; round <= rounds; round++) {
    const close = look && (round === 1 || round === middle), was = now.loss;
    before.set(net.theta);
    if (close) for (const frame of closeUp(round === 1)) if (yield { step: round - 1, of: rounds, values: valuesOf(), ...frame }) return s;
    chance.shuffle(order);
    if (look) old.set(twin.net.theta);
    for (let from = 0; from < n; from += size) {
      const to = Math.min(n, from + size), eta = params.fall ? schedules.cosine(step, total, rate) : rate;
      net.start();
      net.backward(lossOf(s, Z, y, order, from, to));
      go(net.theta, net.grad, eta);
      if (look && alive) { twin.net.start(); twin.net.backward(lossOf(twin, Z, y, order, from, to)); goTwin(twin.net.theta, twin.net.grad, eta); }
      step++;
      work += (to - from) * net.size;
      if (!look && work > heavy && to < n) { work = 0; if (yield { phase: 'step', step: round - 1, of: rounds, values: valuesOf() }) return s; }
    }
    now = measure(s, Z, y, some);
    const wild = (q, t) => !(q.loss < 1e4 * (first + 1)) || !Number.isFinite(norm(t)), lost = wild(now, net.theta), over = lost || round === rounds;
    if (lost) { net.theta.set(before); now = measure(s, Z, y, some); }
    if (look && alive) { other = measure(twin, Z, y, some); if (wild(other, twin.net.theta)) { alive = false; twin.net.theta.set(old); other = measure(twin, Z, y, some); } }   // the twin stays where it was
    if (!look) { if (over || round % Math.ceil(rounds / 100) === 0) { work = 0; if (yield { phase: over ? 'done' : 'step', step: round, of: rounds, values: valuesOf() }) return s; } if (over) return s; continue; }
    if (!close && !over && !keep(round)) { paint.both(round, now.loss, other.loss); continue; }
    const eta = say(params.fall ? schedules.cosine(step - 1, total, rate) : rate), frame = { phase: 'step', step: round, of: rounds, values: valuesOf(), views: views(round) };
    if (lost) { yield { ...frame, phase: 'done', say: 'The steps are too long: the loss explodes instead of falling. The weights of the round before are kept. Take a smaller rate or shorter blocks.', eq: way, put: { eta: rate } }; return s; }
    if (yield { ...frame, say: `Round ${round}: ${many} ${many === 1 ? 'step' : 'steps'}. The mean loss ${sayPair(was, now.loss)}. ${scores()}`, eq: way, put: { eta } }) return s;
    if (!over) continue;
    if (s.sums) {
      const gap = compare();
      if (yield { phase: 'solve', step: round, of: rounds, say: `With every block cut into ${FINE} shorter steps, ${share(gap.same)} of ${gap.rows} rows keep their class. The end moves by ${share(gap.off)} of the way.`, eq: 'euler', put: { tau: say(s.hop) }, values: valuesOf() }) return s;
    }
    yield { phase: 'done', step: round, of: rounds, say: `After ${round} rounds the loss is ${say(now.loss)}, ${paint.called[1]} ${say(other.loss)}. ${scores()}`, eq: 'loss', put: { '\\mathcal L': say(now.loss) }, values: valuesOf() };
  }
  return s;

  // The same weights, but the equation between two blocks solved in short steps: how far is the net from it?
  function compare() {
    const rows = someRows(n, Math.max(20, Math.min(200, Math.floor(4e7 / (L * FINE * s.width ** 2))))), m = s.width, k = classes, { W, b } = s.out;
    net.start({ train: false });
    const z = Float64Array.from(s.f(net.batch(Z, d, rows, 0, rows.length)).data), start = Float64Array.from(s.see.states[0].data), end = Float64Array.from(s.see.states[L].data);
    let same = 0, off = 0, far = 0;
    for (let r = 0; r < rows.length; r++) {
      const h = solved(s, start.subarray(r * m, r * m + m), FINE).at(-1), o = Float64Array.from(b.data.subarray(0, k));
      for (let i = 0; i < m; i++) { for (let c = 0; c < k; c++) o[c] += h[i] * W.data[i * k + c]; off += (h[i] - end[r * m + i]) ** 2; far += (end[r * m + i] - start[r * m + i]) ** 2; }
      if (best(o, 0, k) === best(z, r * k, k)) same++;
    }
    return { rows: rows.length, same: same / rows.length, off: Math.sqrt(off / (far || 1)) };
  }

  // One row on its way through the blocks, what it costs, and the gradient on its way back.
  function* closeUp(long) {
    const states = paint.states(), m = s.width, at = (l) => states[l].subarray(0, m), between = (a, b) => { let t = 0; for (let q = 0; q < m; q++) t += (a[q] - b[q]) ** 2; return Math.sqrt(t); };
    const stops = (k) => Array.from(new Set(Array.from({ length: Math.min(L, k) }, (_, q) => Math.round(1 + (q * (L - 1)) / Math.max(1, Math.min(L, k) - 1)))));
    for (const l of stops(long ? 12 : 3)) yield { phase: 'forward', say: `Block ${l} ${s.sums ? 'adds a move of length' : 'puts the row down elsewhere, at a distance of'} ${say(between(at(l), at(l - 1)))}. The watched row is now ${say(between(at(l), at(0)))} away from its start.`,
      eq: s.sums ? 'block' : 'plain', put: { l }, views: { flow: paint.flow(states, l, l) } };
    net.start();
    const cost = lossOf(s, Z, y, [watched], 0, 1), p = Float64Array.from(cost.aux.subarray(0, classes)), top = best(p, 0, classes), truth = y[watched];
    yield { phase: 'decide', say: `The net says ${paint.short(top)} with ${share(p[top])}${top === truth ? ', and that is right' : `, true is ${paint.short(truth)} with ${share(p[truth])}`}. That costs ${say(cost.item())}.`, eq: 'loss', put: { p_y: say(p[truth]), '\\mathcal L': say(cost.item()) } };
    const own = arriving(s, Z, y, probe), its = arriving(twin, Z, y, probe);
    for (const l of stops(long ? 8 : 3).reverse().concat(0)) yield { phase: 'back', say: `On the way back, ${l ? `after block ${l}` : 'in front of block 1'}, the gradient has the length ${say(own[l])}. In the net ${paint.called[1]} it is ${say(its[l])}.`,
      eq: s.sums ? 'arrive' : 'fade', put: { l, '\\lVert \\delta_l \\rVert': say(own[l]) }, views: { 'series:arrive': paint.arrive(own, its, l) } };
  }
}

const plain = ({ d, classes, depth, width, sums, act, hop, mean, scale, net }) => ({ d, classes, depth, width, sums, act, hop, mean: Array.from(mean), scale: Array.from(scale), theta: net.save().theta });
function revive(json) { const s = build({ ...json, mean: Float64Array.from(json.mean), scale: Float64Array.from(json.scale) }); s.net.load(json); return s; }

const opsOf = ({ d, classes, params: { depth: L, width: m } }) => 7 * ((d + 1) * m + L * (m + 1) * m + (m + 1) * classes) + 40 * ((3 * L + 2) * m + classes);   // nanoseconds for one row, there and back

/* ── Learning in pieces, from a file of any size. Here the net learns alone, without its twin. ── */
const stream = inPieces({
  steps: STEPS, rates: RATE, plain, revive, lossOf, ops: opsOf,
  scaled: (s, X) => apply(X, X.length / s.d, s.d, s),
  open: ({ d, classes, params, stats, rng }) => build({ d, classes, depth: params.depth, width: params.width, sums: params.sums, act: params.act, hop: params.hop, mean: Float64Array.from(stats.mean), scale: Float64Array.from(stats.scale) }, rng.fork('weights')),
  draw(s, { sample: { X, y, n }, d, columns, names, show }) {
    const Z = apply(X, n, d, s), probe = Int32Array.from(someRows(n, 200)), paint = painter(s, { X, y, n, d, columns, names, show, rounds: 1 }, Z, 0);
    const views = (whole) => ({ flow: paint.flow(paint.states(), s.depth, Math.ceil(s.depth / 2)), 'series:arrive': paint.arrive(arriving(s, Z, y, probe), null), plane: paint.plane(whole) });
    return { first: () => views(true), next: () => views(false) };
  },
});

export default {
  slug: 'residual-network',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [1, 1024] },
  params: [
    { id: 'depth', label: 'Blocks', sign: 'L', kind: 'whole', min: 1, max: 30, step: 1, def: 12, say: 'How many layers stand one after the other. Try 4, 12 and 20.' },
    { id: 'sums', label: 'Add the input of each block', kind: 'switch', def: true, say: 'On: a residual net. Off: a plain deep net with the same weights. The other one always learns beside it.' },
    { id: 'width', label: 'Units in a layer', sign: 'm', kind: 'whole', min: 2, max: 64, step: 1, def: 8, say: 'With 2 units the picture shows the rows exactly as the net sees them.' },
    { id: 'hop', label: 'Length of a block', sign: '\\tau', kind: 'number', min: 0.05, max: 1, step: 0.05, def: 1, say: 'The sums take this part of what the block works out. Shorter steps follow the equation more closely.' },
    { id: 'act', label: 'Activation', sign: '\\varphi', kind: 'choice', choices: [['tanh', 'tanh'], ['relu', 'ReLU']], def: 'tanh', say: 'The bend in every unit.' },
    { id: 'pace', label: 'Learning rate of Adam', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.1, step: 0.0001, def: 0.01, log: true, ways: ['adam'], say: 'About how far each weight moves in one step.' },
    { id: 'push', label: 'Learning rate with momentum', sign: '\\eta', kind: 'number', min: 0.0005, max: 0.3, step: 0.0005, def: 0.03, log: true, ways: ['momentum'], say: 'Momentum makes steps about ten times as long, so this rate is smaller.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 1, step: 0.001, def: 0.1, log: true, ways: ['batch'], say: 'How far each step goes.' },
    { id: 'rounds', label: 'Rounds', kind: 'whole', min: 1, max: 500, step: 1, def: 60, say: 'How many times all rows are seen.' },
    { id: 'size', label: 'Rows in a batch', sign: '|B|', kind: 'whole', min: 1, max: 512, step: 1, def: 16, say: 'Few rows make quick steps that shake, many rows make calm ones.' },
    { id: 'fall', label: 'Let the rate fall', kind: 'switch', def: true, say: 'The steps become shorter along a cosine, so the shaking ends.' },
  ],
  ways: [
    { id: 'adam', label: 'Adam', say: 'Every weight gets a step length of its own.' },
    { id: 'momentum', label: 'Momentum', say: 'Each step keeps nine tenths of the last one.' },
    { id: 'batch', label: 'Small batches', say: 'A few random rows decide each step.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, classes = 2, look }) {
    const { depth: L, width: m } = params, one = 0.23 * opsOf({ d, classes, params }), count = (d + 1) * m + L * (m + 1) * m + (m + 1) * classes, units = (3 * L + 2) * m + classes, steps = params.rounds * Math.ceil(n / params.size), nets = look ? 2 : 1;
    const shown = look ? 20 * (2000 * (3 * count + 20 * units) + 400 * (7 * count + 60 * units) + 20 * m ** 3 + 300 * L * m * m) : 0;
    return { ops: nets * (params.rounds * (n * one + Math.min(n, 2000) * (0.5 * count + 5 * units)) + steps * (4.5 * count + 700 * L + 1000)) + 6 * n * d + shown + 1e7,
      bytes: 8 * (n * d + nets * (10 * count + 4 * Math.max(512, params.size) * (units + d))) + 12 * n + 5e6 + (look ? 3e7 : 0) };
  },
  grads({ X, y, n, d, classes, rng }) {
    const rows = Math.min(n, 30), order = Int32Array.from({ length: rows }, (_, i) => i), aim = spread(X, n, d);
    return [['with sums', true, 1], ['with sums and short blocks', true, 0.3], ['without sums', false, 1]].map(([name, sums, hop]) => {
      const s = build({ d, classes, depth: 4, width: 5, sums, act: 'tanh', hop, ...aim }, rng), Z = apply(X, rows, d, s);
      return asFunction(`mean loss of a net ${name}`, s.net, () => lossOf(s, Z, y, order, 0, rows));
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
