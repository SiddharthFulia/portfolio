const t = String.raw;

export default {
  slug: 'linear-discriminant-analysis',
  title: 'Discriminant analysis',
  also: ['LDA', 'Fisher\'s linear discriminant', 'QDA, quadratic discriminant analysis'],
  family: 'linear',
  level: 2,
  about: 'Gives every class a middle and a spread, and puts a new row into the class it fits best.',
  idea: [
    'Think of each class as a cloud of points. The cloud has a middle, the mean of its rows, and a shape that says how far its rows lie from the middle and in which directions. A new row belongs to the cloud it fits best. Classes with many rows get a head start.',
    'If all clouds have the same shape, the border between two classes is a straight line. That is linear discriminant analysis. If each cloud keeps its own shape, the borders are curves. That is the quadratic version.',
    'R. A. Fisher came from another side in 1936. He asked: from which direction do the classes look furthest apart, compared with their width? The answer is a small set of new columns, good for pictures too, and it leads to the same straight borders.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'The rows of each class are counted. Their share of all rows is what we believe about a row before we look at its columns.', eq: ['share', 'objective'] },
    { id: 'means', title: 'Find the middles', say: 'The mean of every column, class after class. These are the middles of the clouds.', eq: ['mean'] },
    { id: 'spread', title: 'Measure the spread', say: 'For every row: how far is it from the middle of its own class? Products of these distances, added up, say how wide the clouds are and which columns go together.', eq: ['pooled', 'own'] },
    { id: 'table', title: 'Settle the tables', say: 'The linear ways put the spreads of all classes into one table. The quadratic way keeps one for each class. Shrinkage pulls a table towards a round cloud.', eq: ['pooled', 'own', 'shrink'] },
    { id: 'whiten', title: 'Make the clouds round', say: 'The columns are mixed so that the spread inside the classes is 1 in every direction. Now only the distances between the middles count. The loss of this way is the share of the class differences that no direction holds yet: 1 at the start, 0 at the end.', eq: ['whiten'], ways: ['fisher', 'ascent'] },
    { id: 'direction', title: 'Read off the directions', say: 'The eigenvectors of one small matrix are the directions, best first. The eigenvalue says how far the classes stand apart along it.', eq: ['ratio', 'eigen'], ways: ['fisher'] },
    { id: 'climb', title: 'Turn uphill', say: 'A random direction turns towards the side where the classes come further apart, round after round. When the slope is 0, the next direction starts at right angles to it.', eq: ['climb'], ways: ['ascent'] },
    { id: 'border', title: 'Score each class', say: 'Each class gets a formula that gives a score to any row. Where two classes have the same score, there is the border.', eq: ['score', 'quadratic'], ways: ['densities', 'quadratic'] },
    { id: 'done', title: 'Ready', say: 'The scores become probabilities, and the greatest one wins.', eq: ['bayes'] },
  ],
  math: [
    { id: 'share', title: 'The share of a class', tex: t`\pi_k = \frac{n_k}{n}`, say: 'Before looking at a row, a common class is more likely than a rare one.', signs: [[t`\pi_k`, 'share of class k'], ['n_k', 'number of rows in class k'], ['n', 'number of rows']] },
    { id: 'objective', title: 'What is made small', tex: t`J(\pi, \mu, \Sigma) = -\frac{1}{n} \sum_{i=1}^{n} \log\Big( \pi_{y_i}\, \mathcal N(x_i;\, \mu_{y_i}, \Sigma) \Big)`, say: 'The model is a bell in many dimensions for each class. The best shares, middles and spreads are those that make the rows we have seen most likely. J is the minus logarithm of that chance, per row.', signs: [['J', 'the loss of the two density ways'], [t`\mathcal N`, 'density of the bell curve in d columns'], ['y_i', 'class of row i']] },
    { id: 'mean', title: 'The middle of a class', tex: t`\mu_k = \frac{1}{n_k} \sum_{i:\, y_i = k} x_i`, say: 'The plain mean over the rows of that class.', signs: [[t`\mu_k`, 'middle of class k'], ['x_i', 'the columns of row i'], ['k', 'number of the class']] },
    { id: 'pooled', title: 'One spread for all classes', tex: t`\Sigma = \frac{1}{n} \sum_{i=1}^{n} (x_i - \mu_{y_i})(x_i - \mu_{y_i})^\top, \qquad \sigma_j = \sqrt{\Sigma_{jj}}`, say: 'Each row is compared with the middle of its own class, and all classes share the result. On the diagonal stand the variances, beside it how two columns go together.', signs: [[t`\Sigma`, 'table of the spread inside the classes'], [t`\sigma_j`, 'deviation of column j inside the classes']] },
    { id: 'own', title: 'Each class its own spread', tex: t`\Sigma_k = \frac{1}{n_k} \sum_{i:\, y_i = k} (x_i - \mu_k)(x_i - \mu_k)^\top, \qquad \sigma_j = \sqrt{(\Sigma_k)_{jj}}`, say: 'The same sum over one class only. It has d(d + 1)/2 different numbers for every class, so it needs more rows.', signs: [[t`\Sigma_k`, 'table of the spread of class k']] },
    { id: 'shrink', title: 'Shrinkage', tex: t`\Sigma_k \leftarrow (1-\lambda)\,\Sigma_k + \lambda\,\Sigma, \qquad \Sigma \leftarrow (1-s)\,\Sigma + s\,\frac{\operatorname{tr}\Sigma}{d}\, I`, say: 'A table made from few rows is shaky. It is mixed with something calmer: the table of all classes together, or a round cloud with the same mean variance.', signs: [['s', 'shrinkage, 0 for none and 1 for a round cloud'], [t`\lambda`, 'common part, only in the quadratic way'], ['I', 'ones on the diagonal, zeros elsewhere']] },
    { id: 'score', title: 'The straight score', tex: t`\delta_k(x) = x^\top \Sigma^{-1} \mu_k + b_k, \qquad b_k = -\tfrac12\, \mu_k^\top \Sigma^{-1} \mu_k + \log \pi_k`, say: 'A weighted sum of the columns and one fixed number for each class.', signs: [[t`\delta_k(x)`, 'score of class k for the row x'], ['b_k', 'fixed number of class k']] },
    { id: 'quadratic', title: 'The curved score', tex: t`\delta_k(x) = -\tfrac12 \log|\Sigma_k| - \tfrac12 (x - \mu_k)^\top \Sigma_k^{-1} (x - \mu_k) + \log \pi_k`, say: 'The distance to the middle is measured in the spread of that class. A wide cloud pays for its size in the first term.', signs: [[t`\log|\Sigma_k|`, 'logarithm of the size of the cloud, squared']] },
    { id: 'bayes', title: 'From scores to probabilities', tex: t`P(k \mid x) = \frac{e^{\delta_k(x)}}{\sum_l e^{\delta_l(x)}}, \qquad \hat y = \arg\max_k\, \delta_k(x)`, say: 'This is Bayes\' rule. Everything that is the same for all classes has dropped out.', signs: [['P(k \\mid x)', 'probability of class k for the row x'], [t`\hat y`, 'the answer']] },
    { id: 'ratio', title: 'Fisher\'s ratio', tex: t`F(v) = \frac{v^\top S_B\, v}{v^\top S_W\, v}, \qquad S_W = \Sigma, \quad S_B = \sum_k \pi_k (\mu_k - \mu)(\mu_k - \mu)^\top`, say: 'Look at the rows along a direction v. Above the line: how far the middles lie apart. Below it: how wide the classes are.', signs: [['v', 'a direction among the columns'], ['S_B', 'spread between the middles of the classes'], ['S_W', 'spread inside the classes'], [t`\mu`, 'mean of all rows']] },
    { id: 'whiten', title: 'Round clouds', tex: t`S_W = L L^\top, \quad z = L^{-1}(x - \mu), \qquad M = \sum_k \pi_k\, z_k z_k^\top`, say: 'In the new columns z every class has spread 1 in all directions. The trace of M is the mean squared distance of the middles from the centre.', signs: [['L', 'triangle with L times its mirror image equal to the spread'], ['z_k', 'middle of class k in the new columns'], [t`\operatorname{tr} M`, 'all differences between the classes, added up']] },
    { id: 'eigen', title: 'The directions', tex: t`S_B\, v_i = \lambda_i\, S_W\, v_i \;\Longleftrightarrow\; M u_i = \lambda_i u_i, \quad v_i = L^{-\top} u_i`, say: 'With K classes there are at most K − 1 directions with a value above 0, because K middles span no more.', signs: [[t`\lambda_i`, 'how far the classes stand apart along direction i'], ['u_i', 'direction i among the round clouds'], ['i', 'number of the direction']] },
    { id: 'climb', title: 'The step uphill', tex: t`R(u) = \frac{u^\top M u}{\operatorname{tr} M\; u^\top u}, \qquad u \leftarrow u + \eta\, \nabla R(u), \quad u \leftarrow \frac{u}{\lVert u \rVert}`, say: 'R is the share of the class differences that lies along u. After a direction is found, its part is taken out of M and the next one starts.', signs: [['R(u)', 'share of the class differences along u'], [t`\eta`, 'learning rate'], [t`\nabla R`, 'the partial derivatives of R, see below']] },
  ],
  derive: [
    { tex: t`J = \frac{d}{2}\log 2\pi - \sum_k \pi_k^{\text{seen}} \log \pi_k + \frac12 \log|\Sigma| + \frac{1}{2n} \sum_i (x_i - \mu_{y_i})^\top \Sigma^{-1} (x_i - \mu_{y_i})`, say: 'Put the formula of the bell curve into J. The seen share is the number of rows of the class divided by n. Shares, middles and spread now stand in parts of their own.' },
    { tex: t`\frac{\partial}{\partial \pi_k} \Big( J + \alpha \big( \textstyle\sum_l \pi_l - 1 \big) \Big) = -\frac{n_k}{n\, \pi_k} + \alpha = 0 \;\Longrightarrow\; \pi_k = \frac{n_k}{n}`, say: 'The shares have to add up to 1, which a multiplier α takes care of. Adding up over all classes gives α = 1.' },
    { tex: t`\frac{\partial J}{\partial \mu_k} = -\frac{1}{n}\, \Sigma^{-1} \sum_{i:\, y_i = k} (x_i - \mu_k) = 0 \;\Longrightarrow\; \mu_k = \frac{1}{n_k} \sum_{i:\, y_i = k} x_i`, say: 'The distances from the best middle cancel each other. So it is the mean, whatever the spread is.' },
    { tex: t`\frac{\partial J}{\partial P} = \frac12 \left( S - P^{-1} \right), \qquad P = \Sigma^{-1}, \quad S = \frac1n \sum_i (x_i - \mu_{y_i})(x_i - \mu_{y_i})^\top`, say: 'Differentiate by the inverse table P. The derivative of log|P| is the inverse of P, that of the trace of PS is S.' },
    { tex: t`\frac{\partial J}{\partial P} = 0 \;\Longrightarrow\; \Sigma = S`, say: 'The best common table is the mean over all rows, each measured from its own class. Everything is known after two passes, with no step size and no rounds.' },
    { tex: t`\log \big( \pi_k\, \mathcal N(x; \mu_k, \Sigma) \big) = \underbrace{-\tfrac12 x^\top \Sigma^{-1} x}_{\text{same for all } k} + x^\top \Sigma^{-1} \mu_k - \tfrac12 \mu_k^\top \Sigma^{-1} \mu_k + \log \pi_k + \text{const}`, say: 'Multiply out the squared distance. The part that is quadratic in x is the same for all classes and drops out. What is left is the straight score. With a table for each class it does not drop out, and the border is a curve.' },
    { tex: t`\delta_k(x) = \delta_l(x) \;\Longleftrightarrow\; x^\top \Sigma^{-1} (\mu_k - \mu_l) = b_l - b_k`, say: 'The border between two classes is a straight line in two columns and a flat plane in more.' },
    { tex: t`\frac{\partial F}{\partial v} = \frac{2}{v^\top S_W v} \big( S_B v - F(v)\, S_W v \big) = 0 \;\Longleftrightarrow\; S_B v = F(v)\, S_W v`, say: 'Now Fisher\'s way: the quotient rule on his ratio. Where the slope is zero stands a generalised eigenvalue problem, and the eigenvalue is the ratio itself. The best direction belongs to the greatest one.' },
    { tex: t`v = L^{-\top} u: \quad F(v) = \frac{u^\top M u}{u^\top u}, \qquad \nabla R(u) = \frac{2}{\operatorname{tr} M\; u^\top u} \left( M u - \frac{u^\top M u}{u^\top u}\, u \right)`, say: 'Among the round clouds the problem is an ordinary one with the symmetric matrix M. This slope is what the step by step way climbs.' },
    { tex: t`\sum_i v_i v_i^\top (\mu_k - \mu_l) = \Sigma^{-1} (\mu_k - \mu_l)`, say: 'With all directions kept, distances between the middles are the same as before. So both roads give the same borders. Fewer directions give a simpler rule.' },
  ],
  flow: {
    tex: t`\frac{du}{dt} = \nabla R(u) = \frac{2}{\operatorname{tr} M} \big( M u - (u^\top M u)\, u \big) \;\Longrightarrow\; u(t) = \frac{e^{2tM / \operatorname{tr} M}\, u_0}{\lVert e^{2tM / \operatorname{tr} M}\, u_0 \rVert}`,
    say: 'The density ways and the eigenvectors have no differential equation: a formula gives the answer. Only the step by step way follows a slope, and for smaller and smaller steps it becomes this flow on a sphere. It can be solved exactly. Each part of u grows like an exponential of its eigenvalue, so the greatest one wins, and the part along direction j fades like exp(−2(r₁ − r_j)t), where r is the share of a direction. On the penguins the shares are 0.870 and 0.130, which makes exp(−1.48 t). One step with η = 0.3 is Euler\'s method and multiplies that part by 0.56 where the flow has 0.64. Above η = 1.15 the steps overshoot by more than they gain and no longer settle. For the last direction that begins at 1, because it holds all that is left.',
    signs: [['u', 'the direction, always of length 1'], ['u_0', 'the random start'], ['M', 'spread between the classes among round clouds'], ['t', 'time of the flow, rate times number of rounds']],
    view: 'flow',
  },
  ways: {
    densities: { say: 'Two passes over the rows: means, then spreads. One triangle is solved for each class. It gives the probabilities at once.', good: 'The quickest of all classifiers here that look at several columns together: 80,000 rows with 8 columns in about a tenth of a second.', bad: 'It gives a rule but no picture of why.' },
    fisher: { say: 'Solves the eigenvalue problem of Fisher\'s ratio. With all directions kept its probabilities differ from those of the class densities by less than 0.000000000000001 on the penguins.', good: 'Shows how many directions matter. On iris the first one holds 99 % of the class differences.', bad: 'Keeping too few directions costs a lot: one in place of two takes the penguins from 98.7 % to 84.2 % of the held-out rows, on average over 200 splits.' },
    ascent: { say: 'Starts with a random direction and follows the slope of the same ratio. On the penguins the first direction stands after 39 rounds and the second after 28 more.', good: 'Shows what an eigenvector is: the place where turning no longer helps. It only needs products with a table, which also works where the table is too large to solve.', bad: 'Slow when two directions are almost equally good. On the digits 100 rounds are not enough for 8 of the 9 directions.' },
    quadratic: { say: 'Every class keeps its own table. The set Two rings has both middles in the same place, and only the spreads differ: straight borders are right for 52 % of the held-out rows, curved ones for 99.6 %.', good: 'Finds rings, ellipses and other smooth borders.', bad: 'Many more numbers to estimate. With 40 rows for 30 columns it falls to 70 % on the breast cancer set.' },
  },
  cost: { train: t`O(nd^2 + d^3)`, predict: 'O(Kd)', memory: 'O(d^2 + Kd)', say: 'The spreads cost d² products for each row, and one table has to be solved. The quadratic way keeps K tables and needs d² steps for each class when it predicts.' },
  good: [
    'No learning rate and no rounds, except for the step by step way: two passes over the rows, and the same answer every time.',
    'Works with many classes at once and gives probabilities for each.',
    'The directions make a good picture: thirteen columns of the wine set become two, and 99 % of the held-out rows are still right.',
    'Needs few rows if the clouds are more or less bell shaped, and shrinkage stretches that further.',
  ],
  bad: [
    'It sees only means and spreads. On the set Four corners (XOR) all means are in the middle, and the linear version is right for 45 % of the new rows.',
    'Rows far away pull the means and widen the tables, for their whole class.',
    'With about as many columns as rows the table can hardly be inverted. Without shrinkage 40 rows of the breast cancer set give 80 % on the other rows, the mean of 200 draws.',
  ],
  mistakes: [
    'Shrinking columns of very different size. Body mass in grams swamps bill length in millimetres: shrinkage 0.1 gives 71.9 % on the raw penguins and 98.6 % on scaled columns.',
    'Leaving the shrinkage at 0 with few rows. The formula of Ledoit and Wolf lifts the 80 % on 40 rows to 94 %, without any search.',
    'Mixing it up with principal components. Those look for the widest direction and never see the classes.',
    'Trusting the shares when the sample was not drawn at random. If you collected as many sick as healthy people, the shares say nothing about the street.',
    'Taking the directions from all rows and then testing on some of them. The test rows must not help to find the directions.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
middle = np.array([[0, 0, 0], [2, 1, 0], [0, 2, 1]])
y = rng.integers(0, 3, size=240)
X = middle[y] + rng.normal(size=(240, 3)) @ np.array([[1, 0.5, 0], [0, 0.8, 0.3], [0, 0, 0.6]])

# Shares, middles, and one table of the spread inside the classes
share = np.bincount(y) / len(y)
mu = np.array([X[y == k].mean(axis=0) for k in range(3)])
away = X - mu[y]
sigma = away.T @ away / len(X)

# A straight score for each class, then probabilities
W = np.linalg.solve(sigma, mu.T)
b = np.log(share) - 0.5 * np.sum(mu.T * W, axis=0)
score = X @ W + b
P = np.exp(score - score.max(axis=1, keepdims=True))
P /= P.sum(axis=1, keepdims=True)
print('right:', (P.argmax(axis=1) == y).mean())

# Fisher: the directions along which the classes stand furthest apart
L = np.linalg.cholesky(sigma)
Z = np.linalg.solve(L, (mu - X.mean(axis=0)).T).T
value, U = np.linalg.eigh(Z.T @ (share[:, None] * Z))
V = np.linalg.solve(L.T, U[:, ::-1][:, :2])
print('share of each direction:', (value[::-1] / value.sum()).round(3))

# The nearest middle along these directions is the same rule
near = -0.5 * ((X @ V)[:, None] - mu @ V) ** 2
same = (near.sum(axis=2) + np.log(share)).argmax(axis=1)
print('same answer:', (same == P.argmax(axis=1)).all())

answer = P`,
    library: `import numpy as np
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis, QuadraticDiscriminantAnalysis

rng = np.random.default_rng(0)
middle = np.array([[0, 0, 0], [2, 1, 0], [0, 2, 1]])
y = rng.integers(0, 3, size=240)
X = middle[y] + rng.normal(size=(240, 3)) @ np.array([[1, 0.5, 0], [0, 0.8, 0.3], [0, 0, 0.6]])

# solver='svd', the default, divides by n - 3 in place of n: almost the same
model = LinearDiscriminantAnalysis(solver='eigen').fit(X, y)
print('right:', model.score(X, y))
print('share of each direction:', model.explained_variance_ratio_.round(3))

few = LinearDiscriminantAnalysis(solver='eigen', shrinkage='auto').fit(X, y)
curved = QuadraticDiscriminantAnalysis().fit(X, y)
print('with shrinkage:', few.score(X, y), ' with curves:', curved.score(X, y))

answer = model.predict_proba(X)`,
    way: 'densities',
    gives: 'proba',
    same: 'exact',
    near: 1e-10,
  },
  stage: { sets: ['penguins', 'iris', 'wine', 'blobs-stretched', 'circles', 'digits'], set: 'penguins', way: 'ascent', show: [0, 1], views: ['plane', 'plane:map', 'flow', 'series', 'matrix', 'bars', 'values'], params: {} },
  large: { server: 'mixture-large' },
  related: ['logistic-regression', 'softmax-regression', 'gaussian-naive-bayes', 'gaussian-mixture', 'pca'],
  sources: [
    { title: 'R. A. Fisher: The use of multiple measurements in taxonomic problems (1936)', url: 'https://doi.org/10.1111/j.1469-1809.1936.tb02137.x' },
    { title: 'J. Friedman: Regularized discriminant analysis (1989)', url: 'https://doi.org/10.1080/01621459.1989.10478752' },
    { title: 'O. Ledoit, M. Wolf: A well-conditioned estimator for large-dimensional covariance matrices (2004)', url: 'https://doi.org/10.1016/S0047-259X(03)00096-4' },
    { title: 'E. Oja: Simplified neuron model as a principal component analyzer (1982), the same flow', url: 'https://doi.org/10.1007/BF00275687' },
    { title: 'scikit-learn: Linear and quadratic discriminant analysis', url: 'https://scikit-learn.org/stable/modules/lda_qda.html' },
  ],
};
