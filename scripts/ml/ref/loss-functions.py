"""Reference values for loss functions: the walk by PyTorch's own losses, autograd and SGD in 64 bits, and the best guess of every loss by
numpy's statistics or by scipy, which only sees the slope that PyTorch gives."""
import math

import _ref
import numpy as np
import torch
from scipy.optimize import brentq

F = torch.nn.functional
ref = _ref.Ref('loss-functions', 'PyTorch and scipy')
torch.set_default_dtype(torch.float64)
TEN = [2, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8]
VALUE, CLASS = ['squares', 'absolute', 'huber', 'pinball'], ['logistic', 'hinge', 'focal', 'classes']


def counts(share):
    a = round(100 * share)
    b, c = math.floor((100 - a) * 4 / 7 + 0.5), math.floor((100 - a) * 2 / 7 + 0.5)
    return [a, b, c, 100 - a - b - c]


def mean_loss(way, p, stray):
    """The mean loss as a function of the guess (or of the scores), made of PyTorch's losses on real rows."""
    values, n = torch.tensor(TEN + [stray]), counts(p['share'])
    ones = torch.tensor([1.0] * n[0] + [0.0] * (100 - n[0]))
    label = torch.tensor([k for k in range(4) for _ in range(n[k])])
    if way == 'squares':
        return lambda c: F.mse_loss(c.expand(len(values)), values) / 2
    if way == 'absolute':
        return lambda c: F.l1_loss(c.expand(len(values)), values)
    if way == 'huber':
        return lambda c: F.huber_loss(c.expand(len(values)), values, delta=p['edge'])
    if way == 'pinball':
        return lambda c: torch.where(c < values, p['tau'] * (values - c), (1 - p['tau']) * (c - values)).mean()
    if way == 'logistic':
        return lambda z: F.binary_cross_entropy_with_logits(z.expand(100), ones)
    if way == 'hinge':
        return lambda z: F.relu(1 - (2 * ones - 1) * z).mean()
    if way == 'focal':
        def focal(z):
            ce = F.binary_cross_entropy_with_logits(z.expand(100), ones, reduction='none')
            return ((1 - torch.exp(-ce)) ** p['gamma'] * ce).mean()
        return focal
    return lambda z: F.cross_entropy(z.expand(100, 4), label)


def best(way, p, stray):
    """The best guess, from a statistic of numpy or from the place where PyTorch's slope is zero."""
    values, share = np.array(TEN + [stray], float), counts(p['share'])[0] / 100
    if way == 'squares':
        return values.mean()
    if way == 'absolute':
        return np.median(values)
    if way == 'pinball':
        return np.quantile(values, p['tau'], method='inverted_cdf')
    if way == 'logistic':
        return math.log(share / (1 - share))
    if way == 'hinge':
        return 1.0 if share > 0.5 else -1.0
    if way == 'classes':
        return [c / 100 for c in counts(p['share'])]
    loss = mean_loss(way, p, stray)

    def slope(c):
        c = torch.tensor([c], requires_grad=True)
        return torch.autograd.grad(loss(c), c)[0].item()
    return brentq(slope, *((values.min(), values.max()) if way == 'huber' else (-30, 30)), xtol=1e-14, rtol=1e-14)


def walk(way, p, stray):
    loss = mean_loss(way, p, stray)
    start = [p['first']] if way in VALUE else [p['score'], 0, 0, 0] if way == 'classes' else [p['score']]
    theta, rate = torch.tensor(start, dtype=torch.float64, requires_grad=True), p['rate'] if way in ('squares', 'huber') else p['pace']
    go = torch.optim.SGD([theta], lr=rate)
    fall = torch.optim.lr_scheduler.LambdaLR(go, lambda t: 0.5 * (1 + math.cos(math.pi * t / p['rounds'])))
    for _ in range(p['rounds']):
        go.zero_grad()
        loss(theta).backward()
        go.step()
        fall.step()
    return theta.detach(), loss(theta).item()


base = {'edge': 1.5, 'tau': 0.8, 'share': 0.2, 'gamma': 2, 'first': 14, 'score': 2, 'rate': 0.5, 'pace': 3, 'rounds': 60}
odd = {'edge': 0.7, 'tau': 0.33, 'share': 0.63, 'gamma': 3.5, 'first': -7.3, 'score': -1.3, 'rate': 0.3, 'pace': 1.7, 'rounds': 25}
logistic = lambda z: 1 / (1 + math.exp(-z))
for name, p, stray in (('as the page starts', base, 20.0), ('other settings', odd, -31.0), ('without the focus', {**base, 'gamma': 0, 'share': 0.07}, 60.0)):
    found = {w: best(w, p, stray) for w in VALUE + CLASS}
    everything = [found[w] for w in VALUE] + [logistic(found['logistic']), found['hinge'], logistic(found['focal'])] + found['classes']
    for way in VALUE + CLASS:
        theta, last = walk(way, p, stray)
        ref.case(f'{way}, {name}', way=way, params={**p, 'stray': stray}, expect={'best': found[way], 'all': everything, 'walk': theta, 'loss': last},
                 near={'best': 1e-10, 'all': 1e-10, 'walk': 1e-9, 'loss': 1e-9})
ref.write()
