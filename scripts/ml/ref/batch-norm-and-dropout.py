"""Reference values for batch norm, layer norm and dropout: whole trainings in PyTorch that begin at the first weights of the website's net.

The first weights and the rows kept aside come out of model.js: a run is stopped at its first frame, before any step (needs node). From there on
PyTorch works alone, with its own norms, gradients and SGD. Every batch is as large as the table, so the order of the rows is unimportant and every
digit can be compared, the kept means and variances too. With dropout chance differs, so there the net is compared with nothing dropped, and with
p = 0.5 by its quality. Make the file again when the first weights of the website change.
"""
import _ref
import json
import pathlib
import subprocess

import numpy as np
import torch
from torch import nn
import sets

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
ROOT = pathlib.Path(__file__).resolve().parents[3]
ref = _ref.Ref('batch-norm-and-dropout', 'PyTorch')
ACT = {'tanh': nn.Tanh, 'relu': nn.ReLU, 'sigmoid': nn.Sigmoid}
FIRST = """
import { readFileSync } from 'node:fs'
import { runModel } from './src/ml/core/run.js'
import model from './src/ml/models/batch-norm-and-dropout/model.js'
const { X, y, classes, params, way, seed } = JSON.parse(readFileSync(0, 'utf8'))
const data = { X: Float64Array.from(X.flat()), y: Float64Array.from(y), n: X.length, d: X[0].length, classes, columns: null }
const run = runModel(model, { data, params, way, seed, share: 0, look: false })
for await (const frame of run) { if (frame.step === 0) run.stop() }
const { save } = await run.result
console.log(JSON.stringify(save()))
"""


def first(**job):
    done = subprocess.run(['node', '--input-type=module', '-e', FIRST], cwd=ROOT, input=json.dumps(job), capture_output=True, text=True, encoding='utf8')
    if done.returncode:
        raise SystemExit(done.stderr)
    return json.loads(done.stdout)


def build(start):
    """The same net from PyTorch's layers, with the first weights of the website."""
    sizes, parts = start['sizes'], []
    for a, b in zip(sizes[:-2], sizes[1:-1]):
        parts.append(nn.Linear(a, b, bias=start['way'] != 'batch'))
        if start['way'] in ('batch', 'layer'):
            parts.append(nn.BatchNorm1d(b) if start['way'] == 'batch' else nn.LayerNorm(b))
        parts.append(ACT[start['act']]())
        if start['way'] == 'drop':
            parts.append(nn.Dropout(start['p']))
    net = nn.Sequential(*parts, nn.Linear(sizes[-2], sizes[-1]))
    theta, at = torch.tensor(start['theta']), 0
    for t, turned in pieces(net):
        t.data = (theta[at:at + t.numel()].reshape(t.T.shape).T if turned else theta[at:at + t.numel()].reshape(t.shape)).clone()
        at += t.numel()
    assert at == len(theta)
    return net


def pieces(net):
    for layer in net:
        if isinstance(layer, (nn.Linear, nn.BatchNorm1d, nn.LayerNorm)):
            yield layer.weight, isinstance(layer, nn.Linear)
            if layer.bias is not None:
                yield layer.bias, False


def case(name, X, y, way, classes, near=1e-9, **params):
    X, y = np.asarray(X, float), np.asarray(y, float)
    params = {'depth': 3, 'width': 8, 'act': 'tanh', 'rate': 0.1, 'rounds': 30, 'size': 512, 'p': 0, 'wrong': 0, 'shake': 0, **params}
    start = first(X=X.tolist(), y=y.tolist(), classes=classes, params=params, way=way, seed=1)
    net, aside = build(start), np.array(start['aside'], int)
    learn = np.setdiff1d(np.arange(len(y)), aside)
    mean, scale = X[learn].mean(0), X[learn].std(0)
    Z, t = torch.tensor((X - mean) / scale), torch.tensor(y).long()
    front = [p for p in (net[0].weight, net[0].bias) if p is not None]
    loss, walk = nn.CrossEntropyLoss(), torch.optim.SGD(net.parameters(), lr=params['rate'])
    long = lambda: sum((p.detach() ** 2).sum().item() for p in front)
    begin, paid = long(), 0.0
    for _ in range(params['rounds']):
        net.train()
        walk.zero_grad()
        loss(net(Z[learn]), t[learn]).backward()
        paid += params['rate'] ** 2 * sum((p.grad ** 2).sum().item() for p in front)
        walk.step()
    net.eval()
    with torch.no_grad():
        out = net(Z)
        ends = [loss(out[learn], t[learn]).item(), loss(out[aside], t[aside]).item()]
    expect = {'theta': torch.cat([(p.T if turned else p).reshape(-1) for p, turned in pieces(net)]).detach(), 'proba': out.softmax(1), 'mean': mean, 'scale': scale,
              f"curve.{params['rounds']}.1": ends[0], f"curve.{params['rounds']}.2": ends[1], 'lengths.start': begin, 'lengths.now': long(), 'lengths.steps': paid}
    if way == 'batch':
        expect['stats'] = [v for layer in net if isinstance(layer, nn.BatchNorm1d) for v in (layer.running_mean, layer.running_var)]
    if params['p'] > 0:                                   # other units are dropped here than there: only the quality can be compared
        right = (out.argmax(1) == t).double().mean().item()
        return ref.case(name, X=X, y=y, classes=classes, way=way, params=params, expect={'score.accuracy': right}, same='score', near=0.03)
    ref.case(name, X=X, y=y, classes=classes, way=way, params=params, expect=expect, near=near)


moons, iris, cancer = sets.load('moons'), sets.load('iris'), sets.load('breast-cancer')
for way in ('plain', 'batch', 'layer', 'drop'):
    case(f'{way}, moons, tanh', moons['X'][:80], moons['y'][:80], way, 2)
    case(f'{way}, iris, sigmoid, 5 layers', iris['X'], iris['y'], way, 3, act='sigmoid', depth=5, rate=0.3)
    case(f'{way}, breast cancer, relu', cancer['X'][:60], cancer['y'][:60], way, 2, act='relu', depth=2, width=12, rate=0.05)
torch.manual_seed(1)
case('half of the units dropped, by quality', cancer['X'][:120], cancer['y'][:120], 'drop', 2, act='relu', depth=2, width=32, rate=0.1, rounds=200, p=0.5)
ref.write()
