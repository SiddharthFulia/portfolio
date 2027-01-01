const t = String.raw;

export default {
  slug: 't-sne',
  title: 't-SNE',
  also: ['t-distributed stochastic neighbour embedding', 'Barnes-Hut t-SNE'],
  family: 'reduction',
  level: 3,
  about: 'Draws a flat map of a wide table: near rows pull each other together, all rows push each other apart.',
  idea: [
    'Your table has many columns, and you want to see all rows in one picture. t-SNE gives every row a place on a flat map, so that rows that are near each other in the table are near each other on the map too.',
    'It works like bodies that pull and push. First every row finds out who its neighbours are. Then all rows start in one dot, neighbours pull each other together, every row pushes every other one away, and the rows move until the forces balance.',
    'A flat map can\'t keep everything. Around one point there is room for many equal neighbours in 64 directions, but for few of them in two. So t-SNE takes care of the near rows and gives up on the far ones: who lies beside whom can be read, how large a group is or how far two groups are apart can not.',
  ],
  phases: [
    { id: 'start', title: 'Start as a dot', say: 'All rows begin within a tiny dot. By default it has the shape of the two widest directions of the table, so that the large order of the groups is given from the start and does not depend on chance.', eq: ['student'] },
    { id: 'width', title: 'Find the width', say: 'Each row looks at the others through a bell curve. Its width is searched so that the wanted number of neighbours counts. A row in a crowd ends with a narrow curve, a lonely one with a wide curve. Every column is brought to the same scale before, unless you switch that off. Pictures stay as they are.', eq: ['bell', 'perplexity'] },
    { id: 'join', title: 'Join both views', say: 'Row i may care for row j more than the other way round. The mean of both views is the share of the pair, and all shares together add up to 1.', eq: ['join'] },
    { id: 'squeeze', title: 'Pull hard', say: 'In the first quarter of the rounds all pulls count many times. Rows of one group find each other while the map is still small and nobody stands in the way. At first nothing seems to happen: the dot grows, but it starts very small.', eq: ['squeeze', 'step'] },
    { id: 'settle', title: 'Settle', say: 'Now pulls count once. The groups get room, and inside each group the rows sort themselves. The divergence falls fast and then more and more slowly.', eq: ['slope', 'step', 'tree'] },
    { id: 'done', title: 'Done', say: 'Pull and push are nearly in balance, and more rounds change little: on the digits, with all other settings as they are, 400 rounds give 0.754 and 2,000 give 0.725. What is left of the divergence is the part of the neighbourhoods that does not fit onto a flat map.', eq: ['objective'] },
  ],
  math: [
    { id: 'bell', title: 'How much row i cares for row j', tex: t`p_{j \mid i} = \frac{\exp\left( -\lVert x_i - x_j \rVert^2 / 2\sigma_i^2 \right)}{\sum_{k \ne i} \exp\left( -\lVert x_i - x_k \rVert^2 / 2\sigma_i^2 \right)}, \qquad p_{i \mid i} = 0`, say: 'A bell curve around row i, divided by its sum. So the shares that row i gives away add up to 1.', signs: [[t`p_{j \mid i}`, 'share that row i gives to row j'], ['x_i', 'row i of the table'], [t`\sigma_i`, 'width of the bell curve of row i']] },
    { id: 'perplexity', title: 'How many neighbours count', tex: t`H_i = -\sum_{j} p_{j \mid i} \ln p_{j \mid i}, \qquad e^{H_i} = u`, say: 'The power of e is the perplexity. If m rows got equal shares and all others nothing, it would be exactly m. The width of each row is searched until the perplexity is the wanted one. With n rows it is at most (n − 1)/3, whatever the slider says.', signs: [['H_i', 'entropy of the shares of row i'], ['u', 'perplexity you choose'], [t`\sigma_i`, 'width that belongs to it']] },
    { id: 'join', title: 'The share of a pair', tex: t`p_{ij} = \frac{p_{j \mid i} + p_{i \mid j}}{2n}, \qquad \sum_{i \ne j} p_{ij} = 1`, say: 'Every row gives away 1/n in all, so a row far from everybody still has somebody who holds it.', signs: [[t`p_{ij}`, 'share of the pair in the table'], [t`p_{j \mid i}`, 'share that row i gives'], [t`p_{i \mid j}`, 'share that row j gives'], ['n', 'number of rows']] },
    { id: 'student', title: 'The same on the map', tex: t`w_{ij} = \frac{1}{1 + \lVert y_i - y_j \rVert^2}, \qquad q_{ij} = \frac{w_{ij}}{Z}, \qquad Z = \sum_{k \ne l} w_{kl}`, say: 'On the map the bell curve is replaced by Student\'s t curve with one degree of freedom, which gave the method its t. It falls slowly, so rows that are only fairly near in the table may lie far apart on the map at little cost.', signs: [['y_i', 'place of row i on the map'], [t`w_{ij}`, 'weight of a pair on the map'], [t`q_{ij}`, 'share of the pair on the map'], ['Z', 'sum of all weights']] },
    { id: 'objective', title: 'What is made small', tex: t`C(y_1, \dots, y_n) = \sum_{i \ne j} p_{ij} \ln \frac{p_{ij}}{q_{ij}}`, say: 'The Kullback-Leibler divergence. A pair that is near in the table and far on the map costs much. The other way round costs little, because there p is small.', signs: [['C', 'divergence, 0 only if the map has all shares right'], [t`p_{ij}`, 'share of the pair in the table'], [t`q_{ij}`, 'share of the pair on the map']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`\frac{\partial C}{\partial y_i} = 4 \sum_{j \ne i} (p_{ij} - q_{ij})\, w_{ij}\, (y_i - y_j), \qquad q_{ij} = \frac{w_{ij}}{Z}`, say: 'Every other row pulls where p is larger than q, and pushes where q is larger.', signs: [[t`\partial C / \partial y_i`, 'slope for the two numbers of row i'], ['Z', 'sum of all weights'], [t`w_{ij}`, 'weight of the pair on the map']] },
    { id: 'squeeze', title: 'The first quarter of the rounds', tex: t`g_i = 4 \sum_{j \ne i} (\alpha\, p_{ij} - q_{ij})\, w_{ij}\, (y_i - y_j), \qquad \eta = \frac{\rho\, n}{4 \alpha}`, say: 'All pulls are multiplied, all pushes stay. The step length is divided by the same number, so the pulls move the rows as far as later.', signs: [[t`\alpha`, 'how many times the pulls count'], ['g_i', 'direction that is used in place of the slope'], [t`\eta`, 'step length'], [t`\rho`, 'step length you choose'], ['n', 'number of rows']] },
    { id: 'step', title: 'One round', tex: t`v \leftarrow \mu v - \eta\, \gamma \frac{\partial C}{\partial y}, \qquad y \leftarrow y + v, \qquad \eta = \frac{\rho\, n}{4}`, say: 'The rows have momentum. Each of the 2n numbers also has its own factor γ: it grows by 0.2 as long as the number still runs downhill, and is multiplied by 0.8 once it has run past the valley.', signs: [['v', 'speed of the row'], [t`\mu`, 'momentum: 0.5 in the first quarter, then 0.8'], [t`\eta`, 'step length'], [t`\gamma`, 'own factor of each number, never below 0.01'], [t`\rho`, 'step length you choose']] },
    { id: 'tree', title: 'The short cut with squares', tex: t`\sum_{j \in S} w_{ij}^2 (y_i - y_j) \approx n_S\, w_{iS}^2\, (y_i - \bar y_S) \quad \text{if} \quad \frac{s}{\lVert y_i - \bar y_S \rVert} < \theta`, say: 'The map is cut into four squares, each of them again into four, until every square holds few rows. Seen from far away a square counts as one body in its middle. Only the nearest 3u rows pull, all others have a p of almost 0.', signs: [['S', 'a square'], ['n_S', 'rows inside'], [t`\bar y_S`, 'middle of the rows inside'], ['s', 'length of its side'], [t`\theta`, 'opening: larger means quicker and coarser']] },
  ],
  derive: [
    { tex: t`C = \sum_{k \ne l} p_{kl} \ln p_{kl} - \sum_{k \ne l} p_{kl} \ln w_{kl} + \ln Z \sum_{k \ne l} p_{kl}`, say: 'Put q = w/Z into the divergence and split the logarithm. The first sum does not depend on the map, and the last sum is 1. What is left to differentiate is −Σ p ln w + ln Z.' },
    { tex: t`\frac{\partial w_{ij}}{\partial y_i} = -\frac{2 (y_i - y_j)}{\left( 1 + \lVert y_i - y_j \rVert^2 \right)^2} = -2\, w_{ij}^2\, (y_i - y_j)`, say: 'The chain rule for 1/(1 + s) with s the squared distance: first −1/(1 + s)², then the derivative of s, which is 2(yᵢ − yⱼ).' },
    { tex: t`-\frac{\partial}{\partial y_i} \sum_{k \ne l} p_{kl} \ln w_{kl} = -2 \sum_{j \ne i} p_{ij} \frac{1}{w_{ij}} \frac{\partial w_{ij}}{\partial y_i} = 4 \sum_{j \ne i} p_{ij}\, w_{ij}\, (y_i - y_j)`, say: 'The place of row i stands in the pairs (i, j) and (j, i). Both give the same, hence the 2. This is the pull.' },
    { tex: t`\frac{\partial \ln Z}{\partial y_i} = \frac{1}{Z} \cdot 2 \sum_{j \ne i} \left( -2\, w_{ij}^2\, (y_i - y_j) \right) = -4 \sum_{j \ne i} q_{ij}\, w_{ij}\, (y_i - y_j)`, say: 'Z holds each pair twice as well. One of the two w becomes q when it is divided by Z. This is the push.' },
    { tex: t`\frac{\partial C}{\partial y_i} = 4 \sum_{j \ne i} (p_{ij} - q_{ij})\, w_{ij}\, (y_i - y_j)`, say: 'Add both. The slope vanishes where the pulls and the pushes on every row are in balance.' },
    { tex: t`\sum_{i} \frac{\partial C}{\partial y_i} = 4 \sum_{i \ne j} (p_{ij} - q_{ij})\, w_{ij}\, (y_i - y_j) = 0`, say: 'For each pair the term of (i, j) is the opposite of the term of (j, i). Nothing pushes from outside, so the plain slope never moves the middle of the map. The factors γ of the step break this balance, and the middle drifts a little.' },
    { tex: t`\beta = \frac{1}{2\sigma_i^2}, \quad D_j = \lVert x_i - x_j \rVert^2: \qquad H_i = \ln \sum_{j} e^{-\beta D_j} + \beta \langle D \rangle, \qquad \langle D \rangle = \sum_j p_{j \mid i} D_j`, say: 'Now the search of the width. Put ln p = −βD − ln Σ into the entropy.' },
    { tex: t`\frac{\partial H_i}{\partial \beta} = -\langle D \rangle + \langle D \rangle + \beta \frac{\partial \langle D \rangle}{\partial \beta} = -\beta \left( \langle D^2 \rangle - \langle D \rangle^2 \right) < 0`, say: 'The derivative of the mean is minus the variance of the distances. So the entropy only falls when the curve gets narrower, and each perplexity has one width. Two exceptions have none: all distances are equal, or more than u rows share the nearest one.' },
    { tex: t`\ln \beta \leftarrow \ln \beta + \frac{H_i - \ln u}{\beta^2 \left( \langle D^2 \rangle - \langle D \rangle^2 \right)}`, say: 'Newton\'s method on ln β, since dH/d ln β = β dH/dβ. On the penguins a row needs 4 to 9 tries.' },
  ],
  flow: {
    tex: t`\frac{d y_i}{dt} = -\frac{\partial C}{\partial y_i} = 4 \sum_{j \ne i} (q_{ij} - p_{ij})\, w_{ij}\, (y_i - y_j), \qquad \frac{dC}{dt} = -\sum_i \left\lVert \frac{\partial C}{\partial y_i} \right\rVert^2 \le 0`,
    say: 'This is a true equation of motion: n bodies in a plane, a force between every two of them, and a divergence that can only fall. The rounds follow it in steps. With momentum the bodies get mass and friction, y″ + cy′ = −∂C/∂y with c = (1 − μ)/√η. At the very beginning all rows lie in a dot, every w is almost 1, and the equation is linear. Then each pattern of the dot grows or shrinks like an exponential, and the patterns in which neighbours stay together grow fastest. On the digits the dot grows a hundredfold in 22 rounds while the divergence stands still at 3.97, and then the map opens all at once. The picture shows the force on one row at any place of the map while all others stand still.',
    signs: [['y_i', 'place of row i'], ['t', 'time of the flow'], [t`p_{ij}`, 'share in the table'], [t`q_{ij}`, 'share on the map'], [t`w_{ij}`, 'weight of the pair on the map']],
    view: 'flow',
  },
  ways: {
    tree: { say: 'Squares that look small from a row push it as one body, and only its nearest rows pull, three times as many as the perplexity.', good: 'On 1,797 digits it needs about a quarter of the time of all pairs, and its push is 0.5 % off.', bad: 'Its divergence leaves out the far pairs: 0.754 on the digits. Counted over all pairs the same map has 0.707.' },
    exact: { say: 'Every pair pulls and pushes with its own share. Up to 3,000 rows even the tiny shares of far pairs are kept, above that only the near rows pull.', good: 'The lowest divergence, 0.696 on the digits, and the same numbers as scikit-learn has with its exact method.', bad: 'Time and memory grow with n²: twice the rows take four times as long.' },
  },
  cost: { train: t`O(r\,n \log n)`, predict: t`O(n\,d)`, memory: t`O(n\,u)`, say: 'For r rounds with the tree. All pairs take n² steps in each round and n² numbers of memory. Before the first round the nearest rows are searched, which for some thousand rows means to look at every pair once.' },
  good: [
    'Seeing the neighbours of a wide table in one picture. On the digits 59 % of the 10 nearest rows stay the 10 nearest. A flat shadow along the two widest directions keeps 12 %.',
    'Groups that lie on bent sheets, where a flat shadow of the table mixes everything.',
    'Checking a label: rows of another colour in the middle of a group are worth a look.',
  ],
  bad: [
    'Measuring on the map. Neither the size of a group nor the gap between two groups says much about the table.',
    'Placing new rows. The map has no formula, so here a new row goes between its nearest known rows. Of 359 digits that were kept back, about 98 % landed beside a row with the same digit, in the mean of 20 splits.',
    'Feeding the two numbers to another model. They belong to this one run.',
  ],
  mistakes: [
    'Reading the size of a group. In Blobs of different density the three groups are 0.18, 0.40 and 1 wide in the table. On the map they are 1, 0.78 and 0.96 wide: the narrowest one has become the widest.',
    'Reading the gap between two groups. The middles of the same three groups are 2.2, 2.4 and 1.9 apart in the table, on the map 42, 37 and 24. Another perplexity gives other gaps again.',
    'Leaving the columns as they are. On the penguins 98 % of the 10 nearest rows on the map have the same species with one scale, and 66 % without, because the weight in grams drowns the lengths.',
    'Trusting one picture. Look at several perplexities: with a very small one even pure noise forms clumps.',
    'Leaving out the early pull when the start is by chance. Over 40 starts on the digits the divergence was 0.81 on average, with it 0.76.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(3)
middles = rng.normal(0, 4, size=(3, 5))
X = np.concatenate([rng.normal(m, 1, size=(40, 5)) for m in middles])
n, perplexity = len(X), 20

# widths: halve the interval of ln(beta) until each row counts the wanted number of neighbours
D = ((X[:, None] - X[None]) ** 2).sum(-1)
P = np.zeros((n, n))
for i in range(n):
    others = np.arange(n) != i
    d = D[i, others] - D[i, others].min()
    low, high = -20.0, 20.0
    while high - low > 1e-12:
        beta = np.exp((low + high) / 2)
        p = np.exp(-beta * d)
        p /= p.sum()
        entropy = -np.sum(p * np.log(np.maximum(p, 1e-300)))
        low, high = ((low + high) / 2, high) if entropy > np.log(perplexity) else (low, (low + high) / 2)
    P[i, others] = p
P = (P + P.T) / (2 * n)

# start: the two widest directions, as small as a dot
Xc = X - X.mean(0)
Y = Xc @ np.linalg.svd(Xc, full_matrices=False)[2][:2].T
Y *= 1e-4 / Y[:, 0].std()

def weights(Y):
    w = 1 / (1 + ((Y[:, None] - Y[None]) ** 2).sum(-1))
    np.fill_diagonal(w, 0)
    return w, w / w.sum()

for rounds, pull, momentum in [(100, 12, 0.5), (300, 1, 0.8)]:
    v, gain, rate = np.zeros_like(Y), np.ones_like(Y), n / (4 * pull)
    for _ in range(rounds):
        w, Q = weights(Y)
        f = (pull * P - Q) * w
        slope = 4 * (f.sum(1)[:, None] * Y - f @ Y)     # sum over j of f_ij (y_i - y_j)
        gain = np.where(v * slope < 0, gain + 0.2, np.maximum(0.01, gain * 0.8))
        v = momentum * v - rate * gain * slope
        Y = Y + v

Q = weights(Y)[1]
off = ~np.eye(n, dtype=bool)
answer = np.sum(P[off] * np.log(np.maximum(P[off], 1e-300) / Q[off]))
print('divergence:', answer.round(4))`,
    library: `import numpy as np
from sklearn.manifold import TSNE, trustworthiness

rng = np.random.default_rng(3)
middles = rng.normal(0, 4, size=(3, 5))
X = np.concatenate([rng.normal(m, 1, size=(40, 5)) for m in middles])

model = TSNE(n_components=2, perplexity=20, init='pca', method='exact', random_state=0)
Y = model.fit_transform(X)
print('divergence:', round(model.kl_divergence_, 4))
print('trustworthiness:', round(trustworthiness(X, Y, n_neighbors=10), 4))

answer = model.kl_divergence_`,
    way: 'exact',
    params: { perplexity: 20, rounds: 400, scale: false },
    gives: 'kl',
    same: 'score',
    near: 0.01,
  },
  stage: { sets: ['digits', 'penguins', 'blobs-density', 'swiss-roll', 'wine'], set: 'digits', way: 'tree', show: [0, 1], views: ['plane', 'flow', 'series', 'bars', 'series:kept', 'values'], params: {}, names: { class: 'Class', values: { loss: 'Divergence', slope: 'Length of the slope' } } },
  large: { server: 'mixture-large', gpu: null },
  related: ['umap', 'pca', 'self-organising-map', 'kernel-pca', 'autoencoder', 'k-nearest-neighbours'],
  sources: [
    { title: 'L. van der Maaten, G. Hinton: Visualizing data using t-SNE (2008)', url: 'https://www.jmlr.org/papers/v9/vandermaaten08a.html' },
    { title: 'L. van der Maaten: Accelerating t-SNE using tree-based algorithms (2014)', url: 'https://jmlr.org/papers/v15/vandermaaten14a.html' },
    { title: 'M. Wattenberg, F. Viégas, I. Johnson: How to use t-SNE effectively (2016)', url: 'https://distill.pub/2016/misread-tsne/' },
    { title: 'D. Kobak, P. Berens: The art of using t-SNE for single-cell transcriptomics (2019)', url: 'https://doi.org/10.1038/s41467-019-13056-x' },
    { title: 'G. Linderman, S. Steinerberger: Clustering with t-SNE, provably (2019)', url: 'https://arxiv.org/abs/1706.02582' },
    { title: 'scikit-learn: t-SNE', url: 'https://scikit-learn.org/stable/modules/manifold.html#t-distributed-stochastic-neighbor-embedding-t-sne' },
  ],
};
