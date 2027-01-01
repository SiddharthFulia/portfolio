// t-SNE: every row gets a place on a flat map, so that rows that are near in the table are near on the map. Near rows pull, all rows push.
// Two ways to the same forces: all pairs, or a tree of squares in which far points count as one body (Barnes and Hut).
import { standardise } from '../../core/data.js';
import { say, thin } from '../../core/fit.js';
import { nearest, searchCost, widest } from '../_maps/numbers.js';
import { mapPainter } from '../_maps/paint.js';
import { judge, load, pack, predict, save, space } from '../_maps/state.js';
import { allPairs, divergence, nearPairs, pullNear, pushPairs, sharesOf } from './forces.js';
import { makeTree } from './tree.js';

const WHOLE = 3000;                                      // up to here the exact way keeps the shares of all pairs, above it only those of near rows
const LOOKS = [0.05, 0.12, 0.2, 0.26, 0.3, 0.35, 0.42, 0.5, 0.6, 0.75, 0.9];   // parts of the walk after which the slower pictures are made again
const settings = (n, { perplexity }) => { const u = Math.min(perplexity, (n - 1) / 3); return { u, k: Math.min(n - 1, Math.ceil(3 * u)) }; };

function* train(input) {
  const { X, n, d, params, way, rng, look, data } = input, { rounds, rate } = params, tree = way === 'tree', full = !tree && n <= WHOLE, { u, k } = settings(n, params);
  const S = standardise(X, n, d, params.scale && !data?.picture), Z = S.X, one = rng.int(n), chance = rng.fork('start'), W = widest(Z, n, d, 2);
  const Y = new Float64Array(2 * n), before = 12, of = before + rounds, first = params.squeeze > 1 ? Math.round(rounds / 4) : 0;
  let now = null;
  const end = () => pack(input, Y, S, { perplexity: u, ...(now ? { kl: now.loss } : {}) });

  /* the start: the two widest directions or chance, as small as a dot. Rows on one line get a little chance across it */
  let wide = 0;
  for (let i = 0; i < n; i++) wide += W.places[2 * i] ** 2 / n;
  wide = Math.sqrt(wide);
  const flat = params.start === 'widest' && wide > 0, line = !(W.share[1] > 1e-9);
  for (let i = 0; i < 2 * n; i++) { const c = chance.normal(); Y[i] = 1e-4 * (flat ? (line && i % 2 ? 1e-3 * c : W.places[i] / wide) : c); }
  const scene = look ? makeScene(input, Z, Y, { one, k, flat, share: W.share, of, u, rate }) : null;

  /* who is near whom, and by how much */
  let pairs, seen = false;
  const find = (function* () { return full ? yield* allPairs(Z, n, d, u, one) : yield* nearPairs(yield* nearest(Z, n, d, k, rng.fork('near')), n, k, u, one); })();
  for (;;) {
    const { done, value } = find.next();
    if (done) { pairs = value; break; }
    if (n <= WHOLE) continue;                            // it takes a moment only
    const frame = { phase: 'start', step: 0, of, values: {} };
    if (look) { Object.assign(frame, { eq: 'bell', say: `The nearest rows of all ${n} rows are looked for: ${Math.round(100 * value)} % done.` }); if (!seen) frame.views = scene.first(null); seen = true; }
    if (yield frame) return end();
  }

  /* pull and push of all rows at the places they have now */
  const pull = new Float64Array(2 * n), push = new Float64Array(2 * n), grad = new Float64Array(2 * n), speed = new Float64Array(2 * n), gain = new Float64Array(2 * n).fill(1);
  const squares = tree ? makeTree(n, params.theta) : null, part = full || look ? n : Math.max(1, Math.min(n, Math.floor(5e7 / n)));
  let sum = 1;                                           // Σ w over all ordered pairs
  function* forces(frame) {
    pull.fill(0); push.fill(0); sum = 0;
    if (tree) { squares.build(Y); sum = squares.push(Y, push); }
    else for (let i = 0; i < n; i += part) { if (i && (yield frame())) return true; sum += 2 * pushPairs(Y, n, full ? pairs.P : null, i, Math.min(n, i + part), pull, push); }
    if (!full) pullNear(Y, pairs, pull);
    return false;
  }
  const slopes = (strong) => { let s = 0; for (let i = 0; i < 2 * n; i++) { grad[i] = 4 * (strong * pull[i] - push[i] / sum); s += grad[i] * grad[i]; } return Math.sqrt(s); };
  const values = () => ({ loss: Math.max(0, divergence(Y, pairs, sum)), slope: slopes(1) });
  if (yield* forces(() => ({ phase: 'start', step: 0, of, values: {} }))) return end();
  now = values();
  if (!look) { if (yield { phase: 'start', step: 0, of, values: now }) return end(); } else for (const frame of scene.opening(pairs, sum, now)) if (yield frame) return end();

  /* the walk */
  const keep = look ? thin(rounds, full && n > 1000 ? 40 : 110) : null, slow = tree ? n * 2000 + 2e5 : n * n * 3, group = Math.max(1, Math.floor(1e8 / slow));
  for (let t = 1; t <= rounds; t++) {
    const early = t <= first, strong = early ? params.squeeze : 1, step = (rate * n) / (4 * strong), mu = early ? 0.5 : 0.8, over = t === rounds, phase = over ? 'done' : early ? 'squeeze' : 'settle';
    if (t === first + 1) { speed.fill(0); gain.fill(1); }
    slopes(strong);
    const x = Y[2 * one], y = Y[2 * one + 1];
    for (let i = 0; i < 2 * n; i++) {
      gain[i] = speed[i] * grad[i] < 0 ? gain[i] + 0.2 : Math.max(0.01, gain[i] * 0.8);
      speed[i] = mu * speed[i] - step * gain[i] * grad[i];
      Y[i] += speed[i];
    }
    if (yield* forces(() => ({ phase, step: before + t, of, values: {} }))) break;
    if (!look) { if (over || t % group === 0) { now = values(); if (yield { phase, step: before + t, of, values: now }) break; } else now = null; continue; }
    if (!keep(t) && !over && t !== first && t !== first + 1) continue;
    now = values();
    const moved = Math.hypot(Y[2 * one] - x, Y[2 * one + 1] - y), slower = over || t === first || LOOKS.some((s) => Math.round(s * rounds) === t);
    if (yield scene.round({ t, phase, strong, step, mu, moved, sum, now, slower, turn: t === first + 1, pulled: 4 * strong * Math.hypot(pull[2 * one], pull[2 * one + 1]), pushed: (4 * Math.hypot(push[2 * one], push[2 * one + 1])) / sum })) break;
  }
  return end();
}

