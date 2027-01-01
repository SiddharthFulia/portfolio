const t = String.raw;

export default {
  slug: 'k-means',
  title: 'K-means',
  also: ['Lloyd\'s algorithm'],
  family: 'clustering',
  level: 1,
  about: 'Finds k groups: every row goes to its nearest centre, every centre to the middle of its rows.',
  idea: [
    'You have rows without any label, and you suspect that they form groups. K-means looks for a number of groups that you choose. Each group has a centre, a point in the middle of its rows.',
    'It repeats two steps. First every row joins the centre that is nearest to it. Then every centre moves to the mean of the rows that joined. After some rounds no row changes its centre any more.',
    'The result depends on where the centres begin. So the search is repeated from several starts, and the result with the smallest distances is kept.',
  ],
  phases: [
    { id: 'place', title: 'Place the centres', say: 'The first centre is a random row. With k-means++ each further one is again a row, and rows far from all centres are more likely to be picked. Distances count in standard deviations, as long as the columns are brought to one scale.', eq: ['chance', 'objective'] },
    { id: 'assign', title: 'Assign', say: 'Each row looks for its nearest centre. The colours and the areas in the picture show who belongs where. The error can\'t rise, since nobody takes a farther centre.', eq: ['nearest'], ways: ['plusplus', 'random'] },
    { id: 'move', title: 'Move', say: 'Each centre goes to the mean of its rows. No other point has a smaller sum of squared distances to them, so the error falls again. A centre without rows jumps to the row that is farthest from its own centre.', eq: ['mean'], ways: ['plusplus', 'random'] },
    { id: 'nudge', title: 'Pull by a batch', say: 'A few random rows are drawn. Each one pulls its nearest centre towards itself, less and less the more rows this centre has seen.', eq: ['nudge'], ways: ['mini'] },
    { id: 'again', title: 'Try another start', say: 'The same search runs again from other first centres. The best result so far is kept.', eq: ['objective'], ways: ['plusplus', 'random'] },
    { id: 'done', title: 'Done', say: 'No centre moves any more, or the rounds are used up. A new row belongs to the centre that is nearest to it.', eq: ['objective'] },
  ],
  math: [
    { id: 'objective', title: 'What is made small', tex: t`J(\mu_1, \dots, \mu_k) = \frac{1}{n} \sum_{i=1}^{n} \min_{j} \lVert x_i - \mu_j \rVert^2`, say: 'The mean squared distance from each row to its nearest centre. Small means tight groups.', signs: [['J', 'the error, also called inertia when it is a sum and not a mean'], ['x_i', 'row i'], [t`\mu_j`, 'centre j'], ['k', 'number of centres'], ['n', 'number of rows']] },
    { id: 'nearest', title: 'Which centre a row joins', tex: t`z_i = \arg\min_{j} \lVert x_i - \mu_j \rVert^2, \qquad \lVert x_i - \mu_j \rVert^2 = \sum_{l=1}^{d} (x_{il} - \mu_{jl})^2`, say: 'The square saves the root and changes nothing about who is nearest. Ties go to the lower number.', signs: [['z_i', 'number of the centre of row i'], ['i', 'the row'], ['j', 'the centre'], [t`\lVert x_i - \mu_j \rVert`, 'distance from row i to centre j'], ['d', 'number of columns']] },
    { id: 'mean', title: 'Where a centre goes', tex: t`\mu_j = \frac{1}{n_j} \sum_{i:\, z_i = j} x_i`, say: 'The plain mean of its rows, column by column. This gave the method its name.', signs: [['n_j', 'number of rows of centre j'], ['j', 'the centre']] },
    { id: 'chance', title: 'The start of k-means++', tex: t`P(\text{row } i) = \frac{D(x_i)^2}{\sum_{m} D(x_m)^2}, \qquad D(x) = \min_{j} \lVert x - \mu_j \rVert`, say: 'The chance to become the next centre grows with the squared distance to the nearest centre so far.', signs: [['D(x)', 'distance to the nearest centre that is placed already'], ['P', 'chance to be picked']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`\frac{\partial J}{\partial \mu_{jl}} = \frac{2}{n} \sum_{i:\, z_i = j} (\mu_{jl} - x_{il}) = \frac{2 n_j}{n} \left( \mu_{jl} - \bar x_{jl} \right)`, say: 'Each centre feels a pull towards the mean of its own rows, in every column for itself.', signs: [[t`\bar x_{jl}`, 'mean of column l over the rows of centre j']] },
    { id: 'nudge', title: 'The step with single rows', tex: t`n_j \leftarrow n_j + 1, \qquad \mu_j \leftarrow \mu_j + \frac{1}{n_j} (x_i - \mu_j)`, say: 'The rate 1 divided by the rows seen makes the centre the running mean of all rows that ever pulled at it.', signs: [['n_j', 'rows that have pulled at centre j so far'], ['1 / n_j', 'learning rate of this centre, it falls with every row']] },
  ],
  derive: [
    { tex: t`J(\mu, z) = \frac{1}{n} \sum_{i} \lVert x_i - \mu_{z_i} \rVert^2`, say: 'Write the choice of a centre as a second unknown z. K-means makes this small in two turns: first z with fixed centres, then the centres with fixed z.' },
    { tex: t`z_i = \arg\min_j \lVert x_i - \mu_j \rVert^2`, say: 'With fixed centres each row stands in one term of its own. So each row can take its best centre without asking the others.' },
    { tex: t`J = \frac{1}{n} \sum_{j} \sum_{i:\, z_i = j} \sum_{l} (x_{il} - \mu_{jl})^2`, say: 'With fixed z sort the sum by centres and write out the columns. Each coordinate of each centre appears only in its own terms.' },
    { tex: t`\frac{\partial J}{\partial \mu_{jl}} = \frac{1}{n} \sum_{i:\, z_i = j} 2 (x_{il} - \mu_{jl}) \cdot (-1) = \frac{2}{n} \Big( n_j \mu_{jl} - \sum_{i:\, z_i = j} x_{il} \Big)`, say: 'The chain rule: the derivative of the square times the derivative of the inside, which is minus one.' },
    { tex: t`\frac{\partial J}{\partial \mu_{jl}} = 0 \;\Longrightarrow\; \mu_{jl} = \frac{1}{n_j} \sum_{i:\, z_i = j} x_{il}`, say: 'Set it to zero and solve: the mean.' },
    { tex: t`\frac{\partial^2 J}{\partial \mu_{jl}^2} = \frac{2 n_j}{n} > 0, \qquad \frac{\partial^2 J}{\partial \mu_{jl}\, \partial \mu_{pq}} = 0 \text{ else}`, say: 'The second derivatives are positive and do not mix, so the mean is the lowest point and not the highest.' },
    { tex: t`J(\mu^{(r+1)}, z^{(r+1)}) \le J(\mu^{(r)}, z^{(r+1)}) \le J(\mu^{(r)}, z^{(r)})`, say: 'Neither turn can raise the error. There are only finitely many ways to share n rows among k centres, so the search ends. It ends at a place where small moves of the centres do not help, unless a row stands exactly halfway between two centres. That place need not be the best one of all.' },
  ],
  flow: {
    tex: t`\frac{d\mu_j}{dt} = -\frac{\partial J}{\partial \mu_j} = \frac{2 n_j}{n} (\bar x_j - \mu_j) \;\Longrightarrow\; \mu_j(t) = \bar x_j + e^{-2 n_j t / n} \left( \mu_j(0) - \bar x_j \right)`,
    say: 'Let the centres flow downhill. As long as no row changes its centre, the equation is solved exactly: each centre runs in a straight line to the mean of its rows and comes closer like an exponential, large groups faster. K-means does not follow the flow step by step. It jumps to the end of it at once, which is also the step of Newton\'s method, because the slope divided by the curvature 2nⱼ/n is just the way to the mean. Then the rows choose again, and a new flow begins. The picture shows where centre 1 would be pulled from any place while the other centres stand still.',
    signs: [[t`\bar x_j`, 'mean of the rows of centre j'], ['t', 'time of the flow'], ['n_j / n', 'share of the rows that centre j has']],
    view: 'flow',
  },
  ways: {
    plusplus: { say: 'The first centres are spread over the data. On average the error is at most 8(ln k + 2) times the best possible one. For 3 centres that is 25 times, and a random start can\'t promise any number. In practice it is far closer: 1.2 times on Six blobs.', good: 'With six centres on Six blobs 81 of 100 single starts end at the best place.', bad: 'To place each centre all rows are looked at once more.' },
    random: { say: 'Any k different rows are the first centres. Two of them may fall into the same group, and then another group gets none.', good: 'Quick to place, and with few well parted groups nearly as good: 96 of 100 starts on Three blobs.', bad: 'With six centres on Six blobs only 69 of 100 single starts end at the best place.' },
    mini: { say: 'The start is that of k-means++ and looks at all rows. Then a batch of random rows pulls at the centres, and the next batch. In a large table most rows never pull.', good: 'With 200,000 rows and 10 centres, 300 batches of 1,024 rows end 2.4 % above the error of all rows, in a tenth of the time (mean of 12 starts).', bad: 'The centres never stand quite still, and there are no further starts.' },
  },
  cost: { train: t`O(n\,k\,d\,r)`, predict: t`O(k\,d)`, memory: t`O(n\,d)`, say: 'Every one of r rounds compares n rows with k centres over d columns. The number of rounds is mostly small. Half of 1,000 starts with k-means++ needed at most 3 on Three blobs and at most 7 on Six blobs, where the longest took 68.' },
  good: [
    'Round groups of similar size, with many rows.',
    'The result is easy to explain: k typical rows, one for each group.',
    'A new row is placed at once, by k distances.',
  ],
  bad: [
    'Long, leaning or bent groups. On Two moons it agrees with the truth only by an adjusted Rand index of 0.45, where 1 is a perfect match and 0 is chance.',
    'Groups of very different width: the wide one loses its edge to its neighbours.',
    'Single rows far outside pull a centre away from its group.',
  ],
  mistakes: [
    'Leaving the columns as they are. On the penguins the adjusted Rand index is 0.80 with one scale and 0.32 without, because the weight in grams drowns the lengths.',
    'Trusting a single start. On Six blobs with 6 centres one start in five misses the best place, and its error is then twice as large.',
    'Choosing k by the smallest error. The best possible error falls with every centre: 2.00, 1.11, 0.28, 0.24, 0.21 for k = 1 to 5 on Three blobs. Look for the bend, here at 3.',
    'Reading groups into data that have none. K-means always gives k of them.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(4)
X = np.concatenate([rng.normal(centre, 0.6, size=(80, 2)) for centre in [(0, 0), (4, 1), (1, 5)]])

def kmeans(X, k, rng):
    # k-means++: rows far from all centres are picked more often
    centres = X[[rng.integers(len(X))]]
    while len(centres) < k:
        D2 = ((X[:, None] - centres) ** 2).sum(-1).min(1)
        centres = np.vstack([centres, X[rng.choice(len(X), p=D2 / D2.sum())]])
    for _ in range(100):
        d2 = ((X[:, None] - centres) ** 2).sum(-1)      # rows x centres
        label = d2.argmin(1)
        new = np.array([X[label == j].mean(0) if (label == j).any() else centres[j] for j in range(k)])
        if np.allclose(new, centres, rtol=0, atol=1e-12):
            break
        centres = new
    return d2.min(1).mean(), label, centres

error, label, centres = min((kmeans(X, 3, rng) for _ in range(10)), key=lambda r: r[0])
print('mean squared distance:', error.round(4))
print(centres.round(3))

answer = label`,
    library: `import numpy as np
from sklearn.cluster import KMeans

rng = np.random.default_rng(4)
X = np.concatenate([rng.normal(centre, 0.6, size=(80, 2)) for centre in [(0, 0), (4, 1), (1, 5)]])

model = KMeans(n_clusters=3, n_init=10, random_state=0).fit(X)
print('mean squared distance:', round(model.inertia_ / len(X), 4))
print(model.cluster_centers_.round(3))

answer = model.labels_`,
    way: 'plusplus',
    params: { k: 3, scale: false, starts: 10 },
    same: 'labels',
    near: 1e-9,
  },
  stage: { sets: ['blobs', 'blobs-stretched', 'penguins', 'blobs-large'], set: 'blobs', way: 'plusplus', show: [0, 1], views: ['plane', 'bars', 'flow', 'values'], params: { k: 3 }, names: { class: 'Centre', values: { loss: 'Mean squared distance', moved: 'Way of all centres' } } },
  large: { server: 'mixture-large', gpu: 'mixture-large' },
  related: ['gaussian-mixture', 'dbscan', 'hierarchical-clustering', 'mean-shift', 'spectral-clustering'],
  sources: [
    { title: 'S. Lloyd: Least squares quantization in PCM (1982)', url: 'https://doi.org/10.1109/TIT.1982.1056489' },
    { title: 'D. Arthur, S. Vassilvitskii: k-means++, the advantages of careful seeding (2007)', url: 'https://theory.stanford.edu/~sergei/papers/kMeansPP-soda.pdf' },
    { title: 'L. Bottou, Y. Bengio: Convergence properties of the k-means algorithms (1994)', url: 'https://papers.neurips.cc/paper/1994/hash/a1140a3d0df1c81e24ae954d935e8926-Abstract.html' },
    { title: 'D. Sculley: Web-scale k-means clustering (2010)', url: 'https://doi.org/10.1145/1772690.1772862' },
    { title: 'scikit-learn: K-means', url: 'https://scikit-learn.org/stable/modules/clustering.html#k-means' },
  ],
};
