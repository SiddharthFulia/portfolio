// Backpropagation: the derivative of the loss by every weight, in one pass back through the net.
// Four ways to the same numbers: node by node, with matrices, forwards (one pass for each weight), and through layers without end.
// Every way is checked against finite differences, then a few steps downhill use the gradient.
import { fitTo, flowOf, say, sayPair, thin } from '../../core/fit.js';

/* ── The small net: two inputs, H hidden units with a bend, one answer, half the squared error ── */
// θ = [w₁₁ … w₁H, w₂₁ … w₂H, b₁ … bH, v₁ … vH, c], so W is inputs × units
const GIVEN = { w: [1.1, 0.3, -0.8, -0.1, 0.9, 0.6, 1.2, 0.9], b: [0.6, 0.8, -0.7, -0.6], v: [0.4, 0.7, -0.8, -1.1], c: 0.3, flow: [1.2, 0.3] };
const ROWS = { X: [0, 0, 0, 1, 1, 0, 1, 1], y: [0, 1, 1, 0], m: 4 }; // exclusive or: 1 if exactly one input is 1
const BENDS = {                                          // value, and its slope written with the value
  tanh: [Math.tanh, (h) => 1 - h * h],
  sigmoid: [(a) => 1 / (1 + Math.exp(-a)), (h) => h * (1 - h)],
  relu: [(a) => (a > 0 ? a : 0), (h) => (h > 0 ? 1 : 0)],
};
const DOWN = '₀₁₂₃₄₅₆₇₈₉', sub = (i) => [...String(i)].map((c) => DOWN[c]).join('');
const par = (v) => (v < 0 ? `(${say(v)})` : say(v));       // a factor in a sentence
const countOf = (H) => 4 * H + 1;
const namesOf = (H) => { const j = Array.from({ length: H }, (_, q) => q + 1); return [...j.map((q) => `w${sub(`1${q}`)}`), ...j.map((q) => `w${sub(`2${q}`)}`), ...j.map((q) => `b${sub(q)}`), ...j.map((q) => `v${sub(q)}`), 'c']; };
function firstWeights(H, start, rng) {
  if (start === 'chance') return Float64Array.from({ length: countOf(H) }, () => Math.round(12 * rng.normal()) / 10 || 0.5);
  const theta = new Float64Array(countOf(H));
  for (let j = 0; j < H; j++) { theta[j] = GIVEN.w[2 * j]; theta[H + j] = GIVEN.w[2 * j + 1]; theta[2 * H + j] = GIVEN.b[j]; theta[3 * H + j] = GIVEN.v[j]; }
  theta[4 * H] = GIVEN.c;
  return theta;
}

/**
 * The net as a list of nodes, each after everything it needs. A node knows its parents, and from the values v it makes its own value
 * and the local slopes by every parent. Nothing else is needed for a pass back or a pass forwards.
 */
function graphOf(H, act) {
  const [bend, slope] = BENDS[act], nodes = [], at = {}, names = namesOf(H);
  const add = (id, name, kind, x, y, from = [], make = null, local = null) => { at[id] = nodes.length; nodes.push({ id, i: nodes.length, name, kind, x, y, from: from.map((f) => at[f]), make, local }); };
  const mid = (j) => 3 * (H - 1 - j);
  add('x1', 'x₁', 'input', 0, 3 * (H - 1) * 0.75 + 0.5); add('x2', 'x₂', 'input', 0, 3 * (H - 1) * 0.25 - 0.5); add('y', 'y', 'input', 6, 1.5 * (H - 1) - 1.6);
  for (let j = 0; j < H; j++) { add(`w1${j}`, names[j], 'weight', 1.1, mid(j) + 1); add(`w2${j}`, names[H + j], 'weight', 1.1, mid(j)); add(`b${j}`, names[2 * H + j], 'weight', 1.1, mid(j) - 1); }
  for (let j = 0; j < H; j++) add(`v${j}`, names[3 * H + j], 'weight', 3.9, mid(j) + 1);
  add('c', 'c', 'weight', 3.9, -1.2);
  for (let j = 0; j < H; j++) {
    add(`a${j}`, `a${sub(j + 1)}`, 'sum', 2.2, mid(j), [`w1${j}`, 'x1', `w2${j}`, 'x2', `b${j}`], (v) => v[0] * v[1] + v[2] * v[3] + v[4], (v) => [v[1], v[0], v[3], v[2], 1]);
    add(`h${j}`, `h${sub(j + 1)}`, 'bend', 3.1, mid(j), [`a${j}`], (v) => bend(v[0]), (v) => [slope(bend(v[0]))]);
  }
  const ends = Array.from({ length: H }, (_, j) => [`v${j}`, `h${j}`]).flat();
  add('out', 'ŷ', 'answer', 5, 1.5 * (H - 1), [...ends, 'c'],
    (v) => { let s = v[2 * H]; for (let j = 0; j < H; j++) s += v[2 * j] * v[2 * j + 1]; return s; },
    (v) => { const l = []; for (let j = 0; j < H; j++) l.push(v[2 * j + 1], v[2 * j]); l.push(1); return l; });
  add('L', 'L', 'loss', 6, 1.5 * (H - 1), ['out', 'y'], (v) => (v[0] - v[1]) ** 2 / 2, (v) => [v[0] - v[1], v[1] - v[0]]);
  const leaf = [];                                       // leaf[i]: the node of weight i
  for (const kind of ['w1', 'w2', 'b', 'v']) for (let j = 0; j < H; j++) leaf.push(at[`${kind}${j}`]);
  leaf.push(at.c);
  return { nodes, at, leaf, work: nodes.filter((n) => n.make) };
}
const fill = (g, theta, x, y) => { const v = new Float64Array(g.nodes.length); v[g.at.x1] = x[0]; v[g.at.x2] = x[1]; v[g.at.y] = y; g.leaf.forEach((n, i) => { v[n] = theta[i]; }); return v; };
const seen = (node, v) => node.from.map((p) => v[p]);
const run = (g, v) => { for (const n of g.work) v[n.i] = n.make(seen(n, v)); return v[g.at.L]; };
/** All derivatives of L from one pass back. v: the values after run(). */
function back(g, v) {
  const d = new Float64Array(g.nodes.length);
  d[g.at.L] = 1;
  for (let k = g.work.length - 1; k >= 0; k--) { const n = g.work[k], l = n.local(seen(n, v)); n.from.forEach((p, q) => { d[p] += d[n.i] * l[q]; }); }
  return d;
}

