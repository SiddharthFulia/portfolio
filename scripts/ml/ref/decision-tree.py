"""Reference values for the decision tree: scikit-learn's DecisionTreeClassifier, node by node.

scikit-learn looks at the columns in a random order, so when two columns separate a node equally well the seed decides. Cases are only kept when
40 seeds give one and the same tree: then there is one right answer. X is rounded to parts of 256, which fit into the 32 bits that scikit-learn uses inside.
"""
import _ref
import numpy as np
from sklearn.datasets import make_classification
from sklearn.tree import DecisionTreeClassifier
import sets

ref = _ref.Ref('decision-tree', 'scikit-learn')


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


def case(name, X, y, classes, way, params, near=1e-9, **kw):
    X = np.round(np.asarray(X, dtype=float) * 256) / 256
    trees = [DecisionTreeClassifier(random_state=s, criterion=params.get('measure', 'gini'), min_samples_leaf=params.get('leaf', 1), **kw).fit(X, y) for s in range(40)]
    told = {str([(a, round(b, 9)) for a, b in zip(nodes(m.tree_)['feature'], nodes(m.tree_)['cut'])]) for m in trees}
    if len(told) > 1:                                  # ties: ask for more rows in a leaf until there are none
        return case(name, X, y, classes, way, {**params, 'leaf': params.get('leaf', 1) + 2}, near, **kw)
    m, rng = trees[0], np.random.default_rng(3)
    test = X[rng.permutation(len(X))[:60]] + rng.normal(size=(60, X.shape[1])) * X.std(0) * 0.3
    expect = {'predict': m.predict(test), 'proba': m.predict_proba(test), 'score.accuracy': m.score(X, y), 'score.leaves': m.get_n_leaves(), 'score.questions': m.get_depth()}
    if way != 'best':
        expect |= {f'tree.{k}': v for k, v in nodes(m.tree_).items()}
    print(name, m.get_n_leaves(), 'leaves, depth', m.get_depth(), params)
    ref.case(name, X=X, y=np.asarray(y, dtype=float), classes=classes, test=test, way=way, params=params, expect=expect, near=near)


for name, leaf, deep in (('moons', 2, 5), ('spirals', 2, 20)):
    d = sets.load(name)
    X = np.reshape(d['X'], (-1, 2))
    case(f'{name}, Gini', X, d['y'], d['classes'], 'level', {'measure': 'gini', 'depth': deep, 'leaf': leaf}, max_depth=deep)
    case(f'{name}, entropy', X, d['y'], d['classes'], 'level', {'measure': 'entropy', 'depth': deep, 'leaf': leaf}, max_depth=deep)
d = sets.load('wine')
X = np.reshape(d['X'], (-1, 13))
case('wine, a few questions', X, d['y'], d['classes'], 'level', {'depth': 2, 'leaf': 5}, max_depth=2)
A, b = make_classification(300, 5, n_informative=4, n_redundant=0, n_classes=4, n_clusters_per_class=1, flip_y=0.1, random_state=1)
names = ['a', 'b', 'c', 'd']
case('four classes with noise, Gini', A, b, names, 'level', {'depth': 20, 'leaf': 3}, max_depth=20)
case('four classes with noise, entropy', A, b, names, 'level', {'measure': 'entropy', 'depth': 20, 'leaf': 3}, max_depth=20)
case('best leaf first, 12 leaves', A, b, names, 'best', {'leaves': 12, 'leaf': 1}, max_leaf_nodes=12)
case('best leaf first, entropy', A, b, names, 'best', {'measure': 'entropy', 'leaves': 9, 'leaf': 1}, max_leaf_nodes=9)
case('pruned with a price of 0.006', A, b, names, 'prune', {'choose': 'fixed', 'alpha': 0.006, 'leaf': 3}, ccp_alpha=0.006)
case('pruned with a price of 0.02, entropy', A, b, names, 'prune', {'measure': 'entropy', 'choose': 'fixed', 'alpha': 0.02, 'leaf': 3}, ccp_alpha=0.02)
ref.write()
