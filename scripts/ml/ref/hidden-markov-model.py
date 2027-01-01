"""Short sequences: every path of hidden states is written down and added up, so nothing of the recursions is needed.
Long ones: forward and backward in logarithms with scipy, slopes by PyTorch."""
import _ref
from itertools import product

import numpy as np
import torch
from scipy.special import logsumexp

import sets


def tilted(x, K, S):
    """The first tables of the setting `tilted`."""
    A = np.full((K, K), 0.2 / (K - 1))
    np.fill_diagonal(A, 0.8)
    often = np.bincount(x, minlength=S) / len(x) + 0.01 / S
    B = often * np.exp(4 * np.outer(np.arange(K) / (K - 1) - 0.5, np.arange(S) / (S - 1) - 0.5))
    return np.full(K, 1 / K), A / A.sum(1, keepdims=True), B / B.sum(1, keepdims=True)


def rows(counts, old):
    s = counts.sum(-1, keepdims=True)
    return np.where(s > 0, counts / np.where(s > 0, s, 1), old)


class Paths:
    """All K^n paths with their chances."""
    def __init__(self, x, pi, A, B):
        K, n = len(pi), len(x)
        self.x, self.K, self.S = x, K, B.shape[1]
        self.z = np.array(list(product(range(K), repeat=n)))
        self.p = pi[self.z[:, 0]] * np.prod(A[self.z[:, :-1], self.z[:, 1:]], axis=1) * np.prod(B[self.z, x], axis=1)

    def bits(self):
        return -np.log2(self.p.sum()) / len(self.x)

    def best(self):
        top = np.sort(self.p)
        assert top[-1] > top[-2] * (1 + 1e-9), 'two best paths'
        return self.z[self.p.argmax()]

    def counts(self, weight):
        first, change, show = np.zeros(self.K), np.zeros((self.K, self.K)), np.zeros((self.K, self.S))
        np.add.at(first, self.z[:, 0], weight)
        for t in range(len(self.x)):
            np.add.at(show, (self.z[:, t], self.x[t]), weight)
            if t:
                np.add.at(change, (self.z[:, t - 1], self.z[:, t]), weight)
        return first, change, show


def passes(x, pi, A, B):
    """Forward and backward in logarithms: the logarithm of P(x), chances of the states, expected steps."""
    with np.errstate(divide='ignore'):
        lp, la, lb = np.log(pi), np.log(A), np.log(B)
    n, K = len(x), len(pi)
    f, b = np.zeros((n, K)), np.zeros((n, K))
    f[0] = lp + lb[:, x[0]]
    for t in range(1, n):
        f[t] = logsumexp(f[t - 1][:, None] + la, axis=0) + lb[:, x[t]]
    for t in range(n - 2, -1, -1):
        b[t] = logsumexp(la + lb[:, x[t + 1]] + b[t + 1], axis=1)
    L = logsumexp(f[-1])
    gamma = np.exp(f + b - L)
    xi = np.exp(f[:-1, :, None] + la + (lb[:, x[1:]].T + b[1:])[:, None, :] - L).sum(0)
    return L, gamma, xi


def viterbi(x, pi, A, B):
    with np.errstate(divide='ignore'):
        lp, la, lb = np.log(pi), np.log(A), np.log(B)
    d, back = lp + lb[:, x[0]], []
    for t in range(1, len(x)):
        v = d[:, None] + la
        back.append(v.argmax(0))
        d = v.max(0) + lb[:, x[t]]
    z = [int(d.argmax())]
    for m in back[::-1]:
        z.append(int(m[z[-1]]))
    return np.array(z[::-1])


def learn(x, tables, rounds):
    pi, A, B = tables
    for _ in range(rounds):
        _, gamma, xi = passes(x, pi, A, B)
        show = np.array([gamma[x == s].sum(0) for s in range(B.shape[1])]).T
        pi, A, B = gamma[0], rows(xi, A), rows(show, B)
    return pi, A, B


def expect(tables, bits, path):
    return {'first': tables[0], 'change': tables[1], 'show': tables[2], 'score.surprise': bits, 'bits': bits, 'predict': path}


r = _ref.Ref('hidden-markov-model', 'all paths by hand, scipy and PyTorch')
dice, weather = sets.load('dice'), sets.load('weather')
column = lambda S: [{'name': 'seen', 'kind': 'class', 'classes': [f'sign {i + 1}' for i in range(S)]}]
take = lambda d, a, b: (np.asarray(d['X'], int).ravel()[a:b], np.asarray(d['y'], int).ravel()[a:b])

