"""Reference values for the neural network: whole trainings in PyTorch that begin at the same first weights as the website's net.

The first weights come out of model.js: a run is stopped at its first frame, before any step (needs node). From there on PyTorch works alone,
with its own layers, gradients and optimisers. Batches as large as the table make the order of the rows unimportant, so every digit can be compared.
One case compares the quality with small batches, where chance differs. Make the file again when the first weights of the website change.
"""
import _ref
import json
import math
import pathlib
import subprocess

import numpy as np
import torch
from torch import nn
import sets

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
ROOT = pathlib.Path(__file__).resolve().parents[3]
ref = _ref.Ref('neural-network', 'PyTorch')
ACT = {'tanh': nn.Tanh, 'relu': nn.ReLU, 'gelu': nn.GELU, 'sigmoid': nn.Sigmoid}
FIRST = """
import { readFileSync } from 'node:fs'
import { runModel } from './src/ml/core/run.js'
import model from './src/ml/models/neural-network/model.js'
const { X, y, classes, params, way, seed } = JSON.parse(readFileSync(0, 'utf8'))
const data = { X: Float64Array.from(X.flat()), y: Float64Array.from(y), n: X.length, d: X[0].length, classes, columns: null }
const run = runModel(model, { data, params, way, seed, share: 0, look: false })
for await (const frame of run) { if (frame.step === 0) run.stop() }
const { steps, save } = await run.result
console.log(JSON.stringify(save()))
"""


def first_weights(**job):
    done = subprocess.run(['node', '--input-type=module', '-e', FIRST], cwd=ROOT, input=json.dumps(job), capture_output=True, text=True, encoding='utf8')
    if done.returncode:
        raise SystemExit(done.stderr)
    return json.loads(done.stdout)


def build(sizes, act, theta=None):
    parts = []
    for i, (a, b) in enumerate(zip(sizes, sizes[1:])):
        parts += [nn.Linear(a, b)] + ([ACT[act]()] if i < len(sizes) - 2 else [])
    net, at = nn.Sequential(*parts), 0
    if theta is not None:
        theta = torch.tensor(theta, dtype=torch.float64)
        for layer in net:
            if isinstance(layer, nn.Linear):
                a, b = layer.in_features, layer.out_features
                layer.weight.data = theta[at:at + a * b].reshape(a, b).T.clone()
                layer.bias.data = theta[at + a * b:at + a * b + b].clone()
                at += a * b + b
        assert at == len(theta)
    return net


def flat(net):
    return torch.cat([t for layer in net if isinstance(layer, nn.Linear) for t in (layer.weight.T.reshape(-1), layer.bias)])


def case(name, X, y, way, classes=None, near=1e-9, seed=1, **params):
    X, y = np.asarray(X, float).reshape(len(y), -1), np.asarray(y, float)
    params = {'depth': 2, 'width': 12, 'act': 'tanh', 'rate': 0.1, 'pace': 0.01, 'beta': 0.9, 'rounds': 40, 'size': 512, 'fall': True, 'decay': 0, **params}
    start = first_weights(X=X.tolist(), y=y.tolist(), classes=classes, params=params, way=way, seed=seed)
    net = build(start['sizes'], params['act'], start['theta'])
    Z = torch.tensor((X - X.mean(0)) / X.std(0))
    base, unit = (0.0, 1.0) if classes else (y.mean(), y.std())
    t = torch.tensor(y).long() if classes else torch.tensor((y - base) / unit)
    rate = params['pace'] if way == 'adam' else params['rate']
    if way == 'adam':
        walk = torch.optim.Adam(net.parameters(), lr=rate, weight_decay=params['decay'])
    else:
        walk = torch.optim.SGD(net.parameters(), lr=rate, momentum=params['beta'] if way == 'momentum' else 0, weight_decay=params['decay'])
    for k in range(params['rounds']):
        for group in walk.param_groups:
            group['lr'] = rate if way == 'descent' or not params['fall'] else rate / 2 * (1 + math.cos(math.pi * k / params['rounds']))
        walk.zero_grad()
        out = net(Z)
        loss = nn.functional.cross_entropy(out, t) if classes else nn.functional.mse_loss(out[:, 0], t) / 2
        loss.backward()
        walk.step()
    with torch.no_grad():
        out = net(Z)
        expect = {'theta': flat(net)}
        if classes:
            P = torch.softmax(out, 1)
            expect.update(predict=P.argmax(1), proba=P)
        else:
            expect['predict'] = out[:, 0] * unit + base
    ref.case(name, X=X, y=y, classes=classes, way=way, params=params, seed=seed, expect=expect, near=near)


moons, curve = sets.load('moons'), sets.load('curve')
A, a = np.asarray(moons['X'], float).reshape(-1, 2)[:120], np.asarray(moons['y'])[:120]
B, b = np.asarray(curve['X'], float).reshape(-1, 1), np.asarray(curve['y'], float)
rng = np.random.default_rng(3)
C = rng.normal(size=(90, 4)) * [1, 10, 0.1, 1000] + [0, 5, 0, -300]
c = np.arange(90) % 3
C[:, 0] += c * 1.5
two, three = ['a', 'b'], ['a', 'b', 'c']
case('moons, gradient descent', A, a, 'descent', two)
case('moons, all rows in a batch, rate falls', A, a, 'batch', two, act='relu', width=8)
case('moons, momentum with weight decay', A, a, 'momentum', two, decay=0.01, act='gelu')
case('moons, Adam with weight decay', A, a, 'adam', two, decay=0.01)
case('three classes, columns of very different size, four layers', C, c, 'adam', three, depth=4, width=5, act='sigmoid', fall=False)
case('three classes, one layer', C, c, 'descent', three, depth=1, width=16, act='relu', rate=0.5)
case('a number, Adam', B, b, 'adam', width=16)
case('a number, momentum', B, b, 'momentum', act='gelu', seed=7)

# small batches: another chance, so only the quality can be compared
torch.manual_seed(0)
X, y = np.asarray(moons['X'], float).reshape(-1, 2), np.asarray(moons['y'])
Z, t, net = torch.tensor((X - X.mean(0)) / X.std(0)), torch.tensor(y).long(), build([2, 12, 12, 2], 'tanh')
walk = torch.optim.Adam(net.parameters(), lr=0.01)
for k in range(150):
    for rows in torch.randperm(len(t)).split(16):
        walk.zero_grad()
        nn.functional.cross_entropy(net(Z[rows]), t[rows]).backward()
        walk.step()
right = (net(Z).argmax(1) == t).double().mean().item()
ref.case('moons, small batches, as many right as PyTorch', X=X, y=y, classes=two, way='adam', expect={'score.accuracy': right}, same='score', near=0.01)
ref.write()