/** One pass forwards for weight i: every node carries its slope by this weight. Gives ∂L/∂θᵢ. v is filled on the way. */
function ahead(g, v, i) {
  const d = new Float64Array(g.nodes.length);
  d[g.leaf[i]] = 1;
  for (const n of g.work) { const from = seen(n, v), l = n.local(from); v[n.i] = n.make(from); n.from.forEach((p, q) => { d[n.i] += l[q] * d[p]; }); }
  return d[g.at.L];
}

/* ── The same net with matrices, for m rows at once ── */
function matrixPass(X, y, m, theta, H, act) {
  const [bend, slope] = BENDS[act], A = new Float64Array(m * H), B = new Float64Array(m * H), out = new Float64Array(m);
  let loss = 0;
  for (let i = 0; i < m; i++) {
    let s = theta[4 * H];
    for (let j = 0; j < H; j++) {
      const a = X[2 * i] * theta[j] + X[2 * i + 1] * theta[H + j] + theta[2 * H + j];
      A[i * H + j] = a; B[i * H + j] = bend(a);
      s += B[i * H + j] * theta[3 * H + j];
    }
    out[i] = s;
    loss += (s - y[i]) ** 2 / (2 * m);
  }
  return {
    A, B, out, loss,
    backward() {
      const dOut = new Float64Array(m), dA = new Float64Array(m * H), grad = new Float64Array(countOf(H));
      for (let i = 0; i < m; i++) { dOut[i] = (out[i] - y[i]) / m; grad[4 * H] += dOut[i]; }
      for (let i = 0; i < m; i++) for (let j = 0; j < H; j++) {
        grad[3 * H + j] += B[i * H + j] * dOut[i];       // Hᵀ δ
        const d = (dA[i * H + j] = dOut[i] * theta[3 * H + j] * slope(B[i * H + j])); // (δ vᵀ) ⊙ φ′(A)
        grad[j] += X[2 * i] * d; grad[H + j] += X[2 * i + 1] * d; // Xᵀ δ_A
        grad[2 * H + j] += d;
      }
      return { dOut, dA, grad };
    },
  };
}

/* ── Layers without end: z′ = tanh(wz + b) for a time of 2, and K layers that take a K-th of the way each ── */
const T = 2;
/** K layers z ← z + h·tanh(wz + b), and the pass back. Gives z and a = ∂L/∂z after every layer, and the derivatives by w and b. */
function layersPass(z0, y, w, b, K) {
  const h = T / K, z = new Float64Array(K + 1), a = new Float64Array(K + 1);
  z[0] = z0;
  for (let k = 0; k < K; k++) z[k + 1] = z[k] + h * Math.tanh(w * z[k] + b);
  a[K] = z[K] - y;
  let dw = 0, db = 0;
  for (let k = K - 1; k >= 0; k--) { const s = h * (1 - Math.tanh(w * z[k] + b) ** 2); dw += a[k + 1] * s * z[k]; db += a[k + 1] * s; a[k] = a[k + 1] * (1 + s * w); }
  return { z, a, loss: (z[K] - y) ** 2 / 2, grad: [dw, db, a[0]] };
}
/** The differential equation solved exactly: with u = wz + b it is u′ = w·tanh(u), so sinh(u) grows like exp(wt). */
function exactFlow(z0, y, w, b) {
  if (Math.abs(w) < 1e-4) w = w < 0 ? -1e-4 : 1e-4;      // the formula divides by w
  const u0 = w * z0 + b, zAt = (t) => (Math.asinh(Math.sinh(u0) * Math.exp(w * t)) - b) / w;
  const grow = (t) => { const s = Math.sinh(u0) * Math.exp(w * t); return (Math.cosh(u0) * Math.exp(w * t)) / Math.sqrt(1 + s * s); }; // ∂z(t)/∂z(0)
  const end = zAt(T), a1 = end - y, G = grow(T), E = Math.exp(w * T), u1 = w * end + b;
  const byW = ((Math.cosh(u0) * z0 + Math.sinh(u0) * T) * E) / Math.cosh(u1) / w - (u1 - b) / (w * w);
  return { zAt, aAt: (t) => (a1 * G) / grow(t), loss: a1 * a1 / 2, grad: [a1 * byW, (a1 * (G - 1)) / w, a1 * G] };
}

/** (L(θ + ε) − L(θ − ε)) / 2ε for entry i. */
function nudged(f, theta, i, eps) {
  const t = Float64Array.from(theta);
  t[i] = theta[i] + eps; const up = f(t);
  t[i] = theta[i] - eps; const down = f(t);
  return { up, down, slope: (up - down) / (2 * eps) };
}
const far = ({ off, eps, corner }) => (off < 1e-4 ? `Greatest distance ${say(off)}.` : corner ? `Distance ${say(off)}: a sum is right in the corner of ReLU.` : `Distance ${say(off)}: the nudge ${say(eps)} is too ${eps > 1e-6 ? 'long' : 'short'}.`);
const walked = ({ steps, loss, last }, word = '') => (steps ? `After ${steps} ${steps === 1 ? 'step' : 'steps'}${word} the loss ${sayPair(loss, last, { verb: last < loss ? 'fell' : 'rose' })}.` : 'No step downhill was taken.');
const apart = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };

