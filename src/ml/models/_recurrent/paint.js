// The pictures of a recurrent net: a short stretch of the rows, always the same one, read step by step; the gradient on its way back; the three
// cells side by side. Nothing here changes what is learned.
import { eigSym } from '../../core/linalg.js';
import { fitTo, say, sayPair } from '../../core/fit.js';
import { norm } from '../../core/nn/index.js';
import { GATES, best, emptyState, goOn, open, percent, readRow } from './net.js';

export const NAMES = { rnn: 'plain cell', gru: 'GRU', lstm: 'LSTM' };
const SHORT = { ...NAMES, rnn: 'Plain cell' }, TONE = { rnn: 'a', gru: 'b', lstm: 'c' };
const BACK = 40, BINS = [10, 20, 30, 40];
const word = (t) => (t === ' ' ? '␣' : t === '\n' ? '↵' : String(t).slice(0, 12) || '·');
const sizeOf = (state) => Math.hypot(norm(state.h.grad), state.c ? norm(state.c.grad) : 0);

/** The plane in which points with d numbers spread most, turned as near as can be to the one before. */
function planeOf(P, n, d, old) {
  const mean = new Float64Array(d), C = new Float64Array(d * d);
  for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) mean[j] += P[i * d + j] / n;
  for (let i = 0; i < n; i++) for (let a = 0; a < d; a++) { const v = P[i * d + a] - mean[a]; for (let b = 0; b < d; b++) C[a * d + b] += v * (P[i * d + b] - mean[b]); }
  const { vectors } = eigSym(C, d), axes = [0, 1].map((k) => Float64Array.from(vectors.subarray(k * d, (k + 1) * d)));
  if (old) for (let k = 0; k < 2; k++) if (axes[k].reduce((s, v, j) => s + v * old.axes[k][j], 0) < 0) axes[k] = axes[k].map((v) => -v);
  return { mean, axes };
}

