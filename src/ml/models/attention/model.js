// One head of attention on tasks that one look back can solve: find the value of a key, sort a short list, copy backwards.
// Every question looks at all items of a list: scores Q·Kᵀ, shares by softmax, and the answer is the mixture of the values V.
import { flowOf, fitTo, rk4, say, thin } from '../../core/fit.js';
import { makeOptimiser } from '../../core/optim.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet } from '../../core/nn/index.js';
import { planeOf, spotOf } from '../_sequences/flat.js';

const LETTERS = 'abcdefghij', NUMBERS = 16, MOST = 10, EXAM = 200;
const TASKS = {
  match: { asks: 10, first: 10, second: 10, says: 10, ask: (q) => LETTERS[q], item: (s, t) => `${LETTERS[s]}${t}`, out: String },
  sort: { asks: NUMBERS + 1, first: NUMBERS, second: 0, says: NUMBERS, ask: (q) => (q === NUMBERS ? 'start' : `after ${q}`), item: String, out: String },
  reverse: { asks: MOST, first: 10, second: MOST, says: 10, ask: (q) => `place ${q + 1}`, item: (s) => LETTERS[s], out: (y) => LETTERS[y] },
};
const worlds = [
  { id: 'match', kind: 'task', title: 'Find the key', about: 'Each item is a letter with a number, like c7. Asked for a letter, the head has to say its number.' },
  { id: 'sort', kind: 'task', title: 'Sort a list', about: 'The list holds different numbers from 0 to 15. Given the last number written, the head has to say the next larger one.' },
  { id: 'reverse', kind: 'task', title: 'Copy backwards', about: 'The list holds letters. Asked for a place, the head has to say the letter at the same place counted from the end.' },
];

/** m lists of T items, each with T questions: { q, s, t, y }, symbols as whole numbers. */
function lists(task, m, T, rng) {
  const size = m * T, q = new Int32Array(size), s = new Int32Array(size), t = new Int32Array(size), y = new Int32Array(size);
  for (let i = 0, at = 0; i < m; i++, at += T) {
    if (task === 'match') {
      const keys = rng.some(10, T), turn = rng.order(T);
      for (let j = 0; j < T; j++) { s[at + j] = keys[j]; t[at + j] = rng.int(10); }
      for (let j = 0; j < T; j++) { q[at + j] = s[at + turn[j]]; y[at + j] = t[at + turn[j]]; }
    } else if (task === 'sort') {
      const some = rng.some(NUMBERS, T), up = Int32Array.from(some).sort();
      for (let j = 0; j < T; j++) { s[at + j] = some[j]; y[at + j] = up[j]; q[at + j] = j ? up[j - 1] : NUMBERS; }
    } else {
      for (let j = 0; j < T; j++) { s[at + j] = rng.int(10); t[at + j] = j; q[at + j] = j; }
      for (let j = 0; j < T; j++) y[at + j] = s[at + T - 1 - j];
    }
  }
  return { q, s, t, y, m, T, asked: T };
}

