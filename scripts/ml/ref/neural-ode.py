"""Neural ODE against PyTorch and scipy: the same first weights, all walks in every step, 64 bits.

Through the solver: PyTorch's autograd goes back through every step. Adjoint equation: z, a and the slopes of the weights are solved backwards
together, with products from autograd, and z starts again at the kept state at every measured point, as the library torchdiffeq does it.
The steps of the adaptive solver are found by the same rule here, and are not differentiated. The learned field is also followed by scipy.
"""
import _ref
import math

import numpy as np
import torch
from scipy.integrate import solve_ivp

import sets

torch.set_default_dtype(torch.float64)
ref = _ref.Ref('neural-ode', 'PyTorch ' + torch.__version__.split('+')[0] + ' and scipy')
TABLES = {
    'euler': ([[]], [1], None),
    'midpoint': ([[], [1 / 2]], [0, 1], None),
    'rk4': ([[], [1 / 2], [0, 1 / 2], [0, 0, 1]], [1 / 6, 1 / 3, 1 / 3, 1 / 6], None),
    'adaptive': ([[], [1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
                  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]],
                 [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0],
                 [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40]),
}
root = lambda v: float(torch.sqrt(torch.mean(v.detach() ** 2)))


def solve(f, y, way, steps, tol, h, rough):
    """One gap, from 0 to 1. y: a list of tensors. rough(moved, y): the error of a step, for the adaptive solver."""
    a, b, e = TABLES[way]
    done, tries = 0.0, 0
    while True:
        if e is None:
            h = 1 / steps
        elif h > 1 - done or tries == 99:
            h = 1 - done
        k = []
        for row in a:
            k.append(f([v + h * sum(c * q[i] for c, q in zip(row, k)) if row else v for i, v in enumerate(y)]))
        new = [v + h * sum(c * q[i] for c, q in zip(b, k)) for i, v in enumerate(y)]
        tries += 1
        if e is None:
            y = new
            if tries == steps:
                return y, h
            continue
        off = rough([h * sum(c * q[i] for c, q in zip(e, k)) for i in range(len(y))], y) / tol
        longer = h * min(5, max(0.2, 0.9 * (off + 1e-12) ** -0.2))
        if off > 1 and tries < 100:
            h = longer
            continue
        last, done, y, h = h >= 1 - done, done + h, new, longer
        if last:
            return y, h


def case(name, X, way, near, window=5, steps=1, tol=1e-3, gradient='solver', width=5, depth=2, rounds=20, rate=0.02, after=None, truth=None, scipy=False, seed=0):
    X, rng = np.asarray(X, float), np.random.default_rng(seed)
    t, Y = X[:, 0], X[:, 1:]
    S, mean, scale = Y.shape[1], Y.mean(0), Y.std(0)
    Z, cut = (Y - mean) / scale, [0, *(np.flatnonzero(np.diff(t) <= 0) + 1), len(X)]
    paths = list(zip(cut, cut[1:]))
    gaps = np.concatenate([np.diff(t[i:j]) for i, j in paths])
    moved = np.concatenate([np.diff(Z[i:j], axis=0) for i, j in paths])
    pace = math.sqrt((moved ** 2).mean()) / math.sqrt((gaps ** 2).mean())
    starts = np.array([i for a, b in paths for i in range(a, b - window)])
    length = torch.tensor(np.stack([(t[starts + p + 1] - t[starts + p]) * pace for p in range(window)]))[:, :, None]
    goal = torch.tensor(np.stack([Z[starts + p] for p in range(window + 1)]))

    sizes = [S] + [width] * depth + [S]
    shapes = [s for i, o in zip(sizes, sizes[1:]) for s in ((i, o), (o,))]
    start = [0.5 * rng.normal(size=s) for s in shapes]
    parts = [torch.tensor(v, requires_grad=True) for v in start]

    def net(z):
        for l in range(0, len(parts), 2):
            z = z @ parts[l] + parts[l + 1]
            if l < len(parts) - 2:
                z = torch.tanh(z)
        return z

    def walk():
        z, h, out = goal[0], 1.0, [goal[0]]
        for p in range(window):
            (z,), h = solve(lambda y: [length[p] * net(y[0])], [z], way, steps, tol, h, lambda d, y: root(d[0]))
            out.append(z)
        return torch.stack(out)

    def slopes():
        if gradient == 'solver':
            return torch.autograd.grad(((walk()[1:] - goal[1:]) ** 2).mean(), parts)
        with torch.no_grad():
            z = walk()
        miss, a, h, total = 2 * (z - goal) / goal[1:].numel(), torch.zeros_like(z[0]), 1.0, [torch.zeros_like(v) for v in parts]
        for p in reversed(range(window)):
            def f(y):
                here = y[0].detach().requires_grad_(True)
                with torch.enable_grad():
                    speed = length[p] * net(here)
                    back = torch.autograd.grad(speed, [here, *parts], y[1].detach())
                return [-speed.detach(), *back]                      # time runs backwards, so the two minus signs of the adjoint equation meet
            rough = lambda d, y: max(root(d[0]), float(d[1].norm() / y[1].norm()) if float(y[1].norm()) > 0 else 0.0)
            (_, a, *total), h = solve(f, [z[p + 1], a + miss[p + 1], *total], way, steps, tol, h, rough)
        return total

    go = torch.optim.Adam(parts, lr=rate)
    for step in range(rounds):
        go.param_groups[0]['lr'] = 0.5 * rate * (1 + math.cos(math.pi * step / rounds))
        for v, g in zip(parts, slopes()):
            v.grad = g
        go.step()

    def follow(z, times):
        out, h = [z], 1.0
        for one, two in zip(times, times[1:]):
            with torch.no_grad():
                (z,), h = solve(lambda y: [(two - one) * pace * net(y[0])], [z], way, steps, tol, h, lambda d, y: root(d[0]))
            out.append(z)
        return torch.cat(out).numpy()

    def by_scipy(z, times):
        with torch.no_grad():
            return solve_ivp(lambda _, v: pace * net(torch.tensor(v[None]))[0].numpy(), (times[0], times[-1]), z[0].numpy(), t_eval=times, method='DOP853', rtol=1e-11, atol=1e-12).y.T

    path, test = by_scipy if scipy else follow, X
    if after is None:
        answer = np.concatenate([path(torch.tensor(Z[i:i + 1]), t[i:j]) for i, j in paths])
    else:                                                            # rows after the last learned one: go on from there
        test = np.asarray(after, float)
        answer = path(torch.tensor(Z[-1:]), np.concatenate([t[-1:], test[:, 0]]))[1:]
    expect = {'predict': answer[:, 0] * scale[0] + mean[0]}
    if not scipy:
        expect['theta'] = torch.cat([p.detach().reshape(-1) for p in parts])
    if truth is not None and after is None:
        with torch.no_grad():
            learned, right = net(torch.tensor(Z)).numpy() * pace, truth[1](Y[:, 0], Y[:, 1]) / scale
        expect['score.field'] = math.sqrt(((learned - right) ** 2).sum() / (right ** 2).sum())
    ref.case(name, X=X, test=test, way=way, near=near, expect=expect,
             data={'start': np.concatenate([v.reshape(-1) for v in start])} | ({} if truth is None else {'truth': truth[0]}),
             params={'gradient': gradient, 'steps': steps, 'tol': tol, 'window': window, 'batch': 64, 'width': width, 'depth': depth, 'rounds': rounds, 'rate': rate, 'clock': True})


