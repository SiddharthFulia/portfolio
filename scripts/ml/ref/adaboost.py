"""Reference values for AdaBoost: scikit-learn's AdaBoostClassifier (SAMME) for whole votes. SAMME.R, where leaves vote with shares, is no longer in
scikit-learn, so that way is compared with a direct numpy version of algorithm 4 of Zhu, Zou, Rosset and Hastie on scikit-learn's own trees."""
import _ref
import numpy as np
from sklearn.ensemble import AdaBoostClassifier
from sklearn.tree import DecisionTreeClassifier
import sets

ref, rng = _ref.Ref('adaboost', 'scikit-learn'), np.random.default_rng(5)


def softmax(S):
    P = np.exp(S - S.max(axis=1, keepdims=True))
    return P / P.sum(axis=1, keepdims=True)


def case(name, X, y, classes, test=None, rounds=50, depth=1, rate=1.0, near=1e-9):
    m = AdaBoostClassifier(DecisionTreeClassifier(max_depth=depth), n_estimators=rounds, learning_rate=rate, random_state=0).fit(X, y)
    Q = X if test is None else test
    votes = sum(w * np.eye(len(classes))[t.predict(Q).astype(int)] for t, w in zip(m.estimators_, m.estimator_weights_))
    assert len(m.estimators_) == rounds and (votes.argmax(axis=1) == m.predict(Q)).all()
    # predict_proba of scikit-learn divides the votes by their sum, so it is never far from equal shares. The shares here are equation 15 of the paper with the votes as they are
    ref.case(name, X=X, y=y, classes=classes, test=test, way='votes', params={'rounds': rounds, 'depth': depth, 'rate': rate, 'hold': 0, 'best': False}, expect={'predict': m.predict(Q), 'proba': softmax(votes)}, near=near)


def shares(name, X, y, classes, test=None, rounds=30, depth=1, rate=1.0, near=1e-7):
    n, K, w = len(y), len(classes), np.full(len(y), 1 / len(y))
    Q, code = X if test is None else test, np.where(np.eye(K)[y.astype(int)] == 1, 1, -1 / (K - 1))
    S = np.zeros((len(Q), K))
    for _ in range(rounds):
        t = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(X, y, sample_weight=w)
        logs = np.log(np.maximum(t.predict_proba(X), 1 / (2 * n)))
        w = w * np.exp(-rate * (K - 1) / K * (code * logs).sum(axis=1))
        w /= w.sum()
        logs = np.log(np.maximum(t.predict_proba(Q), 1 / (2 * n)))
        S += rate * (logs - logs.mean(axis=1, keepdims=True))
    ref.case(name, X=X, y=y, classes=classes, test=test, way='shares', params={'rounds': rounds, 'depth': depth, 'rate': rate, 'hold': 0, 'best': False}, expect={'predict': S.argmax(axis=1), 'proba': softmax(S)}, near=near)


X = rng.normal(size=(200, 3))
two, three = (X[:, 0] ** 2 + X[:, 1] > 1).astype(float), np.digitize((X ** 2).sum(axis=1), [1.5, 3.5]).astype(float)
new = rng.normal(size=(80, 3))
case('two classes, stumps', X, two, ['no', 'yes'], new)
case('two classes, slower', X, two, ['no', 'yes'], new, rate=0.3, rounds=100)
case('three classes, stumps', X, three, ['in', 'mid', 'out'], new)
case('three classes, two questions', X, three, ['in', 'mid', 'out'], depth=2, rounds=20)
circles = sets.load('circles')
C, c = np.reshape(circles['X'], (-1, 2)), np.asarray(circles['y'])
case('the set Two rings', C, c, circles['classes'])
shares('two classes, shares', X, two, ['no', 'yes'], new)
shares('three classes, shares', X, three, ['in', 'mid', 'out'], new, rate=0.5)
ref.write()
