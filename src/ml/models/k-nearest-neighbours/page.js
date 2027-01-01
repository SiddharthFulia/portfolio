const t = String.raw;

export default {
  slug: 'k-nearest-neighbours',
  title: 'K nearest neighbours',
  also: ['KNN', 'Nearest neighbour classifier', 'Nearest neighbour regression'],
  family: 'neighbours',
  level: 1,
  about: 'Learns nothing in advance: it finds the rows most like the new one and lets them decide.',
  idea: [
    'You meet an animal you don\'t know. You compare it with all the animals you have seen, take the five that are most like it, and say what most of them are. That is the whole method.',
    'All the rows are kept. A new row is a point among them, and the k points nearest to it are asked. For a class they vote, for a number the mean of their values is the answer.',
    'Nothing is fitted. Three choices are left: how many neighbours are asked, what near means, and how they are found without looking at everything.',
  ],
  phases: [
    { id: 'store', title: 'Keep the rows', say: 'More and more rows are kept. Each time some rows are asked as if they were new, without their own answer, and the share of mistakes shows how much every further row helps.', eq: ['error'] },
    { id: 'split', title: 'Cut into boxes', say: 'The rows are cut in two halves along the column in which they lie furthest apart. Each half is cut again, until a box has only a few rows. These cuts make the tree.', eq: ['cut'], ways: ['tree'] },
    { id: 'down', title: 'Walk down', say: 'A question compares one number with one cut at each level, and comes to the box it lies in. Only the rows in this box are measured first. Distances are counted after the columns were brought to one scale, unless that switch is off.', eq: ['cut', 'distance'], ways: ['tree'] },
    { id: 'back', title: 'Walk back up', say: 'On the way back every other side is checked. If even its nearest place is further away than the neighbours already found, all its rows are left out at once.', eq: ['bound'], ways: ['tree'] },
    { id: 'measure', title: 'Measure every distance', say: 'The question is compared with row after row, and the nearest so far are kept. No row is left out. Distances are counted after the columns were brought to one scale, unless that switch is off.', eq: ['distance'], ways: ['brute'] },
    { id: 'vote', title: 'Vote', say: 'The k nearest give their class or their number. All count the same, or nearer ones count more.', eq: ['vote', 'mean'] },
    { id: 'choose', title: 'Try every k', say: 'The same left-out rows are asked with other values of k. Few neighbours give an answer that hangs on chance, many neighbours give one that is too general.', eq: ['parts'] },
    { id: 'done', title: 'Ready', say: 'The rows, k and the way to measure are all that is kept.', eq: ['error'] },
  ],
  math: [
    { id: 'distance', title: 'What near means', tex: t`\begin{aligned} \delta(q, x) &= \Big( \sum_{j=1}^{d} (q_j - x_j)^2 \Big)^{1/2} \\ r_k &= k\text{-th smallest of } \delta(q, x_1), \dots, \delta(q, x_m) \end{aligned}`, say: 'The straight line is the usual distance. Along the streets adds up the differences of all columns, greatest difference takes only the largest one, and angle compares directions, 1 minus the cosine. Of two rows that are equally far away, the one that stands first in the table is taken.', signs: [['q', 'the question, a new row'], ['x_i', 'row i of those that are kept'], [t`\delta`, 'the distance'], ['r_k', 'distance to neighbour number k'], ['m', 'rows compared so far'], ['d', 'number of columns']] },
    { id: 'vote', title: 'The vote for a class', tex: t`\hat p_c = \frac{\sum_{i \in N_k(q)} w_i\, [\,y_i = c\,]}{\sum_{i \in N_k(q)} w_i}, \quad w_i = 1 \text{ or } \frac{1}{\delta(q, x_i)}`, say: 'The share of the votes for class c. The class with the greatest share is the answer. With the second kind of weight a row at half the distance counts twice.', signs: [[t`\hat p_c`, 'share of the votes for class c'], ['N_k(q)', 'the k rows nearest to q'], ['w_i', 'weight of the vote of row i'], ['y_i', 'class or value of row i'], ['k', 'number of neighbours that are asked']] },
    { id: 'mean', title: 'The mean for a number', tex: t`\hat y(q) = \frac{\sum_{i \in N_k(q)} w_i\, y_i}{\sum_{i \in N_k(q)} w_i}`, say: 'Of all single numbers, this weighted mean has the smallest sum of weighted squared distances to the values of the neighbours.', signs: [[t`\hat y`, 'the answer'], ['k', 'number of neighbours']] },
    { id: 'cut', title: 'One cut of the tree', tex: t`c = \operatorname*{median}_{i \in B}\, x_{ij}, \qquad \begin{cases} q_j < c & \text{left} \\ q_j \ge c & \text{right} \end{cases}`, say: 'The median puts half the rows on each side, so the depth of the tree only grows by one when the number of rows doubles.', signs: [['q_j', 'the question in the column of the cut'], ['c', 'place of the cut'], ['B', 'the rows in this box']] },
    { id: 'bound', title: 'When a box can be left out', tex: t`\begin{aligned} \Delta(q, B)^2 &= \sum_{j=1}^{d} \max(l_j - q_j,\, 0,\, q_j - u_j)^2 \\ \Delta(q, B) &> r_k \end{aligned}`, say: 'Delta is the distance from the question to the nearest place of the box. No row in the box can be nearer than that. If it is more than the distance to neighbour k, the box is left out, and the answer stays exact.', signs: [[t`\Delta(q, B)`, 'least distance to box B'], ['l_j, u_j', 'lower and upper side of the box in column j'], ['r_k', 'distance to neighbour k found so far']] },
    { id: 'error', title: 'The error on rows that are left out', tex: t`E = \frac{1}{n} \sum_{i=1}^{n} \ell\big( \hat y_{-i}(x_i),\, y_i \big)`, say: 'Each row is asked while its own answer is hidden. For classes the loss is 1 for a wrong answer and 0 for a right one, for numbers it is the squared error. With more than 300 rows, 300 drawn by chance are asked.', signs: [['E', 'the error'], [t`\hat y_{-i}`, 'the answer without row i'], [t`\ell`, 'loss of one answer'], ['n', 'rows that are kept']] },
    { id: 'parts', title: 'The error as a function of k', tex: t`E(k) \;\approx\; \sigma^2 + \frac{\sigma^2}{k} + C^2 \Big( \frac{k}{n} \Big)^{4/d}`, say: 'Three parts: noise that no method can remove, chance that falls when more rows are asked, and a shift that grows because neighbours are further and further away. This is the rule for numbers and a smooth curve.', signs: [['k', 'number of neighbours'], [t`\sigma^2`, 'variance of the noise'], ['C', 'how strongly the true curve bends'], ['n', 'number of rows']] },
  ],
  derive: [
    { tex: t`y_i = f(x_i) + \varepsilon_i, \qquad \mathbb E\, \varepsilon_i = 0, \quad \operatorname{Var} \varepsilon_i = \sigma^2`, say: 'Each value is a smooth curve plus noise. We ask for the value at a place q and take the mean over the k nearest rows.' },
    { tex: t`\hat y(q) - f(q) = \underbrace{\frac{1}{k} \sum_{i \in N_k} \big( f(x_i) - f(q) \big)}_{\text{shift } b} + \underbrace{\frac{1}{k} \sum_{i \in N_k} \varepsilon_i}_{\text{chance}}`, say: 'The miss has two causes: the neighbours are somewhere else, and their values are noisy.' },
    { tex: t`\operatorname{Var}\Big( \frac{1}{k} \sum_{i \in N_k} \varepsilon_i \Big) = \frac{k\, \sigma^2}{k^2} = \frac{\sigma^2}{k}`, say: 'Independent noises partly cancel. Twice as many neighbours halve this variance.' },
    { tex: t`\frac{k}{n} \approx p(q)\, V_d\, r_k^d \;\Longrightarrow\; r_k \approx \Big( \frac{k}{n\, p(q)\, V_d} \Big)^{1/d}`, say: 'How far away is neighbour k? The ball that holds k of n rows has the probability k / n, which is density times volume.' },
    { tex: t`f(x) - f(q) = \nabla f(q)^\top (x - q) + \tfrac{1}{2} (x - q)^\top \nabla^2 f(q)\, (x - q) + \dots`, say: 'Taylor\'s formula around the question. Neighbours lie on all sides, so the first term nearly cancels in the mean where the density is even. The second does not.' },
    { tex: t`b \approx \frac{r_k^2}{2(d + 2)}\, \operatorname{tr} \nabla^2 f(q) \;\Longrightarrow\; b^2 \approx C^2 \Big( \frac{k}{n} \Big)^{4/d}`, say: 'The mean of the second term over an even ball. The shift grows with the square of the radius, so its square grows with the fourth power.' },
    { tex: t`E(k) = \sigma^2 + \frac{\sigma^2}{k} + C^2 \Big( \frac{k}{n} \Big)^{4/d}`, say: 'Square the miss, take the mean, and add the noise of the new row itself.' },
    { tex: t`\frac{\partial E}{\partial k} = -\frac{\sigma^2}{k^2} + \frac{4}{d}\, \frac{C^2}{k} \Big( \frac{k}{n} \Big)^{4/d} = 0 \;\Longrightarrow\; k^* = \Big( \frac{d\, \sigma^2}{4\, C^2} \Big)^{\frac{d}{d+4}}\; n^{\frac{4}{d+4}}`, say: 'Where the slope by k is zero both forces are in balance. The best k grows with the number of rows, but more slowly than the rows do. In practice C and the noise are unknown, so k is tried out.' },
    { tex: t`E(k^*) - \sigma^2 \;\propto\; n^{-\frac{4}{d+4}}`, say: 'Put the best k back in. With 1 column the part above the noise falls like n to the power −0.8, with 20 columns only like n to the power −0.17. This is the curse of many columns.' },
    { tex: t`r_1(x) = \sum_{a=1}^{c} p_a(x)\, \big( 1 - p_a(x) \big) = 1 - \sum_{a=1}^{c} p_a(x)^2`, say: 'For classes a bound can be proved. With endless rows the nearest neighbour lies practically at the question itself. So its class is drawn with the same probabilities p as the class of the question, and this is the chance that the two draws differ. c is the number of classes.' },
    { tex: t`r^* = 1 - \max_a p_a: \qquad \sum_{a=1}^{c} p_a^2 \;\ge\; (1 - r^*)^2 + \frac{(r^*)^2}{c - 1} \;\Longrightarrow\; r_1 \;\le\; 2 r^* - \frac{c}{c - 1}\, (r^*)^2`, say: 'The best rule there can be names the most probable class, and it is wrong with the probability r*. The other classes share r* between them. Their squares have the smallest sum when all shares are equal.' },
    { tex: t`R^* \;\le\; R_{1} \;\le\; R^* \Big( 2 - \frac{c}{c - 1}\, R^* \Big)`, say: 'The mean over all questions. The mean of the squares is at least the square of the mean, so the bound holds for the whole error too. Cover and Hart proved this in 1967: with endless rows the single nearest neighbour makes at most twice as many mistakes as the best rule. With two classes and an odd k, more neighbours only help in this limit: R* ≤ … ≤ R₅ ≤ R₃ ≤ R₁.' },
  ],
  flow: {
    say: 'There is no differential equation here, because there is no training: no weight moves, and no error is made small step by step. To keep the rows is all. The calculus of this method is in the two curves above: on the whole the error falls while rows are added, and over k it has a valley where the partial derivative by k is zero. On the set Iris the measured error of left-out rows is 7.5 % with k = 1, falls to 5.8 % between 8 and 13, and climbs to 59 % with k = 100, when almost everybody is a neighbour.',
  },
  ways: {
    tree: { say: 'A tree of cuts is built once. A question walks to its box and opens another box only if a nearer row could be inside. The answers are the same as with every distance.', good: 'With 2 columns and 8,000 kept rows a question needed 28 distances on average.', bad: 'With many columns almost every box stays possible: with 30 columns 423 of 455 distances were still measured.' },
    brute: { say: 'The question is compared with every row that is kept, one after the other.', good: 'Nothing to build, works with every distance, and no number of columns makes it worse than it is.', bad: 'The work for each question grows with the number of rows, for ever.' },
  },
  cost: { train: t`O(nd \log n)`, predict: t`O(d \log n) \text{ to } O(nd)`, memory: 'O(nd)', say: 'Training is only building the tree. A question costs between a walk through the tree and one look at every row, depending on the number of columns. All rows have to be kept for ever.' },
  good: [
    'Every answer can be explained: here are the five rows it comes from.',
    'Draws borders of any shape. On the set Two spirals it gets all held-out rows right.',
    'A new row is learned by adding it to the others. Nothing has to be trained again.',
    'Any number of classes, and numbers as well, with the same code.',
  ],
  bad: [
    'Slow when it is used and not when it is trained, which is the wrong way round for most uses.',
    'Columns that say nothing count as much as the good ones, and push the true neighbours away.',
    'With many columns all rows are about equally far away. Of 4,000 rows spread by chance the tree looked at 28 with 2 columns, about 1,500 with 10 and 3,996 with 20.',
    'Beyond the edge of the rows it only repeats what the outermost rows say.',
  ],
  mistakes: [
    'Forgetting the scale. On the set Wine one column goes up to 1,680 and decides alone who is near: 68 % of held-out rows were right without scaling, 96 % with it, as a mean over 20 splits.',
    'Measuring the error on the rows that are kept. With k = 1 each row is its own nearest neighbour, so that error is always 0.',
    'Taking the same k for 100 and for 100,000 rows. The best k grows with the number of rows.',
    'Forgetting that votes can be equal: with two classes when k is even, with more classes for every k above 1. Then the class that stands first in the list wins.',
    'Hoping that a tree makes it quick with hundreds of columns. Then look for approximate neighbours or reduce the columns first.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(200, 3))
y = (X[:, 0] + X[:, 1] ** 2 > 0.7).astype(int)

def nearest(Z, q, k):
    """Row numbers of the k rows nearest to each question."""
    squared = ((q[:, None, :] - Z[None, :, :]) ** 2).sum(axis=2)
    return np.argsort(squared, axis=1, kind='stable')[:, :k]

mean, scale = X.mean(axis=0), X.std(axis=0)   # one scale for all columns
Z = (X - mean) / scale
votes = y[nearest(Z, Z, k=5)]                 # the classes of the 5 nearest
share = np.stack([(votes == c).mean(axis=1) for c in range(2)], axis=1)
print('right on its own rows:', (share.argmax(axis=1) == y).mean())

# Honest: each row is asked without itself (the nearest one is the row itself)
votes = y[nearest(Z, Z, k=6)[:, 1:]]
print('right when left out:', ((votes.mean(axis=1) > 0.5) == y).mean())

answer = share.argmax(axis=1)`,
    library: `import numpy as np
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
X = rng.normal(size=(200, 3))
y = (X[:, 0] + X[:, 1] ** 2 > 0.7).astype(int)

model = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5, algorithm='kd_tree'))
model.fit(X, y)
print('right on its own rows:', model.score(X, y))

answer = model.predict(X)`,
    way: 'tree',
    params: { k: 5 },
    same: 'exact',
    near: 1e-12,
  },
  stage: { sets: ['moons', 'iris', 'penguins', 'spirals', 'wine', 'digits', 'curve'], set: 'moons', way: 'tree', show: [0, 1], views: ['plane', 'tree', 'series:rows', 'series:k', 'series:parts', 'bars', 'values'], params: {} },
  large: { server: 'moons-large' },
  related: ['kernel-svm', 'kernel-ridge', 'decision-tree', 'k-means', 'dbscan'],
  sources: [
    { title: 'T. Cover, P. Hart: Nearest neighbor pattern classification (1967)', url: 'https://isl.stanford.edu/~cover/papers/transIT/0021cove.pdf' },
    { title: 'J. Bentley: Multidimensional binary search trees used for associative searching (1975)', url: 'https://doi.org/10.1145/361002.361007' },
    { title: 'J. Friedman, J. Bentley, R. Finkel: An algorithm for finding best matches in logarithmic expected time (1977)', url: 'https://doi.org/10.1145/355744.355745' },
    { title: 'scikit-learn: Nearest neighbors', url: 'https://scikit-learn.org/stable/modules/neighbors.html' },
  ],
};
