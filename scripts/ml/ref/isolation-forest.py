"""Reference values for the isolation forest.

1. Trees of scikit-learn are handed over as they are: which rows they saw, which column and place each cut has. Counts, path lengths, scores, limit and
   answers then have to be the same to the last digits.
2. The own cuts are chance, so only their mean can be compared. In one column the mean path length follows exactly from a recursion over all cuts.
   Two columns and slanted cuts are compared with many trees of scikit-learn and of the few lines of numpy below. 300 trees leave a spread of about
   0.004 in a score, which is why `near` is 0.01 there.
"""
import functools
import _ref
import numpy as np
import sets
from sklearn.ensemble import IsolationForest
from sklearn.metrics import roc_auc_score

r = _ref.Ref('isolation-forest', 'scikit-learn')
STRAIGHT, SLANTED = 'straight', 'slanted'
exact = lambda X: np.round(np.asarray(X) * 64) / 64       # scikit-learn works with 32 bits, such values fit in them


def c(n):
    return 2 * (np.log(n - 1) + np.euler_gamma) - 2 * (n - 1) / n if n > 2 else float(n == 2)


def given(name, X, y, test, trees, size, share):
    """The same trees in both."""
    m = IsolationForest(n_estimators=trees, max_samples=size, contamination=share, random_state=3).fit(X)
    data = {'trees': [{'rows': rows, 'feature': np.where(e.tree_.feature < 0, -1, e.tree_.feature), 'threshold': np.where(e.tree_.feature < 0, 0, e.tree_.threshold)}
                      for e, rows in zip(m.estimators_, m.estimators_samples_)]}
    first = m.estimators_[0].tree_
    at = np.where(first.feature < 0, -first.n_node_samples, first.feature)
    expect = {'limit': -m.offset_, 'trees.0.at': at, 'predict': (m.predict(test) == -1) * 1.0}
    near = {'limit': 1e-12, 'trees.0.at': 0, 'predict': 0}
    if y is not None:
        expect['score.auc'] = roc_auc_score(y, -m.score_samples(X))
        near['score.auc'] = 1e-12
    r.case(f'{name}, {trees} trees of scikit-learn with {size} rows, share {share}', X=X, y=y, test=test, classes=['usual', 'stray'] if y is not None else None, data=data,
           params={'trees': trees, 'size': size, 'share': 0.05 if share == 'auto' else share, 'auto': share == 'auto'}, way=STRAIGHT, expect=expect, near=near)


strays, wine = sets.load('strays', rows=160), exact(sets.load('wine')['X'][::3])
S, kind = exact(strays['X']), np.asarray(strays['y'], dtype=float)
places = exact(np.random.default_rng(1).uniform(-6, 6, size=(60, 2)))
for share in (0.013, 0.05, 0.21, 0.5, 'auto'):
    given('strays', S, kind, places, 8, 64, share)
given('strays', S, kind, places, 5, 160, 0.1)
given('wine, 13 columns', wine, None, wine + 0.25, 8, 32, 0.07)
given('equal rows', np.repeat(exact(places[:6] / 4), 4, axis=0), None, places[:20] / 4, 6, 20, 0.15)
given('two rows', np.array([[0.0, 1.0], [2.0, 1.0]]), None, np.array([[0.5, 1.0], [3.0, 0.0]]), 3, 2, 'auto')


def one_column(x):
    """Mean path length of every row, exactly: the chance of a cut is the width of its gap."""
    x, deepest = np.sort(x), int(np.ceil(np.log2(len(x))))

    @functools.lru_cache(None)
    def inside(a, b, depth):
        if b - a == 1 or depth == deepest:
            return np.full(b - a, depth + c(b - a))
        out = np.zeros(b - a)
        for k in range(a + 1, b):
            out += (x[k] - x[k - 1]) / (x[b - 1] - x[a]) * np.concatenate([inside(a, k, depth + 1), inside(k, b, depth + 1)])
        return out
    return 2 ** (-inside(0, len(x), 0) / c(len(x)))


def slanted(X, trees, rng):
    """Cuts in a random direction through two columns, in numpy."""
    Z, n = (X - X.mean(0)) / X.std(0), len(X)
    deepest, total = int(np.ceil(np.log2(n))), np.zeros(n)

    def grow(rows, depth):
        if len(rows) == 1 or depth == deepest:
            total[rows] += depth + c(len(rows))
            return
        v = Z[rows] @ rng.normal(size=2)
        left = v <= rng.uniform(v.min(), v.max())
        grow(rows[left], depth + 1)
        grow(rows[~left], depth + 1)
    for _ in range(trees):
        grow(np.arange(n), 0)
    return 2 ** (-total / trees / c(n))


def chance(name, X, way, scores, shares=(0.1, 0.3, 0.5)):
    for share in shares:
        r.case(f'{name}, {way}, share {share}', X=X, params={'trees': 300, 'size': 1024, 'share': share}, way=way, expect={'limit': -np.percentile(-scores, 100 * share)}, near=0.01)


rng = np.random.default_rng(7)
line = np.round(np.concatenate([rng.normal(0, 1, 18), [5.5, -4.0]]), 3)
for way in (STRAIGHT, SLANTED):
    chance('one column, exact mean', line[:, None], way, one_column(line))
plane = S[:40]
chance('two columns, 20,000 trees of numpy', plane, SLANTED, slanted(plane, 20000, rng))
many = IsolationForest(n_estimators=4000, max_samples=40, random_state=0).fit(plane)
chance('two columns, 4,000 trees of scikit-learn', plane, STRAIGHT, -many.score_samples(plane))
auc = np.mean([roc_auc_score(kind, -IsolationForest(max_samples=128, random_state=s).fit(S).score_samples(S)) for s in range(20)])
for way in (STRAIGHT, SLANTED):
    r.case(f'strays sorted as well as by scikit-learn, {way}', X=S, y=kind, classes=['usual', 'stray'], params={'size': 128}, way=way, expect={'score.auc': auc}, same='score', near=0.005)
r.write()
