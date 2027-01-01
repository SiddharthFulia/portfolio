"""Reference values for naive Bayes on words: scikit-learn's MultinomialNB and BernoulliNB on counted words."""
import _ref
import numpy as np
from sklearn.naive_bayes import BernoulliNB, MultinomialNB
import sets

ref, rng = _ref.Ref('text-naive-bayes', 'scikit-learn'), np.random.default_rng(5)


def case(name, X, y, classes, test=None, alpha=1.0, equal=False, near=1e-12):
    T = X if test is None else test
    for way, kind in (('multinomial', MultinomialNB), ('bernoulli', BernoulliNB)):
        m = kind(alpha=alpha, fit_prior=not equal).fit(X, y)
        ref.case(f'{name}, {way}', X=X, y=y, classes=classes, test=test, way=way, params={'alpha': alpha, 'prior': 'equal' if equal else 'counted'},
                 expect={'predict': m.predict(T), 'proba': m.predict_proba(T), 'chance': np.exp(m.feature_log_prob_).ravel(), 'prior': np.exp(m.class_log_prior_)}, near=near)


k, d = 3, 25
chance = rng.dirichlet(np.full(d, 0.4), k)
y = rng.integers(0, k, 80)
X = np.array([rng.multinomial(rng.integers(3, 14), chance[c]) for c in y])
fresh = np.array([rng.multinomial(rng.integers(0, 20), chance[c]) for c in rng.integers(0, k, 30)])
names = ['a', 'b', 'c']
case('three classes', X, y, names, fresh)
case('little smoothing', X, y, names, fresh, alpha=0.01)
case('much smoothing', X, y, names, fresh, alpha=30.0)
case('equal classes', X, y, names, fresh, equal=True)
case('weights instead of counts', X * 0.37, y, names, alpha=0.5)
m = sets.load('messages')
M = np.array(m['X'], dtype=int).reshape(len(m['y']), -1)
case('the set of messages, its 40 most frequent words', M[:, np.sort(np.argsort(-M.sum(0), kind='stable')[:40])], np.array(m['y'], dtype=int), list(m['classes']))
ref.write()
