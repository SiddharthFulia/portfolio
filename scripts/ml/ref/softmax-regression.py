"""Softmax regression against scikit-learn's LogisticRegression, and the first rounds of gradient descent against numpy."""
import _ref  # noqa: I001  (first: it keeps numpy to two threads)
import numpy as np
import sets
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss

r = _ref.Ref('softmax-regression', 'scikit-learn and numpy')


def scaled(X):
    mean, scale = X.mean(0), X.std(0)
    return mean, np.where(scale > 0, scale, 1)


def soft(z):
    e = np.exp(z - z.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True)


# The library punishes sums: C * sum of the losses + |w|^2 / 2. Divided by C * n it is the loss here with lambda = 1 / (C n).
for name, way, lam, near in [('iris', 'newton', 0.001, 1e-7), ('penguins', 'lbfgs', 0.01, 1e-6), ('wine', 'newton', 0.1, 1e-7), ('blobs', 'descent', 0.05, 1e-6)]:
    data = sets.load(name)
    X, y, names = data['X'], data['y'], data['classes']
    mean, scale = scaled(X)
    Z, n = (X - mean) / scale, len(X)
    m = LogisticRegression(C=1 / (lam * n), tol=1e-12, max_iter=1000, solver='newton-cholesky').fit(Z, y)
    new = X[::7] * 1.05
    p = m.predict_proba((new - mean) / scale)
    r.case(f'{name}, lambda {lam}, {way}', X=X, y=y, classes=names, test=new, way=way, params={'lambda': lam, 'rate': 1, 'rounds': 2000},
           expect={'predict': m.predict((new - mean) / scale), 'proba': p, 'weights': m.coef_, 'b': m.intercept_}, near=near)

# two classes: both rows of weights are held back, so the one row of the library feels half of it
data = sets.load('breast-cancer')
X, y, lam = data['X'][:200], data['y'][:200], 0.02
mean, scale = scaled(X)
Z = (X - mean) / scale
m = LogisticRegression(C=2 / (lam * len(X)), tol=1e-12, max_iter=1000, solver='newton-cholesky').fit(Z, y)
r.case('breast cancer, two classes', X=X, y=y, classes=data['classes'], way='newton', params={'lambda': lam},
       expect={'proba': m.predict_proba(Z), 'weights': np.vstack([-m.coef_[0] / 2, m.coef_[0] / 2])}, near=1e-7)

# five rounds of gradient descent, written out in numpy
data = sets.load('iris')
X, y = data['X'], data['y']
mean, scale = scaled(X)
A, T, W = np.column_stack([(X - mean) / scale, np.ones(len(X))]), np.eye(3)[y.astype(int)], np.zeros((5, 3))
for _ in range(5):
    hold = 0.01 * W
    hold[-1] = 0
    W -= 0.7 * (A.T @ (soft(A @ W) - T) / len(X) + hold)
r.case('five rounds of descent', X=X, y=y, classes=data['classes'], way='descent', params={'lambda': 0.01, 'rate': 0.7, 'rounds': 5},
       expect={'proba': soft(A @ W), 'weights': W[:-1].T, 'b': W[-1], 'score.logLoss': log_loss(y, soft(A @ W))}, near=1e-10)

# batches end at the same lowest point, near enough
data = sets.load('penguins')
X, y = data['X'], data['y']
mean, scale = scaled(X)
m = LogisticRegression(C=1 / (0.01 * len(X)), tol=1e-10, max_iter=100000).fit((X - mean) / scale, y)
r.case('batches', X=X, y=y, classes=data['classes'], way='batch', params={'lambda': 0.01, 'rate': 0.2, 'rounds': 300},
       expect={'proba': m.predict_proba((X - mean) / scale)}, near=3e-3)
r.write()
