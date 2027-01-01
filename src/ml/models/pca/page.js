const t = String.raw;

export default {
  slug: 'pca',
  title: 'Principal component analysis',
  also: ['PCA', 'Karhunen-Loève transform'],
  family: 'reduction',
  level: 1,
  about: 'Finds the few directions along which the rows differ most, and describes each row by its place along them.',
  idea: [
    'You have rows with many columns, for example four measurements of each penguin. Often the columns go together: a heavy penguin also has long flippers. Then a few numbers say nearly as much as all of them.',
    'Principal component analysis looks for the direction along which the cloud of rows is longest. That is the first component. The second is the longest direction at right angles to it, and so on. Each row is then described by its place along the first few.',
    'The same directions also answer another question: if every row may only keep k numbers, which ones let you rebuild it best? Long directions keep much, short ones can be dropped.',
  ],
  phases: [
    { id: 'centre', title: 'Move to the middle', say: 'The mean of every column is taken away, so that directions start in the middle of the cloud. With the switch on, each column is also divided by its spread.', eq: ['centre'] },
    { id: 'covariance', title: 'Measure what goes together', say: 'For every pair of columns the mean of their product is taken. The result is a small square table, however many rows there are.', eq: ['covariance'], ways: ['eigen', 'power'] },
    { id: 'solve', title: 'Find all directions', say: 'The table is mirrored and turned until only its diagonal is left. The diagonal holds the variances, and all mirrors and turns together give the directions.', eq: ['eigen'], ways: ['eigen'] },
    { id: 'triangle', title: 'Turn into a triangle', say: 'The rows themselves are turned until a small triangle is left. Lengths and angles between the columns stay as they were, and nothing is squared.', eq: ['triangle'], ways: ['svd'] },
    { id: 'turn', title: 'Set two at right angles', say: 'Two rows of the triangle at a time are mixed by a turn, so that they stand at right angles. When all pairs do, each row points along a principal direction, and its length is the singular value.', eq: ['turn', 'singular'], ways: ['svd'] },
    { id: 'step', title: 'Multiply and shorten', say: 'A random direction is multiplied with the covariance and brought back to length 1. Each time it leans more towards the longest direction.', eq: ['power'], ways: ['power'] },
    { id: 'deflate', title: 'Take it out', say: 'The direction that was found is removed from the covariance. The longest one of what is left is the next component.', eq: ['deflate'], ways: ['power'] },
    { id: 'rows', title: 'Learn from one row', say: 'One row pulls the direction towards itself, as strongly as it already lies along it. The second part of the rule keeps the length near 1. No covariance is ever built. The angle in the sentences is measured to the exact answer, which is worked out only for comparing.', eq: ['oja'], ways: ['oja'] },
    { id: 'rebuild', title: 'Rebuild', say: 'Every row is put together again from its few numbers. What is missing is the variance along the directions that were dropped.', eq: ['rebuild'] },
  ],
  math: [
    { id: 'centre', title: 'Moving to the middle', tex: t`z_{ij} = \frac{x_{ij} - m_j}{s_j}, \qquad m_j = \frac{1}{n} \sum_{i=1}^{n} x_{ij}`, say: 'After this each column has the mean 0. Without scaling every s is 1.', signs: [['x_{ij}', 'value of column j in row i'], ['m_j', 'mean of column j'], ['s_j', 'standard deviation of column j, or 1'], ['z_{ij}', 'the value that is worked with'], ['n', 'number of rows']] },
    { id: 'covariance', title: 'The covariance', tex: t`C = \frac{1}{n} \sum_{i=1}^{n} z_i z_i^\top, \qquad C_{jl} = \frac{1}{n} \sum_{i=1}^{n} z_{ij} z_{il}`, say: 'The diagonal holds the variance of each column. An entry beside it is positive when two columns grow together. Here the sum is divided by n, scikit-learn divides by n − 1: the directions are the same, its variances are n / (n − 1) times as large.', signs: [['C', 'covariance, a d × d table'], ['z_i', 'row i after centring'], ['d', 'number of columns']] },
    { id: 'variance', title: 'What is made great', tex: t`w_1 = \arg\max_{\lVert w \rVert = 1} \frac{1}{n} \sum_{i=1}^{n} (w^\top z_i)^2 = \arg\max_{\lVert w \rVert = 1} w^\top C w`, say: 'The place of row i along w is the product of both. Its mean is 0, so the mean square is the variance along w.', signs: [['w', 'a direction of length 1'], [t`w^\top z_i`, 'place of row i along this direction']] },
    { id: 'eigen', title: 'The directions', tex: t`C v_c = \lambda_c v_c, \qquad \lambda_1 \ge \lambda_2 \ge \dots \ge \lambda_d \ge 0`, say: 'A principal direction is one that C only stretches and does not turn. How much it stretches is the variance along it.', signs: [['v_c', 'principal direction c, an eigenvector of C'], [t`\lambda_c`, 'variance along it, the eigenvalue']] },
    { id: 'triangle', title: 'From the rows to a triangle', tex: t`Z = QR, \qquad Z^\top Z = R^\top R`, say: 'Q only turns. So the triangle R, with d rows, has the same directions and singular values as all n rows.', signs: [['Z', 'all rows after centring, n × d'], ['Q', 'columns of length 1 at right angles'], ['R', 'triangle, d × d']] },
    { id: 'turn', title: 'Turning two rows to a right angle', tex: t`\cos\varphi = \frac{r_p^\top r_q}{\lVert r_p \rVert\, \lVert r_q \rVert}, \qquad \begin{pmatrix} r_p \\ r_q \end{pmatrix} \leftarrow \begin{pmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{pmatrix} \begin{pmatrix} r_p \\ r_q \end{pmatrix}, \qquad \tan 2\theta = \frac{2\, r_p^\top r_q}{\lVert r_q \rVert^2 - \lVert r_p \rVert^2}`, say: 'The angle θ is the one that makes the product of the two new rows 0. A later turn spoils this a little, so the pairs are gone through again, and the angles come to 90° very quickly.', signs: [['r_p', 'row p of the triangle'], [t`\varphi`, 'angle between the two rows'], [t`\theta`, 'how far they are turned into each other']] },
    { id: 'singular', title: 'Singular values', tex: t`Z = U S V^\top, \qquad \lambda_c = \frac{s_c^2}{n}`, say: 'The rows of Vᵀ are the principal directions. The variance follows from the singular value without ever forming the covariance.', signs: [['U', 'places of the rows, each column with length 1'], ['s_c', 'singular value c, on the diagonal of S'], ['V', 'the directions as columns']] },
    { id: 'power', title: 'Power iteration', tex: t`w_{t+1} = \frac{C w_t}{\lVert C w_t \rVert}`, say: 'Write w as a mix of the principal directions. Each round multiplies the part along direction c by its variance, so the greatest one wins.', signs: [['w_t', 'the direction after t rounds'], [t`\lVert C w_t \rVert`, 'its length after the product, in the end the variance along it']] },
    { id: 'deflate', title: 'Deflation', tex: t`C \leftarrow C - \lambda_c\, v_c v_c^\top`, say: 'This sets the variance along the direction that was found to 0 and leaves all others as they are.' },
    { id: 'oja', title: 'Oja\'s rule, for several directions', tex: t`w_j \leftarrow w_j + \eta_t\, y_j \Big( z - \sum_{l \le j} y_l w_l \Big), \qquad y_l = w_l^\top z`, say: 'One row z moves every direction. In the bracket stands what the directions up to j can\'t explain of this row, so direction j learns from the rest that the earlier ones leave.', signs: [['y_j', 'place of the row along direction j'], [t`\eta_t`, 'learning rate at step t']] },
    { id: 'rebuild', title: 'Rebuilding a row', tex: t`\hat z_i = \sum_{c=1}^{k} (v_c^\top z_i)\, v_c, \qquad \frac{1}{n} \sum_{i} \lVert z_i - \hat z_i \rVert^2 = \sum_{c > k} \lambda_c`, say: 'The mean squared error is the sum of the variances that were dropped. The share kept is the sum of the first k variances divided by the sum of all.', signs: [['k', 'number of directions kept'], [t`\hat z_i`, 'row i, rebuilt from k numbers']] },
  ],
  derive: [
    { tex: t`J(w) = \frac{1}{n} \sum_i \lVert z_i - w\,(w^\top z_i) \rVert^2`, say: 'Begin with rebuilding: each row is replaced by its place along one direction w. J is what gets lost. The length of w is left free for now.' },
    { tex: t`J(w) = \operatorname{tr} C - 2\, w^\top C w + \lVert w \rVert^2\, w^\top C w`, say: 'Multiply the square out and take the mean. The mean of zzᵀ is C, and the mean of the squared length of a row is the sum of the diagonal of C.' },
    { tex: t`\nabla J(w) = -4\, C w + 2 \lVert w \rVert^2\, C w + 2\,(w^\top C w)\, w`, say: 'The gradient of wᵀCw is 2Cw because C is symmetric, that of the squared length is 2w. The last two terms come from the product rule.' },
    { tex: t`\lVert w \rVert = 1: \quad \nabla J(w) = -2\,\big( C w - (w^\top C w)\, w \big)`, say: 'For a direction of length 1 two of the terms join. What is left is the part of Cw that stands at right angles to w.' },
    { tex: t`\nabla J(w) = 0 \;\Longleftrightarrow\; C w = \lambda w, \qquad \lambda = w^\top C w`, say: 'The slope is zero exactly at the eigenvectors. Multiplying with wᵀ from the left shows that the eigenvalue is the variance along w.' },
    { tex: t`J(v_c) = \operatorname{tr} C - \lambda_c`, say: 'Put an eigenvector in. The loss is smallest where the variance is greatest, so rebuilding well and spreading widely are the same aim.' },
    { tex: t`w = \cos\varphi\, v_a + \sin\varphi\, v_b: \quad J(w) = J(v_a) + (\lambda_a - \lambda_b) \sin^2\varphi`, say: 'Turn from one eigenvector a little towards another. If that one has more variance, the loss falls. So as long as λ₁ is greater than all others, only v₁ and −v₁ are valleys. From every other eigenvector a way leads down, and no search can get stuck in a wrong valley.' },
    { tex: t`(C - \lambda_1 v_1 v_1^\top)\, v_c = \begin{cases} 0 & c = 1 \\ \lambda_c v_c & c > 1 \end{cases}`, say: 'Eigenvectors stand at right angles, so taking the first one out changes nothing about the others. The same argument then gives the second direction.' },
    { tex: t`\operatorname{tr} C = \sum_{c=1}^{d} \lambda_c \;\Longrightarrow\; \frac{1}{n} \sum_i \lVert z_i - \hat z_i \rVert^2 = \sum_{c=k+1}^{d} \lambda_c`, say: 'With k directions the loss goes down by each of their variances. Only those of the dropped directions remain.' },
    { tex: t`\mathbb{E}\big[\, y\,(z - y\,w) \,\big] = C w - (w^\top C w)\, w, \qquad y = w^\top z`, say: 'The step of Oja\'s rule for one random row. For a w of length 1 it points, on average, along half the negative gradient. So learning row by row walks down the same loss.' },
  ],
  flow: {
    tex: t`\frac{dw}{dt} = C w - (w^\top C w)\, w \;\Longrightarrow\; w(t) = \frac{e^{Ct} w_0}{\sqrt{1 - \lVert w_0 \rVert^2 + \lVert e^{Ct} w_0 \rVert^2}}`,
    say: 'This is Oja\'s rule averaged over the rows, with steps so small that they become a smooth movement. It can be solved exactly. The squared length obeys its own equation, 2wᵀCw(1 − |w|²), so it goes to 1 without anyone dividing by it. The angle to the first direction shrinks: in the plane of the two strongest directions its tangent falls like exp(−(λ₁ − λ₂)t). Oja\'s rule is Euler\'s method for this equation with one random row at a time in place of C. Power iteration visits the flow of ln C at the times 0, 1, 2 and so on, so each round multiplies the tangent by λ₂/λ₁. For the penguins that is 0.778 / 2.75 = 0.28. The flow rests at 0 and at every eigenvector of length 1, but only v₁ and −v₁ are stable: beside another v_c the part along v₁ grows like exp((λ₁ − λ_c)t). The start decides whether the end is v₁ or −v₁, both are equally good. Working out all eigenvectors at once follows no such equation. The picture shows the field around the unit circle, the exact curve and the steps of the run.',
    signs: [[t`w_0`, 'the start'], ['t', 'time, the sum of the learning rates so far'], [t`e^{Ct}`, 'matrix exponential: stretches direction c by exp(λt)']],
    view: 'flow',
  },
  ways: {
    eigen: { say: 'All rows are added up to the covariance, and the covariance is turned until only its diagonal is left. The rows are needed once.', good: 'Quick when there are many more rows than columns: 100,000 rows with 8 columns took about 0.03 s of processor time.', bad: 'The covariance has d² numbers, and small variances lose digits because everything is squared.' },
    svd: { say: 'The rows are turned into a triangle, and its singular values are found. This is what scikit-learn calls the full solver.', good: 'Very small variances come out more exactly, because nothing is squared.', bad: 'Turning all rows is more work than adding them up, though on 100,000 rows with 8 columns it took only about 0.1 s against 0.03 s.' },
    power: { say: 'Starts with a random direction and multiplies it with the covariance again and again. The next direction follows after the first is taken out.', good: 'Only needs products with the covariance, which pays when a few directions of very many columns are wanted.', bad: 'Slow when two variances are nearly equal, because then neither direction wins.' },
    oja: { say: 'Looks at one row at a time and turns the directions a little. It never holds more than the directions themselves.', good: 'Works on rows that keep coming in, with memory for k directions only.', bad: 'Directions with little variance learn slowly: on the wines as they came 99.8 % of the variance was kept after 20 rounds, but the second direction was still 80° off, the middle of 100 starts. And 20 rounds over 100,000 rows took 0.5 s, the covariance 0.03 s.' },
  },
  cost: { train: t`O(nd^2 + d^3)`, predict: 'O(dk)', memory: 'O(d^2)', say: 'The covariance takes n·d² steps, its eigenvectors about d³. Oja\'s rule takes n·d·k steps in each round and keeps only d·k numbers. Placing a new row costs one product for each direction.' },
  good: [
    'Few numbers can say much: 10 of 64 numbers keep 73.8 % of the variance of the handwritten digits, 30 keep 95.9 %. This is without scaling, with scaling it is 58.9 % and 89.3 %.',
    'There is one best answer that can be worked out exactly. Only the sign of each direction is free, and two directions with the same variance can be turned into each other.',
    'Directions can be read: on the penguins the first one is size, with flipper length and body mass weighing most.',
    'New rows are placed with one small matrix.',
  ],
  bad: [
    'It only sees straight directions. Two rings inside each other stay two rings.',
    'Much variance is not the same as much meaning. What separates two groups may lie in a short direction that is dropped.',
    'Rows far away pull the directions towards them, because distances are squared.',
  ],
  mistakes: [
    'Forgetting to scale. On the wines as they came the first direction holds 99.8 % of the variance and is the column proline alone. Brought to one scale it holds 36.2 %.',
    'Reading something into the sign. A direction and its opposite are the same component, and two programs may give different ones.',
    'Working out mean and directions on all rows before splitting off the test rows. The test rows then already took part.',
    'Comparing variances with scikit-learn without looking at n and n − 1.',
    'Turning up the learning rate of Oja\'s rule. One long row can then throw the direction far off. Here the rate is made smaller for long rows, at most 0.5 divided by the squared length.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(300, 5)) @ rng.normal(size=(5, 5)) + 3

Z = (X - X.mean(0)) / X.std(0)
C = Z.T @ Z / len(Z)

# Exact: eigenvectors of the covariance, the greatest variance first
values, vectors = np.linalg.eigh(C)
order = np.argsort(values)[::-1]
W = vectors[:, order[:2]]
print('variance kept:', (values[order[:2]].sum() / values.sum()).round(4))

# Power iteration walks to the same first direction
w = rng.normal(size=5)
for _ in range(500):
    w = C @ w
    w /= np.linalg.norm(w)
print('same direction:', np.isclose(abs(w @ W[:, 0]), 1))

answer = Z @ W`,
    library: `import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
X = rng.normal(size=(300, 5)) @ rng.normal(size=(5, 5)) + 3

Z = StandardScaler().fit_transform(X)
model = PCA(n_components=2).fit(Z)
print('variance kept:', model.explained_variance_ratio_.sum().round(4))

answer = model.transform(Z)`,
    way: 'eigen',
    params: { k: 2, scale: true },
    gives: 'space',
    same: 'sign',
    near: 1e-9,
  },
  stage: {
    sets: ['penguins', 'digits', 'blobs-stretched', 'wine', 'mixture-large'], set: 'penguins', way: 'oja', show: [0, 1],
    views: ['plane', 'plane:map', 'flow', 'bars', 'pictures', 'pictures:parts', 'matrix:weights', 'matrix', 'values'], params: { k: 2 },
    names: { values: { loss: 'Mean squared rebuild error', kept: 'Variance kept', left: 'Error with the directions so far', lean: 'Greatest lean of two columns', turned: 'Turn in this round', length: 'Length of direction 1', rows: 'Rows seen' } },
  },
  large: { server: 'mixture-large' },
  related: ['kernel-pca', 'independent-components', 't-sne', 'umap', 'autoencoder', 'matrix-factorisation'],
  sources: [
    { title: 'K. Pearson: On lines and planes of closest fit to systems of points in space (1901)', url: 'https://doi.org/10.1080/14786440109462720' },
    { title: 'E. Oja: Simplified neuron model as a principal component analyzer (1982)', url: 'https://doi.org/10.1007/BF00275687' },
    { title: 'T. Sanger: Optimal unsupervised learning in a single-layer linear feedforward neural network (1989)', url: 'https://doi.org/10.1016/0893-6080(89)90044-0' },
    { title: 'W.-Y. Yan, U. Helmke, J. Moore: Global analysis of Oja\'s flow for neural networks (1994)', url: 'https://doi.org/10.1109/72.317720' },
    { title: 'I. Jolliffe, J. Cadima: Principal component analysis, a review and recent developments (2016)', url: 'https://doi.org/10.1098/rsta.2015.0202' },
    { title: 'scikit-learn: Principal component analysis', url: 'https://scikit-learn.org/stable/modules/decomposition.html#principal-component-analysis-pca' },
  ],
};
