"""Batches in a fixed order against PyTorch (DataLoader and torch.optim.SGD), and the cloud of a fixed rate against scipy's Lyapunov solvers."""
import _ref
import numpy as np
import torch
from scipy.linalg import solve_continuous_lyapunov, solve_discrete_lyapunov
from torch.utils.data import DataLoader, TensorDataset

from _hills import GROUNDS, limit, lowest

ref = _ref.Ref('stochastic-gradient-descent', 'PyTorch and scipy')


def ball(ground, rate, size):
    """Mean height of the loss above the lowest place: by the equation HC + CH = rate/size S, and by C = A C A + rate^2/size S."""
    z = lowest(ground)
    p = torch.tensor(z, dtype=torch.float64)
    G = torch.autograd.functional.jacobian(lambda q: ground.rows(q, slice(None)), p).numpy()
    S, H, one = np.cov(G.T, bias=True), ground.bend(z), np.eye(2)
    flow = solve_continuous_lyapunov(H, rate / size * S)
    steps = solve_discrete_lyapunov(one - rate * H, rate ** 2 / size * S)
    return {'equation': np.trace(H @ flow) / 2, 'steps': np.trace(H @ steps) / 2}


for name, size, share, power, rounds in [('regression', 4, 0.1, 0, 30), ('regression', 7, 0.2, 1, 20), ('regression', 40, 0.1, 0, 10), ('regression-raw', 5, 0.2, 0, 10),
                                         ('logistic', 1, 0.05, 0.5, 15), ('network', 8, 0.1, 0.75, 15)]:
    ground = GROUNDS[name]
    rate, many = share * limit(ground), -(-40 // size)
    p = torch.tensor(ground.start, dtype=torch.float64, requires_grad=True)
    optimiser = torch.optim.SGD([p], lr=rate)
    plan = torch.optim.lr_scheduler.LambdaLR(optimiser, lambda t: (1 + t / many) ** -power)
    for _ in range(rounds):
        for (rows,) in DataLoader(TensorDataset(torch.arange(40)), batch_size=size, shuffle=False):
            optimiser.zero_grad()
            ground.rows(p, rows).mean().backward()
            optimiser.step()
            plan.step()
    ref.case(f'{name}, {size} rows, power {power}', way='order', params={'ground': name, 'size': size, 'rate': share, 'power': power, 'rounds': rounds},
             expect={'theta': p, 'loss': ground.loss(p), 'rate': rate, 'ball': ball(ground, rate, size)}, near=1e-9)
ref.write()
