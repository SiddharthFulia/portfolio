// AdaBoost for two or more classes (SAMME): every row has a weight, a very small tree is grown on the weighted rows, rows it gets wrong become
// heavier, and the trees vote, better ones louder. Ways: whole votes, shares of the classes as votes, or rows drawn by their weight.
import { split, take, takeRows } from '../../core/data.js';
import { flowOf, say, thin } from '../../core/fit.js';
import { addAnswers, grow, leavesOf, openTree, packTree } from '../_trees/grow.js';
import { tableFor } from '../_boost/boost.js';
import { painter } from '../_boost/paint.js';
import { treeView } from '../_boost/tree-view.js';

const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
const greatest = (list, at, K) => { let c = 0; for (let k = 1; k < K; k++) if (list[at + k] > list[at + c]) c = k; return c; };

// votes of all trees: S[i * K + k], the sum of what class k got for row i
function votesOf({ trees, K }, X, n) { const S = new Float64Array(n * K); for (const t of trees) addAnswers(t, X, n, S, 1); return S; }
const predict = (state, X, n) => { const S = votesOf(state, X, n), out = new Float64Array(n); for (let i = 0; i < n; i++) out[i] = greatest(S, i * state.K, state.K); return out; };
function soften(S, n, K) {
  const P = new Float64Array(n * K);
  for (let i = 0, p = 0; i < n; i++, p += K) {
    let top = -Infinity, sum = 0;
    for (let k = 0; k < K; k++) if (S[p + k] > top) top = S[p + k];
    for (let k = 0; k < K; k++) { P[p + k] = Math.exp(S[p + k] - top); sum += P[p + k]; }
    for (let k = 0; k < K; k++) P[p + k] /= sum;
  }
  return P;
}
const proba = (state, X, n) => soften(votesOf(state, X, n), n, state.K);
/** Mean of exp(−Yᵀf / K), written with the votes: f / K is (K − 1) / K times the votes around their own mean. */
function expLoss(S, y, n, K) { let s = 0; for (let i = 0; i < n; i++) { let all = 0; for (let k = 0; k < K; k++) all += S[i * K + k]; s += Math.exp(Math.min(700, all / K - S[i * K + y[i]])); } return s / n; }
const wrongShare = (S, y, n, K) => { let s = 0; for (let i = 0; i < n; i++) if (greatest(S, i * K, K) !== y[i]) s++; return s / n; };

// for the pictures: the two functions that paint.js asks of a loss
const asLoss = (K) => ({
  predict(F, m) { const out = new Float64Array(m); for (let i = 0; i < m; i++) { let c = 0; for (let k = 1; k < K; k++) if (F[k * m + i] > F[c * m + i]) c = k; out[i] = c; } return out; },
  proba(F, m) { const S = new Float64Array(m * K); for (let i = 0; i < m; i++) for (let k = 0; k < K; k++) S[i * K + k] = F[k * m + i]; return soften(S, m, K); },
});

