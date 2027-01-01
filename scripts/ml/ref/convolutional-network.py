"""Convolutional network against PyTorch: the same first weights, all rows in every step, 64 bits.

The first weights go to model.js as `data.start`. With all rows in one batch their order does not matter, so the weights after several
steps must be the same number for number: forward pass, backward pass, pooling, all three ways to step, and the falling rate.
"""
import _ref
import math

import numpy as np
import torch
import torch.nn.functional as F

import sets

torch.set_default_dtype(torch.float64)
ref = _ref.Ref('convolutional-network', 'PyTorch ' + torch.__version__.split('+')[0])
RATES = {'adam': 0.01, 'momentum': 0.02, 'batch': 0.1}
NAMES = {'adam': 'pace', 'momentum': 'push', 'batch': 'rate'}


def case(name, X, y, classes, way, w, h, filters=3, window=3, pool='max', fall=False, rounds=6, test=None, most=None, seed=0):
    rng = np.random.default_rng(seed)
    X, y, k, row = np.asarray(X, float), np.asarray(y, int), len(classes), h == 1
    if row:                                              # a table: every column on a scale of its own
        mean, scale = X.mean(0), X.std(0)
    else:
        mean, scale = 0.0, float(most)

    def size(kernel, across):                            # model.js: a picture keeps its size, a single row gets shorter
        return (1, min(kernel, across)) if row else (kernel, kernel)
    pad = 0 if row else (window - 1) // 2
    k1 = size(window, w)
    h1, w1 = (1, w - k1[1] + 1) if row else (h, w)
    cut1 = (min(2, h1), min(2, w1))
    h2, w2 = h1 // cut1[0], w1 // cut1[1]
    k2 = size(window, w2)
    h3, w3 = (1, w2 - k2[1] + 1) if row else (h2, w2)
    cut2 = (min(2, h3), min(2, w3))
    flat = 2 * filters * (h3 // cut2[0]) * (w3 // cut2[1])

    shapes = [(filters, 1, *k1), (filters,), (2 * filters, filters, *k2), (2 * filters,), (flat, k), (k,)]
    start = [0.3 * rng.normal(size=s) if len(s) > 1 else 0.1 * rng.normal(size=s) for s in shapes]
    A, a, B, b, W, c = parts = [torch.tensor(v, requires_grad=True) for v in start]
    squeeze = F.avg_pool2d if pool == 'mean' else F.max_pool2d

    def net(rows):
        z = torch.tensor((np.asarray(rows, float) - mean) / scale).reshape(-1, 1, h, w)
        z = squeeze(F.relu(F.conv2d(z, A, a, padding=pad)), cut1)
        z = squeeze(F.relu(F.conv2d(z, B, b, padding=pad)), cut2)
        return z.flatten(1) @ W + c

    rate = RATES[way]
    go = torch.optim.Adam(parts, lr=rate) if way == 'adam' else torch.optim.SGD(parts, lr=rate, momentum=0.9 if way == 'momentum' else 0)
    for step in range(rounds):
        for group in go.param_groups:
            group['lr'] = 0.5 * rate * (1 + math.cos(math.pi * step / rounds)) if fall else rate
        go.zero_grad()
        F.cross_entropy(net(X), torch.tensor(y)).backward()
        go.step()
    test = X if test is None else test
    with torch.no_grad():
        P = torch.softmax(net(test), 1)
    theta = torch.cat([p.detach().reshape(-1) for p in parts])
    data = {'start': np.concatenate([v.reshape(-1) for v in start])} | ({} if row else {'picture': [w, h], 'most': most})
    ref.case(name, X=X, y=y, classes=classes, way=way, test=test, data=data, near=1e-10, expect={'theta': theta, 'proba': P, 'predict': P.argmax(1)},
             params={'filters': filters, 'window': str(window), 'pool': pool, NAMES[way]: rate, 'rounds': rounds, 'size': 512, 'fall': fall, 'aside': 0})


digits, wine = sets.load('digits'), sets.load('wine')
X, y, names = digits['X'], digits['y'], digits['classes']
for way in RATES:
    case(f'digits, {way}', X[:40], y[:40], names, way, 8, 8, test=X[40:60], most=16)
case('digits, mean of the cells, filters of 5 x 5, falling rate', X[60:100], y[60:100], names, 'adam', 8, 8, filters=2, window=5, pool='mean', fall=True, test=X[100:115], most=16)
rng = np.random.default_rng(3)
case('pictures 7 wide and 5 high, odd sizes', rng.integers(0, 10, (30, 35)), np.arange(30) % 3, ['a', 'b', 'c'], 'momentum', 7, 5, filters=4, most=9)
pick = np.arange(0, len(wine['X']), 5)
case('a table of 13 columns, read as one row', wine['X'][pick], wine['y'][pick], wine['classes'], 'batch', 13, 1, filters=4, rounds=12)
ref.write()
