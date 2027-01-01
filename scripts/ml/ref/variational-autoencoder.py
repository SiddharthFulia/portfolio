"""Reference values for the variational autoencoder. PyTorch trains the same nets from the same first weights, with the same order of rows and
the same noise, its gradients with and without the trick. Without hidden layers the best bound is known exactly: the likelihood of
probabilistic PCA (Tipping and Bishop 1999)."""
import math

import _ref
import numpy as np
import torch
from _chance import training
import sets

torch.set_default_dtype(torch.float64)
ref, draw = _ref.Ref('variational-autoencoder', 'PyTorch, and probabilistic PCA'), np.random.default_rng(6)
T, FLOOR = torch.tensor, 1e-4
ACTS = {'relu': torch.relu, 'tanh': torch.tanh, 'gelu': torch.nn.functional.gelu}


def first(chance, sizes, act):
    """The start of net.mlp: He for layers that relu or gelu follow, Xavier for the last one and for tanh."""
    out = []
    for i, (a, b) in enumerate(zip(sizes, sizes[1:])):
        if act != 'tanh' and i + 2 < len(sizes):
            w = [math.sqrt(2 / a) * chance.normal() for _ in range(a * b)]
        else:
            w = [math.sqrt(6 / (a + b)) * (2 * chance.next() - 1) for _ in range(a * b)]
        out += [T(w).reshape(a, b).requires_grad_(), torch.zeros(b, requires_grad=True)]
    return out


def run(x, w, act):
    for i in range(0, len(w), 2):
        x = x @ w[i] + w[i + 1]
        if i + 2 < len(w):
            x = ACTS[act](x)
    return x


def scaled(X, one):
    mean = X.mean(0)
    scale = np.full(X.shape[1], math.sqrt(X.var(0).mean())) if one else X.std(0)
    return T((X - mean) / scale), mean, scale


def train(X, sizes, act, rounds, size, rate, way='usual', beta=1.0, warm=0.5, one=False, seed=1):
    chance, k = training(seed), sizes[-1]
    Z, mean, scale = scaled(X, one)
    n, d = X.shape
    weights = chance.fork('weights')
    into, back, spread = first(weights, [*sizes[:-1], 2 * k], act), first(weights, sizes[::-1], act), torch.zeros(1, requires_grad=True)
    go = torch.optim.Adam([*into, *back, spread], lr=rate)
    order, turn, dust, step, steps = list(range(n)), chance.fork('order'), chance.fork('noise'), 0, rounds * math.ceil(n / size)
    for _ in range(rounds):
        turn.shuffle(order)
        for a in range(0, n, size):
            x = Z[order[a:a + size]]
            h = run(x, into, act)
            q = torch.distributions.Normal(h[:, :k], torch.exp(h[:, k:].clamp(-20, 8) / 2))
            e = T([dust.normal() for _ in range(len(x) * k)]).reshape(len(x), k)
            z = q.loc + q.scale * e
            if way == 'score':
                z = z.detach()
            p = torch.distributions.Normal(run(z, back, act), (FLOOR + spread.exp()).sqrt())
            f = -p.log_prob(x).sum(1)
            kl = torch.distributions.kl_divergence(q, torch.distributions.Normal(0.0, 1.0)).sum(1).mean()
            weight = beta * min(1, step / (warm * steps)) if way == 'warm' else beta
            loss = f.mean() + weight * kl
            if way == 'score':
                with torch.no_grad():
                    better = f - (f.sum() - f) / (len(x) - 1)
                loss = loss + (better * q.log_prob(z).sum(1)).mean()
            for g in go.param_groups:
                g['lr'] = 0.5 * rate * (1 + math.cos(math.pi * step / steps))
            step += 1
            go.zero_grad()
            loss.backward()
            go.step()
    with torch.no_grad():
        mu = run(Z, into, act)[:, :k]
        e = run(mu, back, act) - Z
    return {'theta': torch.cat([w.detach().reshape(-1) for w in [*into, *back, spread]]), 'space': mu, 'score.kept': 1 - float((e ** 2).sum() / (Z ** 2).sum()),
            'score.rebuild': float(((e.numpy() * scale) ** 2).mean())}


X = np.round(draw.normal(size=(60, 7)) @ draw.normal(size=(7, 7)) + np.sin(3 * draw.normal(size=(60, 1))), 3)
small = dict(rounds=6, size=16, rate=0.01)
for act in ACTS:
    ref.case(f'two hidden layers, {act}', X=X, way='usual', params={'middle': 2, 'width': 10, 'depth': 2, 'act': act, **small}, expect=train(X, [7, 10, 5, 2], act, **small), near=1e-9)
ref.case('one scale for all columns, three numbers, a higher price', X=X, way='usual', params={'middle': 3, 'width': 8, 'depth': 1, 'act': 'tanh', 'scale': 'one', 'beta': 2.5, **small}, expect=train(X, [7, 8, 3], 'tanh', one=True, beta=2.5, **small), near=1e-9)
ref.case('the price comes in slowly', X=X, way='warm', params={'middle': 2, 'width': 8, 'depth': 1, 'act': 'gelu', 'warm': 0.6, **small}, expect=train(X, [7, 8, 2], 'gelu', way='warm', warm=0.6, **small), near=1e-9)
ref.case('without the trick', X=X, way='score', params={'middle': 2, 'width': 8, 'depth': 1, 'act': 'relu', **small}, expect=train(X, [7, 8, 2], 'relu', way='score', **small), near=1e-9)


def likelihood(X, k, one):
    """The greatest mean log likelihood of probabilistic PCA: the best bound that a net without hidden layers can reach."""
    Z = scaled(X, one)[0].numpy()
    values, d = np.linalg.eigvalsh(Z.T @ Z / len(Z))[::-1], X.shape[1]
    rest = values[k:].mean()
    return -0.5 * (d * math.log(2 * math.pi) + np.log(values[:k]).sum() + (d - k) * math.log(rest) + d)


digits = np.reshape(sets.load('digits')['X'], (-1, 64))[:400]
for name, rows, k, one in [('seven columns', X, 2, False), ('400 digits', digits, 2, True), ('400 digits', digits, 6, True)]:
    ref.case(f'no hidden layer against probabilistic PCA with {k} directions, {name}', X=rows, way='usual', same='score', params={'middle': k, 'depth': 0, 'rounds': 500, 'size': 32, 'rate': 0.02, 'scale': 'one' if one else 'each'},
             expect={'score.bound': likelihood(rows, k, one)}, near=0.1)
ref.write()
