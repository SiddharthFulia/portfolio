const t = String.raw;

export default {
  slug: 'decision-tree',
  title: 'Decision tree',
  also: ['Classification tree', 'CART'],
  family: 'trees',
  level: 1,
  about: 'Asks one yes or no question after the other about single columns, until only one class is left.',
  idea: [
    'Think of the game of twenty questions. Is the flipper longer than 207 mm? Is the bill longer than 44 mm? After a few answers you know which penguin it is. A decision tree finds such questions by itself, from rows whose class is known.',
    'Each question looks at one column and cuts it at one value. Rows at or below the value go left, the others go right. The tree tries every cut of every column and keeps the one after which the two groups are most of one kind.',
    'Then it does the same inside each group, again and again. A group that is not cut any more is a leaf, and a leaf answers with the class that is most frequent in it.',
  ],
  phases: [
    { id: 'start', title: 'All rows together', say: 'The tree is one node that holds every row. The mixture of classes in it gives the first impurity.', eq: ['gini', 'entropy'] },
    { id: 'pick', title: 'Choose a leaf', say: 'Among all leaves that can still be cut, the one comes next whose best cut helps the whole tree most.', eq: ['pick'], ways: ['best'] },
    { id: 'try', title: 'Try every cut', say: 'The rows of the node stand in the order of one column. A cut moves from value to value, and after each move the gain is worked out. The curve shows all of them, its top is the best cut of this column.', eq: ['gain'] },
    { id: 'cut', title: 'Cut', say: 'The best cut of all columns divides the node. The plane gets one more border, the tree gets two more nodes.', eq: ['split'] },
    { id: 'leaf', title: 'Make a leaf', say: 'A node stays whole when all its rows are of one class, or when a limit is reached. It answers with its largest class.', eq: ['leaf'] },
    { id: 'test', title: 'Weigh and test', say: 'Each branch is weighed: how much impurity does it take away for each leaf it adds? Then five trees are grown, each without a fifth of the rows, and that fifth shows which strength of pruning is best.', eq: ['alpha', 'test'], ways: ['prune'] },
    { id: 'prune', title: 'Cut branches off', say: 'The branch that brings least for its leaves becomes a leaf itself, then the next one, up to the chosen strength.', eq: ['alpha'], ways: ['prune'] },
    { id: 'walk', title: 'One row asks its way', say: 'A row starts at the top, answers each question, and takes the class of the leaf where it ends.', eq: ['leaf'] },
    { id: 'done', title: 'Finished', say: 'The bars show which columns brought the gain.', eq: ['cost'] },
  ],
  math: [
    { id: 'gini', title: 'Gini impurity', tex: t`I(t) = 1 - \sum_{k=1}^{K} p_k^2, \qquad p_k = \frac{n_{tk}}{n_t}`, say: 'The chance to be wrong when a row of the node is given a class drawn at random from the same node. It is 0 when all rows are of one class.', signs: [['I', 'impurity of a node'], ['p_k', 'share of class k in the node'], ['n_t', 'rows in node t'], ['n_{tk}', 'those of them that are of class k'], ['K', 'number of classes']] },
    { id: 'entropy', title: 'Entropy', tex: t`I(t) = -\sum_{k=1}^{K} p_k \log_2 p_k`, say: 'The other common measure: how many bits it takes on average to say the class of a row of this node. An empty class counts 0.', signs: [['I', 'impurity of a node, here in bits'], ['p_k', 'share of class k in the node'], ['n_t', 'rows in node t']] },
    { id: 'gain', title: 'Gain of a cut', tex: t`\Delta(j, s) = I(t) - \frac{n_L}{n_t}\, I(t_L) - \frac{n_R}{n_t}\, I(t_R)`, say: 'Impurity before the cut minus the mean impurity after it. Each side counts by its rows.', signs: [[t`\Delta`, 'gain of the cut'], ['I', 'impurity of the node before the cut'], ['n_t', 'rows in the node'], ['n_L', 'rows that go left'], ['n_R', 'rows that go right']] },
    { id: 'split', title: 'The question', tex: t`(j, s) = \arg\max_{j', s'} \Delta(j', s'), \quad n_L = \#\{ x_{ij} \le s \}, \; n_R = n_t - n_L`, say: 'Rows at or below s go left, the others right. The cut lies half way between two neighbouring values. Of two equal gains the first column is taken, and in it the lowest cut.', signs: [['j', 'the column that is asked'], ['s', 'the value at which it is cut'], ['x_{ij}', 'value of column j in row i'], ['n_L', 'rows that went left'], ['n_R', 'rows that went right'], ['n_t', 'rows in the node']] },
    { id: 'pick', title: 'Which leaf comes next', tex: t`t^* = \arg\max_{1 \le t \le |T|} \Delta_t, \qquad \Delta_t = \frac{n_t}{n} \max_{j, s} \Delta(j, s)`, say: 'The gain inside a leaf is multiplied by the share of all rows that the leaf holds. So a small leaf has to gain much to come first.', signs: [[t`\Delta_t`, 'what the whole tree gains when leaf t is cut'], ['n', 'all rows'], ['|T|', 'leaves so far']] },
    { id: 'leaf', title: 'What a leaf says', tex: t`c_t = \arg\max_k\, p_k, \qquad P(y = k \mid x \in t) = p_k`, say: 'The shares in the leaf are also its probabilities. A leaf with a single row is always 100 % sure, which says little.', signs: [['c_t', 'the class that leaf t answers'], ['p_k', 'share of class k in the leaf']] },
    { id: 'cost', title: 'Impurity of the whole tree', tex: t`R(T) = \sum_{t=1}^{|T|} \frac{n_t}{n}\, I(t)`, say: 'The mean over the leaves. Every cut lowers this number by the gain of its node, or leaves it as it is.', signs: [['R', 'impurity of the tree'], ['|T|', 'number of its leaves']] },
    { id: 'alpha', title: 'The price of a leaf', tex: t`R_\alpha(T) = R(T) + \alpha\, |T|, \qquad \alpha_t = \frac{R(t) - R(T_t)}{|T_t| - 1}`, say: 'Each leaf costs α. A branch is worth its leaves only while α is smaller than its own α. Pruning always takes the branch with the smallest one.', signs: [[t`\alpha`, 'price of one leaf'], [t`\alpha_t`, 'price at which the branch below t stops being worth it'], ['T_t', 'the branch below node t'], ['|T|', 'number of leaves']] },
    { id: 'test', title: 'Error on rows left out', tex: t`E(\alpha) = \frac{1}{5} \sum_{v=1}^{5} \frac{1}{|F_v|} \sum_{i \in F_v} \big[\, T_\alpha^{(-v)}(x_i) \ne y_i \big]`, say: 'Each part of the rows is judged by a tree that has not seen it. The bar around the curve is the standard error of the five results.', signs: [['E', 'share of wrong rows among those left out'], ['v', 'which fifth is left out'], ['F_v', 'its rows'], [t`T_\alpha^{(-v)}`, 'the tree grown without them, pruned at α'], [t`\alpha`, 'price of one leaf']] },
  ],
  derive: [
    { tex: t`p = \frac{n_L}{n_t}\, p_L + \frac{n_R}{n_t}\, p_R`, say: 'First why a cut can never make things worse. Before the cut the shares of the classes are the mean of the shares on both sides, weighted by rows. Nothing is lost, the rows are only sorted into two groups.' },
    { tex: t`\phi(\lambda u + (1 - \lambda) v) \;\ge\; \lambda\, \phi(u) + (1 - \lambda)\, \phi(v)`, say: 'An impurity is a function φ of the shares. It is chosen concave, like an arch: the value at a mean is at least the mean of the values. This is Jensen\'s inequality for two points.' },
    { tex: t`\Delta = \phi(p) - \frac{n_L}{n_t} \phi(p_L) - \frac{n_R}{n_t} \phi(p_R) \;\ge\; 0`, say: 'Put the shares in, with λ as the part that goes left. So no gain is negative, whatever the cut.' },
    { tex: t`\frac{\partial^2}{\partial p_k^2} \Big( 1 - \sum_l p_l^2 \Big) = -2, \qquad \frac{\partial^2}{\partial p_k^2} \Big( -\sum_l p_l \log_2 p_l \Big) = -\frac{1}{p_k \ln 2}`, say: 'Gini and entropy really are such arches: each term depends on one share only, and its second derivative is below 0. As they bend everywhere, the gain is 0 only when both sides have the same shares.' },
    { tex: t`\Delta_{\text{Gini}} = \frac{n_L n_R}{n_t^2} \sum_{k} \left( p_{Lk} - p_{Rk} \right)^2`, say: 'For Gini everything can be written out: put p from the first line into the squares and collect the terms. A cut is good when the two sides are different, and when both are large.' },
    { tex: t`\phi(p) = 1 - \max_k p_k`, say: 'Why not just count the wrong rows? That arch is made of straight pieces, and along a straight piece the gain is 0. Take 40 rows of each of two classes: the cuts 30:10 | 10:30 and 20:40 | 20:0 both leave 20 wrong rows, although the second one has a finished side. Gini falls from 0.5 to 0.375 in the first and to 0.333 in the second.' },
    { tex: t`n_{Lk} \leftarrow n_{Lk} + 1, \qquad n_{Rk} \leftarrow n_{Rk} - 1`, say: 'When the cut moves past one row in the sorted order, only two counts change. So all cuts of a column cost one walk over its rows, and the whole search is cheap enough to try everything.' },
    { tex: t`R(t) + \alpha \;\le\; R(T_t) + \alpha\, |T_t| \;\Longleftrightarrow\; \alpha \;\ge\; \frac{R(t) - R(T_t)}{|T_t| - 1}`, say: 'Now the pruning. The left side is the cost when node t becomes a leaf, the right side the cost of keeping its branch. Solve for α: this is the price at which both are equal.' },
    { tex: t`T_0 \supset T_1 \supset \dots \supset \{\text{root}\}, \qquad \alpha_1 < \alpha_2 < \dots`, say: 'Raise α slowly from 0 and take away each branch when its price is reached. This gives one chain of smaller and smaller trees, and for every α the best of all pruned trees is in the chain. Breiman and his colleagues proved it in 1984.' },
  ],
  flow: {
    say: 'There is no differential equation here, and no gradient either. Move a cut a little: as long as it passes no value of the column, no row changes sides and the gain stays exactly the same. At a value it jumps. So the derivative is 0 almost everywhere and says nothing about where to go. That is why a tree tries all cuts instead of following a slope. It also looks only one question ahead. To find the tree that needs the fewest questions on average is an NP-complete problem, so nobody knows a quick way to the best tree.',
  },
  ways: {
    level: { say: 'Every node is cut until its rows are of one class or the tree is as deep as you allow. On the penguins, 5 questions got 96.1 % of the held-out rows right, and no limit at all the same (mean of 200 random splits).', good: 'The limit has a clear meaning: no row is asked more questions than this.', bad: 'The leaves are spent evenly, also where there is little to gain.' },
    best: { say: 'The leaves are spent where they help most, so the tree can be deep on one side and short on the other. 8 leaves gave 95.4 % on the penguins.', good: 'You choose the size of the tree directly, and it is used well.', bad: 'Nothing says how many leaves are right. You have to try.' },
    prune: { say: 'First the tree grows until every leaf is pure, then the branches that were only learned by heart are taken away. On the penguins 12.5 leaves became 6.4 on average, and the share of right held-out rows fell only from 96.1 % to 95.1 %.', good: 'It finds its size by itself, and a cut that pays off only two questions later is not missed.', bad: 'Six trees are grown in place of one: on 100,000 rows about 2 seconds of work instead of 0.7.' },
  },
  cost: { train: t`O(n\, d \log n + n\, d \cdot \text{depth})`, predict: t`O(\text{depth})`, memory: t`O(n\, d)`, say: 'Each column is sorted once, then every level looks at each row once per column. Above 20,000 rows each column is put into 256 bins, and only the borders of the bins are tried: on 100,000 rows with 8 columns that took 0.7 seconds instead of 1.4, and both trees got 97.3 % of new rows right.' },
  good: [
    'You can read it. Every answer is a short list of questions with yes or no.',
    'The size of the numbers does not matter, only their order. Take the logarithm of every column of the wine data and the same rows end in the same leaves.',
    'It finds effects that need two columns together. On the set Four corners (XOR), 5 questions get 98.2 % of the held-out rows right.',
    'A prediction is a few comparisons, so it is very fast.',
  ],
  bad: [
    'Small changes in the rows change the tree. In 200 random parts of the wine data the first question was about proline 100 times, about the intensity of the colour 83 times, and about three other columns 17 times.',
    'Borders are steps along the axes. For a straight slanted border, 1,000 rows made a tree of 32 leaves that got 97.1 % of new rows right, as a mean of 100 tries.',
    'It looks one question ahead. On the same four corners the first cut lowers the Gini impurity by only 0.014, so it is almost a random one.',
    'The probabilities are rough: a leaf has few rows, and a pure leaf always says 100 %.',
  ],
  mistakes: [
    'Believing the score on the rows it learned from. A tree without a limit gets 100 % there on all four small sets we measured.',
    'Letting it grow in full on large, mixed data. With 100,000 rows of overlapping groups the full tree had about 1,470 leaves, the pruned one 245, and the pruned one was better on new rows (97.6 % against 97.3 %, as a mean of six splits).',
    'Worrying long about Gini or entropy. On the wine data they asked the same first question in only 51 of 200 parts, yet 93 % of the held-out rows got the same class from both.',
    'Reading the bars as the true weight of a column. When two columns say the same, one of them gets all the gain and the other looks useless.',
    'Trusting a column because it brought much gain. Many different values mean many cuts to choose from, and chance makes one of them look good. With classes drawn by lot, a column of random numbers got 94 % of the gain and a coin 6 %.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(300, 4)).round(3)
y = (X[:, 0] + X[:, 1] ** 2 > 0.8).astype(int) + (X[:, 2] > 1)
LEAF = 5                                     # rows that a leaf needs

def gini(count):
    return 1 - ((count / count.sum(-1, keepdims=True)) ** 2).sum(-1)

def best_cut(X, hot):
    n, best = len(X), (1e-12, None, None)
    for j in range(X.shape[1]):
        order = np.argsort(X[:, j])
        x, left = X[order, j], hot[order].cumsum(0)[:-1]      # classes left of every cut
        m, right = np.arange(1, n), hot.sum(0) - left
        gain = gini(hot.sum(0)) - (m * gini(left) + (n - m) * gini(right)) / n
        gain[(x[1:] == x[:-1]) | (m < LEAF) | (n - m < LEAF)] = -1
        k = gain.argmax()
        if gain[k] > best[0]:
            best = gain[k], j, (x[k] + x[k + 1]) / 2
    return best

def grow(X, hot, depth):
    _, j, s = best_cut(X, hot) if depth else (0, None, None)
    if j is None:
        return hot.mean(0)                   # a leaf: the shares of the classes
    left = X[:, j] <= s
    return j, s, grow(X[left], hot[left], depth - 1), grow(X[~left], hot[~left], depth - 1)

def ask(node, x):
    while isinstance(node, tuple):
        j, s, left, right = node
        node = left if x[j] <= s else right
    return node.argmax()

tree = grow(X, np.eye(3)[y], depth=3)
answer = np.array([ask(tree, x) for x in X])
print('first question: column', tree[0], 'at most', round(tree[1], 4))
print('right:', (answer == y).mean())`,
    library: `import numpy as np
from sklearn.tree import DecisionTreeClassifier, export_text

rng = np.random.default_rng(0)
X = rng.normal(size=(300, 4)).round(3)
y = (X[:, 0] + X[:, 1] ** 2 > 0.8).astype(int) + (X[:, 2] > 1)

model = DecisionTreeClassifier(max_depth=3, min_samples_leaf=5, random_state=0).fit(X, y)
print(export_text(model))

answer = model.predict(X)`,
    way: 'level',
    params: { measure: 'gini', depth: 3, leaf: 5, cuts: 'all' },
    same: 'exact',
  },
  stage: { sets: ['penguins', 'moons', 'xor', 'spirals', 'wine', 'breast-cancer'], set: 'penguins', way: 'level', show: [0, 2], views: ['plane', 'tree', 'series:gain', 'bars', 'series:path', 'values'], names: { values: { loss: 'Impurity', leaves: 'Leaves', wrong: 'Wrong rows' } }, params: {} },
  large: { server: 'mixture-large' },
  related: ['regression-tree', 'random-forest', 'gradient-boosting', 'adaboost', 'k-nearest-neighbours'],
  sources: [
    { title: 'L. Breiman, J. Friedman, R. Olshen, C. Stone: Classification and regression trees (1984)', url: 'https://doi.org/10.1201/9781315139470' },
    { title: 'T. Hastie, R. Tibshirani, J. Friedman: The elements of statistical learning, section 9.2', url: 'https://hastie.su.domains/ElemStatLearn/' },
    { title: 'L. Hyafil, R. Rivest: Constructing optimal binary decision trees is NP-complete (1976)', url: 'https://doi.org/10.1016/0020-0190(76)90095-8' },
    { title: 'C. Strobl, A. Boulesteix, A. Zeileis, T. Hothorn: Bias in random forest variable importance measures (2007)', url: 'https://doi.org/10.1186/1471-2105-8-25' },
    { title: 'scikit-learn: Decision trees', url: 'https://scikit-learn.org/stable/modules/tree.html' },
  ],
};
