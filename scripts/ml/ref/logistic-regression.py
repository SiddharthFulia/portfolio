"""Reference values for logistic regression: scikit-learn's LogisticRegression with C = 1 / (n lambda), one model against the rest for three classes."""
import _ref
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.multiclass import OneVsRestClassifier
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('logistic-regression', 'scikit-learn'), np.random.default_rng(3)


def case(name, X, y, lam, test=None, scale=True, classes=('no', 'yes'), near=1e-8, **more):
    s = StandardScaler().fit(X) if scale else None
    at = (lambda A: s.transform(A)) if scale else (lambda A: A)
    m = LogisticRegression(C=1 / (len(y) * lam), solver='newton-cholesky', tol=1e-12, max_iter=1000)
    m = (m if len(classes) == 2 else OneVsRestClassifier(m)).fit(at(X), y)
    parts = [m] if len(classes) == 2 else m.estimators_
    T = X if test is None else test
    ref.case(name, X=X, y=y, test=test, classes=list(classes), near=near,
             expect={'predict': m.predict(at(T)), 'proba': m.predict_proba(at(T)), 'weights': [p.coef_[0] for p in parts], 'b': [p.intercept_[0] for p in parts]},
             params={'lambda': lam, 'scale': scale, **more.pop('params', {})}, **more)


X = rng.normal(size=(80, 3)) * [1, 5, 0.2] + [0, 10, 0]
y = (X @ [1.5, -0.3, 2] + 3 + rng.logistic(size=80) > 0).astype(int)
T = rng.normal(size=(25, 3)) * [1, 5, 0.2] + [0, 10, 0]
case('three columns, Newton', X, y, 0.01, T, way='newton')
case('three columns as they came, Newton', X, y, 0.01, T, scale=False, way='newton', near=1e-7)
case('three columns, descent', X, y, 0.01, T, way='descent', params={'rate': 2, 'rounds': 2000})
case('three columns, batches', X, y, 0.01, T, way='batch', params={'rate': 0.05, 'rounds': 2000, 'size': 40}, near=1e-3)
iris = sets.load('iris')
case('iris, three classes, Newton', np.reshape(iris['X'], (-1, 4)), np.asarray(iris['y']).astype(int), 0.001, classes=iris['classes'], way='newton', near=1e-7)
ref.write()
