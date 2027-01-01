"""Reference values for linear regression: scikit-learn's LinearRegression on random rows, on columns that depend on each other, and on a data set of the site."""
import _ref
import numpy as np
from sklearn.linear_model import LinearRegression
import sets

ref, rng = _ref.Ref('linear-regression', 'scikit-learn'), np.random.default_rng(1)


def case(name, X, y, test=None, **more):
    m = LinearRegression().fit(X, y)
    ref.case(name, X=X, y=y, test=test, expect={'predict': m.predict(X if test is None else test), 'w': m.coef_, 'b': m.intercept_}, **more)


X = rng.normal(size=(60, 4))
y = 1.5 + X @ [2, -1, 0, 0.5] + rng.normal(scale=0.5, size=60)
case('four columns', X, y, rng.normal(size=(20, 4)), way='exact', near=1e-11)
case('four columns, downhill', X, y, way='descent', params={'rate': 0.5, 'rounds': 2000}, near=1e-9)
case('four columns, batches', X, y, way='batch', params={'rate': 0.05, 'rounds': 2000, 'size': 30}, near=2e-4)
case('columns of very different size', X * [1e-3, 1, 1e3, 1e5] + [0, 5, 0, 1e6], y, way='exact', near=1e-9)
line = sets.load('line')
case('the set Line with noise', np.reshape(line['X'], (-1, 1)), np.asarray(line['y']), way='exact', near=1e-11)
Z = X.copy()
Z[:, 3] = 2 * Z[:, 0]                                    # only the predictions are certain when columns repeat each other
m = LinearRegression().fit(Z, y)
ref.case('a column twice', X=Z, y=y, way='exact', expect={'predict': m.predict(Z)}, near=1e-11)
ref.write()