/** The sentences and pictures of a watched run. Y changes outside, this only reads it. */
function makeScene(input, Z, Y, { one, k, flat, share, of, u, rate }) {
  const { n } = input, paint = mapPainter(input, Z, one, Float64Array.from(Y)), R = one + 1, width = (beta) => 1 / Math.sqrt(2 * beta);
  let near = null, shown = [], x = [], total = 1, sum = 1, turns = 0;
  const view = (lines) => ({ title: `Shares of the rows near row ${R}`, x, lines, axes: { x: 'distance in the table', y: 'share' } });
  const force = (strong) => (a, b) => {                  // −∂C/∂y of the watched row at any place of the map, all others standing still
    let px = 0, py = 0, qx = 0, qy = 0;
    for (let j = 0; j < n; j++) { if (j === one) continue; const e = a - Y[2 * j], f = b - Y[2 * j + 1], w = 1 / (1 + e * e + f * f), p = near[j] * w, q = w * w; px += p * e; py += p * f; qx += q * e; qy += q * f; }
    return [-4 * (strong * px - qx / sum), -4 * (strong * py - qy / sum)];
  };
  const links = () => shown.slice().sort((a, b) => near[b] - near[a] || a - b).slice(0, 8).map((j) => [j, 'quiet']);
  const both = () => {                                   // the shares of the watched row in the table and on the map, over the same rows
    const w = (j) => 1 / (1 + (Y[2 * j] - Y[2 * one]) ** 2 + (Y[2 * j + 1] - Y[2 * one + 1]) ** 2);
    let all = -1;
    for (let j = 0; j < n; j++) all += w(j);
    return view([{ label: 'in the table', y: shown.map((j) => near[j] / total), tone: 'main' }, { label: 'on the map', y: shown.map((j) => w(j) / all), tone: 'b' }]);
  };
  const first = (push) => ({
    plane: paint.plane(Y, true, near ? links() : null), flow: paint.flow(Y, push), 'series:kept': paint.kept(Y), bars: paint.widths(Y),
    series: near ? view([{ label: 'in the table', y: shown.map(() => 0), tone: 'main' }]) : { title: `Shares of the rows near row ${R}`, x: [0, 1], lines: [{ label: 'in the table', y: [0, 0], tone: 'main' }], axes: { x: 'distance in the table', y: 'share' } },
  });
  return {
    first,
    /** The frames before the first round: the start, the search for the width of one row, all widths, one pair. */
    * opening(pairs, all, values) {
      const { tries, at, far, p } = pairs.watch, list = Array.from(at.keys()).sort((a, b) => far[a] - far[b] || a - b), some = list.slice(0, Math.min(list.length, Math.max(20, Math.min(150, 2 * k))));
      near = sharesOf(pairs, one); sum = all; shown = some.map((q) => at[q]); x = some.map((q) => Math.sqrt(far[q])); total = near.reduce((a, b) => a + b, 0) || 1;
      const bell = (beta) => { let s = 0; for (const e of far) s += Math.exp(-beta * (e - far[list[0]])); return view([{ label: 'in the table', y: some.map((q) => Math.exp(-beta * (far[q] - far[list[0]])) / s), tone: 'main' }]); };
      yield {
        phase: 'start', step: 0, of, eq: 'student', put: { Z: say(sum) }, values, views: first(force(1)),
        say: paint.same ?? (flat ? `The map starts as a dot in the shape of the two widest directions. They hold ${say(100 * (share[0] + share[1]))} % of the spread.` : `The map starts as a dot: ${n} places by chance, nearly all on top of each other.`),
      };
      const told = tries.filter(([, h], i) => !i || say(Math.exp(h)) !== say(Math.exp(tries[i - 1][1]))), steps = told.length > 9 ? [...told.slice(0, 8), told[told.length - 1]] : told;
      for (const [t, [beta, h]] of steps.entries()) yield { phase: 'width', step: t + 1, of, eq: 'perplexity', put: { '\\sigma_i': say(width(beta), 4), 'H_i': say(h, 4), u: say(u) }, values, views: { series: bell(beta) }, say: `Row ${R}, try ${t + 1}: with a width of ${say(width(beta))} it counts ${say(Math.exp(h))} neighbours. Wanted are ${say(u)}.` };
      const widths = Float64Array.from(pairs.beta, width).sort(), q = list.reduce((a, b) => (near[at[b]] > near[at[a]] ? b : a), list[0]), back = Math.max(0, near[at[q]] * 2 * n - p[q]);
      yield { phase: 'width', step: 10, of, eq: 'bell', put: { '\\sigma_i': say(width(pairs.beta[one])) }, values, say: `Every row has its own width now, from ${say(widths[0])} to ${say(widths[n - 1])}. Rows in a crowd get small ones.` };
      yield { phase: 'join', step: 11, of, eq: 'join', put: { 'p_{j \\mid i}': say(p[q]), 'p_{i \\mid j}': say(back), 'p_{ij}': say(near[at[q]]), n }, values, say: `Row ${R} gives row ${at[q] + 1} a share of ${say(p[q])} and gets ${say(back)} back. The pair keeps the mean, divided by ${n}.` };
    },
    round({ t, phase, strong, step, mu, moved, sum: all, now, slower, turn, pulled, pushed }) {
      sum = all;
      const loss = say(now.loss), views = { plane: paint.plane(Y, false, links()), flow: paint.flow(Y, force(strong)), series: both() }, frame = { phase, step: 12 + t, of, values: now, views };
      if (slower) { views['series:kept'] = paint.kept(Y); views.bars = paint.widths(Y); }
      if (phase === 'done') return Object.assign(frame, { eq: 'objective', put: { C: loss }, say: `The divergence is ${loss}. ${paint.told(Y)}` });
      if (phase === 'squeeze') return Object.assign(frame, { eq: 'squeeze', put: { '\\alpha': strong, '\\eta': say(step) }, say: `Round ${t}: pulls count ${say(strong)} times. The divergence is ${loss}, and row ${R} moved by ${say(moved)}.` });
      if (turn) return Object.assign(frame, { eq: 'step', put: { '\\eta': say(step), '\\mu': mu }, say: `Round ${t}: from here on pulls count once, and the groups get room. The divergence is ${loss}.` });
      return Object.assign(frame, turns++ % 2
        ? { eq: 'step', put: { '\\eta': say(step), '\\mu': mu }, say: `Round ${t}: the divergence is ${loss}. Row ${R} moved by ${say(moved)}.` }
        : { eq: 'slope', put: { Z: say(all) }, say: `Round ${t}: the divergence is ${loss}. Row ${R} is pulled with ${say(pulled)} and pushed with ${say(pushed)}.` });
    },
  };
}

