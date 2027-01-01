"""Reference values for mean shift. The flat window is scikit-learn's MeanShift (with and without bin_seeding). scikit-learn has no Gaussian
window, so that one is compared with the peaks that scipy's minimiser finds for the same density, from every row after a walk in half steps."""
import _ref
import numpy as np
from scipy.optimize import minimize
from sklearn.cluster import MeanShift
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('mean-shift', 'scikit-learn'), np.random.default_rng(7)


def flat(name, X, h, bins=False, scale=False, rounds=300):
    s = StandardScaler().fit(X) if scale else None
    Z = s.transform(X) if scale else X
    m = MeanShift(bandwidth=h, bin_seeding=bins, max_iter=rounds).fit(Z)
    centres = s.inverse_transform(m.cluster_centers_) if scale else m.cluster_centers_
    ref.case(f'{name}, {"few starts" if bins else "every row"}', X=X, way='bins' if bins else 'flat', params={'pick': False, 'h': h, 'scale': scale, 'rounds': rounds},
             near=1e-9, same={'predict': 'labels'}, expect={'predict': m.labels_, 'centres': centres})
    print(name, bins, len(centres), 'groups')


def bell(name, X, h, near=2e-3):
    """Peaks of the density with a bell on every row, of the same width in every direction, the highest first."""
    n, d = X.shape
    def up(x):
        v = X - x; r = (v * v).sum(1) / (2 * h * h); w = np.exp(-(r - r.min()))
        return -(np.log(w.sum()) - r.min()), -(w @ v) / w.sum() / h ** 2
    ends, label = [], []
    for x in X:
        # small steps of the flow itself, so that nobody jumps over a valley, then scipy for the last digits
        for _ in range(4000):
            g = up(x)[1]; x = x - 0.5 * h * h * g
            if np.linalg.norm(g) * h < 1e-9: break
        e = minimize(up, x, jac=True, method='BFGS', options={'gtol': 1e-10}).x
        hit = [i for i, p in enumerate(ends) if np.linalg.norm(p - e) < 1e-3 * h]
        if not hit: ends.append(e); hit = [len(ends) - 1]
        label.append(hit[0])
    high = [-up(p)[0] for p in ends]
    order = np.argsort(-np.array(high)); place = np.argsort(order)
    ref.case(f'{name}, Gaussian window', X=X, way='gauss', params={'pick': False, 'h': h, 'scale': False, 'rounds': 1000},
             near=near, expect={'predict': place[label], 'centres': np.array(ends)[order]})
    print(name, 'bells', len(ends), 'peaks')


table = lambda name, d: np.reshape(sets.load(name)['X'], (-1, d))
blobs, long, dense, moons, iris = table('blobs', 2), table('blobs-stretched', 2), table('blobs-density', 2), table('moons', 2), table('iris', 4)
flat('Three blobs', blobs, 1.5)
flat('Three blobs', blobs, 1.5, bins=True)
flat('Three blobs, scaled', blobs, 0.6, scale=True)
flat('Stretched blobs', long, 2.0, bins=True)
flat('Blobs of different density', dense, 1.2)
flat('Two moons', moons, 0.5)
flat('iris', iris, 0.9)
flat('iris, scaled', iris, 1.2, bins=True, scale=True)
X = np.concatenate([rng.normal(size=(30, 5)) * 0.5 + 4 * rng.normal(size=5) for _ in range(4)])
flat('four groups in five columns', X, 2.0)
bell('Three blobs', blobs[:120], 0.8)
bell('Blobs of different density', dense[:120], 0.7)
bell('iris', iris, 0.5)
bell('one column', np.sort(iris[:, 2])[:, None], 0.35)
ref.write()
