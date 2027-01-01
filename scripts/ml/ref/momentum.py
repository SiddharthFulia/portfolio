"""Heavy ball and Nesterov against PyTorch, the growing momentum written out, the equations against scipy (solve_ivp and the Bessel function J1)."""
import _ref
import numpy as np
import torch
from scipy.integrate import solve_ivp
from scipy.special import j1

from _hills import GROUNDS, bends, limit, lowest, slope

ref = _ref.Ref('momentum', 'PyTorch and scipy')


def ball(ground, rate, beta, steps, nesterov=False):
    """M x'' + C x' + grad = 0 to the time steps * sqrt(rate), starting with half a step of speed."""
    r, one = np.sqrt(rate), np.eye(2)

    def f(t, z):
        H = ground.bend(z[:2]) if nesterov else np.zeros((2, 2))
        M, C = ((1 + beta) * one - beta * rate * H) / 2, ((1 - beta) * one + beta * rate * H) / r
        return np.concatenate([z[2:], -np.linalg.solve(M, C @ z[2:] + slope(ground, z[:2]))])

    start = np.array(ground.start, dtype=float)
    return solve_ivp(f, (0, steps * r), np.concatenate([start, -r / 2 * slope(ground, start)]), method='DOP853', rtol=1e-11, atol=1e-12).y[:2, -1]


near = {'theta': 1e-9, 'ahead': 1e-9, 'loss': 1e-9, 'rate': 1e-10, 'equation': 1e-6}
for name, share, beta, steps, nesterov in [('valley', 0.3, 0.8, 100, False), ('valley', 0.3, 0.9, 60, True), ('rosenbrock', 0.2, 0.9, 200, False), ('valleys', 0.3, 0.5, 60, False), ('saddle', 0.3, 0.7, 40, False),
                                           ('regression', 0.2, 0.6, 30, True), ('regression-raw', 0.5, 0.9, 200, True), ('logistic', 0.3, 0.8, 50, False), ('network', 0.3, 0.9, 80, False)]:
    ground = GROUNDS[name]
    rate = share * limit(ground)
    p = torch.tensor(ground.start, dtype=torch.float64, requires_grad=True)
    optimiser = torch.optim.SGD([p], lr=rate, momentum=beta, nesterov=nesterov)
    for _ in range(steps):
        optimiser.zero_grad()
        ground.loss(p).backward()
        optimiser.step()
    # PyTorch keeps the place looked at. The place before the look ahead is one part of the speed back
    speed = optimiser.state[p]['momentum_buffer']
    place = p.detach() + rate * beta * speed if nesterov else p.detach()
    ref.case(f"{name}, {'look ahead' if nesterov else 'heavy ball'}", way='nesterov' if nesterov else 'heavy', params={'ground': name, 'rate': share, 'momentum': beta, 'rounds': steps},
             expect={'theta': place, 'ahead': p, 'loss': ground.loss(place), 'rate': rate, 'equation': ball(ground, rate, beta, steps, nesterov)}, near=near)

for name, share, steps in [('valley', 0.5, 60), ('regression', 0.3, 40), ('regression-raw', 0.5, 300), ('logistic', 0.4, 30)]:
    ground = GROUNDS[name]
    rate = share * limit(ground)
    for way in ('growing', 'restart'):
        x = old = np.array(ground.start, dtype=float)
        k = 1
        for _ in range(steps):
            y = x + (k - 2) / (k + 1) * (x - old) if k > 1 else x
            g = slope(ground, y)
            old, x = x, y - rate * g
            k = 2 if way == 'restart' and g @ (x - old) > 0 else k + 1
        expect = {'theta': x, 'loss': ground.loss(torch.tensor(x))}
        if way == 'growing' and name != 'logistic':
            # on a parabola the equation is solved by the Bessel function J1
            goal, (small, big), T = lowest(ground), bends(ground), steps * np.sqrt(rate)
            values, V = np.linalg.eigh(ground.bend(goal))
            s = np.sqrt(values) * T
            expect['equation'] = goal + V @ (2 * j1(s) / s * (V.T @ (np.array(ground.start) - goal)))
        ref.case(f'{name}, {way}', way=way, params={'ground': name, 'rate': share, 'rounds': steps}, expect=expect, near=near)

for name, steps in [('valley', 50), ('regression-raw', 200)]:
    ground = GROUNDS[name]
    small, big = bends(ground)
    rate, beta = 4 / (np.sqrt(big) + np.sqrt(small)) ** 2, ((np.sqrt(big) - np.sqrt(small)) / (np.sqrt(big) + np.sqrt(small))) ** 2
    p = torch.tensor(ground.start, dtype=torch.float64, requires_grad=True)
    optimiser = torch.optim.SGD([p], lr=rate, momentum=beta)
    for _ in range(steps):
        optimiser.zero_grad()
        ground.loss(p).backward()
        optimiser.step()
    ref.case(f'{name}, best pair', way='tuned', params={'ground': name, 'rounds': steps}, expect={'theta': p, 'rate': rate, 'momentum': beta}, near=near)
ref.write()
