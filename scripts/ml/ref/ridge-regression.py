"""Reference values for ridge regression: scikit-learn's Ridge on columns and an answer of mean 0 and deviation 1, turned back into the units of the data.
model.js takes the mean of the squared errors, scikit-learn the sum: its alpha is the number of rows times λ."""
import _ref
import numpy as np
from sklearn.linear_model import Ridge
import sets

ref, rng = _ref.Ref('ridge-regression', 'scikit-learn'), np.random.default_rng(1)


def solved(X, y, strength, scale=True):
    mean, size = X.mean(0), X.std(0) if scale else np.ones(X.shape[1])
    size = np.where(size > 0, size, 1)
    m = Ridge(alpha=len(X) * strength, solver='svd').fit((X - mean) / size, (y - y.mean()) / y.std())
    w = m.coef_ * y.std() / size
    return w, y.mean() - mean @ w


def case(name, X, y, test=None, **more):
    params = more.pop('params')
    w, b = solved(X, y, params['strength'], params.get('scale', True))
    ref.case(name, X=X, y=y, test=test, params=params, expect={'predict': b + (X if test is None else test) @ w, 'w': w, 'b': b}, **more)


X = rng.normal(size=(60, 4))
y = 1.5 + X @ [2, -1, 0, 0.5] + rng.normal(scale=0.5, size=60)
fresh = rng.normal(size=(20, 4))
for way, near in (('cholesky', 1e-13), ('svd', 1e-13), ('descent', 1e-7)):
    case(f'four columns, {way}', X, y, fresh, way=way, params={'strength': 0.1}, near=near)
case('a strong penalty', X, y, fresh, way='cholesky', params={'strength': 50}, near=1e-13)
case('the columns as they come', X * [1, 0.1, 3, 1], y, way='svd', params={'strength': 0.1, 'scale': False}, near=1e-13)
Z = X.copy()
Z[:, 3] = Z[:, 0]                                        # least squares has no single answer here, ridge has one: both get the same weight
case('a column twice', Z, y, way='cholesky', params={'strength': 0.01}, near=1e-12)
few = rng.normal(size=(12, 30))
case('more columns than rows', few, few @ rng.normal(size=30), way='cholesky', params={'strength': 0.05}, near=1e-12)
case('more columns than rows, by directions', few, few[:, 0] - few[:, 1], way='svd', params={'strength': 0.05}, near=1e-12)
flats = sets.load('flats')
for way in ('cholesky', 'svd'):
    case(f'the set Flats, {way}', np.array(flats['X'], dtype=float).reshape(60, 12), np.array(flats['y'], dtype=float), way=way, params={'strength': 0.1}, near=1e-12)

# the stopped way has no penalty: after k steps of length η the share 1 − (1 − ηs)^k of each direction is there. Worked out here from the SVD of the rows
S = (X - X.mean(0)) / X.std(0)
U, s, Vt = np.linalg.svd(S, full_matrices=False)
s, strength = s * s / len(S), 0.1
k = int(np.ceil(s[0] / strength / 0.5))
w = Vt.T @ ((1 - (1 - s / strength / k) ** k) / s * (Vt @ (S.T @ ((y - y.mean()) / y.std())) / len(S))) * y.std() / X.std(0)
ref.case('stopped at the time 1/λ', X=X, y=y, way='stopped', params={'strength': strength, 'length': 0.5}, expect={'w': w, 'b': y.mean() - X.mean(0) @ w}, near=1e-12)
ref.write()
