"""Physics-informed network against PyTorch: the same first weights and points, 64 bits.

model.js carries the derivatives by place and time forward through its net by hand. Here PyTorch makes them by its double backward:
u_x and u_t with create_graph, u_xx as the slope of u_x, and the slope of the whole loss by the weights behind that.
After some steps of Adam, and of L-BFGS written here once more after core/optim.js, all weights must be the same. The true solutions are held against scipy, which solves the equations on a fine grid.
"""
import _ref
import math

import numpy as np
import torch
from scipy.integrate import solve_ivp

torch.set_default_dtype(torch.float64)
ref = _ref.Ref('physics-informed-network', 'PyTorch ' + torch.__version__.split('+')[0] + ' and scipy')
PI = math.pi
WORLDS = {'heat': (0.0, 1.0, 1.0, 0.1), 'swing': (0.0, 1.0, 6.0, 0.5), 'burgers': (-1.0, 1.0, 1.0, 0.05)}         # from, to, time, usual coefficient


def first(world, x):
    return torch.sin(PI * x) + 0.5 * torch.sin(3 * PI * x) if world == 'heat' else -torch.sin(PI * x)


def spread_out(world, n):                                # the points of model.js: steps of the plastic number, the golden number for one column
    low, high, T, _ = WORLDS[world]
    i = np.arange(1, n + 1)
    if world == 'swing':
        return None, T * np.mod(0.5 + i * 0.6180339887498949, 1)
    return low + (high - low) * np.mod(0.5 + i * 0.7548776662466927, 1), T * np.mod(0.5 + i * 0.5698402909980532, 1)


def truth(world, x, t, c, w):
    """The solution by scipy at places x and times t."""
    low, high, T, _ = WORLDS[world]
    if world == 'swing':
        run = solve_ivp(lambda _, v: [v[1], -c * v[1] - w * w * v[0]], (0, T), [1, 0], t_eval=t, method='DOP853', rtol=1e-12, atol=1e-13)
        return run.y[0]
    M = 64 if world == 'heat' else 128                   # Chebyshev points: differences that are exact for polynomials of this degree
    k = np.arange(M + 1)
    z = np.cos(PI * k / M)
    s = np.where((k == 0) | (k == M), 2.0, 1.0) * (-1.0) ** k
    D = np.outer(s, 1 / s) / (z[:, None] - z[None] + np.eye(M + 1))
    D -= np.diag(D.sum(1))
    D *= 2 / (high - low)
    place = low + (high - low) * (z + 1) / 2
    start = first(world, torch.tensor(place)).numpy().copy()
    start[[0, -1]] = 0

    def speed(_, u):
        v = c * (D @ (D @ u)) - (u * (D @ u) if world == 'burgers' else 0)
        v[[0, -1]] = 0
        return v
    times = np.unique(t)
    run = solve_ivp(speed, (0, T), start, t_eval=times, method='BDF' if world == 'heat' else 'Radau', rtol=1e-9, atol=1e-11)
    weight = (-1.0) ** k * np.where((k == 0) | (k == M), 0.5, 1.0)
    out = []
    for a, b in zip(x, t):                               # between the points: the same polynomial
        u, gap = run.y[:, np.searchsorted(times, b)], a - place
        hit = np.flatnonzero(np.abs(gap) < 1e-14)
        out.append(u[hit[0]] if len(hit) else (weight / gap * u).sum() / (weight / gap).sum())
    return np.array(out)


