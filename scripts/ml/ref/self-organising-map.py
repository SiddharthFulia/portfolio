"""Self-organising map against scikit-learn where it has the same thing, else against the formulas of Kohonen written out with numpy.

scikit-learn has no such map. But a net whose neighbours feel nothing is k-means, so there both must end on the same centres.
"""
import _ref
import numpy as np
import sets
from _chance import training
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA


def net(w, h, hexagons):
    k = np.arange(w * h)
    r, c = k // w, k % w
    places = np.stack([c + 0.5 * (r % 2), r * np.sqrt(0.75)], 1) if hexagons else np.stack([c, r], 1).astype(float)
    return places, ((places[:, None] - places[None]) ** 2).sum(-1)


def flat(X, places, w, h):
    p = PCA(2, svd_solver='full').fit(X)
    dirs = p.components_ * np.sign(p.components_[np.arange(2), np.abs(p.components_).argmax(1)])[:, None]
    wide = np.sqrt(p.explained_variance_ * (len(X) - 1) / len(X))
    u = 2 * places / np.maximum(places.max(0), 1e-300) - 1
    u[:, np.array([w, h]) == 1] = 0
    u = u if w >= h else u[:, ::-1]
    return X.mean(0) + (u * wide) @ dirs


def batch(X, M, gap, rounds, first, last):
    for t in range(rounds):
        s = first * (last / first) ** (t / (rounds - 1))
        winner = ((X[:, None] - M[None]) ** 2).sum(-1).argmin(1)
        H = np.exp(-gap[winner] / (2 * s * s))              # rows x nodes
        M = H.T @ X / H.sum(0)[:, None]
    return M


def online(X, M, gap, rounds, first, last, rate, seed):
    M, n, t, draw = M.copy(), len(X), 0, training(seed).fork('draw')
    for _ in range(rounds):
        for i in draw.order(n):
            q = t / (rounds * n)
            s, a = first * (last / first) ** q, rate * (0.01 / rate) ** q
            c = ((X[i] - M) ** 2).sum(1).argmin()
            M += (a * np.exp(-gap[c] / (2 * s * s)))[:, None] * (X[i] - M)
            t += 1
    return M


def judge(X, M, places, touch):
    d2 = ((X[:, None] - M[None]) ** 2).sum(-1)
    two = np.argsort(d2, 1, kind='stable')[:, :2]
    apart = np.sqrt(((places[two[:, 0]] - places[two[:, 1]]) ** 2).sum(1)) > touch
    return d2.min(1).mean(), apart.mean(), places[two[:, 0]]


r = _ref.Ref('self-organising-map', 'numpy and scikit-learn')
X = sets.load('penguins')['X']
X = ((X - X.mean(0)) / X.std(0))[::2]
for name, w, h, hexagons, touch in (('honeycomb, all rows together', 7, 5, True, 1.01), ('squares, all rows together', 4, 6, False, 1.42)):
    places, gap = net(w, h, hexagons)
    M = batch(X, flat(X, places, w, h), gap, 12, 0.5 * max(w, h), 0.7)
    error, fold, space = judge(X, M, places, touch)
    r.case(name, X=X, params=dict(across=w, up=h, shape='hex' if hexagons else 'square', rounds=12, last=0.7, scale=False), way='batch', near=1e-10,
           expect={'nodes': M, 'space': space, 'score.inertia': error, 'score.fold': fold})
places, gap = net(6, 4, True)
M = online(X, flat(X, places, 6, 4), gap, 5, 3.0, 0.7, 0.5, 7)
error, fold, space = judge(X, M, places, 1.01)
r.case('honeycomb, row by row', X=X, params=dict(across=6, up=4, rounds=5, last=0.7, rate=0.5, scale=False), way='online', seed=7, near=1e-9,
       expect={'nodes': M, 'space': space, 'score.inertia': error, 'score.fold': fold})

B = sets.load('blobs')['X']
places, gap = net(2, 2, False)
k = KMeans(4, init=flat(B, places, 2, 2), n_init=1, max_iter=1000, tol=0, algorithm='lloyd').fit(B)
r.case('neighbours that feel nothing: k-means of scikit-learn', X=B, params=dict(across=2, up=2, shape='square', rounds=100, reach=0.05, last=0.1, scale=False), way='batch', near=1e-10,
       expect={'nodes': k.cluster_centers_, 'score.inertia': k.inertia_ / len(B)})
r.write()
