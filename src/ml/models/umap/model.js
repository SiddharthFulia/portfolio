// UMAP: near rows are tied together with threads of different strength, and a flat map is looked for that has the same threads.
// Two ways: a few drawn pairs in each round, as the well known program does it, or the loss of the paper over all pairs.
import { standardise } from '../../core/data.js';
import { say, thin } from '../../core/fit.js';
import { nearest, searchCost, widest } from '../_maps/numbers.js';
import { mapPainter } from '../_maps/paint.js';
import { judge, load, pack, predict, save, space } from '../_maps/state.js';
import { pullThreads, pushAll } from './forces.js';
import { curveOf, firstMap, fuzzy } from './graph.js';

const WHOLE = 3000, FEW = 40000;                         // up to WHOLE rows all is ready before the first picture. FEW: pairs that the loss is measured on
const LOOKS = [0.03, 0.08, 0.15, 0.25, 0.35, 0.5, 0.65, 0.8, 0.92];
const settings = (n, { neighbours }) => { const k = Math.max(2, Math.min(neighbours, n)); return { k, m: k - 1 }; };
const clip = (v) => (v > 4 ? 4 : v < -4 ? -4 : v);

function* train(input) {
  const { X, n, d, params, way, rng, look, data } = input, { rounds, negatives } = params, all = way === 'all', { k, m } = settings(n, params);
  const S = standardise(X, n, d, params.scale && !data?.picture), Z = S.X, one = rng.int(n), draw = rng.fork('draw'), W = widest(Z, n, d, 2), C = curveOf(params.least), { a, b } = C;
  const before = 16, of = before + rounds;

  /* the table seen along its two widest directions, 10 wide: the picture before there is a map */
  const Y = new Float64Array(2 * n);
  let most = 0;
  for (const v of W.places) most = Math.max(most, Math.abs(v));
  for (let i = 0; i < 2 * n; i++) Y[i] = most > 0 ? (5 * W.places[i]) / most : 0;
  const scene = look ? makeScene(input, Z, Y, { one, k, C, of, all, share: W.share }) : null;
  const end = (map) => { const whole = { ...more(graph, map) }; return pack(input, map, S, { a, b, ...whole }); };
  const more = (g, map) => (g && n <= WHOLE ? { entropy: (pushAll(map, n, a, b, null, 0, n, null) + pullThreads(map, g, a, b, true, null)) / n } : {});

  /* the graph and the first map */
  let graph = null, first = null, seen = false;
  const find = (function* () {
    graph = yield* fuzzy(yield* nearest(Z, n, d, m, rng.fork('near')), n, k, one);
    if (params.start === 'spectrum') return yield* firstMap(graph, W.places, rng.fork('start'));
    const c = rng.fork('start');
    return { Y: Float64Array.from({ length: 2 * n }, () => 10 * c.next() - 5), parts: 0 };
  })();
  for (;;) {
    const { done, value } = find.next();
    if (done) { first = value; break; }
    if (n <= WHOLE) continue;                            // it takes a moment only
    const frame = { phase: 'near', step: 0, of, values: {} };
    if (look) { Object.assign(frame, { eq: 'width', say: `The ${m} nearest rows of all ${n} rows are looked for, and the threads are tied.` }); if (!seen) frame.views = scene.first(null, 0); seen = true; }
    if (yield frame) return pack(input, Y, S, { a, b });
  }

  /* the loss that this way lowers: of all pairs, or of a few that were drawn once */
  const { degree } = graph, count = (n * (n - 1)) / 2, h = degree.map((v) => (negatives * v) / (4 * n)), dice = rng.fork('loss'), some = !all && count > FEW ? new Int32Array(2 * FEW) : null, grad = new Float64Array(2 * n);
  if (some) for (let q = 0; q < FEW; q++) { const i = dice.int(n); let j = dice.int(n - 1); if (j >= i) j++; some[2 * q] = i; some[2 * q + 1] = j; }
  const loss = (map) => {
    if (!some) return (pushAll(map, n, a, b, all ? null : h, 0, n, null) + pullThreads(map, graph, a, b, all, null)) / n;
    let s = 0;
    for (let q = 0; q < 2 * FEW; q += 2) { const i = some[q], j = some[q + 1], l = b * Math.log((map[2 * i] - map[2 * j]) ** 2 + (map[2 * i + 1] - map[2 * j + 1]) ** 2 + 1e-12); s -= (h[i] + h[j]) * (l + Math.log(a / (1 + a * Math.exp(l)))); }
    return ((s * count) / FEW + pullThreads(map, graph, a, b, false, null)) / n;
  };
  let now = { loss: loss(first.Y) };
  if (!look) { if (yield { phase: 'near', step: 0, of, values: now }) return end(first.Y); } else for (const frame of scene.opening(graph, first, now, h)) if (yield frame) return end(first.Y);
  Y.set(first.Y);

  /* the walk */
  const part = Math.max(1, Math.min(n, Math.floor(4e6 / n))), keep = look ? thin(rounds, 100) : null;
  const speed = all ? new Float64Array(2 * n) : null, gain = all ? new Float64Array(2 * n).fill(1) : null, threads = all ? null : tie(graph, n, rounds);
  const slow = all ? n * n * 30 : (threads.expect * (negatives + 1) * 90) / rounds, group = Math.max(1, Math.floor(1e8 / slow));
  for (let t = 1; t <= rounds; t++) {
    const over = t === rounds, rate = params.rate * (1 - (t - 1) / rounds), phase = over ? 'done' : 'walk', x = Y[2 * one], y = Y[2 * one + 1];
    let pulls = 0;
    if (all) {                                           // the slope over all pairs, each row with its own step length that grows while the slope keeps its sign
      grad.fill(0);
      for (let i = 0; i < n; i += part) { if (i && (yield { phase, step: before + t - 1, of, values: now })) return end(Y); pushAll(Y, n, a, b, null, i, Math.min(n, i + part), grad); }
      pullThreads(Y, graph, a, b, true, grad);
      for (let i = 0; i < 2 * n; i++) { gain[i] = speed[i] * grad[i] < 0 ? gain[i] + 0.2 : Math.max(0.01, gain[i] * 0.8); speed[i] = 0.8 * speed[i] - 0.03 * rate * gain[i] * clip(grad[i]); Y[i] += speed[i]; }
    } else {                                             // thread after thread, the strong ones more often. Each pull comes with a few pushes
      const { from, to, every, next } = threads;
      for (let e = 0; e < from.length; e++) {
        if (next[e] > t + 1e-6) continue;                // a thread of strength 1 is due in every round, whatever the last digit says
        next[e] += every[e];
        pulls++;
        const i = 2 * from[e], j = 2 * to[e];
        let u = Y[i] - Y[j], v = Y[i + 1] - Y[j + 1], s = u * u + v * v;
        if (s > 0) { const p = a * s ** b, c = (-2 * b * p) / (s * (1 + p)), gu = rate * clip(c * u), gv = rate * clip(c * v); Y[i] += gu; Y[i + 1] += gv; Y[j] -= gu; Y[j + 1] -= gv; }
        for (let q = 0; q < negatives; q++) {
          const o = 2 * draw.int(n);
          if (o === i) continue;
          u = Y[i] - Y[o]; v = Y[i + 1] - Y[o + 1]; s = u * u + v * v;
          if (!(s > 0)) continue;
          const c = (2 * b) / ((0.001 + s) * (1 + a * s ** b));
          Y[i] += rate * clip(c * u); Y[i + 1] += rate * clip(c * v);
        }
      }
    }
    if (!look) { if (over || t % group === 0) { if (over || t % (10 * group) === 0) now = { loss: loss(Y) }; if (yield { phase, step: before + t, of, values: now }) break; } continue; }
    if (!keep(t) && !over) continue;
    now = { loss: loss(Y) };
    if (yield scene.round({ t, over, rate, pulls, now, negatives, moved: Math.hypot(Y[2 * one] - x, Y[2 * one + 1] - y), slower: over || LOOKS.some((s) => Math.round(s * rounds) === t) })) break;
  }
  return end(Y);
}
/** Every thread in both directions. A thread of full strength pulls in every round, one of half strength in every second. */
function tie({ start, to, w }, n, rounds) {
  let most = 0, m = 0, expect = 0;
  for (const v of w) most = Math.max(most, v);
  const size = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) for (let e = start[i]; e < start[i + 1]; e++) if (w[e] >= most / rounds) { size[i + 1]++; size[to[e] + 1]++; m += 2; }
  for (let i = 0; i < n; i++) size[i + 1] += size[i];
  const fill = Int32Array.from(size), from = new Int32Array(m), into = new Int32Array(m), every = new Float64Array(m), next = new Float64Array(m);
  for (let i = 0; i < n; i++) for (let e = start[i]; e < start[i + 1]; e++) if (w[e] >= most / rounds) for (const [p, q] of [[i, to[e]], [to[e], i]]) { const f = fill[p]++; from[f] = p; into[f] = q; every[f] = next[f] = most / w[e]; expect += (rounds * w[e]) / most; }
  return { from, to: into, every, next, expect };
}

