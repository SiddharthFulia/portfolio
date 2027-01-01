const t = String.raw;

export default {
  slug: 'isolation-forest',
  title: 'Isolation forest',
  also: ['iForest', 'Extended isolation forest'],
  family: 'trees',
  level: 2,
  about: 'Finds odd rows by cutting the table at random: a row that is alone after few cuts is a stray.',
  idea: [
    'Most ways to find odd rows first learn what is usual and then measure how far away a row lies. This one turns the question around: how easy is it to cut a row off from all others?',
    'Take a column by chance and a place on it by chance, and divide the rows there. Do the same with both parts, again and again. A row far outside is soon alone, because the wide gap around it is easily hit. A row in the middle of a crowd needs many cuts.',
    'One such tree is mostly luck. So a hundred of them are grown, each from a few rows only, and the number of cuts is averaged. The mean becomes a score between 0 and 1. At last a limit says from which score on a row is called a stray.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Before any cut it is known how many cuts a row needs on average when the rows give no hint at all. Every later path is compared with this number.', eq: ['expected'] },
    { id: 'sample', title: 'Draw rows', say: 'The first tree gets its own small share of the rows, drawn by chance and none of them twice.', eq: ['expected'] },
    { id: 'cut', title: 'Cut', say: 'Parts are divided at random places until a row is alone or the tree has reached its greatest depth. No cut looks at whether it is a good one.', eq: ['cut', 'slant', 'alone'] },
    { id: 'path', title: 'Follow two rows', say: 'The oddest and the most usual row walk down the first tree. The number of cuts on the way is the length of the path.', eq: ['path'] },
    { id: 'average', title: 'Average', say: 'More trees are added, and the mean path of each row settles. The colour of the plane is the score that a row at that place would get.', eq: ['score', 'spread'] },
    { id: 'limit', title: 'Limit', say: 'The scores are only an order. The limit turns them into yes or no.', eq: ['limit'] },
    { id: 'done', title: 'Done', say: 'The trees and the limit are all that is kept. A new row walks down every tree and is compared with the limit. How many strays were found can only be counted when the table has two classes and one is rare, at most 40 % of the rows. The two rings have none, so no such number stands there.', eq: ['limit'] },
  ],
  math: [
    { id: 'cut', title: 'A straight cut', tex: t`p \sim U\bigl(\min_i x_{iq},\; \max_i x_{iq}\bigr), \qquad x_q \le p \Rightarrow \text{left}`, say: 'The column is drawn among those in which the rows still differ, and the place among all between the two ends. The smallest and the greatest value are taken among the rows of this part only, so each side keeps at least one row.', signs: [['q', 'the column of the cut'], ['p', 'the place of the cut'], ['x_{iq}', 'value of column q in row i'], ['U', 'every place between the two ends is equally likely']] },
    { id: 'slant', title: 'A slanted cut', tex: t`w_j \sim \mathcal{N}(0, 1), \qquad p \sim U\bigl(\min_i w^\top z_i,\; \max_i w^\top z_i\bigr), \qquad w^\top z \le p \Rightarrow \text{left}`, say: 'The weights give a random direction across some columns, all others have the weight 0. The columns have mean 0 and deviation 1 here, so that none of them counts more than another.', signs: [['w', 'random direction'], ['z', 'a row with scaled columns'], ['p', 'the place along the direction']] },
    { id: 'alone', title: 'Why a stray is soon alone', tex: t`P(\text{the greatest value is cut off}) = \frac{x_{(m)} - x_{(m-1)}}{x_{(m)} - x_{(1)}}`, say: 'The cut falls into a gap as often as the gap is wide. With values from 0 to 1 and a stray at 5, the first cut in this column takes the stray off in 80 % of all cases.', signs: [['x_{(1)}', 'smallest value in the part'], ['x_{(m)}', 'greatest value'], ['x_{(m-1)}', 'the one before it']] },
    { id: 'path', title: 'Length of a path', tex: t`h(x) = e + c(m)`, say: 'The tree stops at a depth of log₂ n, rounded up. When more than one row is left there, the cuts that are missing are replaced by their expected number.', signs: [['h(x)', 'path length of row x'], ['e', 'cuts on the way'], ['m', 'rows of the first tree that end in the same leaf'], ['c(m)', 'expected number of further cuts']] },
    { id: 'expected', title: 'Expected path length', tex: t`c(n) = 2 H(n - 1) - \frac{2 (n - 1)}{n}, \qquad H(i) = \sum_{k=1}^{i} \frac{1}{k} \approx \ln i + 0.5772`, say: 'The mean path when every gap between the rows is equally likely to be hit. It grows very slowly: 7.47 cuts for 64 rows, 10.2 for 256 and 13 for 1,024.', signs: [['n', 'rows in each tree'], ['c(n)', 'expected path length'], ['H', 'the harmonic number']] },
    { id: 'score', title: 'The score', tex: t`s(x) = 2^{-E[h(x)] / c(n)}`, say: 'A path as long as expected gives 0.5. The nearer to 1, the sooner the row was alone. Far below 0.5 it sits in a crowd.', signs: [['s(x)', 'score of row x'], ['E[h(x)]', 'mean path length over all trees'], ['c(n)', 'expected path length']] },
    { id: 'spread', title: 'What more trees bring', tex: t`\operatorname{sd}\bigl(E[h(x)]\bigr) = \frac{\operatorname{sd}(h(x))}{\sqrt{T}}`, say: 'The trees are independent, so the noise falls with the root of their number. Measured on the two groups with strays: with 1, 10 and 100 trees a score varied by 0.075, 0.024 and 0.008 from run to run.', signs: [['T', 'number of trees'], [t`\operatorname{sd}`, 'standard deviation from run to run']] },
    { id: 'limit', title: 'The limit', tex: t`\text{stray} \iff s(x) > t, \qquad \#\{ i : s(x_i) > t \} \approx \alpha N`, say: 'The limit is laid so that the chosen share of the rows lies above it. The share is your guess. The trees can\'t find it out.', signs: [['t', 'the limit'], [t`\alpha`, 'share of strays that you expect'], ['N', 'number of all rows']] },
  ],
  derive: [
    { tex: t`L_1 = 0, \qquad L_n = n + \frac{1}{n-1} \sum_{i=1}^{n-1} \bigl( L_i + L_{n-i} \bigr)`, say: 'Let L be the sum of all n path lengths, and let each of the n − 1 gaps be hit equally often. The first cut adds 1 to every path and leaves i rows on one side and n − i on the other.' },
    { tex: t`(n-1)\, L_n = n(n-1) + 2 \sum_{i=1}^{n-1} L_i`, say: 'Both parts of the sum run over the same numbers, once upwards and once downwards.' },
    { tex: t`n\, L_{n+1} - (n-1)\, L_n = 2n + 2 L_n`, say: 'Write the same line for n + 1 and subtract. Of the long sum only its last term is left.' },
    { tex: t`\frac{L_{n+1}}{n+1} = \frac{L_n}{n} + \frac{2}{n+1}`, say: 'Collect L on the right, which gives n + 1 of them, and divide by n(n + 1). L/n is the mean path length, and one more row makes it longer by 2/(n + 1).' },
    { tex: t`c(n) = \frac{L_n}{n} = 2 \sum_{k=2}^{n} \frac{1}{k} = 2 \bigl( H(n) - 1 \bigr)`, say: 'Add these steps up, beginning with one row and the path 0.' },
    { tex: t`H(n) = H(n-1) + \frac1n \;\Longrightarrow\; c(n) = 2 H(n-1) - \frac{2(n-1)}{n}`, say: 'The form in which the paper writes it. It is also the mean length of a search without success in a binary search tree, which is where the authors took it from.' },
    { tex: t`H(i) \approx \ln i + 0.5772`, say: 'For many rows the sum is nearly a logarithm. With 256 rows the exact value is 10.249 and this one gives 10.245. With few rows it is rough, 1.21 in place of 1.67 for three, and it is used all the same, as in the paper. For two rows c is set to 1, which is exact.' },
    { tex: t`E[h] = c(n) \Rightarrow s = \tfrac12, \qquad E[h] \to 0 \Rightarrow s \to 1, \qquad E[h] \to \infty \Rightarrow s \to 0`, say: 'So the power of two brings every path length between 0 and 1. It keeps the order of the rows, and trees over different numbers of rows can be compared.' },
  ],
  flow: {
    say: 'There is no differential equation here, and no gradient either. Nothing is made smaller step by step: every cut is drawn by chance and then stays. What settles with more trees is a mean, in the same manner as the share of heads does when a coin is thrown often.',
  },
  ways: {
    straight: { say: 'Every cut looks at one column, as in the first paper and in scikit-learn. All parts are boxes with sides along the axes.', good: 'The units of the columns do not matter, and a cut is one comparison. 200,000 rows with 10 columns took 1.2 seconds of processor time.', bad: 'Crosses of low scores appear. With two groups in opposite corners, the empty corners got a score of 0.61, and places just as far away in other directions 0.72.' },
    slanted: { say: 'Every cut looks along a random direction through several columns. The place is drawn between the outermost rows along this direction. The paper of 2018 draws a point in the box around the rows instead, so that on two groups with strays one cut in nine left a side empty. The scores were as good: 0.980 there and 0.982 here, as means of 12 tables.', good: 'The score depends on the distance from the crowd and hardly on the direction: the same empty corners got 0.69, the other places 0.70.', bad: 'The columns have to be scaled first, a cut costs more, and it can\'t be told which column made a row odd.' },
  },
  cost: { train: 'O(T n \\log n + T N \\log n)', predict: 'O(T \\log n)', memory: 'O(T n)', say: 'T trees over n rows each, and N rows in the table. Growing does not depend on N, only the scores for the limit do. 50,000 rows with 20 columns took 0.5 seconds of processor time with straight cuts and 0.9 with slanted ones.' },
  good: [
    'It needs no labels and no distance between rows.',
    'Each tree sees at most 256 rows by default, so a large table costs little more than a small one. A large file is served as well by a fair sample of its rows.',
    'On the two groups with strays the scores sort strays above usual rows with an area under the curve of 0.997, as a mean of 20 runs.',
    'Shapes do not matter much. 15 strays outside one ring, two rings, two or three groups and a line were sorted with 1.00 in both ways, each as a mean of 10 tables. When they could lie anywhere, also inside a ring, it was between 0.94 and 1.00.',
    'Few rows can be better than many. With 100 strays close together among 2,000 usual rows, 16 or 64 rows for each tree gave 1.00, 256 gave 0.98 and 1,024 gave 0.95. For strays that lie alone 16 are too few: 0.96 against 0.997 with 256.',
  ],
  bad: [
    'It finds rows that lie apart, and these are not always the ones you look for. On the breast cancer table the malignant samples were sorted with 0.79 only, as a mean of 20 runs.',
    'Columns of pure noise hide the strays. Ten of them next to the two real columns brought 0.997 down to 0.80, fifty brought it down to 0.63, as means of 60 runs.',
    'A row in an empty place between two groups is harder to see than one outside, because cuts from both sides pass it by.',
    'A score is only an order. It does not say how likely it is that a row is an error.',
  ],
  mistakes: [
    'Taking the marked share for a discovery. It is the share you have set: with 10 % on the strays, 30 rows are marked and only 15 of them are strays.',
    'Using 0.5 as a limit that always fits. On the two rings, which have no strays at all, half of the rows lie above it.',
    'Giving every tree all rows because more data must be better. A crowd of strays then protects itself.',
    'Looking at a single tree. On the strays the area under the curve was 0.94 with one tree, 0.992 with five and 0.997 with thirty.',
    'Leaving in row numbers, dates or codes. Each is a column like any other for the cuts, and it makes the newest or the rarest row look odd.',
    'Expecting the same answer from two runs. The cuts are chance: fix the seed, or take more trees when rows near the limit change sides.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
usual = np.concatenate([rng.normal(c, 0.5, size=(95, 2)) for c in ([-2, -2], [2, 2])])
strays = [[-6, 6], [6, -6], [0, 9], [9, 1], [-8, -7], [7, 8], [-9, 1], [1, -9], [-5, 9], [9, -4]]
X = np.concatenate([usual, strays])
TREES, ROWS, SHARE = 100, 128, 0.05

def c(n):                                                 # expected path length
    return 2 * (np.log(n - 1) + np.euler_gamma) - 2 * (n - 1) / n if n > 2 else float(n == 2)

def grow(X, left_over):
    wide = np.flatnonzero(X.max(axis=0) > X.min(axis=0)) if len(X) > 1 else []
    if left_over == 0 or len(wide) == 0:
        return c(len(X))                                  # the cuts that are missing
    q = rng.choice(wide)                                  # any column, any place
    p = rng.uniform(X[:, q].min(), X[:, q].max())
    side = X[:, q] <= p
    return q, p, grow(X[side], left_over - 1), grow(X[~side], left_over - 1)

def path(node, x):
    cuts = 0
    while isinstance(node, tuple):
        q, p, left, right = node
        node, cuts = (left if x[q] <= p else right), cuts + 1
    return cuts + node

length = np.zeros(len(X))
for _ in range(TREES):
    tree = grow(X[rng.choice(len(X), ROWS, replace=False)], int(np.ceil(np.log2(ROWS))))
    length += [path(tree, x) for x in X]

score = 2 ** (-length / TREES / c(ROWS))
limit = np.quantile(score, 1 - SHARE)
answer = (score > limit).astype(int)
print('strays:', np.flatnonzero(answer))
print('their scores:', score[answer == 1].round(2))`,
    library: `import numpy as np
from sklearn.ensemble import IsolationForest

rng = np.random.default_rng(0)
usual = np.concatenate([rng.normal(c, 0.5, size=(95, 2)) for c in ([-2, -2], [2, 2])])
strays = [[-6, 6], [6, -6], [0, 9], [9, 1], [-8, -7], [7, 8], [-9, 1], [1, -9], [-5, 9], [9, -4]]
X = np.concatenate([usual, strays])

model = IsolationForest(n_estimators=100, max_samples=128, contamination=0.05, random_state=0).fit(X)
answer = (model.predict(X) == -1).astype(int)             # -1 means stray here
print('strays:', np.flatnonzero(answer))
print('their scores:', -model.score_samples(X)[answer == 1].round(2))`,
    libraryName: 'scikit-learn',
    way: 'straight',
    params: { trees: 100, size: 128, share: 0.05 },
    same: 'exact',
    near: 0,
  },
  stage: {
    sets: ['strays', 'blobs-density', 'circles', 'breast-cancer'], set: 'strays', way: 'straight', show: [0, 1], views: ['plane', 'tree', 'series', 'bars', 'values'], params: {},
    names: { classes: ['usual', 'stray'], values: { loss: 'Change of the scores by the last tree', path: 'Mean path length' } },
  },
  large: null,
  related: ['random-forest', 'decision-tree', 'dbscan', 'gaussian-mixture', 'k-nearest-neighbours'],
  sources: [
    { title: 'F. T. Liu, K. M. Ting, Z.-H. Zhou: Isolation forest (2008)', url: 'https://doi.org/10.1109/ICDM.2008.17' },
    { title: 'The same paper on the site of an author', url: 'https://cs.nju.edu.cn/zhouzh/zhouzh.files/publication/icdm08b.pdf' },
    { title: 'F. T. Liu, K. M. Ting, Z.-H. Zhou: Isolation-based anomaly detection (2012)', url: 'https://doi.org/10.1145/2133360.2133363' },
    { title: 'S. Hariri, M. Carrasco Kind, R. J. Brunner: Extended isolation forest (2018)', url: 'https://arxiv.org/abs/1811.02141' },
    { title: 'scikit-learn: IsolationForest', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html' },
  ],
};
