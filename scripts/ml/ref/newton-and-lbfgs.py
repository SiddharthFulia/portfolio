"""Reference values for Newton, Gauss-Newton, BFGS and L-BFGS.

L-BFGS: every place torch.optim.LBFGS goes through. Newton and Gauss-Newton: Hessians and Jacobians from autograd, systems solved by numpy.
BFGS: the product form of the update, written out with whole matrices, and the line search of PyTorch. The ends are compared with scipy.optimize too.
"""
import _ref
import math

import numpy as np
import torch
from scipy.optimize import minimize
from torch.optim.lbfgs import _strong_wolfe

import _ground

ref = _ref.Ref('newton-and-lbfgs', 'PyTorch and scipy')
x, y = _ground.scaled(_ground.PENGUINS['flipper']), _ground.scaled(_ground.PENGUINS['mass'])
SQUARES = {                                                     # the same losses as half a sum of squares
    'rosenbrock': lambda w: torch.stack([math.sqrt(2) * (1 - w[0]), math.sqrt(200) * (w[1] - w[0] ** 2)]),
    'saddle': lambda w: torch.stack([w[0], (w[1] ** 2 - 1) / math.sqrt(2)]),
    'rough': lambda w: torch.stack([w[0] / math.sqrt(5), torch.sin(2 * w[0]), w[1] / math.sqrt(5), torch.sin(2 * w[1])]),
    'network': lambda w: (w[1] * torch.tanh(w[0] * x) - y) / math.sqrt(len(x)),
    'chain': lambda w: torch.cat([math.sqrt(200) * (w[1:] - w[:-1] ** 2), math.sqrt(2) * (1 - w[:-1])]),
}


def chain(w):
    return (100 * (w[1:] - w[:-1] ** 2) ** 2 + (1 - w[:-1]) ** 2).sum()


def of(land, size):
    return (chain, [0.5] * size) if land == 'chain' else _ground.LANDS[land]


def both(f, w):
    """Loss and gradient at a numpy array."""
    t = torch.tensor(w, requires_grad=True)
    value = f(t)
    value.backward()
    return value.item(), t.grad.numpy().copy()


def halve(f, w, p):
    value, g = both(f, w)
    t = 1.0
    while both(f, w + t * p)[0] > value + 1e-4 * t * (g @ p):
        t /= 2
    return w + t * p


def upward(B):
    """B + τI with the first τ of a doubling row for which Cholesky's method works (Nocedal and Wright, algorithm 3.3)."""
    low, shift = B.diagonal().min(), 0.0
    while True:
        try:
            np.linalg.cholesky(B + shift * np.eye(len(B)))
            return B + shift * np.eye(len(B))
        except np.linalg.LinAlgError:
            add = 1e-3 * np.abs(B).max()
            shift = 2 * shift if shift else (add if low > 0 else add - low)


def newton(f, w, rounds, search, squares=None):
    for _ in range(rounds):
        t = torch.tensor(w)
        if squares:
            J = torch.func.jacrev(squares)(t).numpy()
            B = J.T @ J
        else:
            B = torch.func.hessian(f)(t).numpy()
        if search:
            B = upward(B)
        p = np.linalg.solve(B, -both(f, w)[1])
        w = halve(f, w, p) if search else w + p
        yield w


def bfgs(f, w, rounds):
    """H ← (1 − ρsyᵀ)H(1 − ρysᵀ) + ρssᵀ with whole matrices."""
    n, H = len(w), np.eye(len(w))
    value, g = both(f, w)
    for k in range(rounds):
        p = -H @ g

        def at(place, t, d):
            v, grad = both(f, (place + t * d).numpy())
            return v, torch.tensor(grad)

        t0 = min(1.0, 1.0 / np.abs(g).sum()) if k == 0 else 1.0
        value, new, t, _ = _strong_wolfe(at, torch.tensor(w), t0, torch.tensor(p), value, torch.tensor(g), torch.tensor(g @ p))
        s, y = float(t) * p, new.numpy() - g
        r = 1 / (s @ y)
        if k == 0:
            H *= (s @ y) / (y @ y)
        V = np.eye(n) - r * np.outer(y, s)
        H = V.T @ H @ V + r * np.outer(s, s)
        w, g = w + s, new.numpy()
        yield w


def lbfgs(f, w, rounds, memory):
    t = torch.tensor(w, requires_grad=True)
    step = torch.optim.LBFGS([t], lr=1, max_iter=1, max_eval=26, tolerance_grad=0, tolerance_change=0, history_size=memory, line_search_fn='strong_wolfe')

    def loss():
        step.zero_grad()
        value = f(t)
        value.backward()
        return value

    for _ in range(rounds):
        step.step(loss)
        yield t.detach().numpy().copy()


def case(land, way, rounds, near=1e-9, size=50, memory=5):
    f, start = of(land, size)
    w = np.array(start, dtype=float)
    walk = {'newton': lambda: newton(f, w, rounds, False), 'damped': lambda: newton(f, w, rounds, True), 'gauss': lambda: newton(f, w, rounds, True, SQUARES.get(land)),
            'bfgs': lambda: bfgs(f, w, rounds), 'lbfgs': lambda: lbfgs(f, w, rounds, memory)}[way]()
    places = [w, *walk]
    ref.case(f'{way} on {land}, {rounds} rounds', way=way, params={'land': land, 'size': size, 'rounds': rounds, 'memory': memory, 'stretch': 25},
             expect={'path': np.concatenate([p[:2] for p in places]), 'theta': places[-1]}, near=near)


case('rosenbrock', 'newton', 5)
case('rosenbrock', 'damped', 20)
case('rosenbrock', 'gauss', 10)
case('rosenbrock', 'bfgs', 25)
case('rosenbrock', 'lbfgs', 30)
case('rosenbrock', 'lbfgs', 18, memory=1)
case('network', 'newton', 10)
case('network', 'gauss', 13)
case('network', 'bfgs', 15)
case('network', 'lbfgs', 15)
case('logistic', 'damped', 5)
case('logistic', 'bfgs', 5)
case('logistic', 'lbfgs', 5)
case('saddle', 'gauss', 5)
case('saddle', 'damped', 5)
case('rough', 'newton', 5)
case('regression-raw', 'lbfgs', 5)
case('chain', 'damped', 10)
case('chain', 'gauss', 10)
case('chain', 'bfgs', 60)
case('chain', 'lbfgs', 60, size=100, memory=20)

# where scipy's own methods end
for land, way, method in [('rosenbrock', 'bfgs', 'BFGS'), ('network', 'lbfgs', 'L-BFGS-B'), ('logistic', 'damped', 'trust-exact'), ('chain', 'lbfgs', 'L-BFGS-B')]:
    f, start = of(land, 50)
    r = minimize(lambda w: both(f, w), start, jac=True, hess=lambda w: torch.func.hessian(f)(torch.tensor(w)).numpy() if method == 'trust-exact' else None, method=method,
                 options={'maxiter': 5000, 'gtol': 1e-10, **({'ftol': 1e-16, 'maxfun': 20000} if method == 'L-BFGS-B' else {})})
    ref.case(f'{way} on {land} ends where {method} of scipy ends', way=way, params={'land': land, 'rounds': 200, 'size': 50, 'memory': 10}, expect={'theta': r.x}, near=1e-6)
ref.write()
