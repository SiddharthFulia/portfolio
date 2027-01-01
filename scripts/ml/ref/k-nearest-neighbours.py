"""Reference values for k nearest neighbours: scikit-learn's KNeighborsClassifier and KNeighborsRegressor behind a StandardScaler."""
import _ref
import numpy as np
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('k-nearest-neighbours', 'scikit-learn'), np.random.default_rng(4)
NAMES = {'euclid': 'euclidean', 'manhattan': 'manhattan', 'chebyshev': 'chebyshev', 'cosine': 'cosine'}


def case(name, X, y, k, way, test, classes=None, weights='equal', measure='euclid', scale=True, leaf=10):
    kind = KNeighborsClassifier if classes else KNeighborsRegressor
    m = kind(k, weights='uniform' if weights == 'equal' else 'distance', metric=NAMES[measure], algorithm='brute' if measure == 'cosine' else 'kd_tree')  # its brute force rounds small distances
    m = (make_pipeline(StandardScaler(), m) if scale else m).fit(X, y)
    expect = {'predict': m.predict(test)}
    if classes:
        expect['proba'] = m.predict_proba(test)
    ref.case(name, X=X, y=y, classes=classes, test=test, way=way, params={'k': k, 'weights': weights, 'measure': measure, 'scale': scale, 'leaf': leaf}, expect=expect, near=1e-9)


d = sets.load('moons')
X = np.reshape(d['X'], (-1, 2))
q = rng.uniform(X.min(0) - 0.5, X.max(0) + 0.5, size=(60, 2))
case('two moons, tree', X, d['y'], 5, 'tree', q, d['classes'])
case('two moons, every distance, nearer counts more', X, d['y'], 12, 'brute', q, d['classes'], weights='distance')
d = sets.load('wine')
X = np.reshape(d['X'], (-1, 13))
q = X[rng.permutation(len(X))[:50]] * rng.uniform(0.9, 1.1, size=(50, 13))
case('wine, along the streets, tree', X, d['y'], 7, 'tree', q, d['classes'], measure='manhattan', leaf=3)
case('wine, greatest difference, tree', X, d['y'], 7, 'tree', q, d['classes'], measure='chebyshev', leaf=3)
case('wine, angle, tree', X, d['y'], 9, 'tree', q, d['classes'], measure='cosine', weights='distance')
case('wine as it came', X, d['y'], 5, 'brute', q, d['classes'], scale=False)
X = rng.normal(size=(150, 4))
y = np.sin(2 * X[:, 0]) + X[:, 1] ** 2 + 0.1 * rng.normal(size=150)
q = rng.normal(size=(60, 4))
case('numbers, tree', X, y, 6, 'tree', q)
case('numbers, nearer counts more', X, y, 20, 'tree', np.vstack([q, X[:10]]), weights='distance')
case('numbers, every row is asked', X, y, 100, 'brute', q, measure='manhattan')
ref.write()
