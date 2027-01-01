const t = String.raw;

export default {
  slug: 'gradient-boosting',
  title: 'Gradient boosting',
  also: ['Gradient boosted trees', 'GBM', 'GBDT', 'Stochastic gradient boosting'],
  family: 'trees',
  level: 2,
  about: 'Adds many small trees one after another. Each new tree is fitted to what the sum still gets wrong.',
  idea: [
    'Begin with one number for everybody, for example the mean rent of all flats. Look at how far each flat is from it, and let a small tree guess these errors from the columns. Add a tenth of its answer, look at the errors that are left, and grow the next tree on them.',
    'Each tree alone is weak, it asks only a few questions. But every one of them works on exactly what is still missing, so a hundred of them together follow curves and corners that no single small tree could.',
    'Instead of plain errors one can take the slope of any loss that has a derivative. The same walk then learns numbers, classes, medians or other things. This is where the word gradient comes from.',
    'The walk does not stop by itself. Sooner or later the trees learn the noise, so some rows are kept aside, and the round with the lowest loss on them is the one to keep.',
  ],
  phases: [
    { id: 'start', title: 'One number for all', say: 'Before any tree all rows get the same score, the one with the lowest loss: the mean for squared errors, the median for absolute errors, the logarithms of the shares for classes. For the Huber loss the median is taken too, which is close to the best.', eq: ['start', 'goal'] },
    { id: 'errors', title: 'What is still wrong', say: 'For every row: in which direction, and how much, would a change of its score lower the loss? For squared errors this is the plain error, the value minus the prediction.', eq: ['errors', 'classes'] },
    { id: 'tree', title: 'A small tree on the errors', say: 'A regression tree groups rows with similar errors. Its questions are chosen by squared error, whatever the loss is.', eq: ['fit'] },
    { id: 'leaf', title: 'What each leaf answers', say: 'Inside one leaf all rows move by the same number. It is the number that lowers the true loss of these rows the most, or one step towards it where no formula gives it at once.', eq: ['leaf', 'newton'] },
    { id: 'step', title: 'Add a part of it', say: 'Only a fraction of the tree is added, the learning rate. Then the errors are taken again, and the next round begins.', eq: ['update'] },
    { id: 'compare', title: 'Other learning rates', say: 'The same rounds are run once more with other rates. A large rate is at its best after a few rounds, a small one needs many.', eq: ['update'] },
    { id: 'done', title: 'Keep the best round', say: 'The rows that were held out decide how many trees stay. All trees after the best round are dropped.', eq: ['best'] },
  ],
  math: [
    { id: 'goal', title: 'What is made small', tex: t`J[F] = \sum_{i=1}^{n} L\big(y_i, F(x_i)\big), \qquad F_M(x) = F_0 + \nu \sum_{m=1}^{M} h_m(x)`, say: 'The unknown is a whole function F, not a list of weights. It is built as a sum of trees, and a tree is never changed after it was added.', signs: [['F(x)', 'the score of a row with the columns x'], ['L', 'loss of one row, for example half the squared error'], ['h_m', 'the tree of round m'], ['M', 'number of rounds'], ['n', 'number of rows']] },
    { id: 'start', title: 'The start', tex: t`F_0 = \arg\min_{c} \sum_{i=1}^{n} L(y_i, c)`, say: 'The best answer when no column may be looked at.', signs: [['F_0', 'the first score, the same for all rows'], ['c', 'any fixed number']] },
    { id: 'errors', title: 'The slope for every row', tex: t`r_i = -\left. \frac{\partial L(y_i, F)}{\partial F} \right|_{F = F_{m-1}(x_i)}`, say: 'Half the squared error gives r = y − F. The absolute error gives only the sign, +1 or −1. The Huber loss gives the error, but never more than its border δ.', signs: [['r_i', 'what row i is missing, also called its pseudo-residual'], ['F_{m-1}', 'the sum of all trees before round m']] },
    { id: 'classes', title: 'The same for classes', tex: t`p_{ik} = \frac{e^{F_k(x_i)}}{\sum_{l=1}^{K} e^{F_l(x_i)}}, \qquad L = -\log p_{i y_i}, \qquad r_{ik} = [y_i = k] - p_{ik}`, say: 'Each class has a score of its own, and each round grows one tree for each class. What is missing is 1 minus the probability for the true class, and 0 minus the probability for the others. Two classes need only one score.', signs: [['p_{ik}', 'probability of class k for row i'], ['K', 'number of classes'], [t`[y_i = k]`, '1 when row i has class k, else 0']] },
    { id: 'fit', title: 'The tree', tex: t`h_m = \arg\min_{h} \sum_{i=1}^{n} \big( r_i - h(x_i) \big)^2`, say: 'The best tree of this size is not searched among all trees. It is grown cut by cut, always with the cut that lowers the squared error the most. Of two equal cuts the one in the first column is taken.', signs: [['m', 'number of the round'], ['h', 'a regression tree with a few leaves']] },
    { id: 'leaf', title: 'The answer of a leaf', tex: t`\gamma_j = \arg\min_{\gamma} \sum_{i \in R_j} L\big(y_i,\, F_{m-1}(x_i) + \gamma\big)`, say: 'The mean of the errors for squared errors, their median for absolute errors. The Huber loss has no such formula. One step from the median comes close: add the mean of what lies around it, cut off at the border.', signs: [['R_j', 'the rows in leaf j'], [t`\gamma_j`, 'the answer of leaf j']] },
    { id: 'newton', title: 'The answer of a leaf for classes', tex: t`\gamma_{jk} = \frac{K-1}{K} \; \frac{\sum_{i \in R_j} r_{ik}}{\sum_{i \in R_j} p_{ik} (1 - p_{ik})}`, say: 'The log loss has no formula for its lowest point, so one step of Newton is taken: slope divided by curvature. The factor in front corrects for the K scores that move together. With two classes and one score it is left out.', signs: [[t`\gamma_{jk}`, 'the answer of leaf j in the tree of class k']] },
    { id: 'update', title: 'The step', tex: t`F_m(x) = F_{m-1}(x) + \nu\, h_m(x), \qquad 0 < \nu \le 1`, say: 'A rate of 0.1 adds a tenth of each tree.', signs: [[t`\nu`, 'learning rate, also called shrinkage']] },
    { id: 'sample', title: 'With a part of the rows', tex: t`h_m = \arg\min_{h} \sum_{i \in S_m} \big( r_i - h(x_i) \big)^2, \qquad S_m \subset \{1, \dots, n\}`, say: 'Every round draws other rows, without putting any back. The trees then have less in common, and each costs less.', signs: [['S_m', 'the rows drawn for round m']] },
    { id: 'best', title: 'How many rounds', tex: t`M^* = \arg\min_{M} \sum_{i \in \text{held out}} L\big(y_i, F_M(x_i)\big)`, say: 'The training loss mostly goes on falling, so it cannot answer this question. Rows no tree has seen can.', signs: [['M^*', 'the round that is kept']] },
  ],
  derive: [
    { tex: t`J[F + \varepsilon h] = \sum_i L\big(y_i, F(x_i) + \varepsilon h(x_i)\big)`, say: 'Ask how the loss changes when a little of any function h is added to F. The loss sees F only at the n rows, so F acts like a list of n numbers.' },
    { tex: t`\left. \frac{d}{d\varepsilon} J[F + \varepsilon h] \right|_{\varepsilon = 0} = \sum_i \frac{\partial L}{\partial F}(y_i, F(x_i))\; h(x_i) = -\sum_i r_i\, h(x_i)`, say: 'The chain rule, row by row. The sum is a scalar product of the two lists r and h. The list r is minus the gradient of J.' },
    { tex: t`\sum_i r_i h(x_i) \le \lVert r \rVert\, \lVert h \rVert`, say: 'The inequality of Cauchy and Schwarz: among all changes of the same length, the loss falls fastest along r itself. So h should be r at every row.' },
    { tex: t`\sum_i (r_i - h_i)^2 = \sum_i r_i^2 - 2 \sum_i r_i h_i + \sum_i h_i^2`, say: 'But r is known only at these rows and says nothing about new ones. A tree can be asked anywhere. The tree closest to r in squares is taken, and the middle term shows why this is right: it rewards a large scalar product with r.' },
    { tex: t`h_i = \bar r_j \;\; (i \in R_j) \;\Longrightarrow\; \sum_i r_i h_i = \sum_j |R_j|\, \bar r_j^{\,2} \ge 0`, say: 'With the mean error in each leaf the scalar product is never negative. So every tree points downhill, unless all its leaves have the mean 0.' },
    { tex: t`L = \tfrac12 (y - F)^2: \quad \frac{\partial}{\partial \gamma} \sum_{i \in R_j} \tfrac12 (r_i - \gamma)^2 = -\sum_{i \in R_j} (r_i - \gamma) = 0 \;\Rightarrow\; \gamma_j = \frac{1}{|R_j|} \sum_{i \in R_j} r_i`, say: 'The best answer of a leaf for squared errors is the mean error of its rows.' },
    { tex: t`L = |y - F|: \quad \frac{\partial}{\partial \gamma} \sum_{i \in R_j} |e_i - \gamma| = \#\{e_i < \gamma\} - \#\{e_i > \gamma\} = 0`, say: 'Here e is the plain error y − F. The slope is zero when as many rows lie above as below, and that is the median. One row far away counts no more than any other.' },
    { tex: t`L = -\log p_{y}: \quad \frac{\partial L}{\partial F_k} = -[y = k] + \frac{e^{F_k}}{\sum_l e^{F_l}} = p_k - [y = k]`, say: 'Take the logarithm of the share apart: minus the score of the true class plus the logarithm of the sum. Its derivative by one score is the probability.' },
    { tex: t`\frac{\partial^2 L}{\partial F_k^2} = p_k (1 - p_k), \qquad \gamma_{jk} \approx -\frac{\sum_{i \in R_j} \partial L / \partial F_k}{\sum_{i \in R_j} \partial^2 L / \partial F_k^2} = \frac{\sum_{i \in R_j} r_{ik}}{\sum_{i \in R_j} p_{ik}(1 - p_{ik})}`, say: 'The derivative of the probability gives the curvature. Newton divides slope by curvature. Friedman puts (K − 1) / K in front for more than two classes.' },
    { tex: t`J[F_m] \approx J[F_{m-1}] - \nu \sum_i r_i h_i + \frac{\nu^2}{2} \sum_i h_i^2 = J[F_{m-1}] - \Big( \nu - \frac{\nu^2}{2} \Big) \sum_j |R_j|\, \bar r_j^{\,2}`, say: 'For half the squared error and all rows this is exact. Any rate between 0 and 2 lowers the training loss, unless every leaf already has the mean 0. A rate of 1 lowers it the most in one round, a smaller one leaves something for the next trees to do with other cuts.' },
  ],
  flow: {
    tex: t`\frac{dF(x_i)}{dt} = -\frac{\partial L(y_i, F)}{\partial F} \;\Longrightarrow\; F(t) = y_i + (F_0 - y_i)\, e^{-t} \quad \text{for } L = \tfrac12 (y_i - F)^2`,
    say: 'This is gradient flow, but in the space of functions: the score of every row slides down its own loss. For squared errors it can be solved, and each error dies away like an exponential. One round of boosting is one Euler step of length ν, with the slope replaced by the closest tree. If the tree could hit every slope, m rounds would leave the factor (1 − ν)ᵐ where the flow leaves exp(−νm). With ν = 0.1 and 40 rounds that is 0.0148 against 0.0183. For classes each leaf takes a step of Newton, which is always longer than the slope, so there the trees run ahead of the flow. The flow ends at the training values themselves, noise included, so the useful moment lies before the end. That is why the number of rounds is a setting of its own and not just a question of patience.',
    signs: [['t', 'time of the flow, the rate times the number of rounds'], ['F_0', 'the start, equal for all rows'], ['y_i', 'the true value of row i']],
    view: 'flow',
  },
  ways: {
    all: { say: 'Each tree sees all rows that are not held out, and tries every place between two neighbouring values as a cut.', good: 'Nothing is left to chance, and no cut is missed.', bad: 'Every tree looks at the same rows, so the trees are much alike. It is also the slowest way.' },
    sample: { say: 'Each round draws half of the rows anew and grows its tree on them only. This is stochastic gradient boosting.', good: 'On the penguins the log loss on new rows was 0.086, against 0.112 with all rows, as a mean of 100 splits.', bad: 'With few rows the draw can be too small: with a fifth of the rows in place of half, R² on the set Curve falls from 0.87 to 0.83.' },
    bins: { say: 'Before the first tree each column is cut into at most 64 pieces with about the same number of rows. Only the borders between pieces are tried as cuts.', good: 'On 100,000 rows with 8 columns 20 rounds needed about a quarter of the time that every cut takes.', bad: 'On small tables the cuts are a little coarse, though on the set Curve this cost next to nothing: R² 0.870 in place of 0.876.' },
  },
  cost: { train: t`O(M K \, n d \, D)`, predict: 'O(M K D)', memory: 'O(nd)', say: 'M rounds grow one tree for each of K scores, and each level of a tree of depth D looks at n rows in d columns. The rounds must wait for each other, only the work inside a round can be shared out.' },
  good: [
    'Very good on tables with columns of different kinds. On the penguins it was right on 97.1 % of new rows, as a mean of 100 splits.',
    'Any loss with a derivative will do. On the set Line with outliers the absolute error raised R² on new rows from 0.19 to 0.37.',
    'Columns need no scaling, because a question only looks at the order of the values.',
    'The number of rounds can be chosen after the training, by looking at one curve.',
  ],
  bad: [
    'It learns the noise if it runs too long. With rate 1 and 300 rounds the held-out loss on the set Curve ends at 0.159, while its best round had 0.133.',
    'It cannot go beyond what it has seen: to the right of the last row the curve stays flat.',
    'The trees have to wait for each other, so more processors help less than in a random forest.',
    'A hundred trees cannot be read like one tree.',
  ],
  mistakes: [
    'Choosing the number of rounds by the training loss. It nearly always wants more.',
    'Changing the learning rate and keeping the number of rounds. In the first run on this page the best round is 11 with rate 0.3 and 40 with rate 0.1.',
    'Growing deep trees out of habit. Single questions reach R² 0.81 on the set Curve, depth 3 and depth 6 both reach 0.88.',
    'Keeping squared errors when a few values are far off. Their errors stay the largest, and tree after tree works on them alone.',
    'Reporting the held-out loss of the best round as the quality of the model. It was chosen for being low. Judge on rows that had no say in it.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.uniform(-3, 3, size=(200, 2))
y = np.sin(2 * X[:, 0]) + 0.5 * X[:, 1] + rng.normal(scale=0.2, size=200)
rounds, rate, depth, least = 80, 0.1, 3, 5

def grow(X, r, depth):
    """A regression tree on the errors r: the cut that lowers their squared error the most."""
    best, n = None, len(r)
    if depth > 0:
        for j in range(X.shape[1]):
            order = np.argsort(X[:, j], kind='stable')
            x, s = X[order, j], r[order].cumsum()[:-1]
            k = np.arange(1, n)
            gain = s ** 2 / k + (r.sum() - s) ** 2 / (n - k) - r.sum() ** 2 / n
            gain[(x[1:] == x[:-1]) | (k < least) | (n - k < least)] = -np.inf
            if len(gain) and gain.max() > (best[0] if best else 1e-12):
                i = gain.argmax()
                best = (gain[i], j, (x[i] + x[i + 1]) / 2)
    if best is None:
        return r.mean()                                  # a leaf answers with the mean error
    _, j, t = best
    left = X[:, j] <= t
    return j, t, grow(X[left], r[left], depth - 1), grow(X[~left], r[~left], depth - 1)

def ask(tree, x):
    while isinstance(tree, tuple):
        j, t, low, high = tree
        tree = low if x[j] <= t else high
    return tree

F = np.full(len(y), y.mean())                            # F0: the best single number
for m in range(rounds):
    r = y - F                                            # minus the derivative of (y - F)^2 / 2
    tree = grow(X, r, depth)
    F += rate * np.array([ask(tree, x) for x in X])      # a short step along the tree

answer = F
print('mean squared error:', ((y - F) ** 2).mean())`,
    library: `import numpy as np
from sklearn.ensemble import GradientBoostingRegressor

rng = np.random.default_rng(0)
X = rng.uniform(-3, 3, size=(200, 2))
y = np.sin(2 * X[:, 0]) + 0.5 * X[:, 1] + rng.normal(scale=0.2, size=200)

model = GradientBoostingRegressor(n_estimators=80, learning_rate=0.1, max_depth=3, min_samples_leaf=5,
                                  criterion='squared_error', random_state=0)
model.fit(X, y)

answer = model.predict(X)
print('mean squared error:', ((y - answer) ** 2).mean())`,
    way: 'all',
    params: { rounds: 80, rate: 0.1, depth: 3, leaf: 5, loss: 'squares', hold: 0, best: false },
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['curve', 'line-outliers', 'penguins', 'moons', 'auto-mpg', 'concrete', 'line-large'], set: 'curve', way: 'all', views: ['plane', 'plane:tree', 'series', 'flow', 'tree', 'series:compare', 'values'], params: {} },
  large: { server: 'line-large', gpu: null },
  related: ['second-order-boosting', 'adaboost', 'regression-tree', 'random-forest', 'gradient-descent', 'early-stopping'],
  sources: [
    { title: 'J. Friedman: Greedy function approximation, a gradient boosting machine (2001)', url: 'https://doi.org/10.1214/aos/1013203451' },
    { title: 'J. Friedman: Stochastic gradient boosting (2002)', url: 'https://doi.org/10.1016/S0167-9473(01)00065-2' },
    { title: 'T. Zhang, B. Yu: Boosting with early stopping, convergence and consistency (2005)', url: 'https://arxiv.org/abs/math/0508276' },
    { title: 'scikit-learn: Gradient-boosted trees', url: 'https://scikit-learn.org/stable/modules/ensemble.html#gradient-boosted-trees' },
  ],
};
