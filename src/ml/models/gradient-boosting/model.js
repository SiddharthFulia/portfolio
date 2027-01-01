// Gradient boosting: start with one number for all rows, measure how wrong it is, grow a small regression tree on these errors, add a
// tenth of it, and begin again. Numbers and classes. Ways: all rows for every tree, a random part of the rows, or columns cut into bins.
import { say } from '../../core/fit.js';
import { boost, costOf, load, predict, proba, save } from '../_boost/boost.js';
import { lossOf } from '../_boost/loss.js';

const RATES = [1, 0.3, 0.1, 0.03];

// what the pictures of one round say: the errors, the tree on them
const scenes = {
  first: () => ({}),
  round({ n, K, columns, names, y, F, g, w, loss, c, round, numbers, target, classes }) {
    const at = (i) => c * n + i, own = (i) => (K === 1 ? y[i] === 1 : y[i] === c), took = w ? w.reduce((a, v) => a + v, 0) : n;
    let i = 0, sum = 0;
    for (let r = 0; r < n; r++) { if (Math.abs(g[at(r)]) > Math.abs(g[at(i)])) i = r; sum += Math.abs(g[at(r)]); }
    const P = classes ? loss.proba(F, n) : null, share = classes ? P[i * classes + (K === 1 ? 1 : c)] : 0, name = classes ? names[K === 1 ? 1 : c] : '';
    return {
      slopes: {
        phase: 'errors', eq: 'errors',
        say: classes ? `Row ${numbers[i] + 1} is ${own(i) ? '' : 'not '}${name}. The sum gives this class ${say(share)}, so ${own(i) ? `${say(1 - share)} is missing` : `${say(share)} is too much`}.` : loss.id === 'absolute' ? `Row ${numbers[i] + 1} has ${target} ${say(y[i])} and gets ${say(F[i])}. Of each error only the sign counts, here ${g[i] > 0 ? 'minus' : 'plus'}.` : `Row ${numbers[i] + 1} has ${target} ${say(y[i])} and gets ${say(F[i])} so far. Its error ${say(-g[i])} is the largest the next tree sees.`,
        put: { r_i: say(-g[at(i)]), 'F_{m-1}': say(F[at(i)]) }, views: {},
      },
      later: {},
      frames(tree, rate) {
        const leaves = tree.feature.filter((f) => f < 0).length;
        if (tree.size === 1) return [{ phase: 'tree', tree: true, eq: 'fit', put: { m: round }, say: 'No question makes the errors smaller, so this tree is a single leaf.' }];
        let top = -1;
        for (let t = 0; t < tree.size; t++) if (tree.feature[t] < 0 && (top < 0 || Math.abs(tree.value[t]) > Math.abs(tree.value[top]))) top = t;
        return [
          { phase: 'tree', tree: true, eq: 'fit', put: { m: round }, say: `A tree with ${leaves} leaves is fitted to the errors of ${took} rows. Its first question: is ${columns[tree.feature[0]]} at most ${say(tree.cut[0])}?` },
          { phase: 'leaf', tree: true, eq: loss.id === 'classes' ? 'newton' : 'leaf', put: { [loss.id === 'classes' ? '\\gamma_{jk}' : '\\gamma_j']: say(tree.value[top] / rate) }, say: `The leaf with the longest step holds ${tree.n[top] === 1 ? '1 row' : `${tree.n[top]} rows`}. The best single answer there is ${say(tree.value[top] / rate)}.`, views: { tree: { lit: [top] } } },
        ];
      },
    };
  },
};

function how({ rate, rounds, depth, leaf, share, bins, hold, best, loss }, way) {
  const own = RATES.some((r) => Math.abs(r - rate) < 1e-9), rates = own ? RATES : [rate, ...RATES.slice(0, 3)];
  return {
    second: false, options: { depth, leaf }, bins: way === 'bins' ? bins : 0, share: way === 'sample' ? share : 1, columns: 1, rate, rounds, hold, best, loss, scenes,
    compare: { title: 'Other rates', name: 'the rate', short: 'rate', eq: 'update', sign: '\\nu', values: rates.map((r) => ({ label: String(r), own: Math.abs(r - rate) < 1e-9, how: { rate: r } })) },
  };
}

export default {
  slug: 'gradient-boosting',
  task: 'regression',
  needs: { y: 'either', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'rate', label: 'Learning rate', sign: '\\nu', kind: 'number', min: 0.01, max: 1, step: 0.01, def: 0.1, log: true, say: 'The part of each tree that is added. A small part needs more trees.' },
    { id: 'rounds', label: 'Rounds', sign: 'M', kind: 'whole', min: 1, max: 500, step: 1, def: 100, say: 'How many times a new tree is added.' },
    { id: 'depth', label: 'Depth of each tree', kind: 'whole', min: 1, max: 8, step: 1, def: 3, say: 'How many questions one row is asked at most in each tree.' },
    { id: 'leaf', label: 'Rows in a leaf', kind: 'whole', min: 1, max: 50, step: 1, def: 5, say: 'No leaf may hold fewer rows than this.' },
    { id: 'loss', label: 'Loss for numbers', sign: 'L', kind: 'choice', choices: [['squares', 'Squared error'], ['absolute', 'Absolute error'], ['huber', 'Huber']], def: 'squares', say: 'How much an error counts. With classes it is always the log loss.' },
    { id: 'share', label: 'Share of the rows', kind: 'number', min: 0.1, max: 1, step: 0.05, def: 0.5, ways: ['sample'], say: 'Each tree sees only this part of the rows, drawn anew every round.' },
    { id: 'bins', label: 'Bins', kind: 'whole', min: 4, max: 255, step: 1, def: 64, ways: ['bins'], say: 'Each column is cut into at most this many pieces before the first tree.' },
    { id: 'hold', label: 'Share held out', kind: 'number', min: 0, max: 0.4, step: 0.05, def: 0.2, say: 'These rows are kept away from the trees and only show which round was best.' },
    { id: 'best', label: 'Keep the best rounds only', kind: 'switch', def: true, say: 'Trees after the round with the lowest held-out loss are dropped.' },
  ],
  ways: [
    { id: 'all', label: 'All rows', say: 'Every tree sees every row, and every possible cut is tried.' },
    { id: 'sample', label: 'Random part of the rows', say: 'Every tree sees another random part. This is stochastic gradient boosting.' },
    { id: 'bins', label: 'Columns in bins', say: 'Cuts are tried only between bins. Much quicker on many rows.' },
  ],
  where: ['browser', 'server'],
  cost: (c) => costOf(c, { rounds: c.params.rounds, depth: c.params.depth, leaves: 2 ** c.params.depth, bins: c.way === 'bins' ? c.params.bins : 0, sorts: !c.classes && c.params.loss !== 'squares', hold: c.params.hold > 0, tries: 4 }),
  /** The slopes of the loss by every score, the errors that the trees learn. */
  grads({ y, n, classes, params }) {
    const make = (id) => { const L = lossOf(id, classes), K = L.outs; return { name: `${id}, by every score`, start: Float64Array.from({ length: K * n }, (_, i) => Math.sin(3 * i + 1) + (id === 'classes' ? 0 : y[i % n])), f(F, grad) { L.slopes(y, F, n, grad, new Float64Array(K * n)); for (let i = 0; i < K * n; i++) grad[i] /= n; return L.mean(y, F, n); } }; };
    return [make(classes ? 'classes' : params.loss)];
  },
  * train(input) { return yield* boost(input, how(input.params, input.way)); },
  predict, proba, save, load,
};
