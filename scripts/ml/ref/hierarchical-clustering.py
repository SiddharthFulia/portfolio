"""Reference values for hierarchical clustering: heights, groups and the cophenetic correlation from scipy, the groups of Ward from scikit-learn too."""
import _ref
import numpy as np
import sets
from scipy.cluster.hierarchy import cophenet, fcluster, linkage
from scipy.spatial.distance import pdist
from sklearn.cluster import AgglomerativeClustering
from sklearn.preprocessing import StandardScaler

r = _ref.Ref('hierarchical-clustering', 'scipy and scikit-learn')
far = np.random.default_rng(4).normal(size=(40, 2))


def add(name, X, kind, k, way, scale=True, gap=False, test=None):
    Z = StandardScaler().fit_transform(X) if scale else X
    tree, d = linkage(Z, kind), pdist(Z)
    labels = fcluster(tree, k, 'maxclust') - 1.0
    assert len(set(labels)) == k
    skl = AgglomerativeClustering(n_clusters=k, linkage=kind).fit(Z).labels_
    assert all((skl[i] == skl[j]) == (labels[i] == labels[j]) for i in range(len(X)) for j in range(i))
    r.case(f'{name}, {kind}, {way}', X=X, params={'linkage': kind, 'k': 5 if gap else k, 'scale': scale, 'gap': gap}, way=way,
           expect={'predict': labels, 'heights': tree[-30:, 2], 'score.cophenetic': cophenet(tree, d)[0]},
           same={'predict': 'labels'}, near={'predict': 0, 'heights': 1e-12, 'score.cophenetic': 1e-10})


stretched, moons, iris = sets.load('blobs-stretched', rows=120)['X'], sets.load('moons', rows=150)['X'], sets.load('wine')['X']
for kind in ('ward', 'average', 'complete', 'single'):
    for way in ('table', 'chain'):
        add('stretched blobs', stretched, kind, 3, way)
    add('two moons', moons, kind, 2, 'chain', scale=False)
    add('wine, 13 columns', iris[::2], kind, 4, 'table')
add('longest gap', sets.load('blobs', rows=90)['X'], 'ward', 3, 'table', gap=True)
r.write()
