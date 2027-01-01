"""Linear support vector machine: LIBLINEAR, as scikit-learn brings it. LinearSVC(loss='hinge') makes the same price small as model.js:
1/2 (|w|^2 + b^2) + C * sum of the hinges. The b is punished because LIBLINEAR treats it as the weight of a column of ones."""
import _ref
import warnings
import numpy as np
import sets
from scipy.optimize import minimize_scalar
from sklearn.svm import LinearSVC

warnings.filterwarnings('ignore')           # LIBLINEAR says at tol = 1e-12 that it did not converge: proven() decides that here
ref = _ref.Ref('linear-svm', 'scikit-learn')
EXACT = {'tol': 1e-9, 'rounds': 2000}


def table(name, rows=None):
    d = sets.load(name)
    X, y = np.asarray(d['X'], float).reshape(len(d['y']), -1), np.asarray(d['y']).astype(int)
    pick = np.arange(len(y)) if rows is None else np.sort(np.random.default_rng(0).choice(len(y), rows, replace=False))
    return X[pick], y[pick], list(d['classes'])


def fitted(X, y, C, scale=True):
    """Weights for the columns as they came, and the model."""
    mean, width = (X.mean(0), X.std(0)) if scale else (np.zeros(X.shape[1]), np.ones(X.shape[1]))
    width = np.where(width > 0, width, 1)
    Z = (X - mean) / width
    for seed in range(20):                  # LIBLINEAR may stop with a wrong answer, it depends on the order of the rows: only a proven one counts
        m = LinearSVC(loss='hinge', C=C, tol=1e-12, max_iter=3_000_000, random_state=seed).fit(Z, y)
        if all(proven(Z, np.where(y == (1 if len(m.coef_) == 1 else c), 1.0, -1.0), C, np.append(m.coef_[c], m.intercept_[c])) for c in range(len(m.coef_))):
            w = m.coef_ / width
            return w, m.intercept_ - w @ mean, m.predict(Z)
    raise SystemExit('LIBLINEAR gave no answer that fulfils the conditions')


def proven(Z, s, C, theta):
    """Karush, Kuhn and Tucker: theta = sum of alpha s (x, 1), alpha = C where the margin is below 1, 0 where it is above, between them at 1."""
    A = np.column_stack([Z, np.ones(len(Z))]) * s[:, None]
    margin = A @ theta
    at, inside = np.abs(margin - 1) < 1e-7, margin <= 1 - 1e-7
    rest = theta - C * A[inside].sum(0)
    alpha = np.linalg.lstsq(A[at].T, rest, rcond=None)[0]
    return np.abs(A[at].T @ alpha - rest).max() < 1e-8 and alpha.min(initial=0) > -1e-8 and alpha.max(initial=0) < C + 1e-8


def sure(f, y):
    """The one number a of p = 1 / (1 + exp(-a f)), with the targets (n+1)/(n+2) and 1/(n+2)."""
    n = len(y)
    t = np.where(y == 1, n + 1, 1) / (n + 2)
    best = minimize_scalar(lambda a: np.sum(np.logaddexp(0, a * f) - t * a * f), bounds=(0, 50), method='bounded', options={'xatol': 1e-12})
    return best.x


for name, rows, C, scale in [('moons', None, 1, True), ('moons', None, 0.01, True), ('moons', None, 1, False), ('xor', 120, 0.1, True), ('penguins', None, 1, True), ('wine', None, 0.1, True), ('breast-cancer', 150, 0.05, True)]:
    X, y, classes = table(name, rows)
    w, b, said = fitted(X, y, C, scale)
    expect = {'w': w.ravel(), 'b': b, 'predict': said, 'score.accuracy': np.mean(said == y)}
    if name == 'moons':                     # many rows for each weight: then a comes from these rows, and can be worked out here too
        f = X @ w[0] + b[0]
        p = 1 / (1 + np.exp(-sure(f, y) * f))
        expect['proba'] = np.column_stack([1 - p, p])
    # a price proven to 1e-9 leaves weights free by sqrt(2 * 1e-9 * J): with raw columns, where some directions are flat, a little of that is seen
    ref.case(f'{name}, C = {C}{"" if scale else ", raw columns"}', X=X, y=y, classes=classes, way='dual', params={'C': C, 'scale': scale, **EXACT}, expect=expect, near=1e-6 if scale else 5e-6)

X, y, classes = table('moons')
w, b, said = fitted(X, y, 1)
for way in ('pegasos', 'subgradient'):       # both come nearer and nearer and never arrive: this is how far off they are after 2,000 rounds
    ref.case(f'moons, {way}', X=X, y=y, classes=classes, way=way, params={'C': 1, 'rounds': 2000}, expect={'w': w.ravel(), 'b': b, 'predict': said}, near=2e-3)
ref.write()
