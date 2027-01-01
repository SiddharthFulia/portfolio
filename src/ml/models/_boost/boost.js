// Boosting, step by step: start with one number, look at what is still wrong, grow a small tree on it, add a part of it, again and again.
// Gradient boosting and boosting of second order are the same walk. They differ in what the tree sees (the error alone, or error and
// curvature), in how it chooses its cuts, and in what a leaf answers. Here is the walk, the two model.js say what is special.
import { split, take, takeRows } from '../../core/data.js';
import { say, sayPair, thin } from '../../core/fit.js';
import { addAnswers, grower, leavesOf, packTree, openTree, tableSteps } from '../_trees/grow.js';
import { lossOf } from './loss.js';
import { flowFor } from './flow.js';
import { painter } from './paint.js';
import { treeView } from './tree-view.js';

const part = (v) => `${say(v * 100)} %`;
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const when = (rounds) => (rounds ? `after ${many(rounds, 'round')}` : 'before the first tree');

/** The scores of all rows: start + Σ of the trees. `upTo` rounds only, for the curve over the rounds. */
export function scoresOf({ start, rounds, outs }, X, n, upTo = rounds.length) {
  const F = new Float64Array(outs * n);
  for (let k = 0; k < outs; k++) F.fill(start[k], k * n, (k + 1) * n);
  for (let r = 0; r < upTo; r++) for (let k = 0; k < outs; k++) addAnswers(rounds[r][k], X, n, F.subarray(k * n, (k + 1) * n), 1);
  return F;
}
const lossFor = ({ loss, classes }) => lossOf(loss, classes);
export const predict = (state, X, n) => lossFor(state).predict(scoresOf(state, X, n), n);
export const proba = (state, X, n) => (state.classes ? lossFor(state).proba(scoresOf(state, X, n), n) : null);
export const save = ({ loss, classes, outs, start, rounds, best }) => ({ loss, classes, outs, start: Array.from(start), best, rounds: rounds.map((trees) => trees.map((t) => packTree(t, { full: false }))) });
export const load = (json) => ({ ...json, start: Float64Array.from(json.start), rounds: json.rounds.map((trees) => trees.map(openTree)) });

/** Honest nanoseconds and bytes of a run. `leaves`: most leaves of a tree, `tries`: how many settings are compared at the end of a run that is watched, `each`: how much dearer a cut between two rows is with curvatures. Measured on 500 to 30,000 rows with 2 to 40 columns. */
export function costOf({ n, d, classes, look }, { rounds, depth, leaves, bins, sorts, hold, tries, each = 1 }) {
  const K = classes > 2 ? classes : 1, trees = rounds * K, few = Math.min(n, leaves), again = look && tries && n * d * trees * tries <= 4e6 ? 1 + tries : 1;
  const table = n * d * (bins ? 120 : 30 + 9 * Math.log2(n + 2)), tree = n * d * depth * (bins ? 3 : 10 * each) + n * (40 + 8 * depth + (sorts ? 10 * Math.log2(n + 2) : 0)) + few * d * (bins ? 10 * Math.min(bins, n) + 300 : 200) + (bins ? 1.5e5 : 6e4);
  const paint = look ? 2e7 + trees * 3072 * 40 + Math.min(rounds, 80) * 1.2e6 : 0;
  return { ops: 2e7 + 1.55 * (table + tree * trees * again) + (each === 1 ? 1.1 : bins ? 2 : 3.2) * paint, bytes: 4e6 + Math.min(4e7 + (each > 1 && !bins ? 8e6 * (K - 1) : 0), trees * n * 110) + n * d * (hold ? 8 : 0) + n * d * (bins ? 4 : 24) + n * K * 60 + n * 60 + trees * (4000 + few * 2 * 110) + (look ? 1.2e7 : 0) };
}

/** The table for all trees of a run. On large data it gives a sign of life after each column, and null when the run was stopped there. */
export function* tableFor(X, n, d, bins, beat) {
  const work = tableSteps(X, n, d, { bins });
  for (;;) { const { done, value } = work.next(); if (done) return value; if (beat && n * d > 4e5 && (yield beat())) return null; }
}

