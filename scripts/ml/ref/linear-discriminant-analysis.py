"""Linear and quadratic discriminant analysis: scikit-learn, and scipy for the mixture of both tables."""
import _ref
import numpy as np
import sets
from scipy.special import softmax
from scipy.stats import multivariate_normal
from sklearn.discriminant_analysis import LinearDiscriminantAnalysis as LDA, QuadraticDiscriminantAnalysis as QDA
from sklearn.preprocessing import StandardScaler


def load(name):
    d = sets.load(name)
    return dict(X=d['X'], y=d['y'], classes=d['classes'], columns=d['names'])


r = _ref.Ref('linear-discriminant-analysis', 'scikit-learn 1.8 and scipy')
iris, wine, birds = load('iris'), load('wine'), load('penguins')
scaled = lambda d: StandardScaler().fit_transform(d['X'])

m = LDA(solver='lsqr').fit(iris['X'], iris['y'])
r.case('iris, densities', **iris, way='densities', expect={'proba': m.predict_proba(iris['X']), 'predict': m.predict(iris['X'])}, near=1e-10)
m = LDA(solver='lsqr', shrinkage=0.3).fit(birds['X'], birds['y'])
r.case('penguins, shrinkage 0.3 on the raw columns', **birds, way='densities', params={'shrink': 0.3, 'scale': False}, expect={'proba': m.predict_proba(birds['X'])}, near=1e-9)
Z = scaled(wine)
m = LDA(solver='lsqr', shrinkage=0.3).fit(Z, wine['y'])
r.case('wine, shrinkage 0.3 on scaled columns', **wine, way='densities', params={'shrink': 0.3}, expect={'proba': m.predict_proba(Z)}, near=1e-9)
m = LDA(solver='lsqr', shrinkage='auto').fit(wine['X'], wine['y'])
r.case('wine, Ledoit and Wolf', **wine, way='densities', params={'auto': True}, expect={'proba': m.predict_proba(wine['X'])}, near=1e-9)

m = LDA(solver='eigen').fit(wine['X'], wine['y'])
r.case('wine, Fisher', **wine, way='fisher', expect={'proba': m.predict_proba(wine['X']), 'shares': m.explained_variance_ratio_[:2]}, near=1e-9)
# along one direction the spread inside the classes is 1, so the same model on the one column that is left gives the rule with one direction
one = LDA(solver='eigen', n_components=1).fit(iris['X'], iris['y']).transform(iris['X'])
r.case('iris, Fisher with one direction', **iris, way='fisher', params={'kept': '1'}, expect={'proba': LDA(solver='lsqr').fit(one, iris['y']).predict_proba(one)}, near=1e-9)
m = LDA(solver='eigen').fit(birds['X'], birds['y'])
r.case('penguins, step by step', **birds, way='ascent', params={'rate': 0.5, 'rounds': 400}, expect={'proba': m.predict_proba(birds['X']), 'shares': m.explained_variance_ratio_[:2]}, near=1e-7)

m = QDA(solver='eigen').fit(iris['X'], iris['y'])
r.case('iris, quadratic', **iris, way='quadratic', expect={'proba': m.predict_proba(iris['X'])}, near=1e-9)
m = QDA(solver='eigen', shrinkage='auto').fit(wine['X'], wine['y'])
r.case('wine, quadratic, Ledoit and Wolf', **wine, way='quadratic', params={'auto': True}, expect={'proba': m.predict_proba(wine['X'])}, near=1e-9)

lam, y = 0.4, birds['y']
S = [np.cov(birds['X'][y == c].T, bias=True) for c in range(3)]
pool = sum((y == c).mean() * S[c] for c in range(3))
logs = np.column_stack([np.log((y == c).mean()) + multivariate_normal(birds['X'][y == c].mean(0), (1 - lam) * S[c] + lam * pool).logpdf(birds['X']) for c in range(3)])
r.case('penguins, 40 % common table', **birds, way='quadratic', params={'common': lam}, expect={'proba': softmax(logs, axis=1)}, near=1e-8)
r.write()