/** The head. Its numbers in theta: the vectors of the items (first sign, second sign), those of the questions, Q, K, V, (u), O and its b. */
function build({ task, way, length, width }, rng = makeRng(1)) {
  const t = TASKS[task], net = makeNet({ rng }), free = { bias: false };
  const first = net.embedding(t.first, width, { name: 'first' }), second = t.second ? net.embedding(t.second, width, { name: 'second' }) : null, asks = net.embedding(t.asks, width, { name: 'question' });
  const Q = net.dense(width, width, { ...free, name: 'Q' }), K = net.dense(width, width, { ...free, name: 'K' }), V = net.dense(width, width, { ...free, name: 'V' });
  const u = way === 'additive' ? net.dense(width, 1, { ...free, name: 'u' }) : null, O = net.dense(width, t.says, { name: 'O' });
  const times = way === 'scaled' ? 1 / Math.sqrt(width) : 1, seen = {};
  const far = (many, asked, T) => {                      // which question and which item stand behind each pair, for the additive score
    const a = new Int32Array(many * asked * T), b = new Int32Array(many * asked * T);
    for (let m = 0, i = 0; m < many; m++) for (let j = 0; j < asked; j++) for (let k = 0; k < T; k++, i++) { a[i] = m * asked + j; b[i] = m * T + k; }
    return [a, b];
  };
  const f = ({ q, s, t: two, m, T, asked }) => {
    const x = second ? net.add(first(s, [m, T]), second(two, [m, T])) : first(s, [m, T]);
    seen.Q = Q(asks(q, [m, asked])); seen.K = K(x); seen.V = V(x);
    if (u) {
      const [a, b] = far(m, asked, T), sum = net.add(net.embed(net.reshape(seen.Q, [m * asked, width]), a), net.embed(net.reshape(seen.K, [m * T, width]), b));
      seen.S = net.reshape(u(net.tanh(sum)), [m, asked, T]);
    } else seen.S = net.scale(net.matmul(seen.Q, seen.K, true), times);
    seen.A = net.softmax(seen.S);
    seen.C = net.matmul(seen.A, seen.V);
    return net.reshape(O(seen.C), [m * asked, t.says]);
  };
  return { task, way, length, width, beta: times, net, f, seen };
}
const best = (x, at, k) => { let c = 0; for (let j = 1; j < k; j++) if (x[at + j] > x[at + c]) c = j; return c; };

/** Mean loss and share of right answers on lists that are not learned from. */
function exam(s, set) {
  s.net.start({ train: false });
  const z = s.f(set), loss = s.net.crossEntropy(z, set.y).item(), k = z.last;
  let right = 0;
  for (let i = 0; i < set.y.length; i++) if (best(z.data, i * k, k) === set.y[i]) right++;
  return { loss, right: right / set.y.length };
}

/** Spread of q·k for vectors of independent numbers with mean 0 and variance 1. */
function spreads(rng, widths) {
  return widths.map((d) => {
    let sum = 0, top = 0, calm = 0;
    const rounds = 400, items = 6, score = new Float64Array(items);
    for (let r = 0; r < rounds; r++) {
      const q = Float64Array.from({ length: d }, () => rng.normal());
      for (let j = 0; j < items; j++) { let v = 0; for (let i = 0; i < d; i++) v += q[i] * rng.normal(); score[j] = v; sum += v * v; }
      top += greatest(score, 1); calm += greatest(score, 1 / Math.sqrt(d));
    }
    return { d, spread: Math.sqrt(sum / (rounds * items)), top: top / rounds, calm: calm / rounds };
  });
}
// the greatest share that softmax gives to these scores
function greatest(score, times) { let high = -Infinity, all = 0; for (const v of score) high = Math.max(high, v * times); for (const v of score) all += Math.exp(v * times - high); return 1 / all; }

