"""Reference values for DBSCAN: scikit-learn's DBSCAN. The labels must be the same, number for number: both start a new group at the
first row that has none, and a border point that two groups reach goes to the first of them."""
import _ref
import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.neighbors import NearestNeighbors
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('dbscan', 'scikit-learn'), np.random.default_rng(6)


def case(name, X, eps, least, scale=False, ways=('grid', 'brute')):
    Z = StandardScaler().fit_transform(X) if scale else X
    m = DBSCAN(eps=eps, min_samples=least).fit(Z)
    for way in ways:
        ref.case(f'{name}, {way}', X=X, way=way, params={'eps': eps, 'least': least, 'scale': scale, 'pick': False}, near=0, expect={
            'predict': m.labels_, 'label': m.labels_[m.core_sample_indices_], 'score.noise': np.mean(m.labels_ < 0)})
    groups = m.labels_.max() + 1
    print(f'{name}: {groups} groups, {np.sum(m.labels_ < 0)} noise, {len(m.core_sample_indices_)} core')


table = lambda name, d: np.reshape(sets.load(name)['X'], (-1, d))
case('Two moons', table('moons', 2), 0.3, 5, scale=True)
case('Two moons, tight', table('moons', 2), 0.12, 4, ways=('grid',))
case('Two circles', table('circles', 2), 0.25, 5, scale=True, ways=('grid',))
case('Blobs of different density', table('blobs-density', 2), 0.45, 5, ways=('grid',))
case('iris, four columns', table('iris', 4), 0.6, 5, scale=True)
whole = rng.integers(0, 14, size=(250, 2)).astype(float)     # many distances are exactly eps
case('whole numbers, distances equal to eps', whole, 1.0, 5)
X = np.concatenate([rng.normal(size=(40, 6)) * 0.6 + 4 * rng.normal(size=6) for _ in range(5)] + [rng.uniform(-8, 8, size=(20, 6))])
case('five groups in six columns', X, 1.6, 6)
case('nobody has enough neighbours', X[:60], 0.05, 3, ways=('grid',))

# the curve of distances: with eps = the distance that holds 5 points, and a hair more, a row is a core point
X = table('moons', 2)
r = np.sort(NearestNeighbors(n_neighbors=5).fit(X).kneighbors(X)[0][:, -1])
share = lambda eps: float(np.mean(r <= eps))
for eps in (0.08, 0.12, 0.2):
    assert np.isclose(share(eps), len(DBSCAN(eps=eps, min_samples=5).fit(X).core_sample_indices_) / len(X))
ref.write()