/** One tree on the slopes of one score. Gives the tree with the answers of its leaves (rate not yet in them) and the leaf of every row. */
// On large tables it gives a sign of life after every cut (beat), so that a run can be stopped inside a tree.
export function* smallTree({ table, X, n, loss, y, F, g, h, w, how, rng, watch = null, beat = null }) {
  const { options, second } = how, target = second ? { kind: 'newton', g, h, w } : { kind: 'squared', y: g.map((v) => -v), w };
  const grow = grower(table, target, { ...options, rng });
  watch?.(grow);
  while (grow.step()) if (beat && (yield beat())) break;
  const tree = grow.tree(), leaf = leavesOf(tree, X, n);
  if (!second && loss.id !== 'squares') {
    // the tree found the groups; what each group answers comes from the loss itself
    if (loss.id === 'classes') {
      const up = new Float64Array(tree.size), under = new Float64Array(tree.size), by = loss.outs > 1 ? (loss.outs - 1) / loss.outs : 1;
      for (let i = 0; i < n; i++) if (!w || w[i] > 0) { up[leaf[i]] -= g[i]; under[leaf[i]] += h[i]; }
      for (let t = 0; t < tree.size; t++) tree.value[t] = under[t] > 1e-150 ? (by * up[t]) / under[t] : 0;
    } else {
      const rows = Array.from({ length: tree.size }, () => []);
      for (let i = 0; i < n; i++) if (!w || w[i] > 0) rows[leaf[i]].push(i);
      for (let t = 0; t < tree.size; t++) if (rows[t].length) tree.value[t] = loss.leaf(rows[t], y, F);
    }
  }
  return { tree, leaf };
}

/**
 * The whole walk. how: { second, options (of grow.js), bins, share (rows of each tree), columns (share of the columns of each tree), rate, rounds, hold, best,
 * loss, compare: { title, name, values: [{ label, how }] }, scenes: what the pictures of one round show }.
 */
