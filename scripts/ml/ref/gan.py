"""Reference values for the generative adversarial network: whole trainings in PyTorch that begin at the same first weights as the website's nets.

The first weights come out of model.js: a run is stopped at its first frame, before any step (needs node). A whole run tells which round
the website kept, the one whose made rows lay closest to the real ones: PyTorch stops after that round. The batches, the noise and the
places between real and made rows come from the website's generator of chance, written once more below. Everything else is PyTorch's own:
layers, losses, gradients (the penalties need the gradient of a gradient) and Adam. Make the file again when the first weights change.
"""
import _ref
import json
import math
import pathlib
import subprocess

import numpy as np
import torch
from torch import nn
from torch.nn import functional as F
import sets

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
ROOT = pathlib.Path(__file__).resolve().parents[3]
ref = _ref.Ref('gan', 'PyTorch')
ALL = 0xFFFFFFFF
FIRST = """
import { readFileSync } from 'node:fs'
import { runModel } from './src/ml/core/run.js'
import model from './src/ml/models/gan/model.js'
const { X, params, way, seed, data: more } = JSON.parse(readFileSync(0, 'utf8'))
const data = { ...more, X: Float64Array.from(X.flat()), n: X.length, d: X[0].length, columns: null }
const job = { data, params, way, seed, share: 0, look: false }, run = runModel(model, job)
for await (const frame of run) { if (frame.step === 0) run.stop() }
console.log(JSON.stringify({ theta: (await run.result).save().theta, round: (await runModel(model, job).result).save().round }))
"""


def hash_of(value):
    h = 0x811C9DC5
    for c in str(value):
        h = ((h ^ ord(c)) * 0x01000193) & ALL
    return h


class Chance:
    """core/rng.js: the generator sfc32, its forks, and normal numbers by the polar method."""

    def __init__(self, seed):
        self.root = h = seed & ALL
        out = []
        for _ in range(3):
            h = (h + 0x9E3779B9) & ALL
            z = ((h ^ (h >> 16)) * 0x21F0AAAD) & ALL
            z = ((z ^ (z >> 15)) * 0x735A2D97) & ALL
            out.append(z ^ (z >> 15))
        self.a, self.b, self.c, self.d, self.spare = *out, 1, None
        for _ in range(12):
            self.bits()

    def fork(self, label):
        return Chance(hash_of(f'{self.root}/{label}'))

    def bits(self):
        t = (self.a + self.b + self.d) & ALL
        self.d = (self.d + 1) & ALL
        self.a = self.b ^ (self.b >> 9)
        self.b = (self.c + (self.c << 3)) & ALL
        self.c = (((self.c << 21) | (self.c >> 11)) + t) & ALL
        return t

    def next(self):
        return self.bits() / 4294967296

    def normal(self):
        if self.spare is not None:
            s, self.spare = self.spare, None
            return s
        while True:
            u, v = self.next() * 2 - 1, self.next() * 2 - 1
            s = u * u + v * v
            if 0 < s < 1:
                f = math.sqrt(-2 * math.log(s) / s)
                self.spare = v * f
                return u * f

    def normals(self, m, k):
        return torch.tensor([[self.normal() for _ in range(k)] for _ in range(m)])


def website(**job):
    done = subprocess.run(['node', '--input-type=module', '-e', FIRST], cwd=ROOT, input=json.dumps(job), capture_output=True, text=True, encoding='utf8')
    if done.returncode:
        raise SystemExit(done.stderr)
    return json.loads(done.stdout)


def build(sizes, inside, theta, last=None):
    parts, at = [], 0
    for a, b in zip(sizes, sizes[1:]):
        layer = nn.Linear(a, b)
        layer.weight.data = theta[at:at + a * b].reshape(a, b).T.clone()
        layer.bias.data = theta[at + a * b:at + a * b + b].clone()
        at += a * b + b
        parts += [layer, inside()]
    parts[-1:] = [last] if last else []
    return nn.Sequential(*parts), at


def flat(net):
    return torch.cat([t for layer in net if isinstance(layer, nn.Linear) for t in (layer.weight.T.reshape(-1), layer.bias)])


