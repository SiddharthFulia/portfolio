// A small transformer that guesses the next letter (or word): vectors of the signs and of their places, blocks of several heads with a
// mask and a dense net, each with a residual sum and a layer norm. It learns from windows of the text drawn by chance.
import { say, thin } from '../../core/fit.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { makeRng } from '../../core/rng.js';
import { asFunction, makeNet, norm } from '../../core/nn/index.js';
import { Counts } from '../_sequences/counts.js';
import { planeOf, spotOf } from '../_sequences/flat.js';
import { groupsOf, onSphere, travel } from '../_sequences/swarm.js';

const MOST = 400, EXAM = 2048, AT_ONCE = 512, LONGEST = 1;
const START = (data, rng) => { for (let i = 0; i < data.length; i++) data[i] = 0.02 * rng.normal(); };
const best = (x, at, k) => { let c = 0; for (let j = 1; j < k; j++) if (x[at + j] > x[at + c]) c = j; return c; };

/* ── The signs: letters, words, or the different numbers of a column ── */
function signsOf(X, n, data, names) {
  const known = data?.columns?.[0]?.classes;
  if (known?.length) return { signs: known.map(String), values: null, loops: (data.target?.classes ?? names).join('\n') === known.join('\n'), letters: known.every((c) => [...String(c)].length === 1) };
  let values = Float64Array.from(new Set(X)).sort();
  if (values.length > MOST) values = Float64Array.from({ length: MOST }, (_, i) => values[Math.round((i * (values.length - 1)) / (MOST - 1))]);
  return { signs: Array.from(values, (v) => say(v)), values: Array.from(values), loops: false, letters: false };
}
/** Rows as numbers of signs. A value that was never seen becomes the nearest one. */
function idsOf({ signs, values }, X, n) {
  const last = signs.length - 1;
  if (!values) return Int32Array.from({ length: n }, (_, i) => Math.min(last, Math.max(0, Math.round(X[i]) || 0)));
  return Int32Array.from({ length: n }, (_, i) => { let a = 0, b = last; while (a < b) { const m = (a + b) >> 1; if (values[m] < X[i]) a = m + 1; else b = m; } return a > 0 && X[i] - values[a - 1] < values[a] - X[i] ? a - 1 : a; });
}
/** A text of the visitor as signs; what the model does not know is left out. */
function readText(s, text) {
  const list = s.letters ? [...text.toLowerCase()] : text.toLowerCase().split(/([.,!?;]|\s+)/).filter((w) => w.trim());
  return Int32Array.from(list.map((c) => s.signs.indexOf(c)).filter((i) => i >= 0));
}
const writeOut = (s, ids) => Array.from(ids, (i) => s.signs[i]).join(s.letters ? '' : ' ');
const shown = (sign) => (sign === ' ' ? 'space' : sign === '\n' ? 'new line' : sign);

/* ── The net. Its numbers in theta: signs, places (if learned), the blocks, the last norm (if the norms come first), the way out ── */
const shapeOf = ({ width, heads, blocks, length, places, before, drop }, V, K, n) => ({ V, K, width: heads * Math.max(1, Math.round(width / heads)), heads, blocks, length: Math.max(1, Math.min(length, n)), places, before, drop });
function build(shape, rng = makeRng(1)) {
  const { V, K, width: d, heads, blocks, length, places, before, drop } = shape, net = makeNet({ rng });
  const signs = net.embedding(V, d, { start: START, name: 'signs' }), spots = places === 'learned' ? net.embedding(length, d, { start: START, name: 'places' }) : null;
  const list = Array.from({ length: blocks }, (_, i) => net.transformerBlock(d, heads, { drop, before, name: `block${i + 1}` })), last = before ? net.layerNorm(d, { name: 'norm' }) : null, out = net.dense(d, K, { name: 'out' });
  const row = Int32Array.from({ length }, (_, i) => i);
  const f = (ids, B, T) => {
    let x = signs(ids, [B, T]);
    if (spots) x = net.add(x, spots(row.subarray(0, T), [T])); else if (places === 'waves') x = net.add(x, net.scale(net.positions(T, d), 0.05));
    f.first = net.dropout(x, drop);
    x = f.first;
    for (const block of list) x = block(x, { causal: true });
    return out(last ? last(x) : x);
  };
  return { ...shape, net, f, blocksOf: list };
}
const sizeOf = ({ V, K, width: d, blocks, length, places }) => V * d + (places === 'learned' ? length * d : 0) + blocks * (12 * d * d + 13 * d) + 2 * d + (d + 1) * K;
/** Nanoseconds for one sign on its way through the net, without the way back. */
const tokenOf = ({ blocks, width: d, length: T, heads, K }) => blocks * (14 * d * d + 3 * d * T + 12 * heads * T + 500 * d) + d * K * 2 + 30 * K + 200;
const lossOf = (s, ids, next, B, T) => s.net.crossEntropy(s.f(ids, B, T), next);