/* ── The pictures: one list with all its questions ── */
function painter(s, one) {
  const t = TASKS[s.task], { T, asked } = one, d = s.width, { net, seen, f } = s;
  const asks = Array.from({ length: asked }, (_, i) => t.ask(one.q[i])), items = Array.from({ length: T }, (_, j) => t.item(one.s[j], one.t[j])), truth = Array.from(one.y, t.out);
  const grid = (title, tone, values, lit = null) => ({ title, rows: asked, cols: T, values: Float32Array.from(values), rowNames: asks, colNames: items, tone, numbers: true, lit });
  const wide = Array.from({ length: d }, (_, j) => String(j + 1)), own = (title, tensor, rows, names) => ({ title, rows, cols: d, values: Float32Array.from(tensor), rowNames: names, colNames: wide, tone: 'two-sided', numbers: d <= 12 });
  let old = null;
  return {
    asks, items, truth,
    /** All numbers of this list: forward, and with back = true the slopes too. */
    run(back = false) {
      net.start({ train: back });
      const z = f(one), loss = net.crossEntropy(z, one.y), k = z.last, shares = loss.aux.slice();
      if (back) net.backward(loss);
      const said = Array.from({ length: asked }, (_, i) => best(z.data, i * k, k));
      return { loss: loss.item(), shares, k, said, S: seen.S.data.slice(), A: seen.A.data.slice(), Q: seen.Q.data.slice(), K: seen.K.data.slice(), V: seen.V.data.slice(), slope: back ? seen.S.grad.slice() : null };
    },
    scores: (r) => grid(s.way === 'scaled' ? 'Scaled scores' : 'Scores', 'two-sided', r.S),
    weights: (r) => grid('Weights', 'one-sided', r.A),
    slopes: (r) => grid('Slope by each score', 'two-sided', r.slope),
    parts: (r) => ({ 'matrix:queries': own('Queries', r.Q, asked, asks), 'matrix:keys': own('Keys', r.K, T, items), 'matrix:values': own('Values', r.V, T, items) }),
    tokens(r, links = true) {
      const list = [];
      if (links) for (let i = 0; i < asked; i++) for (let j = 0; j < T; j++) if (r.A[i * T + j] > 0.03) list.push([0, i, 1, j, r.A[i * T + j]]);
      return { rows: [{ label: 'questions', items: asks.map((text) => ({ text })) }, { label: 'the list', items: items.map((text, j) => ({ text, value: links ? r.A[j] : 0 })) },
        { label: 'answers', items: r.said.map((v, i) => ({ text: t.out(v), value: r.shares[i * r.k + v], tone: v === one.y[i] ? 'good' : 'bad' })) }], links: list };
    },
    /** dq/dt = Σ softmax(βKq)ⱼ kⱼ − q in the plane in which the keys spread most, with the real way of every question. */
    flow(r) {
      if (s.way === 'additive') return null;
      const { K, Q } = r, a = new Float64Array(T), pull = (q, _, out) => {
        let high = -Infinity, all = 0;
        for (let j = 0; j < T; j++) { let v = 0; for (let i = 0; i < d; i++) v += q[i] * K[j * d + i]; a[j] = s.beta * v; if (a[j] > high) high = a[j]; }
        for (let j = 0; j < T; j++) { a[j] = Math.exp(a[j] - high); all += a[j]; }
        for (let i = 0; i < d; i++) { let v = -q[i]; for (let j = 0; j < T; j++) v += (a[j] / all) * K[j * d + i]; out[i] = v; }
      };
      old = planeOf(K, T, d, old);
      const paths = Array.from({ length: asked }, (_, i) => ({ points: rk4(pull, Q.subarray(i * d, i * d + d), 5, 30).map((q) => spotOf(old, q)), tone: 'abcdefgh'[i % 8], label: asks[i] }));
      const box = fitTo([...paths.map((p) => p.points), Array.from({ length: T }, (_, j) => spotOf(old, K, j * d))]), z = new Float64Array(d), v = new Float64Array(d);
      const arrows = flowOf((x, y) => {
        for (let i = 0; i < d; i++) z[i] = old.mean[i] + x * old.e[i] + (old.f ? y * old.f[i] : 0);
        pull(z, 0, v);
        let dx = 0, dy = 0; for (let i = 0; i < d; i++) { dx += v[i] * old.e[i]; if (old.f) dy += v[i] * old.f[i]; }
        return [dx, dy];
      }, { x: [box.x0, box.x1], y: [box.y0, box.y1] }, 15, 11);
      return { title: 'Questions pulled towards the keys', x: [box.x0, box.x1], y: [box.y0, box.y1], arrows, paths, axes: { x: 'first direction of the keys', y: 'second direction' } };
    },
    bars: (list) => ({ title: 'Spread of q · k', items: list.flatMap(({ d: w, spread }) => [{ label: `d = ${w}`, value: spread, tone: 'bad' }, { label: `d = ${w}, divided`, value: spread / Math.sqrt(w), tone: 'good' }]) }),
  };
}

