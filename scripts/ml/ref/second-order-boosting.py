"""Reference values for boosting of second order: scikit-learn's HistGradientBoosting, which has the same gain G²/(H + λ) and the same leaves −G/(H + λ).
It works with bins only. With at most 255 different values in a column each value has its own bin, and then nothing is lost: that is how every way is compared."""
import _ref
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
import sets

ref, rng = _ref.Ref('second-order-boosting', 'scikit-learn'), np.random.default_rng(4)


def case(name, X, y, test=None, classes=None, way='exact', rounds=40, rate=0.3, depth=3, leaves=None, lam=1.0, near=1e-7, **params):
    kind = HistGradientBoostingClassifier if classes else HistGradientBoostingRegressor
    m = kind(max_iter=rounds, learning_rate=rate, max_depth=None if leaves else depth, max_leaf_nodes=leaves, min_samples_leaf=1, l2_regularization=lam, max_bins=255, early_stopping=False).fit(X, y)
    Q = X if test is None else test
    ref.case(name, X=X, y=y, classes=classes, test=test, way=way, expect={'predict': m.predict(Q), **({'proba': m.predict_proba(Q)} if classes else {})}, near=near,
             params={'rounds': rounds, 'rate': rate, 'depth': depth, 'leaves': leaves or 8, 'lambda': lam, 'gamma': 0, 'child': 0.001, 'share': 1, 'columns': 1, 'hold': 0, 'best': False, **params})


X = np.round(rng.normal(size=(200, 3)), 3)
y = np.sin(2 * X[:, 0]) + X[:, 1] * X[:, 2] + rng.normal(scale=0.2, size=200)
new = np.round(rng.normal(size=(60, 3)), 3)
two, three = (X[:, 0] ** 2 + X[:, 1] > 1).astype(float), np.digitize((X ** 2).sum(axis=1), [1.5, 3.5]).astype(float)
case('a number', X, y)
case('a number, λ = 10', X, y, lam=10.0, depth=2)          # asked for the rows of the training: two columns can cut off the same rows, and then new rows may differ
case('one column, new rows', X[:, :1], y, new[:, :1], lam=10.0)
case('two classes', X, two, classes=['no', 'yes'])
case('three classes', X, three, classes=['in', 'mid', 'out'])
case('three classes, λ = 0', X, three, classes=['in', 'mid', 'out'], lam=0.0, rounds=5)
few = np.round(X * 2)                                    # few values, so that the bins of both are the same
case('histograms, a number', few, y, way='bins', bins=255)
case('histograms, three classes', few, three, way='bins', classes=['in', 'mid', 'out'], bins=255)
case('best leaf first, a number', few, y, way='leafwise', leaves=7, bins=255)
case('best leaf first, two classes', few, two, way='leafwise', leaves=7, classes=['no', 'yes'], bins=255)
penguins = sets.load('penguins')
case('the set Palmer penguins', np.reshape(penguins['X'], (-1, 4))[::2], np.asarray(penguins['y'])[::2], classes=penguins['classes'], rounds=15)
ref.write()