def search(fg, theta, rounds, memory=30):
    """L-BFGS with the line search of core/optim.js."""
    S, Y = [], []
    value, grad = fg(theta)
    for _ in range(rounds):
        d, kept = -grad, []
        for s, y in zip(reversed(S), reversed(Y)):
            kept.append((s @ d) / (s @ y))
            d = d - kept[-1] * y
        if S:
            d = d * (S[-1] @ Y[-1]) / (Y[-1] @ Y[-1])
        for s, y, a in zip(S, Y, reversed(kept)):
            d = d + (a - (y @ d) / (s @ y)) * s
        slope = d @ grad
        assert slope < 0

        def at(t):
            v, g = fg(theta + t * d)
            return t, v, g @ d, g
        low, high, t = (0.0, value, slope, grad), None, 1.0 if S else min(1.0, 1 / np.abs(grad).max())
        for tries in range(25):
            now = at(t)
            if now[1] > value + 1e-4 * t * slope or (low[0] > 0 and now[1] >= low[1]):
                high = now
            elif abs(now[2]) <= -0.9 * slope:
                break
            else:
                if (now[2] * (high[0] - low[0]) >= 0) if high else now[2] >= 0:
                    high = low
                low = now
            if not high:
                t *= 2.5
                continue
            wide = high[0] - low[0]
            bend = high[1] - low[1] - low[2] * wide
            t = low[0] + min(0.9, max(0.1, -low[2] * wide / (2 * bend) if bend > 0 else 0.5)) * wide
        else:
            raise AssertionError('no step found')
        new = theta + now[0] * d
        S.append(new - theta)
        Y.append(now[3] - grad)
        S, Y = S[-memory:], Y[-memory:]
        theta, value, grad = new, now[1], now[3]
    return theta