export function* boost({ X: whole, y: truth, n: rowsAll, d, classes, names, columns, target, rng, look, show }, how) {
  const aim = classes > 0 ? 'class' : 'number', loss = lossOf(aim === 'class' ? 'classes' : how.loss, classes), K = loss.outs, { rate, rounds: of, second } = how;
  const cut = how.hold > 0 && rowsAll >= 10 ? split({ n: rowsAll, share: how.hold, rng: rng.fork('hold'), by: classes ? truth : null }) : null;
  const numbers = cut ? cut.train : Int32Array.from({ length: rowsAll }, (_, i) => i), n = numbers.length, nh = cut ? cut.test.length : 0;
  const X = cut ? takeRows(whole, d, cut.train) : whole, y = cut ? take(truth, cut.train) : truth, Xh = cut ? takeRows(whole, d, cut.test) : null, yh = cut ? take(truth, cut.test) : null;
  const start = loss.start(y), F = new Float64Array(K * n), Fh = new Float64Array(K * nh), g = new Float64Array(K * n), h = new Float64Array(K * n);
  for (let k = 0; k < K; k++) { F.fill(start[k], k * n, (k + 1) * n); Fh.fill(start[k], k * nh, (k + 1) * nh); }
  loss.limit(y, F, n);
  const state = { loss: loss.id, classes, outs: K, start, rounds: [], best: 0 };
  const now = () => ({ loss: loss.mean(y, F, n), ...(nh ? { held: loss.mean(yh, Fh, nh) } : {}) });
  let values = now(), best = nh ? values.held : values.loss, top = 0, over = false;
  const curve = { train: [values.loss], held: nh ? [values.held] : null }, heavy = n * d * K > 20000, extra = look && how.compare && n * d * K * of * how.compare.values.length <= 4e6 ? how.compare : null, steps = of + (extra ? extra.values.length : 0) + 1;

  let paint = null, flow = null, kept = null, keep = null, xs = null;
  const lines = () => ({ title: 'Loss by round', x: xs, lines: [{ label: 'training rows', y: Float64Array.from(curve.train), tone: 'a' }, ...(nh ? [{ label: 'held-out rows', y: Float64Array.from(curve.held), tone: 'b' }] : [])], at: top, axes: { x: 'rounds', y: lossName(loss.id) } });
  if (look) {
    paint = painter({ X, y, n, d, classes, columns, target, show, outs: K });
    paint.begin(start); kept = Float64Array.from(paint.sum); keep = thin(of, 74); xs = Float64Array.from({ length: of + 1 }, (_, i) => i);
    flow = flowFor({ X, y, n, d, loss, start, newton: second, T: rate * of, target, names, numbers });
    loss.slopes(y, F, n, g, h);
    const first = {
      plane: { title: 'The sum so far', points: paint.points(), axes: paint.flat && classes ? { ...paint.axes, y: 'class' } : paint.axes, ...paint.sumView(loss) }, series: lines(), flow: flow.view(true),
      'plane:tree': paint.treeView(null, g.subarray(0, n).map((v) => -v), { title: titleOf(loss, names, 0) }),
      tree: { title: 'New tree', nodes: [{ id: 0, label: 'no tree yet', n, value: 0 }] },
      ...how.scenes.first({ n, d, columns, K, names, y, F, start, loss }),
      ...(extra ? { 'series:compare': compareView(extra, xs, [], nh, loss) } : {}),
    };
    over = yield { phase: 'start', step: 0, of: steps, say: aim === 'number' ? `Before any tree every row gets ${say(start[0])}, the ${loss.id === 'squares' ? 'mean' : 'median'} of ${target}. The loss is ${say(values.loss)}.` : `Before any tree every row gets the shares of the ${classes} classes. The log loss is ${say(values.loss)}.`, eq: 'start', put: { F_0: Array.from(start, (v) => say(v)).join(', ') }, values, views: first };
  } else over = yield { phase: 'start', step: 0, of: steps, values };

  const table = yield* tableFor(X, n, d, how.bins, look ? null : () => ({ phase: 'start', step: 0, of: steps, values })), chance = rng.fork('trees');
  if (!table) return state;
  if (!over && !look && heavy) over = yield { phase: 'start', step: 0, of: steps, values };
  const took = Math.max(1, Math.round(how.share * n)), used = Math.max(1, Math.round(how.columns * d));
  for (let round = 1; round <= of && !over; round++) {
    const close = look && round <= 3, seen = look && (close || keep(round) || round === of), c = (round - 1) % K;
    loss.limit(y, F, n); loss.slopes(y, F, n, g, h);
    let w = null;
    if (took < n) { w = new Float64Array(n); for (const i of chance.some(n, took)) w[i] = 1; }
    const before = values.loss, trees = [], scene = seen ? how.scenes.round({ n, d, columns, K, names, y, F, g, h, w, loss, table, c, round, numbers, target, classes, second, part }) : null;
    if (close) {
      const views = { 'plane:tree': paint.treeView(null, g.subarray(c * n, (c + 1) * n).map((v) => -v), { title: titleOf(loss, names, c) }), ...scene.slopes.views };
      over = yield { phase: scene.slopes.phase, step: round - 1, of: steps, say: scene.slopes.say, eq: scene.slopes.eq, put: scene.slopes.put, values, views };
      if (over) break;
    }
    const beat = !look && n * d > 4e5 ? () => ({ phase: 'step', step: round - 1, of: steps, values }) : null;
    for (let k = 0; k < K; k++) {
      const only = used < d ? Int32Array.from(chance.some(d, used)).sort() : null, at = (a) => a.subarray(k * n, (k + 1) * n);
      const { tree, leaf } = yield* smallTree({ beat, table, X, n, loss, y, F, g: at(g), h: at(h), w, how: only ? { ...how, options: { ...how.options, only } } : how, rng: chance, watch: seen && k === c ? scene.watch : null });
      for (let t = 0; t < tree.size; t++) tree.value[t] *= rate;
      trees.push(tree);
      if (seen && k === c) scene.grown?.(tree, leaf);
      if (!look && heavy && K > 1 && n * d > 4e5) over = (yield { phase: 'step', step: round - 1, of: steps, values }) || over;
    }
    for (let k = 0; k < K; k++) { addAnswers(trees[k], X, n, F.subarray(k * n, (k + 1) * n), 1); if (nh) addAnswers(trees[k], Xh, nh, Fh.subarray(k * nh, (k + 1) * nh), 1); }
    state.rounds.push(trees);
    values = now();
    const judge = nh ? values.held : values.loss;
    if (judge < best) { best = judge; top = round; }
    curve.train.push(values.loss); curve.held?.push(values.held);
    if (!look) { if (heavy || round === of || round % 25 === 0) over = (yield { phase: 'step', step: round, of: steps, values }) || over; continue; }
    for (let k = 0; k < K; k++) paint.add(trees[k], k, 1);
    flow.add(F);
    if (top === round) kept.set(paint.sum);
    if (!seen) continue;
    const grown = { 'plane:tree': paint.treeView(trees[c], g.subarray(c * n, (c + 1) * n).map((v) => -v), { title: titleOf(loss, names, c), by: 1 / rate }), tree: treeView(trees[c], columns, { title: K > 1 ? `Tree ${round} for ${names[c]}` : `Tree ${round}`, value: (t) => trees[c].value[t] / rate }) };
    if (close) for (const f of scene.frames(trees[c], rate)) { over = yield { phase: f.phase, step: round - 1, of: steps, say: f.say, eq: f.eq, put: f.put, values: f.values ?? { loss: before }, views: { ...(f.tree ? grown : {}), ...f.views } }; if (over) break; }
    if (over) break;
    over = yield {
      phase: 'step', step: round, of: steps, eq: 'update', put: { nu: rate, m: round }, values,
      say: `Round ${round}: ${part(rate)} of ${K > 1 ? `${K} trees, one for each class,` : 'the tree'} ${K > 1 ? 'are' : 'is'} added. The loss ${sayPair(before, values.loss)}${nh ? `, on held-out rows it is ${say(values.held)}` : ''}.`,
      views: { plane: paint.sumView(loss), series: lines(), flow: flow.view(false, F), ...(close ? {} : { ...grown, ...scene.slopes.views, ...scene.later }) },
    };
  }

  /* the same rounds with another setting */
  let step = state.rounds.length;
  const tries = [];
  if (extra && !over) for (const t of extra.values) {
    step++;
    const line = t.own ? { label: t.label, y: nh ? curve.held : curve.train, own: true } : { label: t.label, y: courseOf({ X, y, n, d, Xh, yh, nh, table, loss: lossOf(loss.id, classes), start, of, rng: rng.fork('trees'), how: { ...how, ...t.how } }) };
    tries.push(line);
    let low = 0;
    for (let i = 1; i < line.y.length; i++) if (line.y[i] < line.y[low]) low = i;
    over = yield { phase: 'compare', step, of: steps, say: `With ${extra.name} ${t.label} the ${nh ? 'held-out' : 'training'} loss is lowest ${when(low)}, at ${say(line.y[low])}.`, eq: extra.eq, put: { [extra.sign]: t.label }, values, views: { 'series:compare': compareView(extra, xs, tries, nh, loss) } };
    if (over) break;
  }

  const drop = how.best && nh > 0 && top < state.rounds.length;
  state.best = top;
  const all = state.rounds.length;
  if (drop) state.rounds.length = top;
  const end = { phase: 'done', step: Math.min(steps, step + 1), of: steps, values: drop ? { loss: curve.train[top], held: curve.held[top] } : values };
  if (look) {
    if (drop) paint.sum.set(kept);
    Object.assign(end, {
      say: drop ? `The held-out loss was lowest ${when(top)}, at ${say(best)}. ${all - top === 1 ? 'The round after it is' : `The ${all - top} rounds after it are`} dropped.` : nh ? `${all === 1 ? 'The one round is' : `All ${all} rounds are`} kept. The held-out loss was lowest ${when(top)}, at ${say(best)}.` : `${all === 1 ? 'The one round is' : `All ${all} rounds are`} kept. No rows were held out, so only the training loss is known: ${say(values.loss)}.`,
      eq: 'best', put: { 'M^*': drop || nh ? top : all }, views: { plane: paint.sumView(loss), series: lines() },
    });
  }
  yield end;
  return state;
}

