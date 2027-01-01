"""Reference values for the autoencoder. PyTorch trains the same nets from the same first weights, with the same order of rows and the same
noise, and scikit-learn's PCA says what the net without bends has to reach."""
import math

import _ref
import numpy as np
import torch
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
from _chance import training
import sets

torch.set_default_dtype(torch.float64)
ref, draw = _ref.Ref('autoencoder', 'PyTorch and scikit-learn'), np.random.default_rng(4)
T = torch.tensor
ACTS = {'relu': torch.relu, 'tanh': torch.tanh, 'gelu': torch.nn.functional.gelu}


def first(chance, sizes):
    """The start of nn.Linear: weights and fixed numbers even between -1/sqrt(inputs) and 1/sqrt(inputs)."""
    out = []
    for a, b in zip(sizes, sizes[1:]):
        for shape in ((a, b), (b,)):
            out.append(T([(2 * chance.next() - 1) / math.sqrt(a) for _ in range(math.prod(shape))]).reshape(shape).requires_grad_())
    return out


def run(x, w, act):
    for i in range(0, len(w), 2):
        x = x @ w[i] + w[i + 1]
        if i + 2 < len(w):
            x = ACTS[act](x)
    return x


def scaled(X, one):
    mean, each = X.mean(0), X.std(0)
    scale = np.full(X.shape[1], math.sqrt(X.var(0).mean())) if one else np.where(each > 0, each, 1)
    Z = (X - mean) / scale
    return T(Z), mean, scale, (Z ** 2).sum(1).mean()


def train(X, sizes, act, rounds, size, rate, noise=0.0, price=0.0, silent=False, one=False, decay=0.0, seed=1):
    chance = training(seed)
    Z, mean, scale, total = scaled(X, one)
    weights = chance.fork('weights').fork('start')
    into, back = first(weights, sizes), first(weights, sizes[::-1])
    go = torch.optim.Adam(into + back, lr=rate, weight_decay=decay)
    n, d = X.shape
    order, turn, dust, step = list(range(n)), chance.fork('order'), chance.fork('noise'), 0
    steps = rounds * math.ceil(n / size)
    middle = lambda x: torch.relu(run(x, into, act)) if silent else run(x, into, act)
    for _ in range(rounds):
        turn.shuffle(order)
        for a in range(0, n, size):
            x = Z[order[a:a + size]]
            seen = x + T([noise * dust.normal() for _ in range(x.numel())]).reshape(x.shape) if noise else x
            z = middle(seen)
            loss = ((run(z, back, act) - x) ** 2).sum(1).mean() / total
            if silent:
                loss = loss + price * (z * (back[0] ** 2).sum(1).add(1e-12).sqrt()).sum(1).mean() / math.sqrt(total)
            for g in go.param_groups:
                g['lr'] = 0.5 * rate * (1 + math.cos(math.pi * step / steps))
            step += 1
            go.zero_grad()
            loss.backward()
            go.step()
    with torch.no_grad():
        z = middle(Z)
        e = run(z, back, act) - Z
    return {'theta': torch.cat([w.detach().reshape(-1) for w in into + back]), 'space': z, 'score.kept': 1 - float((e ** 2).sum() / (Z ** 2).sum()),
            'score.rebuild': float(((e.numpy() * scale) ** 2).mean())}


X = np.round(draw.normal(size=(60, 7)) @ draw.normal(size=(7, 7)) + np.sin(3 * draw.normal(size=(60, 1))), 3)
small = dict(rounds=6, size=16, rate=0.01)
for act in ACTS:
    ref.case(f'two hidden layers, {act}', X=X, way='bends', params={'middle': 2, 'width': 10, 'depth': 2, 'act': act, **small}, expect=train(X, [7, 10, 5, 2], act, **small), near=1e-9)
ref.case('one scale for all columns, weight decay', X=X, way='bends', params={'middle': 3, 'width': 8, 'depth': 1, 'act': 'tanh', 'scale': 'one', 'decay': 0.01, **small}, expect=train(X, [7, 8, 3], 'tanh', one=True, decay=0.01, **small), near=1e-9)
ref.case('noise on the input', X=X, way='noisy', params={'middle': 2, 'width': 8, 'depth': 1, 'act': 'gelu', 'noise': 0.5, **small}, expect=train(X, [7, 8, 2], 'gelu', noise=0.5, **small), near=1e-9)
ref.case('a price for every unit that speaks', X=X, way='sparse', params={'units': 20, 'price': 0.1, **small}, expect=train(X, [7, 20], 'relu', silent=True, price=0.1, **small), near=1e-9)


def plain(X, k, steps, pace, start, seed=1):
    """Gradient descent without bends, the gradients from PyTorch."""
    Z, mean, scale, total = scaled(X, False)
    d, c = X.shape[1], training(seed).fork('weights')
    top = float(torch.linalg.eigvalsh(Z.T @ Z / len(Z))[-1])
    w = [[], []]
    for _ in range(d * k):
        for part in w:
            part.append(start * c.normal() / math.sqrt(d))
    W, D = T(w[0]).reshape(d, k).requires_grad_(), T(w[1]).reshape(k, d).requires_grad_()
    for _ in range(steps):
        gW, gD = torch.autograd.grad(((Z @ W @ D - Z) ** 2).sum(1).mean() / 2, [W, D])
        with torch.no_grad():
            W -= pace / top * gW
            D -= pace / top * gD
    return {'theta': torch.cat([W.detach().reshape(-1), torch.zeros(k), D.detach().reshape(-1), torch.zeros(d)]), 'space': Z @ W.detach()}


ref.case('no bends, the first 40 steps', X=X, way='linear', params={'middle': 2, 'steps': 40, 'pace': 0.3, 'start': 0.1}, expect=plain(X, 2, 40, 0.3, 0.1), near=1e-9)
digits = np.reshape(sets.load('digits')['X'], (-1, 64))[:200]
# the last direction of the seven columns has 0.07 % of the variance of the first: weights along it get almost no gradient, so the last digits come slowly
for name, rows, k, one, near in [('seven columns', X, 2, False, 1e-7), ('200 digits', digits, 2, True, 1e-9), ('200 digits', digits, 6, True, 1e-9)]:
    Z, mean, scale, total = scaled(rows, one)
    p = PCA(k).fit(Z.numpy())
    again = p.inverse_transform(p.transform(Z.numpy())) * scale + mean
    ref.case(f'no bends against PCA with {k} directions, {name}', X=rows, way='linear', params={'middle': k, 'steps': 5000, 'pace': 0.5, 'scale': 'one' if one else 'each'},
             expect={'score.kept': p.explained_variance_ratio_.sum(), 'score.rebuild': ((again - rows) ** 2).mean()}, near=near)
ref.write()