def case(name, world, way='adam', points=30, edge=10, width=6, depth=2, rounds=20, rate=0.01, c=1.0, w=2.0, start=10.0, border=10.0, guess=3.0, seed=0, near=1e-9):
    low, high, T, usual = WORLDS[world]
    rng, two, real = np.random.default_rng(seed), world != 'swing', usual * c
    sizes = [2 if two else 1] + [width] * depth + [1]
    shapes = [s for i, o in zip(sizes, sizes[1:]) for s in ((i, o), (o,))]
    begin = [0.6 * rng.normal(size=s) for s in shapes]
    parts = [torch.tensor(v, requires_grad=True) for v in begin]
    kappa = torch.zeros((), requires_grad=True)          # the coefficient that is looked for is its first guess times (1 + this number)
    coefficient = (lambda: real * guess * (1 + kappa)) if way == 'find' else lambda: real
    many = 9
    seen = {'x': rng.uniform(low, high, many) if two else None, 't': rng.uniform(0, T, many), 'u': rng.normal(size=many)}

    def net(x, t):
        z = t[:, None] * 2 / T - 1
        if two:
            z = torch.cat([(x[:, None] - low) * 2 / (high - low) - 1, z], 1)
        for l in range(0, len(parts), 2):
            z = z @ parts[l] + parts[l + 1]
            if l < len(parts) - 2:
                z = torch.tanh(z)
        return z[:, 0]

    def u(x, t):
        if way != 'hard':
            return net(x, t)
        if world == 'heat':
            return first(world, x) + t * 4 * x * (1 - x) * net(x, t)
        if world == 'burgers':
            return first(world, x) + t * (1 - x * x) * net(x, t)
        return 1 + t * t / (1 + t * t) * net(x, t)

    slope = lambda v, by: torch.autograd.grad(v.sum(), by, create_graph=True)[0]
    x, t = (None if v is None else torch.tensor(v, requires_grad=True) for v in spread_out(world, points))

    def residual(x, t):
        v = u(x, t)
        if not two:
            v1 = slope(v, t)
            return (slope(v1, t) + coefficient() * v1) / w ** 2 + v
        vx, vt = slope(v, x), slope(v, t)
        return vt - coefficient() * slope(vx, x) + (v * vx if world == 'burgers' else 0)

    def loss():
        total = (residual(x, t) ** 2).mean()
        if way == 'hard':
            return total
        if way == 'find':
            x1, t1, u1 = (None if v is None else torch.tensor(v) for v in seen.values())
            total = total + start * ((u(x1, t1) - u1) ** 2).mean()
        if not two:
            zero = torch.zeros(1, requires_grad=True)
            v = u(None, zero)
            return total + start * ((v - 1) ** 2 + (slope(v, zero) / w) ** 2)[0]
        x0, half = torch.linspace(low, high, edge), edge // 2
        ends, times = torch.tensor([low, high] * half), torch.arange(1, half + 1).repeat_interleave(2) * T / half
        return total + start * ((u(x0, torch.zeros(edge)) - first(world, x0)) ** 2).mean() + border * (u(ends, times) ** 2).mean()

    learned = parts + [kappa] * (way == 'find')
    go = torch.optim.Adam(learned, lr=rate)
    early = rounds if way == 'adam' else max(1, round(rounds / 4))
    for step in range(early):
        go.param_groups[0]['lr'] = 0.5 * rate * (1 + math.cos(math.pi * step / rounds)) if way == 'adam' else rate
        go.zero_grad()
        loss().backward()
        go.step()
    if way != 'adam':
        def fg(theta):
            with torch.no_grad():
                torch.nn.utils.vector_to_parameters(torch.tensor(theta), learned)
            value = loss()
            return value.item(), torch.cat([g.reshape(-1) for g in torch.autograd.grad(value, learned)]).numpy()
        found = search(fg, torch.cat([p.detach().reshape(-1) for p in learned]).numpy(), rounds - early)
        with torch.no_grad():
            torch.nn.utils.vector_to_parameters(torch.tensor(found), learned)
    with torch.no_grad():
        theta = torch.cat([p.reshape(-1) for p in learned])
        found = {'c': coefficient()} if way == 'find' else {}
    X = np.column_stack([rng.uniform(low, high, 12), rng.uniform(0, T, 12)]) if two else rng.uniform(0, T, (12, 1))
    with torch.no_grad():
        answer = u(torch.tensor(X[:, 0]), torch.tensor(X[:, -1]))
    n = 33 if two else 201                               # the distance from the truth, on the grid of model.js
    grid = np.linspace(0, T, n)
    gx, gt = (np.tile(np.linspace(low, high, n), n), np.repeat(grid, n)) if two else (np.zeros(n), grid)
    with torch.no_grad():
        mine, right = u(torch.tensor(gx), torch.tensor(gt)).numpy(), truth(world, gx, gt, real, w)
    ref.case(name, test=X, way=way, near={'theta': near, 'predict': near, 'c': near, 'score.off': 1e-5},
             expect=found | {'theta': theta, 'predict': answer, 'score.off': math.sqrt(((mine - right) ** 2).sum() / (right ** 2).sum())},
             data={'start': np.concatenate([v.reshape(-1) for v in begin]), 'world': {'id': world}} | ({'measured': {k: v for k, v in seen.items() if v is not None}} if way == 'find' else {}),
             params={'points': points, 'edge': edge, 'width': width, 'depth': depth, 'rounds': rounds, 'rate': rate, 'c': c, 'w': w, 'start': start, 'border': border, 'guess': guess, 'measured': many, 'sampling': 'even'})


for i, world in enumerate(WORLDS):
    case(f'{world}, Adam', world, seed=i)
    case(f'{world}, one hidden layer, other settings', world, depth=1, width=9, c=2.0, w=3.0, start=3.0, border=40.0, points=50, edge=8, seed=10 + i)
    case(f'{world}, three hidden layers', world, depth=3, width=5, c=0.5, w=1.5, points=40, rounds=40, seed=20 + i)
    case(f'{world}, Adam, then L-BFGS', world, way='lbfgs', rounds=24, seed=30 + i, near=1e-7)
    case(f'{world}, conditions built in', world, way='hard', rounds=24, seed=40 + i, near=1e-7)
    case(f'{world}, the coefficient is looked for', world, way='find', rounds=24, guess=0.5, seed=50 + i, near=1e-7)
ref.write()
