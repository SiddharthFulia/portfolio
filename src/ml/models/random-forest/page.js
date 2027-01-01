const t = String.raw;

export default {
  slug: 'random-forest',
  title: 'Random forest',
  also: ['Bagged trees', 'Random decision forest', 'Extra trees'],
  family: 'trees',
  level: 2,
  about: 'Grows many different trees on random parts of the rows and columns, and lets them answer together.',
  idea: [
    'One decision tree is quick and easy to read, but it is moody: take away a few rows and it asks other questions. A random forest turns this into a strength. It grows a hundred trees that are all a little different, and takes the mean of their answers.',
    'The trees become different in two ways. Each one gets its own rows, drawn with replacement, so some rows come twice and about a third not at all. And each cut may look only at a few columns drawn by chance, so the strongest column does not lead every tree.',
    'Single trees make mistakes in different places, and the mean wipes most of them out. The rows that a tree has never seen are a free test: the forest knows how good it is without setting any rows aside.',
  ],
  phases: [
    { id: 'start', title: 'No trees yet', say: 'The starting point is the error of one fixed answer for all rows.', eq: ['forest'] },
    { id: 'draw', title: 'Draw the rows', say: 'As many rows as there are get drawn, and each is put back after its turn. Large points came several times. The marked ones never came, they are the test for this tree.', eq: ['draw'] },
    { id: 'columns', title: 'Draw the columns', say: 'Before each cut a few columns are drawn. Only they are tried, and the best cut among them is made.', eq: ['columns'], ways: ['forest', 'extra'] },
    { id: 'grow', title: 'Grow a tree', say: 'The tree grows until its leaves are pure or a limit is reached. It is not pruned: the mean of many trees takes care of the noise.', eq: ['tree'] },
    { id: 'vote', title: 'Answer together', say: 'The areas in the plane are the mean of all trees so far. Each row is judged only by the trees that have not seen it, which gives the out-of-bag error.', eq: ['oob'] },
    { id: 'weigh', title: 'Shuffle a column', say: 'The values of one column are mixed among the rows, so that they say nothing any more. The more the error rises, the more the forest relied on that column.', eq: ['weigh'] },
    { id: 'ask', title: 'Ask all trees', say: 'One row that the trees disagree about, and what each of them says.', eq: ['forest'] },
    { id: 'done', title: 'Finished', say: 'The out-of-bag error is the estimate for new rows.', eq: ['oob'] },
  ],
  math: [
    { id: 'forest', title: 'The answer of the forest', tex: t`F(x) = \frac{1}{B} \sum_{b=1}^{B} T_b(x), \qquad P_k(x) = \frac{1}{B} \sum_{b=1}^{B} p_{b,k}(x)`, say: 'For numbers the mean of the trees. For classes the mean of the shares in the leaves, and the class with the greatest mean is the answer. In the first paper each tree had one vote, the mean of the shares is a little finer.', signs: [['F', 'answer of the forest'], ['P_k', 'probability of class k'], ['B', 'number of trees'], ['T_b', 'tree b'], ['p_{b,k}', 'share of class k in the leaf of tree b where x ends']] },
    { id: 'draw', title: 'The rows of one tree', tex: t`S_b = (i_1, \dots, i_n), \quad i_r \sim \text{uniform}\{1, \dots, n\}, \qquad u_b = \frac{\#\{ i \notin S_b \}}{n} \approx \Big( 1 - \frac{1}{n} \Big)^{n} \approx 0.368`, say: 'This sample is called a bootstrap. A row that is drawn twice counts twice in every sum of the tree.', signs: [['S_b', 'the rows drawn for tree b'], ['n', 'number of rows, and of draws'], ['u_b', 'share of the rows that never came'], ['b', 'which tree']] },
    { id: 'columns', title: 'The cut with few columns', tex: t`M_t \subset \{1, \dots, d\}, \quad |M_t| = m, \qquad (j, s) = \arg\max_{j' \in M_t,\; s'} \Delta(j', s')`, say: 'The gain Δ is the one of a single tree, Gini or entropy for classes and the squared error for numbers. Only the choice is smaller, and it is drawn anew in every node. Of two equal gains the column that was drawn first wins.', signs: [['M_t', 'the columns drawn for node t'], ['m', 'how many are drawn'], ['d', 'number of columns'], [t`\Delta`, 'gain of a cut'], ['j', 'the column that wins'], ['s', 'the value where it is cut']] },
    { id: 'tree', title: 'The test of one tree', tex: t`e_b = \frac{1}{|O_b|} \sum_{i \in O_b} \ell\big( y_i,\, T_b(x_i) \big), \qquad O_b = \{ i \notin S_b \}`, say: 'Each tree is judged on the rows it never got. For classes the loss is 1 for a wrong answer and 0 for a right one, for numbers it is the squared error.', signs: [['e_b', 'error of tree b alone'], ['O_b', 'rows left out of tree b'], [t`\ell`, 'loss of one answer'], ['b', 'which tree']] },
    { id: 'oob', title: 'Out-of-bag error', tex: t`E = \frac{1}{n} \sum_{i=1}^{n} \ell\Big( y_i,\, \frac{1}{|B_i|} \sum_{b \in B_i} T_b(x_i) \Big), \qquad B_i = \{ b : i \notin S_b \}`, say: 'Every row asks only the trees that have not seen it, a little more than a third of them. So this is an honest error, though it is that of a smaller forest. With few trees it looks worse than the whole forest is.', signs: [['E', 'out-of-bag error'], ['B_i', 'the trees that have not seen row i'], ['B', 'trees so far'], [t`\ell`, 'loss of one answer']] },
    { id: 'weigh', title: 'What a column is worth', tex: t`V_j = E(\text{column } j \text{ shuffled}) - E`, say: 'Shuffling keeps the values of the column but cuts their tie to the answer. What the error rises is what the forest loses without that tie.', signs: [['V_j', 'worth of column j'], ['E', 'out-of-bag error'], ['j', 'the shuffled column']] },
    { id: 'spread', title: 'Why many trees help', tex: t`\operatorname{Var} F(x) = \rho\, \sigma^2 + \frac{1 - \rho}{B}\, \sigma^2`, say: 'The second part disappears with more trees, the first one stays. Only trees that are less alike make it smaller, and that is what the random columns are for.', signs: [[t`\sigma^2`, 'variance of the answer of one tree, over all possible training rows'], [t`\rho`, 'correlation between the answers of two trees'], ['B', 'number of trees']] },
  ],
  derive: [
    { tex: t`P(i \notin S_b) = \Big( 1 - \frac{1}{n} \Big)^{n} = \exp\!\Big( n \log\big( 1 - \tfrac{1}{n} \big) \Big) \;\longrightarrow\; e^{-1} \approx 0.368`, say: 'First the free test rows. One draw misses a given row with probability 1 minus 1/n, and there are n draws. For large n the logarithm is about minus 1/n, so about 37 % of the rows are left out.' },
    { tex: t`\operatorname{Var} F = \frac{1}{B^2} \sum_{b=1}^{B} \sum_{c=1}^{B} \operatorname{Cov}(T_b, T_c)`, say: 'Now the mean of the trees at one fixed point x. The variance of a sum is the sum of all covariances, and the factor 1/B comes out squared.' },
    { tex: t`\operatorname{Cov}(T_b, T_b) = \sigma^2, \qquad \operatorname{Cov}(T_b, T_c) = \rho\, \sigma^2 \quad (b \ne c)`, say: 'All trees are made by the same recipe, so each has the same variance and each pair the same correlation. There are B terms of the first kind and B(B − 1) of the second.' },
    { tex: t`\operatorname{Var} F = \frac{1}{B^2} \big( B \sigma^2 + B (B - 1)\, \rho\, \sigma^2 \big) = \rho\, \sigma^2 + \frac{1 - \rho}{B}\, \sigma^2`, say: 'Count them and sort by B. If the trees had nothing in common the variance would fall to 0 like 1/B. If they were all the same, nothing would be gained.' },
    { tex: t`\begin{array}{l|ccc} & \sigma^2 & \rho & \operatorname{Var} F \\ \hline \text{all columns} & 4.71 & 0.104 & 0.58 \\ \text{a third of them} & 8.64 & 0.032 & 0.45 \\ \text{random cuts} & 10.4 & 0.013 & 0.33 \end{array}`, say: 'Measured with 50 trees on 100 samples of 400 rows from the set Ten columns, large. The formula gives 0.57, 0.44 and 0.34. So the random columns make each tree worse, and the forest better.' },
    { tex: t`\operatorname{E} F = \frac{1}{B} \sum_{b} \operatorname{E}\, T_b = \operatorname{E}\, T_1`, say: 'The mean answer does not change. So a forest is, on average, as far off as one of its trees. That is why the trees are grown deep: deep trees are right on average, and only their swinging has to be calmed.' },
    { tex: t`F_B(x) = \frac{1}{B} \sum_{b=1}^{B} T(x; \Theta_b) \;\longrightarrow\; \operatorname{E}_\Theta\, T(x; \Theta) \qquad (B \to \infty)`, say: 'Θ is all the chance in one tree. By the law of large numbers the forest settles down to a fixed answer. So more trees do not overfit, they only cost time.' },
    { tex: t`p_k = \frac{\sum_i w_i\, [\, y_i = k \,]}{\sum_i w_i}, \qquad w_i = \#\{ r : i_r = i \}`, say: 'In practice no row is copied. Each row gets a weight that says how often it was drawn, and the shares in a node are made with these weights. Everything known about one tree holds as before, also that no gain is below 0.' },
  ],
  flow: {
    say: 'There is no differential equation. The trees don\'t learn from one another, nothing moves from step to step, and no tree follows a gradient. They could all be grown at the same time on a hundred computers. What the curve shows is an average that settles down: the distance to its final value shrinks like one divided by the square root of the number of trees, so four times as many trees halve it. In boosting it is different, there each tree corrects those before it, and that is a descent.',
  },
  ways: {
    forest: { say: 'The usual recipe. On the wine data the forest got 98.2 % of the held-out rows right, one tree alone 90.7% (mean of 200 random splits). On the handwritten digits it was 97.7 % against 85.0% (mean of 20).', good: 'Good answers without any tuning, and less work than bagging, because few columns are tried.', bad: 'With only a few columns that matter among many, most cuts see none of them.' },
    bagging: { say: 'Every cut may look at all columns. The trees then begin with the same strong column and are more alike: 96.6 % on the wine data, 94.6 % on the digits.', good: 'The better choice when there are few columns. On the Swiss roll with its three columns it explains 98.3 %, the usual forest 97.4% (mean of 60).', bad: 'Trees that are alike cancel fewer mistakes, and each cut costs more.' },
    extra: { say: 'In each drawn column one cut is picked by chance. The trees become larger and still more different: 98.6 % on the wine data, 99.6 % on the moons, where the usual forest had 98.1 %. The first version of this idea gives every tree all rows. Here they are drawn as in the other ways, so that the out-of-bag error exists.', good: 'Smooth borders, because the cuts do not all lie at the same values.', bad: 'The trees have about twice as many leaves, so the saved forest is larger.' },
  },
  cost: { train: t`O(B\, n\, m \log n)`, predict: t`O(B \cdot \text{depth})`, memory: t`O(n\, d + B \cdot \text{leaves})`, say: 'The work grows with the number of trees, and the trees can be grown side by side. 100 trees on 1,437 digits with 64 columns took 0.7 seconds, 1.4 with all columns. Above 4,000 rows each column is put into 256 bins. The whole forest is kept below 8 MB, so very large trees stop early: with 100 trees and three classes at about 1,100 leaves each.' },
  good: [
    'It works well with the settings it comes with. That makes it a good first model for any table.',
    'The error on new rows comes for free. On the wine data the out-of-bag error was 2.3 %, the error on held-out rows 1.8 %.',
    'Columns need no scaling, and useless ones do little harm. With 13 columns of pure noise added to the wine data it got 98.2 % right, as many as without them.',
    'More trees do not make it overfit. The error settles down, apart from small swings, and only the time goes on growing.',
  ],
  bad: [
    'Nobody can read a hundred trees. The short list of questions is lost.',
    'It is slower to answer than one tree, and much larger to keep.',
    'Like every tree it can\'t go beyond the values it has seen. On the set Line with noise it explains 60 % of the variation in new rows, a straight line 75 %.',
    'Each of its trees is worse than a tree that may look at all columns. Three or four of them are not yet a good forest.',
  ],
  mistakes: [
    'Looking at the score on the rows it learned from. It was 100 % on all five small sets with classes that we tried.',
    'Shuffling one of several columns that say the same. In the breast cancer data the worst radius, perimeter and area stand for one another: shuffling the radius alone raised the error only from 4.75 % to 5 %.',
    'Taking the gain of each column, which many programs call its importance, for its worth. It favours columns with many different values: with classes drawn by lot, random numbers got 98 % of it and a coin 2 %. Shuffling gave both nearly the same.',
    'Turning the number of trees as if it could overfit. Take as many as you have time for, and tune the columns for each cut.',
    'Trusting the out-of-bag error when rows belong together, such as several photos of one person. The left-out row then has a twin in the sample.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(300, 6))
y = (X[:, 0] + X[:, 1] ** 2 > 0.8).astype(int) + (X[:, 2] > 1)
TREES, COLUMNS = 100, 2

def gini(count):
    return 1 - ((count / count.sum(-1, keepdims=True)) ** 2).sum(-1)

def best_cut(X, hot):
    n, best = len(X), (1e-12, None, None)
    for j in rng.choice(X.shape[1], COLUMNS, replace=False):     # only a few columns
        order = np.argsort(X[:, j])
        x, left = X[order, j], hot[order].cumsum(0)[:-1]
        m, right = np.arange(1, n), hot.sum(0) - left
        gain = gini(hot.sum(0)) - (m * gini(left) + (n - m) * gini(right)) / n
        gain[x[1:] == x[:-1]] = -1                               # the same row, drawn twice
        k = gain.argmax()
        if gain[k] > best[0]:
            best = gain[k], j, (x[k] + x[k + 1]) / 2
    return best

def grow(X, hot):
    _, j, s = best_cut(X, hot) if hot.any(0).sum() > 1 else (0, None, None)
    if j is None:
        return hot.mean(0)
    left = X[:, j] <= s
    return j, s, grow(X[left], hot[left]), grow(X[~left], hot[~left])

def ask(node, x):
    while isinstance(node, tuple):
        j, s, left, right = node
        node = left if x[j] <= s else right
    return node

votes = np.zeros((300, 3))
for _ in range(TREES):
    drawn = rng.integers(300, size=300)
    tree = grow(X[drawn], np.eye(3)[y[drawn]])
    for i in np.setdiff1d(np.arange(300), drawn):                # rows this tree never saw
        votes[i] += ask(tree, X[i])

answer = float((votes.argmax(1) != y).mean())
print('out-of-bag error:', round(answer, 3))`,
    library: `import numpy as np
from sklearn.ensemble import RandomForestClassifier

rng = np.random.default_rng(0)
X = rng.normal(size=(300, 6))
y = (X[:, 0] + X[:, 1] ** 2 > 0.8).astype(int) + (X[:, 2] > 1)

model = RandomForestClassifier(n_estimators=100, max_features=2, oob_score=True, random_state=0).fit(X, y)
print('importance:', model.feature_importances_.round(3))

answer = float(1 - model.oob_score_)
print('out-of-bag error:', round(answer, 3))`,
    way: 'forest',
    params: { trees: 100 },
    gives: 'oob',
    same: 'score',
    near: 0.04,
  },
  stage: { sets: ['penguins', 'moons', 'spirals', 'wine', 'breast-cancer', 'curve'], set: 'penguins', way: 'forest', show: [0, 2], views: ['plane', 'tree', 'series:oob', 'series:gain', 'bars', 'values'], names: { values: { loss: 'Out-of-bag error', tree: 'Error of one tree, on average' } }, params: {} },
  large: { server: 'mixture-large' },
  related: ['decision-tree', 'regression-tree', 'gradient-boosting', 'second-order-boosting', 'adaboost', 'isolation-forest'],
  sources: [
    { title: 'L. Breiman: Random forests (2001)', url: 'https://doi.org/10.1023/A:1010933404324' },
    { title: 'P. Geurts, D. Ernst, L. Wehenkel: Extremely randomized trees (2006)', url: 'https://doi.org/10.1007/s10994-006-6226-1' },
    { title: 'T. Hastie, R. Tibshirani, J. Friedman: The elements of statistical learning, chapter 15', url: 'https://hastie.su.domains/ElemStatLearn/' },
    { title: 'C. Strobl, A. Boulesteix, A. Zeileis, T. Hothorn: Bias in random forest variable importance measures (2007)', url: 'https://doi.org/10.1186/1471-2105-8-25' },
    { title: 'P. Probst, A. Boulesteix: To tune or not to tune the number of trees in random forest (2018)', url: 'https://arxiv.org/abs/1705.05654' },
    { title: 'scikit-learn: Forests of randomized trees', url: 'https://scikit-learn.org/stable/modules/ensemble.html#forest' },
  ],
};
