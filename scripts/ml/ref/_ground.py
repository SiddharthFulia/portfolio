"""The landscapes of src/ml/models/_landscapes/landscapes.js once more in PyTorch, with 64 bits: LANDS[id] = (loss of a tensor of two weights, start).

The gradients come from autograd, so they check the ones that are written out in landscapes.js. The 40 penguins are read from that file.
"""
import math
import pathlib
import re

import torch

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
source = (pathlib.Path(__file__).parents[3] / 'src/ml/models/_landscapes/landscapes.js').read_text(encoding='utf8')
PENGUINS = {k: torch.tensor([float(v) for v in re.search(rf'^  {k}: \[([^\]]*)\]', source, re.M).group(1).split(',')]) for k in ('flipper', 'mass', 'bill', 'gentoo')}


def scaled(v):
    return (v - v.mean()) / v.std(correction=0)


def line(x, y):
    return lambda w: ((w[0] * x + w[1] - y) ** 2).mean() / 2


def logistic(w, x=scaled(PENGUINS['bill']), y=PENGUINS['gentoo']):
    s = w[0] * x + w[1]
    return (torch.nn.functional.softplus(s) - y * s).mean()


def network(w, x=scaled(PENGUINS['flipper']), y=scaled(PENGUINS['mass'])):
    return ((w[1] * torch.tanh(w[0] * x) - y) ** 2).mean() / 2


def valley(stretch=25):
    return lambda w: (w[0] ** 2 + stretch * w[1] ** 2) / 2


LANDS = {
    'bowl': (lambda w: (w[0] ** 2 + w[1] ** 2) / 2, [-2.4, 1.6]),
    'valley': (valley(), [-2.6, 1.2]),
    'rosenbrock': (lambda w: (1 - w[0]) ** 2 + 100 * (w[1] - w[0] ** 2) ** 2, [-1.2, 1]),
    'valleys': (lambda w: w[0] ** 4 / 4 - w[0] ** 2 / 2 + w[0] / 5 + (w[1] - w[0] / 2) ** 2, [1.7, -0.9]),
    'saddle': (lambda w: (w[0] ** 2 - w[1] ** 2) / 2 + w[1] ** 4 / 4 + 0.25, [-1.7, 0.01]),
    'rough': (lambda w: (w[0] ** 2 + w[1] ** 2) / 10 + (2 - torch.cos(4 * w[0]) - torch.cos(4 * w[1])) / 4, [-2.7, 1.9]),
    'regression': (line(scaled(PENGUINS['flipper']), PENGUINS['mass'] / 1000), [-1.6, 1.4]),
    'regression-raw': (line(PENGUINS['flipper'] / 100, PENGUINS['mass'] / 1000), [0, 0]),
    'logistic': (logistic, [-2.4, 2.2]),
    'network': (network, [-1.5, 2.2]),
}


def walk(land, make, rounds, stretch=None, after=None):
    """The places an optimiser of torch.optim goes through, start and end included: a flat list a0, b0, a1, b1 … make(params) gives the optimiser."""
    loss, start = LANDS[land]
    loss = valley(stretch) if stretch else loss
    w = torch.tensor([float(v) for v in start], requires_grad=True)
    step, path = make([w]), [*w.tolist()]
    for k in range(rounds):
        step.zero_grad()
        value = loss(w)
        value.backward()
        step.step()
        if after:
            after(k, value.item())
        path += w.tolist()
    return path
