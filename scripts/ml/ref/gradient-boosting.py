"""Reference values for gradient boosting: scikit-learn's GradientBoostingRegressor and GradientBoostingClassifier with the criterion squared_error.
Chance only comes in with a part of the rows, so that way is compared by its quality."""
import _ref
import numpy as np
from sklearn.ensemble import GradientBoostingClassifier, GradientBoostingRegressor
import sets

ref, rng = _ref.Ref('gradient-boosting', 'scikit-learn'), np.random.default_rng(3)
NAMES = {'squares': 'squared_error', 'absolute': 'absolute_error', 'huber': 'huber'}


def case(name, X, y, test=None, classes=None, way='all', rounds=50, rate=0.1, depth=3, leaf=5, loss='squares', near=1e-9, **params):
    what = dict(n_estimators=rounds, learning_rate=rate, max_depth=depth, min_samples_leaf=leaf, criterion='squared_error', random_state=0)
    m = (GradientBoostingClassifier(**what) if classes else GradientBoostingRegressor(loss=NAMES[loss], alpha=0.9, **what)).fit(X, y)
    Q = X if test is None else test
    ref.case(name, X=X, y=y, classes=classes, test=test, way=way, params={'rounds': rounds, 'rate': rate, 'depth': depth, 'leaf': leaf, 'loss': loss, 'hold': 0, 'best': False, **params},
             expect={'predict': m.predict(Q), **({'proba': m.predict_proba(Q)} if classes else {})}, near=near)


X = np.round(rng.normal(size=(150, 3)), 3)
y = np.sin(2 * X[:, 0]) + X[:, 1] * X[:, 2] + rng.normal(scale=0.2, size=150)
new = np.round(rng.normal(size=(60, 3)), 3) + 0.0003     # never on a cut (those lie on halves of 0.001), because scikit-learn rounds X to 32 bits
case('three columns, squares', X, y, new)
# Two columns can cut off the same rows. scikit-learn then takes one of them by chance, so these cases are asked only for the rows of the training, where both say the same
case('three columns, squares, other settings', X, y, rounds=120, rate=0.3, depth=2, leaf=1)
case('three columns, Huber', X, y, loss='huber')
# signs have many equal gains: one column leaves nothing to chance
case('one column, absolute errors', X[:, :1], y, new[:, :1], loss='absolute')
case('one column, Huber', X[:, :1], y, new[:, :1], loss='huber', rounds=100, depth=2)
few = np.round(X)                                        # so few values that each has a bin of its own
case('whole numbers in bins', few, y, way='bins', bins=64)
two, three = (X[:, 0] ** 2 + X[:, 1] > 1).astype(float), np.digitize((X ** 2).sum(axis=1), [1.5, 3.5]).astype(float)
case('two classes', X, two, new, classes=['no', 'yes'])
case('three classes', X, three, new, classes=['in', 'mid', 'out'])
curve = sets.load('curve')
case('the set Curve', np.reshape(curve['X'], (-1, 1)), np.asarray(curve['y']))
# a part of the rows, drawn by chance: as good as scikit-learn with the same settings, mean of ten seeds
scores = [GradientBoostingRegressor(n_estimators=100, learning_rate=0.1, max_depth=3, min_samples_leaf=5, subsample=0.5, criterion='squared_error', random_state=s).fit(X, y).score(X, y) for s in range(10)]
ref.case('half of the rows for each tree', X=X, y=y, way='sample', params={'share': 0.5, 'hold': 0, 'best': False}, expect={'score.r2': float(np.mean(scores))}, same='score', near=0.01)
ref.write()
