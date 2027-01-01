"""The perceptron against scikit-learn (two classes) and against the rule written out in numpy (more classes, and the pocket)."""
import _ref  # noqa: I001  (first: it keeps numpy to two threads)
import numpy as np
import sets
from sklearn.linear_model import Perceptron, SGDClassifier

r = _ref.Ref('perceptron', 'scikit-learn and numpy')


def scaled(X):
    scale = X.std(0)
    return (X - X.mean(0)) / np.where(scale > 0, scale, 1)


# scikit-learn has the same rule for two classes: a score of 0 is a mistake too, the step is 1, the fixed number moves like a weight
for name, rounds in [('moons', 20), ('moons', 3), ('breast-cancer', 10), ('xor', 7)]:
    data = sets.load(name)
    X, y = data['X'], data['y']
    if name == 'breast-cancer':
        X, y = X[:130], y[:130]
    Z, far = scaled(X), X[::5] * 1.1
    new = (far - X.mean(0)) / X.std(0)
    for way, m in [
            ('classic', Perceptron(shuffle=False, tol=None, max_iter=rounds)),
            ('averaged', SGDClassifier(loss='perceptron', learning_rate='constant', eta0=1, penalty=None, average=True, shuffle=False, tol=None, max_iter=rounds))]:
        if name == 'moons' and rounds == 3 and way == 'classic':
            continue
        m.fit(Z, y)
        r.case(f'{name}, {rounds} rounds, {way}', X=X, y=y, classes=data['classes'], test=far, way=way, params={'rounds': rounds, 'shuffle': False},
               expect={'predict': m.predict(new), 'weights': m.coef_, 'b': m.intercept_}, near=1e-10)


def walk(Z, y, k, rounds, way):
    """The rule for any number of classes, one row after the other, in the plainest form."""
    A = np.column_stack([Z, np.ones(len(Z))])
    W, total, seen = np.zeros((k, A.shape[1])), np.zeros((k, A.shape[1])), 0
    best, most, run, record, asked = W.copy(), 0, 0, 0, False

    def right(W):
        S = A @ W.T
        own = S[np.arange(len(y)), y].copy()
        S[np.arange(len(y)), y] = -np.inf
        return int((own > S.max(1)).sum())
    for _ in range(rounds):
        before = W.copy()
        for x, t in zip(A, y):
            s = W @ x
            other = s.copy()
            other[t] = -np.inf
            c = int(other.argmax())
            if s[t] <= s[c]:
                W[t] += x
                W[c] -= x
                run, asked = 0, False
            else:
                run += 1
                if run > record:
                    record = run
                    if not asked:
                        asked = True
                        if right(W) > most:
                            best, most = W.copy(), right(W)
            total += W
            seen += 1
        if right(W) > most:
            best, most = W.copy(), right(W)
        if (W == before).all():
            break
    return {'classic': W, 'averaged': total / seen, 'pocket': best}[way]


for name, rounds, way in [('iris', 15, 'classic'), ('iris', 15, 'averaged'), ('iris', 15, 'pocket'), ('moons', 12, 'pocket'), ('penguins', 20, 'classic')]:
    data = sets.load(name)
    X, y, k = data['X'], data['y'].astype(int), len(data['classes'])
    Z = scaled(X)
    W = walk(Z, y, k, rounds, way)
    rows = W[1:] if k == 2 else W
    r.case(f'{name}, {rounds} rounds, {way}, by hand', X=X, y=y, classes=data['classes'], way=way, params={'rounds': rounds, 'shuffle': False},
           expect={'predict': (Z @ W[:, :-1].T + W[:, -1]).argmax(1), 'weights': rows[:, :-1], 'b': rows[:, -1]}, near=1e-10)
r.write()
