"""Reference values for principal component analysis: scikit-learn's PCA. It divides the variance by n - 1, model.js by n."""
import _ref
import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('pca', 'scikit-learn'), np.random.default_rng(4)


def case(name, X, k, way, scale=True, near=1e-9, test=None, rough=False, **params):
    n, s = len(X), StandardScaler().fit(X) if scale else None
    Z, T = (s.transform(X), None if test is None else s.transform(test)) if scale else (X, test)
    m = PCA(k, svd_solver='full').fit(Z)
    kept = float(m.explained_variance_ratio_.sum())
    if rough:                                              # row by row the directions never stand quite still, so only the quality is compared
        ref.case(name, X=X, way=way, params={'k': k, 'scale': scale, **params}, expect={'score.kept': kept}, same='score', near=near)
        return
    places = m.transform(Z if T is None else T)
    ref.case(name, X=X, test=test, way=way, params={'k': k, 'scale': scale, **params}, near=near, same={'space': 'sign'},
             expect={'components': m.components_, 'variance': m.explained_variance_ * (n - 1) / n, 'space': places, 'score.kept': kept,
                     'score.rebuild': float(((Z - m.inverse_transform(m.transform(Z))) ** 2).sum() / n)})


penguins = np.reshape(sets.load('penguins')['X'], (-1, 4))
wine = np.reshape(sets.load('wine')['X'], (-1, 13))
for way in ('eigen', 'svd'):
    case(f'the set Palmer penguins, {way}', penguins, 2, way)
    case(f'wine as it came, {way}', wine, 3, way, scale=False)
    case(f'eight rows with twelve columns, {way}', rng.normal(size=(8, 12)), 5, way, scale=False, test=rng.normal(size=(4, 12)))
case('the set Palmer penguins, power', penguins, 2, 'power', near=1e-9, steps=2000)
case('wine, power', wine, 3, 'power', near=1e-8, steps=2000)
case('the set Palmer penguins, all four directions, power', penguins, 4, 'power', near=1e-8, steps=2000)
case('the set Palmer penguins, row by row', penguins, 2, 'oja', rough=True, near=0.001)
case('wine, row by row', wine, 3, 'oja', rough=True, near=0.005)
ref.write()
