"""Reference values for the lesson on regularisation: scikit-learn trains the same columns on the same samples."""
import _ref
import numpy as np
from numpy.polynomial.legendre import legvander
from sklearn.linear_model import Lasso, LinearRegression, Ridge

ref, rng = _ref.Ref('regularisation', 'scikit-learn'), np.random.default_rng(3)
SHAPES = {'wave': lambda x: np.sin(1.5 * np.pi * x), 'step': lambda x: np.tanh(6 * x), 'bump': lambda x: 1.6 / (1 + 12 * x * x) - 0.6}


def places(m):
    return -1 + (2 * np.arange(m) + 1) / m


def columns(x, p):
    return legvander(x, p)[:, 1:] * np.sqrt(2 * np.arange(1, p + 1) + 1)


grid = places(100)


def measured(way, model, shape='wave', p=12, n=20, sigma=0.4, samples=12, tries=9):
    """The same samples in both: bias², variance and the error on the rows trained on, for each strength."""
    f, x = SHAPES[shape], places(n)
    Y = f(x) + sigma * rng.normal(size=(samples, n))
    bias, variance, train = [], [], []
    for lam in 10 ** np.linspace(-4, 0 if way == 'l1' else 0.5, tries):
        fits = [model(lam, n).fit(columns(x, p), y) for y in Y]
        curves = np.array([m.predict(columns(grid, p)) for m in fits])
        bias.append(np.mean((curves.mean(0) - f(grid)) ** 2))
        variance.append(np.mean(curves.var(0)))
        train.append(np.mean([(m.predict(columns(x, p)) - y) ** 2 for m, y in zip(fits, Y)]))
    return dict(way=way, data={'Y': Y}, params={'shape': shape, 'top': p, 'rows': n, 'noise': sigma, 'samples': samples, 'tries': tries},
                expect={'bias': bias, 'variance': variance, 'train': train})


def exact(strengths, hat, shape, n, sigma):
    """bias² + variance without any sample: a linear fit is a matrix, and the model shows it when it is trained on the columns of the identity."""
    f, out = SHAPES[shape], []
    for v in strengths:
        H = hat(v)
        out.append(np.mean((H @ f(places(n)) - f(grid)) ** 2) + sigma ** 2 * np.mean((H ** 2).sum(1)))
    return out


ridge = lambda lam, n: Ridge(alpha=n * lam, solver='svd')
# scikit-learn stops its descent by the gap of the dual problem, so it is told to go on for long
lasso = lambda lam, n: Lasso(alpha=lam, tol=1e-15, max_iter=200000)

ref.case('L2 on twelve samples', near=1e-10, **measured('l2', ridge))
ref.case('L2, a step, fewer rows than columns', near=1e-9, **measured('l2', ridge, shape='step', p=15, n=12))
ref.case('L1 on twelve samples', near=1e-7, **measured('l1', lasso))
ref.case('L1, a bump', near=1e-7, **measured('l1', lasso, shape='bump', p=9, n=30))

for shape, p, n, sigma in [('wave', 12, 20, 0.4), ('bump', 8, 40, 1.0)]:
    lams = 10 ** np.linspace(-4, 0.5, 21)
    A, G = columns(places(n), p), columns(grid, p)
    ref.case(f'L2 without chance, {shape}', way='l2', params={'shape': shape, 'top': p, 'rows': n, 'noise': sigma, 'samples': 10, 'tries': 21},
             expect={'expected': exact(lams, lambda lam: Ridge(alpha=n * lam, solver='svd').fit(A, np.eye(n)).predict(G), shape, n, sigma)}, near=1e-11)
    sizes = range(1, p + 1)
    flat = [np.mean((np.mean(SHAPES[shape](places(n))) - SHAPES[shape](grid)) ** 2) + sigma ** 2 / n]
    ref.case(f'fewer columns without chance, {shape}', way='size', params={'shape': shape, 'top': p, 'rows': n, 'noise': sigma, 'samples': 10},
             expect={'expected': flat + exact(sizes, lambda q: LinearRegression().fit(A[:, :q], np.eye(n)).predict(G[:, :q]), shape, n, sigma)}, near=1e-10)
ref.write()
