"""Reference values for the lasso: scikit-learn's Lasso on columns and an answer of mean 0 and deviation 1, turned back into the units of the data.
Both take half the mean squared error plus λ times the sum of the sizes, so alpha is λ."""
import _ref
import numpy as np
from sklearn.linear_model import Lasso, LassoLars
import sets

ref, rng = _ref.Ref('lasso', 'scikit-learn'), np.random.default_rng(1)


def case(name, X, y, test=None, by=None, sure=True, **more):
    params = more.pop('params')
    mean, size = X.mean(0), X.std(0) if params.get('scale', True) else np.ones(X.shape[1])
    m = (by or Lasso(alpha=params['strength'], tol=1e-15, max_iter=1_000_000)).fit((X - mean) / size, (y - y.mean()) / y.std())
    w = m.coef_ * y.std() / size
    b = y.mean() - mean @ w
    expect = {'predict': b + (X if test is None else test) @ w, **({'w': w, 'b': b} if sure else {})}
    ref.case(name, X=X, y=y, test=test, params=params, expect=expect, **more)


X = rng.normal(size=(60, 4))
y = 1.5 + X @ [2, -1, 0, 0.5] + rng.normal(scale=0.5, size=60)
fresh = rng.normal(size=(20, 4))
for way in ('coordinate', 'ista', 'fista', 'path'):
    case(f'four columns, {way}', X, y, fresh, way=way, params={'strength': 0.1}, near=1e-7)
case('so strong that nothing is left', X, y, way='coordinate', params={'strength': 1}, near=1e-13)
case('a weak penalty', X, y, way='coordinate', params={'strength': 0.001}, near=1e-7)
case('the columns as they come', X * [1, 0.1, 3, 1], y, way='coordinate', params={'strength': 0.05, 'scale': False}, near=1e-7)
Z = X.copy()
Z[:, 3] = Z[:, 0]                                        # the weight can be shared in any way between the two, only the predictions are certain
case('a column twice', Z, y, way='coordinate', params={'strength': 0.05}, near=1e-7, sure=False)
few = rng.normal(size=(20, 40))
case('more columns than rows', few, few[:, :3] @ [3, -2, 1] + 0.1 * rng.normal(size=20), way='coordinate', params={'strength': 0.05, 'rounds': 5000}, near=1e-6)
flats = sets.load('flats')
F, rent = np.array(flats['X'], dtype=float).reshape(60, 12), np.array(flats['y'], dtype=float)
for way in ('coordinate', 'ista', 'fista', 'path'):
    case(f'the set Flats, {way}', F, rent, way=way, params={'strength': 0.05, 'rounds': 5000}, near=1e-6)
case('the set Flats against the corners of LARS', F, rent, way='coordinate', params={'strength': 0.05, 'rounds': 5000}, by=LassoLars(alpha=0.05, eps=1e-15), near=1e-6)
ref.write()
