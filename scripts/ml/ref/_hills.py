"""The landscapes of src/ml/models/_landscapes/landscapes.js once more, written for PyTorch: only the losses. Slopes and bends come from autograd."""
import numpy as np
import torch

FLIPPER = [193, 195, 180, 188, 195, 186, 181, 195, 195, 193, 205, 192, 181, 188, 186, 193, 187, 193, 210, 213, 213, 209, 208, 225, 208, 219, 217, 221, 218, 203, 219, 230, 193, 193, 190, 200, 199, 196, 201, 194]
MASS = [3450, 3450, 3800, 3300, 3900, 3500, 2850, 3350, 4250, 4200, 4300, 4100, 3175, 2900, 3050, 3500, 3475, 3750, 4550, 5850, 4400, 4700, 5350, 5400, 4300, 4700, 5200, 5450, 4950, 4625, 5500, 5850, 3650, 3800, 3450, 3400, 3900, 3500, 3950, 3525]
BILL = [36.7, 38.7, 38.8, 39.5, 40.8, 39.6, 36.5, 35.5, 42.8, 35.1, 41.1, 43.2, 38.1, 38.6, 35.2, 36.8, 40.6, 37.8, 46.5, 48.4, 46.5, 42.8, 48.7, 50.5, 43.8, 45.8, 46.5, 52.5, 47.5, 48.4, 53.4, 55.1, 51.3, 46.6, 46.4, 50.5, 47.5, 45.5, 51.4, 45.6]
GENTOO = [0] * 18 + [1] * 14 + [0] * 8


def column(v):
    return torch.tensor(v, dtype=torch.float64)


def scaled(v):
    v = column(v)
    return (v - v.mean()) / v.std(correction=0)


class Ground:
    """rows(p, i) gives the loss of every row (or of the rows i); loss(p) their mean. Landscapes without rows have only loss."""
    def __init__(self, loss, start, goal, rows=None):
        self.rows, self.start, self.goal = rows, start, goal
        self.loss = loss or (lambda p: rows(p, slice(None)).mean())

    def bend(self, z):
        return torch.autograd.functional.hessian(self.loss, torch.tensor(np.asarray(z), dtype=torch.float64)).numpy()


def slope(ground, z):
    p = torch.tensor(np.asarray(z), dtype=torch.float64, requires_grad=True)
    ground.loss(p).backward()
    return p.grad.numpy()


def line(x, y):
    return lambda p, i: (p[0] * x[i] + p[1] - y[i]) ** 2 / 2


flipper, mass, bill, gentoo = scaled(FLIPPER), scaled(MASS), scaled(BILL), column(GENTOO)
kilo, dm = column(MASS) / 1000, column(FLIPPER) / 100


def logistic(p, i):
    return torch.nn.functional.binary_cross_entropy_with_logits(p[0] * bill[i] + p[1], gentoo[i], reduction='none')


def network(p, i):
    return (p[1] * torch.tanh(p[0] * flipper[i]) - mass[i]) ** 2 / 2


GROUNDS = {
    'bowl': Ground(lambda p: (p[0] ** 2 + p[1] ** 2) / 2, [-2.4, 1.6], [0, 0]),
    'valley': Ground(lambda p: (p[0] ** 2 + 25 * p[1] ** 2) / 2, [-2.6, 1.2], [0, 0]),
    'rosenbrock': Ground(lambda p: (1 - p[0]) ** 2 + 100 * (p[1] - p[0] ** 2) ** 2, [-1.2, 1.0], [1, 1]),
    'valleys': Ground(lambda p: p[0] ** 4 / 4 - p[0] ** 2 / 2 + p[0] / 5 + (p[1] - p[0] / 2) ** 2, [1.7, -0.9], [-1.1, -0.55]),
    'saddle': Ground(lambda p: p[0] ** 2 / 2 - p[1] ** 2 / 2 + p[1] ** 4 / 4 + 0.25, [-1.7, 0.01], [0, 1]),
    'rough': Ground(lambda p: (p[0] ** 2 + p[1] ** 2) / 10 + (2 - torch.cos(4 * p[0]) - torch.cos(4 * p[1])) / 4, [-2.7, 1.9], [0, 0]),
    'regression': Ground(None, [-1.6, 1.4], [0.7, 4.1], line(flipper, kilo)),
    'regression-raw': Ground(None, [0.0, 0.0], [5.5, -6.9], line(dm, kilo)),
    'logistic': Ground(None, [-2.4, 2.2], [1.71, -0.98], logistic),
    'network': Ground(None, [-1.5, 2.2], [-0.43, -2.33], network),
}


def lowest(ground):
    """The lowest place to the last digits, by Newton's method from a near place."""
    z = np.array(ground.goal, dtype=float)
    for _ in range(30):
        z = z - np.linalg.solve(ground.bend(z), slope(ground, z))
    return z


def bends(ground):
    return np.linalg.eigvalsh(ground.bend(lowest(ground)))


def limit(ground):
    """2 / the greatest bend at the lowest place."""
    return 2 / bends(ground).max()