/** The sentences and pictures of a watched run. Y changes outside, this only reads it. */
function makeScene(input, Z, Y, { one, k, C, of, all, share }) {
  const { n } = input, { a, b } = C, table = Float64Array.from(Y), R = one + 1, m = k - 1;
  let paint = mapPainter(input, Z, one, table), graph = null, near = null, x = [0, 1], tied = [0, 0], who = [], h = null;
  const axes = { x: 'distance in the table', y: 'strength' }, strengths = (lines) => ({ title: `How strongly row ${R} holds its near rows`, x, lines, axes });
  const at = Array.from({ length: 61 }, (_, i) => i / 20), least = input.params.least, wanted = at.map((v) => (v <= least ? 1 : Math.exp(least - v)));
  const curve = (p, q) => ({ title: 'How strongly two rows hold together on the map', x: at, lines: [{ label: 'wanted', y: wanted, tone: 'quiet', dash: true }, { label: 'curve', y: at.map((v) => 1 / (1 + p * v ** (2 * q))), tone: 'main' }], axes: { x: 'distance on the map', y: 'strength' } });
  const force = (u, v) => {                              // the mean pull and push on the watched row at any place, all others standing still
    let gx = 0, gy = 0;
    for (let j = 0; j < n; j++) { if (j === one) continue; const e = u - Y[2 * j], f = v - Y[2 * j + 1], s = e * e + f * f + 1e-9, p = a * s ** b, c = ((2 * b) / (s * (1 + p))) * ((all ? 1 - near[j] : h) - near[j] * p); gx += c * e; gy += c * f; }
    return [gx, gy];
  };
  const links = () => who.slice(0, 15).map((j) => [j, 'quiet']);
  const web = () => {                                    // the strongest threads of the whole graph
    const e = Array.from(graph.w.keys()).sort((p, q) => graph.w[q] - graph.w[p] || p - q).slice(0, 1200), from = new Int32Array(graph.w.length);
    for (let i = 0; i < n; i++) for (let q = graph.start[i]; q < graph.start[i + 1]; q++) from[q] = i;
    return e.map((q) => { const i = 2 * from[q], j = 2 * graph.to[q]; return [Y[i], Y[i + 1], Y[j], Y[j + 1], 'quiet']; });
  };
  const onMap = () => strengths([{ label: 'in the table', y: tied, tone: 'main' }, { label: 'on the map', y: who.map((j) => 1 / (1 + a * ((Y[2 * j] - Y[2 * one]) ** 2 + (Y[2 * j + 1] - Y[2 * one + 1]) ** 2) ** b)), tone: 'b' }]);
  const first = (push) => ({ plane: { ...paint.plane(Y, true, near ? links() : null), title: 'The rows' }, flow: paint.flow(Y, push), series: strengths([{ label: 'in the table', y: x.map(() => 0), tone: 'main' }]), 'series:curve': curve(1, 1), 'series:kept': paint.kept(Y), bars: paint.widths(Y) });
  return {
    first,
    * opening(g, start, values, push) {
      const { watch } = g, far = Array.from(watch.dist), hold = (s) => Array.from(far, (v) => Math.exp(-Math.max(0, v - g.rho[one]) / s));
      graph = g; near = new Float64Array(n); h = 2 * push[one]; who = Array.from(watch.at);
      for (let i = 0; i < n; i++) for (let e = g.start[i]; e < g.start[i + 1]; e++) { if (i === one) near[g.to[e]] = g.w[e]; else if (g.to[e] === one) near[i] = g.w[e]; }
      x = far; tied = who.map((j) => near[j]);
      let step = 0;
      yield { phase: 'near', step, of, eq: 'width', put: { '\\rho_i': say(g.rho[one]) }, values, views: first(force), say: paint.same ?? `Row ${R} and its ${m} nearest rows, ${say(far[0])} to ${say(far[m - 1])} away. The picture shows the table along its two widest directions.` };
      const told = watch.tries.filter(([s], i) => !i || say(s) !== say(watch.tries[i - 1][0])), tries = told.length > 7 ? [...told.slice(0, 6), told[told.length - 1]] : told;
      for (const [t, [s, sum]] of tries.entries()) yield { phase: 'width', step: ++step, of, eq: 'width', put: { '\\sigma_i': say(s), '\\rho_i': say(g.rho[one]), k }, values, views: { series: strengths([{ label: 'in the table', y: hold(s), tone: 'main' }]) }, say: `Row ${R}, try ${t + 1}: with a width of ${say(s)} its strengths add up to ${say(sum)}. Wanted is log₂ ${k} = ${say(Math.log2(k))}.` };
      let q = 0;
      for (let j = 1; j < m; j++) if (Math.abs(near[who[j]] - watch.w[j]) > Math.abs(near[who[q]] - watch.w[q]) + 1e-12) q = j;
      const mine = watch.w[q], both = near[who[q]], back = mine < 1 ? Math.max(0, (both - mine) / (1 - mine)) : 1;
      yield { phase: 'join', step: step = 8, of, eq: 'join', put: { 'w_{j \\mid i}': say(mine), 'w_{i \\mid j}': mine < 1 ? say(back) : '…', 'w_{ij}': say(both) }, values, views: { plane: { ...paint.plane(Y), links: web() }, series: strengths([{ label: 'in the table', y: tied, tone: 'main' }]) }, say: mine < 1 ? `Row ${R} holds row ${who[q] + 1} with ${say(mine)} and is held with ${say(back)}. Together: ${say(mine)} + ${say(back)} − ${say(mine)} · ${say(back)} = ${say(both)}.` : `Row ${R} holds its nearest row ${who[q] + 1} with full strength 1, so the thread between them is 1 whatever comes back.` };
      const c = C.tries, some = c.length > 4 ? [c[0], c[1], c[2], c[c.length - 1]] : c;
      for (const [t, [p, r, gap]] of some.entries()) yield { phase: 'curve', step: ++step, of, eq: 'curve', put: { a: say(p, 4), b: say(r, 4) }, values, views: { 'series:curve': curve(p, r) }, say: t === some.length - 1 ? `The best curve for a least distance of ${say(least)} has a = ${say(p, 4)} and b = ${say(r, 4)}. Squared gap: ${say(gap)}.` : `The curve of the map with a = ${say(p, 4)} and b = ${say(r, 4)} leaves a squared gap of ${say(gap)} to the wanted one.` };
      Y.set(start.Y);
      paint = mapPainter(input, Z, one, Float64Array.from(Y));
      const spectrum = start.parts > 0;
      yield {
        phase: 'spectrum', step: step = 14, of, ...(spectrum ? { eq: 'spectrum', put: { '\\lambda': `${say(start.values[0])}, ${say(start.values[1])}` } } : { eq: 'loss' }), values,
        views: { plane: { ...paint.plane(Y, true), links: web() }, flow: paint.flow(Y, force), series: onMap(), 'series:kept': paint.kept(Y), bars: paint.widths(Y) },
        say: !spectrum ? 'The first map: every row gets a place by chance in a square that is 10 wide.' : start.parts === 1 ? `The first map: the two slowest waves of the threads, with λ = ${say(start.values[0])} and ${say(start.values[1])}, stretched to a width of 10.` : `The threads make ${start.parts} parts without a tie. Each gets its own two waves and lies where its middle lies in the table.`,
      };
    },
    round({ t, over, rate, pulls, now, negatives, moved, slower }) {
      const views = { plane: paint.plane(Y, false, links()), flow: paint.flow(Y, force), series: onMap() }, loss = say(now.loss), frame = { phase: over ? 'done' : 'walk', step: 16 + t, of, values: now, views };
      if (slower) { views['series:kept'] = paint.kept(Y); views.bars = paint.widths(Y); }
      if (over) { views.plane.links = web(); return Object.assign(frame, { eq: 'loss', put: { C: loss }, say: `The loss is ${loss} for each row. ${paint.told(Y)}` }); }
      return Object.assign(frame, all
        ? { eq: 'slope', put: { C: loss }, say: `Round ${t}: every pair pulls and pushes. The loss is ${loss} for each row, and row ${R} moved by ${say(moved)}.` }
        : { eq: 'step', put: { '\\eta': say(rate), m: negatives }, say: `Round ${t}: ${pulls} pulls along threads, each with ${negatives} ${negatives === 1 ? 'push' : 'pushes'}. The loss is ${loss} for each row, and row ${R} moved by ${say(moved)}.` });
    },
  };
}

