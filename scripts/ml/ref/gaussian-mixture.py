"""Reference values for the mixture of Gaussians: scikit-learn's GaussianMixture, run until nothing moves any more.

Both sides start from their own k-means. EM then goes to the same top, and there shares, centres, covariances and the
probabilities of every row are compared. scikit-learn's groups are put in order by their first column, as model.js does.
"""
import _ref
import warnings
import numpy as np
from sklearn.mixture import GaussianMixture
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('gaussian-mixture', 'scikit-learn'), np.random.default_rng(4)
SHAPES = {'full': 'full', 'diag': 'diag', 'round': 'spherical'}


def case(name, X, k, shape='full', way='kmeans', scale=False, near=1e-6, test=None, starts=3, only=None):
    s = StandardScaler().fit(X) if scale else None
    Z = s.transform(X) if scale else X
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')                  # it says that a tolerance of 0 is never reached, which is wanted
        best = GaussianMixture(k, covariance_type=SHAPES[shape], tol=1e-7, max_iter=1000, n_init=3, random_state=0).fit(Z)
        m = GaussianMixture(k, covariance_type=SHAPES[shape], tol=0, max_iter=400, weights_init=best.weights_, means_init=best.means_, precisions_init=best.precisions_).fit(Z)
    order = np.argsort(m.means_[:, 0])
    means = s.inverse_transform(m.means_) if scale else m.means_
    T = X if test is None else test
    U = s.transform(T) if scale else T
    units = np.log(s.scale_).sum() if scale else 0.0     # log densities in the units of the table
    place = np.argsort(order)
    expect = {
        'predict': place[m.predict(U)], 'proba': m.predict_proba(U)[:, order], 'shares': m.weights_[order], 'means': means[order],
        'covs': np.reshape(m.covariances_[order], (k, -1)), 'score.logLikelihood': m.score(Z) - units,
        'score.bic': m.bic(Z) + 2 * units * len(X), 'score.aic': m.aic(Z) + 2 * units * len(X)}
    ref.case(name, X=X, way=way, test=test, params={'k': k, 'shape': shape, 'scale': scale, 'tol': 1e-12, 'rounds': 1000, 'starts': starts}, near=near, expect={name: expect[name] for name in only or expect})


table = lambda name, d: np.reshape(sets.load(name)['X'], (-1, d))
blobs, long, dense, iris = table('blobs', 2), table('blobs-stretched', 2), table('blobs-density', 2), table('iris', 4)
case('Three blobs, any ellipse', blobs, 3)
case('Three blobs, random start', blobs, 3, way='random', only=['predict', 'means', 'covs'])
case('Stretched blobs, any ellipse', long, 3)
case('Stretched blobs, any ellipse, scaled', long, 3, scale=True, only=['predict', 'means', 'covs', 'score.logLikelihood', 'score.bic'])
# two groups where there are three: the likelihood is flat there, EM ends while the centres still creep by 1e-5
case('Stretched blobs, ellipses along the columns', long, 2, 'diag', near=3e-5, only=['means', 'shares'])
case('Stretched blobs, the same, its likelihood', long, 2, 'diag', near=1e-9, only=['score.logLikelihood', 'score.bic'])
case('Blobs of different density, ellipses along the columns', dense, 3, 'diag', near=3e-6)
case('Blobs of different density, circles', dense, 3, 'round')
case('Blobs of different density, circles, scaled', dense, 3, 'round', scale=True, only=['predict', 'means', 'covs', 'score.logLikelihood'])
case('iris, two groups, scaled', iris, 2, scale=True)
case('one group', blobs[:100], 1)
far = np.array([[0.0, 0.0], [40.0, -40.0], [1e6, 1e6]])
case('rows far outside', blobs, 3, test=far)
X = np.concatenate([rng.normal(size=(60, 5)) @ rng.normal(size=(5, 5)) + 5 * rng.normal(size=5) for _ in range(4)])
case('four groups in five columns', X, 4)
ref.write()