/* ── Pictures ── */
const TONE = { input: 'c', weight: 'a', sum: 'quiet', bend: 'b', answer: 'main', loss: 'bad' };
/** The net as a graph: each node with its value and, as soon as it is known, its derivative. */
function drawGraph(g, v, known, d, { lit = [], word = '∂', slopes = null } = {}) {
  const nodes = g.nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, label: `${n.name}${known.has(n.i) ? ` = ${say(v[n.i])}` : ''}${d?.has(n.i) ? `\n${word} ${say(d.get(n.i))}` : ''}`, tone: TONE[n.kind], ...(known.has(n.i) ? { value: v[n.i] } : {}) }));
  const edges = [];
  for (const n of g.work) { const on = slopes === n.i, l = on ? n.local(seen(n, v)) : null; n.from.forEach((p, q) => edges.push([g.nodes[p].id, n.id, on ? l[q] : 1, on ? 'main' : 'quiet'])); }
  return { title: 'Every node with its value and its derivative', nodes, edges, lit };
}
const table = (rows, cols, values, more = {}) => ({ rows: rows.length, cols: cols.length, values: Float64Array.from(values), rowNames: rows, colNames: cols, tone: 'two-sided', numbers: true, ...more });
const gradBars = (names, grad) => ({ title: 'Derivative of the loss by each weight', items: names.map((label, i) => ({ label, value: grad ? grad[i] : 0, tone: grad && grad[i] < 0 ? 'b' : 'a' })) });
/** The loss over one weight, with the straight line that the derivative draws. */
function lossCurve(f, theta, i, name, grad) {
  const n = 61, x = Float64Array.from({ length: n }, (_, q) => theta[i] - 1.5 + (3 * q) / (n - 1)), t = Float64Array.from(theta), y = new Float64Array(n);
  for (let q = 0; q < n; q++) { t[i] = x[q]; y[q] = f(t); }
  const lines = [{ label: 'loss', y, tone: 'main' }];
  if (grad) { const now = f(theta); lines.push({ label: 'slope from the gradient', y: Float64Array.from(x, (v) => now + grad[i] * (v - theta[i])), tone: 'b', dash: true }); }
  return { title: `The loss when only ${name} changes`, x, lines, at: theta[i], axes: { x: name, y: 'loss' }, band: null };
}
/** Value z and derivative a as a point that flows: dz/dt = f(z), da/dt = −a·f′(z). */
function flowPicture(z0, y, w, b, K, from = 0) {
  const { z, a } = layersPass(z0, y, w, b, K), real = exactFlow(z0, y, w, b), smooth = Array.from({ length: 61 }, (_, q) => { const t = (T * q) / 60; return [real.zAt(t), real.aAt(t)]; });
  const steps = Array.from(z, (v, k) => [v, a[k]]), box = fitTo([smooth, steps, [[z0, 0]]], { air: 0.15 }), x = [box.x0, box.x1], up = [box.y0, box.y1];
  return {
    title: 'Value and derivative on their way through layers without end', x, y: up, axes: { x: 'value z', y: 'derivative a of the loss by z' },
    arrows: flowOf((q, p) => { const h = Math.tanh(w * q + b); return [h, -p * w * (1 - h * h)]; }, { x, y: up }, 17, 13), at: steps[from],
    paths: [{ points: smooth, tone: 'quiet', dash: true, label: 'layers without end' }, { points: steps.slice(from), tone: 'main', label: K === 1 ? '1 layer' : `${K} layers` }],
  };
}

/* ── What all ways share: the check by finite differences, the price, and some steps downhill ── */
function* check(s, f, names, look, count, picture) {
  const { grad, eps, start } = s, n = start.length, keep = look ? thin(n, 40) : null;
  s.numeric = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const { up, down, slope } = nudged(f, start, i, eps);
    s.numeric[i] = slope;
    count(2);
    if (!look || !keep(i)) continue;
    if (yield {
      phase: 'check', eq: 'differences', put: { 'L_+': say(up, 8), 'L_-': say(down, 8), '\\partial L/\\partial \\theta_i': say(slope, 4) },
      say: `Nudge ${names[i]} up and down by ${say(eps)}: the loss gives the slope ${say(slope, 4)}. The pass said ${say(grad[i], 4)}.`, views: picture(i),
    }) return true;
  }
  s.off = apart(s.numeric, grad);
  if (!look) return yield { phase: 'check' };
  return false;
}
function* downhill(s, f, gradAt, { rate, rounds }, look, count, picture, price = 2) { // price: passes for one gradient, the one there included
  const keep = look ? thin(rounds, 60) : null, theta = Float64Array.from(s.start);
  let loss = f(theta), lost = false;
  s.theta = theta; s.steps = 0;
  for (let round = 1; round <= rounds; round++) {
    const g = gradAt(theta), old = loss, before = Float64Array.from(theta), slope = Math.hypot(...g);
    if (slope < 1e-12) break;                             // nothing left to do
    for (let i = 0; i < theta.length; i++) theta[i] -= rate * g[i];
    count(price);
    loss = f(theta);
    if (!(loss < 1e6 * (1 + s.loss))) { theta.set(before); loss = old; lost = true; }
    s.last = loss;
    if (lost) break;
    s.steps = round;
    if (look ? keep(round) : round % 50 === 0) {
      if (yield look
        ? { phase: 'step', eq: 'step', put: { eta: rate }, say: `Step ${round}: ${round === 1 ? `the gradient costs ${price} passes, then every weight moves against its slope. The` : 'the'} loss ${sayPair(old, loss)}.`, values: { loss, slope }, views: picture(theta, g) }
        : { phase: 'step', values: { loss, slope } }) return true;
    }
  }
  if (lost && look) yield { phase: 'step', eq: 'step', put: { eta: rate }, say: 'The steps are too long: the loss explodes, so the run ends here. Take a smaller learning rate.', values: { loss } };
  return false;
}
/** Gives every frame its step, and adds the values that all frames have. */
function* numbered(frames, of, more) {
  let step = -1, r = frames.next();
  while (!r.done) { step = Math.min(of, step + 1); const { values, ...f } = r.value; r = frames.next(yield { ...f, step, of, values: { ...values, ...more() } }); }
  return r.value;
}