/** The scores of all classes for every row, read in windows that overlap by half: each row sees at least half a window of what came before. */
function readAll(s, ids, n, hear) {
  const T = Math.min(s.length, n), half = Math.max(1, T >> 1), from = [0], parts = Math.max(1, Math.floor(AT_ONCE / T)), { net, K } = s;
  for (let a = half; a + T - half < n; a += half) from.push(Math.min(a, n - T));
  for (let p = 0, done = 0; p < from.length; p += parts) {
    const B = Math.min(parts, from.length - p), x = new Int32Array(B * T);
    for (let b = 0; b < B; b++) x.set(ids.subarray(from[p + b], from[p + b] + T), b * T);
    net.start({ train: false });
    const P = net.softmax(s.f(x, B, T)).data;
    for (let b = 0; b < B; b++) { const a = from[p + b]; for (; done < a + T; done++) hear(done, P, (b * T + done - a) * K); }
  }
}
function exam(s, ids, next, n) {
  let loss = 0, right = 0;
  readAll(s, ids, n, (i, P, at) => { loss -= Math.log(Math.max(1e-300, P[at + next[i]])) / n; if (best(P, at, s.K) === next[i]) right++; });
  return { loss, right: right / n };
}
/** The chances of the sign after a text, and what every head looks at. */
function look(s, ids) {
  const T = Math.min(ids.length, s.length), x = ids.subarray(ids.length - T);
  s.net.start({ train: false });
  const z = s.net.softmax(s.f(x, 1, T)).data;
  return { T, ids: x, chances: z.slice((T - 1) * s.K, T * s.K), heads: () => s.blocksOf.map((b) => b.attention.last.aux.slice()), first: () => s.f.first.data.slice() };
}

/* ── Writing ── */
/** One sign drawn from the chances, made bolder or more careful by the temperature, out of the `top` likeliest (0: all). */
function draw(p, rng, warmth, top) {
  const order = Array.from(p, (_, i) => i).sort((a, b) => p[b] - p[a] || a - b), list = top > 0 ? order.slice(0, top) : order, high = p[list[0]];
  return list[rng.weighted(list.map((i) => (p[i] > 0 ? Math.exp(Math.log(p[i] / high) / Math.max(0.01, warmth)) : 0)))];
}
function* writing(s, start, many, { rng, warmth, top, counts = null }) {
  const ids = [...(start.length ? start : [0])];
  for (let i = 0; i < many; i++) {
    const all = Int32Array.from(ids.slice(-Math.max(8, s.length)));
    ids.push(draw(counts ? counts.chances(all, all.length - 1) : look(s, all).chances, rng, warmth, top));
    yield ids;
  }
  return ids;
}
const write = (...given) => { let last = given[1]; for (const ids of writing(...given)) last = ids; return last; };
/** The text in pieces that fit into a row of words. */
const pieces = (s, ids) => { const text = Array.from(ids, (i) => (s.signs[i] === '\n' ? ' / ' : s.signs[i])).join(s.letters ? '' : ' '); return text.split(/\s+/).filter(Boolean).map((t) => ({ text: t })); };

