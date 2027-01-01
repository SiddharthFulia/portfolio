const t = String.raw;

export default {
  slug: 'lasso',
  title: 'Lasso',
  also: ['L1 penalty', 'Basis pursuit denoising', 'Sparse linear regression'],
  family: 'linear',
  level: 2,
  about: 'Linear regression that picks its own columns: weights that do not pay for themselves become exactly 0.',
  idea: [
    'You want to predict a number from many columns, and you suspect that only a few of them matter. The lasso is a linear regression that decides this itself. Columns that help too little get the weight 0 and drop out of the formula.',
    'It does so with a price. Every weight costs its size times a number λ, whether it is positive or negative. When a column can take away less error than its weight would cost, its weight stays at 0.',
    'The exact 0 comes from the corner of |w|. The first small bit of a weight costs as much as any later bit, so it must pay from the start. With squares, as in ridge regression, the first bit costs almost nothing, and no weight stays at 0.',
    'On 60 flats with 12 columns and λ = 0.05, seven columns keep a weight. In 20 such draws the typical error on 20,000 new flats fell from 134.5 without a penalty to 127.5. No model can get much below 120, because that much is chance.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Every column and the answer get mean 0 and deviation 1, so that the price is the same for all. All weights are 0, and the loss is half the variance of the answer: 0.5.', eq: ['objective'] },
    { id: 'gather', title: 'Add up the rows', say: 'One pass over the rows fills a small table: how alike each pair of columns is, and how alike each column and the answer are. After this the rows are not needed again.', eq: ['table'] },
    { id: 'rest', title: 'Look at one column', say: 'All weights but one stand still. What would be the best value of this one, if it cost nothing?', eq: ['rest'], ways: ['coordinate'] },
    { id: 'ahead', title: 'Jump ahead', say: 'Every weight goes on a part of its last move before the slope is measured. The jump grows from round to round.', eq: ['ahead'], ways: ['fista'] },
    { id: 'slope', title: 'Measure the slope', say: 'For every weight at once: how much would the error change if it grew a little? That is the partial derivative, here without the penalty.', eq: ['slope'], ways: ['ista', 'fista'] },
    { id: 'cut', title: 'Cut towards 0', say: 'The penalty takes the same amount from every weight. What is smaller than this amount becomes 0. This cut is the heart of the lasso.', eq: ['cut', 'prox'], ways: ['coordinate', 'ista', 'fista'] },
    { id: 'round', title: 'Round after round', say: 'The weights depend on each other, so the same is done again until nothing moves. Some weights that were 0 come back, others drop out late.', eq: ['cut', 'prox', 'ahead'], ways: ['coordinate', 'ista', 'fista'] },
    { id: 'path', title: 'Lower λ step by step', say: 'At the strongest pull of any column all weights are 0. From there λ falls, and column after column gets a weight. Each answer is the start for the next one.', eq: ['path'], ways: ['path'] },
    { id: 'done', title: 'Arrived', say: 'The gap says how far the loss can at most be above the lowest one. Then the weights are turned back into the units of the columns.', eq: ['gap', 'objective'] },
  ],
  math: [
    { id: 'objective', title: 'What is made small', tex: t`J(w) = \frac{1}{2n} \sum_{i=1}^{n} \Big( y_i - \sum_{j=1}^{d} w_j x_{ij} \Big)^2 + \lambda \sum_{j=1}^{d} |w_j|`, say: 'Half the mean squared error plus the price of the weights. Columns and answer have mean 0 and deviation 1 here, so no fixed number is needed.', signs: [['J', 'the loss that is made small'], [t`\lambda`, 'strength of the penalty'], ['w_j', 'weight of column j'], ['x_{ij}', 'value of column j in row i, scaled'], ['y_i', 'answer of row i, scaled'], ['n', 'number of rows'], ['d', 'number of columns']] },
    { id: 'table', title: 'The table of products', tex: t`G = \frac{1}{n} X^\top X, \qquad c = \frac{1}{n} X^\top y`, say: 'With scaled columns G holds the correlations of the columns with each other, and c those with the answer. They are all that the lasso needs of the rows.', signs: [['G', 'table of d × d correlations'], ['c', 'correlation of each column with the answer'], ['X', 'all rows, one below the other'], ['n', 'rows that are added up']] },
    { id: 'diamond', title: 'The same as a limit', tex: t`\min_w \frac{1}{2n} \lVert y - Xw \rVert^2 \quad \text{with} \quad \sum_{j=1}^{d} |w_j| \le r`, say: 'For every λ there is a limit r with the same answer. For two weights the allowed region is a diamond. The lines of equal error often touch it first at a corner, and at a corner one weight is 0.', signs: [['r', 'the most that all sizes together may be']] },
    { id: 'rest', title: 'The pull of one column', tex: t`\rho_j = c_j - \sum_{k \ne j} G_{jk}\, w_k`, say: 'What the errors have in common with column j when the other weights stand still and this one is 0. With scaled columns it is the best weight without a penalty.', signs: [[t`\rho_j`, 'pull of column j'], ['c_j', 'its correlation with the answer'], ['G_{jk}', 'correlation of columns j and k'], ['j', 'the column']] },
    { id: 'cut', title: 'The soft cut', tex: t`w_j = \frac{S(\rho_j, \lambda)}{G_{jj}}, \qquad S(\rho, \lambda) = \begin{cases} \rho - \lambda & \rho > \lambda \\ 0 & |\rho| \le \lambda \\ \rho + \lambda & \rho < -\lambda \end{cases}`, say: 'The exact best value of one weight. A pull below λ gives exactly 0, every other weight is λ shorter than it would be.', signs: [['w_j', 'new weight of column j'], [t`\rho_j`, 'pull of column j'], [t`\lambda`, 'strength of the penalty'], ['j', 'the column'], ['G_{jj}', '1 for a scaled column']] },
    { id: 'slope', title: 'The partial derivatives of the error', tex: t`g_j = \frac{\partial}{\partial w_j}\, \frac{1}{2n} \lVert y - Xw \rVert^2 = \sum_{k=1}^{d} G_{jk} w_k - c_j`, say: 'Only the error has a slope everywhere. The penalty has a corner at 0, so it is treated on its own.', signs: [['g_j', 'slope of the error for weight j'], ['j', 'the column with the steepest slope']] },
    { id: 'prox', title: 'A step, then the cut', tex: t`w_j \leftarrow S\big( w_j - \eta\, g_j,\; \eta \lambda \big), \qquad \eta = \frac{r}{s_1}`, say: 'All weights step downhill together, then each is cut. The cut is as long as the step is.', signs: [[t`\eta`, 'length of a step'], [t`\lambda`, 'strength of the penalty'], ['s_1', 'greatest eigenvalue of G, the steepest bend'], ['r', 'step length of the settings']] },
    { id: 'ahead', title: 'The jump ahead', tex: t`u = w^{(m)} + \beta_m \big( w^{(m)} - w^{(m-1)} \big), \quad \beta_m = \frac{\tau_m - 1}{\tau_{m+1}}, \quad \tau_{m+1} = \frac{1 + \sqrt{1 + 4 \tau_m^2}}{2}`, say: 'The step is taken from u. The factor begins at 0 and comes closer and closer to 1.', signs: [['u', 'the point ahead, where the slope is measured'], [t`\beta`, 'how much of the last move is added'], [t`\beta_m`, 'the same in round m'], [t`\tau_m`, 'a counter, beginning with 1'], ['m', 'number of the round']] },
    { id: 'path', title: 'The path of the weights', tex: t`\lambda_{\max} = \max_j |c_j|, \qquad w_A(\lambda) = G_{AA}^{-1} \big( c_A - \lambda\, \sigma_A \big)`, say: 'From λmax upwards all weights are 0. Below it, as long as the same columns are in use, every weight is a straight line in λ. It bends only where a column comes or goes.', signs: [[t`\lambda`, 'strength of the penalty'], [t`\lambda_{\max}`, 'the strongest pull of any column'], ['A', 'the columns with a weight'], [t`\sigma_A`, 'their signs, +1 or −1']] },
    { id: 'gap', title: 'How far from the goal', tex: t`\begin{aligned} \delta &= J(w) - s\, \frac{e^\top y}{n} + \frac{s^2}{2}\, \frac{e^\top e}{n} \\ s &= \min\Big( 1, \frac{\lambda}{\max_j |g_j|} \Big) \end{aligned}`, say: 'What is taken from J can never be greater than the lowest loss. So J is at most δ above it, and this is known without knowing the goal.', signs: [[t`\delta`, 'the duality gap'], ['e', 'errors of all rows, y − Xw'], ['g_j', 'slope of the error for weight j'], ['s', 'makes the errors short enough to be a fair bound']] },
  ],
  derive: [
    { tex: t`J = \frac12 G_{jj}\, w_j^2 - \rho_j\, w_j + \lambda |w_j| + \text{const}, \qquad \rho_j = c_j - \sum_{k \ne j} G_{jk} w_k`, say: 'Multiply the square out and let only the weight j move. What is left is a parabola plus a corner at 0.' },
    { tex: t`\partial |w_j| = \begin{cases} \{+1\} & w_j > 0 \\ [-1, 1] & w_j = 0 \\ \{-1\} & w_j < 0 \end{cases}`, say: 'The size of a number has no slope at 0. In its place stand all slopes of lines that touch the corner from below: everything from −1 to 1.' },
    { tex: t`0 \in G_{jj}\, w_j - \rho_j + \lambda\, \partial |w_j|`, say: 'The lowest point is where 0 is among the possible slopes. There are three cases.' },
    { tex: t`w_j > 0: \quad G_{jj}\, w_j = \rho_j - \lambda, \quad \text{possible only if } \rho_j > \lambda`, say: 'For a positive weight the slope of the penalty is λ. The result must be positive itself, or the case does not occur.' },
    { tex: t`w_j < 0: \quad G_{jj}\, w_j = \rho_j + \lambda, \quad \text{possible only if } \rho_j < -\lambda`, say: 'The mirror image for a negative weight.' },
    { tex: t`w_j = 0: \quad 0 \in -\rho_j + \lambda\, [-1, 1] \;\Longleftrightarrow\; |\rho_j| \le \lambda`, say: 'At 0 the penalty can push back with any strength up to λ. As long as the pull is not stronger, the weight stays. This is where the zeros come from.' },
    { tex: t`w_j = \frac{S(\rho_j, \lambda)}{G_{jj}}`, say: 'The three cases together are the soft cut. Coordinate descent does this for one weight after the other. The loss can only fall. A bowl with edges alone would not be enough, one could get stuck on an edge. But here each edge belongs to a single weight: where no weight alone can help, no change at all can, so the walk arrives.' },
    { tex: t`f(v) \le f(w) + \nabla f(w)^\top (v - w) + \frac{1}{2\eta} \lVert v - w \rVert^2, \qquad \eta \le \frac{1}{s_1}`, say: 'For all weights at once G ties them together. So the error f is replaced by a round bowl that lies above it and touches it at w. This holds while the step is not longer than 1 divided by the greatest eigenvalue of G.' },
    { tex: t`\min_v \sum_j \Big[ \frac{1}{2\eta} \big( v_j - (w_j - \eta\, g_j) \big)^2 + \lambda |v_j| \Big] \;\Longrightarrow\; v_j = S(w_j - \eta\, g_j, \eta\lambda)`, say: 'In the round bowl no weight disturbs another. Each one is the case from above again, with λ times η as the cut. That is the proximal step.' },
    { tex: t`w = 0 \text{ is best} \;\Longleftrightarrow\; |c_j| \le \lambda \text{ for all } j`, say: 'With all weights at 0 the pull of column j is its correlation with the answer. So the greatest of them is the λ where the path begins. On all 60 flats it is 0.817, from the floor area.' },
    { tex: t`G_{AA}\, w_A = c_A - \lambda\, \sigma_A`, say: 'For the columns A in use the signs are known, and the condition is a linear system. λ stands in it only once, so each weight is a straight line in λ until the set A changes.' },
  ],
  flow: {
    tex: t`\frac{dw_j}{dt} \in c_j - \sum_{k=1}^{d} G_{jk}\, w_k - \lambda\, \partial |w_j|, \qquad \partial |0| = [-1, 1]`,
    say: 'The flow of the lasso has a choice in it. At 0 the penalty may push with any strength between −λ and λ, and it takes the one that holds the weight still. So a weight can arrive at 0 after a finite time and rest there. In ridge regression it would only come closer and closer. While the same weights are in use and keep their signs, the flow is linear and made of exponentials. There is no single formula across the changes, so the dashed line in the pictures is walked in very short steps. A proximal step is one step of Euler\'s method for this flow, in two halves: forwards for the error, whose slope is taken at the old point, and backwards for the penalty, whose slope is taken at the new one. Solving the second half for the new point gives the soft cut. The jump ahead follows another equation. Su, Boyd and Candès showed that without a penalty it is x\'\' + (3/t)·x\' + ∇f(x) = 0, a ball that rolls with a friction that fades. So it is quick at first and can roll past the goal and back.',
    signs: [['t', 'time of the flow, step length times number of rounds'], ['c_j', 'correlation of column j with the answer'], ['G_{jk}', 'correlation of columns j and k'], [t`\partial |w_j|`, 'all slopes the size can have at this weight']],
    view: 'flow',
  },
  ways: {
    coordinate: { say: 'One weight after the other goes to its best value while the rest stand still. There is no step length to choose. Libraries such as glmnet and scikit-learn work like this.', good: 'The fewest rounds to an exact answer. On all 60 flats the loss was within 0.000001 of the lowest after 48 rounds.', bad: 'One weight has to wait for the other. With columns that are nearly the same the rounds become many and the moves small.' },
    ista: { say: 'All weights take a step downhill together, then the same cut is made on each. ISTA stands for iterative shrinkage-thresholding algorithm.', good: 'Every round is one product with the table, which can be shared among many processors. It works for any error with a slope.', bad: 'Slow in flat directions: 387 rounds to come as close as coordinate descent came in 48.' },
    fista: { say: 'The same step, but from a point ahead of the last move. Beck and Teboulle proved that its error falls like 1/m² with the number of rounds m, where that of the plain step falls like 1/m.', good: 'Much quicker at first: within 0.000001 of the lowest loss after 66 rounds, where the plain steps need 387.', bad: 'Near the goal it rolls past and comes back. In the first run here it needs 1,775 rounds until nothing moves, the plain steps 1,845.' },
    path: { say: 'λ begins where no column has a weight and falls in even ratios. Each answer is the start for the next, which is then close already. You see in which order the columns come in.', good: 'Gives the weights for many λ at once, and that is what you need to choose one by held-out rows.', bad: 'More work than one answer when you know your λ.' },
  },
  cost: { train: t`O(nd^2 + m\,d^2)`, predict: 'O(d)', memory: 'O(d^2)', say: 'Adding up the table takes n·d² steps, each of the m rounds d² at most. A million rows with 10 columns took 0.3 s on a desktop processor, nearly all of it for the table. To predict, only the columns with a weight are needed.' },
  good: [
    'The answer is a short list. Columns without a weight need not be collected, stored or explained any more.',
    'It learns and picks the columns in one go. There is no need to try sets of columns one after the other.',
    'Better on new rows when few columns matter: 127.5 against 130.8 for ridge at its usual λ here, on average over 20 draws of 60 flats.',
    'One bowl without side valleys, so every way arrives at the same lowest loss.',
  ],
  bad: [
    'Of columns that are alike it often keeps only one, and chance decides which. In 200 draws of 60 flats only one of the three columns about distance was left 106 times.',
    'All weights are too small, also those of the columns that matter. A square metre really adds 8 to the rent of these flats, the lasso says 6.83.',
    'Equal columns leave the weights open. With the floor area twice in the table the loss is the same for 6.83 and 0, for 3.42 and 3.42 and for all between. Coordinate descent ends at the first pair, ISTA and FISTA at the second.',
    'With more columns than rows there is always a best answer that uses at most as many columns as there are rows, so some that matter may be missing.',
    'It lets some columns in that say nothing: on average 2.2 of the 5 useless ones in those 200 draws.',
  ],
  mistakes: [
    'Taking λ from another book or library as it is. Here the squared errors are averaged and halved, as in scikit-learn and glmnet. Where they are only added up, λ has to be 2n times as large for the same weights.',
    'Forgetting that the answer is scaled here. For an answer in its own units, alpha in scikit-learn is λ times the deviation of the answer.',
    'Leaving the columns in their own units. Then the units decide. Without scaling the rooms lose their weight here, and the error on new flats is 144.0 in place of 131.6.',
    'Taking a 0 as proof that a column does not matter. On these 60 flats the minutes to the centre get 0, although the rent was made with them. The stops to the centre speak for them.',
    'Choosing λ by the error on the rows it learned from. That error is always smallest without any penalty. Use held-out rows.',
    'Making λ too strong. With λ = 0.2 only 3.3 columns are left on average, and the error on new flats is 146.0, worse than without a penalty.',
    'Judging the chosen columns with the usual tests on the same rows. The choice has used these rows already, so the tests look too good.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(80, 6))
X[:, 1] = X[:, 0] + 0.3 * X[:, 1]                       # two columns that are alike
y = 3 + 2 * X[:, 0] - X[:, 3] + rng.normal(size=80)
n, d = X.shape
strength = 0.05

def soft(v, cut):
    return np.sign(v) * np.maximum(np.abs(v) - cut, 0)

Z, t = (X - X.mean(0)) / X.std(0), (y - y.mean()) / y.std()
G, c = Z.T @ Z / n, Z.T @ t / n

# Coordinate descent: one weight after the other goes to its best value
w = np.zeros(d)
for rounds in range(1, 5001):
    before = w.copy()
    for j in range(d):
        pull = c[j] - G[j] @ w + G[j, j] * w[j]
        w[j] = soft(pull, strength) / G[j, j]
    if np.abs(w - before).max() < 1e-13:
        break
print('coordinate descent:', rounds, 'rounds', w.round(4))

# FISTA: all weights together, from a point ahead of the last move
step, v, last, tau = 1 / np.linalg.eigvalsh(G)[-1], np.zeros(d), np.zeros(d), 1.0
ahead = v
for _ in range(2000):
    last, v = v, soft(ahead - step * (G @ ahead - c), step * strength)
    tau, old = (1 + np.sqrt(1 + 4 * tau**2)) / 2, tau
    ahead = v + (old - 1) / tau * (v - last)
print('greatest difference:', np.abs(v - w).max())

answer = y.mean() + y.std() * Z @ w`,
    library: `import numpy as np
from sklearn.linear_model import Lasso
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
X = rng.normal(size=(80, 6))
X[:, 1] = X[:, 0] + 0.3 * X[:, 1]
y = 3 + 2 * X[:, 0] - X[:, 3] + rng.normal(size=80)

# The answer is scaled too, so that alpha means the same for every table
t = (y - y.mean()) / y.std()
model = make_pipeline(StandardScaler(), Lasso(alpha=0.05, tol=1e-12, max_iter=100_000)).fit(X, t)
print('weights:', model[-1].coef_.round(4), 'columns in use:', np.flatnonzero(model[-1].coef_))

answer = y.mean() + y.std() * model.predict(X)`,
    way: 'coordinate',
    params: { strength: 0.05 },
    same: 'exact',
    near: 1e-8,
  },
  stage: { names: { values: { loss: 'Loss', penalty: 'Price of the weights', used: 'Columns in use' } }, sets: ['flats', 'line-large', 'concrete', 'line'], set: 'flats', way: 'coordinate', show: [3, 5], views: ['plane', 'bars', 'series', 'matrix', 'surface', 'values'], params: { strength: 0.05 } },
  large: { server: 'line-large' },
  related: ['ridge-regression', 'elastic-net', 'linear-regression', 'regularisation', 'gradient-descent', 'momentum'],
  sources: [
    { title: 'R. Tibshirani: Regression shrinkage and selection via the lasso (1996)', url: 'https://doi.org/10.1111/j.2517-6161.1996.tb02080.x' },
    { title: 'B. Efron, T. Hastie, I. Johnstone, R. Tibshirani: Least angle regression (2004)', url: 'https://arxiv.org/abs/math/0406456' },
    { title: 'J. Friedman, T. Hastie, R. Tibshirani: Regularization paths for generalized linear models via coordinate descent (2010)', url: 'https://www.jstatsoft.org/article/view/v033i01' },
    { title: 'A. Beck, M. Teboulle: A fast iterative shrinkage-thresholding algorithm for linear inverse problems (2009)', url: 'https://doi.org/10.1137/080716542' },
    { title: 'W. Su, S. Boyd, E. Candès: A differential equation for modeling Nesterov\'s accelerated gradient method (2016)', url: 'https://arxiv.org/abs/1503.01243' },
    { title: 'H. Zou, T. Hastie: Regularization and variable selection via the elastic net (2005)', url: 'https://doi.org/10.1111/j.1467-9868.2005.00503.x' },
    { title: 'scikit-learn: Lasso', url: 'https://scikit-learn.org/stable/modules/linear_model.html#lasso' },
  ],
};