const lossName = (id) => ({ squares: 'half the squared error', absolute: 'absolute error', huber: 'Huber loss', classes: 'log loss' })[id];
const titleOf = (loss, names, k) => (loss.id === 'classes' ? `Missing for ${names[loss.outs === 1 ? 1 : k]}` : 'Errors and new tree');
const TONES = ['a', 'b', 'c', 'e', 'f', 'g'];
function compareView(extra, xs, tries, nh, loss) {
  return { title: extra.title, x: xs, lines: tries.length ? tries.map((t, i) => ({ label: `${extra.short} ${t.label}`, y: Float64Array.from(t.y), tone: t.own ? 'main' : TONES[i % 6] })) : [{ label: `${extra.short} to come`, y: Float64Array.of(), tone: 'quiet' }], axes: { x: 'rounds', y: `${lossName(loss.id)}${nh ? ', held out' : ''}` } };
}
const oneTree = (input) => smallTree(input).next().value.tree;
// the loss after each round of a training that nobody watches
function courseOf({ X, y, n, d, Xh, yh, nh, table, loss, start, of, rng, how }) {
  const K = loss.outs, F = new Float64Array(K * n), Fh = new Float64Array(K * nh), g = new Float64Array(K * n), h = new Float64Array(K * n), out = [], took = Math.max(1, Math.round(how.share * n)), used = Math.max(1, Math.round(how.columns * d));
  for (let k = 0; k < K; k++) { F.fill(start[k], k * n, (k + 1) * n); Fh.fill(start[k], k * nh, (k + 1) * nh); }
  loss.limit(y, F, n);
  out.push(nh ? loss.mean(yh, Fh, nh) : loss.mean(y, F, n));
  for (let round = 1; round <= of; round++) {
    loss.limit(y, F, n); loss.slopes(y, F, n, g, h);
    let w = null;
    if (took < n) { w = new Float64Array(n); for (const i of rng.some(n, took)) w[i] = 1; }
    const trees = [];
    for (let k = 0; k < K; k++) { const only = used < d ? Int32Array.from(rng.some(d, used)).sort() : null, at = (a) => a.subarray(k * n, (k + 1) * n); trees.push(oneTree({ table, X, n, loss, y, F, g: at(g), h: at(h), w, how: only ? { ...how, options: { ...how.options, only } } : how, rng })); }
    for (let k = 0; k < K; k++) { addAnswers(trees[k], X, n, F.subarray(k * n, (k + 1) * n), how.rate); if (nh) addAnswers(trees[k], Xh, nh, Fh.subarray(k * nh, (k + 1) * nh), how.rate); }
    out.push(nh ? loss.mean(yh, Fh, nh) : loss.mean(y, F, n));
  }
  return out;
}