/* ── Node by node, backwards or forwards ── */
function* small({ params, way, rng, look }) {
  const { act, hidden: H, rate, rounds, nudge: eps } = params, g = graphOf(H, act), names = namesOf(H), P = names.length, W = g.work.length;
  const x = [params.x1, params.x2], y = params.y, start = firstWeights(H, params.start, rng), s = { way, H, act, eps, start, theta: start, grad: new Float64Array(P), numeric: new Float64Array(P), loss: 0, last: 0, off: 0, steps: 0 };
  let visits = 0;
  const passes = (k) => { visits += k * W; }, f = (theta) => run(g, fill(g, theta, x, y)), gradAt = (theta) => { const v = fill(g, theta, x, y); if (way === 'forward') return g.leaf.map((_, i) => ahead(g, v, i)); run(g, v); const d = back(g, v); return g.leaf.map((n) => d[n]); };
  const v = fill(g, start, x, y), known = new Set(g.nodes.filter((n) => !n.make).map((n) => n.i)), d = new Map(), lines = g.nodes.filter((n) => n.id !== 'y');
  const sheet = (word, lit = []) => table(lines.map((n) => n.name), word ? ['value', word] : ['value'], lines.flatMap((n) => [known.has(n.i) ? v[n.i] : 0, ...(word ? [d.get(n.i) ?? 0] : [])]), { title: 'The numbers of this pass', lit: lit.map((i) => [lines.findIndex((n) => n.i === i), 0]).filter(([r]) => r >= 0) });
  const of = (way === 'forward' ? 2 * W + P : 2 * W) + P + rounds + 4;
  return yield* numbered(work(), of, () => ({ visits }));

  function* work() {
    if (yield look ? {
      phase: 'start', eq: 'net', put: { x_1: x[0], x_2: x[1] }, say: `${P} weights, two inputs and one right answer, ${say(y)}. What does the loss do when one weight grows a little?`,
      views: { graph: drawGraph(g, v, known, null), series: lossCurve(f, start, 0, names[0], null), matrix: sheet(null), bars: gradBars(names, null), flow: flowPicture(0.5, 0, ...GIVEN.flow, 8) },
    } : { phase: 'start' }) { s.loss = s.last = run(g, v); return s; }

    if (way === 'forward') {
      for (let i = 0; i < P; i++) {
        const close = look && i === 0;
        d.clear(); known.clear();
        for (const n of g.nodes) if (!n.make) { known.add(n.i); d.set(n.i, 0); }
        d.set(g.leaf[i], 1);
        for (const n of g.work) {
          const from = seen(n, v), l = n.local(from);
          v[n.i] = n.make(from); known.add(n.i);
          d.set(n.i, n.from.reduce((t, p, q) => t + l[q] * d.get(p), 0));
          visits++;
          if (close && (yield { phase: 'carry', eq: 'dual', put: { '\\dot v': say(d.get(n.i)) }, say: `${n.name} = ${say(v[n.i])}. When ${names[0]} grows a little, ${n.name} ${d.get(n.i) ? `${d.get(n.i) > 0 ? 'grows' : 'falls'} ${say(Math.abs(d.get(n.i)))} times as much` : 'does not move'}.`, views: { graph: drawGraph(g, v, known, d, { lit: [n.id], word: `by ${names[0]}`, slopes: n.i }), matrix: sheet(`by ${names[0]}`, [n.i]) } })) { s.loss = s.last = run(g, v); return s; }
        }
        s.loss = s.last = v[g.at.L];
        s.grad[i] = d.get(g.at.L);
        if (look && (yield { phase: 'carry', eq: 'dual', put: { '\\dot v': say(s.grad[i]) }, values: { loss: s.loss }, say: `Pass ${i + 1} of ${P} is over. It gives one number, the derivative by ${names[i]}: ${say(s.grad[i])}. ${i + 1 < P ? 'The next weight needs a pass of its own.' : 'Now the gradient is complete.'}`, views: { graph: drawGraph(g, v, known, d, { lit: [g.nodes[g.leaf[i]].id, 'L'], word: `by ${names[i]}` }), matrix: sheet(`by ${names[i]}`, [g.at.L]), bars: gradBars(names, s.grad), series: lossCurve(f, start, i, names[i], s.grad) } })) return s;
      }
      if (!look && (yield { phase: 'carry', values: { loss: s.loss } })) return s;
    } else {
      for (const n of g.work) {
        const from = seen(n, v);
        v[n.i] = n.make(from); known.add(n.i); visits++;
        if (!look) continue;
        const words = n.kind === 'sum' ? `${n.name} = ${par(from[0])} · ${par(from[1])} + ${par(from[2])} · ${par(from[3])} + ${par(from[4])} = ${say(v[n.i])}. Each input times its weight, and the fixed number.` : n.kind === 'bend' ? `${n.name} = ${act}(${say(from[0])}) = ${say(v[n.i])}. The unit bends its sum.` : n.kind === 'answer' ? `The net says ${say(v[n.i])}. The right answer is ${say(y)}.` : `The loss is half the squared error: ½ · ${par(from[0] - from[1])}² = ${say(v[n.i])}.`;
        if (yield { phase: 'forward', eq: { sum: 'net', bend: 'net', answer: 'answer', loss: 'answer' }[n.kind], put: { [{ sum: 'a_j', bend: 'h_j', answer: '\\hat y', loss: 'L' }[n.kind]]: say(v[n.i]) }, values: n.kind === 'loss' ? { loss: v[n.i] } : {}, say: words, views: { graph: drawGraph(g, v, known, null, { lit: [n.id, ...n.from.map((p) => g.nodes[p].id)], slopes: n.i }), matrix: sheet(null, [n.i]) } }) { s.loss = s.last = run(g, v); return s; }
      }
      s.loss = s.last = v[g.at.L];
      if (!look && (yield { phase: 'forward', values: { loss: s.loss } })) return s;
      const all = back(g, v);
      g.leaf.forEach((n, i) => { s.grad[i] = all[n]; });
      d.set(g.at.L, 1);
      for (let k = W - 1; k >= 0; k--) {                 // the same pass once more, one node at a time, to watch it
        const n = g.work[k], l = n.local(seen(n, v)), mine = d.get(n.i);
        n.from.forEach((p, q) => { if (p !== g.at.y) d.set(p, (d.get(p) ?? 0) + mine * l[q]); });
        visits++;
        if (!look) continue;
        const j = n.kind === 'sum' ? Number(n.id.slice(1)) : 0, main = n.kind === 'answer' ? 1 : 0, p = g.nodes[n.from[main]];
        const words = n.kind === 'loss' ? `The loss by itself has the slope 1. By the answer it is ŷ − y = ${say(l[0])}.`
          : n.kind === 'answer' ? `ŷ hands ${say(mine)} back. Times v₁ = ${say(v[g.at.v0])} it is ${say(d.get(g.at.h0))} for h₁, times h₁ = ${say(v[g.at.h0])} it is ${say(d.get(g.at.v0))} for v₁.`
            : n.kind === 'bend' ? `${n.name} has ${say(mine)}. ${act} has the slope ${say(l[0])} here, so ${p.name} gets ${par(mine)} · ${par(l[0])} = ${say(mine * l[0])}.`
              : `${n.name} has ${say(mine)}. Times x₁ = ${say(x[0])} it is ${say(s.grad[j])} for ${p.name}, times x₂ = ${say(x[1])} it is ${say(s.grad[H + j])} for ${names[H + j]}.`;
        if (yield { phase: 'backward', eq: 'chain', put: { '\\bar v': say(mine), '\\partial v/\\partial u': say(l[main]), '\\bar u': say(mine * l[main]) }, values: { loss: s.loss }, say: words, views: { graph: drawGraph(g, v, known, d, { lit: [n.id, ...n.from.map((q) => g.nodes[q].id)], slopes: n.i }), matrix: sheet('derivative', n.from), bars: gradBars(names, g.leaf.map((q) => d.get(q) ?? 0)), ...(k === 0 ? { series: lossCurve(f, start, 0, names[0], s.grad) } : {}) } }) return s;
      }
      if (!look && (yield { phase: 'backward', values: { loss: s.loss } })) return s;
    }

    s.corner = act === 'relu' && g.work.some((n) => n.kind === 'sum' && Math.abs(v[n.i]) <= 2 * eps);
    if (yield* check(s, f, names, look, passes, (i) => ({ series: lossCurve(f, start, i, names[i], s.grad), matrix: table(names.slice(0, i + 1), ['by the pass', 'by nudging'], names.slice(0, i + 1).flatMap((_, q) => [s.grad[q], s.numeric[q]]), { title: 'Two ways to the same slopes', lit: [[i, 0], [i, 1]] }), graph: { lit: [g.nodes[g.leaf[i]].id, 'L'] } }))) return s;
    if (look && (yield { phase: 'price', eq: 'price', put: { P, C: W }, values: { loss: s.loss, off: s.off }, say: `${far(s)} For ${P} slopes: there and back 2 · ${W} = ${2 * W} visits, forwards ${P} · ${W} = ${P * W}, nudging ${2 * P} · ${W} = ${2 * P * W}.` })) return s;
    if (yield* downhill(s, f, gradAt, { rate, rounds }, look, passes, (theta, grad) => { const w = fill(g, theta, x, y); run(g, w); return { graph: drawGraph(g, w, new Set(g.nodes.map((n) => n.i)), new Map(g.leaf.map((n, i) => [n, grad[i]])), {}), series: lossCurve(f, theta, 0, names[0], gradAt(theta)), bars: gradBars(names, grad), matrix: table(names, ['weight', 'derivative'], names.flatMap((_, i) => [theta[i], grad[i]]), { title: 'Weights after the step', lit: null }) }; }, way === 'forward' ? P : 2)) return s;
    yield look ? { phase: 'done', eq: 'price', put: { P }, values: { loss: s.last }, say: `${way === 'forward' ? `${P} passes forwards give the same ${P} slopes as one pass back.` : `One pass back gives all ${P} slopes.`} ${walked(s)}` } : { phase: 'done', values: { loss: s.last, off: s.off } };
    return s;
  }
}