/* ── Training ── */
function* train({ X, y, n, d, params, way, rng, look, data }) {
  const task = TASKS[data?.world?.id] ? data.world.id : 'match', given = n > 0, length = given ? (d - 1) / 2 : params.length, t = TASKS[task];
  const s = build({ task, way, length, width: params.width }, rng.fork('weights')), { net, f } = s;
  if (data?.start) net.theta.set(data.start);
  const fixed = given ? { q: new Int32Array(n), s: new Int32Array(n * length), t: new Int32Array(n * length), y: Int32Array.from(y), m: n, T: length, asked: 1 } : null;
  if (given) for (let i = 0; i < n; i++) { fixed.q[i] = X[i * d]; for (let j = 0; j < length; j++) { fixed.s[i * length + j] = X[i * d + 1 + j]; fixed.t[i * length + j] = X[i * d + 1 + length + j]; } }
  const fresh = rng.fork('lists'), test = lists(task, EXAM, length, rng.fork('exam')), of = params.steps, go = makeOptimiser('adam', { rate: params.rate }, net.size);
  const shownList = look ? lists(task, 1, length, rng.fork('picture')) : null, paint = look ? painter(s, shownList) : null, keep = look ? thin(of, 90) : (k) => k % 20 === 0, close = new Set([1, 2, Math.max(3, Math.round(of / 10)), Math.round(of / 2)]);
  let now = exam(s, test);
  const values = () => ({ loss: now.loss, right: now.right }), name = (r) => { let i = 0; for (let j = 1; j < r.said.length; j++) if (r.A[best(r.A, j * length, length) + j * length] > r.A[best(r.A, i * length, length) + i * length]) i = j; return i; };
  const right = (r) => `${r.said.filter((v, i) => v === shownList.y[i]).length} of ${length}`;
  if (look) {
    const list = spreads(rng.fork('spread'), [4, 16, 64, 256]), own = list.find((l) => l.d >= params.width) ?? list[3], r = paint.run();
    if (yield { phase: 'start', step: 0, of, eq: 'spread', put: { d: own.d }, values: values(), say: `All ${net.size} numbers are random. For random vectors of ${own.d} numbers q · k spreads by ${say(own.spread)}, divided by √${own.d} by ${say(own.spread / Math.sqrt(own.d))}.`,
      views: { tokens: paint.tokens(r), matrix: paint.weights(r), ...paint.parts(r), bars: paint.bars(list), ...(way === 'additive' ? {} : { flow: paint.flow(r) }) } }) return s;
  } else if (yield { phase: 'start', step: 0, of, values: values() }) return s;

  for (let step = 1; step <= of; step++) {
    const set = fixed ?? lists(task, params.lists, length, fresh), slow = look && close.has(step) ? paint.run(true) : null;
    if (slow) for (const frame of closeUp(slow)) if (yield { step: step - 1, of, values: values(), ...frame }) return s;
    net.start();
    const loss = net.crossEntropy(f(set), set.y);
    net.backward(loss);
    const mean = loss.item();
    go(net.theta, net.grad);
    if (!keep(step) && step !== of) continue;
    now = exam(s, test);
    const over = step === of, phase = over ? 'done' : 'step';
    if (!look) { if (yield { phase, step, of, values: values() }) return s; continue; }
    const r = paint.run(), i = name(r), j = best(r.A, i * length, length);
    if (yield {
      phase, step, of, values: values(), eq: over ? 'loss' : 'step', put: over ? { L: say(now.loss) } : { eta: params.rate },
      say: over ? `After ${step} steps ${say(100 * now.right)} % of the answers on ${EXAM} new lists are right. “${paint.asks[i]}” looks at ${paint.items[j]} with ${say(100 * r.A[i * length + j])} %.`
        : `Step ${step} with ${set.m} lists, mean loss ${say(mean)}. In this list ${right(r)} answers are right. “${paint.asks[i]}” looks at ${paint.items[j]} with ${say(100 * r.A[i * length + j])} %.`,
      views: { tokens: paint.tokens(r), matrix: paint.weights(r), ...paint.parts(r), ...(way === 'additive' ? {} : { flow: paint.flow(r) }) },
    }) return s;
  }
  return s;

  // One list in slow motion: scores, shares, mixture, and the error back through the softmax.
  function* closeUp(r) {
    const T = length, i = 0, j = best(r.S, 0, T), say2 = t.out(r.said[0]), p = r.shares[shownList.y[0]], flat = r.slope.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    yield { phase: 'score', eq: way === 'additive' ? 'additive' : 'score', put: { i: 1, j: j + 1, 's_ij': say(r.S[j]) }, say: `“${paint.asks[i]}” is compared with every item. The highest score is ${say(r.S[j])}, for ${paint.items[j]}.`, views: { matrix: paint.scores(r), ...paint.parts(r), tokens: paint.tokens(r, false) } };
    yield { phase: 'share', eq: 'softmax', put: { i: 1, j: j + 1, 'a_ij': say(r.A[j]) }, say: `Softmax turns the ${T} scores into shares that add up to 1. ${paint.items[j]} gets ${say(100 * r.A[j])} %.`, views: { matrix: paint.weights(r), tokens: paint.tokens(r) } };
    yield { phase: 'mix', eq: 'mix', put: { i: 1 }, say: `The values are mixed by these shares and read as an answer: ${say2}. The true one, ${paint.truth[0]}, got the probability ${say(p)}.`, views: { tokens: paint.tokens(r) } };
    yield { phase: 'back', eq: 'back', put: { i: 1 }, say: `The error goes back through the softmax. The steepest score has the slope ${say(flat)}. Every row adds up to 0: what one item gains, others lose.`, views: { matrix: paint.slopes(r) } };
  }
}

