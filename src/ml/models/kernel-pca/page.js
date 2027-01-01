const t = String.raw;

export default {
  slug: 'kernel-pca',
  title: 'Kernel PCA',
  also: ['Kernel principal component analysis', 'Nonlinear PCA'],
  family: 'reduction',
  level: 3,
  about: 'Principal components that may bend: only the likeness of pairs of rows is used, never their columns.',
  idea: [
    'Principal component analysis draws straight directions through the rows. Two rings, one inside the other, have no straight direction that tells them apart. They would need a third number, for example the distance from the middle.',
    'Kernel PCA gives every row very many new columns, more than could be written down, and looks for the directions of greatest variance there. The trick is that these columns are never needed. All the work can be done with one number for each pair of rows: how alike they are. A function that measures this is called a kernel.',
    'Seen from the old plane, a straight direction in the new space is a height that rises and falls with curves. On the two rings the third direction is high on one ring and low on the other.',
  ],
  phases: [
    { id: 'start', title: 'Choose the rows', say: 'The columns are brought to one scale. A matrix of all pairs grows with the square of the rows, so a long table is replaced by a fair sample, and the run says how many rows it took.', eq: ['kernel'] },
    { id: 'pick', title: 'Draw landmarks', say: 'A few rows are drawn by chance. All others will only be compared with these.', eq: ['landmarks'], ways: ['landmarks'] },
    { id: 'compare', title: 'Compare the rows', say: 'The kernel measures how alike two rows are. The coloured plane shows how alike each place is to one of the rows.', eq: ['kernel', 'kernels', 'landmarks'] },
    { id: 'centre', title: 'Move to the middle', say: 'Principal components need rows whose mean is 0. The mean in the new space can\'t be written down either, but it can be taken out of the likenesses alone. Until then the spread is measured from the origin of that space.', eq: ['centre'] },
    { id: 'turn', title: 'Turn a few directions', say: 'A handful of random directions is multiplied with the matrix, set at right angles, and mixed in the best way. Each round they lean more towards the strongest eigenvectors.', eq: ['turn'], ways: ['turn'] },
    { id: 'solve', title: 'Find the eigenvectors', say: 'The small or the whole matrix is solved at once. For the whole matrix, eigenvalue divided by the number of rows is the variance along a direction. The small matrix of the landmarks is a covariance already, so its eigenvalues are the variances.', eq: ['eigen', 'landmarks'], ways: ['eigen', 'landmarks'] },
    { id: 'map', title: 'Place every row', say: 'Each direction is a height over the whole plane: a weighted sum of likenesses. Any new row finds its place the same way.', eq: ['map'] },
  ],
  math: [
    { id: 'kernel', title: 'The kernel', tex: t`k(x, y) = \varphi(x)^\top \varphi(y), \qquad K_{ij} = k(x_i, x_j)`, say: 'φ stands for the new columns of a row. Only the product of two rows is ever worked out, and the kernel gives it directly.', signs: [['k', 'kernel, how alike two rows are'], [t`\varphi(x)`, 'the row x with all its new columns'], ['K', 'matrix of all pairs, n × n']] },
    { id: 'kernels', title: 'Four kernels', tex: t`\begin{aligned} \text{bell} \;&\; e^{-\gamma \lVert x - y \rVert^2} & \text{tent} \;&\; e^{-\gamma \lVert x - y \rVert_1} \\ \text{polynomial} \;&\; (\gamma\, x^\top y + c)^p & \text{linear} \;&\; x^\top y \end{aligned}`, say: 'Bell and tent fall with the distance. The polynomial kernel stands for all products of up to p columns. With the linear kernel the result is ordinary PCA.', signs: [[t`\gamma`, 'sharpness, how quickly likeness falls'], ['c', 'fixed number of the polynomial kernel'], ['p', 'its degree']] },
    { id: 'centre', title: 'Centring without seeing the space', tex: t`\tilde K_{ij} = K_{ij} - \frac{1}{n} \sum_{l} K_{lj} - \frac{1}{n} \sum_{l} K_{il} + \frac{1}{n^2} \sum_{l, m} K_{lm}`, say: 'Mean of the column away, mean of the row away, mean of everything back. The derivation below shows that this is what moving all rows to their middle does to the products.', signs: [[t`\tilde K`, 'kernel matrix after centring'], ['n', 'number of rows in the matrix']] },
    { id: 'eigen', title: 'The eigenvectors', tex: t`\tilde K\, u_c = n \lambda_c\, u_c, \qquad \lVert u_c \rVert = 1`, say: 'The list u has one entry for each row. Its eigenvalue is n times the variance along this direction of the new space.', signs: [['u_c', 'direction c, one weight for each row'], [t`\lambda_c`, 'variance along it']] },
    { id: 'aim', title: 'What is made great', tex: t`R(u) = \frac{u^\top \tilde K\, u}{n\, u^\top u}, \qquad \frac{\partial R}{\partial u} = \frac{2}{u^\top u} \Big( \frac{1}{n} \tilde K u - R(u)\, u \Big)`, say: 'R is the variance along the direction that u describes. Its slope is zero exactly at the eigenvectors, and it is greatest at the first one.' },
    { id: 'turn', title: 'Turning a block of directions', tex: t`Y = \tilde K V_t, \qquad (V_t^\top Y)\, B = B \Theta, \qquad V_{t+1} = \operatorname{orth}(Y B)`, say: 'Each round multiplies all directions with the matrix. A small eigenproblem, one row for each direction of the block, finds the best mix. Five more directions are turned along than are kept, which makes the kept ones settle sooner.', signs: [['V_t', 'the directions after t rounds, as columns at right angles'], ['B', 'the best mix of them'], [t`\Theta`, 'its eigenvalues on the diagonal, the estimates for nλ'], [t`\operatorname{orth}`, 'set at right angles again, length 1']] },
    { id: 'map', title: 'The place of any row', tex: t`y_c(x) = \sum_{j=1}^{n} a_{cj}\, k(x, x_j) - b_c, \quad a_c = \frac{u_c}{\sqrt{n \lambda_c}}, \quad b_c = \sum_{j=1}^{n} \frac{a_{cj}}{n} \sum_{l=1}^{n} K_{lj}`, say: 'A new row is compared with the rows of the matrix, and the likenesses are added with weights. This is also the height that is drawn over the plane.', signs: [['y_c(x)', 'place of row x along direction c'], ['a_{cj}', 'weight of row j'], ['b_c', 'one fixed number that does the centring']] },
    { id: 'landmarks', title: 'Landmarks, the Nyström method', tex: t`\hat\varphi(x) = F\, k_r(x), \qquad F^\top F = K_{rr}^{-1}, \qquad \hat\varphi(x)^\top \hat\varphi(y) = k_r(x)^\top K_{rr}^{-1} k_r(y)`, say: 'Each row gets r new columns from its likeness to r landmarks. Products of these columns come close to the kernel, and for the landmarks themselves they are exact. Then ordinary PCA does the rest.', signs: [['r', 'number of landmarks'], ['k_r(x)', 'likeness of x to each landmark'], ['K_{rr}', 'the landmarks among themselves'], ['F', 'makes columns whose products are right']] },
  ],
  derive: [
    { tex: t`\tilde\varphi_i = \varphi(x_i) - \frac{1}{n} \sum_{l} \varphi(x_l)`, say: 'Move all rows to their middle in the new space. Nobody can write this down, but only products of such rows will be needed.' },
    { tex: t`\tilde K_{ij} = \tilde\varphi_i^\top \tilde\varphi_j = \Big( \varphi_i - \frac{1}{n} \sum_l \varphi_l \Big)^{\!\top} \Big( \varphi_j - \frac{1}{n} \sum_m \varphi_m \Big)`, say: 'The product of two centred rows, with φᵢ as a short form.' },
    { tex: t`\tilde K_{ij} = K_{ij} - \frac{1}{n} \sum_l K_{lj} - \frac{1}{n} \sum_m K_{im} + \frac{1}{n^2} \sum_{l, m} K_{lm}`, say: 'Multiply out: four products, and every one is an entry of K or a mean of entries. So centring needs nothing but the kernel matrix.' },
    { tex: t`\tilde K = (I - E)\, K\, (I - E), \qquad E_{ij} = \frac{1}{n}`, say: 'The same as a product of matrices. Each row and each column of the new matrix adds up to 0, so a list of ones is an eigenvector with eigenvalue 0.' },
    { tex: t`C = \frac{1}{n} \sum_i \tilde\varphi_i \tilde\varphi_i^\top, \quad C v = \lambda v \;\Longrightarrow\; v = \frac{1}{n \lambda} \sum_i (\tilde\varphi_i^\top v)\, \tilde\varphi_i`, say: 'Principal directions are eigenvectors of the covariance. Every direction with some variance is therefore a mix of the rows. It is enough to look for n weights, however many columns the space has.' },
    { tex: t`v = \frac{1}{\sqrt{n \lambda}} \sum_i u_i\, \tilde\varphi_i \;\Longrightarrow\; \tilde K u = n \lambda\, u`, say: 'Call the weights u, up to one factor. By the line above, each weight is the product of its own row with v. Put the mix in for v there: the covariance is gone, and every weight is one row of the kernel matrix times all weights.' },
    { tex: t`\lVert v \rVert^2 = \frac{1}{n \lambda}\, u^\top \tilde K u = \frac{n \lambda}{n \lambda}\, u^\top u = 1`, say: 'The factor was chosen so that v has length 1 when u has.' },
    { tex: t`\nabla R(u) = \frac{2}{u^\top u} \Big( \frac{1}{n} \tilde K u - R\, u \Big) = 0 \;\Longleftrightarrow\; \tilde K u = n R\, u`, say: 'The other road to the same place: derive the variance R by u with the rule for quotients. Where the slope is zero stands an eigenvector, and R is its variance.' },
    { tex: t`y(x) = v^\top \Big( \varphi(x) - \frac{1}{n} \sum_l \varphi_l \Big) = \frac{1}{\sqrt{n\lambda}} \sum_j u_j \Big( k(x, x_j) - \frac{1}{n} \sum_l K_{lj} \Big)`, say: 'The place of a new row. Two of the four terms of the centring do not depend on j. They are multiplied by the sum of u, which is 0 because u stands at right angles to the list of ones.' },
  ],
  flow: {
    tex: t`\frac{du}{dt} = \frac{1}{n} \Big( \tilde K u - (u^\top \tilde K u)\, u \Big) \;\Longrightarrow\; u(t) = \frac{e^{\tilde K t / n}\, u_0}{\lVert e^{\tilde K t / n}\, u_0 \rVert} \quad \text{for } \lVert u_0 \rVert = 1`,
    say: 'This is the flow of Oja\'s rule with the centred kernel matrix in place of the covariance. For a u of length 1 it is half the gradient of R, so u climbs to the greatest variance and keeps its length. Multiplying with the matrix and shortening again visits the flow of the logarithm of the matrix at whole times. A single vector would approach slowly here, because on the two rings the first two variances are 23.9 % and 22.7 % of the whole, and each round only multiplies the error by their ratio, 0.95. The run turns several directions at once and mixes them, so the error shrinks with the ratio to the first direction outside the block. That is why its steps leave the exact curve of the picture and arrive sooner. They may even end at the opposite point of the circle: u and −u are the same component. Solving the whole matrix at once follows no such equation.',
    signs: [[t`u_0`, 'the start, a random list of weights'], ['t', 'time of the flow'], [t`e^{\tilde K t / n}`, 'matrix exponential, stretches each eigenvector by exp(λt)']],
    view: 'flow',
  },
  ways: {
    turn: { say: 'Turns only the directions that are kept, and five more, round after round. Up to 2,000 rows form the matrix, a longer table is sampled.', good: 'Much less work than all eigenvectors: about 0.1 s against 0.9 s for 600 rows and three directions.', bad: 'Needs many rounds when the last kept variance and the next ones are nearly equal, as with a very sharp kernel.' },
    eigen: { say: 'Works out all eigenvectors of the matrix at once. Up to 600 rows form the matrix, a longer table is sampled.', good: 'Nothing to wait for and no number of rounds to choose, and all variances are known.', bad: 'The work grows with the cube of the rows, so most rows of a long table take no part.' },
    landmarks: { say: 'Compares every row with a few landmarks and runs an ordinary PCA on the result. Nothing of size n × n is ever built.', good: 'All rows count: 100,000 rows with 60 landmarks took 0.7 s of processor time.', bad: 'Only an approximation. On the two rings 5 landmarks kept 42 % of the variance and 20 kept 58 %, the middle of 1,000 draws. The whole matrix keeps 59.3 %.' },
  },
  cost: { train: t`O(n^2 d + n^3)`, predict: 'O(nd + nk)', memory: 'O(n^2)', say: 'All pairs need n² numbers, all eigenvectors about n³ steps. Turning k directions costs n²·k in each round. With r landmarks the work is n·r² and the memory r². Placing a new row means comparing it with every row of the matrix, or with each landmark.' },
  good: [
    'It bends where straight directions can\'t: on the two rings one cut on direction 3 separates all 300 rows, the best cut on a PCA direction gets 68.3 % right.',
    'With the whole matrix the answer is exact and there are no wrong valleys. T-SNE, UMAP and autoencoders can\'t promise that.',
    'New rows can be placed on the same map.',
    'Works with anything that a kernel can compare, also texts or graphs.',
  ],
  bad: [
    'The useful direction need not be the first. On the rings directions 1 and 2 only go around, and the third tells them apart.',
    'Everything hangs on the kernel and its sharpness, and there is no true answer to choose them by.',
    'The rows of the matrix must be kept to place new rows.',
    'A direction can\'t be read as a mix of columns any more.',
  ],
  mistakes: [
    'Leaving out the centring. On the two rings the first direction is then nearly the mean of the cloud itself, the cosine between both is 0.99.',
    'Centring new rows with their own means. They must be moved by the means of the rows of the matrix.',
    'Choosing the sharpness too great. With 50 on the rings every row is only like itself, and three directions keep 6.4 % of the variance.',
    'Choosing it too small. With 0.01 three directions keep 98.6 %, but the map is nearly that of ordinary PCA.',
    'Comparing the share of variance between two kernels. Each kernel has its own space and its own total.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
angle = rng.uniform(0, 2 * np.pi, 200)
radius = np.where(np.arange(200) < 100, 1.0, 0.4) + rng.normal(scale=0.05, size=200)
X = np.column_stack([radius * np.cos(angle), radius * np.sin(angle)])
n, gamma = len(X), 0.5

Z = (X - X.mean(0)) / X.std(0)
K = np.exp(-gamma * ((Z[:, None] - Z[None]) ** 2).sum(-1))

# Centre without ever seeing the new space
centred = K - K.mean(0) - K.mean(1)[:, None] + K.mean()

values, vectors = np.linalg.eigh(centred)
values, vectors = values[::-1][:3], vectors[:, ::-1][:, :3]
print('share of the variance:', (values / np.trace(centred)).round(3))

# The place of any row: likenesses, added with weights
A = vectors / np.sqrt(values)
b = K.mean(0) @ A
answer = K @ A - b`,
    library: `import numpy as np
from sklearn.decomposition import KernelPCA
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
angle = rng.uniform(0, 2 * np.pi, 200)
radius = np.where(np.arange(200) < 100, 1.0, 0.4) + rng.normal(scale=0.05, size=200)
X = np.column_stack([radius * np.cos(angle), radius * np.sin(angle)])

Z = StandardScaler().fit_transform(X)
model = KernelPCA(n_components=3, kernel='rbf', gamma=0.5, eigen_solver='dense').fit(Z)
print('eigenvalues:', model.eigenvalues_.round(3))

answer = model.transform(Z)`,
    way: 'eigen',
    params: { kernel: 'bell', gamma: 0.5, k: 3, scale: true },
    gives: 'space',
    same: 'sign',
    near: 1e-8,
  },
  stage: {
    sets: ['circles', 'moons', 'swiss-roll', 'iris', 'moons-large'], set: 'circles', way: 'turn', show: [0, 1],
    views: ['plane', 'plane:map', 'matrix', 'bars', 'flow', 'values'], params: { k: 3, up: 3, gamma: 0.5 },
    names: { values: { loss: 'Variance not kept', kept: 'Variance kept', off: 'Distance from an eigenvector', left: 'Not kept by the directions so far', rows: 'Rows seen' } },
  },
  large: { server: 'moons-large' },
  related: ['pca', 'spectral-clustering', 'kernel-svm', 'kernel-ridge', 't-sne', 'umap'],
  sources: [
    { title: 'B. Schölkopf, A. Smola, K.-R. Müller: Nonlinear component analysis as a kernel eigenvalue problem (1998)', url: 'https://doi.org/10.1162/089976698300017467' },
    { title: 'C. Williams, M. Seeger: Using the Nyström method to speed up kernel machines (2000)', url: 'https://proceedings.neurips.cc/paper/2000/hash/19de10adbaa1b2ee13f77f679fa1483a-Abstract.html' },
    { title: 'P. Drineas, M. Mahoney: On the Nyström method for approximating a Gram matrix (2005)', url: 'https://www.jmlr.org/papers/v6/drineas05a.html' },
    { title: 'N. Halko, P.-G. Martinsson, J. Tropp: Finding structure with randomness (2011)', url: 'https://arxiv.org/abs/0909.4061' },
    { title: 'scikit-learn: Kernel PCA', url: 'https://scikit-learn.org/stable/modules/decomposition.html#kernel-principal-component-analysis-kpca' },
  ],
};