/* ── With matrices, for all four rows at once ── */
function* matrices({ params, rng, look }) {
  const { act, hidden: H, rate, rounds, nudge: eps } = params, { X, y, m } = ROWS, names = namesOf(H), P = names.length, W = 8;
  const start = firstWeights(H, params.start, rng), s = { way: 'matrix', H, act, eps, start, theta: start, grad: new Float64Array(P), numeric: new Float64Array(P), loss: 0, last: 0, off: 0, steps: 0 };
  let visits = 0;
  const f = (theta) => matrixPass(X, y, m, theta, H, act).loss, gradAt = (theta) => matrixPass(X, y, m, theta, H, act).backward().grad, passes = (k) => { visits += (k * W) / 2; };
  const units = Array.from({ length: H }, (_, j) => `unit ${j + 1}`), rows = Array.from({ length: m }, (_, i) => `row ${X[2 * i]}, ${X[2 * i + 1]}`), into = ['x₁', 'x₂'];
  const size = { X: [m, 2], W: [2, H], b: [1, H], A: [m, H], H: [m, H], v: [H, 1], c: [1, 1], out: [m, 1], y: [m, 1], L: [1, 1] };
  const place = { X: [0, 1], W: [0, 2.2], b: [0, -0.2], A: [1.3, 1], H: [2.4, 1], v: [2.4, 2.2], c: [2.4, -0.2], out: [3.6, 1], y: [4.8, -0.2], L: [4.8, 1] };
  const kinds = { X: 'input', y: 'input', W: 'weight', b: 'weight', v: 'weight', c: 'weight', A: 'sum', H: 'bend', out: 'answer', L: 'loss' }, word = { H: 'Φ', out: 'ŷ' }, tied = [['X', 'A'], ['W', 'A'], ['b', 'A'], ['A', 'H'], ['H', 'out'], ['v', 'out'], ['c', 'out'], ['out', 'L'], ['y', 'L']];
  const seenSlopes = new Map(), length = (v) => Math.hypot(...v);
  const graph = (lit = []) => ({ title: 'The net as matrices, with their rows and columns', lit, nodes: Object.keys(size).map((id) => ({ id, x: place[id][0], y: place[id][1], tone: TONE[kinds[id]], label: `${word[id] ?? id}, ${size[id].join(' × ')}${seenSlopes.has(id) ? `\n∂ length ${say(seenSlopes.get(id))}` : ''}` })), edges: tied.map(([a, b]) => [a, b, 1, lit.includes(a) && lit.includes(b) ? 'main' : 'quiet']) });
  const sheet = (title, r, c, values) => table(r, c, values, { title, lit: null }), of = 9 + P + rounds + 4;
  return yield* numbered(work(), of, () => ({ visits }));

  function* work() {
    if (yield look ? { phase: 'start', eq: 'matrixnet', put: { m, H }, say: `All ${m} rows go through at once. The right answer is 1 when exactly one input is 1, else 0. A row of X is one example.`, views: { graph: graph(['X']), matrix: sheet('X, the inputs', rows, into, X), series: lossCurve(f, start, 0, names[0], null), bars: gradBars(names, null), flow: flowPicture(0.5, 0, ...GIVEN.flow, 8) } } : { phase: 'start' }) { s.loss = s.last = f(start); return s; }
    const p = matrixPass(X, y, m, start, H, act), q = p.backward();
    s.loss = s.last = p.loss;
    s.corner = act === 'relu' && p.A.some((a) => Math.abs(a) <= 2 * eps);
    if (look) {
      const there = [
        [['X', 'W', 'b', 'A'], `A = XW + b: ${m} × 2 times 2 × ${H} gives ${m} × ${H}. The entry for row 1, 0 and unit 1 is ${say(p.A[2 * H])}.`, sheet('A, the sums', rows, units, p.A), 'matrixnet', { 'A_{31}': say(p.A[2 * H]) }],
        [['A', 'H'], `Φ = ${act}(A), each number by itself. ${say(p.A[2 * H])} becomes ${say(p.B[2 * H])}.`, sheet('Φ, after the bend', rows, units, p.B), 'matrixnet', { '\\Phi_{31}': say(p.B[2 * H]) }],
        [['H', 'v', 'c', 'out'], `ŷ = Φv + c: one answer for each row. For row 1, 0 the net says ${say(p.out[2])}, and 1 is right.`, sheet('Answers and right answers', rows, ['ŷ', 'y'], Array.from(p.out).flatMap((o, i) => [o, y[i]])), 'matrixnet', { '\\hat y_3': say(p.out[2]) }],
        [['out', 'y', 'L'], `The loss is half the mean of the squared errors over the ${m} rows: ${say(p.loss)}.`, sheet('Errors ŷ − y', rows, ['error'], Array.from(p.out, (o, i) => o - y[i])), 'matrixnet', { L: say(p.loss) }],
      ];
      for (const [lit, words, matrix, eq, put] of there) { visits++; if (yield { phase: 'forward', eq, put, say: words, values: lit.includes('L') ? { loss: p.loss } : {}, views: { graph: graph(lit), matrix } }) return s; }
      const g = q.grad, part = (a, b) => Array.from(g.subarray(a, b));
      const home = [
        [['L', 'out'], ['out', q.dOut], `Back: the slope of the loss by each answer is its error divided by ${m}. Row 1, 0 gets ${say(q.dOut[2])}.`, sheet('δ, the slope by each answer', rows, ['δ'], q.dOut), { '\\delta_3': say(q.dOut[2]) }],
        [['out', 'H', 'v', 'c'], ['v', part(3 * H, 4 * H)], `By v: Φᵀδ, ${H} × ${m} times ${m} × 1. Turning Φ makes the shapes fit, and the product adds up over the rows. Unit 1 gets ${say(g[3 * H])}.`, sheet('∂L/∂v = Φᵀδ', units, ['slope'], part(3 * H, 4 * H)), { '\\partial L/\\partial v_1': say(g[3 * H]) }],
        [['out', 'H', 'A'], ['A', q.dA], `By A: δ times vᵀ, then each number times the slope of ${act}. The result has the shape of A, ${m} × ${H}.`, sheet('Δ, the slope by each sum', rows, units, q.dA), { '\\Delta_{31}': say(q.dA[2 * H]) }],
        [['A', 'X', 'W', 'b'], ['W', part(0, 2 * H)], `By W: XᵀΔ, 2 × ${m} times ${m} × ${H}. That is the shape of W. The slope by ${names[0]} is ${say(g[0])}.`, sheet('∂L/∂W = XᵀΔ', into, units, part(0, 2 * H)), { '\\partial L/\\partial W': `2 × ${H}` }],
      ];
      const shown = new Float64Array(P), got = [[4 * H, 4 * H + 1], [3 * H, 4 * H], null, [0, 3 * H]];
      for (const [k, [lit, [id, values], words, matrix, put]] of home.entries()) {
        visits++; seenSlopes.set(id, length(values));
        if (k === 1) seenSlopes.set('c', Math.abs(g[4 * H])), seenSlopes.set('H', length(Array.from(q.dOut).flatMap((o) => part(0, H).map((_, j) => o * start[3 * H + j]))));
        if (k === 3) seenSlopes.set('b', length(part(2 * H, 3 * H)));
        if (got[k]) shown.set(g.subarray(...got[k]), got[k][0]);
        if (yield { phase: 'backward', eq: 'matrixback', put, say: words, values: { loss: p.loss }, views: { graph: graph(lit), matrix, bars: gradBars(names, shown), ...(k === 3 ? { series: lossCurve(f, start, 0, names[0], g) } : {}) } }) { s.grad = Float64Array.from(shown); return s; }
      }
    } else { visits += W; if (yield { phase: 'forward', values: { loss: p.loss } }) return s; }
    s.grad = q.grad;
    if (!look && (yield { phase: 'backward', values: { loss: p.loss } })) return s;
    if (yield* check(s, f, names, look, passes, (i) => ({ series: lossCurve(f, start, i, names[i], s.grad), matrix: table(names.slice(0, i + 1), ['by the pass', 'by nudging'], names.slice(0, i + 1).flatMap((_, k) => [s.grad[k], s.numeric[k]]), { title: 'Two ways to the same slopes', lit: [[i, 0], [i, 1]] }) }))) return s;
    if (look && (yield { phase: 'price', eq: 'price', put: { P }, values: { loss: s.loss, off: s.off }, say: `${far(s)} Four steps there and four back give all ${P} slopes for ${m} rows.` })) return s;
    if (yield* downhill(s, f, gradAt, { rate, rounds }, look, passes, (theta, grad) => { const r = matrixPass(X, y, m, theta, H, act); return { graph: { lit: null }, matrix: sheet('Answers and right answers', rows, ['ŷ', 'y'], Array.from(r.out).flatMap((o, i) => [o, y[i]])), series: lossCurve(f, theta, 0, names[0], gradAt(theta)), bars: gradBars(names, grad) }; })) return s;
    const end = matrixPass(X, y, m, s.theta, H, act).out;
    yield look ? { phase: 'done', eq: 'price', put: { P }, values: { loss: s.last }, say: `${walked(s)} The net says ${Array.from(end, (o) => say(o, 2)).join(', ')} for 0, 1, 1, 0.` } : { phase: 'done', values: { loss: s.last, off: s.off } };
    return s;
  }
}