const done = (walk) => { for (;;) { const { done: is, value } = walk.next(); if (is) return value; } };

export default {
  slug: 't-sne',
  task: 'reduction',
  needs: { y: 'none', rows: [5, 50000], features: [1, 500] },
  params: [
    { id: 'perplexity', label: 'Perplexity', sign: 'u', kind: 'number', min: 2, max: 100, step: 1, def: 30, say: 'How many neighbours each row cares for, more or less. A small table uses at most a third of its other rows.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 50, max: 2000, step: 10, def: 400, say: 'How often every row moves. In the first quarter the pulls are stronger.' },
    { id: 'rate', label: 'Step length', sign: '\\rho', kind: 'number', min: 0.05, max: 3, step: 0.05, def: 1, log: true, say: 'At 1, the pull alone would take an average row to the middle of its neighbours in one step.' },
    { id: 'squeeze', label: 'Early pull', sign: '\\alpha', kind: 'number', min: 1, max: 30, step: 1, def: 12, say: 'How many times the pulls count in the first quarter. 1 leaves this phase out.' },
    { id: 'start', label: 'Start', kind: 'choice', choices: [['widest', 'Widest directions'], ['chance', 'By chance']], def: 'widest', say: 'Where the rows stand before the first round.' },
    { id: 'theta', label: 'Opening of the tree', sign: '\\theta', kind: 'number', min: 0.1, max: 1.2, step: 0.05, def: 0.5, ways: ['tree'], say: 'A square counts as one body when its side is smaller than this part of its distance.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Every column gets mean 0 and deviation 1. Pictures stay as they are.' },
  ],
  ways: [
    { id: 'tree', label: 'Tree of squares', say: 'Far points count as one body, near rows alone pull (Barnes and Hut).' },
    { id: 'exact', label: 'All pairs', say: 'Every pair of rows pulls and pushes, nothing is left out.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, d, params, way, look }) {
    const { k } = settings(n, params), T = params.rounds, half = (n * n) / 2, full = way === 'exact' && n <= WHOLE;
    const pictures = look ? 1.2e8 + 130 * n * 165 * 6 + 12 * 160 * n * (d + 30) : 0;
    const search = full ? half * (d * 1.2 + 120) : searchCost(n, d, k) + n * k * 400;
    const round = way === 'tree' ? n * (350 + 130 * Math.log2(n + 1)) * Math.min(6, (0.6 / params.theta) ** 1.3 + 0.4) + n * k * 8 : half * 9 + n * k * 8;
    return { ops: search + T * round + n * d * 60 + Math.min(n * d * d, 3e8) + 20 * d ** 3 + pictures + 2e7, bytes: 8 * n * d * 2 + 600 * n + (full ? 16 * half : 56 * n * k) + 2e6 + (look ? 3e7 : 0) };
  },
  grads: ({ X, n, d, params, rng }) => {
    const { u } = settings(n, params), { P } = done(allPairs(X, n, d, u, 0)), pull = new Float64Array(2 * n), push = new Float64Array(2 * n);
    return [{
      name: 'the divergence, by every place', start: Float64Array.from({ length: 2 * n }, () => 2 * rng.normal()),
      f(Y, grad) { pull.fill(0); push.fill(0); const sum = 2 * pushPairs(Y, n, P, 0, n, pull, push); for (let i = 0; i < 2 * n; i++) grad[i] = 4 * (pull[i] - push[i] / sum); return divergence(Y, { full: true, n, P }, sum); },
    }];
  },
  train, predict, space, save, load,
  score: (state, { X, n }) => judge(state, X, n),
};
