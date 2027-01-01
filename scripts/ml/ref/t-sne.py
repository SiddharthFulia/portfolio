"""t-SNE against scikit-learn: its own gradient, its own descent and its trustworthiness, with the schedule of model.js.

The widths come from scipy's brentq and not from scikit-learn's search, which stops at an error of 1e-5 and works with 32 bits.
"""
import _ref
import numpy as np
import sets
from scipy.optimize import brentq
from scipy.spatial.distance import pdist, squareform
from sklearn.decomposition import PCA
from sklearn.manifold import TSNE, _t_sne, trustworthiness


def shares(X, u):
    """p_ij of all pairs i < j, in the order of scipy's pdist."""
    D, n = squareform(pdist(X, 'sqeuclidean')), len(X)
    P = np.zeros((n, n))
    for i in range(n):
        d = np.delete(D[i], i)
        d = d - d.min()

        def row(t):
            p = np.exp(-np.exp(t) * d)
            return p / p.sum()

        def off(t):
            p = row(t)
            return -np.sum(p * np.log(np.maximum(p, 1e-300))) - np.log(u)
        P[i, np.arange(n) != i] = row(brentq(off, -30, 30, xtol=1e-14, rtol=1e-15, maxiter=500))
    return squareform((P + P.T) / (2 * n), checks=False)


def walk(X, u, rounds, squeeze=12.0, rate=1.0):
    n = len(X)
    P, Y = shares(X, u), PCA(2, svd_solver='full').fit_transform(X)
    Y = Y / Y[:, 0].std() * 1e-4
    first = int(np.floor(rounds / 4 + 0.5))
    go = dict(it=0, n_iter_check=10 ** 6, min_grad_norm=0, args=None)
    for strong, steps, momentum in ((squeeze, first, 0.5), (1.0, rounds - first, 0.8)):
        go['args'] = [P * strong, 1, n, 2]
        y, _, _ = _t_sne._gradient_descent(_t_sne._kl_divergence, Y.ravel(), max_iter=steps, momentum=momentum, learning_rate=rate * n / (4 * strong), **go)
        Y = y.reshape(n, 2)
    return Y, _t_sne._kl_divergence(Y.ravel(), P, 1, n, 2)[0]


r = _ref.Ref('t-sne', 'scikit-learn')
X = sets.load('penguins')['X']
X = ((X - X.mean(0)) / X.std(0))[::3]
Y, kl = walk(X, 20, 60)
r.case('60 rounds on penguins, place by place', X=X, params={'perplexity': 20, 'rounds': 60, 'scale': False}, way='exact', near=1e-7,
       expect={'map': Y, 'score.kl': kl, 'score.trust': trustworthiness(X, Y, n_neighbors=10)})
X = np.random.default_rng(3).normal(size=(40, 3))
Y, kl = walk(X, 8, 50, squeeze=4.0, rate=0.5)
r.case('50 rounds on 40 rows of noise', X=X, params={'perplexity': 8, 'rounds': 50, 'squeeze': 4, 'rate': 0.5, 'scale': False}, way='exact', near=1e-7,
       expect={'map': Y, 'space': Y, 'score.kl': kl})

# whole runs: not worse than scikit-learn with its usual settings (1,000 rounds)
D = sets.load('digits')['X'][:600]
m = TSNE(2, perplexity=30, init='pca', learning_rate='auto', random_state=0).fit(D)
print('600 digits, scikit-learn: kl', m.kl_divergence_, 'rate', m.learning_rate_, 'trust', trustworthiness(D, m.embedding_, n_neighbors=10))
r.case('600 digits, 400 rounds', X=D, params={'scale': False}, way='tree', same='score', near={'score.trust': 0.003, 'score.near': 0.02}, expect={'score.trust': trustworthiness(D, m.embedding_, n_neighbors=10)})
r.write()
