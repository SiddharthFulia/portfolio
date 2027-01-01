"""UMAP against the formulas of the paper, worked out a second time with scipy, scikit-learn and PyTorch.

The program umap-learn was not at hand. So the neighbours come from scikit-learn, each width from scipy's brentq, a and b from scipy's
curve_fit, the waves from scipy's eigh, the slope of the cross entropy from PyTorch, and the walk with drawn pairs is written out below.
"""
import _ref
import numpy as np
import sets
import torch
from _chance import training
from scipy.linalg import eigh
from scipy.optimize import brentq, curve_fit
from sklearn.manifold import trustworthiness
from sklearn.neighbors import NearestNeighbors


def graph(X, k):
    far, at = NearestNeighbors(n_neighbors=k).fit(X).kneighbors(X)
    far, at, n = far[:, 1:], at[:, 1:], len(X)
    W = np.zeros((n, n))
    for i in range(n):
        e = np.maximum(0, far[i] - far[i, 0])
        s = brentq(lambda t: np.exp(-e / np.exp(t)).sum() - np.log2(k), -20, 20, xtol=1e-15, rtol=1e-15)
        W[i, at[i]] = np.exp(-e / np.exp(s))
    return W + W.T - W * W.T


def curve(least):
    x = np.linspace(0, 3, 300)
    y = np.where(x <= least, 1, np.exp(-(x - least)))
    return curve_fit(lambda x, a, b: 1 / (1 + a * x ** (2 * b)), x, y, ftol=1e-15, xtol=1e-15, gtol=1e-15)[0]


def entropy(Y, W, a, b):
    i, j = np.triu_indices(len(W), 1)
    w = torch.tensor(W[i, j])
    s = ((Y[i] - Y[j]) ** 2).sum(1) + 1e-12
    v = 1 / (1 + a * s ** b)
    return -(w * torch.log(v) + (1 - w) * torch.log1p(-v)).sum()


def by_chance(n, seed):
    c = training(seed).fork('start')
    return np.array([10 * c.next() - 5 for _ in range(2 * n)]).reshape(n, 2)


def waves(W, seed):
    """Eigenvectors 2 and 3 of the normalised Laplacian, each 10 wide, with the same grain of chance as in model.js."""
    n, root, c = len(W), np.sqrt(W.sum(1)), training(seed).fork('start')
    V = eigh(np.eye(n) - W / np.outer(root, root))[1][:, 1:3]
    V = V * np.sign(V[np.abs(V).argmax(0), [0, 1]])
    for _ in range(n):
        c.normal()
    low, high = V.min(0), V.max(0)
    return (V - (low + high) / 2) * 10 / (high - low) + 1e-4 * np.array([c.normal() for _ in range(2 * n)]).reshape(2, n).T


def walk_all(Y, W, a, b, rounds, rate):
    speed, gain = np.zeros_like(Y), np.ones_like(Y)
    for t in range(rounds):
        y = torch.tensor(Y, requires_grad=True)
        entropy(y, W, a, b).backward()
        g = y.grad.numpy()
        gain = np.where(speed * g < 0, gain + 0.2, np.maximum(0.01, gain * 0.8))
        speed = 0.8 * speed - 0.03 * rate * (1 - t / rounds) * gain * np.clip(g, -4, 4)
        Y = Y + speed
    return Y


def walk_drawn(Y, W, a, b, rounds, rate, negatives, seed):
    Y, n, draw = Y.copy(), len(Y), training(seed).fork('draw')
    threads = [(i, j, W.max() / W[i, j]) for i in range(n) for j in range(n) if W[i, j] >= W.max() / rounds]
    after = [every for _, _, every in threads]
    for t in range(1, rounds + 1):
        step = rate * (1 - (t - 1) / rounds)
        for e, (i, j, every) in enumerate(threads):
            if after[e] > t + 1e-6:
                continue
            after[e] += every
            way = Y[i] - Y[j]
            s = way @ way
            g = step * np.clip(-2 * a * b * s ** (b - 1) / (1 + a * s ** b) * way, -4, 4)
            Y[i] += g
            Y[j] -= g
            for _ in range(negatives):
                o = draw.int(n)
                if o != i:
                    way = Y[i] - Y[o]
                    s = way @ way
                    Y[i] += step * np.clip(2 * b / ((0.001 + s) * (1 + a * s ** b)) * way, -4, 4)
    return Y


r = _ref.Ref('umap', 'scipy, scikit-learn and PyTorch')
X = sets.load('penguins')['X']
X = ((X - X.mean(0)) / X.std(0))[:150]
W, (a, b) = graph(X, 10), curve(0.1)
Y = walk_all(by_chance(len(X), 3), W, a, b, 50, 1.0)
r.case('all pairs, from places by chance', X=X, params=dict(neighbours=10, rounds=50, start='chance', scale=False), way='all', seed=3, near=1e-7,
       expect={'map': Y, 'a': a, 'b': b, 'score.entropy': float(entropy(torch.tensor(Y), W, a, b)) / len(X), 'score.trust': trustworthiness(X, Y, n_neighbors=10)})
S = sets.load('swiss-roll')['X']
S = ((S - S.mean(0)) / S.std(0))[:200]
W, (a, b) = graph(S, 15), curve(0.5)
Y = walk_all(waves(W, 1), W, a, b, 50, 0.5)
r.case('all pairs, from the waves of the graph', X=S, params=dict(least=0.5, rounds=50, rate=0.5, scale=False), way='all', near=1e-5, expect={'map': Y, 'a': a, 'b': b})
N = np.random.default_rng(5).normal(size=(60, 4))
W, (a, b) = graph(N, 8), curve(0.1)
Y = walk_drawn(by_chance(60, 2), W, a, b, 50, 0.1, 5, 2)        # short steps: with long ones the last digits of a and b grow into other places
r.case('drawn pairs, step by step', X=N, params=dict(neighbours=8, rounds=50, rate=0.1, start='chance', scale=False), way='sampled', seed=2, near=1e-6, expect={'map': Y, 'score.trust': trustworthiness(N, Y, n_neighbors=10)})
r.write()