def case(name, X, way, near=1e-9, seed=1, data=None, **params):
    X = np.asarray(X, float)
    n, d = X.shape
    p = {'rounds': 60, 'rate': 0.005, 'lead': 1, 'turns': 1, 'calm': 0.1, 'hold': 0.1, 'noise': 2, 'width': 12, 'size': 32, 'trap': False, **params}
    start = website(X=X.tolist(), params=p, way=way, seed=seed, data=data or {})
    theta = torch.tensor(start['theta'])
    G, cut = build([p['noise'], p['width'], p['width'], d], nn.ReLU, theta, nn.Tanh() if data else None)
    D, _ = build([d, p['width'], p['width'], 1], lambda: nn.LeakyReLU(0.2), theta[cut:])
    half = (data or {}).get('most', 16) / 2
    Z = torch.tensor((X - half) / half if data else (X - X.mean(0)) / X.std(0))
    chance, m, W = Chance(seed).fork('train').fork('rounds'), min(p['size'], n), way == 'wasserstein'
    betas = (0.0 if W else 0.5, 0.9)
    maker, judge = torch.optim.Adam(G.parameters(), lr=p['rate'], betas=betas), torch.optim.Adam(D.parameters(), lr=p['rate'] * p['lead'], betas=betas)
    caught = math.floor(p['rounds'] / 4 + 0.5) if p['trap'] else 0
    for k in range(1, start['round'] + 1):
        slow, fall = k <= caught, 1 - 0.9 * max(0, k - caught) / (p['rounds'] - caught)
        maker.param_groups[0]['lr'] = p['rate'] * fall
        judge.param_groups[0]['lr'] = p['rate'] * fall * (0.1 if slow else p['lead'])
        for _ in range(p['turns']):
            x = Z[[math.floor(chance.next() * n) for _ in range(m)]].requires_grad_()
            made = G(chance.normals(m, p['noise'])).detach()
            a, b = D(x), D(made)
            if way in ('original', 'nonsaturating'):
                loss = F.binary_cross_entropy_with_logits(a, torch.ones_like(a)) + F.binary_cross_entropy_with_logits(b, torch.zeros_like(b))
            elif way == 'squares':
                loss = F.mse_loss(a, torch.ones_like(a)) / 2 + F.mse_loss(b, torch.zeros_like(b)) / 2
            else:
                loss = b.mean() - a.mean()
                e = torch.tensor([[chance.next()] for _ in range(m)])
                mix = (e * x.detach() + (1 - e) * made).requires_grad_()
                slope, = torch.autograd.grad(D(mix).sum(), mix, create_graph=True)
                if not slow:
                    loss = loss + p['hold'] * ((slope.norm(dim=1) - 1) ** 2).mean()
            if not W and p['calm'] and not slow:
                slope, = torch.autograd.grad(a.sum(), x, create_graph=True)
                loss = loss + p['calm'] / 2 * slope.square().sum(1).mean()
            judge.zero_grad()
            loss.backward()
            judge.step()
        b = D(G(chance.normals(p['size'], p['noise'])))
        loss = {'original': lambda: torch.log(1 - torch.sigmoid(b)).mean(), 'nonsaturating': lambda: F.binary_cross_entropy_with_logits(b, torch.ones_like(b)),
                'squares': lambda: F.mse_loss(b, torch.ones_like(b)) / 2, 'wasserstein': lambda: -b.mean()}[way]()
        maker.zero_grad()
        loss.backward()
        maker.step()
    with torch.no_grad():
        out = D(Z)[:, 0]
        out = torch.sigmoid(out) if way in ('original', 'nonsaturating') else out
        print(f"{name}: round {start['round']} of {p['rounds']}")
        ref.case(name, X=X, way=way, params=p, seed=seed, data=data, expect={'theta': torch.cat([flat(G), flat(D)]), 'predict': out}, near=near)


ring = np.asarray(sets.load('ring-of-eight')['X'], float).reshape(-1, 2)[::4]
moons = np.asarray(sets.load('moons')['X'], float).reshape(-1, 2)[::3]
digits = sets.load('digits')
pictures = np.asarray(digits['X'], float).reshape(-1, 64)[:40]
chance = np.random.default_rng(5)
wide = chance.normal(size=(70, 5)) * [1, 10, 0.1, 1000, 1] + [0, 5, 0, -300, 1]
case('ring, non-saturating with the penalty', ring, 'nonsaturating')
case('ring, original loss, three steps of the judge', ring, 'original', turns=3, rounds=30)
case('moons, original loss without a penalty', moons, 'original', calm=0, lead=2)
case('moons, least squares', moons, 'squares', rate=0.002)
case('ring, Wasserstein with gradient penalty', ring, 'wasserstein', turns=3, rounds=30)
case('five columns of very different size, Wasserstein', wide, 'wasserstein', hold=1, noise=4, turns=2, rate=0.01, seed=7)
case('five columns, forget on purpose first', wide, 'nonsaturating', trap=True, lead=3, seed=3)
case('small pictures', pictures, 'nonsaturating', noise=6, width=8, rounds=20, data={'picture': [8, 8], 'most': 16})
ref.write()