function pictures({ X, y, n, d, K, names, columns, target, show, of }) {
  const paint = painter({ X, y, n, d, classes: K, columns, target, show, outs: K }), loss = asLoss(K), axes = paint.flat ? { ...paint.axes, y: 'class' } : paint.axes, xs = Float64Array.from({ length: of + 1 }, (_, i) => i);
  const starts = [], litOf = (row) => { const i = paint.rows.indexOf(row); return i < 0 ? null : [i]; };
  const course = (e, t) => 1 / (1 + ((1 - e) / e) * Math.exp(-t));               // the share of wrong weight after a vote of length t
  return {
    paint, loss,
    points: () => ({ points: { ...paint.points() }, axes }),
    weights: (w, row) => ({ points: { size: paint.pick(w) }, lit: litOf(row) }),
    vote: (w, one = null, row = -1) => ({ title: 'Weights', points: { ...paint.points(), size: paint.pick(w) }, axes, lit: litOf(row), ...(one ? { field: one } : {}) }),
    alone(tree) { const a = paint.answers(tree), c = new Uint8Array(paint.m), p = new Float32Array(paint.m).fill(0.75); for (let i = 0; i < paint.m; i++) c[i] = greatest(a, i * K, K); return { ...paint.edge, c, p }; },
    errors: (train, held, at) => ({ title: 'Errors by round', x: xs, lines: [{ label: 'training rows', y: Float64Array.from(train), tone: 'a' }, ...(held ? [{ label: 'held-out rows', y: Float64Array.from(held), tone: 'b' }] : [])], at, axes: { x: 'rounds', y: 'share wrong' } }),
    /** dε/dt = ε(1 − ε): how the share of wrong weight grows while the vote of a tree grows */
    flow(whole, e = null, vote = 0) {
      const chance = (K - 1) / K, far = K === 2 ? 2.5 : 5, name = ['trees before', 'the newest tree'];
      if (e !== null) starts.push({ e, vote });
      const last = starts.slice(-9), newest = last.length - 1, paths = last.map(({ e: from, vote: t }, i) => ({ points: Array.from({ length: 9 }, (_, q) => { const at = (q / 8) * Math.min(t, far); return [at, course(from, at)]; }), tone: i === newest ? 'main' : 'quiet', ...(i === newest ? { label: name[1] } : i === 0 ? { label: name[0] } : {}) }));
      const end = paths.at(-1)?.points.at(-1) ?? [0, chance], box = { x: [0, far], y: [0, 1] };
      return { ...(whole ? { title: 'How a vote grows', ...box, axes: { x: 'vote of the tree so far', y: 'wrong share of the weight' }, arrows: flowOf((t, q) => [1, q * (1 - q)], box, 13, 11) } : {}), at: end, paths: [{ points: [[0, chance], [far, chance]], tone: 'bad', dash: true, label: 'guessing' }, ...paths] };
    },
    margins(S, all) {
      const m = new Float64Array(n);
      for (let i = 0; i < n; i++) { let other = -Infinity; for (let k = 0; k < K; k++) if (k !== y[i] && S[i * K + k] > other) other = S[i * K + k]; m[i] = all > 0 ? (S[i * K + y[i]] - other) / all : 0; }
      m.sort();
      const x = Float64Array.from({ length: 81 }, (_, i) => -1 + i / 40), share = new Float64Array(81);
      for (let i = 0, p = 0; i < 81; i++) { while (p < n && m[p] <= x[i] + 1e-12) p++; share[i] = p / n; }
      return { view: { title: 'Margins', x, lines: [{ label: 'share of the rows', y: share, tone: 'main' }], at: 0, axes: { x: 'margin', y: 'share of the rows' } }, least: m[0], half: m[n >> 1] };
    },
    tree: (tree, title) => treeView(tree, columns, { title, label: (t) => names[greatest(tree.value, t * K, K)], share: (t) => { const at = tree.shares.subarray(t * K, t * K + K); return Array.from(at); }, tone: (t) => 'abcdefgh'[greatest(tree.value, t * K, K) % 8] }),
  };
}

