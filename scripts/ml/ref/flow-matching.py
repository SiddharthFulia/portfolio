"""Reference values for flow matching.

1. Without a net and with partners by chance, the points on the lines are a sum of bells at every time: scikit-learn's kernel density gives it.
2. The weights of a trained net are read out of model.js (needs node). PyTorch builds the same net, takes the exact trace of its derivative and solves
   the equation dx/dt = v in 400 small steps. The density of each row must be the same.
3. PyTorch trains nets of its own, with its own chance; scipy finds the near partners. Their mean squared miss must be as small.
"""
import _ref
import json
import math
import pathlib
import subprocess

import numpy as np
import torch
from scipy.optimize import linear_sum_assignment
from sklearn.neighbors import KernelDensity
from torch import nn
import sets

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
ROOT = pathlib.Path(__file__).resolve().parents[3]
ref = _ref.Ref('flow-matching', 'scikit-learn, scipy and PyTorch')
END = 0.99
TRAIN = """
import { readFileSync } from 'node:fs'
import { runModel } from './src/ml/core/run.js'
const { slug, X, params, way, seed } = JSON.parse(readFileSync(0, 'utf8')), model = (await import(`./src/ml/models/${slug}/model.js`)).default
const run = runModel(model, { data: { X: Float64Array.from(X.flat()), y: null, n: X.length, d: X[0].length, classes: null, columns: null }, params, way, seed, share: 0, look: false })
for await (const frame of run);
console.log(JSON.stringify((await run.result).save()))
"""


def trained(**job):
    done = subprocess.run(['node', '--input-type=module', '-e', TRAIN], cwd=ROOT, input=json.dumps(job), capture_output=True, text=True, encoding='utf8')
    if done.returncode:
        raise SystemExit(done.stderr)
    return json.loads(done.stdout)


def body(d, width):
    return nn.Sequential(nn.Linear(d + 6, width), nn.SiLU(), nn.Linear(width, width), nn.SiLU(), nn.Linear(width, d))


def told(net, x, t):
    """What the net says about the points x at the times t (one for each)."""
    t = t.reshape(-1, 1)
    waves = [f(math.pi * k * t) for k in (1, 2) for f in (torch.cos, torch.sin)]
    return net(torch.cat([x, 2 * t - 1, t.sqrt(), *waves], 1))


def filled(net, theta):
    theta, at = torch.tensor(theta), 0
    for layer in net:
        if isinstance(layer, nn.Linear):
            a, b = layer.in_features, layer.out_features
            layer.weight.data = theta[at:at + a * b].reshape(a, b).T.clone()
            layer.bias.data = theta[at + a * b:at + a * b + b].clone()
            at += a * b + b
    assert at == len(theta)
    return net


def density(speed, x, start, end, steps=400):
    """log p of the rows x: followed from start to end with Heun's method, where they are pure noise. speed(x, tau) is dx/dtau."""
    def look(x, tau):
        x = x.detach().requires_grad_(True)
        v = speed(x, tau)
        trace = sum(torch.autograd.grad(v[:, j].sum(), x, retain_graph=True)[0][:, j] for j in range(x.shape[1]))
        return v.detach(), trace.detach()
    h, total = (end - start) / steps, torch.zeros(len(x))
    for k in range(steps):
        v, trace = look(x, start + k * h)
        w, other = look(x + h * v, start + (k + 1) * h)
        x, total = x + h * (v + w) / 2, total + h * (trace + other) / 2
    return total - (x**2).sum(1) / 2 - x.shape[1] * math.log(2 * math.pi) / 2


# One leaf for all rows: cut into small ones, the tree of scikit-learn 1.8 is wrong for places ten bandwidths from any row (-31.8 for -47.2).
def kernel(name, X, test=None):
    X = np.asarray(X, float)
    scale, at = X.std(0), X if test is None else np.asarray(test, float)
    sharp = KernelDensity(bandwidth=1 - END, atol=0, rtol=0, leaf_size=10000).fit(END * (X - X.mean(0)) / scale)
    want = sharp.score_samples(END * (at - X.mean(0)) / scale) + X.shape[1] * math.log(END) - np.log(scale).sum()
    ref.case(name, X=X, way='rows', params={'steps': 5}, test=test, expect={'predict': want}, near=1e-9)


rng = np.random.default_rng(2)
moons = sets.load('moons')['X'][:90]
kernel('two moons, density of the points on the lines', moons)
kernel('two moons, other places', moons, test=moons[:40] + rng.normal(scale=0.1, size=(40, 2)))
kernel('four columns', rng.normal(size=(60, 4)) @ rng.normal(size=(4, 4)) + 3)

for way in ('straight', 'paired', 'again'):
    X = np.round(moons, 6)
    params = {'rounds': 150, 'width': 24, 'size': 32, 'steps': 5}
    kept = trained(slug='flow-matching', X=X.tolist(), params=params, way=way, seed=3)
    net, mean, scale = filled(body(2, 24), kept['theta']), torch.tensor(kept['mean']), torch.tensor(kept['scale'])
    want = density(lambda x, t: told(net, x, torch.full((len(x),), max(t, 0.0))), END * (torch.tensor(X[:30]) - mean) / scale, END, 0.0) + 2 * math.log(END) - scale.log().sum()
    ref.case(f'{way}: density along the flow, by PyTorch', X=X, way=way, params=params, seed=3, test=X[:30], expect={'predict': want}, near=0.02)

Z = torch.tensor((moons - moons.mean(0)) / moons.std(0))


def partners(z, near):
    """Noise for each row. near: the cheapest deal inside each team of 64."""
    e = torch.randn_like(z)
    if near:
        for k in range(0, len(z), 64):
            e[k:k + 64] = e[k:k + 64][linear_sum_assignment(torch.cdist(z[k:k + 64], e[k:k + 64]).numpy()**2)[1]]
    return e


for way in ('straight', 'paired'):
    found = []
    for seed in range(3):
        torch.manual_seed(seed)
        net = body(2, 64)

        def miss(z):
            e, t = partners(z, way == 'paired'), torch.rand(len(z), 1)
            return ((told(net, (1 - t) * e + t * z, t) - (z - e))**2).mean()

        adam = torch.optim.Adam(net.parameters(), lr=0.008)
        falling = torch.optim.lr_scheduler.CosineAnnealingLR(adam, 600)
        for _ in range(600):
            loss = miss(Z[torch.randint(len(Z), (64,))])
            adam.zero_grad()
            loss.backward()
            adam.step()
            falling.step()
        with torch.no_grad():
            found.append(float(miss(Z[torch.randint(len(Z), (64 * 250,))])))
    print(way, 'mean squared miss of three trainings in PyTorch:', np.round(found, 4))
    ref.case(f'{way}: as small a miss as a training in PyTorch', X=moons, way=way, params={'steps': 5}, expect={'score.miss': float(np.mean(found))}, same='score', near=0.05)
ref.write()
