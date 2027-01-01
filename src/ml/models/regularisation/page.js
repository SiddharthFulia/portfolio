const t = String.raw;

export default {
  slug: 'regularisation',
  title: 'Regularisation',
  also: ['Weight decay', 'Shrinkage', 'Bias and variance'],
  family: 'training',
  level: 2,
  about: 'Too simple or too flexible: measured on many samples, with five ways to hold a model back.',
  idea: [
    'A model with too little freedom misses the shape of the truth, whatever rows it sees. A model with too much freedom follows the chance in its own rows, and with other rows it would have come out quite different. Both make errors on new rows, for opposite reasons.',
    'This lesson measures the two. It knows the true curve, draws 200 samples from it, trains the same model on each and lays the 200 curves over each other. How far their mean lies from the truth is the bias. How much they spread around their mean is the variance.',
    'Regularisation means to hold a flexible model back on purpose: make large weights cost something, take columns away, shake the inputs, or give it more rows. Each one trades a little bias for a lot less variance, and somewhere between too weak and too strong the error on new rows is lowest.',
  ],
  phases: [
    { id: 'draw', title: 'Draw samples', say: 'A sample is a handful of rows around the true curve. The places x stay the same, the noise on y is new each time. The first three samples show how different the trained curves come out.', eq: ['rows', 'model'] },
    { id: 'train', title: 'Train on every sample', say: 'For one setting, the model is trained on each sample. Ten of the curves are drawn, and the bars show mean and spread of every weight.', eq: ['objective', 'ridge', 'lasso', 'noise'] },
    { id: 'measure', title: 'Take the error apart', say: 'The mean of all curves against the truth gives the bias, the spread around the mean gives the variance. With the noise they add up to the error on new rows.', eq: ['split'] },
    { id: 'choose', title: 'Choose the lowest', say: 'Every setting has been measured. The one with the lowest error on new rows is kept. In real work the truth is not known, and held-out rows or cross-validation take its place.', eq: ['split'] },
  ],
  math: [
    { id: 'rows', title: 'Where the rows come from', tex: t`y_i = f(x_i) + \varepsilon_i, \qquad \varepsilon_i \sim \mathcal N(0, \sigma^2), \qquad i = 1, \dots, n`, say: 'The true curve plus chance. No model can foresee the chance part, so no error on new rows falls below its variance on average.', signs: [['f', 'the true curve'], [t`\varepsilon_i`, 'chance part of row i'], [t`\sigma`, 'its standard deviation'], ['n', 'rows in a sample']] },
    { id: 'model', title: 'The model', tex: t`\hat f(x) = \theta_0 + \sum_{j=1}^{p} \theta_j\, \varphi_j(x)`, say: 'A weighted sum of columns. Column j is the Legendre polynomial of degree j, brought to mean square 1, so that one penalty suits all weights. More columns mean more freedom.', signs: [[t`\hat f`, 'the trained curve'], [t`\theta_j`, 'weight of column j'], [t`\varphi_j`, 'column j, a curve with up to j − 1 bends'], ['p', 'number of columns']] },
    { id: 'objective', title: 'Without holding back', tex: t`J(\theta) = \frac{1}{2n} \sum_{i=1}^{n} \Big( \hat f(x_i) - y_i \Big)^2, \qquad \theta \in \mathbb R^{p+1}`, say: 'Least squares on the rows of one sample. Two things decide how much chance gets in: the number of columns p and the number of rows n.', signs: [['J', 'the error that is made small'], ['p', 'number of columns'], ['n', 'rows in a sample']] },
    { id: 'split', title: 'The error on new rows', tex: t`E = B^2 + V + \sigma^2, \quad B^2 = \overline{\big( \bar f(x) - f(x) \big)^2}, \quad V = \overline{\big( \hat f(x) - \bar f(x) \big)^2}`, say: 'The long bars mean: average over all samples and over 100 places x. The noise part is the same for every model. Only the first two can be traded against each other.', signs: [['E', 'mean squared error on new rows'], ['B^2', 'bias squared: the mean curve against the truth'], ['V', 'variance: the single curves against their mean'], [t`\sigma^2`, 'the noise in the new rows'], [t`\bar f`, 'mean of the curves of all samples']] },
    { id: 'ridge', title: 'Penalty on squares, L2', tex: t`J_2(\theta) = J(\theta) + \frac{\lambda}{2} \sum_{j=1}^{p} \theta_j^2, \qquad \frac{\partial J_2}{\partial \theta_j} = \frac{\partial J}{\partial \theta_j} + \lambda \theta_j`, say: 'A weight that is twice as large pulls back twice as hard. Near 0 the pull fades, so weights become small and do not become 0. The fixed number is left free.', signs: [[t`\lambda`, 'strength of the penalty'], [t`\theta_j`, 'weight of column j']] },
    { id: 'lasso', title: 'Penalty on sizes, L1', tex: t`J_1(\theta) = J(\theta) + \lambda \sum_{j=1}^{p} |\theta_j|, \qquad \frac{\partial J_1}{\partial \theta_j} = \frac{\partial J}{\partial \theta_j} + \lambda\, \operatorname{sign}(\theta_j)`, say: 'The pull is equally strong however small the weight is. As long as the rows pull a weight away from 0 less strongly than that, it stays at exactly 0.', signs: [[t`\lambda`, 'strength of the penalty'], [t`\operatorname{sign}`, '1 for positive, −1 for negative numbers']] },
    { id: 'noise', title: 'Noise on the columns', tex: t`J_s(\theta) = \frac{1}{2nK} \sum_{i=1}^{n} \sum_{k=1}^{K} \Big( \theta_0 + \sum_j \theta_j \big( \varphi_j(x_i) + s\, \delta_{ijk} \big) - y_i \Big)^2`, say: 'Every row is used K times, each time with other noise on its columns. A large weight would make that noise large as well, so large weights stop paying.', signs: [['s', 'deviation of the noise on the columns'], ['K', 'noisy copies of each row'], [t`\delta_{ijk}`, 'noise drawn from the bell curve with deviation 1']] },
  ],
  derive: [
    { tex: t`\mathbb E\big[(\hat f - y)^2\big] = \mathbb E\big[(\hat f - \bar f + \bar f - f - \varepsilon)^2\big], \qquad \bar f = \mathbb E[\hat f]`, say: 'Look at one place x and a new row y = f + ε there. Put in the mean curve and take it out again.' },
    { tex: t`= \underbrace{\mathbb E\big[(\hat f - \bar f)^2\big]}_{\text{variance}} + \underbrace{(\bar f - f)^2}_{\text{bias}^2} + \sigma^2`, say: 'The mixed products vanish: the distance from the mean is 0 on average, and the noise of the new row knows nothing about the trained curve.' },
    { tex: t`\nabla J_2 = \frac{1}{n} A^\top (A\theta - y) + \lambda D\theta = 0 \;\Longrightarrow\; \hat\theta = (A^\top A + n\lambda D)^{-1} A^\top y`, say: 'For the penalty on squares the best weights have a formula. Row i of A holds a one and the columns of row i. D is the identity with a 0 for the fixed number.' },
    { tex: t`\hat\theta_\lambda = \sum_k \frac{s_k}{s_k + \lambda}\; \hat\theta^{(k)}, \qquad \frac{1}{n} A^\top A = \sum_k s_k\, v_k v_k^\top`, say: 'Along each eigenvector the answer without penalty is multiplied by a number below 1 (shown for the case where the fixed number is penalised too). Directions the rows say a lot about have a large s and stay. Directions they say little about have a small s and nearly vanish, and those are the ones that shake.' },
    { tex: t`V = \sigma^2\, \overline{\lVert H(x) \rVert^2}, \qquad \hat f(x) = H(x)\, y`, say: 'Least squares and ridge turn y into the curve by a fixed matrix H. So the variance can be worked out without any sample, and the measured one can be checked against it.' },
    { tex: t`V \approx \sigma^2\, \frac{p + 1}{n}`, say: 'Without penalty, and with many rows that cover the whole range, each weight adds one share of noise. Twice the rows give half the variance, while the bias stays as it is.' },
    { tex: t`\theta_j = \frac{S(c_j, \lambda)}{a_j}, \qquad S(c, \lambda) = \operatorname{sign}(c)\, \max(|c| - \lambda, 0)`, say: 'For the penalty on sizes, look at one weight with all others held fixed. Setting its slope to 0 moves the pull c of its column towards 0 by λ, and everything below λ becomes exactly 0. Here a is the mean square of column j.' },
    { tex: t`\mathbb E_\delta \Big[ \big( \theta^\top(\varphi + s\delta) - y \big)^2 \Big] = (\theta^\top \varphi - y)^2 + s^2 \lVert \theta \rVert^2`, say: 'Noise on the columns: the mixed term is 0 on average, and the noise itself adds s² for each unit of squared weight.' },
    { tex: t`\mathbb E_\delta[J_s] = J + \frac{s^2}{2} \sum_{j=1}^{p} \theta_j^2 \;\Longrightarrow\; \lambda = s^2`, say: 'So training with endless noisy copies is the penalty on squares with λ = s². For a linear model this is exact. For a neural network it holds for small noise, and the penalty then falls on the slopes of the network.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} = -\nabla J(\theta) - \lambda D\theta \;\Longrightarrow\; \theta(t) = \theta_\lambda + e^{-(H + \lambda D)\,t}\, (\theta(0) - \theta_\lambda)`,
    say: 'Gradient descent with tiny steps becomes a flow, and the penalty adds a steady pull to 0. That pull is where the name weight decay comes from: without rows every weight would shrink like exp(−λt). With rows the flow ends closer to 0 than the answer without penalty, and it gets there quicker, since the penalty makes flat directions steeper. The picture shows this flow for the two weights that matter most, solved with the eigenvectors. For the penalty on sizes the pull has a fixed strength, and a weight that only follows the noise is held at exactly 0. That flow is walked in small steps.',
    signs: [[t`\theta_\lambda`, 'the best weights with the penalty'], ['H', 'matrix of the second derivatives of J'], ['D', 'identity with a 0 for the fixed number'], [t`\lambda`, 'strength of the penalty'], ['t', 'time of the flow']],
    view: 'flow',
  },
  ways: {
    l2: { say: 'The penalty is walked through from very weak to very strong. Every answer comes from one solved system, and the curve of errors has one valley.', good: 'Steady and smooth: small changes in the rows give small changes in the weights. It also helps when there are more columns than rows.', bad: 'All columns stay in the model. And it shrinks the useful weights together with the useless ones.' },
    l1: { say: 'The path of answers consists of straight pieces, and it is followed from corner to corner. At the best strength about half of the 12 weights are 0 on average.', good: 'It chooses columns while it learns. Here it ends with a lower error than squares, as only a few columns matter to this curve.', bad: 'Of two columns that say nearly the same it keeps one, and which one depends on chance.' },
    size: { say: 'The model grows by one column at a time, from a flat line to all 12 columns. This is the picture in which too simple and too flexible are easiest to see.', good: 'Nothing to tune but one whole number, and a small model is easy to read.', bad: 'It needs an order of the columns. A column is either in or out, there is nothing in between.' },
    noise: { say: 'Every row is copied 30 times, each copy with its own noise on the columns. The dashed curve shows the penalty on squares with λ = s², and the two nearly lie on each other.', good: 'Needs no change in the training itself, so it works where no penalty is at hand. Small turns and shifts of pictures are the same idea.', bad: 'More rows to go through, and with few copies the noise itself brings new variance.' },
    data: { say: 'The model keeps all its columns and is not held back at all. Only the number of rows grows, step by step to 32 times as many.', good: 'The one way that lowers the variance and leaves the bias alone.', bad: 'Rows cost time and money, and a model that is too simple gains nothing from them.' },
  },
  cost: { train: t`O\big(m\,(p^3 + B\,n\,p)\big)`, predict: 'O(p)', memory: t`O(B\,(n + p))`, say: 'The lesson tries m settings on B samples. For squares one matrix per setting serves all samples. In real work one training is enough for each setting, and the penalty costs next to nothing extra.' },
  good: [
    'With 12 columns and 20 rows, the penalty on squares brings the error on new rows from about 0.9 down to 0.25. The noise alone is 0.16.',
    'It makes problems solvable that have more columns than rows, where least squares has endlessly many answers.',
    'One number to choose, and the error near its best value changes slowly, so a rough search is enough.',
  ],
  bad: [
    'The right strength can\'t be read off the training error: that one only ever grows when the model is held back.',
    'Too strong is bad as well. With λ = 3.2 the error is back at 0.46, now because of the bias.',
    'The weights are pulled towards 0 on purpose. They no longer are honest estimates of an effect.',
  ],
  mistakes: [
    'Penalising columns of very different size. A column in millimetres gets a small weight and is hardly held back, the same column in metres is pushed to 0.',
    'Penalising the fixed number as well. Then the answer depends on where zero lies on the scale of y.',
    'Choosing the strength on the rows used for training, where the weakest penalty always wins.',
    'Mixing up the scales. In scikit-learn the alpha of Ridge belongs to the sum over rows, that of Lasso to the mean, so the same number means something else.',
    'Collecting more rows for a model that is too simple, or a stronger penalty for one with high bias. Look first which of the two is large.',
  ],
  code: {
    numpy: `import numpy as np

# The error of ridge on new rows, without any chance: for fixed places x
# the fit is a matrix H, so bias and variance can be worked out.
n, p, sigma = 20, 12, 0.4
middle = lambda m: -1 + (2 * np.arange(m) + 1) / m
f = lambda x: np.sin(1.5 * np.pi * x)
scale = np.sqrt(2 * np.arange(p + 1) + 1)
columns = lambda x: np.polynomial.legendre.legvander(x, p) * scale

x, grid = middle(n), middle(100)
A, G = columns(x), columns(grid)
D = np.diag([0.0] + [1.0] * p)          # the fixed number stays free

answer = []
for lam in 10 ** np.linspace(-4, 0.5, 21):
    H = G @ np.linalg.solve(A.T @ A + n * lam * D, A.T)
    bias2 = np.mean((H @ f(x) - f(grid)) ** 2)
    variance = sigma ** 2 * np.mean((H ** 2).sum(axis=1))
    answer.append(bias2 + variance)
    print(f'lambda {lam:8.4f}  bias2 {bias2:.4f}  variance {variance:.4f}')
answer = np.array(answer)`,
    library: `import numpy as np
from sklearn.linear_model import Ridge

n, p, sigma = 20, 12, 0.4
middle = lambda m: -1 + (2 * np.arange(m) + 1) / m
f = lambda x: np.sin(1.5 * np.pi * x)
columns = lambda x: np.polynomial.legendre.legvander(x, p)[:, 1:] * np.sqrt(2 * np.arange(1, p + 1) + 1)
x, grid = middle(n), middle(100)

answer = []
for lam in 10 ** np.linspace(-4, 0.5, 21):
    # trained on the columns of the identity, the model shows its matrix
    model = Ridge(alpha=n * lam, solver='svd').fit(columns(x), np.eye(n))
    H = model.predict(columns(grid))
    answer.append(np.mean((H @ f(x) - f(grid)) ** 2) + sigma ** 2 * np.mean((H ** 2).sum(axis=1)))
answer = np.array(answer)`,
    way: 'l2',
    gives: 'expected',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: [], way: 'l2', views: ['plane', 'series', 'bars', 'flow', 'values'], params: {}, names: { values: { loss: 'Training error', held: 'Error on new rows', bias: 'Bias squared', variance: 'Variance' } } },
  large: null,
  related: ['ridge-regression', 'lasso', 'elastic-net', 'early-stopping', 'cross-validation', 'polynomial-regression'],
  sources: [
    { title: 'T. Hastie, R. Tibshirani, J. Friedman: The Elements of Statistical Learning, chapters 3 and 7 (2009)', url: 'https://hastie.su.domains/ElemStatLearn/' },
    { title: 'A. Hoerl, R. Kennard: Ridge regression: biased estimation for nonorthogonal problems (1970)', url: 'https://doi.org/10.1080/00401706.1970.10488634' },
    { title: 'R. Tibshirani: Regression shrinkage and selection via the lasso (1996)', url: 'https://academic.oup.com/jrsssb/article/58/1/267/7027929' },
    { title: 'S. Geman, E. Bienenstock, R. Doursat: Neural networks and the bias/variance dilemma (1992)', url: 'https://doi.org/10.1162/neco.1992.4.1.1' },
    { title: 'C. Bishop: Training with noise is equivalent to Tikhonov regularization (1995)', url: 'https://www.microsoft.com/en-us/research/publication/training-with-noise-is-equivalent-to-tikhonov-regularization/' },
    { title: 'scikit-learn: Ridge regression and Lasso', url: 'https://scikit-learn.org/stable/modules/linear_model.html#ridge-regression-and-classification' },
  ],
};
