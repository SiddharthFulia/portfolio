"""Reference values for spectral clustering: groups of the random walk from scikit-learn, eigenvalues of all three Laplacians from scipy (dense, every one)."""
import _ref
import numpy as np
import sets
from scipy.linalg import eigh
from scipy.sparse.csgraph import laplacian
from sklearn.cluster import KMeans, SpectralClustering
from sklearn.metrics.pairwise import rbf_kernel
from sklearn.neighbors import kneighbors_graph
from sklearn.preprocessing import StandardScaler

r = _ref.Ref('spectral-clustering', 'scipy and scikit-learn')


# The settings below are ones where k-means has one clear best answer. With 8 neighbours on the moons (symmetric) two answers that differ in one row are
# equal to 1 part in 70,000, and it is chance which of them 20 starts find.
def add(name, X, k, way, neighbours=10, width=None, scale=True, gap=False):
    Z = StandardScaler().fit_transform(X) if scale else X
    if width:
        W = rbf_kernel(Z, gamma=0.5 / width ** 2)
    else:
        A = kneighbors_graph(Z, neighbours, include_self=False).toarray()
        W = (A + A.T) / 2
    np.fill_diagonal(W, 0)
    d = W.sum(axis=0)
    values, V = eigh(laplacian(W, normed=way != 'plain'))
    if gap:                                            # the eigenvalue that is the most times greater than the one before it
        k = max(range(2, 13), key=lambda i: 1 - max(values[i - 1], 0) / values[i] if values[i] > 1e-12 else 0)
    M = V[:, :k]
    if way == 'walk':
        M = M / np.sqrt(d)[:, None]
    if way == 'symmetric':
        M = M / np.linalg.norm(M, axis=1, keepdims=True)
    labels = KMeans(k, n_init=50, random_state=0, tol=0).fit(M).labels_
    if way == 'walk':
        how = dict(affinity='rbf', gamma=0.5 / width ** 2) if width else dict(affinity='nearest_neighbors', n_neighbors=neighbours + 1)
        skl = SpectralClustering(k, n_init=50, random_state=0, eigen_solver='arpack', **how).fit(Z).labels_
        assert all((skl[i] == skl[j]) == (labels[i] == labels[j]) for i in range(len(X)) for j in range(i)), name
    cut = sum(W[labels == g][:, labels != g].sum() / ((labels == g).sum() if way == 'plain' else d[labels == g].sum()) for g in range(k))
    size = max((12 if gap else k) + 1, 11)
    r.case(f'{name}, {way}', X=X, way=way, params={'k': 12 if gap else k, 'neighbours': neighbours, 'graph': 'all' if width else 'nearest', 'width': width or 0.3, 'scale': scale, 'gap': gap, 'starts': 20},
           expect={'predict': labels.astype(float), 'values': np.maximum(values[:size], 0), 'score.cut': cut}, same={'predict': 'labels'}, near={'predict': 0, 'values': 1e-10, 'score.cut': 1e-10})


moons, rings = sets.load('moons', rows=200)['X'], sets.load('circles', rows=200)['X']
blobs, wine = sets.load('blobs-stretched', rows=150)['X'], sets.load('wine')['X']
for way in ('walk', 'symmetric', 'plain'):
    add('two moons', moons, 2, way, neighbours=5)
    add('two rings', rings, 2, way, neighbours=7, scale=False)
    add('stretched blobs', blobs, 3, way)
    add('stretched blobs, all pairs', blobs, 3, way, width=0.25)
    add('wine, 13 columns', wine[::2], 3, way, neighbours=6)
add('eigenvalues choose', sets.load('blobs')['X'], None, 'walk', gap=True)
add('eigenvalues choose', blobs, None, 'symmetric', gap=True)
r.write()
