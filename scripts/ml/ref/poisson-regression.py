"""Reference values for poisson-regression: scikit-learn's PoissonRegressor, scipy for a check on the plain likelihood, numpy for the gradient steps."""
import _ref
import numpy as np
from scipy.optimize import minimize
from scipy.stats import poisson
from sklearn.linear_model import PoissonRegressor
from sklearn.metrics import d2_tweedie_score, mean_poisson_deviance
import sets

ref = _ref.Ref('poisson-regression', 'scikit-learn and scipy')
rng = np.random.default_rng(4)


def load(name):
    d = sets.load(name)
    return d['X'], d['y']


def newton(name, X, y, alpha=0, scale=True, near=1e-9):
    m, s = (X.mean(0), X.std(0)) if scale else (0 * X.mean(0), 1 + 0 * X.std(0))
    f = PoissonRegressor(alpha=alpha, solver='newton-cholesky', tol=1e-14, max_iter=200).fit((X - m) / s, y)
    w, p = f.coef_ / s, f.predict((X - m) / s)
    ref.case(name, X=X, y=y, way='newton', params={'alpha': alpha, 'scale': scale}, near=near, expect={
        'w': w, 'b': f.intercept_ - w @ m, 'predict': p, 'score.d2': d2_tweedie_score(y, p, power=1), 'score.deviance': mean_poisson_deviance(y, p), 'score.dispersion': np.mean((y - p) ** 2 / p)})


X, y = load('counts')
newton('visitors', X, y)
fit = minimize(lambda v: -poisson.logpmf(y, np.exp(X[:, 0] * v[0] + v[1])).mean(), [0, 1], method='BFGS', options={'gtol': 1e-10})
ref.case('visitors, by the likelihood itself', X=X, y=y, way='newton', expect={'w': fit.x[:1], 'b': fit.x[1]}, near=1e-6)

X5 = rng.normal(size=(250, 5)) * np.array([1, 30, 0.02, 1, 2]) + np.array([0, 500, 1, 0, 0])
y5 = rng.poisson(np.exp(1 + (X5 - [0, 500, 1, 0, 0]) / [1, 30, 0.02, 1, 2] @ np.array([0.5, -0.4, 0.3, 0, 0.2])))
newton('five columns of different size', X5, y5)
newton('with a penalty', X5, y5, alpha=0.5)
newton('a penalty on the columns as they are', X5[:, [0, 3, 4]], y5, alpha=0.1, scale=False)
newton('many zeros', X5, rng.poisson(np.exp(-2 + 0.8 * X5[:, 0])))
newton('great counts', X5, rng.poisson(np.exp(6 + 0.5 * X5[:, 0])))
newton('numbers between counts', X5, y5 * 0.37, near=1e-8)
wide = rng.normal(size=(40, 60))
newton('more columns than rows, with a penalty', wide, rng.poisson(np.exp(1 + 0.3 * wide[:, 0])), alpha=0.2)

Z, t = (X5 - X5.mean(0)) / X5.std(0), np.r_[np.zeros(5), np.log(y5.mean())]
A = np.column_stack([Z, np.ones(len(Z))])
for _ in range(150):
    t = t - 0.3 / y5.mean() * A.T @ (np.exp(A @ t) - y5) / len(y5)
w = t[:5] / X5.std(0)
ref.case('a hundred and fifty rounds downhill', X=X5, y=y5, way='descent', params={'rate': 0.3, 'rounds': 150}, expect={'w': w, 'b': t[5] - w @ X5.mean(0)}, near=1e-10)
ref.write()
