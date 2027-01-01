// Decision tree: one question about one column at a time, chosen so that the classes on both sides are as pure as possible (CART).
// Three ways to grow it: level by level, best leaf first, and in full with cost-complexity pruning after it. The search for cuts is in ../_trees/grow.js.
import { openTree, packTree } from '../_trees/grow.js';
import { classesOf, costOf, SIZES, sharesOf, sizeOf, trainTree } from '../_trees/single.js';

export default {
  slug: 'decision-tree',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [1, 500] },
  params: [
    { id: 'measure', label: 'Impurity', sign: 'I', kind: 'choice', choices: [['gini', 'Gini'], ['entropy', 'Entropy']], def: 'gini', say: 'How mixed a node is. Both are 0 when all rows have one class.' },
    { id: 'depth', label: 'Questions in a row', sign: 'D', kind: 'whole', min: 1, max: 20, step: 1, def: 5, ways: ['level'], say: 'The most questions between the root and a leaf.' },
    { id: 'leaves', label: 'Leaves', sign: 'T', kind: 'whole', min: 2, max: 200, step: 1, def: 8, ways: ['best'], say: 'The tree stops growing when it has so many.' },
    { id: 'choose', label: 'How far to prune', kind: 'choice', choices: [['simple', 'Simplest within one error bar'], ['best', 'Lowest error in the test'], ['fixed', 'The alpha below']], def: 'simple', ways: ['prune'], say: 'The first two try every size on rows that were left out, five times.' },
    { id: 'alpha', label: 'Price of a leaf', sign: '\\alpha', kind: 'number', min: 0.0001, max: 0.5, step: 0.0001, def: 0.01, log: true, ways: ['prune'], say: 'Used when the alpha is fixed: a branch has to lower the impurity by this much for each leaf.' },
    { id: 'leaf', label: 'Rows in a leaf', sign: 'm', kind: 'whole', min: 1, max: 100, step: 1, def: 1, say: 'A cut that leaves fewer rows on one side is not allowed.' },
    { id: 'cuts', label: 'Cuts that are tried', kind: 'choice', choices: [['auto', 'All, 256 on many rows'], ['all', 'All'], ['bins', '256 a column']], def: 'auto', say: 'Fewer cuts are quicker on many rows and hardly change the tree. Many means more than 20,000.' },
  ],
  ways: [
    { id: 'level', label: 'Level by level', say: 'Every node is cut until it is pure or the limit is reached.' },
    { id: 'best', label: 'Best leaf first', say: 'The cut that helps the whole tree most comes next, until all leaves are used.' },
    { id: 'prune', label: 'Grow in full, then prune', say: 'The tree grows without a limit, then its weakest branches are cut off.' },
  ],
  where: ['browser', 'server'],
  cost: costOf,
  grads: 'none: a cut is a jump, the impurity does not change smoothly with it, so every cut is tried instead of following a slope',
  * train(input) { return yield* trainTree(input); },
  predict: classesOf,
  proba: sharesOf,
  score: (state) => sizeOf(state),
  scoreNames: SIZES,
  save: ({ tree, classes }) => ({ classes, tree: packTree(tree) }),
  load: ({ tree, classes }) => ({ classes, tree: openTree(tree) }),
};
