const t = String.raw;

export default {
  slug: 'spectral-clustering',
  title: 'Spectral clustering',
  also: ['Normalised cuts', 'Shi and Malik', 'Ng, Jordan and Weiss'],
  family: 'clustering',
  level: 3,
  about: 'Joins near rows to a graph and cuts it where few edges are. It finds rings and arms, not only round heaps.',
  idea: [
    'Many groups are not round. In a ring or an arm the two ends are far apart, and still they belong together, because one can walk from one to the other in small steps. So this method does not ask how far two rows are apart. It asks how well they are connected.',
    'First every row is joined with its nearest rows. That gives a graph. A good grouping cuts this graph in places where few edges are. To find the best cut by trying is hopeless, there are far too many ways to divide the rows.',
    'The way out is to let every row carry any number and not only “in” or “out”. Then the best numbers can be calculated: they are eigenvectors of a matrix, the Laplacian of the graph. Rows that are well connected get nearly the same numbers. Written side by side these numbers are a new map of the rows, and in this map even k-means finds the groups.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Rows without any edges. Their columns are only used to find out who is near to whom.', eq: ['graph'] },
    { id: 'graph', title: 'Join', say: 'Every row is joined with its nearest rows, or all pairs are joined with a weight that falls with the distance.', eq: ['graph'] },
    { id: 'degree', title: 'Count', say: 'The degree of a row is the sum of its weights. Degrees and weights make the Laplacian.', eq: ['degree', 'laplacian'] },
    { id: 'eigen', title: 'Eigenvectors', say: 'The Lanczos method multiplies vectors by the matrix again and again. The smallest eigenvalues settle first, and the vectors with them.', eq: ['eigen'] },
    { id: 'map', title: 'Map', say: 'The first eigenvectors stand side by side as columns. Each row reads its place in the map from them.', eq: ['map', 'gap'] },
    { id: 'group', title: 'Group', say: 'K-means divides the map. Back in the picture of the rows its groups may have any shape.', eq: ['group', 'cut', 'bound'] },
    { id: 'heat', title: 'Heat', say: 'One row is heated and the heat flows along the edges. It fills its own group soon and hardly gets out of it. This is only shown, the groups do not need it.', eq: ['heat', 'modes'] },
    { id: 'done', title: 'Done', say: 'The groups are final. Edges between two groups are marked, they are the ones that were cut.', eq: ['cut'] },
  ],
  math: [
    { id: 'graph', title: 'The weights', tex: t`w_{ij} = \tfrac12\, [\, j \in N_K(i)\,] + \tfrac12\, [\, i \in N_K(j)\,] \qquad \text{or} \qquad w_{ij} = e^{-\lVert x_i - x_j \rVert^2 / (2 \sigma^2)}`, say: 'Left: 1 when both rows are among the K nearest of each other, one half when only one of them is. Right: all pairs are joined, and σ says how fast the weight falls.', signs: [['w_{ij}', 'weight of the edge between rows i and j'], ['N_K(i)', 'the K nearest rows of row i'], ['K', 'number of neighbours'], [t`\sigma`, 'width']] },
    { id: 'degree', title: 'The degree', tex: t`d_i = \sum_{j} w_{ij}, \qquad \operatorname{vol}(A) = \sum_{i \in A} d_i`, say: 'How strongly a row is connected, and how much of the graph a group holds.', signs: [['d_i', 'degree of row i'], ['i', 'a row, here the one with the greatest degree'], [t`\operatorname{vol}(A)`, 'all degrees in group A']] },
    { id: 'laplacian', title: 'Three Laplacians', tex: t`L = D - W, \qquad L_{\text{sym}} = I - D^{-1/2} W D^{-1/2}, \qquad L_{\text{rw}} = I - D^{-1} W`, say: 'D has the degrees d on its diagonal and zeros elsewhere. The third is the one of a random walk: line i of D⁻¹W has the chances to go from row i to each of its neighbours.', signs: [['W', 'table of the weights'], ['D', 'degrees on the diagonal'], ['I', 'the unit matrix'], [t`L_{\text{sym}}, L_{\text{rw}}`, 'the symmetric one and the one of the random walk']] },
    { id: 'eigen', title: 'The eigenvectors', tex: t`L_{\text{rw}}\, u = \lambda\, u \;\Longleftrightarrow\; L u = \lambda D u, \qquad 0 = \lambda_1 \le \lambda_2 \le \dots \le \lambda_n`, say: 'The eigenvalue says how much neighbours differ in the vector. It is 0 for a vector with the same number everywhere. When the graph falls into several parts, every part has its own eigenvalue 0.', signs: [['u', 'eigenvector, one number for each row'], [t`\lambda`, 'its eigenvalue']] },
    { id: 'gap', title: 'How many groups', tex: t`k = \arg\max_{j \ge 2} \; \frac{\lambda_{j+1}}{\lambda_j}`, say: 'The first k eigenvalues are small, the next one is clearly greater. It is a rule of thumb and needs groups that are well apart. At least two groups are taken, because the first eigenvalue is always 0.', signs: [['k', 'number of groups'], [t`\lambda_j`, 'eigenvalue number j, from small to great']] },
    { id: 'map', title: 'The map', tex: t`x_i \;\longmapsto\; y_i = (u_{i1}, u_{i2}, \dots, u_{ik}), \qquad \text{symmetric: } y_i \to \frac{y_i}{\lVert y_i \rVert}`, say: 'The old columns are forgotten, each row now has k new numbers. The symmetric way also pulls every point to length 1, because its vectors still carry the root of the degree.', signs: [['y_i', 'place of row i in the map'], ['u_{ij}', 'number of row i in vector j'], ['k', 'number of groups']] },
    { id: 'group', title: 'K-means in the map', tex: t`J = \frac1n \sum_{i=1}^{n} \min_{g \le k} \lVert y_i - \mu_g \rVert^2`, say: 'The mean squared distance to the nearest centre, measured in the map and not between the rows.', signs: [['J', 'mean squared distance'], [t`\mu_g`, 'centre of group g in the map'], ['k', 'number of groups']] },
    { id: 'cut', title: 'The cut', tex: t`C = \sum_{g=1}^{k} \frac{\operatorname{cut}(A_g)}{\operatorname{vol}(A_g)}, \qquad \operatorname{cut}(A) = \sum_{i \in A} \sum_{j \notin A} w_{ij}`, say: 'The weight that leaves each group, as a share of all weight in it. Division by the size keeps the method from cutting off single rows. The plain way divides by the number of rows instead.', signs: [['C', 'cut of the groups'], ['A_g', 'rows of group g'], ['k', 'number of groups']] },
    { id: 'bound', title: 'No cut can be lower', tex: t`\lambda_1 + \lambda_2 + \dots + \lambda_k \;\le\; C(A_1, \dots, A_k) \quad \text{for every grouping}`, say: 'The sum of the first eigenvalues is the lowest value that is possible with any numbers, so with groups it can only be higher. When both are close the groups are close to the best ones.', signs: [[t`\lambda_j`, 'eigenvalue number j'], ['C', 'cut of a grouping']] },
    { id: 'heat', title: 'Heat on the graph', tex: t`\frac{du}{dt} = -L\,u \qquad \text{for the random walk: } \frac{du_i}{dt} = \sum_{j} \frac{w_{ij}}{d_i}\,(u_j - u_i)`, say: 'Every row goes towards the mean of its neighbours. It is the heat equation, with edges in the place of space.', signs: [['u_i', 'heat of row i'], ['t', 'time'], [t`w_{ij}/d_i`, 'share of neighbour j']] },
    { id: 'modes', title: 'Its solution', tex: t`u(t) = \sum_{m=1}^{n} c_m\, e^{-\lambda_m t}\, u^{(m)}`, say: 'Each eigenvector fades at its own speed, the one with eigenvalue λ falls to 37 % in the time 1/λ. Those with small eigenvalues stay longest: they are the map.', signs: [[t`u^{(m)}`, 'eigenvector number m'], ['c_m', 'its share at the start']] },
  ],
  derive: [
    { tex: t`u^\top L\, u = \sum_i d_i u_i^2 - \sum_{i,j} w_{ij} u_i u_j = \tfrac12 \sum_{i,j} w_{ij}\, (u_i - u_j)^2`, say: 'Write the degrees as sums of weights and complete the square. So the Laplacian measures how much neighbours differ.' },
    { tex: t`u_i = \begin{cases} 1 & i \in A \\ 0 & i \notin A \end{cases} \;\Longrightarrow\; u^\top L\, u = \operatorname{cut}(A), \quad u^\top D\, u = \operatorname{vol}(A)`, say: 'Mark a group with ones. Only edges that leave it have two different ends, and each of them adds its weight.' },
    { tex: t`C = \sum_{g=1}^{k} \frac{u_g^\top L\, u_g}{u_g^\top D\, u_g}, \qquad u_g^\top D\, u_h = 0 \;\text{ for } g \ne h`, say: 'The cut of a grouping, written with one vector for each group. No row is in two groups, so the vectors are at right angles when rows are weighted by their degrees.' },
    { tex: t`\min_{U \in \mathbb{R}^{n \times k}} \operatorname{tr}(U^\top L\, U) \quad \text{with} \quad U^\top D\, U = I`, say: 'The step that makes it solvable: the numbers may be anything, no longer only zero or one. More is allowed, so the minimum can only get lower.' },
    { tex: t`R(u) = \frac{u^\top L\, u}{u^\top D\, u}, \qquad \frac{\partial R}{\partial u} = \frac{2}{u^\top D\, u}\, \bigl( L u - R(u)\, D u \bigr)`, say: 'For one vector this is the Rayleigh quotient. Its derivative comes from the rule for fractions.' },
    { tex: t`\frac{\partial R}{\partial u} = 0 \;\Longleftrightarrow\; L u = \lambda D u \quad \text{with} \quad \lambda = R(u)`, say: 'The derivative vanishes exactly at the eigenvectors, and there the quotient is the eigenvalue. The smallest one belongs to equal numbers everywhere. The next ones at right angles to it are the smallest that are left.' },
    { tex: t`\min \operatorname{tr}(U^\top L\, U) = \lambda_1 + \dots + \lambda_k \;\le\; \min_{\text{groupings}} C`, say: 'The k vectors with the smallest eigenvalues are the best ones together (theorem of Ky Fan). Their sum is a lower bound for every true grouping.' },
    { tex: t`u = D^{-1/2} v \;\Longrightarrow\; D^{-1/2} L D^{-1/2}\, v = L_{\text{sym}}\, v = \lambda v`, say: 'With this change the matrix is symmetric. So the eigenvalues are real, the vectors v are at right angles, and the Lanczos method can be used. For the random walk each v is divided by √d again.' },
    { tex: t`L = D - W: \quad \min_{U^\top U = I} \operatorname{tr}(U^\top L\, U) \;\le\; \sum_{g=1}^{k} \frac{\operatorname{cut}(A_g)}{|A_g|}`, say: 'The plain way does the same with the number of rows in the place of the degrees.' },
  ],
  flow: {
    tex: t`\frac{du}{dt} = -L\, u, \qquad u(t) = e^{-tL}\, u(0) = \sum_{m} c_m\, e^{-\lambda_m t}\, u^{(m)}`,
    say: 'This is a true differential equation: heat that flows along the edges and evens out. For the plain way −Lu is the direction in which ½ uᵀLu falls fastest. For the random walk that holds too, when each row counts as much as its degree. Inside a group many edges share the heat out quickly. Between two groups there are few edges, so the heat stays for a time of about 1/λ₂, and for ever when there are none. The picture solves it with the Runge-Kutta method, starting with one hot row.',
    signs: [['u', 'heat of every row'], ['L', 'the Laplacian of the chosen way. For the symmetric way u is first divided by the root of the degree, then it is the flow of the random walk'], [t`\lambda_m`, 'eigenvalue, the speed at which one vector fades'], ['c_m', 'its share at the start']],
    view: 'plane:heat',
  },
  ways: {
    walk: { say: 'Divides by the degrees. A group is good when a walk that goes from row to row by chance seldom leaves it.', good: 'The vectors of separate parts are the same number for the whole part, so the map is the clearest.', bad: 'A row with hardly any weight can land far outside in the map and take a centre for itself.' },
    symmetric: { say: 'The same eigenvalues. Its vectors carry the root of the degree, so every point of the map is brought to length 1 before the grouping.', good: 'Rows with a small degree have no more pull than others. On 25 tables of two moons with 10 neighbours its mean adjusted Rand index was 0.765, that of the random walk 0.719. It was better in 15 of them and worse in none.', bad: 'A row near the middle between two groups can jump far when it is brought to length 1.' },
    plain: { say: 'Counts rows and not degrees. The eigenvalues are larger, because they are not divided by anything.', good: 'The simplest matrix. When all rows have about the same degree it gives the same groups.', bad: 'With very uneven degrees it tends to split off thin parts. The tutorial of von Luxburg advises against it for that reason.' },
  },
  cost: { train: 'O(n^2 D + r^2 n)', predict: 'O(nD)', memory: 'O(nK + rn)', say: 'Here r is the number of Lanczos steps, 196 on the two moons. 1,000 rows took 0.16 seconds of processor time and 5,000 rows 1.7. When all pairs are joined, 5,000 rows need 100 MB and took about 5 seconds.' },
  good: [
    'It finds groups of any shape, as long as they are well connected. On 25 tables of two rings with 10 neighbours every row was right, where k-means had an adjusted Rand index of 0.00. On the two moons of this page 5 neighbours give 1.00 and k-means 0.45.',
    'The eigenvalues say something about the number of groups. On the three blobs the fourth is 18 times the third.',
    'It needs only a table of who is how similar to whom. So it also works for things that are not points, for example people who know each other.',
    'The sum of the first eigenvalues tells how low the cut could be at best.',
  ],
  bad: [
    'Everything depends on the graph, and no number of neighbours is best for all tables. On the two moons of this page 5 neighbours give an index of 1.00 and 10 only 0.60. But as a mean of 25 such tables 5 give 0.51 and 10 give 0.72.',
    'There is no promise that the groups have the lowest cut. The step to any numbers and back can lose a lot.',
    'All pairs of rows are measured, and the eigenvectors need many steps. 5,000 rows are the most here.',
    'New rows have no place in the map. They are given the group of the row they are nearest to.',
  ],
  mistakes: [
    'Taking so few neighbours that the graph falls into more parts than there are groups. On the two rings of this page 5 neighbours tear a ring. With the random walk the index is then 0.57 or 0.06, by chance. The symmetric way puts the pieces together again here.',
    'Setting the width by feeling when all pairs are joined. On the two moons of this page 0.1 is right for every row, 0.25 gives an index of 0.91, and on the wines with their 13 columns 0.3 is useless.',
    'Judging the result by the silhouette. It likes round heaps: the right answer for the two rings has only 0.13, the wrong one of k-means has 0.35.',
    'Forgetting the scale of the columns. Then the graph joins rows that are near in one column only.',
    'Expecting the gap between the eigenvalues to be clear when the groups touch each other. On the stretched blobs it chooses 2 groups, and there are 3.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
a = np.pi * rng.random((2, 100))                       # two half circles that reach into each other
X = np.concatenate([np.c_[np.cos(a[0]), np.sin(a[0])], np.c_[1 - np.cos(a[1]), 0.5 - np.sin(a[1])]])
X += 0.06 * rng.normal(size=X.shape)
n, k, K = len(X), 2, 8

# the graph: 1 when both are among the K nearest of each other, 1/2 when only one is
far = ((X[:, None] - X[None]) ** 2).sum(axis=2)
near = far.argsort(axis=1)[:, 1:K + 1]
A = np.zeros((n, n))
A[np.arange(n)[:, None], near] = 1
W = (A + A.T) / 2

# eigenvectors of the symmetric Laplacian, divided by the root of the degree
d = W.sum(axis=1)
L = np.eye(n) - W / np.sqrt(d[:, None] * d)
values, V = np.linalg.eigh(L)                         # from small to great
Y = V[:, :k] / np.sqrt(d)[:, None]

# k-means in the map: the second centre starts at the point that is farthest from the first
C = Y[[0, ((Y - Y[0]) ** 2).sum(axis=1).argmax()]]
for _ in range(50):
    answer = ((Y[:, None] - C) ** 2).sum(axis=2).argmin(axis=1)
    C = np.array([Y[answer == g].mean(axis=0) for g in range(k)])

print('eigenvalues:', values[:4].round(4))
print('rows in each group:', np.bincount(answer))`,
    library: `import numpy as np
from sklearn.cluster import SpectralClustering

rng = np.random.default_rng(0)
a = np.pi * rng.random((2, 100))                       # two half circles that reach into each other
X = np.concatenate([np.c_[np.cos(a[0]), np.sin(a[0])], np.c_[1 - np.cos(a[1]), 0.5 - np.sin(a[1])]])
X += 0.06 * rng.normal(size=X.shape)

# scikit-learn counts the row itself as one of its neighbours, so 9 here are 8 others
model = SpectralClustering(n_clusters=2, affinity='nearest_neighbors', n_neighbors=9, random_state=0)
answer = model.fit_predict(X)
print('rows in each group:', np.bincount(answer))`,
    way: 'walk',
    params: { k: 2, neighbours: 8, graph: 'nearest', scale: false, gap: false },
    same: 'labels',
    near: 0,
  },
  stage: {
    sets: ['moons', 'circles', 'blobs-stretched', 'penguins'], set: 'moons', way: 'walk', show: [0, 1], views: ['plane', 'plane:map', 'bars', 'plane:heat', 'series', 'matrix', 'values'], params: { k: 2, neighbours: 5 },
    names: { class: 'Group', values: { loss: 'Cut, first of the vectors, then of the groups', bound: 'Lowest cut that is possible' } },
  },
  large: null,
  related: ['k-means', 'hierarchical-clustering', 'dbscan', 'kernel-pca'],
  sources: [
    { title: 'U. von Luxburg: A tutorial on spectral clustering (2007)', url: 'https://arxiv.org/abs/0711.0189' },
    { title: 'J. Shi, J. Malik: Normalized cuts and image segmentation (2000)', url: 'https://doi.org/10.1109/34.868688' },
    { title: 'A. Y. Ng, M. I. Jordan, Y. Weiss: On spectral clustering: analysis and an algorithm (2001)', url: 'https://proceedings.neurips.cc/paper/2001/hash/801272ee79cfde7fa5960571fee36b9b-Abstract.html' },
    { title: 'K. Wu, H. Simon: Thick-restart Lanczos method for large symmetric eigenvalue problems (2000)', url: 'https://doi.org/10.1137/S0895479898334605' },
    { title: 'scikit-learn: SpectralClustering', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.cluster.SpectralClustering.html' },
  ],
};