export function painter(all, input, lesson, rng) {
  const [own] = all, { s } = own, { X, t: truth, n } = lesson, { units: H, cell, classes } = s, { columns, hidden } = input.data ?? {}, names = lesson.shape.names;
  const gates = GATES[cell], keep = gates.find(([name]) => name === (cell === 'gru' ? 'update' : 'forget')), lstm = cell === 'lstm', wide = lstm ? 2 * H : H;
  const asked = [];                                      // rows with a question, and how many steps back its answer lies
  if (classes && s.usual !== null) for (let i = 0; i < n; i++) if (truth[i] !== s.usual) asked.push(i);
  const row0 = input.data?.rows, farOf = (i) => (hidden?.length >= n && !ArrayBuffer.isView(hidden[0]) && !Array.isArray(hidden[0]) ? Number(hidden[row0 ? row0[i] : i]) : NaN);
  const byFar = asked.length > 0 && asked.every((i) => farOf(i) >= 1);

  /* The stretch that is shown, and the ends of the stretches in which the gradient is measured */
  const W = Math.min(24, n);
  let from = Math.floor((n - W) / 2);
  if (asked.length) {
    const fits = asked.filter((i) => i >= W - 1 && (!byFar || (farOf(i) >= W / 2 && farOf(i) <= W - 3)));
    const whole = (i) => { for (let j = i - W + 1; j < i; j++) if (truth[j] !== s.usual && farOf(j) > j - (i - W + 1)) return false; return true; };      // no question whose mark stands before the stretch
    const i = fits.find((i) => byFar && whole(i)) ?? fits[0] ?? asked.find((i) => i >= W - 1);
    if (i !== undefined) from = i - W + 1;
  }
  const far = byFar ? farOf(from + W - 1) : 0, key = byFar ? W - 1 - far : Math.floor(W / 2);      // the step that is looked at closely
  const K = Math.min(BACK, n - 1), ends = [];
  { const pool = (asked.length ? asked : Array.from({ length: Math.min(n, 4000) }, (_, i) => n - 1 - i)).filter((i) => i >= K); for (let b = 0; b < 8 && pool.length; b++) ends.push(pool[rng.int(pool.length)]); if (!ends.length) ends.push(n - 1); }

  const wordOf = (v, k = 0) => (columns?.[k]?.kind === 'class' ? word(columns[k].classes[v]) : say(v, 2));
  const inText = (i) => (lesson.shape.clock ? say(input.y[Math.max(0, i - 1)], 2) : wordOf(X[i * s.d]));
  const answerText = (v) => (classes ? word(names[v]) : say(v, 2));
  const real = (i) => input.y[i], guess = (z, i) => (classes ? best(z, 0, classes) : (lesson.shape.clock ? input.y[Math.max(0, i - 1)] : 0) + s.base + s.unit * z[0]);
  const ins = Array.from({ length: W }, (_, i) => inText(from + i)), steps = Float64Array.from({ length: W }, (_, i) => i + 1);

  /** Reads the stretch and sends the gradient of its last answer back. The gradient of the training step is put back afterwards. */
  function read() {
    const { net, out } = s, held = Float64Array.from(net.grad);
    net.start();
    const begin = open(s, emptyState(s, 1), 1), list = [];
    let state = begin;
    for (let i = 0; i < W; i++) { state = readRow(s, X, () => from + i, 1, state); list.push({ state, z: out(state.h) }); }
    const z = list[W - 1].z, label = net.input(Float64Array.of(truth[from + W - 1]), [1, 1]), loss = classes ? net.crossEntropy(z, label) : net.scale(net.mse(z, label), 0.5);
    net.backward(loss);
    const r = { h: new Float64Array(W * H), c: lstm ? new Float64Array(W * H) : null, gate: Object.fromEntries(gates.map(([name]) => [name, new Float64Array(W * H)])), z: [], back: new Float64Array(W), loss: loss.item() };
    list.forEach(({ state: q, z: v }, i) => {
      r.h.set(q.h.data.subarray(0, H), i * H); r.c?.set(q.c.data.subarray(0, H), i * H); r.z.push(Float64Array.from(v.data)); r.back[i] = sizeOf(q);
      for (const [name, place, size, where] of gates) for (let u = 0; u < H; u++) r.gate[name][i * H + u] = q[where].aux[u * size + place];
    });
    net.grad.set(held);
    r.p = classes ? r.z.map((v) => { let top = -Infinity, sum = 0; for (const a of v) top = Math.max(top, a); const e = Float64Array.from(v, (a) => Math.exp(a - top)); for (const a of e) sum += a; return e.map((a) => a / sum); }) : null;
    return r;
  }
  /** Length of the gradient of one answer at the states k steps before it, k = 0 … K, as a share of its length at the answer. */
  function measure({ s: q }) {
    const { net, out } = q, B = ends.length, held = Float64Array.from(net.grad), list = [];
    net.start();
    let state = open(q, emptyState(q, B), B);
    for (let i = K; i >= 0; i--) { state = readRow(q, X, (b) => ends[b] - i, B, state); list.push(state); }
    const z = out(state.h), y = net.input(Float64Array.from(ends, (i) => truth[i]), [B, 1]);
    net.backward(classes ? net.crossEntropy(z, y) : net.mse(z, y));
    const size = list.map(sizeOf).reverse();
    net.grad.set(held);
    return Float64Array.from(size, (v) => Math.max(-12, Math.log10(Math.max(1e-300, v / Math.max(1e-300, size[0])))));
  }

  let now = read(), plane = null, lengths = [];
  const strongest = (i) => { let u = 0, top = -1; for (let j = 0; j < H; j++) { const v = Math.abs(now.h[i * H + j] - (i ? now.h[(i - 1) * H + j] : 0)); if (v > top) { top = v; u = j; } } return u; };
  const matrixOf = (values, until, lit) => { const v = new Float32Array(H * W); for (let u = 0; u < H; u++) for (let i = 0; i <= until; i++) v[u * W + i] = values[i * H + u]; return { values: v, lit }; };
  const meanOf = (name, i) => { let m = 0; for (let u = 0; u < H; u++) m += now.gate[name][i * H + u] / H; return m; };
  const lengthAt = (i) => { let m = 0; for (let u = 0; u < H; u++) m += now.h[i * H + u] ** 2; return Math.sqrt(m / H); };

  const rows = lstm ? { x: 0, c: 1, h: 2, o: 3 } : { x: 0, h: 1, o: 2 };
  /** The unrolled net. until: how far it has read; back: from which step the gradient has come. */
  function graph(until, back = null) {
    const nodes = [], edges = [], share = (i) => (back === null ? 0 : i >= back ? Math.min(1, now.back[i] / Math.max(1e-300, now.back[W - 1])) : 0);
    for (let i = 0; i < W; i++) {
      const on = i <= until, p = now.p?.[i], g = guess(now.z[i], from + i);
      nodes.push({ id: `x${i}`, x: i, y: rows.x, label: ins[i], tone: i === key && byFar ? 'main' : 'quiet' });
      if (lstm) nodes.push({ id: `c${i}`, x: i, y: rows.c, tone: on ? 'c' : 'quiet', value: on ? Math.min(1, Math.abs(now.c[i * H + strongest(key)])) : 0 });
      nodes.push({ id: `h${i}`, x: i, y: rows.h, tone: on ? TONE[cell] : 'quiet', value: on ? lengthAt(i) : 0 });
      nodes.push({ id: `o${i}`, x: i, y: rows.o, label: on ? answerText(g) : '·', tone: !on ? 'quiet' : classes ? (g === real(from + i) ? 'good' : 'bad') : 'a', value: on && p ? p[g] : 0 });
      edges.push([`x${i}`, `h${i}`, on ? 0.5 : 0.1, 'quiet'], [`h${i}`, `o${i}`, back !== null && i === W - 1 ? 1 : on ? 0.5 : 0.1, back !== null && i === W - 1 ? 'main' : 'quiet']);
      if (i) {
        const a = back !== null ? share(i - 1) : on ? 0.6 : 0.1, tone = back !== null && i - 1 >= back ? 'main' : 'quiet';
        edges.push([`h${i - 1}`, `h${i}`, a, tone]);
        if (lstm) edges.push([`c${i - 1}`, `c${i}`, back !== null ? a : on ? meanOf('forget', i) : 0.1, tone], [`c${i}`, `h${i}`, on ? 0.4 : 0.1, 'quiet']);
      }
    }
    return { title: 'The net unrolled', nodes, edges, lit: back === null ? [`x${until}`, `h${until}`, `o${until}`] : [`h${back}`] };
  }
  function tokens(until) {
    const w = (text, tone, value) => ({ text, ...(tone ? { tone } : {}), ...(value === undefined ? {} : { value }) });
    return { title: 'The stretch step by step', rows: [
      { label: 'Input', items: ins.map((v, i) => w(v, i === until ? 'main' : 'quiet')) },
      { label: 'Right answer', items: ins.map((_, i) => w(answerText(real(from + i)), classes && real(from + i) !== s.usual ? 'main' : 'quiet')) },
      { label: 'The net says', items: ins.map((_, i) => { if (i > until) return w('', 'quiet'); const g = guess(now.z[i], from + i); return w(answerText(g), classes ? (g === real(from + i) ? 'good' : 'bad') : 'a', now.p ? now.p[i][g] : undefined); }) },
    ] };
  }
  const gateLines = (until) => ({ title: 'All gates, mean of the units', x: steps, at: until + 1, lines: gates.filter(([name]) => name !== 'new').map(([name], i) => ({ label: `${name} gate`, tone: 'def'[i], y: Float32Array.from({ length: until + 1 }, (_, k) => meanOf(name, k)) })), range: [0, 1], axes: { x: 'step', y: 'mean of all units' } });

  /** Where the state goes when the same quiet input comes again and again, on the plane in which the states of the stretch spread most. */
  const quiet = new Float64Array(s.d);
  s.reader.sizes.forEach((k, j) => { if (!k) { quiet[j] = s.reader.mean[j]; return; } const c = new Float64Array(k); for (let i = 0; i < Math.min(n, 5000); i++) c[X[i * s.d + j]]++; quiet[j] = c.indexOf(Math.max(...c)); });
  const quietName = s.reader.signs ? ` while the input is “${wordOf(quiet[0])}”` : ' with the mean input';
  function field(until) {
    const P = new Float64Array(W * wide);
    for (let i = 0; i < W; i++) { P.set(now.h.subarray(i * H, (i + 1) * H), i * wide); if (lstm) P.set(now.c.subarray(i * H, (i + 1) * H), i * wide + H); }
    plane = planeOf(P, W, wide, plane);
    const { mean, axes: [e, f] } = plane, spot = (i) => { let x = 0, y = 0; for (let j = 0; j < wide; j++) { const v = P[i * wide + j] - mean[j]; x += v * e[j]; y += v * f[j]; } return [x, y]; };
    const path = Array.from({ length: W }, (_, i) => spot(i)), box = fitTo(path, { air: 0.2, square: true }), x = [box.x0, box.x1], y = [box.y0, box.y1], w = 13, h = 11, B = w * h;
    const state = { h: new Float64Array(B * H), ...(lstm ? { c: new Float64Array(B * H) } : {}) };
    for (let r = 0, b = 0; r < h; r++) for (let q = 0; q < w; q++, b++) {
      const u = x[0] + ((q + 0.5) / w) * (x[1] - x[0]), v = y[0] + ((r + 0.5) / h) * (y[1] - y[0]);
      for (let j = 0; j < wide; j++) { const z = mean[j] + u * e[j] + v * f[j]; if (j < H) state.h[b * H + j] = Math.max(-1, Math.min(1, z)); else state.c[b * H + j - H] = z; }
    }
    const held = Float64Array.from(s.net.grad);
    s.net.start({ train: false });
    const next = readRow(s, quiet, () => 0, B, open(s, state, B)), dx = new Float32Array(B), dy = new Float32Array(B);
    for (let b = 0; b < B; b++) for (let j = 0; j < wide; j++) { const v = j < H ? next.h.data[b * H + j] - state.h[b * H + j] : next.c.data[b * H + j - H] - state.c[b * H + j - H]; dx[b] += v * e[j]; dy[b] += v * f[j]; }
    s.net.grad.set(held);
    return { title: 'Where a quiet step moves the state', x, y, arrows: { w, h, dx, dy }, paths: [{ points: path.slice(0, until + 1), tone: TONE[cell], label: 'state' }], at: path[until], axes: { x: `state, direction 1${quietName}`, y: 'state, direction 2' } };
  }

  /* Answers: by distance, or along the stretch */
  const L = Math.min(80, n), start = Math.max(0, Math.min(n - L, from));
  function pass(rowsOf, B, T, hear) {
    const held = Float64Array.from(s.net.grad);
    s.net.start({ train: false });
    let state = open(s, emptyState(s, B), B);
    for (let i = 0; i < T; i++) { state = readRow(s, X, (b) => rowsOf(b, i), B, state); hear(i, s.out(state.h).data); }
    s.net.grad.set(held);
  }
  const sample = byFar ? BINS.flatMap((top, k) => { const pool = asked.filter((i) => i >= BACK && farOf(i) <= top && farOf(i) > (k ? BINS[k - 1] : 0)), step = Math.max(1, pool.length / 24); return Array.from({ length: Math.min(24, pool.length) }, (_, j) => pool[Math.floor(j * step)]); }) : [];
  /** Share of right answers for 1 to 10, 11 to 20 … steps back. */
  function byDistance(list) {
    const hit = new Float64Array(4), all = new Float64Array(4);
    if (list.length) pass((b, i) => list[b] - BACK + i, list.length, BACK + 1, (i, z) => { if (i === BACK) list.forEach((r, b) => { const k = BINS.findIndex((top) => farOf(r) <= top); all[k]++; if (best(z, b * classes, classes) === truth[r]) hit[k]++; }); });
    return { hit, all };
  }
  let recall = null;
  function answers(fresh) {
    if (byFar) {
      if (fresh || !recall) recall = byDistance(sample);
      const x = [], y = [];
      for (let k = 0; k < 4; k++) if (recall.all[k]) { x.push(BINS[k] - 5); y.push(recall.hit[k] / recall.all[k]); }
      return { title: 'Right answers by distance', at: null, x: Float64Array.from(x), lines: [{ label: 'right answers', tone: TONE[cell], y: Float32Array.from(y) }, { label: 'guessing', tone: 'quiet', dash: true, y: new Float32Array(x.length).fill(1 / Math.max(1, classes - 1)) }], range: [0, 1], axes: { x: 'steps back to the mark', y: 'share right' } };
    }
    const x = Float64Array.from({ length: L }, (_, i) => i + 1), y = new Float32Array(L);
    pass((b, i) => start + i, 1, L, (i, z) => { if (classes) { const v = z, top = Math.max(...v); let sum = 0; for (const a of v) sum += Math.exp(a - top); y[i] = Math.exp(v[truth[start + i]] - top) / sum; } else y[i] = guess(z, start + i); });
    if (classes) return { title: 'How sure it is of the right answer', x, lines: [{ label: 'chance given to the right answer', tone: TONE[cell], y }], range: [0, 1], axes: { x: 'step', y: 'chance' } };
    const lines = [{ label: 'measured', tone: 'quiet', y: Float32Array.from({ length: L }, (_, i) => real(start + i)) }, { label: 'said one step before', tone: TONE[cell], y }];
    return { title: 'One step ahead', x, lines, axes: { x: 'step', y: input.data?.target?.name ?? 'y' } };
  }

  const raceOf = () => {
    const m = own.race.length, k = Math.min(m, 120), at = Int32Array.from({ length: k }, (_, i) => Math.round((i * (m - 1)) / Math.max(1, k - 1)));
    return { title: 'The three cells side by side', x: Float64Array.from(at), lines: all.map((a) => ({ label: SHORT[a.cell], tone: TONE[a.cell], ...(a.main ? {} : { dash: true }), y: Float32Array.from(at, (i) => Math.min(a.race[Math.min(i, a.race.length - 1)], 1e6)) })), axes: { x: 'update', y: 'loss' } };
  };
  const backView = () => ({ title: 'Length of the gradient', at: null, x: Float64Array.from({ length: K + 1 }, (_, i) => i), lines: all.map((a, i) => ({ label: SHORT[a.cell], tone: TONE[a.cell], y: lengths[i] })), axes: { x: 'steps back', y: 'length of the gradient, power of ten' } });
  const still = (until) => ({
    graph: graph(until), 'matrix:state': { title: 'State of every unit', rows: H, cols: W, tone: 'two-sided', colNames: ins, axes: { x: 'step', y: 'unit' }, ...matrixOf(now.h, until, [[strongest(Math.min(key, until)), until]]) }, tokens: tokens(until),
    ...(keep ? { 'matrix:gates': { title: lstm ? 'Forget gate: how much of the cell stays' : 'Update gate: how much of the state stays', rows: H, cols: W, tone: 'one-sided', colNames: ins, axes: { x: 'step', y: 'unit' }, ...matrixOf(now.gate[keep[0]], until, []) }, 'series:gates': gateLines(until) } : {}),
  });

  const api = {
    /** Everything after an update. */
    all(k, first) {
      now = read();
      lengths = all.map((a, i) => (a.lost ? lengths[i] : measure(a)));
      return { ...still(W - 1), 'series:back': backView(), 'series:race': raceOf(), flow: field(W - 1), 'series:answer': answers(first || api.count++ % 4 === 0) };
    },
    count: 0,
    begin(a, weights) {
      const what = byFar ? `${asked.length} of ${n} rows ask for a mark seen before.` : lesson.shape.clock ? 'It reads the last change and says the next one.' : classes ? `${n} steps, ${classes} possible answers.` : `${n} steps, one number each.`;
      return { say: `The ${NAMES[a.cell]} with ${H} units has ${weights} weights, all random still. ${what}`, eq: classes ? 'loss' : 'square', put: { L: say(a.loss) } };
    },

    /** One stretch from close by: read, compare, send back. l: what the training step found, or null after the training. */
    *closeUp(tell, l) {
      now = read();
      const shown = [...new Set([0, 1, key, Math.min(W - 1, key + 1), ...Array.from({ length: 5 }, (_, i) => Math.round(((i + 1) * (W - 1)) / 5))])].sort((a, b) => a - b);
      for (const i of shown) {
        const u = strongest(i), pick = (name) => now.gate[name]?.[i * H + u], parts = { u: u + 1, i: i + 1, x: ins[i], h: now.h[i * H + u], old: i ? now.h[(i - 1) * H + u] : 0, c: now.c?.[i * H + u], oldC: now.c ? (i ? now.c[(i - 1) * H + u] : 0) : undefined, gate: pick };
        const told = tell(parts), list = i === key ? told : told.slice(-1);
        for (const q of list) yield { ...q, views: { ...still(i), 'matrix:state': { ...matrixOf(now.h, i, [[u, i]]) }, ...(keep ? { 'matrix:gates': matrixOf(now.gate[keep[0]], i, [[u, i]]) } : {}), flow: { paths: field(i).paths, at: field(i).at } } };
      }
      const i = W - 1, g = guess(now.z[i], from + i), t = real(from + i);
      yield { phase: 'loss', eq: classes ? 'loss' : 'square', put: { L: say(now.loss) }, views: { tokens: tokens(i) },
        say: classes ? `The net says “${answerText(g)}”, right is “${answerText(t)}”. That answer had the chance ${say(now.p[i][t])}: loss ${say(now.loss)}.` : `The net says ${say(g)}, measured was ${say(t)}. Loss of this step: ${say(now.loss)}.` };
      const whole = now.back[i];
      for (const k of [...new Set([0, 1, 2, 4, 7, 11, 16, W - 1 - key, W - 1])].filter((k) => k >= 0 && k < W).sort((a, b) => a - b)) {
        const share = whole > 0 ? now.back[i - k] / whole : 0;
        yield { phase: 'back', eq: 'back', put: { k, g_k: say(share) }, views: { graph: graph(i, i - k), 'matrix:state': { lit: [[strongest(i - k), i - k]] }, 'series:back': { at: k } },
          say: k === 0 ? `The gradient starts at the last state with length ${say(whole)}.` : `${k} step${k > 1 ? 's' : ''} back it has ${percent(share)} of that length${byFar && i - k === key ? ', and here stood the mark' : ''}.` };
      }
    },

    /** After the training: the net without help. */
    *alone() {
      if (byFar) {
        const full = asked.filter((i) => i >= BACK), part = full.length > 400 ? full.filter((_, i) => i % Math.ceil(full.length / 400) === 0) : full, { hit, all: of } = (recall = byDistance(part));   // the picture shows what the sentences say
        for (let k = 0; k < 4; k++) if (of[k]) yield { phase: 'alone', views: { 'series:answer': { ...answers(false), at: BINS[k] - 5 } }, say: `Marks ${BINS[k] - 9} to ${BINS[k]} steps back: ${hit[k]} of ${of[k]} answers are right, ${percent(hit[k] / of[k])}.` };
        return;
      }
      if (!s.loops) { yield { phase: 'alone', views: { 'series:answer': answers(true) }, say: classes ? 'The chance it gives to the right answer, step by step, with the weights it has now.' : 'What it says one step before, beside what was measured.' }; return; }
      const begin = X.slice(start, start + 24), made = goOn(s, begin, classes ? 60 : 56, { rng: classes ? rng.fork('write') : null, warmth: 0.6 });
      for (let k = 10; k <= made.length; k += 10) {
        if (classes) yield { phase: 'alone', views: { tokens: { rows: [{ label: 'Input', items: Array.from(begin, (v) => ({ text: word(names[v]), tone: 'quiet' })) }, { label: 'Right answer', items: Array.from({ length: 24 }, (_, i) => ({ text: start + 24 + i < n ? word(names[X[start + 24 + i]]) : '', tone: 'quiet' })) }, { label: 'The net says', items: Array.from(made.subarray(0, k), (v) => ({ text: word(names[v]), tone: TONE[cell] })) }] } }, say: `It writes alone, each letter is its next input: “${Array.from(made.subarray(0, k), (v) => names[v]).join('').replace(/\s+/g, ' ').slice(-60)}”` };
        else { const old = answers(true); yield { phase: 'alone', views: { 'series:answer': { ...old, lines: [old.lines[0], { label: 'alone, without new measurements', tone: TONE[cell], x: Float64Array.from({ length: k + 1 }, (_, i) => 24 + i), y: Float32Array.from({ length: k + 1 }, (_, i) => (i ? made[i - 1] : begin[23])) }] } }, say: `From step 24 on it gets no measurement: its own answer is its next input. ${k} steps so far.` }; }
      }
    },
    /** The pictures of the last frame: the way back is over. What the net wrote alone stays. */
    rest() { const { tokens: text, ...views } = still(W - 1); return { ...views, ...(s.loops && classes ? {} : { tokens: text }), 'series:back': { at: null }, ...(byFar ? { 'series:answer': { at: null } } : {}) }; },
    end(first, cut) {
      const others = all.slice(1).map((a) => `${SHORT[a.cell]} ${a.lost ? 'exploded' : say(a.loss)}`).join(', ');
      return `Done. The loss ${sayPair(first, own.loss, { verb: own.loss < first ? 'fell' : 'rose' })}${others ? `; beside it: ${others}` : ''}. ${cut} gradient${cut === 1 ? ' was' : 's were'} longer than the limit.`;
    },
  };
  return api;
}
