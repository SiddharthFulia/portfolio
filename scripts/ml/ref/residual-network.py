"""Residual network against PyTorch: the same first weights, all rows in every step, 64 bits.

The first weights go to model.js as `data.start`. With and without the sums, short blocks, both bends, all three ways to step.
"""
import _ref
import math

import numpy as np
import torch
import torch.nn.functional as F

import sets

torch.set_default_dtype(torch.float64)
ref = _ref.Ref('residual-network', 'PyTorch ' + torch.__version__.split('+')[0])
RATES = {'adam': 0.01, 'momentum': 0.02, 'batch': 0.1}
NAMES = {'adam': 'pace', 'momentum': 'push', 'batch': 'rate'}


class Net(torch.nn.Module):
    def __init__(self, d, width, depth, k, sums, act, hop):
        super().__init__()
        self.into = torch.nn.Linear(d, width)
        self.blocks = torch.nn.ModuleList(torch.nn.Linear(width, width) for _ in range(depth))
        self.out = torch.nn.Linear(width, k)
        self.sums, self.act, self.hop = sums, getattr(torch, act), hop

    def forward(self, x):
        h = self.into(x)
        for block in self.blocks:
            g = self.act(block(h))
            h = h + self.hop * g if self.sums else g
        return self.out(h)

    def theta(self):                                     # W is inputs x outputs in model.js, PyTorch has it turned
        layers = [self.into, *self.blocks, self.out]
        return torch.cat([v.detach().reshape(-1) for layer in layers for v in (layer.weight.T, layer.bias)])


def case(name, data, pick, way, depth=6, width=5, sums=True, act='tanh', hop=1.0, rounds=10, fall=False, seed=0):
    X, y, classes = np.asarray(data['X'], float)[pick], np.asarray(data['y'], int)[pick], data['classes']
    scale = X.std(0)
    Z = torch.tensor((X - X.mean(0)) / np.where(scale > 0, scale, 1))
    torch.manual_seed(seed)
    net, rate = Net(X.shape[1], width, depth, len(classes), sums, act, hop), RATES[way]
    start = net.theta()
    go = torch.optim.Adam(net.parameters(), lr=rate) if way == 'adam' else torch.optim.SGD(net.parameters(), lr=rate, momentum=0.9 if way == 'momentum' else 0)
    for step in range(rounds):
        for group in go.param_groups:
            group['lr'] = 0.5 * rate * (1 + math.cos(math.pi * step / rounds)) if fall else rate
        go.zero_grad()
        F.cross_entropy(net(Z), torch.tensor(y)).backward()
        go.step()
    with torch.no_grad():
        P = torch.softmax(net(Z), 1)
    ref.case(name, X=X, y=y, classes=classes, way=way, data={'start': start}, near=1e-10, expect={'theta': net.theta(), 'proba': P, 'predict': P.argmax(1)},
             params={'depth': depth, 'width': width, 'sums': sums, 'act': act, 'hop': hop, NAMES[way]: rate, 'rounds': rounds, 'size': 512, 'fall': fall})


spirals, wine = sets.load('spirals'), sets.load('wine')
some = np.arange(0, 500, 6)
for way in RATES:
    case(f'spirals with sums, {way}', spirals, some, way)
case('spirals without sums', spirals, some, 'adam', sums=False)
case('20 short blocks, falling rate', spirals, some, 'adam', depth=20, width=4, hop=0.1, fall=True)
case('wine with ReLU, steps of 0.5', wine, np.arange(0, 178, 4), 'momentum', depth=3, width=6, act='relu', hop=0.5)
ref.write()