function* train({ X: whole, y: truth, n: rowsAll, d, classes, names, columns, target, params, way, rng, look, show }) {
  const { rounds: of, rate, depth } = params, K = classes, chance = 1 - 1 / K;
  const cut = params.hold > 0 && rowsAll >= 10 ? split({ n: rowsAll, share: params.hold, rng: rng.fork('hold'), by: truth }) : null;
  const numbers = cut ? cut.train : Int32Array.from({ length: rowsAll }, (_, i) => i), n = numbers.length, nh = cut ? cut.test.length : 0;
  const X = cut ? takeRows(whole, d, cut.train) : whole, y = cut ? take(truth, cut.train) : truth, Xh = cut ? takeRows(whole, d, cut.test) : null, yh = cut ? take(truth, cut.test) : null;
  const w = new Float64Array(n).fill(1 / n), S = new Float64Array(n * K), Sh = new Float64Array(nh * K), state = { trees: [], K, d, best: 0 }, draws = rng.fork('draw');
  const heavy = n * d > 20000, steps = of + 1, floor = 1 / (2 * n);
  let values = { loss: 1, error: wrongShare(S, y, n, K), ...(nh ? { errorHeld: wrongShare(Sh, yh, nh, K) } : {}) }, over = false, top = 0, best = nh ? values.errorHeld : values.error, all = 0, kept = null;
  const course = { all: [values], train: [values.error], held: nh ? [values.errorHeld] : null };
  const draw = look ? pictures({ X, y, n, d, K, names, columns, target, show, of }) : null, keep = look ? thin(of, 76) : null;
  if (look) {
    kept = Float64Array.from(draw.paint.sum);
    over = yield {
      phase: 'start', step: 0, of: steps, values, eq: 'weights', put: { w_i: `1/${n}` }, say: `All ${n} rows weigh the same, 1/${n}. There is no tree yet, so nobody votes.`,
      views: { plane: { title: 'All votes', ...draw.points(), ...draw.paint.sumView(draw.loss) }, 'plane:weights': draw.vote(w), series: draw.errors(course.train, course.held, 0), flow: draw.flow(true), 'series:margin': draw.margins(S, 0).view, tree: { title: 'New tree', nodes: [{ id: 0, label: 'no tree yet', n }] } },
    };
  } else over = yield { phase: 'start', step: 0, of: steps, values };
  const table = yield* tableFor(X, n, d, n > 20000 ? 255 : 0, look ? null : () => ({ phase: 'start', step: 0, of: steps, values })), options = { depth };
  if (!table) over = true;
  let why = null;
  for (let round = 1; round <= of && !over && !why; round++) {
    const close = look && round <= 4, shown = look && (close || keep(round) || round === of);
    /* 1. a small tree on the weighted rows */
    let tree = null, leaf = null, error = 1, said = null, wrong = null, tries = 0;
    do {
      let weight = w;
      if (way === 'draw') { weight = new Float64Array(n); const sum = new Float64Array(n); let s = 0; for (let i = 0; i < n; i++) sum[i] = s += w[i]; for (let q = 0; q < n; q++) { const at = draws.next() * s; let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (sum[m] <= at) a = m + 1; else b = m; } weight[a]++; } }
      tree = grow(table, { kind: 'gini', y, classes: K, w: weight }, options); leaf = leavesOf(tree, X, n); said = new Int32Array(tree.size); wrong = new Uint8Array(n); error = 0;
      for (let t = 0; t < tree.size; t++) said[t] = greatest(tree.value, t * K, K);
      for (let i = 0; i < n; i++) if (said[leaf[i]] !== y[i]) { wrong[i] = 1; error += w[i]; }
      tries++;
    } while (way === 'draw' && error >= chance && tries < 10);
    if (!(error < chance - 1e-12) && way !== 'shares') {
      why = { say: `The next tree is wrong on ${say(error * 100)} % of the weight. That is no better than guessing among ${K} classes, so the training ends.`, e: error };
      break;
    }
    tree.shares = tree.value;
    /* 2. its vote: one number for the whole tree, or for each leaf the logarithms of its shares */
    const e = Math.max(error, 1e-10), alpha = rate * (Math.log((1 - e) / e) + Math.log(K - 1)), value = new Float64Array(tree.size * K);
    let span = 0;
    for (let t = 0; t < tree.size; t++) {
      if (way !== 'shares') { value[t * K + said[t]] = alpha; span = Math.max(span, alpha); continue; }
      let mean = 0, low = Infinity, high = -Infinity;
      for (let k = 0; k < K; k++) { const v = Math.log(Math.max(floor, tree.shares[t * K + k])); value[t * K + k] = v; mean += v / K; }
      for (let k = 0; k < K; k++) { const v = value[t * K + k] = rate * (value[t * K + k] - mean); low = Math.min(low, v); high = Math.max(high, v); }
      if (tree.feature[t] < 0) span = Math.max(span, high - low);
    }
    tree.value = value;
    if (close) {
      const cuts = tree.feature.filter((f) => f >= 0).length, one = way !== 'shares' && cuts === 1 && said[1] === said[2];
      over = yield {
        phase: 'tree', step: round - 1, of: steps, values: { ...values, weak: error }, eq: 'error', put: { '\\varepsilon_m': say(error) },
        say: cuts ? `Tree ${round} asks: is ${columns[tree.feature[0]]} at most ${say(tree.cut[0])}?${cuts > 1 ? ` ${cuts - 1} more ${cuts === 2 ? 'question follows' : 'questions follow'}.` : ''}${one ? ` Both sides say ${names[said[1]]}.` : ''} It is wrong on ${say(error * 100)} % of the weight.` : `No question helps, so tree ${round} always says ${names[said[0]]}. It is wrong on ${say(error * 100)} % of the weight.`,
        views: { 'plane:weights': draw.vote(w, draw.alone(tree)), tree: draw.tree(tree, `Tree ${round}`) },
      };
      if (over) break;
      over = yield {
        phase: 'vote', step: round - 1, of: steps, values: { ...values, weak: error }, eq: way === 'shares' ? 'shares' : 'alpha', put: way === 'shares' ? { K, '\\nu': rate } : { '\\varepsilon_m': say(error), K, '\\alpha_m': say(alpha) },
        say: way === 'shares' ? `Each leaf votes with the logarithms of its shares. The clearest leaf puts ${say(span)} between two classes.` : `The tree gets a vote of ${say(alpha)}. ${error < 0.1 ? 'It makes few errors, so it speaks loudly.' : `A tree that guesses, wrong on ${say(chance * 100)} %, would get 0.`}`,
        views: { ...(way === 'shares' ? {} : { flow: draw.flow(false, error, alpha) }) },
      };
      if (over) break;
    }
    /* 3. wrong rows become heavier */
    let sum = 0;
    for (let i = 0; i < n; i++) {
      if (way !== 'shares') { if (wrong[i]) w[i] *= Math.exp(alpha); } else w[i] *= Math.exp(-value[leaf[i] * K + y[i]]);
      sum += w[i];
    }
    for (let i = 0; i < n; i++) w[i] = Math.max(1e-300, w[i] / sum);
    addAnswers(tree, X, n, S, 1); if (nh) addAnswers(tree, Xh, nh, Sh, 1);
    state.trees.push(tree); all += span;
    values = { loss: Math.min(1e300, expLoss(S, y, n, K)), error: wrongShare(S, y, n, K), ...(nh ? { errorHeld: wrongShare(Sh, yh, nh, K) } : {}), weak: error };
    course.all.push(values); course.train.push(values.error); course.held?.push(values.errorHeld);
    const judge = nh ? values.errorHeld : values.error;
    if (judge < best) { best = judge; top = round; }
    if (error <= 0) why = { say: `Tree ${round} makes no error at all. Nothing is left to weigh, so the training ends.`, e: error };
    if (!look) { if (heavy || round % 25 === 0) over = yield { phase: 'weigh', step: round, of: steps, values }; continue; }
    draw.paint.add(tree, 0, 1);
    if (top === round) kept.set(draw.paint.sum);
    if (!close && way !== 'shares' && !shown) draw.flow(false, error, alpha);
    if (!shown) continue;
    let heavyRow = 0;
    for (let i = 1; i < n; i++) if (w[i] > w[heavyRow]) heavyRow = i;
    over = yield {
      phase: 'weigh', step: round, of: steps, values, eq: way === 'shares' ? 'loss' : 'weigh', put: way === 'shares' ? { K } : { '\\alpha_m': say(alpha), w_i: say(w[heavyRow]) },
      say: `Round ${round}: ${w[heavyRow] * n < 1.0005 ? 'all rows still weigh the same' : `row ${numbers[heavyRow] + 1} is now the heaviest, ${say(w[heavyRow] * n)} times the usual weight`}. All trees together are wrong on ${say(values.error * 100)} % of the rows.`,
      views: {
        plane: draw.paint.sumView(draw.loss), 'plane:weights': close ? draw.weights(w, heavyRow) : draw.vote(w, draw.alone(tree), heavyRow), series: draw.errors(course.train, course.held, top), 'series:margin': draw.margins(S, all).view,
        ...(close ? {} : { tree: draw.tree(tree, `Tree ${round}`), ...(way === 'shares' ? {} : { flow: draw.flow(false, error, alpha) }) }),
      },
    };
  }
  const grown = state.trees.length, drop = params.best && nh > 0 && top < grown && top > 0;
  state.best = top;
  if (!grown) state.trees.push(lonely(y, n, K, d));
  if (drop) state.trees.length = top;
  const end = { phase: 'done', step: Math.min(steps, grown + 1), of: steps, values: drop ? course.all[top] : values };
  if (look) {
    if (drop) draw.paint.sum.set(kept);
    const m = draw.margins(S, all);
    Object.assign(end, {
      eq: 'vote', put: { M: drop ? top : grown },
      say: why && (why.e > 0 || grown < 2) ? why.say : drop ? `The held-out rows were judged best after ${many(top, 'tree')}, ${say(best * 100)} % wrong. ${grown - top === 1 ? 'The tree after it is' : `The ${grown - top} trees after it are`} dropped.` : `${many(grown, 'tree')} ${grown === 1 ? 'votes' : 'vote'}. ${say(values.error * 100)} % of the training rows are wrong${nh ? `, ${say(values.errorHeld * 100)} % of the held-out rows` : ''}. Half the rows have a margin above ${say(m.half)}.`,
      views: { plane: draw.paint.sumView(draw.loss), series: draw.errors(course.train, course.held, top) },
    });
  }
  yield end;
  for (const t of state.trees) delete t.shares;
  return state;
}
// when not even the first tree beats guessing: the shares of the classes as the only answer
function lonely(y, n, K, d) { const value = new Float64Array(K).fill(0.5); for (let i = 0; i < n; i++) value[y[i]]++; for (let k = 0; k < K; k++) value[k] = Math.log(value[k] / (n + K / 2)); return openTree({ d, width: K, feature: [-1], cut: [0], left: [-1], value: Array.from(value) }); }