/* ── Layers without end ── */
function* endless({ params, rng, look }) {
  const { layers: K, rate, rounds, nudge: eps, x1: z0, y } = params, names = ['w', 'b', 'z₀'];
  let start = Float64Array.from([...GIVEN.flow, z0]);
  if (params.start === 'chance') { const pick = () => Math.round(12 * rng.normal()) / 10 || 0.5; start = Float64Array.of(pick(), pick(), z0); }
  const [w, b] = start, f = (t) => layersPass(t[2], y, t[0], t[1], K).loss, gradAt = (t) => { const { grad } = layersPass(t[2], y, t[0], t[1], K); return [grad[0], grad[1], 0]; }; // the input is not trained
  const p = layersPass(z0, y, w, b, K), real = exactFlow(z0, y, w, b), s = { way: 'layers', H: K, act: 'tanh', eps, start, theta: start, grad: new Float64Array(3), numeric: new Float64Array(3), loss: 0, last: 0, off: 0, steps: 0, exact: real.grad, limit: [] };
  let visits = 0;
  const passes = (k) => { visits += k * K; }, h = T / K, show = thin(K, 24), few = Array.from({ length: Math.min(K, 12) + 1 }, (_, q) => Math.round((q * K) / Math.min(K, 12)));
  const graph = (upTo, downTo, lit = []) => ({
    title: 'The layers one after the other', lit,
    nodes: [...Array.from(p.z, (v, k) => ({ id: `z${k}`, x: k, y: 0, tone: k === 0 ? 'c' : k === K ? 'main' : 'b', ...(few.includes(k) ? { label: `z${sub(k)}${k <= upTo ? ` = ${say(v)}` : ''}${k >= downTo ? `\n∂ ${say(p.a[k])}` : ''}` } : {}), ...(k <= upTo ? { value: v } : {}) })),
      { id: 'w', x: K * 0.35, y: -1, tone: 'a', label: `w = ${say(w)}` }, { id: 'b', x: K * 0.65, y: -1, tone: 'a', label: `b = ${say(b)}` }, { id: 'L', x: K, y: 1, tone: 'bad', label: upTo === K ? `L = ${say(p.loss)}` : 'L' }],
    edges: [...Array.from({ length: K }, (_, k) => [`z${k}`, `z${k + 1}`, 1, 'quiet']), [`z${K}`, 'L', 1, 'quiet'], ...few.slice(1).flatMap((k) => [['w', `z${k}`, 1, 'quiet'], ['b', `z${k}`, 1, 'quiet']])],
  });
  const bend = (x, xs, ys) => { let k = 0; while (k < xs.length - 2 && x > xs[k + 1]) k++; return ys[k] + ((ys[k + 1] - ys[k]) * (x - xs[k])) / (xs[k + 1] - xs[k]); };
  const grid = Float64Array.from({ length: 97 }, (_, q) => (T * q) / 96), times = Float64Array.from(p.z, (_, k) => k * h);
  const way = (q, back) => { const r = layersPass(z0, y, w, b, q), t = Float64Array.from(r.z, (_, k) => (T * k) / q); return { title: 'The value there, the derivative back', x: grid, axes: { x: 'depth t', y: 'value and derivative' }, lines: [{ label: 'z, without end', y: Float64Array.from(grid, real.zAt), tone: 'quiet', dash: true }, { label: `z, ${q} layers`, y: Float64Array.from(grid, (x) => bend(x, t, r.z)), tone: 'main' }, ...(back ? [{ label: 'a, without end', y: Float64Array.from(grid, real.aAt), tone: 'quiet', dash: true }, { label: `a, ${q} layers`, y: Float64Array.from(grid, (x) => bend(x, t, r.a)), tone: 'b' }] : [])] }; };
  const sheet = (back) => table(few.map((k) => `layer ${k}`), back ? ['z', 'a'] : ['z'], few.flatMap((k) => (back ? [p.z[k], p.a[k]] : [p.z[k]])), { title: 'Value and derivative after each layer', lit: null });
  const bars = (known, q = K, r = p) => ({ title: 'Derivatives by w, b and the input', items: names.flatMap((n, i) => [{ label: `${n}, ${q} layers`, value: known ? r.grad[i] : 0, tone: 'a' }, { label: `${n}, without end`, value: known ? real.grad[i] : 0, tone: 'quiet' }]) });
  return yield* numbered(work(), 2 * K + 20 + rounds, () => ({ visits }));

  function* work() {
    s.loss = s.last = p.loss;
    if (yield look ? { phase: 'start', eq: 'euler', put: { w, b, K }, say: `${K} layers share the weights w = ${say(w)} and b = ${say(b)}. Each one moves the value a little: by ${say(h)} times tanh(wz + b).`, views: { graph: graph(0, K + 1), series: way(K, false), matrix: sheet(false), bars: bars(false), flow: flowPicture(z0, y, w, b, K, K) } } : { phase: 'start' }) return s;
    for (let k = 0; k < K; k++) { visits++; if (look && show(k + 1) && (yield { phase: 'forward', eq: 'euler', put: { k, z_k: say(p.z[k]), 'z_{k+1}': say(p.z[k + 1]) }, values: k === K - 1 ? { loss: p.loss } : {}, say: `Layer ${k + 1}: ${say(p.z[k], 4)} becomes ${say(p.z[k + 1], 4)}.${k === K - 1 ? ` The right answer is ${say(y)}, so the loss is ${say(p.loss)}.` : ''}`, views: { graph: graph(k + 1, K + 1, [`z${k}`, `z${k + 1}`]), series: { at: times[k + 1] } } })) return s; }
    if (!look && (yield { phase: 'forward', values: { loss: p.loss } })) return s;
    for (let k = K - 1; k >= 0; k--) { visits++; if (look && (show(K - k) || k === 0) && (yield { phase: 'backward', eq: 'adjoint', put: { a: say(p.a[k]) }, values: { loss: p.loss }, say: `Back through layer ${k + 1}: the derivative ${say(p.a[k + 1], 4)} becomes ${say(p.a[k], 4)}. It is multiplied by 1 + ${say(h)} · w · (1 − tanh²).`, views: { graph: graph(K, k, [`z${k + 1}`, `z${k}`]), series: { ...way(K, true), at: times[k] }, flow: flowPicture(z0, y, w, b, K, k), ...(k === K - 1 ? { matrix: sheet(true) } : {}), ...(k === 0 ? { bars: bars(true) } : {}) } })) return s; }
    s.grad = Float64Array.from(p.grad);
    if (!look && (yield { phase: 'backward', values: { loss: p.loss } })) return s;
    if (yield* check(s, f, names, look, passes, (i) => ({ matrix: table(names.slice(0, i + 1), ['by the pass', 'by nudging'], names.slice(0, i + 1).flatMap((_, q) => [s.grad[q], s.numeric[q]]), { title: 'Two ways to the same slopes', lit: [[i, 0], [i, 1]] }) }))) return s;
    for (let q = 1; q <= 1024; q *= 2) {                 // twice as many layers, half the distance
      const r = layersPass(z0, y, w, b, q), gap = apart(r.grad, real.grad);
      s.limit.push([q, gap]); visits += 2 * q;
      if (look && (yield { phase: 'limit', eq: 'euler', put: { K: q }, values: { gap }, say: `${q} ${q === 1 ? 'layer' : 'layers'}: the slopes are at most ${say(gap)} away from the exact solution of the differential equation.${q > 1 ? ` With half as many layers it was ${say(s.limit.at(-2)[1])}.` : ''}`, views: { series: { ...way(q, true), at: null }, bars: bars(true, q, r), flow: flowPicture(z0, y, w, b, Math.min(q, 256), 0), matrix: table(s.limit.map(([n]) => `${n} ${n === 1 ? 'layer' : 'layers'}`), ['distance'], s.limit.map(([, v]) => v), { title: 'Distance from layers without end', tone: 'one-sided', lit: [[s.limit.length - 1, 0]] }) } })) return s;
    }
    if (!look && (yield { phase: 'limit', values: { gap: s.limit.at(-1)[1] } })) return s;
    if (yield* downhill(s, f, gradAt, { rate, rounds }, look, passes, (t, grad) => ({ bars: gradBars(['w', 'b'], grad), matrix: table(['w', 'b'], ['weight', 'derivative'], [t[0], grad[0], t[1], grad[1]], { title: 'Weights after the step', lit: null }), flow: flowPicture(z0, y, t[0], t[1], K, 0) }))) return s;
    yield look ? { phase: 'done', eq: 'adjoint', put: {}, values: { loss: s.last }, say: `The pass back is the adjoint equation in ${K} ${K === 1 ? 'step' : 'steps'}. ${walked(s, ' downhill')}` } : { phase: 'done', values: { loss: s.last, off: s.off } };
    return s;
  }
}

