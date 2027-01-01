"""
Reference values for independent components: scikit-learn's FastICA, and for the likelihood scipy's BFGS, which looks for the same summit another way.
Order, sign and size of the signals are free. Both sides bring them into one form: width 1, the signal that adds most to the table first,
and the greatest entry of its mixing positive.
"""
import _ref
import warnings
import numpy as np
from scipy.optimize import minimize
from sklearn.decomposition import FastICA
from sklearn.preprocessing import StandardScaler
import sets

warnings.filterwarnings('ignore')
ref, rng = _ref.Ref('independent-components', 'scikit-learn and scipy'), np.random.default_rng(8)
NAMES = {'logcosh': 'logcosh', 'bump': 'exp', 'fourth': 'cube'}


def one_form(W, X, scale):
    """W (k x d) on centred rows -> unmixing, mixing and signals in the form of model.js."""
    mean, size = X.mean(0), X.std(0) if scale else np.ones(X.shape[1])
    Y = (X - mean) @ W.T
    W = W / Y.std(0)[:, None]
    Y = (X - mean) @ W.T
    A = np.linalg.lstsq(Y, X - mean, rcond=None)[0]        # the mixing by least squares: uphill the signals may keep a little in common
    share = ((A / size) ** 2).sum(1)
    order = np.argsort(-share)
    W, A = W[order], A[order]
    sign = np.sign(A[np.arange(len(A)), np.abs(A).argmax(1)])[:, None]
    return W * sign, A * sign, mean


def found(W, Z):
    """Which signal, counted by what it adds to the table, was found first."""
    return int(np.argsort(np.argsort(-(np.linalg.lstsq(Z @ W.T, Z, rcond=None)[0] ** 2).sum(1)))[0])


def case(name, X, way, k, contrast='logcosh', scale=True, near=1e-6, test=None, first=0, **params):
    """
    One by one, the second signal must stand at right angles to the first, so the answer depends on which one is found first, and that is chance.
    `first` names the one that model.js meets with its seed; scikit-learn is started anew until it meets the same.
    """
    Z = StandardScaler().fit_transform(X) if scale else X - X.mean(0)
    for start in range(50):
        m = FastICA(k, algorithm='parallel' if way == 'parallel' else 'deflation', fun=NAMES[contrast], whiten='unit-variance', whiten_solver='eigh', tol=1e-15, max_iter=2000, random_state=start).fit(Z)
        if way == 'parallel' or found(m.components_, Z) == first:
            break
    else:
        raise SystemExit(f'{name}: no start finds signal {first} first')
    put(name, X, m.components_ / (X.std(0) if scale else 1), way, scale, near, test, {'k': k, 'contrast': contrast, 'scale': scale, **params})


def put(name, X, W, way, scale, near, test, params):
    W, A, mean = one_form(W, X, scale)
    ref.case(name, X=X, test=test, way=way, near=near, same='exact', params=params, expect={'unmixing': W, 'mixing': A, 'space': ((X if test is None else test) - mean) @ W.T})


def summit(name, X, kinds, near=1e-5, **params):
    """Greatest likelihood with densities exp(-u^2/2 - kind * ln cosh u), searched by BFGS from several starts."""
    n, d = X.shape
    C = np.cov(X.T, bias=True)
    l, V = np.linalg.eigh(C)
    white = V.T / np.sqrt(l)[:, None]
    Z = (X - X.mean(0)) @ white.T
    size = {1: np.log(0.7412642740973169), -1: 0.5}

    def loss(w):
        W = w.reshape(d, d)
        U = Z @ W.T
        value = (U ** 2 / 2 + kinds * np.logaddexp(U, -U) - kinds * np.log(2)).mean(0).sum() + sum(size[int(k)] for k in kinds) - np.linalg.slogdet(W)[1]
        slope = (U + kinds * np.tanh(U)).T @ Z / n - np.linalg.inv(W).T
        return value, slope.ravel()

    best = min((minimize(loss, np.random.default_rng(s).normal(size=d * d), jac=True, method='BFGS', options={'gtol': 1e-12, 'maxiter': 5000}) for s in range(12)), key=lambda r: r.fun)
    put(name, X, best.x.reshape(d, d) @ white, 'natural', True, near, None, {'k': d, 'climbs': 2000, 'rate': 0.3, **params})


mixed = np.reshape(sets.load('mixed-signals', rows=200)['X'], (-1, 2))
n = 240
three = np.column_stack([rng.laplace(size=n), rng.uniform(-1, 1, n), np.sign(rng.normal(size=n)) * rng.exponential(size=n) ** 1.5])
three = three @ np.array([[1.0, 0.4, -0.3, 0.2], [0.5, -1.0, 0.6, 0.1], [0.2, 0.3, 1.0, -0.8]]) + [5, 0, -2, 1]
new = rng.normal(size=(10, 2))
for way, first in (('parallel', 0), ('single', 1)):
    case(f'two microphones, ln cosh, {way}', mixed, way, 2, test=new, first=first)
    case(f'two microphones, bell-shaped, {way}', mixed, way, 2, 'bump', first=first)
    case(f'two microphones, fourth power, {way}', mixed, way, 2, 'fourth', first=first)
case('three signals in four columns, together', three[:, :3], 'parallel', 3, rounds=500)
case('three signals, one by one', three[:, :3], 'single', 3, 'fourth', rounds=500)
case('three signals in four columns as they came', three, 'parallel', 3, scale=False, rounds=500)
summit('two microphones, uphill', mixed, np.array([-1, -1]))
U = np.column_stack([rng.laplace(size=300), rng.uniform(-1, 1, 300)]) @ np.array([[1.0, 0.7], [-0.4, 1.0]])
summit('one signal with long tails and a flat one, uphill, kinds 1 and -1', U, np.array([1, -1]))
ref.write()