/** Rows of 1 + 2T numbers: the question, the first signs of the T items, their second signs (0 when the task has none). */
function predict(s, X, n) {
  if (!n) return new Float64Array(0);
  const d = X.length / n, T = (d - 1) / 2, t = TASKS[s.task], pick = (v, most) => Math.min(Math.max(0, most - 1), Math.max(0, Math.round(v))), out = new Float64Array(n);
  const set = { q: new Int32Array(n), s: new Int32Array(n * T), t: new Int32Array(n * T), m: n, T, asked: 1 };
  for (let i = 0; i < n; i++) { set.q[i] = pick(X[i * d], t.asks); for (let j = 0; j < T; j++) { set.s[i * T + j] = pick(X[i * d + 1 + j], t.first); set.t[i * T + j] = pick(X[i * d + 1 + T + j], t.second); } }
  s.net.start({ train: false });
  const z = s.f(set), k = z.last;
  for (let i = 0; i < n; i++) out[i] = best(z.data, i * k, k);
  return out;
}

/** What a visitor types, as one list with all its questions: { set } or { why }. */
function readList(s, text) {
  const { task, length } = s, words = text.toLowerCase().split(/[\s,;]+/).filter(Boolean);
  const pack = (q, one, two, y) => ({ set: { q: Int32Array.from(q), s: Int32Array.from(one), t: Int32Array.from(two), y: Int32Array.from(y), m: 1, T: one.length, asked: q.length } });
  if (task === 'match') {
    const pairs = words.filter((w) => /^[a-j]\d$/.test(w)), keys = pairs.map((w) => LETTERS.indexOf(w[0]));
    if (pairs.length < 2 || pairs.length !== words.length || new Set(keys).size !== keys.length) return { why: 'Write two or more items like c7 a2 f9: a letter from a to j, each only once, and a digit.' };
    return pack(keys, keys, pairs.map((w) => Number(w[1])), pairs.map((w) => Number(w[1])));
  }
  if (task === 'sort') {
    const list = words.map(Number);
    if (list.length < 2 || list.some((v) => !Number.isInteger(v) || v < 0 || v >= NUMBERS) || new Set(list).size !== list.length) return { why: 'Write two or more different whole numbers from 0 to 15, like 9 3 14 0.' };
    const up = [...list].sort((a, b) => a - b);
    return pack(up.map((_, i) => (i ? up[i - 1] : NUMBERS)), list, list.map(() => 0), up);
  }
  const letters = [...words.join('')];
  if (letters.length !== length || letters.some((c) => !LETTERS.includes(c))) return { why: `This head has learned lists of ${length} letters from a to j. Write exactly ${length}, like ${LETTERS.slice(0, length)}.` };
  const at = letters.map((c) => LETTERS.indexOf(c));
  return pack(at.map((_, i) => i), at, at.map((_, i) => i), [...at].reverse());
}