/* ── The pictures ── */
function painter(s, { params, names }, ids, counts, rng) {
  const own = readText(s, params.sentence), sentence = (own.length > 1 ? own : ids.subarray(0, Math.min(ids.length, 24))).slice(-Math.min(s.length, 48)), texts = Array.from(sentence, (i) => shown(s.signs[i])), m = sentence.length;
  const stages = [], start = sentence.slice(0, Math.max(1, Math.min(8, m))), many = s.letters ? 70 : 16, chances = counts.chances(sentence, m - 1);
  let plane = null;
  const swarm = (x, title) => {
    plane ??= planeOf(x, m, s.width);
    const spots = Array.from({ length: m }, (_, i) => spotOf(plane, x, i * s.width)), { of, k } = groupsOf(x, m, s.width);
    return { k, view: { title, points: { x: Float64Array.from(spots, (p) => p[0]), y: Float64Array.from(spots, (p) => p[1]) }, marks: spots.map(([x1, y1], i) => ({ x: x1, y: y1, label: texts[i], tone: 'abcdefgh'[of[i] % 8] })), axes: { x: 'first direction', y: 'second direction' } } };
  };
  return {
    m, texts, sentence,
    /** The sentence goes through the net: what is likely next, and where every head looks. */
    see() {
      const r = look(s, sentence), heads = r.heads(), count = s.blocks * s.heads, values = new Uint8Array(count * m * m), mean = new Float64Array(m);
      heads.forEach((A, b) => { for (let h = 0; h < s.heads; h++) for (let i = 0; i < m * m; i++) values[((b * s.heads + h) * m * m) + i] = Math.round(255 * Math.sqrt(A[h * m * m + i])); });      // the root, or small shares could not be seen
      const A = heads.at(-1);
      for (let h = 0; h < s.heads; h++) for (let j = 0; j < m; j++) mean[j] += A[h * m * m + (m - 1) * m + j] / s.heads;
      const order = Array.from(r.chances, (_, i) => i).sort((a, b) => r.chances[b] - r.chances[a] || a - b).slice(0, 6), one = heads[0].subarray(0, m * m), peak = best(one, (m - 1) * m, m);
      return {
        chances: r.chances, top: order[0], peak, share: one[(m - 1) * m + peak], first: r.first(),
        views: {
          pictures: { title: 'Where each head looks', tone: 'one-sided', w: m, h: m, count, values, captions: Array.from({ length: count }, (_, i) => `${s.blocks > 1 ? `block ${Math.floor(i / s.heads) + 1}, ` : ''}head ${(i % s.heads) + 1}`), ...(s.blocks > 1 && s.heads > 1 ? { cols: s.heads } : {}) },
          matrix: { title: `${s.blocks > 1 ? 'Block 1, head 1' : 'Head 1'} in numbers`, rows: m, cols: m, values: Float32Array.from(one), rowNames: texts, colNames: texts, tone: 'one-sided', numbers: false },
          tokens: { title: 'What the last sign looks at', rows: [{ items: texts.map((text, j) => ({ text, value: mean[j], ...(j === m - 1 ? { tone: 'main' } : {}) })) }], links: Array.from(mean).flatMap((v, j) => (v > 0.03 && j < m - 1 ? [[0, m - 1, 0, j, v]] : [])) },
          bars: { title: 'Likeliest next signs', limit: 1, items: order.flatMap((c) => [{ label: shown(names[c] ?? String(c)), value: r.chances[c], tone: 'a' }, { label: `${shown(names[c] ?? String(c))}, counts`, value: chances[c], tone: 'quiet' }]) },
        },
      };
    },
    write(label) {
      const ids2 = write(s, start, many, { rng: rng.fork('text'), warmth: params.warmth, top: params.top });
      stages.push({ label, items: pieces(s, ids2) });
      return { text: writeOut(s, ids2).replace(/\s+/g, ' '), view: this.written() };
    },
    written() {
      const old = write(s, start, many, { rng: rng.fork('text'), warmth: params.warmth, top: params.top, counts });
      return { title: `Written at temperature ${say(params.warmth)}`, rows: [...stages, { label: `counts of ${counts.order} signs`, items: pieces(s, old).map((p) => ({ ...p, tone: 'quiet' })) }] };
    },
    swarm(first) { const x = onSphere(first, m, s.width); plane = null; return swarm(x, 'Signs on a sphere, before the block').view; },
    /** The same points, moved by the differential equation of the layers. */
    * travel(first, beta) {
      const times = [0, 0.5, 1, 1.5, 2, 3, 4, 6, 8, 12, 16], x = onSphere(first, m, s.width), list = travel(x, m, s.width, beta, times);
      plane = null;
      for (let i = 0; i < times.length; i++) yield { t: times[i], ...swarm(list[i], `Signs on a sphere, time ${say(times[i])}`) };
    },
  };
}

