"""Reference values for Bayesian linear regression. Given precisions: scikit-learn's Ridge for the mean weights (its penalty is α/β), numpy's inverse for their
covariance, scipy's normal density of all answers together for the evidence. Precisions from the evidence: scikit-learn's BayesianRidge without its own priors."""
import _ref
import numpy as np
from scipy.stats import multivariate_normal
from sklearn.linear_model import BayesianRidge, Ridge
import sets

ref, rng = _ref.Ref('bayesian-linear-regression', 'scikit-learn, numpy and scipy'), np.random.default_rng(7)
WAYS = {'rows': 1e-12, 'evidence': 1e-9, 'em': 1e-8}


def table(X, like, degree):
    """A one, then each column brought to mean 0 and deviation 1, and its powers."""
    Z = (X - like.mean(0)) / np.where(like.std(0) > 0, like.std(0), 1)
    return np.column_stack([np.ones(len(Z))] + [Z[:, j] ** p for j in range(Z.shape[1]) for p in range(1, degree + 1)])


def case(name, X, y, test=None, alpha=1.0, beta=4.0, degree=1, ways=WAYS):
    F, T, t = table(X, X, degree), table(X if test is None else test, X, degree), (y - y.mean()) / y.std()
    top = np.triu_indices(F.shape[1])
    for way in ways:
        a, b = alpha, beta
        if way == 'rows':
            w = Ridge(alpha=a / b, fit_intercept=False, solver='svd').fit(F, t).coef_
        else:
            m = BayesianRidge(max_iter=5000, tol=1e-14, alpha_1=0, alpha_2=0, lambda_1=0, lambda_2=0, fit_intercept=False).fit(F, t)
            w, a, b = m.coef_, m.lambda_, m.alpha_                     # what we call β is its alpha_
        S = np.linalg.inv(a * np.eye(F.shape[1]) + b * F.T @ F)
        # all answers together are normal too, with the weights summed out: that is the evidence
        evidence = multivariate_normal.logpdf(t, cov=np.eye(len(t)) / b + F @ F.T / a) - len(t) * np.log(y.std())
        expect = {'evidence': evidence, 'predict': y.mean() + y.std() * T @ w, 'w': w, 'S': S[top], 'alpha': a, 'beta': b}
        ref.case(f'{name}, {way}', X=X, y=y, test=test, way=way, params={'alpha': alpha, 'beta': beta, 'degree': degree, 'rounds': 2000}, expect=expect, near=ways[way])


X = rng.normal(size=(60, 4)) * [1, 5, 0.1, 2] + [0, 10, 0, -3]
y = 3 + X @ [1.5, -0.2, 0, 0.4] + rng.normal(size=60) * 0.8
fresh = rng.normal(size=(20, 4)) * [1, 5, 0.1, 2] + [0, 10, 0, -3]
case('four columns', X, y, fresh)
case('a firm prior and much noise', X, y, fresh, alpha=300, beta=0.2, ways={'rows': 1e-12})
x = np.sort(rng.uniform(-2, 3, 40))[:, None]
case('a curve with five powers', x, np.sin(2 * x[:, 0]) + 0.1 * rng.normal(size=40), degree=5, alpha=0.5, beta=30)
Z = X.copy()
Z[:, 3] = Z[:, 0]
case('a column twice', Z, y)
few = rng.normal(size=(12, 30))
case('more columns than rows', few, few @ rng.normal(size=30), ways={'rows': 1e-12})
for name in ('line', 'flats'):
    d = sets.load(name)
    case(f'the set {name}', np.array(d['X'], dtype=float).reshape(len(d['y']), -1), np.array(d['y'], dtype=float))
ref.write()