const SMALL = ['backward', 'forward', 'matrix'];
export default {
  slug: 'backpropagation',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'hidden', label: 'Hidden units', sign: 'H', kind: 'whole', min: 1, max: 4, step: 1, def: 2, ways: SMALL, say: 'Each unit brings four more weights.' },
    { id: 'layers', label: 'Layers', sign: 'K', kind: 'whole', min: 1, max: 64, step: 1, def: 8, ways: ['layers'], say: 'More layers that each do less. Without end they become a differential equation.' },
    { id: 'x1', label: 'First input', sign: 'x_1', kind: 'number', min: -2, max: 2, step: 0.1, def: 0.5, ways: ['backward', 'forward', 'layers'], say: 'Zero makes the slope by its weights zero, too. For the thin layers it is the input z₀.' },
    { id: 'x2', label: 'Second input', sign: 'x_2', kind: 'number', min: -2, max: 2, step: 0.1, def: -1, ways: ['backward', 'forward'], say: 'It goes into every hidden unit.' },
    { id: 'y', label: 'Right answer', sign: 'y', kind: 'number', min: -2, max: 2, step: 0.1, def: -0.5, ways: ['backward', 'forward', 'layers'], say: 'The error, ŷ − y, is where the pass back begins.' },
    { id: 'act', label: 'Bend', sign: '\\varphi', kind: 'choice', choices: [['tanh', 'tanh'], ['sigmoid', 'sigmoid'], ['relu', 'ReLU']], def: 'tanh', ways: SMALL, say: 'Its slope is a factor on the way back. Where it is flat, little comes through.' },
    { id: 'start', label: 'First weights', kind: 'choice', choices: [['given', 'As in the text'], ['chance', 'By chance']], def: 'given', say: 'The weights of the code on this page, or others for each start.' },
    { id: 'nudge', label: 'Nudge of the check', sign: '\\varepsilon', kind: 'number', min: 1e-13, max: 0.5, step: 1e-13, def: 1e-5, log: true, say: 'Too long and the curve bends away, too short and rounding takes over.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.01, max: 2, step: 0.01, def: 0.5, log: true, say: 'How far each step downhill goes.' },
    { id: 'rounds', label: 'Steps downhill', kind: 'whole', min: 0, max: 2000, step: 10, def: 300, say: 'What the gradient is for. Zero ends after the check.' },
  ],
  ways: [
    { id: 'backward', label: 'Node by node', say: 'One pass back through the graph, every node hands on its derivative.' },
    { id: 'matrix', label: 'With matrices', say: 'The same pass for four rows at once, as libraries do it.' },
    { id: 'forward', label: 'Forwards', say: 'Values and slopes go forwards together, one pass for each weight.' },
    { id: 'layers', label: 'Layers without end', say: 'Many thin layers, and the differential equation they come from.' },
  ],
  where: ['browser'],
  cost: ({ params: { hidden: H, rounds }, look }) => ({ ops: 3e6 + rounds * 2e4 * H + (look ? 4e8 : 0), bytes: 2e6 + (look ? 1.2e7 : 0) }),
  grads({ params, way, rng }) {
    const H = params.hidden, { X, y, m } = ROWS;
    if (way === 'layers') return [{ name: 'eight layers by w, b and the input', start: Float64Array.of(1.1, 0.4, 0.5), f: (t, g) => { const r = layersPass(t[2], 0.3, t[0], t[1], 8); g.set(r.grad); return r.loss; } }, { name: 'layers without end by w, b and the input', start: Float64Array.of(1.1, 0.4, 0.5), f: (t, g) => { const r = exactFlow(t[2], 0.3, t[0], t[1]); g.set(r.grad); return r.loss; } }];
    return Object.keys(BENDS).map((act) => {
      const g = graphOf(H, act), start = Float64Array.from({ length: countOf(H) }, () => rng.normal());
      return way === 'matrix'
        ? { name: `the net in matrices with ${act}`, start, f: (t, grad) => { const p = matrixPass(X, y, m, t, H, act); grad.set(p.backward().grad); return p.loss; } }
        : { name: `the net as a graph with ${act}`, start, f: (t, grad) => { const v = fill(g, t, [0.5, -1], 1), loss = run(g, v), d = back(g, v); g.leaf.forEach((n, i) => { grad[i] = d[n]; }); return loss; } };
    });
  },
  * train(input) { return yield* (input.way === 'matrix' ? matrices(input) : input.way === 'layers' ? endless(input) : small(input)); },
  /** The answer of the net after its steps, for rows of two inputs (one input for the layers without end). */
  predict(s, X, n) {
    const d = n ? X.length / n : 0, out = new Float64Array(n);
    if (s.way === 'layers') for (let i = 0; i < n; i++) out[i] = layersPass(X[i * d], 0, s.theta[0], s.theta[1], s.H).z[s.H];
    else for (let i = 0; i < n; i++) out[i] = matrixPass([X[i * d], d > 1 ? X[i * d + 1] : 0], [0], 1, s.theta, s.H, s.act).out[0];
    return out;
  },
  save: ({ way, H, act, eps, start, theta, grad, numeric, loss, last, off, steps, exact = null, limit = null }) => ({ way, H, act, eps, start: Array.from(start), theta: Array.from(theta), grad: Array.from(grad), numeric: Array.from(numeric), loss, last, off, steps, ...(exact ? { exact, limit } : {}) }),
  load: ({ start, theta, grad, numeric, ...rest }) => ({ ...rest, start: Float64Array.from(start), theta: Float64Array.from(theta), grad: Float64Array.from(grad), numeric: Float64Array.from(numeric) }),
};