export default {
  slug: 'attention',
  task: 'lesson',
  needs: null,
  worlds,
  params: [
    { id: 'width', label: 'Numbers in a query', sign: 'd', kind: 'whole', min: 2, max: 128, step: 1, def: 16, say: 'How long queries, keys and values are.' },
    { id: 'length', label: 'Items in a list', sign: 'T', kind: 'whole', min: 2, max: 10, step: 1, def: 6, say: 'How many items every question looks at.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0005, max: 0.3, step: 0.0005, def: 0.02, log: true, say: 'About how far each number moves in one step of Adam.' },
    { id: 'steps', label: 'Steps', kind: 'whole', min: 1, max: 1000, step: 1, def: 200, say: 'Every step learns from new lists.' },
    { id: 'lists', label: 'Lists in a step', sign: 'B', kind: 'whole', min: 1, max: 64, step: 1, def: 16, say: 'How many lists share one step.' },
  ],
  ways: [
    { id: 'scaled', label: 'Scaled product', say: 'Scores are q · k divided by the root of d, as in the transformer.' },
    { id: 'plain', label: 'Plain product', say: 'Scores are q · k as they are. They grow with the width.' },
    { id: 'additive', label: 'Small net', say: 'A small net compares q and k, as in the first attention of 2014.' },
  ],
  where: ['browser', 'server'],
  cost({ n, params, way, look }) {
    const { width: d, length: T, steps, lists: B } = params, rows = n || B, one = (m) => m * T * (6 * d * d + 12 * T * d * (way === 'additive' ? 6 : 1) + 800), size = 40 * d + 4 * d * d;
    return { ops: 0.4 * (steps * (one(rows) * 2 + 25 * size) + (steps / 20 + (look ? 100 : 2)) * one(EXAM)) + (look ? 6e7 : 2e7), bytes: 8 * (EXAM + 2 * rows) * T * (20 * d + 8 * T * (way === 'additive' ? d : 1)) + 64 * size + 4e6 + (look ? 2e7 : 0) };
  },
  grads({ way, rng }) {
    return worlds.map(({ id }) => {
      const s = build({ task: id, way, length: 4, width: 5 }, rng), set = lists(id, 3, 4, rng);
      return asFunction(`mean loss of the task ${id}`, s.net, () => s.net.crossEntropy(s.f(set), set.y));
    });
  },
  train,
  predict,
  score(s) { const { loss, right } = exam(s, lists(s.task, 500, s.length, makeRng('the last exam'))); return { right, loss }; },
  scoreNames: { right: { label: 'Right answers on 500 new lists', better: 'up', form: 'percent' }, loss: { label: 'Mean loss on 500 new lists', better: 'down', form: 'number' } },
  ask: [{
    id: 'list', title: 'Ask the head', say: 'Write a list of your own. Every line shows what a question looks at.',
    fields: [{ id: 'list', label: 'Your list', kind: 'text', most: 60, def: 'c7 a2 f9 b4 d0', say: 'Items like c7, numbers, or letters, as in the task that was learned.' }],
    answer(s, { list }) {
      let { set, why } = readList(s, list);
      if (why && list === 'c7 a2 f9 b4 d0') ({ set, why } = readList(s, s.task === 'sort' ? '9 3 14 0 7' : LETTERS.slice(0, s.length)));
      if (why) return { text: why };
      const paint = painter(s, set), r = paint.run(), good = r.said.filter((v, i) => v === set.y[i]).length;
      return { text: `${good} of ${set.y.length} answers are right.`, views: { tokens: paint.tokens(r), matrix: paint.weights(r) } };
    },
  }],
  save: ({ task, way, length, width, net }) => ({ task, way, length, width, theta: net.save().theta }),
  load(json) { const s = build(json); s.net.load(json); return s; },
};