/* ── Training ── */
function* train(input) {
  const { X, y, n, classes, names, params, way, rng, look: watched, data } = input, { steps } = params, code = signsOf(X, n, data, names);
  const ids = idsOf(code, X, n), next = Int32Array.from(y), held = n >= 200 ? Math.min(EXAM, Math.round(n / 10)) : 0, cut = n - held;
  const s = { ...build(shapeOf(params, code.signs.length, classes, cut), rng.fork('weights')), ...code, seen: null, order: 0, less: 0.9 }, { net, length: T } = s, B = params.size;
  if (data?.start) net.theta.set(data.start);            // first weights from outside: the references begin where PyTorch begins
  const counts = new Counts(ids, next, cut, s.V, classes), test = held ? [ids.subarray(cut), next.subarray(cut), held] : [ids, next, Math.min(n, EXAM)], rival = counts.choose(...test);
  s.order = counts.order; s.less = counts.less;
  s.seen = { ids: ids.slice(0, cut), next: next.slice(0, cut) };
  const rate = way === 'momentum' ? params.pace : params.rate, go = makeOptimiser(way, { rate, decay: params.decay }, net.size), plan = schedules[params.plan], windows = rng.fork('windows');
  const paint = watched ? painter(s, input, ids, counts, rng.fork('picture')) : null, keep = thin(steps, watched ? 60 : 40), close = new Set(watched ? [1, Math.max(2, Math.round(steps / 3))] : []), texts = new Set([0.01, 0.04, 0.1, 0.3, 1].map((v) => Math.max(1, Math.round(v * steps))));
  const x = new Int32Array(B * T), t = new Int32Array(B * T), good = net.theta.slice(), one = Math.max(1, Math.floor((watched ? 1.2e9 : 1e8) / (B * T * tokenOf(s) * 1.2)));
  const first = exam(s, ...test);
  let now = first, mean = first.loss, slope = 0;
  const values = () => ({ loss: mean, exam: now.loss, counts: rival });
  const than = () => (now.loss < rival ? 'less' : 'more');
  if (watched) {
    const seen = paint.see(), text = s.loops ? paint.write('before the first step') : null;
    if (yield { phase: 'start', step: 0, of: steps, eq: 'in', put: { d: s.width, T }, values: values(), say: `${net.size} random numbers. A new text costs the net ${say(first.loss)} a sign, and the counts, of ${s.order} signs, ${say(rival)}.`,
      views: { ...seen.views, ...(text ? { 'tokens:written': text.view } : {}), plane: paint.swarm(seen.first) } }) return s;
  } else if (yield { phase: 'start', step: 0, of: steps, values: values() }) return s;

  for (let step = 1; step <= steps; step++) {
    for (let b = 0; b < B; b++) { const a = data?.places ? data.places[((step - 1) * B + b) % data.places.length] : windows.int(cut - T + 1); x.set(ids.subarray(a, a + T), b * T); t.set(next.subarray(a, a + T), b * T); }
    if (close.has(step)) for (const frame of closeUp()) if (yield { step: step - 1, of: steps, values: values(), ...frame }) return s;
    net.start();
    const loss = lossOf(s, x, t, B, T);
    net.backward(loss);
    const cost = loss.item(), pace = plan(step - 1, steps, rate);
    slope = norm(net.grad);
    net.clip(LONGEST);
    if (Number.isFinite(cost) && Number.isFinite(slope) && cost < 50 * (1 + first.loss)) go(net.theta, net.grad, pace);
    else {
      net.theta.set(good); now = exam(s, ...test); mean = now.loss;
      yield { phase: 'done', step, of: steps, values: values(), ...(watched ? { eq: 'step', put: { '\\eta_t': say(rate) }, say: 'The steps are too long and the loss explodes. The last good numbers are kept. Take a smaller learning rate.' } : {}) };
      return s;
    }
    mean = step === 1 ? cost : mean + (cost - mean) * Math.max(0.03, 1 / step);
    const over = step === steps;
    if (!keep(step) && !over && !(watched && texts.has(step))) { if (step % one === 0 && (yield { phase: 'step', step, of: steps, values: values(), ...(watched ? { eq: 'step', put: { '\\eta_t': say(pace) }, say: `Step ${step}: ${B} windows of ${T} signs cost ${say(cost)} a sign.` } : {}) })) return s; continue; }
    now = exam(s, ...test); good.set(net.theta);
    if (!watched) { if (yield { phase: over ? 'done' : 'step', step, of: steps, values: values() }) return s; continue; }
    const seen = paint.see(), views = { ...seen.views, plane: paint.swarm(seen.first) };
    if (s.loops && texts.has(step)) {
      const { text, view } = paint.write(`step ${step}`);
      if (yield { phase: 'write', step, of: steps, eq: 'sample', put: { tau: params.warmth }, values: values(), say: `After ${step} steps it writes: “${text.slice(0, 90)}…”`, views: { ...views, 'tokens:written': view } }) return s;
    } else if (yield { phase: 'step', step, of: steps, eq: 'step', put: { '\\eta_t': say(pace) }, values: values(), say: `Step ${step}: ${B} windows of ${T} signs cost ${say(cost)} a sign. A new text costs ${say(now.loss)}, the counts need ${say(rival)}.`, views }) return s;
    if (!over) continue;
    for (const { t: time, k, view } of paint.travel(seen.first, params.beta)) if (yield { phase: 'swarm', step, of: steps, eq: 'swarm', put: { beta: params.beta }, values: values(), say: `Time ${say(time)}: if the signs only pulled each other, these ${paint.m} would stand in ${k} ${k === 1 ? 'group' : 'groups'} now.`, views: { plane: view } }) return s;
    if (yield { phase: 'done', step, of: steps, eq: 'loss', put: { L: say(now.loss) }, values: values(), say: `After ${steps} steps a new text costs ${say(now.loss)} a sign, ${than()} than the counts with ${say(rival)}. ${say(100 * now.right)} % of the signs are guessed.`, views: { plane: paint.swarm(seen.first) } }) return s;
  }
  return s;

  // The sentence goes through the net once in slow motion, then one batch sends its error back.
  function* closeUp() {
    const seen = paint.see(), { views } = seen, say1 = paint.texts[seen.peak], share = seen.chances[seen.top];
    yield { phase: 'look', eq: 'attend', put: { 'a_{ij}': say(seen.share) }, say: `The last sign, “${paint.texts.at(-1)}”, asks all signs before it. Head 1 looks most at “${say1}”, place ${seen.peak + 1}, with ${say(100 * seen.share)} %.`, views: { pictures: views.pictures, matrix: views.matrix, tokens: views.tokens } };
    yield { phase: 'next', eq: 'next', put: { V: classes }, say: `After ${s.blocks} ${s.blocks === 1 ? 'block' : 'blocks'} the last vector becomes ${classes} chances. The likeliest next sign is “${shown(names[seen.top])}” with ${say(100 * share)} %.`, views: { bars: views.bars } };
    net.start();
    const loss = lossOf(s, x, t, B, T);
    net.backward(loss);
    yield { phase: 'back', eq: 'loss', put: { L: say(loss.item()) }, say: `${B * T} signs are guessed at once. Each costs −log of the chance of the true sign, ${say(loss.item())} on average. The gradient is ${say(norm(net.grad))} long.` };
  }
}

