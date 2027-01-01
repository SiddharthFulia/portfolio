"""Reference values for quantile-regression: scikit-learn's QuantileRegressor (HiGHS) for the corners, scipy for the round loss, numpy for the subgradient steps."""
import _ref
import numpy as np
from scipy.optimize import minimize
from scipy.special import expit
from sklearn.linear_model import QuantileRegressor
import sets

ref = _ref.Ref('quantile-regression', 'scikit-learn and scipy')


def levels(tau, band):
    return [tau, max(0.01, (1 - band) / 2), min(0.99, (1 + band) / 2)]


def pinball(y, p, tau):
    r = y - p
    return np.mean(np.where(r < 0, (tau - 1) * r, tau * r))


def scores(X, y, W, b, tau):
    mid, low, high = (X @ w + c for w, c in zip(W, b))
    return {'score.pinball': pinball(y, mid, tau)}


def scaled(X, y):
    m, s = X.mean(0), X.std(0)
    return (X - m) / np.where(s > 0, s, 1), m, np.where(s > 0, s, 1), (y - y.mean()) / y.std()


def back(T, m, s, y):
    W = [y.std() * t[:-1] / s for t in T]
    return np.concatenate(W), np.array([y.mean() + y.std() * t[-1] - w @ m for t, w in zip(T, W)])


def exact(name, X, y, tau, band, unique=True):
    fits = [QuantileRegressor(quantile=q, alpha=0, solver='highs').fit(X, y) for q in levels(tau, band)]
    W, b = np.concatenate([f.coef_ for f in fits]), np.array([f.intercept_ for f in fits])
    expect = scores(X, y, W.reshape(3, -1), b, tau)
    if unique:
        expect |= {'w': W, 'b': b, 'predict': fits[0].predict(X)}
    ref.case(name, X=X, y=y, way='corners', params={'tau': tau, 'band': band}, expect=expect, near=1e-8)


def smooth(name, X, y, tau, band, h):
    Z, m, s, t = scaled(X, y)
    A = np.column_stack([Z, np.ones(len(t))])
    T = []
    for q in levels(tau, band):
        theta = np.zeros(A.shape[1])
        for width in [w for w in (1, 0.3, 0.1, 0.03, 0.01) if w > h] + [h]:
            f = lambda v: np.mean(q * (t - A @ v) + width * np.logaddexp(0, -(t - A @ v) / width))
            g = lambda v: -A.T @ (q - expit(-(t - A @ v) / width)) / len(t)
            H = lambda v: (A.T * (lambda e: e * (1 - e))(expit(-(t - A @ v) / width))) @ A / (width * len(t))
            theta = minimize(f, theta, jac=g, hess=H, method='trust-exact', options={'gtol': 1e-13, 'maxiter': 500}).x
        for _ in range(3):                                       # the last digits
            theta = theta - np.linalg.solve(H(theta), g(theta))
        T.append(theta)
    W, b = back(T, m, s, y)
    ref.case(name, X=X, y=y, way='smooth', params={'tau': tau, 'band': band, 'width': h}, expect={'w': W, 'b': b, **scores(X, y, W.reshape(3, -1), b, tau)}, near=1e-7)


def steps(name, X, y, tau, band, rate, rounds):
    Z, m, s, t = scaled(X, y)
    A = np.column_stack([Z, np.ones(len(t))])
    T = []
    for q in levels(tau, band):
        theta = np.zeros(A.shape[1])
        best, low = theta, pinball(t, A @ theta, q)
        for k in range(1, rounds + 1):
            pull = np.where(t - A @ theta < 0, q - 1, q)
            theta = theta + rate / np.sqrt(k) * (A.T @ pull) / len(t)
            if pinball(t, A @ theta, q) <= low:
                best, low = theta, pinball(t, A @ theta, q)
        T.append(best)
    W, b = back(T, m, s, y)
    ref.case(name, X=X, y=y, way='subgradient', params={'tau': tau, 'band': band, 'rate': rate, 'rounds': rounds}, expect={'w': W, 'b': b}, near=1e-9)


def load(name):
    d = sets.load(name)
    return d['X'], d['y']


rng = np.random.default_rng(3)
X, y = load('line-widening')
exact('wider and wider', X, y, 0.5, 0.8)
exact('nine of ten below', X, y, 0.9, 0.5)
X, y = load('line-outliers')
exact('rows far away', X, y, 0.3, 0.9)
X6 = rng.normal(size=(300, 6)) * np.array([1, 20, 0.05, 3, 1, 1]) + np.array([0, 100, 0, 5, 0, 0])
y6 = X6 @ np.array([2, 0.1, 10, 0, -1, 0.5]) + rng.standard_t(2, size=300) * (1 + np.abs(X6[:, 0]))
exact('six columns of different size', X6, y6, 0.5, 0.8)
exact('six columns, one in twenty', X6, y6, 0.05, 0.98)
X30 = rng.normal(size=(120, 30))
exact('thirty columns', X30, X30[:, :5].sum(1) + rng.normal(size=120), 0.6, 0.6)
whole = np.round(rng.normal(size=(150, 3)) * 2)
exact('whole numbers, many rows are equal', whole, np.round(whole @ np.array([1, -1, 0.5]) + rng.normal(size=150) * 2), 0.5, 0.8, unique=False)
copy = rng.normal(size=(80, 2))
exact('a column twice', np.column_stack([copy, copy[:, 0]]), copy @ np.array([1, 2]) + rng.normal(size=80), 0.4, 0.5, unique=False)
smooth('round corner', X6, y6, 0.5, 0.8, 0.1)
smooth('round corner, 0.02', *load('line-widening'), 0.7, 0.9, 0.02)
steps('two hundred rounds', X6, y6, 0.5, 0.8, 1, 200)
ref.write()
