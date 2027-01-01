const t = String.raw;

export default {
  slug: 'regression-tree',
  title: 'Regression tree',
  also: ['CART for numbers', 'Piecewise constant fit'],
  family: 'trees',
  level: 1,
  about: 'Cuts the rows into groups with yes or no questions, and predicts the mean of the group a new row falls into.',
  idea: [
    'You want to predict a number, such as the price of a flat. Ask a question: does it have more than 60 square metres? The flats divide into two groups, and the mean price of each group is already a better guess than the mean of all.',
    'A regression tree asks more such questions inside each group. It tries every cut of every column and keeps the one after which the values in the two groups lie closest to their own mean.',
    'The result is a staircase: inside a group the answer is the same for all, and at a cut it jumps. More cuts give smaller steps. Too many cuts copy the noise.',
  ],
  phases: [
    { id: 'start', title: 'One step for all', say: 'The tree is one node. Its answer is the mean of all values, and the error is how far they spread around it.', eq: ['squared', 'absolute'] },
    { id: 'pick', title: 'Choose a leaf', say: 'Among all leaves that can still be cut, the one comes next whose best cut lowers the error of the whole tree most.', eq: ['pick'], ways: ['best'] },
    { id: 'try', title: 'Try every cut', say: 'The rows of the node stand in the order of one column. The cut moves along them, and two running sums are enough to know the gain at each place.', eq: ['gain'] },
    { id: 'cut', title: 'Cut', say: 'The best cut makes two steps out of one. Each gets its own answer.', eq: ['split'] },
    { id: 'leaf', title: 'Make a leaf', say: 'A node stays whole when its values are all the same, or when a limit is reached.', eq: ['leaf'] },
    { id: 'test', title: 'Weigh and test', say: 'Each branch is weighed by the error it takes away for each leaf. Then five trees, each grown without a fifth of the rows, show on that fifth which strength of pruning is best.', eq: ['alpha', 'test'], ways: ['prune'] },
    { id: 'prune', title: 'Cut branches off', say: 'Small steps that bring little melt together again, the weakest branch first.', eq: ['alpha'], ways: ['prune'] },
    { id: 'walk', title: 'One row asks its way', say: 'A row answers the questions from the top down and takes the number of the leaf where it ends.', eq: ['leaf'] },
    { id: 'done', title: 'Finished', say: 'The bars show how much of the gain came from each column.', eq: ['cost'] },
  ],
  math: [
    { id: 'squared', title: 'Squared error of a node', tex: t`I(t) = \frac{1}{n_t} \sum_{i \in t} (y_i - c_t)^2, \qquad c_t = \frac{1}{n_t} \sum_{i \in t} y_i`, say: 'The variance of the values in the node. The answer c is their mean.', signs: [['I', 'error of a node'], ['c_t', 'answer of node t'], ['n_t', 'rows in node t'], ['y_i', 'value of row i']] },
    { id: 'absolute', title: 'Absolute error of a node', tex: t`I(t) = \frac{1}{n_t} \sum_{i \in t} \lvert y_i - c_t \rvert, \qquad c_t = \operatorname*{median}_{i \in t}\, y_i`, say: 'The mean distance from the answer. Here the best answer is the median, and a value that lies far away pulls it no more than any other.', signs: [['I', 'error of a node'], ['c_t', 'answer of node t'], ['n_t', 'rows in node t'], ['y_i', 'value of row i']] },
    { id: 'gain', title: 'Gain of a cut', tex: t`\Delta(j, s) = I(t) - \frac{n_L}{n_t}\, I(t_L) - \frac{n_R}{n_t}\, I(t_R)`, say: 'Error before the cut minus the mean error after it, where each side counts by its rows.', signs: [[t`\Delta`, 'gain of the cut'], ['I', 'error of the node before the cut'], ['n_t', 'rows in the node'], ['n_L', 'rows that go left'], ['n_R', 'rows that go right']] },
    { id: 'split', title: 'The question', tex: t`(j, s) = \arg\max_{j', s'} \Delta(j', s'), \quad n_L = \#\{ x_{ij} \le s \}, \; n_R = n_t - n_L`, say: 'Rows at or below s go left, the others right. The cut lies half way between two neighbouring values. Of two equal gains the first column is taken, and in it the lowest cut.', signs: [['j', 'the column that is asked'], ['s', 'the value at which it is cut'], ['x_{ij}', 'value of column j in row i'], ['n_L', 'rows that went left'], ['n_R', 'rows that went right'], ['n_t', 'rows in the node']] },
    { id: 'pick', title: 'Which leaf comes next', tex: t`t^* = \arg\max_{1 \le t \le |T|} \Delta_t, \qquad \Delta_t = \frac{n_t}{n} \max_{j, s} \Delta(j, s)`, say: 'The gain inside a leaf is multiplied by the share of all rows that the leaf holds.', signs: [[t`\Delta_t`, 'what the whole tree gains when leaf t is cut'], ['n', 'all rows'], ['|T|', 'leaves so far']] },
    { id: 'leaf', title: 'The prediction', tex: t`\hat y(x) = \sum_{t \in \text{leaves}(T)} c_t\, [\, x \in t \,]`, say: 'Exactly one bracket is 1, the one of the leaf where x ends. So the prediction is a staircase, with one step for each leaf.', signs: [['c_t', 'answer of leaf t'], [t`[\, x \in t \,]`, '1 when x ends in leaf t, else 0']] },
    { id: 'cost', title: 'Error of the whole tree', tex: t`R(T) = \sum_{t=1}^{|T|} \frac{n_t}{n}\, I(t)`, say: 'The mean over the leaves, which is the mean error over all rows it learned from.', signs: [['R', 'error of the tree'], ['|T|', 'number of its leaves']] },
    { id: 'alpha', title: 'The price of a leaf', tex: t`R_\alpha(T) = R(T) + \alpha\, |T|, \qquad \alpha_t = \frac{R(t) - R(T_t)}{|T_t| - 1}`, say: 'Each leaf costs α. A branch is worth its leaves only while α is smaller than its own α. This price is counted in the square of the unit of y, or in its unit with the absolute error.', signs: [[t`\alpha`, 'price of one leaf'], [t`\alpha_t`, 'price at which the branch below t stops being worth it'], ['T_t', 'the branch below node t'], ['|T|', 'number of leaves']] },
    { id: 'test', title: 'Error on rows left out', tex: t`E(\alpha) = \frac{1}{5} \sum_{v=1}^{5} \frac{1}{|F_v|} \sum_{i \in F_v} \ell\big( y_i,\, T_\alpha^{(-v)}(x_i) \big)`, say: 'Each fifth of the rows is predicted by a tree that has not seen it. The loss is the squared or the absolute error, the same as in the growing.', signs: [['E', 'mean error on the rows left out'], ['v', 'which fifth is left out'], ['F_v', 'its rows'], [t`\ell`, 'squared or absolute error'], [t`\alpha`, 'price of one leaf']] },
  ],
  derive: [
    { tex: t`\frac{d}{dc} \sum_{i \in t} (y_i - c)^2 = -2 \sum_{i \in t} (y_i - c) = 0 \;\Longrightarrow\; c_t = \frac{1}{n_t} \sum_{i \in t} y_i`, say: 'First the answer of a leaf. The squared error is smooth in c, so set its derivative to 0. The second derivative is 2 times the number of rows, above 0, so this is the lowest point: the mean.' },
    { tex: t`\frac{d}{dc} \sum_{i \in t} \lvert y_i - c \rvert = \#\{ y_i < c \} - \#\{ y_i > c \}`, say: 'With the absolute error each value below c pushes up by 1 and each value above c pulls down by 1. The slope changes its sign where as many values lie below as above, and that is the median.' },
    { tex: t`n_t\, I(t) = \sum_{i \in t} y_i^2 - \frac{S_t^2}{n_t}, \qquad S_t = \sum_{i \in t} y_i`, say: 'Put the mean into the squared error and multiply out. All that is needed of a group is its count, its sum and its sum of squares.' },
    { tex: t`n_t\, \Delta = \frac{S_L^2}{n_L} + \frac{S_R^2}{n_R} - \frac{S_t^2}{n_t}`, say: 'In the gain the sums of squares cancel, because left and right together are the whole node. Two running sums decide about a cut.' },
    { tex: t`\Delta = \frac{n_L n_R}{n_t^2} \left( c_L - c_R \right)^2 \;\ge\; 0`, say: 'With the sum of the node written as sum left plus sum right this becomes a square. So a gain is never negative, and it is large when two large groups have different means.' },
    { tex: t`I(t) = \min_c\, \frac{1}{n_t} \sum_{i \in t} \ell(y_i, c)`, say: 'The general reason works for both errors. For a fixed c the mean loss is a straight function of the mixture of values in the node. The lowest of many straight functions is concave, like an arch.' },
    { tex: t`I(t) \;\ge\; \frac{n_L}{n_t}\, I(t_L) + \frac{n_R}{n_t}\, I(t_R)`, say: 'And for a concave function the value of a mixture is at least the mean of the values of its parts. In plain words: both sides could keep the old answer c, and their own best answers can only be better.' },
    { tex: t`S_L \leftarrow S_L + y_i, \qquad S_R \leftarrow S_R - y_i`, say: 'Moving the cut past one row changes two sums and two counts. With medians it is harder: the values on both sides have to be kept in order, which is why the absolute error takes longer.' },
    { tex: t`R(t) + \alpha \;\le\; R(T_t) + \alpha\, |T_t| \;\Longleftrightarrow\; \alpha \;\ge\; \frac{R(t) - R(T_t)}{|T_t| - 1}`, say: 'The pruning compares two costs: node t as one leaf, or its whole branch. Solved for α this is the price where both are equal. Raising α from 0 takes the branches away one after the other.' },
  ],
  flow: {
    say: 'There is none. Calculus gives the answer of a leaf, the mean or the median, but it can\'t give the cuts. Between two neighbouring values of a column a cut may move without changing any group, so the error stays flat, and at a value it jumps. The slope is 0 almost everywhere, and there is nothing to follow downhill. So all cuts are tried. The prediction has the same shape: its slope is 0 inside each step, which is also why a tree can never go on with a trend beyond the last rows it has seen.',
  },
  ways: {
    level: { say: 'Every group is cut again until the tree is as deep as you allow. On the set Curve, 4 questions explain 84.4 % of the variation in held-out rows (mean of 30 random splits).', good: 'Simple to choose, and the work is known before.', bad: 'On noise it cuts as eagerly as on a pattern: on the set Line with noise a tree without a limit explains 43 %, one with 4 questions 59 %.' },
    best: { say: 'The next step always goes where the error falls most. 8 leaves explain 80.2 % on the set Curve.', good: 'A few leaves are used well, which keeps the tree easy to read.', bad: 'The right number of leaves is not known before, and 8 are too few for the curve.' },
    prune: { say: 'The tree grows until every leaf is one row or all values agree, and then the branches that only copied noise are cut off. On the set Curve it ended with 21 leaves on average and explained 87.3 %, the best of the three ways.', good: 'It finds the number of steps by itself, few on noise and many on a clear pattern.', bad: 'Six trees are grown in place of one. On 100,000 rows with 10 columns that took about 5 seconds of work.' },
  },
  cost: { train: t`O(n\, d \log n + n\, d \cdot \text{depth})`, predict: t`O(\text{depth})`, memory: t`O(n\, d)`, say: 'Each column is sorted once, then every level looks at each row once per column. On 100,000 rows with 10 columns a depth of 4 took 0.5 seconds with the squared error and 3.1 with the absolute one, which has to keep the medians. Trees stop at 20,000 leaves here.' },
  good: [
    'It bends wherever the data bend, and nobody has to say how. On the set Curve it explains 87 % on average, a straight line 20 %.',
    'You can follow every prediction back to a few questions and to the rows in the leaf.',
    'The size of the numbers in a column does not matter, only their order.',
    'With the absolute error it holds out against rows that are far off: on the set with outliers and 8 rows in a leaf, the mean miss was 1.79 instead of 2.33.',
  ],
  bad: [
    'It only makes steps. A slanted line needs many of them: on the set Line with noise the pruned tree explains 65 %, and a straight line 78 % with only two numbers.',
    'It can\'t go beyond the data. To the right of the last cut the answer stays the same for ever.',
    'Other rows give other cuts. One tree alone swings a lot, and a forest exists to calm that.',
  ],
  mistakes: [
    'Letting every row have its own leaf. The error on the rows it learned from is then 0, and on the set with outliers the predictions for new rows were worse than always saying the mean.',
    'Using it to look into the future of a trend. It repeats the last step.',
    'Choosing α once and keeping it. It is counted in squared units of y, so it changes when y is given in thousands.',
    'Expecting a smooth curve. Many averaged trees look smoother, one tree never does.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(200, 2)).round(3)
y = np.sin(X[:, 0]) + 0.1 * X[:, 1] + rng.normal(scale=0.2, size=200)
LEAF = 5                                     # rows that a leaf needs

def best_cut(X, y):
    n, best = len(y), (1e-12, None, None)
    for j in range(X.shape[1]):
        order = np.argsort(X[:, j])
        x, left = X[order, j], y[order].cumsum()[:-1]         # sum left of every cut
        m, right = np.arange(1, n), y.sum() - left
        gain = (left ** 2 / m + right ** 2 / (n - m) - y.sum() ** 2 / n) / n
        gain[(x[1:] == x[:-1]) | (m < LEAF) | (n - m < LEAF)] = -1
        k = gain.argmax()
        if gain[k] > best[0]:
            best = gain[k], j, (x[k] + x[k + 1]) / 2
    return best

def grow(X, y, depth):
    _, j, s = best_cut(X, y) if depth else (0, None, None)
    if j is None:
        return y.mean()                      # a leaf
    left = X[:, j] <= s
    return j, s, grow(X[left], y[left], depth - 1), grow(X[~left], y[~left], depth - 1)

def ask(node, x):
    while isinstance(node, tuple):
        j, s, left, right = node
        node = left if x[j] <= s else right
    return node

tree = grow(X, y, depth=4)
answer = np.array([ask(tree, x) for x in X])
print('first question: column', tree[0], 'at most', round(tree[1], 4))
print('mean squared error:', ((answer - y) ** 2).mean().round(4))`,
    library: `import numpy as np
from sklearn.tree import DecisionTreeRegressor

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(200, 2)).round(3)
y = np.sin(X[:, 0]) + 0.1 * X[:, 1] + rng.normal(scale=0.2, size=200)

model = DecisionTreeRegressor(max_depth=4, min_samples_leaf=5, random_state=0).fit(X, y)
print('leaves:', model.get_n_leaves())

answer = model.predict(X)`,
    way: 'level',
    params: { measure: 'squared', depth: 4, leaf: 5, cuts: 'all' },
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['curve', 'line-outliers', 'line', 'swiss-roll', 's-curve'], set: 'curve', way: 'prune', show: [0, 2], views: ['plane', 'tree', 'series:gain', 'series:path', 'bars', 'values'], names: { values: { loss: 'Error on the rows it learned from', leaves: 'Leaves' } }, params: {} },
  large: { server: 'line-large' },
  related: ['decision-tree', 'random-forest', 'gradient-boosting', 'linear-regression', 'quantile-regression'],
  sources: [
    { title: 'L. Breiman, J. Friedman, R. Olshen, C. Stone: Classification and regression trees (1984)', url: 'https://doi.org/10.1201/9781315139470' },
    { title: 'T. Hastie, R. Tibshirani, J. Friedman: The elements of statistical learning, section 9.2', url: 'https://hastie.su.domains/ElemStatLearn/' },
    { title: 'scikit-learn: Decision trees, regression criteria', url: 'https://scikit-learn.org/stable/modules/tree.html#regression-criteria' },
  ],
};
