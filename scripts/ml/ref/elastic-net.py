"""Reference values for the elastic net: scikit-learn's ElasticNet on columns and an answer of mean 0 and deviation 1, turned back into the units of the data.
Both take half the mean squared error plus λ·(α·Σ|w| + (1 − α)/2·Σw²): alpha there is λ here, l1_ratio is the mix α."""
import _ref
import numpy as np
from sklearn.linear_model import ElasticNet, Ridge
import sets

ref, rng = _ref.Ref('elastic-net', 'scikit-learn'), np.random.default_rng(1)


def case(name, X, y, test=None, by=None, **more):
    params = more.pop('params')
    mean, size = X.mean(0), X.std(0) if params.get('scale', True) else np.ones(X.shape[1])
    m = (by or ElasticNet(alpha=params['strength'], l1_ratio=params['mix'], tol=1e-15, max_iter=1_000_000)).fit((X - mean) / size, (y - y.mean()) / y.std())
    w = m.coef_ * y.std() / size
    b = y.mean() - mean @ w
    ref.case(name, X=X, y=y, test=test, params=params, expect={'predict': b + (X if test is None else test) @ w, 'w': w, 'b': b}, **more)


X = rng.normal(size=(60, 4))
y = 1.5 + X @ [2, -1, 0, 0.5] + rng.normal(scale=0.5, size=60)
fresh = rng.normal(size=(20, 4))
for way in ('coordinate', 'ista', 'fista', 'path'):
    case(f'four columns, {way}', X, y, fresh, way=way, params={'strength': 0.1, 'mix': 0.5}, near=1e-7)
case('mix 1 is the lasso', X, y, way='coordinate', params={'strength': 0.1, 'mix': 1}, near=1e-7)
case('mix 0 is ridge', X, y, way='coordinate', params={'strength': 0.1, 'mix': 0}, by=Ridge(alpha=len(X) * 0.1, solver='svd'), near=1e-7)
case('the columns as they come', X * [1, 0.1, 3, 1], y, way='fista', params={'strength': 0.05, 'mix': 0.3, 'scale': False}, near=1e-6)
Z = X.copy()
Z[:, 3] = Z[:, 0]                                        # the squares settle it: both get the same weight
case('a column twice', Z, y, way='coordinate', params={'strength': 0.05, 'mix': 0.5}, near=1e-6)
few = rng.normal(size=(20, 40))
case('more columns than rows', few, few[:, :3] @ [3, -2, 1] + 0.1 * rng.normal(size=20), way='coordinate', params={'strength': 0.05, 'mix': 0.7, 'rounds': 5000}, near=1e-6)
flats = sets.load('flats')
F, rent = np.array(flats['X'], dtype=float).reshape(60, 12), np.array(flats['y'], dtype=float)
for way in ('coordinate', 'ista', 'fista', 'path'):
    case(f'the set Flats, {way}', F, rent, way=way, params={'strength': 0.1, 'mix': 0.5, 'rounds': 5000}, near=1e-6)
ref.write()
