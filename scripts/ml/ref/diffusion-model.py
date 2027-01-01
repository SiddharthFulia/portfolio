"""Reference values for the diffusion model.

1. Without a net the noisy rows are a sum of bells, which is a kernel density estimate: scikit-learn gives it, for every noise schedule.
2. The weights of a trained net are read out of model.js (needs node). PyTorch builds the same net, takes the exact trace of its derivative and solves
   the flow equation in 400 small steps. The density of each row must be the same.
3. PyTorch trains nets of its own, with its own chance. Their mean squared miss must be as small.
"""
import _ref
import json
import math
import pathlib
import subprocess

import numpy as np
import torch
from sklearn.neighbors import KernelDensity
from torch import nn
import sets

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
ROOT = pathlib.Path(__file__).resolve().parents[3]
ref = _ref.Ref('diffusion-model', 'scikit-learn and PyTorch')
S0 = 0.008 / 1.008 * math.pi / 2
S1 = math.acos(math.exp(-5.025) * math.cos(S0)) - S0
GROWN = {'linear': lambda t: 0.1 * t + 9.95 * t**2, 'cosine': lambda t: 2 * math.log(math.cos(S0) / math.cos(S0 + S1 * t)), 'steady': lambda t: 10.05 * t}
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


def mix(schedule, t):
    B = GROWN[schedule](t)
    return math.exp(-B / 2), math.sqrt(-math.expm1(-B))


def time_at(schedule, angle):
    """The time at which noise and row are mixed like the sine and cosine of this angle."""
    low, high = 0.0, 1.0
    for _ in range(60):
        t = (low + high) / 2
        a, s = mix(schedule, t)
        low, high = (t, high) if math.atan2(s, a) < angle else (low, t)
    return t


def body(d, width):
    return nn.Sequential(nn.Linear(d + 6, width), nn.SiLU(), nn.Linear(width, width), nn.SiLU(), nn.Linear(width, d))


def told(net, x, t, skip):
    """What the net says about the points x at the times t (one for each)."""
    t = t.reshape(-1, 1)
    waves = [f(math.pi * k * t) for k in (1, 2) for f in (torch.cos, torch.sin)]
    y = net(torch.cat([x, 2 * t - 1, t.sqrt(), *waves], 1))
    return x + y if skip else y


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
def kernel(name, X, schedule='linear', test=None, **more):
    X = np.asarray(X, float)
    scale = X.std(0) if not more.get('data') else np.full(X.shape[1], math.sqrt(((X - X.mean(0))**2).mean()))
    a, s = mix(schedule, 0.01)
    at = X if test is None else np.asarray(test, float)
    sharp = KernelDensity(bandwidth=s, atol=0, rtol=0, leaf_size=10000).fit(a * (X - X.mean(0)) / scale)
    want = sharp.score_samples(a * (at - X.mean(0)) / scale) + X.shape[1] * math.log(a) - np.log(scale).sum()
    ref.case(name, X=X, way='rows', params={'schedule': schedule, 'steps': 5}, test=test, expect={'predict': want}, near=1e-9, **more)


rng = np.random.default_rng(2)
moons = sets.load('moons')['X'][:90]
kernel('two moons, density of the noisy rows', moons)
kernel('two moons, cosine schedule, other places', moons, 'cosine', test=rng.normal(size=(40, 2)))
kernel('four columns, constant noise', rng.normal(size=(60, 4)) @ rng.normal(size=(4, 4)) + 3, 'steady')

for way in ('noise', 'velocity', 'clean'):
    X = np.round(moons, 6)
    params = {'rounds': 150, 'width': 24, 'size': 32, 'steps': 5, 'schedule': 'cosine' if way == 'clean' else 'linear'}
    kept = trained(slug='diffusion-model', X=X.tolist(), params=params, way=way, seed=3)
    net, schedule = filled(body(2, 24), kept['theta']), params['schedule']
    mean, scale = torch.tensor(kept['mean']), torch.tensor(kept['scale'])

    def speed(x, angle):                                   # dx/dangle = a * noise - s * row, the velocity
        t, a, s = time_at(schedule, angle), math.cos(angle), math.sin(angle)
        y = told(net, x, torch.full((len(x),), t), way == 'noise')
        if way == 'velocity':
            return y
        noise, row = (y, (x - s * y) / a) if way == 'noise' else ((x - a * y) / s, y)
        return a * noise - s * row

    a, s = mix(schedule, 0.01)
    want = density(speed, a * (torch.tensor(X[:30]) - mean) / scale, math.atan2(s, a), 1.47) + 2 * math.log(a) - scale.log().sum()
    ref.case(f'guess the {way}: density along the flow, by PyTorch', X=X, way=way, params=params, seed=3, test=X[:30], expect={'predict': want}, near=0.02)

Z = torch.tensor((moons - moons.mean(0)) / moons.std(0))
for way in ('noise', 'velocity', 'clean'):
    found = []
    for seed in range(3):
        torch.manual_seed(seed)
        net = body(2, 64)

        def miss(z):
            t, e = torch.rand(len(z), 1), torch.randn_like(z)
            B = 0.1 * t + 9.95 * t**2
            a, s = torch.exp(-B / 2), torch.sqrt(-torch.expm1(-B))
            return ((told(net, a * z + s * e, t, way == 'noise') - {'noise': e, 'velocity': a * e - s * z, 'clean': z}[way])**2).mean()

        adam = torch.optim.Adam(net.parameters(), lr=0.008)
        falling = torch.optim.lr_scheduler.CosineAnnealingLR(adam, 600)
        for _ in range(600):
            loss = miss(Z[torch.randint(len(Z), (64,))])
            adam.zero_grad()
            loss.backward()
            adam.step()
            falling.step()
        with torch.no_grad():
            found.append(float(miss(Z.repeat(200, 1))))
    print(way, 'mean squared miss of three trainings in PyTorch:', np.round(found, 4))
    ref.case(f'guess the {way}: as small a miss as a training in PyTorch', X=moons, way=way, params={'steps': 5}, expect={'score.miss': float(np.mean(found))}, same='score', near=0.03)
ref.write()
