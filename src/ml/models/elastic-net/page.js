const t = String.raw;

export default {
  slug: 'elastic-net',
  title: 'Elastic net',
  also: ['L1 and L2 penalty together'],
  family: 'linear',
  level: 2,
  about: 'Linear regression with two penalties: one drops columns, the other keeps columns together that say the same.',
  idea: [
    'You want to predict a number from many columns. Some of them say nothing, and some say nearly the same as others. The elastic net is a linear regression that drops the first kind and lets the second kind share the work.',
    'It asks two prices for a weight. One is the size of the weight, as in the lasso: it makes weights exactly 0. The other is half its square, as in ridge regression: two small weights are then cheaper than one large one.',
    'A number α mixes the two. At 1 the model is the lasso, at 0 it is ridge regression. Another number, λ, says how strong both are together.',
    'With λ = 0.1 and α = 0.5 the typical error on 20,000 new flats fell from 134.5 to 128.4, on average over 20 draws of 60 flats. Eight of the 12 columns were in use. Chance in the rents alone is 120.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Every column and the answer get mean 0 and deviation 1, so that both prices are the same for all. All weights are 0, and the loss is half the variance of the answer: 0.5.', eq: ['objective'] },
    { id: 'gather', title: 'Add up the rows', say: 'One pass over the rows fills a small table of correlations. Look for the blocks of columns that are alike: they are the reason for the second penalty.', eq: ['table'] },
    { id: 'rest', title: 'Look at one column', say: 'All weights but one stand still. What would be the best value of this one, if it cost nothing?', eq: ['rest'], ways: ['coordinate'] },
    { id: 'ahead', title: 'Jump ahead', say: 'Every weight goes on a part of its last move before the slope is measured. The jump grows from round to round.', eq: ['ahead'], ways: ['fista'] },
    { id: 'slope', title: 'Measure the slope', say: 'For every weight at once: how much would the error change if it grew a little? That is the partial derivative, here without the penalties.', eq: ['slope'], ways: ['ista', 'fista'] },
    { id: 'cut', title: 'Cut, then divide', say: 'The first penalty takes the same amount from every weight, and small ones become 0. The second divides what is left, so large weights lose more than small ones.', eq: ['cut', 'prox'], ways: ['coordinate', 'ista', 'fista'] },
    { id: 'round', title: 'Round after round', say: 'The weights depend on each other, so the same is done again until nothing moves. Columns that are alike slowly even out their weights.', eq: ['cut', 'prox', 'ahead'], ways: ['coordinate', 'ista', 'fista'] },
    { id: 'path', title: 'Lower λ step by step', say: 'λ begins so strong that all weights are 0, then it falls. Columns that belong together come in soon after each other, and each answer is the start for the next.', eq: ['path'], ways: ['path'] },
    { id: 'done', title: 'Arrived', say: 'The gap says how far the loss can at most be above the lowest one. Then the weights are turned back into the units of the columns.', eq: ['gap', 'objective'] },
  ],
  math: [
    { id: 'objective', title: 'What is made small', tex: t`J(w) = \frac{1}{2n} \lVert y - Xw \rVert^2 + \lambda \sum_{j=1}^{d} \Big( \alpha\, |w_j| + \frac{1 - \alpha}{2}\, w_j^2 \Big)`, say: 'Half the mean squared error plus both prices. Columns and answer have mean 0 and deviation 1 here, so no fixed number is needed.', signs: [['J', 'the loss that is made small'], [t`\lambda`, 'strength of both penalties together'], [t`\alpha`, 'mix: 1 is the lasso, 0 is ridge'], ['w_j', 'weight of column j'], ['X', 'the scaled columns, one row below the other'], ['y', 'the scaled answers'], ['n', 'number of rows'], ['d', 'number of columns']] },
    { id: 'table', title: 'The table of products', tex: t`G = \frac{1}{n} X^\top X, \qquad c = \frac{1}{n} X^\top y`, say: 'G holds the correlations of the scaled columns with each other, c those with the answer. Nothing else is needed of the rows.', signs: [['G', 'table of d × d correlations'], ['c', 'correlation of each column with the answer'], ['X', 'all rows, one below the other'], ['n', 'rows that are added up']] },
    { id: 'shape', title: 'The rounded diamond', tex: t`\min_w \frac{1}{2n} \lVert y - Xw \rVert^2 \quad \text{with} \quad \sum_{j=1}^{d} \Big( \alpha |w_j| + \frac{1 - \alpha}{2} w_j^2 \Big) \le r`, say: 'The same as a limit on the weights. For two weights the allowed region has corners, as with the lasso, so weights can be 0. Its sides bulge outwards, as with ridge, so between two corners there is one best point.', signs: [['r', 'the most that the weights may cost together'], [t`\alpha`, 'mix of the two penalties']] },
    { id: 'rest', title: 'The pull of one column', tex: t`\rho_j = c_j - \sum_{k \ne j} G_{jk}\, w_k`, say: 'What the errors have in common with column j when its own weight is 0 and the others stand still.', signs: [[t`\rho_j`, 'pull of column j'], ['c_j', 'its correlation with the answer'], ['G_{jk}', 'correlation of columns j and k'], ['j', 'the column']] },
    { id: 'cut', title: 'Cut, then divide', tex: t`w_j = \frac{S(\rho_j,\, \lambda \alpha)}{G_{jj} + \lambda (1 - \alpha)}, \qquad S(\rho, a) = \begin{cases} \rho - a & \rho > a \\ 0 & |\rho| \le a \\ \rho + a & \rho < -a \end{cases}`, say: 'The exact best value of one weight. The part α of the penalty stands in the cut, the part 1 − α in the divisor.', signs: [['w_j', 'new weight of column j'], [t`\rho_j`, 'pull of column j'], [t`\lambda`, 'strength of the penalties'], [t`\alpha`, 'mix of the two'], ['j', 'the column'], ['G_{jj}', '1 for a scaled column']] },
    { id: 'slope', title: 'The partial derivatives of the error', tex: t`g_j = \frac{\partial}{\partial w_j}\, \frac{1}{2n} \lVert y - Xw \rVert^2 = \sum_{k=1}^{d} G_{jk} w_k - c_j`, say: 'The slope of the error alone. The penalties follow in the second half of the step.', signs: [['g_j', 'slope of the error for weight j'], ['j', 'the column with the steepest slope']] },
    { id: 'prox', title: 'A step, then both penalties', tex: t`w_j \leftarrow \frac{S\big( w_j - \eta\, g_j,\; \eta \lambda \alpha \big)}{1 + \eta \lambda (1 - \alpha)}, \qquad \eta = \frac{r}{s_1}`, say: 'All weights step downhill together. Then each is cut and divided on its own.', signs: [[t`\eta`, 'length of a step'], [t`\lambda`, 'strength of the penalties'], ['s_1', 'greatest eigenvalue of G, the steepest bend'], ['r', 'step length of the settings']] },
    { id: 'ahead', title: 'The jump ahead', tex: t`u = w^{(m)} + \beta_m \big( w^{(m)} - w^{(m-1)} \big), \quad \beta_m = \frac{\tau_m - 1}{\tau_{m+1}}, \quad \tau_{m+1} = \frac{1 + \sqrt{1 + 4 \tau_m^2}}{2}`, say: 'The next step starts at u and not at the last weights. The factor begins at 0 and approaches 1.', signs: [['u', 'the point ahead, where the slope is measured'], [t`\beta`, 'how much of the last move is added'], [t`\beta_m`, 'the same in round m'], [t`\tau_m`, 'a counter, beginning with 1'], ['m', 'number of the round']] },
    { id: 'path', title: 'The path of the weights', tex: t`\lambda_{\max} = \frac{\max_j |c_j|}{\alpha}, \qquad w_A(\lambda) = \big( G_{AA} + \lambda (1 - \alpha) I \big)^{-1} \big( c_A - \lambda \alpha\, \sigma_A \big)`, say: 'From λmax upwards all weights are 0. Below it the weights in use follow from one system of equations, as long as the same columns are in use.', signs: [[t`\lambda`, 'strength of the penalties'], [t`\lambda_{\max}`, 'the weakest λ that leaves nothing'], ['A', 'the columns with a weight'], [t`\sigma_A`, 'their signs, +1 or −1']] },
    { id: 'group', title: 'Columns that are alike', tex: t`|w_j - w_k| \le \frac{\sqrt{2\, (1 - G_{jk})}}{\lambda (1 - \alpha)}`, say: 'For two weights with the same sign. The more alike two columns are, the closer are their weights, and for equal columns they are equal. With α = 1 the bound is lost, and so is the sharing.', signs: [['G_{jk}', 'correlation of columns j and k'], [t`\alpha`, 'mix of the two penalties']] },
    { id: 'gap', title: 'How far from the goal', tex: t`\begin{aligned} \delta &= J(w) - s\, \frac{e^\top y}{n} + \frac{s^2}{2} \Big( \frac{e^\top e}{n} + \lambda (1 - \alpha)\, w^\top w \Big) \\ s &= \min\Big( 1, \frac{\lambda \alpha}{\max_j |g_j + \lambda (1 - \alpha) w_j|} \Big) \end{aligned}`, say: 'What is taken from J can never be greater than the lowest loss, so J is at most δ above it. A second bound comes from the squares: the squared slope divided by 2λ(1 − α). The run names the smaller of the two.', signs: [[t`\delta`, 'how far the loss can be above the lowest one'], ['e', 'errors of all rows, y − Xw'], ['g_j', 'slope of the error for weight j'], ['s', 'makes the errors short enough to be a fair bound']] },
  ],
  derive: [
    { tex: t`J = \frac12 \big( G_{jj} + \lambda (1 - \alpha) \big) w_j^2 - \rho_j\, w_j + \lambda \alpha\, |w_j| + \text{const}`, say: 'Let only the weight j move. The squares make the parabola steeper, the sizes add a corner at 0.' },
    { tex: t`0 \in \big( G_{jj} + \lambda (1 - \alpha) \big) w_j - \rho_j + \lambda \alpha\, \partial |w_j|, \qquad \partial |0| = [-1, 1]`, say: 'The lowest point is where 0 is among the possible slopes. At the corner every slope between −1 and 1 is possible.' },
    { tex: t`w_j = 0 \;\Longleftrightarrow\; |\rho_j| \le \lambda \alpha`, say: 'At 0 the squares have no slope and can\'t hold anything back. Only the part α of the penalty makes zeros.' },
    { tex: t`w_j > 0: \; w_j = \frac{\rho_j - \lambda \alpha}{G_{jj} + \lambda (1 - \alpha)}, \qquad w_j < 0: \; w_j = \frac{\rho_j + \lambda \alpha}{G_{jj} + \lambda (1 - \alpha)}`, say: 'Away from 0 the sign is known, and the equation has one solution. The three cases together are the cut with the divisor.' },
    { tex: t`\min_v \frac{1}{2\eta} (v - a)^2 + \lambda \alpha |v| + \frac{\lambda (1 - \alpha)}{2} v^2 \;\Longrightarrow\; v = \frac{S(a, \eta \lambda \alpha)}{1 + \eta \lambda (1 - \alpha)}`, say: 'The proximal step asks the same question with the point a = w − ηg in place of the pull. Same cases, same answer, with 1/η as the bend.' },
    { tex: t`z^\top \nabla^2 \Big( \frac{1}{2n} \lVert y - Xw \rVert^2 + \frac{\lambda (1 - \alpha)}{2} \lVert w \rVert^2 \Big) z \ge \lambda (1 - \alpha) \lVert z \rVert^2`, say: 'The smooth part of the loss bends upwards in every direction, and the sizes add no downward bend. So with α below 1 there is exactly one best answer, also when columns repeat each other.' },
    { tex: t`\lambda (1 - \alpha)\, w_j = \frac{1}{n} x_j^\top e - \lambda \alpha\, \sigma, \qquad \lambda (1 - \alpha)\, w_k = \frac{1}{n} x_k^\top e - \lambda \alpha\, \sigma`, say: 'Now take two columns whose weights have the same sign σ, and write their conditions with the errors e.' },
    { tex: t`\lambda (1 - \alpha)\, |w_j - w_k| = \frac{1}{n} \big| (x_j - x_k)^\top e \big| \le \frac{\lVert x_j - x_k \rVert}{\sqrt n} \cdot \frac{\lVert e \rVert}{\sqrt n} \le \sqrt{2\, (1 - G_{jk})}`, say: 'Subtract them: the cut falls out. The product of two lists is at most the product of their lengths. The errors are not longer than without weights, where the mean square is 1. And for scaled columns the squared distance divided by n is 2 − 2G.' },
    { tex: t`\tilde X = \begin{pmatrix} X \\ \sqrt{n \lambda (1 - \alpha)}\, I \end{pmatrix}, \quad \tilde y = \begin{pmatrix} y \\ 0 \end{pmatrix} \;\Longrightarrow\; J(w) = \frac{1}{2n} \lVert \tilde y - \tilde X w \rVert^2 + \lambda \alpha \sum_j |w_j|`, say: 'One more view: the squares can be written as d extra rows. So the elastic net is a lasso with at least as many rows as columns, and it can use all columns, which the lasso can\'t when rows are few.' },
  ],
  flow: {
    tex: t`\frac{dw_j}{dt} \in c_j - \sum_{k=1}^{d} G_{jk}\, w_k - \lambda (1 - \alpha)\, w_j - \lambda \alpha\, \partial |w_j|, \qquad \lVert w(t) - w^* \rVert \le e^{-\lambda (1 - \alpha)\, t}\, \lVert w(0) - w^* \rVert`,
    say: 'Two forces pull each weight back. One is as strong as the weight is large and fades near 0, the other has the same strength everywhere. At 0 it takes whatever strength holds the weight still, up to λα. That is why the sign ∈ stands there and not an equals sign: the slope is one of many. Two flows that start at different points always come closer, at least as fast as exp(−λ(1 − α)t), because the squares bend the loss in every direction. So the goal is reached from anywhere at a speed known beforehand. The lasso has no such promise when columns are alike. A proximal step is Euler\'s method for this flow in two halves: forwards for the error, with the slope at the old point, and backwards for both penalties, with the slope at the new one. Solving the second half for the new weight gives the cut and the divisor 1 + ηλ(1 − α). The dashed line in the pictures is this flow, walked in very short steps.',
    signs: [['t', 'time of the flow, step length times number of rounds'], ['w^*', 'the best weights'], ['c_j', 'correlation of column j with the answer'], ['G_{jk}', 'correlation of columns j and k'], [t`\partial |w_j|`, 'all slopes the size can have at this weight']],
    view: 'flow',
  },
  ways: {
    coordinate: { say: 'One weight after the other goes to its best value while the rest stand still. This is what the R package glmnet and scikit-learn do.', good: 'Few rounds and no step length. On all 60 flats the loss was within 0.000001 of the lowest after 28 rounds. The lasso with half the λ needed 48.', bad: 'Columns that are alike even out their weights in small moves, one after the other.' },
    ista: { say: 'All weights step downhill together, then each one is cut and divided on its own.', good: 'One product with the table in each round, easy to share among many processors.', bad: 'Slow in the flat directions: 141 rounds to come as close as coordinate descent came in 28.' },
    fista: { say: 'The same step, but from a point ahead of the last move. The jump carries the weights through flat stretches.', good: 'On all 60 flats within 0.000001 of the lowest loss after 23 rounds, where the plain steps need 141.', bad: 'It rolls past the goal and comes back. In the first 48 flats it took 530 rounds until nothing moved, hardly fewer than the 564 of the plain steps.' },
    path: { say: 'λ begins where no column has a weight and falls in even ratios, with α fixed. Each answer is the start for the next. You see groups of columns come in together.', good: 'Gives the weights for many λ at once, which is what you need to choose one by held-out rows.', bad: 'There are two settings to choose. For every α the path has to be walked again.' },
  },
  cost: { train: t`O(nd^2 + m\,d^2)`, predict: 'O(d)', memory: 'O(d^2)', say: 'Adding up the table takes n·d² steps, each of the m rounds d² at most. 100,000 rows with 20 columns take less than 0.1 s on a desktop processor. The rows can come in pieces, because only the table is kept.' },
  good: [
    'Columns that are alike come in together and share the weight. With the floor area in the table twice, both get 2.87. The lasso leaves it open: its coordinate descent gives 6.83 to one and 0 to the other.',
    'It still drops columns that help too little, so the formula stays short.',
    'One best answer for every α below 1, also with more columns than rows, and then it can use more columns than there are rows.',
    'Less depends on choosing λ well. At λ = 0.2 the error on new flats is 133.8, with the lasso 146.0.',
  ],
  bad: [
    'Two settings to choose instead of one. Each pair has to be tried on held-out rows.',
    'It does not always win. With a well chosen λ the lasso was a little better on these flats: 127.5 against 128.1, on average over 20 draws.',
    'The weights are made small twice, by the cut and by the divisor. A square metre really adds 8 to the rent, the model says 4.65.',
    'In 200 draws it kept on average 2.2 of the 5 columns that say nothing, as many as the lasso.',
  ],
  mistakes: [
    'Mixing up the names. The λ here is alpha in scikit-learn, and the α here is l1_ratio there. In glmnet they are lambda and alpha, as on this page.',
    'Taking both numbers from a paper as they are. scikit-learn, glmnet and this page average and halve the squared errors. Zou and Hastie add them up and write two prices, λ₁ and λ₂.',
    'Using the same two numbers for an answer in its own units. Here the answer is scaled. Without that the price of the sizes has to grow with the deviation of the answer and that of the squares not, so both numbers change.',
    'Leaving the columns in their own units. Both prices then depend on whether a length is written in metres or in kilometres.',
    'Comparing λ across different α. At α = 0.5 only half of it goes into the cut, so about twice the λ is needed to drop as many columns.',
    'Setting α to 0 to get ridge regression. The answer is right, but ridge has an exact formula and needs no rounds.',
    'Choosing λ and α on the rows that are kept for the last test. Then the test has been used up, and its error looks too good.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(80, 6))
X[:, 1] = X[:, 0] + 0.3 * X[:, 1]                       # two columns that are alike
y = 3 + 2 * X[:, 0] - X[:, 3] + rng.normal(size=80)
n, d = X.shape
strength, mix = 0.1, 0.5
l1, l2 = strength * mix, strength * (1 - mix)

def soft(v, cut):
    return np.sign(v) * np.maximum(np.abs(v) - cut, 0)

Z, t = (X - X.mean(0)) / X.std(0), (y - y.mean()) / y.std()
G, c = Z.T @ Z / n, Z.T @ t / n

# Coordinate descent: cut, then divide
w = np.zeros(d)
for rounds in range(1, 5001):
    before = w.copy()
    for j in range(d):
        pull = c[j] - G[j] @ w + G[j, j] * w[j]
        w[j] = soft(pull, l1) / (G[j, j] + l2)
    if np.abs(w - before).max() < 1e-13:
        break
print('coordinate descent:', rounds, 'rounds', w.round(4))

# Proximal steps: all weights downhill together, then cut and divide
step, v = 1 / np.linalg.eigvalsh(G)[-1], np.zeros(d)
for _ in range(3000):
    v = soft(v - step * (G @ v - c), step * l1) / (1 + step * l2)
print('greatest difference:', np.abs(v - w).max())

answer = y.mean() + y.std() * Z @ w`,
    library: `import numpy as np
from sklearn.linear_model import ElasticNet
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
X = rng.normal(size=(80, 6))
X[:, 1] = X[:, 0] + 0.3 * X[:, 1]
y = 3 + 2 * X[:, 0] - X[:, 3] + rng.normal(size=80)

# The answer is scaled too, so that alpha means the same for every table
t = (y - y.mean()) / y.std()
net = ElasticNet(alpha=0.1, l1_ratio=0.5, tol=1e-12, max_iter=100_000)
model = make_pipeline(StandardScaler(), net).fit(X, t)
print('weights:', model[-1].coef_.round(4), 'columns in use:', np.flatnonzero(model[-1].coef_))

answer = y.mean() + y.std() * model.predict(X)`,
    way: 'coordinate',
    params: { strength: 0.1, mix: 0.5 },
    same: 'exact',
    near: 1e-8,
  },
  stage: { names: { values: { loss: 'Loss', penalty: 'Price of the weights', used: 'Columns in use' } }, sets: ['flats', 'line-large', 'concrete', 'line'], set: 'flats', way: 'path', show: [3, 5], views: ['series', 'plane', 'bars', 'matrix', 'surface', 'values'], params: { strength: 0.1, mix: 0.5 } },
  large: { server: 'line-large' },
  related: ['lasso', 'ridge-regression', 'linear-regression', 'regularisation', 'gradient-descent'],
  sources: [
    { title: 'H. Zou, T. Hastie: Regularization and variable selection via the elastic net (2005)', url: 'https://doi.org/10.1111/j.1467-9868.2005.00503.x' },
    { title: 'J. Friedman, T. Hastie, R. Tibshirani: Regularization paths for generalized linear models via coordinate descent (2010)', url: 'https://www.jstatsoft.org/article/view/v033i01' },
    { title: 'J. Friedman, T. Hastie, H. Höfling, R. Tibshirani: Pathwise coordinate optimization (2007)', url: 'https://arxiv.org/abs/0708.1485' },
    { title: 'A. Beck, M. Teboulle: A fast iterative shrinkage-thresholding algorithm for linear inverse problems (2009)', url: 'https://doi.org/10.1137/080716542' },
    { title: 'scikit-learn: Elastic-Net', url: 'https://scikit-learn.org/stable/modules/linear_model.html#elastic-net' },
  ],
};
