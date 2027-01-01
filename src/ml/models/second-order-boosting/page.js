const t = String.raw;

export default {
  slug: 'second-order-boosting',
  title: 'Second-order boosting',
  also: ['Newton boosting', 'Regularised gradient boosting', 'Histogram gradient boosting', 'The method of XGBoost and LightGBM'],
  family: 'trees',
  level: 3,
  about: 'Boosting that also measures how fast each slope changes, and makes every leaf pay for itself.',
  idea: [
    'As in gradient boosting, small trees are added one after another, and each works on what the sum still gets wrong. But every row now brings two numbers: in which direction its score should go, and how quickly that advice runs out. The first is the slope of its loss, the second is the curvature.',
    'With both numbers the loss can be replaced by a parabola, and for a parabola the best answer of a leaf can be written down at once. The same formula says what a cut is worth before it is made.',
    'Two prices hold the trees back. One pulls the answer of every leaf towards zero, leaves with few rows the most. The other is a fee for each new leaf, and a cut that gains less is not made.',
    'To be quick on large tables, each column is first cut into bins. Then only sums per bin are needed, and a few dozen borders are tried in place of every single value.',
  ],
  phases: [
    { id: 'start', title: 'One number for all', say: 'All rows start with the same score: the mean for numbers, the logarithms of the shares for classes.', eq: ['start', 'goal'] },
    { id: 'slopes', title: 'Slope and curvature', say: 'Each row gives the first and the second derivative of its loss. A row the model is sure about has a curvature near 0 and counts little in what follows.', eq: ['taylor', 'rows'] },
    { id: 'bins', title: 'Add up the bins', say: 'The slopes and the curvatures of all rows are added up bin by bin. For the sister of a finished node this is not even needed: parent minus one child gives the other.', eq: ['histogram', 'sister'], ways: ['bins', 'leafwise'] },
    { id: 'cut', title: 'Worth of a cut', say: 'For each border the sums on both sides give the gain. The best one is taken if it is worth more than its price and both sides hold enough curvature.', eq: ['gain'] },
    { id: 'leaf', title: 'Answer of a leaf', say: 'The sum of slopes divided by the sum of curvatures plus λ, with the sign turned round. It is the lowest point of the parabola that stands in for the loss.', eq: ['leaf', 'score'] },
    { id: 'step', title: 'Add a part of it', say: 'The tree is added with the learning rate in front. Scores, slopes and curvatures are taken anew.', eq: ['update'] },
    { id: 'compare', title: 'Other values of λ', say: 'The same rounds run again with other values of λ. A large one makes every tree timid, so more rounds are needed.', eq: ['leaf'] },
    { id: 'done', title: 'Keep the best', say: 'The rows that were held out choose the number of trees. What was grown after the best round is dropped.', eq: ['best'] },
  ],
  math: [
    { id: 'goal', title: 'What is made small', tex: t`J = \sum_{i=1}^{n} L\big(y_i, F(x_i)\big) + \sum_{m} \Omega(h_m), \qquad \Omega(h) = \gamma T + \frac{\lambda}{2} \sum_{j=1}^{T} w_j^2`, say: 'The loss of all rows, plus a price for every tree. Gradient boosting has no such price, it only limits the size of the trees.', signs: [['F(x_i)', 'score of row i, the sum of all trees so far'], ['L', 'loss of one row'], [t`\Omega`, 'price of a tree'], ['T', 'number of its leaves'], ['w_j', 'answer of leaf j'], [t`\gamma`, 'price of one leaf'], [t`\lambda`, 'pull of every answer towards zero']] },
    { id: 'start', title: 'The start', tex: t`F_0 = \arg\min_{c} \sum_{i=1}^{n} L(y_i, c)`, say: 'The best score when no column may be looked at. It carries no price.', signs: [['F_0', 'first score of every row']] },
    { id: 'taylor', title: 'Slope and curvature of a row', tex: t`g_i = \frac{\partial L(y_i, F)}{\partial F}, \qquad h_i = \frac{\partial^2 L(y_i, F)}{\partial F^2}, \qquad L(y_i, F + w) \approx L(y_i, F) + g_i w + \tfrac12 h_i w^2`, say: 'Near the present score every smooth loss looks like a parabola. It touches the loss with the same height, the same slope and the same bend.', signs: [['g_i', 'slope of the loss of row i'], ['h_i', 'its curvature'], ['w', 'a small change of the score']] },
    { id: 'rows', title: 'The two numbers for two kinds of target', tex: t`\text{number: } g_i = F_i - y_i,\; h_i = 1 \qquad \text{class } k\text{: } g_i = p_{ik} - [y_i = k],\; h_i = p_{ik}(1 - p_{ik})`, say: 'For numbers the curvature is always 1, so H counts the rows. For classes it is largest, a quarter, where the model is undecided.', signs: [['p_{ik}', 'probability of class k for row i'], ['[y_i = k]', '1 when row i has class k, else 0']] },
    { id: 'histogram', title: 'Sums per bin', tex: t`G_b = \sum_{i:\, x_{ij} \in b} g_i, \quad H_b = \sum_{i:\, x_{ij} \in b} h_i`, say: 'One pass over the rows fills the B bins. After that only the bins are looked at, no matter how many rows there are.', signs: [['G_b', 'sum of the slopes in bin b'], ['H_b', 'sum of the curvatures in bin b'], ['b', 'a bin: one piece of a column'], ['B', 'number of bins']] },
    { id: 'sister', title: 'Sums for a border and for the sister node', tex: t`G_L = \sum_{b \le s} G_b, \qquad G_b^{\text{sister}} = G_b^{\text{parent}} - G_b^{\text{child}}`, say: 'Running once through the bins gives the left side of every border. And of two children only the smaller one has to be counted, the other is what remains of the parent.', signs: [['s', 'the border that is tried'], ['G_L', 'sum of the slopes left of the border']] },
    { id: 'gain', title: 'What a cut is worth', tex: t`\text{gain} = \frac12 \left[ \frac{G_L^2}{H_L + \lambda} + \frac{G_R^2}{H_R + \lambda} - \frac{G^2}{H + \lambda} \right] - \gamma`, say: 'How much the parabolas of the two sides reach deeper than the one of the whole node, minus the price of one more leaf. Of two equal gains the first column is taken.', signs: [['G', 'sum of the slopes in the node'], ['H', 'sum of its curvatures'], ['G_L, H_L', 'the same on the left side'], ['G_R, H_R', 'the same on the right side'], [t`\text{gain}`, 'by how much the cut lowers what is made small']] },
    { id: 'leaf', title: 'The answer of a leaf', tex: t`w_j^* = -\frac{G_j}{H_j + \lambda}`, say: 'With λ = 0 and numbers this is the mean error. The larger λ is against H, the closer the answer stays to zero.', signs: [['G_j', 'sum of the slopes in leaf j'], ['H_j', 'sum of its curvatures'], ['w_j^*', 'the best answer of leaf j']] },
    { id: 'score', title: 'How good a finished tree is', tex: t`\tilde J(\text{tree}) = -\frac12 \sum_{j=1}^{T} \frac{G_j^2}{H_j + \lambda} + \gamma T`, say: 'One number for the shape of a tree. The lower, the better.', signs: [[t`\tilde J`, 'the parabolas of all leaves together, at their lowest points']] },
    { id: 'update', title: 'The step', tex: t`F_m(x) = F_{m-1}(x) + \nu\, h_m(x)`, say: 'The learning rate leaves work for the trees to come.', signs: [[t`\nu`, 'learning rate, also called shrinkage'], ['m', 'number of the round'], ['h_m', 'the tree of round m, not to be mixed up with the curvature h of a row']] },
    { id: 'best', title: 'How many rounds', tex: t`M^* = \arg\min_{M} \sum_{i \in \text{held out}} L\big(y_i, F_M(x_i)\big)`, say: 'Chosen on rows that no tree has seen.', signs: [['M^*', 'the round that is kept']] },
  ],
  derive: [
    { tex: t`J_m(h) = \sum_i L\big(y_i, F_{m-1}(x_i) + h(x_i)\big) + \gamma T + \frac{\lambda}{2} \sum_j w_j^2`, say: 'Round m looks for the tree h that lowers this the most. Everything grown before is fixed.' },
    { tex: t`J_m(h) \approx \sum_i \Big[ L_i + \frac{\partial L_i}{\partial F} h(x_i) + \frac12 \frac{\partial^2 L_i}{\partial F^2} h(x_i)^2 \Big] + \gamma T + \frac{\lambda}{2} \sum_j w_j^2`, say: 'Taylor to second order around the present scores. The first term is a fixed number and can be left out.' },
    { tex: t`h(x_i) = w_j \;\; (i \in R_j) \;\Longrightarrow\; \tilde J = \sum_{j=1}^{T} \Big[ G_j w_j + \tfrac12 (H_j + \lambda) w_j^2 \Big] + \gamma T`, say: 'A tree gives the same answer to all rows R of a leaf, so the sum over rows becomes a sum over leaves. Each leaf has a parabola of its own, and none needs to know of the others.' },
    { tex: t`\frac{\partial \tilde J}{\partial w_j} = G_j + (H_j + \lambda) w_j = 0 \;\Longrightarrow\; w_j^* = -\frac{G_j}{H_j + \lambda}`, say: 'The second derivative is H + λ. It is above zero as soon as a row has some curvature or λ is above zero, so this is the lowest point.' },
    { tex: t`G_j w_j^* + \tfrac12 (H_j + \lambda) {w_j^*}^2 = -\frac{G_j^2}{H_j + \lambda} + \frac12 \frac{G_j^2}{H_j + \lambda} = -\frac12 \frac{G_j^2}{H_j + \lambda}`, say: 'Put the best answer back in. This is the depth of the parabola of one leaf.' },
    { tex: t`\underbrace{-\frac12 \frac{G^2}{H + \lambda} + \gamma}_{\text{one leaf}} \;-\; \underbrace{\Big( -\frac12 \frac{G_L^2}{H_L + \lambda} - \frac12 \frac{G_R^2}{H_R + \lambda} + 2\gamma \Big)}_{\text{two leaves}} = \text{gain}`, say: 'The gain of a cut is the value before it minus the value after it. One more leaf costs γ once.' },
    { tex: t`L = \tfrac12 (F - y)^2:\; h = 1,\; \lambda = 0 \;\Rightarrow\; \text{gain} = \frac12 \Big[ \frac{G_L^2}{n_L} + \frac{G_R^2}{n_R} - \frac{G^2}{n} \Big] = \frac12 \frac{n_L n_R}{n} \big( \bar r_L - \bar r_R \big)^2`, say: 'For squared errors without prices this is half of what a regression tree gains in squared error. So the method contains plain gradient boosting as a special case.' },
    { tex: t`\frac{\partial}{\partial F} \log\big(1 + e^{F}\big) = p, \qquad \frac{\partial p}{\partial F} = \frac{e^F}{(1 + e^F)^2} = p(1 - p)`, say: 'For two classes the loss is log(1 + e^F) − yF. Its slope is p − y, and the slope of that is the curvature.' },
  ],
  flow: {
    tex: t`\frac{dw}{dt} = -\frac{\Phi'(w)}{\Phi''(w)} \;\Longrightarrow\; \frac{d}{dt} \Phi'(w(t)) = -\Phi'(w(t)) \;\Longrightarrow\; \Phi'(w(t)) = \Phi'(w_0)\, e^{-t}`,
    say: 'Let Φ be the loss of a leaf with its price, as a function of its answer w. Gradient flow would follow minus the slope. Here the slope is divided by the curvature, and this is the continuous form of Newton\'s method. Its solution is simple: whatever the loss looks like, the slope dies away as exp(−t). One Euler step of length 1 is the full Newton step to −G / (H + λ), and a rate ν is a step of length ν. The next tree begins again with the answer 0 and new slopes, and it has forgotten the price paid before. So over many rounds λ does not hold the sum back, it only slows it down: with squared errors, what is missing in a leaf shrinks like exp(−tH / (H + λ)). For a single row of two classes and λ = 0 the slope is the missing probability. Under this flow it shrinks by the same factor in every unit of time, while under gradient flow it ends up falling only like 1 / t, because the slope gets small together with the curvature. The price of dividing by a small curvature is a large step, and this is what λ and the least curvature of a leaf guard against.',
    signs: [[t`\Phi(w)`, 'loss of the rows of a leaf plus λw²/2'], ['w_0', 'the answer at the start, which is 0'], ['t', 'time of the flow. Over many rounds it is the rate times their number']],
    view: 'flow',
  },
  ways: {
    bins: { say: 'Each column is cut into at most 32 pieces with about the same number of rows, before the first tree. Every node then adds up slopes and curvatures per piece.', good: 'On 100,000 rows with 8 columns 20 rounds needed about a fifth of the time that every cut takes.', bad: 'A border inside a piece can never be found. On the set Strength of concrete R² on new rows is 0.895 in place of 0.909, as a mean of 100 splits.' },
    exact: { say: 'All values of each column are sorted once, and each place between two neighbours is tried.', good: 'Finds the best cut there is, which matters on small tables.', bad: 'In each column of each node it tries up to as many cuts as there are rows, in place of 31.' },
    leafwise: { say: 'Not level after level: the tree is always cut at the leaf with the greatest gain, until it has the chosen number of leaves. Bins are used here too.', good: 'With 8 leaves it reached R² 0.906 on the set Strength of concrete, level by level with the same bins 0.895.', bad: 'It can grow one long branch for a handful of rows, which fits noise on small tables. Keep the number of leaves low there.' },
  },
  cost: { train: t`O(ndB_0 + M K D (nd + 2^D d B))`, predict: 'O(M K D)', memory: 'O(nd + 2^D d B)', say: 'Making the bins costs one pass with some sorting. Then each of the D levels of a tree adds up n rows in d columns and looks through B bins of each node. With bins a value needs one byte in place of eight.' },
  good: [
    'Very good on tables, and quick: with bins, the number of cuts to try no longer grows with the number of rows.',
    'Every loss with a first and a second derivative fits in, and the formulas for gain and leaf stay the same.',
    'Three brakes that can be read: λ for the size of the answers, γ for the number of leaves, and the least curvature for leaves with too little to say.',
    'On the two moons with one label in twenty turned wrong it still found 99.2 % of the true ones, as a mean of 100 tries.',
  ],
  bad: [
    'Many settings that depend on each other. Rate, rounds, depth and λ have to be tried together.',
    'Cuts are chosen one at a time. In the set Four corners the first cut gains almost nothing, and with a price of γ = 1 many trees end before the useful second one: 89.3 % right in place of 97.5 %.',
    'Outside the range of the training rows it goes on with the last value it has seen.',
    'Losses without curvature, like the absolute error, need a detour, because H would be 0.',
  ],
  mistakes: [
    'Reading the least curvature as a number of rows. For classes a sure row counts almost nothing, an undecided one at most a quarter.',
    'Setting λ to 0 and the least curvature as low as it goes, with classes. On the two moons the training loss then reaches 0.0000 after 200 rounds, and the held-out loss ends at 0.10 as a mean of 200 splits. With the usual settings it is 0.06.',
    'Raising λ and keeping the number of rounds. In the first run on this page all 60 rounds are too few for λ = 100: the held-out loss ends at 0.23 in place of 0.03.',
    'Comparing the gains of two programs without looking up whether they carry the factor one half and where γ is taken off.',
    'Taking the best round of the held-out rows as an honest test. It needs a third set of rows.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(240, 2))
y = np.digitize((X ** 2).sum(axis=1), [0.9, 2.2])        # three rings: classes 0, 1, 2
K, rounds, rate, depth, lam, child = 3, 40, 0.3, 3, 1.0, 0.001

def grow(X, g, h, rows, depth, out):
    """Cuts where the gain is greatest and writes -G / (H + lambda) for every row of a leaf."""
    G, H = g[rows].sum(), h[rows].sum()
    best = (1e-12,)
    if depth > 0 and len(rows) > 1:
        for j in range(X.shape[1]):
            order = rows[np.argsort(X[rows, j], kind='stable')]
            x = X[order, j]
            GL, HL = g[order].cumsum()[:-1], h[order].cumsum()[:-1]
            gain = (GL ** 2 / (HL + lam) + (G - GL) ** 2 / (H - HL + lam) - G ** 2 / (H + lam)) / 2
            gain[(x[1:] == x[:-1]) | (HL < child) | (H - HL < child)] = -np.inf
            if gain.max() > best[0]:
                i = gain.argmax()
                best = (gain[i], j, (x[i] + x[i + 1]) / 2)
    if len(best) == 1:
        out[rows] = -G / (H + lam)
        return
    _, j, t = best
    left = X[rows, j] <= t
    grow(X, g, h, rows[left], depth - 1, out)
    grow(X, g, h, rows[~left], depth - 1, out)

def shares(F):
    P = np.exp(F - F.max(axis=1, keepdims=True))
    return P / P.sum(axis=1, keepdims=True)

Y = np.eye(K)[y]
F = np.tile(np.log(Y.mean(axis=0)), (len(y), 1))         # the shares of the classes, as logarithms
for m in range(rounds):
    P = shares(F)
    for k in range(K):                                   # one tree for each class
        g, h = P[:, k] - Y[:, k], P[:, k] * (1 - P[:, k])
        step = np.zeros(len(y))
        grow(X, g, h, np.arange(len(y)), depth, step)
        F[:, k] += rate * step

answer = F.argmax(axis=1)
print('log loss:', -np.log(shares(F)[np.arange(len(y)), y]).mean())`,
    library: `import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier

rng = np.random.default_rng(0)
X = rng.normal(size=(240, 2))
y = np.digitize((X ** 2).sum(axis=1), [0.9, 2.2])

# 240 rows need no more than 255 bins, so every cut can be found and the histogram loses nothing
model = HistGradientBoostingClassifier(max_iter=40, learning_rate=0.3, max_depth=3, max_leaf_nodes=None,
                                       min_samples_leaf=1, l2_regularization=1.0, early_stopping=False)
model.fit(X, y)

answer = model.predict(X)
P = model.predict_proba(X)
print('log loss:', -np.log(P[np.arange(len(y)), y]).mean())`,
    way: 'exact',
    params: { rounds: 40, rate: 0.3, depth: 3, lambda: 1, gamma: 0, child: 0.001, hold: 0, best: false },
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['moons', 'penguins', 'xor', 'spirals', 'curve', 'concrete', 'breast-cancer', 'moons-large'], set: 'moons', way: 'bins', views: ['plane', 'plane:tree', 'series:gain', 'series:leaf', 'bars:bins', 'series', 'tree', 'flow', 'series:compare', 'values'], params: {} },
  large: { server: 'moons-large', gpu: null },
  related: ['gradient-boosting', 'adaboost', 'newton-and-lbfgs', 'random-forest', 'regularisation'],
  sources: [
    { title: 'T. Chen, C. Guestrin: XGBoost, a scalable tree boosting system (2016)', url: 'https://arxiv.org/abs/1603.02754' },
    { title: 'G. Ke and others: LightGBM, a highly efficient gradient boosting decision tree (2017)', url: 'https://papers.nips.cc/paper/2017/hash/6449f44a102fde848669bdd9eb6b76fa-Abstract.html' },
    { title: 'LightGBM: Features, histograms and growth leaf by leaf', url: 'https://lightgbm.readthedocs.io/en/stable/Features.html' },
    { title: 'XGBoost: Introduction to boosted trees', url: 'https://xgboost.readthedocs.io/en/stable/tutorials/model.html' },
    { title: 'scikit-learn: Histogram-based gradient boosting', url: 'https://scikit-learn.org/stable/modules/ensemble.html#histogram-based-gradient-boosting' },
  ],
};
