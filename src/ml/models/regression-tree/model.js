// Regression tree: one question about one column at a time, and every leaf answers with the mean (or the median) of its rows. The answer is a staircase.
// Three ways to grow it: level by level, best leaf first, and in full with cost-complexity pruning after it. The search for cuts is in ../_trees/grow.js.
import { addAnswers, openTree, packTree } from '../_trees/grow.js';
import { costOf, SIZES, sizeOf, trainTree } from '../_trees/single.js';

export default {
  slug: 'regression-tree',
  task: 'regression',
  needs: { y: 'number', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'measure', label: 'Error of a node', sign: 'I', kind: 'choice', choices: [['squared', 'Squared, a leaf is the mean'], ['absolute', 'Absolute, a leaf is the median']], def: 'squared', say: 'The median does not follow a few values that lie far away. It takes longer.' },
    { id: 'depth', label: 'Questions in a row', sign: 'D', kind: 'whole', min: 1, max: 20, step: 1, def: 4, ways: ['level'], say: 'The most questions between the root and a leaf.' },
    { id: 'leaves', label: 'Leaves', sign: 'T', kind: 'whole', min: 2, max: 200, step: 1, def: 8, ways: ['best'], say: 'The number of steps the staircase may have.' },
    { id: 'choose', label: 'How far to prune', kind: 'choice', choices: [['simple', 'Simplest within one error bar'], ['best', 'Lowest error in the test'], ['fixed', 'The alpha below']], def: 'best', ways: ['prune'], say: 'The first two try every size on rows that were left out, five times.' },
    { id: 'alpha', label: 'Price of a leaf', sign: '\\alpha', kind: 'number', min: 0.0001, max: 100, step: 0.0001, def: 0.02, log: true, ways: ['prune'], say: 'Used when the alpha is fixed: a branch has to lower the error by this much for each leaf.' },
    { id: 'leaf', label: 'Rows in a leaf', sign: 'm', kind: 'whole', min: 1, max: 100, step: 1, def: 1, say: 'A cut that leaves fewer rows on one side is not allowed.' },
    { id: 'cuts', label: 'Cuts that are tried', kind: 'choice', choices: [['auto', 'All, 256 on many rows'], ['all', 'All'], ['bins', '256 a column']], def: 'auto', say: 'Fewer cuts are quicker on many rows. Many means more than 20,000. The absolute error always tries all.' },
  ],
  ways: [
    { id: 'level', label: 'Level by level', say: 'Every node is cut until its rows agree or the limit is reached.' },
    { id: 'best', label: 'Best leaf first', say: 'The cut that lowers the error of the whole tree most comes next, until all leaves are used.' },
    { id: 'prune', label: 'Grow in full, then prune', say: 'The tree grows without a limit, then its weakest branches are cut off.' },
  ],
  where: ['browser', 'server'],
  cost: costOf,
  grads: 'none: a cut is a jump, the error does not change smoothly with it, so every cut is tried instead of following a slope',
  * train(input) { return yield* trainTree({ ...input, classes: 0 }); },
  predict: ({ tree }, X, n) => addAnswers(tree, X, n, new Float64Array(n), 1),
  score: (state) => sizeOf(state),
  scoreNames: SIZES,
  save: ({ tree }) => ({ tree: packTree(tree) }),
  load: ({ tree }) => ({ tree: openTree(tree), classes: 0 }),
};
