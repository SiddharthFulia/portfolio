"""No library here fills tables with holes, so the same loss is made small by another method: scipy's L-BFGS with slopes from PyTorch, from eight starts."""
import _ref
import numpy as np
import torch
from scipy.optimize import minimize

import sets

torch.set_default_dtype(torch.float64)


def lowest(X, y, k, lam, level, starts=8):
    people, u = np.unique(X[:, 0], return_inverse=True)
    films, i = np.unique(X[:, 1], return_inverse=True)
    U, F, mu = len(people), len(films), y.mean()
    u, i, v = torch.tensor(u), torch.tensor(i), torch.tensor(y - mu)
    sizes = [U * k, F * k, U, F]

    def parts(theta):
        P, Q, b, c = torch.split(theta, sizes)
        return P.reshape(U, k), Q.reshape(F, k), b * level, c * level

    def guess(theta):
        P, Q, b, c = parts(theta)
        return b[u] + c[i] + (P[u] * Q[i]).sum(1)

    def loss(theta):
        P, Q, b, c = parts(theta)
        size = b[u] ** 2 + c[i] ** 2 + (P[u] ** 2).sum(1) + (Q[i] ** 2).sum(1)
        return 0.5 * ((v - guess(theta)) ** 2 + lam * size).mean()

    def both(x):
        theta = torch.tensor(x, requires_grad=True)
        value = loss(theta)
        value.backward()
        return value.item(), theta.grad.numpy()

    best = None
    for seed in range(starts):
        x = np.random.default_rng(seed).normal(size=sum(sizes)) * 0.5
        found = minimize(both, x, jac=True, method='L-BFGS-B', options=dict(maxiter=20000, maxfun=40000, ftol=1e-16, gtol=1e-10, maxcor=30))
        if best is None or found.fun < best.fun - 1e-13:
            best = found
        print(k, lam, level, seed, found.fun, np.abs(found.jac).max())
    with torch.no_grad():
        return np.clip(guess(torch.tensor(best.x)).numpy() + mu, y.min(), y.max())


r = _ref.Ref('matrix-factorisation', 'scipy and PyTorch')
d = sets.load('ratings')
X, y = np.asarray(d['X'], float).reshape(-1, 2), np.asarray(d['y'], float)
rows = np.arange(0, len(X), 2)
for name, take, k, lam, level in [('two tastes', slice(None), 2, 0.1, True), ('half of the ratings, one taste', rows, 1, 0.2, True), ('no levels', slice(None), 2, 0.15, False)]:
    A, t = X[take], y[take]
    want = lowest(A, t, k, lam, level)
    params = dict(tastes=k, level=level, rounds=1000)
    params['lambda'] = lam
    for way, near in [('als', 1e-5), ('flow', 1e-5)]:
        r.case(f'{name}, {way}', X=A, y=t, params=params, way=way, expect={'predict': want}, near=near)
r.write()