export default {
  slug: 'adaboost',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'rounds', label: 'Trees', sign: 'M', kind: 'whole', min: 1, max: 500, step: 1, def: 60, say: 'How many trees vote at most.' },
    { id: 'depth', label: 'Depth of each tree', kind: 'whole', min: 1, max: 6, step: 1, def: 1, say: 'With 1 each tree asks one question only. Such a tree is called a stump.' },
    { id: 'rate', label: 'Learning rate', sign: '\\nu', kind: 'number', min: 0.05, max: 2, step: 0.05, def: 1, log: true, say: 'Makes all votes smaller or larger. 1 is the classic method.' },
    { id: 'hold', label: 'Share held out', kind: 'number', min: 0, max: 0.4, step: 0.05, def: 0.2, say: 'These rows never get a weight. They only show how good the vote is on new rows.' },
    { id: 'best', label: 'Keep the best rounds only', kind: 'switch', def: false, say: 'Trees after the round with the fewest held-out errors are dropped.' },
  ],
  ways: [
    { id: 'votes', label: 'Whole votes', say: 'Each tree names one class, and its vote counts as much as the tree is good (SAMME).' },
    { id: 'shares', label: 'Shares as votes', say: 'Each leaf votes for all classes at once, by how sure it is (SAMME.R).' },
    { id: 'draw', label: 'Rows drawn by weight', say: 'The tree gets no weights. Instead heavy rows are drawn more often into its sample.' },
  ],
  where: ['browser', 'server'],
  cost({ n, d, params: { rounds, depth, hold }, way, classes, look }) {
    const bins = n > 20000, few = Math.min(n, 2 ** depth), drawn = way === 'draw', table = n * d * (bins ? 120 : 30 + 9 * Math.log2(n + 2));
    // a drawn sample leaves out at least a third of the rows, so its tree is cheaper further down. Now and then a sample is drawn again. 4e7: the engine gets going
    const tree = bins ? n * d * (7 + 2 * depth) + n * (25 + 4 * classes + 4 * depth) + few * d * (600 + 300 * classes) : drawn ? n * d * (7 + 5 * depth + 0.4 * classes) + n * (25 + 6 * classes + 3 * depth) + few * d * 100 : n * d * (1 + 11 * depth + 0.4 * classes) + n * (50 + 6 * classes + 8 * depth) + few * d * 100;
    const round = drawn ? 1.15 * (tree + 5 * n * Math.log2(n + 2)) + 8e4 : tree + 5e4;
    return { ops: 4e7 + 1.7 * round * rounds + 1.5 * (table + (look ? 2e7 + rounds * 3072 * 40 * classes + Math.min(rounds, 80) * 1.2e6 : 0)), bytes: 4e6 + Math.min(4e7, rounds * n * 110) + n * d * ((hold ? 8 : 0) + (bins ? 4 : 24)) + n * (80 + 20 * classes) + rounds * (4000 + few * 2 * (90 + 16 * classes)) + (look ? 1.2e7 : 0) };
  },
  /** The exponential loss by every score f of every row. Its slope is the weight of the row. */
  grads: ({ y, n, classes: K }) => [{
    name: 'exponential loss, by every score', start: Float64Array.from({ length: n * K }, (_, i) => Math.sin(5 * i + 2)),
    f(F, grad) {
      let s = 0;
      for (let i = 0; i < n; i++) {
        let z = 0;
        for (let k = 0; k < K; k++) z += (k === y[i] ? 1 : -1 / (K - 1)) * F[i * K + k];
        const l = Math.exp(-z / K);
        s += l / n;
        for (let k = 0; k < K; k++) grad[i * K + k] = ((k === y[i] ? 1 : -1 / (K - 1)) * -l) / K / n;
      }
      return s;
    },
  }],
  train, predict, proba,
  save: ({ trees, K, d, best }) => ({ K, d, best, trees: trees.map((t) => packTree(t, { full: false })) }),
  load: ({ trees, ...rest }) => ({ ...rest, trees: trees.map(openTree) }),
};
