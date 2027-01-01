"""Reference values for k-means: the best of 20 starts of scikit-learn's KMeans, centres in any order."""
import _ref
import numpy as np
from sklearn.cluster import KMeans, MiniBatchKMeans
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('k-means', 'scikit-learn'), np.random.default_rng(2)


def case(name, X, k, way, scale=True, near=1e-9, **params):
    s = StandardScaler().fit(X) if scale else None
    Z = s.transform(X) if scale else X
    m = KMeans(k, n_init=20, random_state=0, tol=0, max_iter=1000).fit(Z)
    centres = s.inverse_transform(m.cluster_centers_) if scale else m.cluster_centers_
    ref.case(name, X=X, way=way, params={'k': k, 'scale': scale, 'starts': 20, **params}, expect={'predict': m.labels_, 'centres': centres, 'score.inertia': m.inertia_ / len(X)},
             same={'predict': 'labels', 'centres': 'rows', 'score.inertia': 'score'}, near=near)


blobs = np.reshape(sets.load('blobs')['X'], (-1, 2))
case('the set Three blobs, k-means++', blobs, 3, 'plusplus')
case('the set Three blobs, random start', blobs, 3, 'random')
case('the set Three blobs as it came', blobs, 3, 'plusplus', scale=False)
iris = np.reshape(sets.load('iris')['X'], (-1, 4))
case('iris, three groups', iris, 3, 'plusplus')
# five groups have many resting places: of 1,000 single starts 15 reach the best one. So the quality is compared, with the best of 500 starts
Z = StandardScaler().fit_transform(iris)
ref.case('iris, five groups', X=iris, way='plusplus', params={'k': 5, 'starts': 20}, expect={'score.inertia': KMeans(5, n_init=500, random_state=0, tol=0, max_iter=1000).fit(Z).inertia_ / len(Z)}, same='score', near=0.001)
X = np.concatenate([rng.normal(size=(50, 6)) + 6 * rng.normal(size=6) for _ in range(4)])
case('four groups in six columns', X, 4, 'plusplus')
# batches never stand still, so only the quality is compared, with scikit-learn's own batches
Z = StandardScaler().fit_transform(blobs)
m = MiniBatchKMeans(3, batch_size=64, n_init=1, max_iter=100, random_state=0).fit(Z)
ref.case('the set Three blobs, batches', X=blobs, way='mini', params={'k': 3, 'size': 64, 'rounds': 300}, expect={'score.inertia': m.inertia_ / len(Z)}, same='score', near=0.01)
ref.write()
