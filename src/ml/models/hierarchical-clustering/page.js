const t = String.raw;

export default {
  slug: 'hierarchical-clustering',
  title: 'Hierarchical clustering',
  also: ['Agglomerative clustering', 'Ward\'s method', 'Dendrogram'],
  family: 'clustering',
  level: 2,
  about: 'Joins the two nearest groups again and again, and keeps every step as a tree that can be cut anywhere.',
  idea: [
    'At the start every row is a group of its own. Then the two groups that are nearest to each other become one. This is repeated until a single group holds all rows.',
    'All joins together make a tree. The height of a join says how far apart its two parts were. To get groups, cut the tree at some height: every branch that hangs below the cut is a group. You can look at the tree first and choose the number of groups after that.',
    'One thing has to be decided before: what is the distance between two groups? It can be the distance of their nearest two rows, of their farthest two rows, the mean of all distances, or the growth of the squares that Ward proposed. Each choice finds groups of another shape.',
  ],
  phases: [
    { id: 'measure', title: 'Measure', say: 'The distance of every pair of rows is worked out once and kept in a table. The rows themselves are not needed after that.', eq: ['distance'] },
    { id: 'walk', title: 'Walk', say: 'From some group to its nearest one, from there again to the nearest one. The distances along this walk only get shorter.', eq: ['chain'], ways: ['chain'] },
    { id: 'find', title: 'Find a pair', say: 'Two groups are chosen: the closest of all pairs, or the two at the end of the chain that are nearest to each other.', eq: ['pair', 'chain'] },
    { id: 'join', title: 'Join', say: 'The two become one group, and the table gets its distances to all others. They follow from the old distances alone, by one formula.', eq: ['update'] },
    { id: 'sort', title: 'Sort', say: 'The chain finds low and high joins mixed. Sorted by height they are the joins that closest pair first would have made, as long as no two distances are equal.', eq: ['order'], ways: ['chain'] },
    { id: 'cut', title: 'Cut', say: 'A line comes down from the top of the tree. Each join that it passes falls apart into its two halves.', eq: ['cut'] },
    { id: 'done', title: 'Done', say: 'Every row has a group. A last number says how well the heights in the tree repeat the true distances.', eq: ['cophenetic'] },
  ],
  math: [
    { id: 'distance', title: 'Distance of two rows', tex: t`d(x_i, x_j) = \sqrt{\sum_{c=1}^{D} (x_{ic} - x_{jc})^2}`, say: 'The straight line between two rows. With n rows there are n(n − 1)/2 pairs: 44,850 for 300 rows, 12.5 million for 5,000.', signs: [['x_{ic}', 'value of column c in row i'], ['D', 'number of columns'], ['n', 'number of rows']] },
    { id: 'linkage', title: 'Distance of two groups', tex: t`d(A, B) = \begin{cases} \min_{a \in A,\, b \in B} d(a, b) & \text{nearest two rows (single)} \\[4pt] \max_{a \in A,\, b \in B} d(a, b) & \text{farthest two rows (complete)} \\[4pt] \frac{1}{|A|\,|B|} \sum_{a \in A} \sum_{b \in B} d(a, b) & \text{mean of all (average)} \\[6pt] \sqrt{\frac{2\,|A|\,|B|}{|A| + |B|}}\; \lVert \mu_A - \mu_B \rVert & \text{Ward} \end{cases}`, say: 'Four meanings of “near”. For two groups of one row each all four are the plain distance of the two rows.', signs: [['A, B', 'two groups'], ['|A|', 'number of rows in A'], [t`\mu_A`, 'mean of the rows in A']] },
    { id: 'pair', title: 'The next pair', tex: t`(A, B) = \arg\min_{A \ne B} d(A, B), \qquad h = d(A, B)`, say: 'The smallest distance in the table. It becomes the height of this join in the tree.', signs: [['d', 'distance of the pair that is joined'], ['h', 'height of the join']] },
    { id: 'chain', title: 'The chain', tex: t`A_{j+1} = \arg\min_{C \ne A_j} d(A_j, C) \quad \text{until} \quad A_{j+1} = A_{j-1}`, say: 'Every group of the chain is the nearest neighbour of the one before it. When the nearest one is the group we came from, these two are nearest to each other and are joined.', signs: [['A_j', 'group number j of the chain'], ['d', 'distance of the newest pair in the chain']] },
    { id: 'update', title: 'New distances from old ones', tex: t`d_{(AB)C}^{\,p} = \alpha_A\, d_{AC}^{\,p} + \alpha_B\, d_{BC}^{\,p} + \beta\, d_{AB}^{\,p} + \gamma\, \bigl| d_{AC}^{\,p} - d_{BC}^{\,p} \bigr|`, say: 'The formula of Lance and Williams. One line of code serves all four distances, only the four numbers in front change. Ward works with squares, so there p is 2.', signs: [['d_{AC}', 'distance from A to another group C'], ['d_{BC}', 'distance from B to C'], ['d_{AB}', 'distance of the two that are joined'], ['d_{(AB)C}', 'distance from the joined group to C'], [t`\alpha_A`, 'share of A'], [t`\alpha_B`, 'share of B'], [t`\beta`, 'weight of the distance inside the pair'], [t`\gamma`, 'weight of the difference'], ['p', '2 for Ward, 1 for the other three']] },
    { id: 'parts', title: 'The four numbers in front', tex: t`\begin{array}{l|cccc} & \alpha_A & \alpha_B & \beta & \gamma \\ \hline \rule{0pt}{15pt}\text{single} & \tfrac12 & \tfrac12 & 0 & -\tfrac12 \\[5pt] \text{complete} & \tfrac12 & \tfrac12 & 0 & \tfrac12 \\[5pt] \text{average} & \frac{n_A}{n_A + n_B} & \frac{n_B}{n_A + n_B} & 0 & 0 \\[7pt] \text{Ward} & \frac{n_A + n_C}{N} & \frac{n_B + n_C}{N} & -\frac{n_C}{N} & 0 \end{array}`, say: 'Half the sum of two numbers minus half their difference is the smaller one, plus half their difference the greater one. So the first two lines are the minimum and the maximum.', signs: [['n_A, n_B, n_C', 'rows in A, B and C'], ['N', 'all three together']] },
    { id: 'ward', title: 'What Ward makes small', tex: t`E = \sum_{g} \sum_{i \in g} \lVert x_i - \mu_g \rVert^2, \qquad E_{\text{after}} - E_{\text{before}} = \tfrac12\, d(A, B)^2`, say: 'The sum of squared distances to the middle of the own group, the same quantity as in k-means. Each join adds as little to it as possible at that moment.', signs: [['E', 'squares inside all groups'], ['g', 'a group'], [t`\mu_g`, 'mean of the rows in group g']] },
    { id: 'order', title: 'Heights never fall', tex: t`d(A \cup B, C) \;\ge\; \min\{ d(A, C),\, d(B, C) \} \;\ge\; d(A, B) = h`, say: 'Holds for all four distances when A and B are nearest to each other. So a join never lies below the joins inside it, and sorting by height gives a tree.', signs: [['C', 'any other group'], ['h', 'height of the highest join']] },
    { id: 'cut', title: 'The cut', tex: t`i \sim j \;\Longleftrightarrow\; t_{ij} \le t, \qquad k(t) = n - \#\{ \text{joins with height} \le t \}`, say: 'Two rows are in one group when they meet below the cut. Every join below the cut makes one group less.', signs: [['t', 'height of the cut'], ['k', 'number of groups that are left'], ['t_{ij}', 'height at which rows i and j meet in the tree']] },
    { id: 'cophenetic', title: 'Does the tree tell the truth?', tex: t`r = \frac{\sum_{i<j} (d_{ij} - \bar d)(t_{ij} - \bar t)}{\sqrt{\sum_{i<j} (d_{ij} - \bar d)^2\, \sum_{i<j} (t_{ij} - \bar t)^2}}`, say: 'The correlation between the true distances and the heights at which rows meet. At 1 the tree shows the distances without a loss. It judges the tree, not the groups of a cut.', signs: [['r', 'cophenetic correlation'], ['d_{ij}', 'true distance of rows i and j'], [t`\bar d, \bar t`, 'means over all pairs']] },
  ],
  derive: [
    { tex: t`E(A) = \sum_{i \in A} \lVert x_i - m \rVert^2, \qquad \frac{\partial E}{\partial m} = -2 \sum_{i \in A} (x_i - m)`, say: 'Begin with one group and any middle point m. The derivative by m sums up the ways from m to the rows.' },
    { tex: t`\frac{\partial E}{\partial m} = 0 \;\Longleftrightarrow\; m = \mu_A = \frac{1}{|A|} \sum_{i \in A} x_i`, say: 'The derivative is zero at the mean and only there. The second derivative is 2|A|, which is positive, so this is the lowest point.' },
    { tex: t`\sum_{i \in A} \lVert x_i - m \rVert^2 = \sum_{i \in A} \lVert x_i - \mu_A \rVert^2 + 2 (\mu_A - m)^\top \underbrace{\sum_{i \in A} (x_i - \mu_A)}_{=\,0} + |A|\, \lVert \mu_A - m \rVert^2`, say: 'For any other middle point write each way as x − μ plus μ − m and multiply out. The mixed term vanishes because of the line before.' },
    { tex: t`E(A \cup B) = E(A) + E(B) + |A|\, \lVert \mu_A - \mu \rVert^2 + |B|\, \lVert \mu_B - \mu \rVert^2, \qquad \mu = \frac{|A| \mu_A + |B| \mu_B}{|A| + |B|}`, say: 'Use it twice, with the common mean of both groups as the middle point.' },
    { tex: t`\mu_A - \mu = \frac{|B|}{|A| + |B|} (\mu_A - \mu_B), \qquad \mu_B - \mu = -\frac{|A|}{|A| + |B|} (\mu_A - \mu_B)`, say: 'The common mean lies on the line between both means, nearer to the larger group.' },
    { tex: t`\Delta = \frac{|A|\,|B|^2 + |B|\,|A|^2}{(|A| + |B|)^2}\, \lVert \mu_A - \mu_B \rVert^2 = \frac{|A|\,|B|}{|A| + |B|}\, \lVert \mu_A - \mu_B \rVert^2`, say: 'What the join adds to the squares. Ward joins the pair with the smallest Δ. The height is d = √(2Δ), so that two single rows have their plain distance.' },
    { tex: t`\lVert \mu - \mu_C \rVert^2 = \frac{|A|}{|A|+|B|} \lVert \mu_A - \mu_C \rVert^2 + \frac{|B|}{|A|+|B|} \lVert \mu_B - \mu_C \rVert^2 - \frac{|A|\,|B|}{(|A|+|B|)^2} \lVert \mu_A - \mu_B \rVert^2`, say: 'The way from a third group C to the common mean. It is the same calculation again: the rows are now the two means with the weights |A| and |B|.' },
    { tex: t`d_{(AB)C}^2 = \frac{2\, (|A|+|B|)\, |C|}{|A|+|B|+|C|}\, \lVert \mu - \mu_C \rVert^2 = \frac{(|A|+|C|)\, d_{AC}^2 + (|B|+|C|)\, d_{BC}^2 - |C|\, d_{AB}^2}{|A|+|B|+|C|}`, say: 'Multiply by 2(|A| + |B|)|C| / N and write every squared way as its own d². No mean is left in the formula, so the table of distances is all that is needed.' },
    { tex: t`d_{AB} \le d_{AC} \le d_{BC} \;\Longrightarrow\; d_{(AB)C}^2 \ge \frac{(|A|+|C|) + (|B|+|C|) - |C|}{|A|+|B|+|C|}\, d_{AC}^2 = d_{AC}^2`, say: 'Put the smaller d² in for the larger one, and for the one that is taken away. So a joined group is never nearer to C than its nearer half was. For minimum, maximum and mean this is clear at once.' },
    { tex: t`A, B \text{ nearest to each other} \;\Longrightarrow\; \text{they stay so until they are joined}`, say: 'Joins elsewhere bring nothing nearer to A or B. So it does not matter when such a pair is joined, and the chain may join it at once. Sorted by height, both ways give the same tree. Only when distances are equal several trees are right, and each way may pick another one.' },
  ],
  flow: {
    say: 'There is no differential equation here. No number is turned a little at a time: the run jumps from n groups to n − 1, and a pair that was joined is never parted again. The calculus that is really there is one condition. The middle of a group lies where the derivative of its sum of squares is zero, and Ward\'s distance and its update follow from that.',
  },
  ways: {
    table: { say: 'Every group remembers its nearest neighbour. The smallest of these distances is the next join, so the heights come in order and the tree grows from low to high.', good: 'The next join is always the best one, and the run can end as soon as enough groups are left.', bad: 'When many groups lose their nearest neighbour at once, their lines of the table are read again. In the worst case that takes n³ steps.' },
    chain: { say: 'The chain follows nearest neighbours and joins a pair as soon as both agree. For n rows it looks for a nearest neighbour at most 3(n − 1) times.', good: 'Never more than some n² steps, whatever the data look like.', bad: 'The joins come in another order and have to be sorted. Distances between means or medians, where heights can fall, are not possible.' },
  },
  cost: { train: 'O(n^2 D + n^2)', predict: 'O(nD)', memory: 'O(n^2)', say: 'The table of distances decides everything: 100 MB for 5,000 rows, 400 MB for 10,000. Both ways took about 1.3 seconds of processor time for 5,000 rows here. A new row goes with the row it is nearest to.' },
  good: [
    'One run gives the groups for every k. On the blobs the cut for 2 groups leaves one blob alone and joins the other two.',
    'The tree shows groups inside groups, which one list of labels can\'t.',
    'The distance of the nearest two rows follows rings and arms: it found both groups without a mistake in 24 of 25 tables of two rings, and in all 25 of two spirals.',
    'There is no chance in it. The same table always gives the same tree. In another order the rows give another tree only when some distances are equal, as on a grid.',
  ],
  bad: [
    'A join is never undone. A wrong one near the bottom stays in every cut above it.',
    'The table needs memory for every pair of rows, so 5,000 rows are the most here.',
    'The nearest two rows are one weak bridge: on the three blobs of this page they give groups of 298, 1 and 1 rows, and an adjusted Rand index of 0.00. The other three reach 1.00. As a mean of 25 such tables it is 0.63 against 0.98 for Ward.',
    'Ward looks for round groups. On the two rings its index is nearly 0.',
  ],
  mistakes: [
    'Choosing the distance between groups by habit. It matters more than the number of groups.',
    'Reading the order of the rows below the tree as nearness. Only the height where two rows meet says how far apart they are, every join could be drawn mirrored.',
    'Trusting the longest gap alone. On the penguins it gives 2 groups, and there are 3 species.',
    'Taking a high cophenetic correlation as proof of good groups. On the two rings the right answer has 0.56, and Ward with its wrong one has 0.61.',
    'Forgetting the scale of the columns. Weight in grams then drowns length in millimetres.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(2)
X = np.concatenate([rng.normal(c, 1.0, size=(30, 2)) for c in ([-4, 0], [0, 4], [4, 0])])
n, k = len(X), 3

# Ward starts from squared distances
D = ((X[:, None] - X[None]) ** 2).sum(axis=2)
np.fill_diagonal(D, np.inf)
size, rows = np.ones(n), {i: [i] for i in range(n)}
heights = []

while len(rows) > k:                                  # go down to 1 for the whole tree
    a, b = divmod(D.argmin(), n)                      # the closest pair of all
    heights.append(np.sqrt(D[a, b]))
    total = size[a] + size[b] + size
    new = ((size[a] + size) * D[a] + (size[b] + size) * D[b] - size * D[a, b]) / total
    D[b], D[:, b] = new, new                          # b is the joined group now
    D[a], D[:, a], D[b, b] = np.inf, np.inf, np.inf   # and a is gone
    size[b] += size[a]
    rows[b] += rows.pop(a)

answer = np.zeros(n, dtype=int)
for g, members in enumerate(rows.values()):
    answer[members] = g
print('rows in each group:', np.bincount(answer))
print('last heights:', np.round(heights[-3:], 2))`,
    library: `import numpy as np
from scipy.cluster.hierarchy import fcluster, linkage

rng = np.random.default_rng(2)
X = np.concatenate([rng.normal(c, 1.0, size=(30, 2)) for c in ([-4, 0], [0, 4], [4, 0])])

tree = linkage(X, method='ward')                      # one line for each join: a, b, height, rows
answer = fcluster(tree, 3, criterion='maxclust') - 1
print('rows in each group:', np.bincount(answer))
print('last heights:', tree[-3:, 2].round(2))

# scipy.cluster.hierarchy.dendrogram(tree) draws it with matplotlib`,
    libraryName: 'scipy',
    way: 'table',
    params: { linkage: 'ward', k: 3, scale: false },
    same: 'labels',
    near: 0,
  },
  stage: {
    sets: ['blobs', 'blobs-stretched', 'circles', 'penguins'], set: 'blobs', way: 'table', show: [0, 1], views: ['plane', 'plane:tree', 'matrix', 'bars', 'values'], params: {},
    names: { class: 'Group', values: { loss: 'Mean squared distance to the middle of the group', height: 'Height of the join' } },
  },
  large: null,
  related: ['k-means', 'spectral-clustering', 'dbscan', 'gaussian-mixture'],
  sources: [
    { title: 'J. H. Ward: Hierarchical grouping to optimize an objective function (1963)', url: 'https://doi.org/10.1080/01621459.1963.10500845' },
    { title: 'G. N. Lance, W. T. Williams: A general theory of classificatory sorting strategies, 1. Hierarchical systems (1967)', url: 'https://doi.org/10.1093/comjnl/9.4.373' },
    { title: 'D. Müllner: Modern hierarchical, agglomerative clustering algorithms (2011)', url: 'https://arxiv.org/abs/1109.2378' },
    { title: 'F. Murtagh, P. Legendre: Ward\'s hierarchical clustering method: clustering criterion and agglomerative algorithm (2011)', url: 'https://arxiv.org/abs/1111.6285' },
    { title: 'scipy: linkage', url: 'https://docs.scipy.org/doc/scipy/reference/generated/scipy.cluster.hierarchy.linkage.html' },
    { title: 'scikit-learn: Hierarchical clustering', url: 'https://scikit-learn.org/stable/modules/clustering.html#hierarchical-clustering' },
  ],
};
