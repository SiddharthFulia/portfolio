"""Reference values for the regression tree: scikit-learn's DecisionTreeRegressor, node by node.

scikit-learn looks at the columns in a random order, so when two columns separate a node equally well the seed decides. In one column two cuts can be
equally good too, often with the absolute error, and then rounding decides. Cases are only kept when all seeds and the turned data give one and the same tree.
Then there is one right answer. X is rounded to parts of 256, which fit into the 32 bits that scikit-learn uses inside.
"""
import _ref
import numpy as np
from sklearn.tree import DecisionTreeRegressor
import sets

NAMES = {'squared': 'squared_error', 'absolute': 'absolute_error'}
ref = _ref.Ref('regression-tree', 'scikit-learn')


def nodes(t):
    """The tree in the numbering of model.js: level by level, the two children of a node side by side."""
    order, place = [0], {0: 0}
    for k in order:
        if t.children_left[k] >= 0:
            for c in (t.children_left[k], t.children_right[k]):
                place[c] = len(order)
                order.append(c)
    inner = [t.children_left[k] >= 0 for k in order]
    return {'feature': [t.feature[k] if i else -1 for k, i in zip(order, inner)], 'cut': [t.threshold[k] if i else 0 for k, i in zip(order, inner)],
            'left': [place[t.children_left[k]] if i else -1 for k, i in zip(order, inner)], 'impurity': [t.impurity[k] for k in order], 'n': [t.n_node_samples[k] for k in order]}


def case(name, X, y, way, params, near=1e-9, **kw):
    y = np.asarray(y, dtype=float)
    X = np.round(np.asarray(X, dtype=float) * 256) / 256
    def fit(X, y, seed):
        return DecisionTreeRegressor(random_state=seed, criterion=NAMES[params.get('measure', 'squared')], min_samples_leaf=params.get('leaf', 1), **kw).fit(X, y)

    def told(m):
        return sorted((int(a), round(abs(b), 6), int(n)) for a, b, n in zip(m.tree_.feature, m.tree_.threshold, m.tree_.n_node_samples) if a >= 0)
    # the same data turned left to right, upside down, and a third as large: rounding then falls differently, and a tie shows itself
    m, price = fit(X, y, 0), kw.get('ccp_alpha', 0)
    others = [fit(X, y, s) for s in range(1, 20)] + [fit(-X, y, s) for s in range(20)] + [fit(X, -y, s) for s in range(20)]
    for by in (1 / 3, 0.7, 1.9):
        kw['ccp_alpha'] = price * (by if params.get('measure') == 'absolute' else by * by)
        others += [fit(sign * X, y * by, s) for s in range(10) for sign in (1, -1)]
    kw['ccp_alpha'] = price
    if any(told(o) != told(m) for o in others):        # ties: more rows in a leaf until there are none
        return case(name, X, y, way, {**params, 'leaf': params.get('leaf', 1) + 2}, near, **kw)
    rng = np.random.default_rng(3)
    test = X[rng.permutation(len(X))[:60]] + rng.normal(size=(60, X.shape[1])) * X.std(0) * 0.3
    expect = {'predict': m.predict(test), 'score.r2': m.score(X, y), 'score.leaves': m.get_n_leaves(), 'score.questions': m.get_depth()}
    if way != 'best':
        expect |= {f'tree.{k}': v for k, v in nodes(m.tree_).items()}
    print(name, m.get_n_leaves(), 'leaves, depth', m.get_depth(), params)
    ref.case(name, X=X, y=y, test=test, way=way, params=params, expect=expect, near={'tree.impurity': 1e-7, **{k: near for k in expect if k != 'tree.impurity'}})   # scikit-learn loses digits of the impurity when the mean is large


for measure in NAMES:
    d = sets.load('curve')
    case(f'curve, {measure}', d['X'], d['y'], 'level', {'measure': measure, 'depth': 4}, max_depth=4)
    case(f'curve, grown in full, {measure}', d['X'], d['y'], 'level', {'measure': measure, 'depth': 20}, max_depth=20)
    d = sets.load('line-outliers')
    case(f'line with outliers, {measure}', d['X'], d['y'], 'level', {'measure': measure, 'depth': 3}, max_depth=3)
    rng = np.random.default_rng(7)
    A = rng.normal(size=(260, 5))
    b = 1000 + np.sin(2 * A[:, 0]) + A[:, 1] * A[:, 2] + 0.3 * rng.normal(size=260)
    case(f'five columns far from zero, {measure}', A, b, 'level', {'measure': measure, 'depth': 20}, max_depth=20)
    case(f'best leaf first, {measure}', A, b, 'best', {'measure': measure, 'leaves': 25}, max_leaf_nodes=25)
    case(f'pruned with a price of 0.02, {measure}', A, b, 'prune', {'measure': measure, 'choose': 'fixed', 'alpha': 0.02, 'leaf': 3}, ccp_alpha=0.02)
ref.write()
