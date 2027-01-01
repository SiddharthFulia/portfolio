"""Support vector machine with kernels: LIBSVM, as scikit-learn brings it. Votes that are level are decided by the sum of the distances, in
scikit-learn that is break_ties=True. gamma in model.js is a multiple of scikit-learn's gamma='scale'."""
import _ref
import numpy as np
import sets
from sklearn.svm import SVC

ref = _ref.Ref('kernel-svm', 'scikit-learn')


def table(name, rows=None):
    d = sets.load(name)
    X, y = np.asarray(d['X'], float).reshape(len(d['y']), -1), np.asarray(d['y']).astype(int)
    pick = np.arange(len(y)) if rows is None else np.sort(np.random.default_rng(0).choice(len(y), rows, replace=False))
    return X[pick], y[pick], list(d['classes'])


def case(name, rows=None, way='second', near=1e-6, C=1, kernel='rbf', gamma=1, degree=3, coef0=1, scale=True):
    X, y, classes = table(name, rows)
    Z = (X - X.mean(0)) / np.where(X.std(0) > 0, X.std(0), 1) if scale else X
    m = SVC(C=C, kernel=kernel, gamma=gamma / (Z.shape[1] * Z.var()), degree=degree, coef0=coef0, tol=1e-10, shrinking=False, break_ties=len(classes) > 2).fit(Z, y)
    expect = {'predict': m.predict(Z), 'score.accuracy': m.score(Z, y)}
    if len(classes) == 2:                   # alpha times side of each support vector in the order of the rows, and b
        order = np.argsort(m.support_)
        expect |= {'pairs.0.coef': m.dual_coef_[0][order], 'pairs.0.b': m.intercept_[0], 'm': len(order)}
    else:                                   # a pair of classes is positive for the first one here, for the second one in model.js
        expect |= {f'pairs.{q}.b': -b for q, b in enumerate(m.intercept_)} | {'m': len(m.support_)}
    ref.case(f'{name}, {kernel}, C = {C}, {way}', X=X, y=y, classes=classes, way=way, params={'C': C, 'kernel': kernel, 'gamma': gamma, 'degree': degree, 'coef0': coef0, 'scale': scale, 'tol': 1e-9, 'steps': 1000000},
             expect=expect, near=near)


for way in ('second', 'first', 'random'):
    case('moons', way=way)
case('moons', C=100, gamma=4)
case('moons', C=0.1, scale=False)
case('moons', kernel='linear', rows=100)
case('circles', kernel='poly', degree=2, coef0=0)
case('xor', kernel='poly', degree=3, coef0=1)
case('moons', kernel='sigmoid', coef0=0, gamma=0.5)
case('penguins')
case('wine', C=10)
case('digits', rows=200, C=10)
ref.write()
