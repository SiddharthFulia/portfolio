"""Reference values for the random forest.

Bagging has chance only in the rows that are drawn. _chance draws the same rows here as model.js does, so each tree of scikit-learn can be grown on the same
sample and the mean answers can be compared number by number, and the out-of-bag error too. Random columns are drawn in another way inside scikit-learn:
there the quality is compared, as a mean over several forests.
"""
import _ref
import numpy as np
from _chance import training
from sklearn.ensemble import ExtraTreesClassifier, RandomForestClassifier, RandomForestRegressor
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
import sets

ref = _ref.Ref('random-forest', 'scikit-learn')


def told(m):
    return sorted((int(a), round(float(b), 9), int(n)) for a, b, n in zip(m.tree_.feature, m.tree_.threshold, m.tree_.n_node_samples) if a >= 0)


def bagging(name, X, y, classes, B, leaf, near=1e-9, **kw):
    X, y, n = np.round(np.asarray(X, dtype=float) * 256) / 256, np.asarray(y, dtype=float), len(X)
    rng = np.random.default_rng(5)
    test = X[rng.permutation(n)[:50]] + rng.normal(size=(50, X.shape[1])) * X.std(0) * 0.3
    K = len(classes) if classes else 1
    Tree, ask = (DecisionTreeClassifier, lambda m, A: full(m, A, K)) if classes else (DecisionTreeRegressor, lambda m, A: m.predict(A)[:, None])
    total, answer, seen, leaves = np.zeros((n, K)), np.zeros((50, K)), np.zeros(n), 0
    for b in range(1, B + 1):
        own = training(1).fork(f'tree {b}')
        w = np.bincount([own.int(n) for _ in range(n)], minlength=n)
        trees = [Tree(random_state=s, min_samples_leaf=leaf, **kw).fit(X[w > 0], y[w > 0], sample_weight=w[w > 0]) for s in range(12)]
        if any(told(t) != told(trees[0]) for t in trees):                  # two columns divide a node equally well: no single right answer
            return bagging(name, X, y, classes, B, leaf + 1, near, **kw)
        m = trees[0]
        out = w == 0
        total[out] += ask(m, X[out]); seen[out] += 1
        answer += ask(m, test) / B; leaves += m.get_n_leaves() / B
    got = seen > 0
    oob = (total[got].argmax(1) != y[got]).mean() if classes else ((total[got, 0] / seen[got] - y[got]) ** 2).mean()
    expect = {'score.oob': oob, 'score.leaves': leaves, 'predict': answer.argmax(1) if classes else answer[:, 0]}
    if classes:
        expect['proba'] = answer
    print(name, B, 'trees,', round(leaves, 2), 'leaves, out-of-bag error', round(float(oob), 4), 'rows in a leaf', leaf)
    ref.case(name, X=X, y=y, classes=classes, test=test, way='bagging', params={'trees': B, 'leaf': leaf, 'cuts': 'all', 'measure': kw.get('criterion', 'gini') if classes else 'gini'}, expect=expect, near=near)


def full(m, A, K):
    out = np.zeros((len(A), K))
    out[:, m.classes_.astype(int)] = m.predict_proba(A)
    return out


def quality(name, Forest, X, y, classes, way, slack, B=100, **kw):
    X, y = np.asarray(X, dtype=float), np.asarray(y, dtype=float)
    marks = []
    for s in range(8):
        m = Forest(n_estimators=B, oob_score=True, bootstrap=True, random_state=s, n_jobs=2, **kw).fit(X, y)
        marks.append(1 - m.oob_score_ if classes else ((m.oob_prediction_ - y) ** 2).mean())
    print(name, 'out-of-bag error', np.mean(marks).round(4), 'from', np.min(marks).round(4), 'to', np.max(marks).round(4))
    ref.case(name, X=X, y=y, classes=classes, way=way, params={'trees': B}, expect={'score.oob': float(np.mean(marks))}, near=slack, same='score')


rng = np.random.default_rng(7)
A = rng.normal(size=(180, 5))
bagging('bagging, numbers', A, 50 + np.sin(2 * A[:, 0]) + A[:, 1] * A[:, 2] + 0.3 * rng.normal(size=180), None, 25, 4)
C = (A[:, 0] + A[:, 1] ** 2 > 0.8).astype(int) + (A[:, 2] + 0.5 * rng.normal(size=180) > 0.9)
bagging('bagging, three classes', A, C, ['a', 'b', 'c'], 12, 6)
bagging('bagging, entropy', A, C, ['a', 'b', 'c'], 12, 6, criterion='entropy')
d = sets.load('penguins')
quality('penguins, forest', RandomForestClassifier, np.reshape(d['X'], (len(d['y']), -1)), d['y'], d['classes'], 'forest', 0.008, max_features='sqrt')
d = sets.load('moons')
quality('moons, random cuts', ExtraTreesClassifier, np.reshape(d['X'], (-1, 2)), d['y'], d['classes'], 'extra', 0.008, max_features='sqrt')
E = rng.normal(size=(300, 6))
quality('six columns, numbers', RandomForestRegressor, E, np.sin(2 * E[:, 0]) + E[:, 1] * E[:, 2] + 0.3 * rng.normal(size=300), None, 'forest', 0.05, max_features=2)
ref.write()