# all paths, states known
for name, d, K, S, a, n in [('dice', dice, 2, 6, 20, 14), ('weather', weather, 3, 3, 0, 9)]:
    x, y = take(d, a, a + n)
    first, change, show = np.zeros(K), np.zeros((K, K)), np.zeros((K, S))
    first[y[0]] = 1
    np.add.at(change, (y[:-1], y[1:]), 1)
    np.add.at(show, (y, x), 1)
    tables = tuple(rows(t + 0.5, None) for t in (first, change, show))
    p = Paths(x, *tables)
    r.case(f'{name}, states known', X=x, y=y, columns=column(S), classes=list(d['classes']), way='count', params=dict(alpha=0.5),
           expect={**expect(tables, p.bits(), p.best()), 'score.accuracy': np.mean(p.best() == y)}, near=1e-12)

# all paths, states learned
for name, d, K, S, a, n, rounds, hard in [('dice, one round', dice, 2, 6, 20, 14, 1, False), ('dice, 12 rounds', dice, 2, 6, 20, 14, 12, False), ('weather, 5 rounds', weather, 3, 3, 0, 9, 5, False), ('dice, hard choice', dice, 2, 6, 20, 14, 3, True)]:
    x, _ = take(d, a, a + n)
    tables = tilted(x, K, S)
    for _ in range(rounds):
        p = Paths(x, *tables)
        if hard:
            p.best()
        weight = (p.p == p.p.max()) * 1.0 if hard else p.p / p.p.sum()
        tables = tuple(rows(c, old) for c, old in zip(p.counts(weight), tables))
    p = Paths(x, *tables)
    r.case(name, X=x, columns=column(S), way='hard' if hard else 'em', params=dict(begin='tilted', states=K, rounds=rounds), expect=expect(tables, p.bits(), p.best()), near=1e-9)

# long ones in logarithms
for name, d, K, S, rounds in [('600 rolls, 2 states', dice, 2, 6, 40), ('300 days, 3 states', weather, 3, 3, 25), ('600 rolls, 4 states', dice, 4, 6, 15)]:
    x, _ = take(d, 0, None)
    tables = learn(x, tilted(x, K, S), rounds)
    r.case(name, X=x, columns=column(S), way='em', params=dict(begin='tilted', states=K, rounds=rounds), expect=expect(tables, -passes(x, *tables)[0] / np.log(2) / len(x), viterbi(x, *tables)), near=1e-9)

# numbers in eight bands
rng = np.random.default_rng(5)
level = np.cumsum(rng.random(260) < 0.05) % 2
v = np.round(rng.normal(level * 2.5, 1), 4)
edges = np.sort(v)[[(i + 1) * len(v) // 8 for i in range(7)]]
x = np.searchsorted(edges, v, side='right')
tables = learn(x, tilted(x, 2, 8), 20)
r.case('numbers in bands', X=v, way='em', params=dict(begin='tilted', states=2, rounds=20), expect={**expect(tables, -passes(x, *tables)[0] / np.log(2) / len(x), viterbi(x, *tables)), 'edges': edges}, near=1e-9)

# gradient descent, the slope by PyTorch
x, _ = take(dice, 0, 200)
z = [torch.tensor(np.log(t), dtype=torch.float64, requires_grad=True) for t in tilted(x, 2, 6)]
rate, rounds = 5, 30


def loss(z):
    lp, la, lb = (torch.log_softmax(t, -1) for t in z)
    f = lp + lb[:, x[0]]
    for s in x[1:]:
        f = torch.logsumexp(f[:, None] + la, 0) + lb[:, s]
    return -torch.logsumexp(f, 0) / len(x)


for _ in range(rounds):
    g = torch.autograd.grad(loss(z), z)
    z = [(t - rate * s).detach().requires_grad_() for t, s in zip(z, g)]
tables = tuple(torch.softmax(t, -1).detach().numpy() for t in z)
r.case('gradient descent', X=x, columns=column(6), way='descent', params=dict(begin='tilted', states=2, rounds=rounds, rate=rate), expect=expect(tables, float(loss(z)) / np.log(2), viterbi(x, *tables)), near=1e-9)
r.write()
