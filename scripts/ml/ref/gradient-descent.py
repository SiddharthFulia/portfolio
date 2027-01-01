"""Gradient descent against PyTorch (torch.optim.SGD on losses written out here, slopes by autograd) and the gradient flow against scipy."""
import _ref
import numpy as np
import torch
from scipy.integrate import solve_ivp
from scipy.optimize import minimize_scalar

from _hills import GROUNDS, limit, slope

ref = _ref.Ref('gradient-descent', 'PyTorch and scipy')


def flow(ground, time):
    s = solve_ivp(lambda t, z: -slope(ground, z), (0, time), ground.start, method='DOP853', rtol=1e-12, atol=1e-13)
    return s.y[:, -1]


for name, share, rounds in [('bowl', 0.3, 40), ('valley', 0.9, 100), ('rosenbrock', 0.5, 400), ('valleys', 0.9, 60), ('valleys', 0.5, 60), ('saddle', 0.5, 60), ('rough', 0.4, 50),
                            ('regression', 0.1, 40), ('regression-raw', 0.9, 500), ('logistic', 0.5, 30), ('network', 0.5, 80)]:
    ground = GROUNDS[name]
    rate = share * limit(ground)
    p = torch.tensor(ground.start, dtype=torch.float64, requires_grad=True)
    optimiser = torch.optim.SGD([p], lr=rate)
    for _ in range(rounds):
        optimiser.zero_grad()
        ground.loss(p).backward()
        optimiser.step()
    ref.case(f'{name}, rate {share} of the limit', way='fixed', params={'ground': name, 'rate': share, 'rounds': rounds},
             expect={'theta': p, 'loss': ground.loss(p), 'rate': rate, 'flow': flow(ground, rate * rounds)}, near={'theta': 1e-9, 'loss': 1e-9, 'rate': 1e-10, 'flow': 1e-7})

# the best length along each slope, found by scipy
for name, rounds in [('valley', 6), ('regression-raw', 5), ('logistic', 5)]:
    ground, z = GROUNDS[name], np.array(GROUNDS[name].start, dtype=float)
    for _ in range(rounds):
        g = slope(ground, z)
        top = 4 / max(1e-9, float(g @ ground.bend(z) @ g / (g @ g)))
        t = minimize_scalar(lambda s: float(ground.loss(torch.tensor(z - s * g))), bounds=(0, top), method='bounded', options={'xatol': 1e-12}).x
        z = z - t * g
    ref.case(f'{name}, best length', way='steepest', params={'ground': name, 'rounds': rounds}, expect={'theta': z}, near=1e-5)
ref.write()