spiral, swing, hunt = (sets.load(name)['X'] for name in ('spiral-path', 'pendulum', 'predator-prey'))
FIELDS = {
    'spiral': ({'field': 'spiral', 'fall': 0.15, 'turn': 1.2}, lambda x, y: np.column_stack([-0.15 * x - 1.2 * y, 1.2 * x - 0.15 * y])),
    'pendulum': ({'field': 'pendulum', 'pull': 1.5, 'friction': 0.15}, lambda a, v: np.column_stack([v, -1.5 * np.sin(a) - 0.15 * v])),
    'hunt': ({'field': 'predator-prey', 'birth': 1, 'eaten': 0.5, 'fed': 0.4, 'death': 0.8}, lambda p, q: np.column_stack([p - 0.5 * p * q, 0.4 * p * q - 0.8 * q])),
}
two = lambda X: np.concatenate([X[:18], X[60:78]])
for way in TABLES:
    case(f'spiral, {way}, through the solver', two(spiral), way, 1e-9, truth=FIELDS['spiral'])
    case(f'pendulum, {way}, adjoint equation', two(swing), way, 1e-9, gradient='adjoint', truth=FIELDS['pendulum'], seed=1)
case('predator and prey, three steps in a gap', two(hunt), 'rk4', 1e-9, steps=3, width=4, depth=1, truth=FIELDS['hunt'], seed=2)
case('predator and prey, adaptive with a small error', two(hunt), 'adaptive', 1e-9, tol=1e-5, truth=FIELDS['hunt'], seed=3)
case('predator and prey, adaptive adjoint with a small error', two(hunt), 'adaptive', 1e-9, tol=1e-5, gradient='adjoint', seed=3)
case('rows after the last learned one', spiral[:30], 'midpoint', 1e-9, window=4, after=spiral[30:45], seed=4)
rng = np.random.default_rng(5)
uneven = np.column_stack([np.sort(rng.uniform(0, 9, 30)), rng.normal(size=(30, 3)).cumsum(0)])
case('three states, points at uneven times', uneven, 'rk4', 1e-8, window=3, steps=2, seed=5)
case('the learned field, followed by scipy', two(spiral), 'rk4', 1e-6, steps=8, scipy=True, seed=6)
case('the learned field, adaptive, followed by scipy', two(swing), 'adaptive', 1e-5, tol=1e-5, scipy=True, seed=7)
ref.write()
