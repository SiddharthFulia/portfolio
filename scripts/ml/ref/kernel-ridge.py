"""Reference values for kernel ridge regression: scikit-learn's KernelRidge on scaled columns and y minus its mean. The few centres, which
scikit-learn has in another form, are worked out with numpy from the formula itself."""
import _ref
import numpy as np
from sklearn.gaussian_process.kernels import RBF, Matern
from sklearn.kernel_ridge import KernelRidge
from sklearn.preprocessing import StandardScaler
import sets

ref, rng = _ref.Ref('kernel-ridge', 'scikit-learn'), np.random.default_rng(6)


def table(kernel, length, degree, d):
    if kernel == 'poly':
        return lambda A, B: (1 + A @ B.T / d) ** degree
    wide = length * np.sqrt(d)
    k = RBF(wide) if kernel == 'rbf' else Matern(wide, nu={'matern12': 0.5, 'matern32': 1.5, 'matern52': 2.5}[kernel])
    return lambda A, B: k(A, B)


def few(K, lam, y, m):
    """Centres one by one where the table is explained worst, then the smallest J with bumps on them only."""
    picked, left = [], np.diag(K).copy()
    for _ in range(m):
        picked.append(int(np.argmax(left)))
        C = K[:, picked]
        left = np.diag(K) - np.einsum('ij,ji->i', C, np.linalg.solve(K[np.ix_(picked, picked)], C.T))
        left[picked] = -1
    C = K[:, picked]
    R = np.vstack([C, np.sqrt(lam) * np.linalg.cholesky(K[np.ix_(picked, picked)]).T])
    return picked, np.linalg.lstsq(R, np.concatenate([y, np.zeros(m)]), rcond=None)[0]


def case(name, X, y, way, kernel='rbf', length=0.5, lam=0.3, degree=3, near=1e-9, **params):
    s = StandardScaler().fit(X)
    Z, d = s.transform(X), X.shape[1]
    q = X[rng.permutation(len(X))[:40]] + 0.3 * X.std(0) * rng.normal(size=(40, d))
    k, K, mean = table(kernel, length, degree, d), None, y.mean()
    K = k(Z, Z)
    if way == 'centres':
        picked, alpha = few(K, lam, y - mean, params['centres'])
        answer = mean + k(s.transform(q), Z[picked]) @ alpha
        expect = {'predict': answer, 'rows': X[picked]}
    else:
        m = KernelRidge(alpha=lam, kernel='precomputed').fit(K, y - mean)
        expect = {'predict': mean + m.predict(k(s.transform(q), Z)), 'alpha': m.dual_coef_}
    ref.case(name, X=X, y=y, test=q, way=way, params={'kernel': kernel, 'length': length, 'lambda': lam, 'degree': degree, **params}, expect=expect, near=near)


d = sets.load('curve')
x, y = np.reshape(d['X'], (-1, 1)), np.asarray(d['y'], float)
case('the set Curve, Gauss bell', x, y, 'solve')
case('the set Curve, Gauss bell, steps', x, y, 'descent', lam=1, rounds=3000, near=1e-6)
case('the set Curve, eight centres', x, y, 'centres', centres=8)
X = rng.normal(size=(120, 3))
y = np.sin(2 * X[:, 0]) * X[:, 1] + 0.1 * rng.normal(size=120)
for kernel in ('matern12', 'matern32', 'matern52'):
    case(f'three columns, {kernel}', X, y, 'solve', kernel=kernel, length=1, lam=0.05)
case('three columns, polynomial of degree 3', X, y, 'solve', kernel='poly', lam=1, near=1e-8)
case('three columns, 25 centres, Matérn 3/2', X, y, 'centres', kernel='matern32', length=1, centres=25)
case('three columns, steps, Matérn 1/2', X, y, 'descent', kernel='matern12', length=0.6, lam=2, rounds=3000, near=1e-6)
ref.write()