function proba(s, X, n) {
  const out = new Float64Array(n * s.K);
  if (n) readAll(s, idsOf(s, X, n), n, (i, P, at) => { for (let c = 0; c < s.K; c++) out[i * s.K + c] = P[at + c]; });
  return out;
}
function predict(s, X, n) {
  const out = new Float64Array(n);
  if (n) readAll(s, idsOf(s, X, n), n, (i, P, at) => { out[i] = best(P, at, s.K); });
  return out;
}
/** The counts of the text that the net has learned from, made when somebody asks for them. */
const countsOf = (s) => { if (!s.counts && s.seen) { s.counts = new Counts(s.seen.ids, s.seen.next, s.seen.ids.length, s.V, s.K, { order: s.order, less: s.less }); } return s.counts ?? null; };

const KEEP = ['V', 'K', 'width', 'heads', 'blocks', 'length', 'places', 'before', 'drop', 'signs', 'values', 'loops', 'letters', 'order', 'less'];
export default {
  slug: 'transformer',
  task: 'sequence',
  needs: { y: 'class', rows: [8, 300000], features: [1, 1] },
  whole: true,
  seconds: 60,
  params: [
    { id: 'sentence', label: 'Sentence to watch', kind: 'text', most: 48, def: 'shall i compare thee to a su', say: 'Every head shows where it looks in this sentence. Signs that the text does not have are left out.' },
    { id: 'width', label: 'Numbers for a sign', sign: 'd', kind: 'whole', min: 8, max: 96, step: 4, def: 32, say: 'The length of every vector. The heads share it.' },
    { id: 'heads', label: 'Heads', sign: 'h', kind: 'whole', min: 1, max: 8, step: 1, def: 4, say: 'How many looks back each block takes at the same time.' },
    { id: 'blocks', label: 'Blocks', sign: 'N', kind: 'whole', min: 1, max: 4, step: 1, def: 1, say: 'How many times the signs look at each other, one after the other.' },
    { id: 'length', label: 'Window', sign: 'T', kind: 'whole', min: 4, max: 96, step: 4, def: 32, say: 'How many signs it sees at most.' },
    { id: 'size', label: 'Windows in a step', sign: 'B', kind: 'whole', min: 1, max: 32, step: 1, def: 12, say: 'How many pieces of the text share one step.' },
    { id: 'steps', label: 'Steps', kind: 'whole', min: 1, max: 10000, step: 1, def: 3500, say: 'Every step learns from new pieces of the text.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0003, max: 0.1, step: 0.0001, def: 0.01, log: true, ways: ['adamw'], say: 'About how far each number moves in one step.' },
    { id: 'pace', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.003, max: 2, step: 0.001, def: 0.3, log: true, ways: ['momentum'], say: 'How far each step goes along the gradient.' },
    { id: 'plan', label: 'Rate over time', kind: 'choice', choices: [['warmup', 'up, then down'], ['cosine', 'down'], ['constant', 'steady']], def: 'warmup', say: 'Short steps at the start, while the norms settle, and short ones at the end.' },
    { id: 'places', label: 'Places', kind: 'choice', choices: [['learned', 'learned'], ['waves', 'sine waves'], ['none', 'none']], def: 'learned', say: 'How a sign knows where it stands.' },
    { id: 'before', label: 'Norm before each part', kind: 'switch', def: false, say: 'On as in GPT-2, off as in the first transformer of 2017. On this small text off learns faster.' },
    { id: 'drop', label: 'Dropout', kind: 'number', min: 0, max: 0.5, step: 0.05, def: 0, say: 'This share of the numbers is set to 0 by chance while it learns.' },
    { id: 'decay', label: 'Weight decay', sign: '\\lambda', kind: 'number', min: 0, max: 0.3, step: 0.01, def: 0.01, say: 'Pulls all numbers a little towards 0.' },
    { id: 'warmth', label: 'Temperature', sign: '\\tau', kind: 'number', min: 0.1, max: 2, step: 0.1, def: 0.8, say: 'For writing: low is careful and repeats itself, high is bold and makes mistakes.' },
    { id: 'top', label: 'Top k', sign: 'k', kind: 'whole', min: 0, max: 40, step: 1, def: 10, say: 'For writing: only the k likeliest signs may be drawn. 0 allows all.' },
    { id: 'beta', label: 'Pull between signs', sign: '\\beta', kind: 'number', min: 0.5, max: 50, step: 0.5, def: 10, say: 'Only for the picture of the moving signs: how much they prefer their neighbours.' },
  ],
  ways: [
    { id: 'adamw', label: 'AdamW', say: 'A step length for every number, as almost every transformer is trained.' },
    { id: 'momentum', label: 'Momentum', say: 'One step length for all numbers, and each step keeps part of the last.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, params, classes = 2, look: watched }) {
    const s = shapeOf(params, classes, classes, Math.max(1, n)), { width: d, heads, blocks, length: T } = s, B = params.size, numbers = sizeOf(s);
    // one sign there and back, measured; reading without learning, as in the exams, is 0.3 of it, and the windows of an exam overlap by half
    const sign = blocks * (14 * d * d + 21 * heads * T + 200 * d) + 1.5 * classes * (d + 15) + 3700, exams = 1 + Math.min(watched ? 75 : 40, params.steps);
    return { ops: (params.steps * B * T + 0.6 * exams * Math.min(EXAM, n / 10) + (watched ? 160 * T : 0)) * sign + 1500 * n + 5e7 + (watched ? 1.5e8 : 0),
      bytes: 8 * (Math.max(B * T, AT_ONCE) * (blocks * (26 * d + 5 * heads * T) + 6 * d + 4 * s.K) * 2 + 6 * numbers) + n * 500 + 4.2e7 + (watched ? 75 * 48 * 48 * (blocks * heads + 6) + 1e7 : 0) };
  },
  grads({ rng }) {
    return [['learned', true], ['waves', false]].map(([places, before]) => {
      const s = build({ V: 7, K: 7, width: 8, heads: 2, blocks: 2, length: 6, places, before, drop: 0 }, rng), ids = Int32Array.from({ length: 12 }, () => rng.int(7)), next = Int32Array.from({ length: 12 }, () => rng.int(7));
      for (let i = 0; i < s.net.size; i++) s.net.theta[i] += 0.2 * rng.normal();
      return asFunction(`mean loss with ${places === 'waves' ? 'sine waves and the norms after' : 'learned places and the norms before'} each part`, s.net, () => lossOf(s, ids, next, 2, 6));
    });
  },
  train,
  predict,
  proba,
  score(s, { X, y, n }) {
    const counts = n && y ? countsOf(s) : null;
    return counts ? { counts: counts.losses(idsOf(s, X, n), Int32Array.from(y), n)[counts.order] } : {};
  },
  scoreNames: { counts: { label: 'Log loss of the counts', better: 'down', form: 'number' } },
  ask: [
    { id: 'write', title: 'Let it write', button: 'Write', say: 'It reads your beginning and adds one sign after the other.',
      fields: [
        { id: 'begin', label: 'Beginning', kind: 'text', most: 48, def: 'shall i ', say: 'Signs that the text does not have are left out.' },
        { id: 'many', label: 'Signs to write', kind: 'whole', min: 10, max: 400, step: 10, def: 200, say: 'How long the text becomes.' },
        { id: 'warmth', label: 'Temperature', sign: '\\tau', kind: 'number', min: 0.1, max: 2, step: 0.1, def: 0.8, say: 'Low is careful, high is bold.' },
        { id: 'top', label: 'Top k', sign: 'k', kind: 'whole', min: 0, max: 40, step: 1, def: 10, say: 'Only the k likeliest may be drawn. 0 allows all.' },
        { id: 'who', label: 'Who writes', kind: 'choice', choices: [['net', 'the net'], ['counts', 'the counts']], def: 'net', say: 'The counts only know how often each sign followed the last few.' },
      ],
      * answer(s, { begin, many, warmth, top, who }, { rng }) {
        if (!s.loops) { yield { text: 'What this model guesses is not the next sign of its own text, so it can not go on writing.' }; return; }
        const counts = who === 'counts' ? countsOf(s) : null;
        let i = 0;
        for (const ids of writing(s, readText(s, begin), many, { rng, warmth, top, counts })) if (++i % (s.letters ? 4 : 1) === 0 || i === many) yield { text: writeOut(s, ids) };
      } },
    { id: 'look', title: 'Where does it look?', say: 'Each row is one sign of your sentence, each column a sign it looks at.',
      fields: [
        { id: 'sentence', label: 'Sentence', kind: 'text', most: 48, def: 'my love is like a summer', say: 'The last signs count, as many as the window holds.' },
        { id: 'block', label: 'Block', kind: 'whole', min: 1, max: 4, step: 1, def: 1, say: 'The last one if the net has fewer.' },
        { id: 'head', label: 'Head', kind: 'whole', min: 1, max: 8, step: 1, def: 1, say: 'The last one if the block has fewer.' },
      ],
      answer(s, { sentence, block, head }, { params }) {
        const ids = readText(s, sentence);
        if (!ids.length) return { text: 'None of these signs occurs in the text that was learned.' };
        const r = look(s, ids), b = Math.min(block, s.blocks) - 1, h = Math.min(head, s.heads) - 1, m = r.T, A = r.heads()[b].slice(h * m * m, (h + 1) * m * m), texts = Array.from(r.ids, (i) => shown(s.signs[i]));
        const order = Array.from(r.chances, (_, i) => i).sort((p, q) => r.chances[q] - r.chances[p] || p - q).slice(0, 8), name = (c) => (s.loops ? shown(s.signs[c]) : `class ${c + 1}`);
        void params;
        return { text: `Likeliest next: “${name(order[0])}” with ${say(100 * r.chances[order[0]])} %.`, views: { matrix: { title: `Block ${b + 1}, head ${h + 1}`, rows: m, cols: m, values: Float32Array.from(A), rowNames: texts, colNames: texts, tone: 'one-sided' }, bars: { title: 'Next sign', limit: 1, items: order.map((c) => ({ label: name(c), value: r.chances[c], tone: 'a' })) } } };
      } },
  ],
  save: (s) => ({ ...Object.fromEntries(KEEP.filter((k) => s[k] !== null).map((k) => [k, s[k]])), theta: s.net.save().theta, ...(s.seen ? { seen: { ids: Array.from(s.seen.ids), next: s.loops ? s.seen.next.at(-1) : Array.from(s.seen.next) } } : {}) }),
  load(json) {
    const s = { ...build(json), signs: json.signs, values: json.values ?? null, loops: !!json.loops, letters: !!json.letters, order: json.order ?? 0, less: json.less ?? 0.9, seen: null };
    s.net.load({ theta: json.theta });
    if (json.seen) { const ids = Int32Array.from(json.seen.ids); s.seen = { ids, next: Array.isArray(json.seen.next) ? Int32Array.from(json.seen.next) : Int32Array.from(ids, (_, i) => (i + 1 < ids.length ? ids[i + 1] : json.seen.next)) }; }
    return s;
  },
};
