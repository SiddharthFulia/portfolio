const t = String.raw;

export default {
  slug: 'gaussian-process',
  title: 'Gaussian process',
  also: ['GP regression', 'Kriging'],
  family: 'neighbours',
  level: 3,
  about: 'Gives every possible curve a probability, and answers with a curve and a band of doubt around it.',
  idea: [
    'Before you have seen any data, many curves are possible. Smooth ones are likely, wild ones are not. A Gaussian process writes this down as a probability for every curve at once.',
    'Then a row arrives. Curves that pass near it stay likely, the others lose. After some rows only a narrow bundle is left where there are rows, and a wide one where there are none. Its middle is the prediction, its width says how sure it is.',
    'How smooth, how high and how noisy the data are is not known in advance. But these three settings can be learned: the best ones are those under which the rows you have seen were most likely.',
  ],
  phases: [
    { id: 'prior', title: 'Before the first row', say: 'With one column you see three curves, drawn from the process as it is without data. The band holds 95 % of what may come, and it is equally wide everywhere.', eq: ['prior', 'shape'] },
    { id: 'arrive', title: 'Rows arrive', say: 'For each new row the process first says what it expects there and how sure it is. Then it sees the value, moves the mean by a part of the surprise, and the band gets narrower around this place.', eq: ['arrive', 'band'] },
    { id: 'climb', title: 'Learn the settings', say: 'How likely were the rows with this length, signal and noise? The slope of that answer says in which way each setting should go. Each round all rows are taken in again with the new settings.', eq: ['climb', 'slope', 'evidence'], ways: ['ascent', 'lbfgs'] },
    { id: 'done', title: 'Ready', say: 'The settings with the greatest likelihood are kept, together with all rows.', eq: ['evidence'] },
  ],
  math: [
    { id: 'prior', title: 'A probability for curves', tex: t`\begin{aligned} f &\sim \mathcal{GP}(0,\, k), \quad k(x, x') = \sigma_f^2\; \kappa\Big( \frac{\lVert x - x' \rVert}{\ell \sqrt d} \Big) \\ y_i &= f(x_i) + \varepsilon_i, \quad \varepsilon_i \sim \mathcal N(0, \sigma_n^2) \end{aligned}`, say: 'The values of f at any places follow a bell curve in many dimensions, whose covariance is given by k. Near places get nearly the same value. y is brought to mean 0 and deviation 1 first.', signs: [[t`\sigma_f`, 'signal: how far the curve goes up and down'], [t`\ell`, 'length: how far a row reaches'], [t`\sigma_n`, 'noise: how far rows lie off the curve'], [t`\kappa`, 'shape of the kernel, 1 at distance 0'], ['d', 'number of columns']] },
    { id: 'shape', title: 'Four shapes', tex: t`\begin{aligned} \kappa_{\text{bell}}(r) &= e^{-r^2/2} \\ \kappa_{5/2}(r) &= \big( 1 + \sqrt 5\, r + \tfrac{5}{3} r^2 \big)\, e^{-\sqrt 5\, r} \\ \kappa_{3/2}(r) &= \big( 1 + \sqrt 3\, r \big)\, e^{-\sqrt 3\, r} \\ \kappa_{1/2}(r) &= e^{-r} \end{aligned}`, say: 'With the bell the curves can be differentiated without end, with Matérn 5/2 twice, with 3/2 once, and with 1/2 not at all.', signs: [['r', 'distance, measured in lengths']] },
    { id: 'arrive', title: 'One row arrives', tex: t`\begin{aligned} \mu_i(x) &= \mu_{i-1}(x) + \frac{c(x, x_i)}{s_i^2}\, \big( y_i - \mu_{i-1}(x_i) \big) \\ c_{\text{new}}(x, x') &= c(x, x') - \frac{c(x, x_i)\; c(x_i, x')}{s_i^2} \end{aligned}`, say: 'The mean moves by the surprise, and most where x has much in common with the new row. The second term of the covariance does not contain y: how sure we become depends on where the rows are and not on what they say.', signs: [[t`\mu_{i-1}(x_i)`, 'what was expected at the new row'], ['y_i', 'what was measured there'], ['s_i', t`deviation that was expected, its square is the covariance at the new row plus the noise`], ['c', 'covariance before this row, at the very start it is k'], ['i', 'number of the row']] },
    { id: 'band', title: 'All rows at once', tex: t`\begin{aligned} \mu(x) &= k_x^\top K_y^{-1} y \\ v(x) &= k(x, x) - k_x^\top K_y^{-1} k_x \\ \text{band} &= \mu(x) \pm 1.96 \sqrt{ v(x) + \sigma_n^2 } \end{aligned}`, say: 'The same result in one formula. The mean is that of kernel ridge regression with λ = σn² / σf². On the set Curve both programs of this site agree to 14 digits.', signs: [['K_y', 'covariances of all rows, with the noise added on the diagonal'], ['k_x', 'covariances between x and the rows'], ['v(x)', 'variance of the curve at x']] },
    { id: 'evidence', title: 'How likely were the rows', tex: t`\frac{\log p}{n} = -\frac{1}{n} \left( \frac{1}{2}\, y^\top K_y^{-1} y + \sum_{i=1}^{n} \log L_{ii} + \frac{n}{2} \log 2\pi \right)`, say: 'The first term is small when the settings fit the values. The second one is small when few curves are possible. So a setting that could explain everything is punished by itself, and no held-out rows are needed.', signs: [[t`\log p / n`, 'logarithm of the likelihood, for one row'], ['L', 'the triangle that gives the covariances of all rows, noise included, when it is multiplied by its transpose'], ['n', 'number of rows']] },
    { id: 'slope', title: 'Its partial derivatives', tex: t`\frac{\partial \log p}{\partial \theta} = \frac{1}{2} \operatorname{tr}\!\left( \big( \beta \beta^\top - K_y^{-1} \big)\, \frac{\partial K_y}{\partial \theta} \right)`, say: 'One formula for every setting. Only the last factor changes: how each covariance reacts when this setting grows.', signs: [[t`\theta`, 'log length, log signal or log noise'], [t`\operatorname{tr}`, 'sum of the diagonal'], [t`\beta`, 'weights of the rows: the inverse of the covariances, noise included, times y']] },
    { id: 'climb', title: 'The step uphill', tex: t`\begin{aligned} \theta &= (\log \ell,\; \log \sigma_f,\; \log \sigma_n) \leftarrow \theta + \eta\, g \\ g &= (g_\ell,\; g_f,\; g_n) = \frac{1}{n} \nabla_{\!\theta} \log p \end{aligned}`, say: 'The steps are made in the logarithms, so the settings stay above 0 and a step means a factor. L-BFGS puts a better direction in place of the plain slope.', signs: [[t`\eta`, 'learning rate, with L-BFGS the length found by a line search'], [t`g_\ell`, 'slope by the log of the length'], ['g_f', 'slope by the log of the signal'], ['g_n', 'slope by the log of the noise']] },
  ],
  derive: [
    { tex: t`\begin{pmatrix} y \\ f(x) \end{pmatrix} \sim \mathcal N\!\left( 0,\; \begin{pmatrix} K_y & k_x \\ k_x^\top & k(x, x) \end{pmatrix} \right)`, say: 'The rows and the value at a new place x belong to one common bell curve. That is the definition of the process.' },
    { tex: t`h = f(x) - k_x^\top K_y^{-1} y: \qquad \operatorname{Cov}(h, y) = k_x^\top - k_x^\top K_y^{-1} K_y = 0`, say: 'Take away from f(x) the part that can be computed from y. The rest h has nothing in common with y. With bell curves this means it is independent of y.' },
    { tex: t`\mathbb E[f(x) \mid y] = k_x^\top K_y^{-1} y, \qquad \operatorname{Var}[f(x) \mid y] = \operatorname{Var} h = k(x, x) - k_x^\top K_y^{-1} k_x`, say: 'So y tells the mean, and the variance of the rest stays as it is, whatever y is.' },
    { tex: t`p(y) = \prod_{i=1}^{n} p(y_i \mid y_1, \dots, y_{i-1}) = \prod_{i=1}^{n} \mathcal N\big( y_i;\; \mu_{i-1}(x_i),\, s_i^2 \big)`, say: 'The likelihood of all rows is the product of the small predictions that were made before each row came. This is what the phase with the arriving rows adds up. The triangle does it in the same order: its diagonal entry i is s with index i.' },
    { tex: t`\log p = -\frac{1}{2} y^\top K_y^{-1} y - \frac{1}{2} \log \det K_y - \frac{n}{2} \log 2\pi, \qquad \log \det K_y = 2 \sum_i \log L_{ii}`, say: 'The logarithm of the whole bell curve at the values that were measured.' },
    { tex: t`\partial K_y^{-1} = -K_y^{-1}\, (\partial K_y)\, K_y^{-1}, \qquad \partial \log \det K_y = \operatorname{tr}\big( K_y^{-1}\, \partial K_y \big)`, say: 'Two rules for derivatives of tables. The first follows from the derivative of a table times its inverse, which is always the identity.' },
    { tex: t`\frac{\partial \log p}{\partial \theta} = \frac{1}{2}\, \beta^\top \frac{\partial K_y}{\partial \theta} \beta - \frac{1}{2} \operatorname{tr}\!\left( K_y^{-1} \frac{\partial K_y}{\partial \theta} \right)`, say: 'Put both rules in. The first term pulls towards settings that fit better, the second towards settings that allow less. At the best place they are equal.' },
    { tex: t`\frac{\partial k}{\partial \log \ell} = \sigma_f^2 \cdot \begin{cases} r^2\, e^{-r^2/2} & \text{bell} \\ \frac{5}{3} r^2 (1 + \sqrt 5\, r)\, e^{-\sqrt 5\, r} & 5/2 \\ 3 r^2\, e^{-\sqrt 3\, r} & 3/2 \\ r\, e^{-r} & 1/2 \end{cases}`, say: 'How the covariance of two rows reacts when the length grows by a factor: it goes up, most of all at a middle distance. With one length for each column, the share of that column in r² takes the place of r² in front. In the last line r is r² / r, so there it is this share divided by r.' },
    { tex: t`\frac{\partial K_y}{\partial \log \sigma_f} = 2\, \sigma_f^2\, \kappa, \qquad \frac{\partial K_y}{\partial \log \sigma_n} = 2\, \sigma_n^2\, I`, say: 'The other two are easy, because the settings stand in front as squares.' },
    { tex: t`f(x + h) = e^{-h / \ell} f(x) + \sigma_f \sqrt{1 - e^{-2h / \ell}}\; \xi \;\Longrightarrow\; \operatorname{Cov}\big( f(x + h),\, f(x) \big) = \sigma_f^2\, e^{-h / \ell}`, say: 'With one column and Matérn 1/2 the curve can be built step by step: a part of the old value plus fresh chance. The covariance of this recipe is exactly the kernel.' },
  ],
  flow: {
    tex: t`\begin{aligned} df &= -\frac{1}{\ell}\, f\, dx + \sigma_f \sqrt{\frac{2}{\ell}}\; dW \\ f(x + h) &= e^{-h / \ell} f(x) + \sigma_f \sqrt{1 - e^{-2h / \ell}}\; \xi \\ k(x, x') &= \sigma_f^2\, e^{-|x - x'| / \ell} \end{aligned}`,
    say: 'A kernel can be a differential equation in disguise. With one column, the curves of Matérn 1/2 are the solutions of this equation with chance in it, the Ornstein-Uhlenbeck process: a pull back to 0 and a random push at each moment. The second line is its exact step, the third the kernel it belongs to. The picture shows its arrows and three exact solutions with the settings of this moment. Measured with 60 places: the triangle of the covariance table and the exact steps of the equation agree to 13 digits. So the same mean and the same likelihood also come from a Kalman filter that walks once from left to right, with n steps in place of n³. Matérn 3/2 belongs to an equation of second order, a damped spring with random pushes. For the bell there is none of finite order. The learning of the settings has an equation too: the plain climb is Euler\'s method for dθ/dt = ∇ log p / n, and its exact path is the thin line on the hill.',
    signs: [['f', 'the curve'], [t`\ell`, 'length: how slowly the curve forgets'], [t`\sigma_f`, 'deviation of the curve'], ['dW', 'random push, independent at every place'], ['h', 'a step to the right'], [t`\xi`, 'fresh chance from a bell curve with deviation 1']],
    view: 'flow:process',
  },
  ways: {
    ascent: { say: 'The plain climb. Every round moves the three logarithms along the slope of log p / n and takes all rows in again.', good: 'You see the settings change and the curve follow, step by step.', bad: 'Along the flat ridge where signal and length grow together it is slow. On the set Curve it is not fully there after 100 rounds, L-BFGS is after 13.' },
    lbfgs: { say: 'L-BFGS guesses the bend of the hill from its last steps. After the first climb it begins again at other places and keeps the highest end.', good: 'Finds other hills. On the set Season and trend one start explains 85 % of new rows, three starts 93 % and six 96 %, as means over 20 splits.', bad: 'Every start costs a whole climb, and no number of starts is a proof.' },
    fixed: { say: 'The rows are taken in once with the settings of the sliders, and nothing is learned about them.', good: 'Right when you know the length and the noise from somewhere else.', bad: 'Wrong settings give a wrong band. On the set Curve the first settings explain 77 % of new rows, learned ones 92 %.' },
  },
  cost: { train: t`O(n^3) \text{ for each look}`, predict: t`O(n) \text{ mean},\; O(n^2) \text{ band}`, memory: 'O(n^2)', say: 'Each look at the likelihood needs a new triangle and a new inverse. This page looks for the settings on at most 200 rows drawn by chance, and then uses all rows, 2,000 at most, with what it found.' },
  good: [
    'Every prediction comes with a width. On the set Curve 93 % of new rows fell into the 95 % band, as a mean over 20 splits.',
    'Learns its own settings from the same rows, without held-out ones.',
    'Good with few rows, where each one is expensive: experiments, simulations, drilling for ore.',
    'With a length for each column it finds out which columns matter. On the Swiss roll the height got the greatest length allowed, so it is ignored.',
  ],
  bad: [
    'The work grows with the cube of the number of rows, the memory with the square.',
    'The noise is the same everywhere. On the set Line with widening noise the band holds 100 % of the left third and 87 % of the right third, as means over 20 splits.',
    'Away from the rows the answer goes back to the mean of all rows. A trend does not go on by itself.',
    'The likelihood can have several hills, and the climb ends on the nearest one.',
  ],
  mistakes: [
    'Trusting one climb. On the set Season and trend 300 rounds end with a length of 204 months and call the yearly rhythm noise. Begun with the length 0.05 and the noise 0.2, they find the rhythm with a length of 2.8 months.',
    'Reading the band as the truth. It is right only if the kernel and the noise fit the data.',
    'Mixing up two bands: one for the curve itself, and a wider one for a new row, with the noise in it. This page draws the second.',
    'Taking the bell for everything. The likelihood also compares kernels: on the set Curve log p / n reaches −0.196 with the bell and −0.32 with Matérn 1/2, as means over 20 splits.',
    'Setting the noise to 0. Two rows at one place with different values can then not both be true, and the table cannot be solved. Rounding alone can spoil the triangle too, so programs put a very small number on the diagonal.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(80, 1))
y = np.sin(X[:, 0]) + 0.3 * X[:, 0] + rng.normal(scale=0.3, size=80)

length, signal, noise = 0.5, 1.0, 0.3
Z, t = (X - X.mean(axis=0)) / X.std(axis=0), (y - y.mean()) / y.std()
squared = ((Z[:, None, :] - Z[None, :, :]) ** 2).sum(axis=2) / X.shape[1]

def look(theta):
    """log p and its slope by log length, log signal and log noise."""
    ell, sf, sn = np.exp(theta)
    K = sf ** 2 * np.exp(-squared / (2 * ell ** 2))
    Ky = K + sn ** 2 * np.eye(len(t))
    L = np.linalg.cholesky(Ky)
    beta = np.linalg.solve(Ky, t)
    log_p = -t @ beta / 2 - np.log(np.diag(L)).sum() - len(t) * np.log(2 * np.pi) / 2
    inner = np.outer(beta, beta) - np.linalg.inv(Ky)
    parts = [K * squared / ell ** 2, 2 * K, 2 * sn ** 2 * np.eye(len(t))]
    return log_p, np.array([(inner * P).sum() / 2 for P in parts]), K, beta

theta = np.log([length, signal, noise])
log_p, slope, K, beta = look(theta)
print('log p:', log_p.round(4), ' slopes:', slope.round(4))

# Check one slope by moving the setting a little
e = np.array([1e-5, 0, 0])
print('slope by log length, measured:', ((look(theta + e)[0] - look(theta - e)[0]) / 2e-5).round(4))

answer = y.mean() + y.std() * (K @ beta)`,
    library: `import numpy as np
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, ConstantKernel, WhiteKernel
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(80, 1))
y = np.sin(X[:, 0]) + 0.3 * X[:, 0] + rng.normal(scale=0.3, size=80)

length, signal, noise = 0.5, 1.0, 0.3
Z, t = StandardScaler().fit_transform(X), (y - y.mean()) / y.std()
kernel = ConstantKernel(signal ** 2) * RBF(length * np.sqrt(X.shape[1])) + WhiteKernel(noise ** 2)

# optimizer=None keeps the settings. Leave it out and they are learned with L-BFGS
model = GaussianProcessRegressor(kernel, alpha=0, optimizer=None).fit(Z, t)
print('log p:', round(model.log_marginal_likelihood_value_, 4))

mean, deviation = model.predict(Z, return_std=True)   # the deviation has the noise in it
answer = y.mean() + y.std() * mean`,
    way: 'fixed',
    params: { kernel: 'rbf', length: 0.5, signal: 1, noise: 0.3 },
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['curve', 'series', 'line-widening', 'auto-mpg', 'concrete', 'swiss-roll'], set: 'curve', way: 'ascent', show: [0, 1], views: ['plane', 'plane:unsure', 'surface', 'flow', 'bars', 'flow:process', 'matrix', 'values'], params: {}, names: { values: { loss: 'Minus log p / n', length: 'Length, in deviations of a column', signal: 'Signal, in deviations of y', noise: 'Noise, in deviations of y' } } },
  large: null,
  related: ['kernel-ridge', 'bayesian-linear-regression', 'kalman-filter', 'quantile-regression', 'kernel-svm'],
  sources: [
    { title: 'C. Rasmussen, C. Williams: Gaussian processes for machine learning (2006)', url: 'https://gaussianprocess.org/gpml/chapters/' },
    { title: 'C. Rasmussen, C. Williams, appendix B: Gaussian Markov processes (2006)', url: 'https://gaussianprocess.org/gpml/chapters/RWB.pdf' },
    { title: 'J. Hartikainen, S. Särkkä: Kalman filtering and smoothing solutions to temporal Gaussian process regression models (2010)', url: 'https://doi.org/10.1109/MLSP.2010.5589113' },
    { title: 'G. Uhlenbeck, L. Ornstein: On the theory of the Brownian motion (1930)', url: 'https://doi.org/10.1103/PhysRev.36.823' },
    { title: 'scikit-learn: Gaussian processes', url: 'https://scikit-learn.org/stable/modules/gaussian_process.html' },
  ],
};
