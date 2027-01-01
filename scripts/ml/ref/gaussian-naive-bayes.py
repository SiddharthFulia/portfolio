"""Reference values for Gaussian naive Bayes: scikit-learn's GaussianNB, all rows at once and in pieces (partial_fit), and scipy's normal density for
the variant with one spread for all classes, which scikit-learn does not have."""
import _ref
import numpy as np
from scipy.special import softmax
from scipy.stats import norm
from sklearn.naive_bayes import GaussianNB
import sets

ref, rng = _ref.Ref('gaussian-naive-bayes', 'scikit-learn and scipy'), np.random.default_rng(3)
WAYS = ('all', 'rows')


def case(name, X, y, classes, test=None, near=1e-12, ways=WAYS, smooth=1e-9, equal=False, pieces=0):
    k, T = len(classes), X if test is None else test
    m = GaussianNB(var_smoothing=smooth, priors=np.full(k, 1 / k) if equal else None)
    if pieces:                                                       # var_smoothing looks at the spread of one piece only, so take none of it here
        m.set_params(var_smoothing=0)
        for part in np.array_split(np.arange(len(X)), pieces):
            m.partial_fit(X[part], y[part], classes=np.arange(k))
    else:
        m.fit(X, y)
    for way in ways:
        ref.case(f'{name}, {way}', X=X, y=y, classes=classes, test=test, way=way, params={'smooth': 1e-12 if pieces else smooth, 'prior': 'equal' if equal else 'counted'},
                 expect={'predict': m.predict(T), 'proba': m.predict_proba(T), 'mean': m.theta_.ravel(), 'vari': m.var_.ravel(), 'prior': m.class_prior_}, near=near)


y = rng.integers(0, 3, 90)
X = rng.normal(size=(90, 4)) * np.array([[1, 2, 0.5, 1], [0.6, 1, 1, 2], [2, 1, 1, 0.3]])[y] + np.array([[0, 0, 0, 0], [2, 1, 0, 0], [0, -2, 1, 1]])[y]
fresh = rng.normal(size=(30, 4)) * 2
names = ['a', 'b', 'c']
case('three classes', X, y, names, fresh)
case('a share of the widest spread', X, y, names, fresh, smooth=0.05)
case('equal classes', X, y, names, fresh, equal=True)
case('columns of very different size', X * [1e-5, 1, 1e4, 1], y, names)
case('five pieces', X, y, names, fresh, pieces=5, near=1e-10)
for name in ('penguins', 'iris', 'wine'):
    d = sets.load(name)
    case(f'the set {name}', np.array(d['X'], dtype=float).reshape(len(d['y']), -1), np.array(d['y'], dtype=int), list(d['classes']), ways=WAYS if name == 'iris' else ('all',))

# one spread for all classes: the squared distances from the own mean, over all rows
mean = np.array([X[y == c].mean(0) for c in range(3)])
var = ((X - mean[y]) ** 2).mean(0) + 1e-9 * X.var(0).max()
prior = np.bincount(y) / len(y)
P = softmax(np.log(prior) + norm.logpdf(fresh[:, None, :], mean, np.sqrt(var)).sum(-1), axis=1)
for way in WAYS:
    ref.case(f'one spread for all classes, {way}', X=X, y=y, classes=names, test=fresh, way=way, params={'shared': True}, expect={'predict': P.argmax(1), 'proba': P, 'mean': mean.ravel()}, near=1e-12)
ref.write()
