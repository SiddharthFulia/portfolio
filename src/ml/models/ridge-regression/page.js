const t = String.raw;

export default {
  slug: 'ridge-regression',
  title: 'Ridge regression',
  also: ['L2 penalty', 'Weight decay', 'Tikhonov regularisation'],
  family: 'linear',
  level: 2,
  about: 'Linear regression in which large weights cost something, so it stays calm with few rows and similar columns.',
  idea: [
    'You want to predict a number from several columns, for example the rent of a flat from its size, its age and its way to the centre. Linear regression gives each column a weight. With few rows, or with columns that say nearly the same, those weights follow the chance in the rows.',
    'Ridge regression makes large weights cost something. It adds the squares of all weights, times a number λ, to the error. A weight grows only as long as it takes away more error than it costs.',
    'No weight becomes exactly 0. What shrinks most are the directions in which the rows hardly differ, because there the rows say least. Columns that say the same share one weight between them.',
    'You accept a little more error on the known rows for less error on new ones. In 20 draws of 60 flats the typical error on 20,000 new flats fell from 134.5 to 130.8 with λ = 0.1. No model can get much below 120, because that much is chance.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Every column and the answer get mean 0 and deviation 1, so that one penalty is fair to all. All weights are 0, and the loss is half the variance of the answer: 0.5.', eq: ['objective'] },
    { id: 'gather', title: 'Add up the rows', say: 'One pass over the rows fills a small table: how alike each pair of columns is, and how alike each column and the answer are. After this the rows are not needed again.', eq: ['table'] },
    { id: 'lift', title: 'Lift the diagonal', say: 'λ is added to every number on the diagonal of the table. A column now agrees with itself a little more than with any copy of it, so the system always has one answer.', eq: ['solve'], ways: ['cholesky'] },
    { id: 'triangle', title: 'Turn into a triangle', say: 'The lifted table is written as a triangle times its mirror image. Each row takes out what its column has in common with the columns above.', eq: ['triangle'], ways: ['cholesky'] },
    { id: 'solve', title: 'Solve twice', say: 'With a triangle there is always one row with a single unknown. Once from above, once from below, and all weights are known.', eq: ['back'], ways: ['cholesky'] },
    { id: 'directions', title: 'Find the directions', say: 'The table is turned into directions at right angles. In the first the rows differ most, in the last least.', eq: ['directions'], ways: ['svd'] },
    { id: 'shrink', title: 'Shrink each direction', say: 'A direction with much spread keeps nearly all of its share of the answer. One with little spread loses nearly all of it.', eq: ['shrink'], ways: ['svd'] },
    { id: 'step', title: 'Step downhill', say: 'Every weight moves against its slope. With the penalty the walk ends at the ridge answer. Without it the walk is stopped at the time 1/λ and ends close by.', eq: ['step', 'early'], ways: ['descent', 'stopped'] },
    { id: 'done', title: 'Arrived', say: 'The weights are turned back into the units of the columns. The sum of all kept shares says how many weights the model really has to play with.', eq: ['freedom', 'units'] },
  ],
  math: [
    { id: 'objective', title: 'What is made small', tex: t`J(w) = \frac{1}{2n} \sum_{i=1}^{n} \Big( y_i - \sum_{j=1}^{d} w_j x_{ij} \Big)^2 + \frac{\lambda}{2} \sum_{j=1}^{d} w_j^2`, say: 'Half the mean squared error plus the price of the weights. Columns and answer have mean 0 and deviation 1 here. So no fixed number is needed, and it is never punished.', signs: [['J', 'the loss that is made small'], [t`\lambda`, 'strength of the penalty'], ['w_j', 'weight of column j'], ['x_{ij}', 'value of column j in row i, scaled'], ['y_i', 'answer of row i, scaled'], ['n', 'number of rows'], ['d', 'number of columns']] },
    { id: 'table', title: 'The table of products', tex: t`\begin{aligned} G &= \frac{1}{n} X^\top X, \qquad c = \frac{1}{n} X^\top y \\ J(w) &= \tfrac12 - c^\top w + \tfrac12\, w^\top G\, w + \tfrac{\lambda}{2}\, w^\top w \end{aligned}`, say: 'With scaled columns G holds the correlations of the columns with each other, and c those with the answer. The loss of any weights follows from these two alone.', signs: [['G', 'table of d × d correlations'], ['c', 'correlation of each column with the answer'], ['X', 'all rows, one below the other'], ['n', 'rows that are added up']] },
    { id: 'solve', title: 'The exact answer', tex: t`\frac{\partial J}{\partial w_j} = \sum_{k=1}^{d} G_{jk} w_k - c_j + \lambda w_j = 0 \quad \Longrightarrow \quad (G + \lambda I)\, w = c`, say: 'Where every partial derivative is 0 the loss is lowest. The penalty only adds λ on the diagonal of the system.', signs: [[t`\partial J / \partial w_j`, 'slope of the loss for weight j'], [t`\lambda`, 'strength of the penalty'], ['I', 'table with ones on its diagonal']] },
    { id: 'triangle', title: 'The triangle', tex: t`G + \lambda I = L L^\top, \qquad L_{ii} = \sqrt{G_{ii} + \lambda - \sum_{k < i} L_{ik}^2}`, say: 'Cholesky\'s method. The number under the root is never below λ, so the root always exists, also when columns repeat each other.', signs: [['L', 'triangle, zeros above the diagonal'], ['L_{ii}', 'what is new in column i'], ['i', 'the row that is worked out']] },
    { id: 'back', title: 'Solve from above, then from below', tex: t`z_i = \frac{1}{L_{ii}} \Big( c_i - \sum_{k < i} L_{ik} z_k \Big), \qquad w_i = \frac{1}{L_{ii}} \Big( z_i - \sum_{k > i} L_{ki} w_k \Big)`, say: 'In each row everything but one number is known already.', signs: [['z_i', 'number in between, from above'], ['w_i', 'weight of column i, from below'], ['i', 'the row that is solved']] },
    { id: 'directions', title: 'The directions of the rows', tex: t`\frac{1}{\sqrt n}\, X = U S^{1/2} V^\top, \qquad G = \sum_{k=1}^{d} s_k\, v_k v_k^\top, \qquad v_k^\top v_l = \begin{cases} 1 & k = l \\ 0 & k \ne l \end{cases}`, say: 'The singular value decomposition of the rows. Its right directions are also those of G, so the small table is enough to find them.', signs: [['v_k', 'direction k, a mix of the columns'], ['s_k', 'spread of the rows along direction k'], ['k', 'number of the direction']] },
    { id: 'shrink', title: 'How much of a direction is kept', tex: t`w = \sum_{k=1}^{d} f_k\, \frac{v_k^\top c}{s_k}\, v_k, \qquad f_k = \frac{s_k}{s_k + \lambda}`, say: 'Without a penalty every f is 1, and that is least squares. With it a direction keeps half when its spread is λ.', signs: [['f_k', 'share of direction k that is kept, between 0 and 1'], ['s_k', 'its spread'], [t`\lambda`, 'strength of the penalty'], ['k', 'number of the direction']] },
    { id: 'freedom', title: 'How many weights are left in effect', tex: t`\mathrm{df}(\lambda) = \sum_{k=1}^{d} \frac{s_k}{s_k + \lambda}`, say: 'The effective degrees of freedom. On all 60 flats with 12 columns they are 11.1 at λ = 0.01, 8.7 at 0.1, 4.5 at 1 and 1.0 at 10.', signs: [[t`\mathrm{df}`, 'effective degrees of freedom'], ['d', 'number of columns']] },
    { id: 'step', title: 'The step downhill', tex: t`w_j \leftarrow w_j - \eta\, g_j, \qquad g_j = \frac{\partial J}{\partial w_j}, \qquad \eta = \frac{r}{s_1 + \lambda}`, say: 'The step length is counted in units of the steepest bend. With r below 2 the walk arrives, above 2 it runs away.', signs: [[t`\eta`, 'length of a step'], ['g_j', 'slope for weight j'], ['w_j', 'weight of column j'], ['j', 'the column with the steepest slope'], ['r', 'step length of the settings'], ['s_1', 'the greatest spread']] },
    { id: 'early', title: 'Stopping instead of a penalty', tex: t`w(t) = \sum_{k=1}^{d} \big( 1 - e^{-s_k t} \big)\, \frac{v_k^\top c}{s_k}\, v_k, \qquad t = m\,\eta = \frac{1}{\lambda}`, say: 'Descent on the error alone learns the wide directions first. When it is stopped at the time 1/λ, the narrow ones have hardly begun.', signs: [['t', 'time so far: rounds times step length'], [t`\eta`, 'length of a step'], ['m', 'number of rounds'], [t`\lambda`, 'the penalty that this stands in for']] },
    { id: 'units', title: 'Back to the units of the columns', tex: t`w_j^{\text{raw}} = \frac{\sigma_y}{\sigma_j}\, w_j, \qquad b = \bar y - \sum_{j=1}^{d} w_j^{\text{raw}}\, \bar x_j`, say: 'The fixed number b follows from the means. In this way it is free of any penalty.', signs: [[t`\sigma_j`, 'deviation of column j'], [t`\sigma_y`, 'deviation of the answer'], [t`\bar x_j, \bar y`, 'means of column j and of the answer'], ['b', 'the fixed number']] },
    { id: 'belief', title: 'The same as a belief about the weights', tex: t`w_j \sim \mathcal N(0, \tau^2), \quad \varepsilon_i \sim \mathcal N(0, \sigma^2) \;\Rightarrow\; -\log p(w \mid y) = \frac{n}{\sigma^2}\, J(w) + \text{const}, \quad \lambda = \frac{\sigma^2}{n \tau^2}`, say: 'If you believe beforehand that weights are small, spread like a bell curve, ridge gives the most likely weights. More rows make the belief count less.', signs: [[t`\tau^2`, 'variance you expect of the weights'], [t`\sigma^2`, 'variance of the chance in the answers'], [t`\varepsilon_i`, 'chance in the answer of row i']] },
  ],
  derive: [
    { tex: t`\begin{aligned} J(w) &= \frac{1}{2n} \lVert y - Xw \rVert^2 + \frac{\lambda}{2} \lVert w \rVert^2 \\ &= \frac{1}{2n} y^\top y - c^\top w + \frac12 w^\top G w + \frac{\lambda}{2} w^\top w \end{aligned}`, say: 'Multiply the square out. Everything the rows have to say is in G and c. The first term is one half, because the answer has variance 1.' },
    { tex: t`\frac{\partial J}{\partial w_j} = -\frac{1}{n} \sum_{i} x_{ij} \Big( y_i - \sum_k w_k x_{ik} \Big) + \lambda w_j`, say: 'The chain rule on the first form: the square gives a 2 that cancels the half, the inner derivative is minus the value of the column. The penalty gives λ times the weight.' },
    { tex: t`\nabla J(w) = (G + \lambda I)\, w - c`, say: 'All partial derivatives in one line.' },
    { tex: t`z^\top (G + \lambda I)\, z = \frac{1}{n} \lVert Xz \rVert^2 + \lambda \lVert z \rVert^2 \ge \lambda \lVert z \rVert^2 > 0`, say: 'G + λI holds the second derivatives. In every direction z the loss bends upwards, by at least λ. So there is exactly one lowest point, whatever the rows look like.' },
    { tex: t`\nabla J(w) = 0 \;\Longleftrightarrow\; (G + \lambda I)\, w = c`, say: 'At the lowest point the slope is 0. This is the system that the first way solves.' },
    { tex: t`G\, v_k = s_k v_k \;\Longrightarrow\; (s_k + \lambda)\, v_k^\top w = v_k^\top c`, say: 'Multiply the system with a direction of G from the left. The d equations fall apart into d single ones, each with one unknown.' },
    { tex: t`w = \sum_k \frac{v_k^\top c}{s_k + \lambda}\, v_k = \sum_k \frac{s_k}{s_k + \lambda} \cdot \frac{v_k^\top c}{s_k}\, v_k`, say: 'Put the parts together again. The second factor is the answer of least squares in this direction, the first is the share that ridge keeps of it.' },
    { tex: t`\min_w \frac{1}{2n} \lVert y - Xw \rVert^2 \;\text{ with }\; \lVert w \rVert \le \rho \;\Longrightarrow\; \nabla\, \frac{1}{2n} \lVert y - Xw \rVert^2 = -\lambda w`, say: 'The same answer seen as a limit on the length of w. At the best point on the edge the slope of the error points straight inwards, along w. In the picture: the line of equal error touches the circle.' },
    { tex: t`a_k^{(m+1)} = \big( 1 - \eta (s_k + \lambda) \big)\, a_k^{(m)}, \qquad a_k = v_k^\top (w - w^*)`, say: 'For the walk downhill look at the distance to the goal along each direction. Every round multiplies it by the same factor. It shrinks when η is below 2 / (s + λ), and the direction with the greatest spread is the first to break this.' },
  ],
  flow: {
    tex: t`\frac{dw}{dt} = -\nabla J(w) = c - (G + \lambda I)\, w \;\Longrightarrow\; w(t) = \sum_{k=1}^{d} \frac{1 - e^{-(s_k + \lambda) t}}{s_k + \lambda}\, (v_k^\top c)\, v_k`,
    say: 'With ever smaller steps the descent becomes a flow, and this one can be solved exactly: along each direction the way that is left shrinks like exp(−(s + λ)t). Gradient descent is Euler\'s method for it, with the factor 1 − η(s + λ) in each round. Now leave the penalty out and stop the flow at the time t = 1/λ. A direction with spread s then keeps 1 − exp(−s/λ), where ridge keeps s/(s + λ). Both are near 1 for wide directions and near 0 for narrow ones, and they never differ by more than 0.204. Ali, Kolter and Tibshirani proved more: the risk of the stopped flow, its mean squared distance from the true weights, is at most 1.69 times that of ridge, at every time. In the first run here, 48 flats and λ = 0.1, the stopped way ends after 69 rounds, and no scaled weight is more than 0.047 away from ridge.',
    signs: [['t', 'time of the flow, step length times number of rounds'], ['s_k, v_k', 'spread and direction k of the rows'], ['c', 'correlations of the columns with the answer'], [t`\lambda`, 'strength of the penalty, 0 for the stopped way']],
    view: 'flow',
  },
  ways: {
    cholesky: { say: 'The table with λ on its diagonal is a system of d equations. A triangle solves it at once, without a rate to choose.', good: 'One pass over the rows, then only the small table counts. A million rows with 10 columns took 0.3 s on a desktop processor.', bad: 'For another λ the triangle is worked out anew. It gives the weights, but does not show what the penalty did.' },
    svd: { say: 'The table is turned into its own directions, the same as in the singular value decomposition of the rows. Each direction then keeps the share s / (s + λ). You see directly what the penalty takes away.', good: 'When the directions are known, any other λ costs only d² steps more. The curves of the weights against λ are made like this.', bad: 'Finding the directions is the dearest step: with 2,000 rows and 500 columns it took 0.95 s in all, the triangle 0.33 s.' },
    descent: { say: 'Each round goes one step against the slope of the loss with its penalty. The penalty helps the walk: it bends the flat directions, so they need fewer rounds.', good: 'Needs only the slope. So it also works for models that have no formula for the best weights.', bad: 'In the first run here it takes 787 rounds until no weight is more than 0.0000001 away from the exact answer.' },
    stopped: { say: 'No penalty at all. Plain descent is ended at the time 1/λ, after 1/(λη) rounds. What the rows say only faintly has not been learned by then.', good: 'Shows why ending a training early works like a penalty. Every time of the walk stands for one λ.', bad: 'Close to ridge, not the same. At λ = 0.1 the error on new flats is 132.7 instead of 130.8, on average over 20 draws.' },
  },
  cost: { train: t`O(nd^2 + d^3)`, predict: 'O(d)', memory: 'O(d^2)', say: 'Adding up the table takes n·d² steps, and that is nearly all the work while there are more rows than columns. Solving it takes d³/3 steps. The rows can come in pieces, because only the table is kept.' },
  good: [
    'One best answer for every λ above 0, also with more columns than rows or with a column that is there twice.',
    'Columns that say the same share the weight. With the floor area in the table twice, both get 2.85, and neither takes it all.',
    'Exact after one look at the rows. They can come in pieces and need not fit into memory.',
    'In Tibshirani\'s comparison of 1996 it predicted best where many columns each had a small effect.',
  ],
  bad: [
    'No weight becomes 0. All 12 columns of the flats stay in the formula, also the house number.',
    'The weights are too small on purpose. A square metre really adds 8 to the rent of these flats, ridge with λ = 0.1 says 4.28.',
    'λ has to be found by trying. With λ = 0.5 most of the gain on new flats was gone: 133.0 against 134.5 without a penalty.',
    'It still draws straight lines and flat planes only.',
  ],
  mistakes: [
    'Leaving the columns in their own units. A length in kilometres needs a weight a thousand times as large as one in metres, and then pays for it.',
    'Punishing the fixed number too. Then the predictions are pulled towards 0 and not towards the mean.',
    'Choosing λ by the error on the rows it learned from. That error is always smallest without any penalty. Use held-out rows.',
    'Taking λ from one library to another. In scikit-learn the squared errors are added, not averaged, so its alpha is n times the λ here.',
    'Reading a small weight as a small effect. The weight may be shared among columns that are alike.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
size, far = rng.normal(size=(2, 80))
X = np.column_stack([size, size + 0.2 * rng.normal(size=80), far, rng.normal(size=80)])
y = 3 + 2 * size - far + rng.normal(size=80)
n, d = X.shape
strength = 0.1

# One scale for all columns and the answer
mean, scale = X.mean(0), X.std(0)
Z, t = (X - mean) / scale, (y - y.mean()) / y.std()

# Exact: lambda on the diagonal, then a triangle
G, c = Z.T @ Z / n, Z.T @ t / n
L = np.linalg.cholesky(G + strength * np.eye(d))
w = np.linalg.solve(L.T, np.linalg.solve(L, c))

# The same, direction by direction
U, s, Vt = np.linalg.svd(Z / np.sqrt(n), full_matrices=False)
kept = s**2 / (s**2 + strength)
by_direction = Vt.T @ (kept * (Vt @ c) / s**2)
print('shares kept:', kept.round(3), 'greatest difference:', np.abs(w - by_direction).max())

# No penalty, stopped at the time 1 / lambda
rounds = 200
step, walk = 1 / strength / rounds, np.zeros(d)
for _ in range(rounds):
    walk -= step * (G @ walk - c)
print('ridge:', w.round(3), 'stopped early:', walk.round(3))

answer = y.mean() + y.std() * Z @ w`,
    library: `import numpy as np
from sklearn.linear_model import Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
size, far = rng.normal(size=(2, 80))
X = np.column_stack([size, size + 0.2 * rng.normal(size=80), far, rng.normal(size=80)])
y = 3 + 2 * size - far + rng.normal(size=80)

# scikit-learn adds the squared errors and does not take their mean: alpha = n * lambda
model = make_pipeline(StandardScaler(), Ridge(alpha=len(X) * 0.1)).fit(X, y)
print('fixed number and weights:', model[-1].intercept_.round(3), model[-1].coef_.round(3))

answer = model.predict(X)`,
    way: 'cholesky',
    params: { strength: 0.1 },
    same: 'exact',
    near: 1e-11,
  },
  stage: { names: { values: { loss: 'Loss', penalty: 'Price of the weights' } }, sets: ['flats', 'line', 'concrete', 'line-large'], set: 'flats', way: 'svd', show: [0, 1], views: ['plane', 'bars:kept', 'bars', 'series', 'surface', 'values'], params: { strength: 0.1 } },
  large: { server: 'line-large' },
  related: ['linear-regression', 'lasso', 'elastic-net', 'early-stopping', 'bayesian-linear-regression', 'kernel-ridge'],
  sources: [
    { title: 'A. Hoerl, R. Kennard: Ridge regression: biased estimation for nonorthogonal problems (1970)', url: 'https://doi.org/10.1080/00401706.1970.10488634' },
    { title: 'A. Ali, J. Z. Kolter, R. Tibshirani: A continuous-time view of early stopping for least squares (2019)', url: 'https://arxiv.org/abs/1810.10082' },
    { title: 'R. Tibshirani: Regression shrinkage and selection via the lasso (1996)', url: 'https://doi.org/10.1111/j.2517-6161.1996.tb02080.x' },
    { title: 'scikit-learn: Ridge regression', url: 'https://scikit-learn.org/stable/modules/linear_model.html#ridge-regression-and-classification' },
  ],
};