const done = (walk) => { for (;;) { const { done: is, value } = walk.next(); if (is) return value; } };

export default {
  slug: 'umap',
  task: 'reduction',
  needs: { y: 'none', rows: [5, 50000], features: [1, 500] },
  params: [
    { id: 'neighbours', label: 'Neighbours', sign: 'k', kind: 'whole', min: 2, max: 100, step: 1, def: 15, say: 'How many rows each row is tied to, itself counted.' },
    { id: 'least', label: 'Least distance', kind: 'number', min: 0, max: 0.99, step: 0.01, def: 0.1, say: 'How close rows may lie on the map before it makes no difference any more.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 50, max: 1000, step: 10, def: 300, say: 'How often the threads pull. The steps get shorter and end at 0.' },
    { id: 'rate', label: 'First step length', sign: '\\eta', kind: 'number', min: 0.1, max: 3, step: 0.1, def: 1, log: true, say: 'How far a pull or a push moves a row in the first round.' },
    { id: 'negatives', label: 'Pushes for each pull', sign: 'm', kind: 'whole', min: 1, max: 20, step: 1, def: 5, ways: ['sampled'], say: 'How many rows drawn by chance push a row away each time a thread pulls.' },
    { id: 'start', label: 'Start', kind: 'choice', choices: [['spectrum', 'Waves of the graph'], ['chance', 'By chance']], def: 'spectrum', say: 'Where the rows stand before the first round.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1. Pictures stay as they are.' },
  ],
  ways: [
    { id: 'sampled', label: 'Drawn pairs', say: 'Threads pull one after the other, and a few rows drawn by chance push.' },
    { id: 'all', label: 'All pairs', say: 'The loss of the paper with its slope over all pairs, nothing is drawn.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params, way, look }) {
    const { k, m } = settings(n, params), T = params.rounds, pairs = (n * n) / 2;
    const walk = way === 'all' ? T * (pairs * 45 + n * m * 60) : T * (n * 1.2 * Math.log2(k + 1) * 2 * (params.negatives + 1) * 45 + n * m * 2);
    const pictures = look ? 1.2e8 + 110 * (n * 165 * 60 + 40000 * 40 + n * m * 40) + 12 * 160 * n * (d + 30) : 30 * (Math.min(40000, pairs) * 50 + n * m * 50);
    return { ops: searchCost(n, d, m) + walk + pictures + n * m * 600 + Math.min(n, 20000) * 90 * 90 * 6 + 2e7 + Math.min(n * d * d, 3e8) + 20 * d ** 3 + (n <= WHOLE ? pairs * 50 : 0), bytes: 8 * n * d * 2 + 1000 * n + 110 * n * m + 8 * n * 90 + 5e6 + (look ? 3e7 : 0) };
  },
  grads: ({ X, n, d, params, rng }) => {
    const { k, m } = settings(n, params), graph = done(fuzzy(done(nearest(X, n, d, m, rng.fork('near'))), n, k, 0)), { a, b } = curveOf(params.least), h = graph.degree.map((v) => (params.negatives * v) / (4 * n)), start = Float64Array.from({ length: 2 * n }, () => 2 * rng.normal());
    const of = (whole) => (Y, grad) => { grad.fill(0); return pushAll(Y, n, a, b, whole ? null : h, 0, n, grad) + pullThreads(Y, graph, a, b, whole, grad); };
    return [{ name: 'the loss of the paper, by every place', start, f: of(true) }, { name: 'the mean loss of the drawn pairs, by every place', start: Float64Array.from(start), f: of(false) }];
  },
  train, predict, space, save, load,
  score: (state, { X, n }) => ({ ...judge(state, X, n), ...(state.more.entropy === undefined ? {} : { entropy: state.more.entropy }) }),
  scoreNames: { entropy: { label: 'Cross entropy over all pairs, for each row', better: 'down', form: 'number' } },
};
