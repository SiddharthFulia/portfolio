"""Reference values for Gaussian process regression: scikit-learn's GaussianProcessRegressor on scaled columns and scaled y. A length counts
in deviations of a column and is multiplied with the root of the number of columns, as the page says."""
import _ref
import warnings
import numpy as np
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, ConstantKernel, Matern, WhiteKernel
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('gaussian-process', 'scikit-learn'), np.random.default_rng(8)
NU = {'matern12': 0.5, 'matern32': 1.5, 'matern52': 2.5}


def case(name, X, y, way, kernel='rbf', length=0.5, signal=1.2, noise=0.3, near=1e-9, each=False, **params):
    s, d, mid, size = StandardScaler().fit(X), X.shape[1], y.mean(), y.std()
    Z, t = s.transform(X), (y - mid) / size
    wide = np.full(d if each else 1, length * np.sqrt(d))
    bounds = (0.01, 1000)
    shape = RBF(wide if each else wide[0], bounds) if kernel == 'rbf' else Matern(wide if each else wide[0], bounds, nu=NU[kernel])
    k = ConstantKernel(signal ** 2, (1e-4, 1e4)) * shape + WhiteKernel(noise ** 2, (1e-6, 100))
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        m = GaussianProcessRegressor(k, alpha=0, optimizer=None if way == 'fixed' else 'fmin_l_bfgs_b', n_restarts_optimizer=0 if way == 'fixed' else 6, random_state=0).fit(Z, t)
    q = X[rng.permutation(len(X))[:40]] + 0.3 * X.std(0) * rng.normal(size=(40, d))
    f, dev = m.predict(Z, return_std=True)                          # with the noise of a new row in it
    z = (t - f) / dev
    fit = m.kernel_
    expect = {'predict': mid + size * m.predict(s.transform(q)), 'score.surprise': float(np.mean(0.5 * (np.log(2 * np.pi) + z * z) + np.log(dev * size))),
              'score.coverage': float(np.mean(np.abs(z) <= 1.959963984540054)), 'signal': float(np.sqrt(fit.k1.k1.constant_value)), 'noise': float(np.sqrt(fit.k2.noise_level)),
              'lengths': np.broadcast_to(fit.k1.k2.length_scale, d)}
    if way == 'fixed':
        expect['alpha'] = m.alpha_.ravel()
    ref.case(name, X=X, y=y, test=q, way=way, params={'kernel': kernel, 'length': length, 'signal': signal, 'noise': noise, 'each': each, **params}, expect=expect, near=near)
    print(f'{name}: log p / n = {m.log_marginal_likelihood_value_ / len(X):.6f}  {fit}')


d = sets.load('curve')
x, y = np.reshape(d['X'], (-1, 1)), np.asarray(d['y'], float)
X = rng.normal(size=(90, 3))
t = np.sin(2 * X[:, 0]) + 0.3 * X[:, 1] + 0.1 * rng.normal(size=90)
for kernel in ('rbf', 'matern12', 'matern32', 'matern52'):
    case(f'the set Curve, settings as they are, {kernel}', x, y, 'fixed', kernel=kernel)
    case(f'three columns, settings as they are, {kernel}', X, t, 'fixed', kernel=kernel, length=1)
case('the set Curve, the best settings', x, y, 'lbfgs', near=1e-4, rounds=200)
case('the set Curve, the best settings, Matérn 3/2', x, y, 'lbfgs', kernel='matern32', near=1e-4, rounds=200)
case('three columns, the best settings, a length for each', X, t, 'lbfgs', each=True, length=1, near={'predict': 1e-4, 'lengths': 2e-2, 'signal': 1e-3, 'noise': 1e-3, 'score.surprise': 1e-3, 'score.coverage': 1e-9}, rounds=300)
ref.write()
