"""Polynomial regression against scikit-learn (PolynomialFeatures with LinearRegression or Ridge) and numpy's own polynomials."""
import _ref  # noqa: I001  (first: it keeps numpy to two threads)
import numpy as np
import sets
from numpy.polynomial import chebyshev, legendre
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.preprocessing import PolynomialFeatures

r = _ref.Ref('polynomial-regression', 'scikit-learn and numpy')
rng = np.random.default_rng(3)


def terms(X, degree, of):
    """The products of one-column polynomials in the order of PolynomialFeatures. of(k, u) is the polynomial of degree k."""
    powers = PolynomialFeatures(degree).fit(X).powers_
    return np.column_stack([np.prod([of(k, X[:, j]) for j, k in enumerate(row)], axis=0) for row in powers])


def scaled(X, like):
    low, high = like.min(0), like.max(0)
    return (X - (low + high) / 2) / ((high - low) / 2)


# one column of the website's own set: every kind of term, and rows outside of the range too
c = sets.load('curve')
X, y, far = c['X'], c['y'], np.linspace(-0.5, 10.5, 23)[:, None]
for basis, way, degree, of, near in [
        ('chebyshev', 'qr', 12, lambda k, u: chebyshev.chebval(u, np.eye(k + 1)[k]), 1e-10),
        ('legendre', 'normal', 9, lambda k, u: legendre.legval(u, np.eye(k + 1)[k]), 1e-10),
        ('powers', 'qr', 8, lambda k, u: u ** k, 1e-10)]:
    A, B = terms(scaled(X, X), degree, of), terms(scaled(far, X), degree, of)
    w = np.linalg.lstsq(A, y, rcond=None)[0]
    r.case(f'{basis}, degree {degree}', X=X, y=y, test=far, params={'basis': basis, 'degree': degree}, way=way, expect={'predict': B @ w, 'w': w}, near=near)

# three columns with all products of them, in the order of scikit-learn
X = rng.uniform(-2, 3, size=(60, 3))
y = 1 + X[:, 0] - X[:, 1] ** 2 + 0.5 * X[:, 0] * X[:, 2] + rng.normal(scale=0.2, size=60)
new = rng.uniform(-2, 3, size=(20, 3))
table = PolynomialFeatures(3, include_bias=False).fit(X)
m = LinearRegression().fit(table.transform(X), y)
r.case('three columns, plain powers', X=X, y=y, test=new, params={'basis': 'raw', 'degree': 3}, way='qr',
       expect={'predict': m.predict(table.transform(new)), 'w': np.r_[m.intercept_, m.coef_]}, near=1e-9)

# the ridge part: scikit-learn's alpha is n times the strength here, and its constant term is free as well
for way, lam, near in [('qr', 0.01, 1e-9), ('normal', 0.01, 1e-9), ('descent', 0.2, 1e-7)]:
    of = (lambda k, u: u ** k) if way == 'qr' else (lambda k, u: chebyshev.chebval(u, np.eye(k + 1)[k]))
    A, B = terms(scaled(X, X), 2, of)[:, 1:], terms(scaled(new, X), 2, of)[:, 1:]
    m = Ridge(alpha=lam * len(X), tol=1e-14).fit(A, y)
    r.case(f'ridge part {lam}, {way}', X=X, y=y, test=new, params={'basis': 'powers' if way == 'qr' else 'chebyshev', 'degree': 2, 'hold': True, 'ridge': lam, 'rounds': 20000}, way=way,
           expect={'predict': m.predict(B), 'w': np.r_[m.intercept_, m.coef_]}, near=near)

# fewer rows than terms: the shortest of all curves through the points
X, y = np.array([[0.0], [1.0], [4.0], [5.0]]), np.array([1.0, 3.0, 2.0, 0.0])
A = chebyshev.chebvander(scaled(X, X)[:, 0], 8)
w = np.linalg.lstsq(A, y, rcond=None)[0]
r.case('four rows, nine terms', X=X, y=y, params={'basis': 'chebyshev', 'degree': 8}, way='qr', expect={'predict': A @ w, 'w': w}, near=1e-10)
r.write()
