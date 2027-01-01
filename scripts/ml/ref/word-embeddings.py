"""Reference values for the word embeddings.

matrix     the whole matrix of PMI, built with numpy from the counts, taken apart by numpy.linalg.eigh
skipgram   the same walk over the text with the same chance (_chance.py mirrors rng.js); every slope comes from PyTorch's autograd
glove      the same, with the weighted squares of GloVe and the step lengths of its authors' program (divide first, add the square afterwards)
"""
import _ref
import math
import pathlib
from collections import Counter
import numpy as np
import torch
import torch.nn.functional as F
from _chance import training

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
ref = _ref.Ref('word-embeddings', 'PyTorch and numpy')
TEXT = """the king wears a crown . the queen wears a crown . the king lives in the palace . the queen lives in the palace .
the man drinks tea in the kitchen . the woman drinks coffee in the kitchen . the dog runs in the garden . the cat sleeps in the garden .
the dog sleeps in the house . the cat runs in the house . the man loves the dog . the woman loves the cat . the king drinks tea .
the queen drinks coffee . a man sees the king . a woman sees the queen . the dog sees the cat . a dog eats meat . a cat eats fish .
the man eats fish in the kitchen . the woman eats meat in the garden . the king sees a dog . the queen sees a cat in the palace ."""
signs = TEXT.split()
known = sorted(set(signs))
X = np.array([known.index(w) for w in signs], float)
columns = [{'name': 'word', 'kind': 'class', 'classes': known}]


def table(window, least):
    """Vocabulary by frequency, the sentences as numbers, and the counts of neighbours."""
    times, lines = Counter(w for w in signs if w != '.'), [s.split() for s in ' '.join(signs).split(' . ')]
    lines[-1] = [w for w in lines[-1] if w != '.']
    words = sorted((w for w in times if times[w] >= least), key=lambda w: (-times[w], w))
    ids = [[words.index(w) for w in s if w in words] for s in lines]
    ids = [s for s in ids if len(s) > 1]
    N = np.zeros((len(words), len(words)))
    for s in ids:
        for i, a in enumerate(s):
            for j, b in enumerate(s):
                if i != j and abs(i - j) <= window:
                    N[a, b] += 1
    often = np.array([times[w] for w in words], float) ** 0.75
    return words, ids, N, often / often.sum()


def pmi(N, noise):
    with np.errstate(divide='ignore'):
        return np.log(N / (N.sum(1, keepdims=True) * noise))


for name, d, window, shift in [('PMI above 0', 4, 2, 1), ('PMI less log 2', 6, 3, 2)]:
    words, _, N, noise = table(window, 2)
    M = np.maximum(0, pmi(N, noise) - math.log(shift))
    values, vectors = np.linalg.eigh((M + M.T) / 2)
    first = np.argsort(-abs(values))[:d]
    ref.case(f'matrix, {name}', X=X, columns=columns, way='matrix', params={'width': d, 'window': window, 'least': 2, 'shift': shift, 'turns': 300}, near=1e-7, same={'vectors': 'sign'},
             expect={'vectors': vectors[:, first] * np.sqrt(abs(values[first])), 'sizes': abs(values[first])})

# skip-gram: pair after pair
d, window, k, rounds, rate = 5, 2, 4, 2, 0.1
words, ids, N, noise = table(window, 1)
V, rng = len(words), training(1)
start, pick = rng.fork('start'), rng.fork('pairs')
U, C = torch.tensor([[(start.next() - 0.5) / d for _ in range(d)] for _ in range(V)]), torch.zeros(V, d)
many, share = min(65536, 64 * V + 4096), np.cumsum(noise)
urn = np.minimum(np.searchsorted(share, (np.arange(many) + 0.5) / many, side='right'), V - 1)
order, seen = list(range(len(ids))), 0
for _ in range(rounds):
    pick.shuffle(order)
    for o in order:
        s, pace = ids[o], rate * max(0.02, 1 - seen / (rounds * len(ids)))
        seen += 1
        for i, a in enumerate(s):
            for j in range(max(0, i - window), min(len(s) - 1, i + window) + 1):
                if j == i:
                    continue
                u, pull = U[a].clone().requires_grad_(), torch.zeros(d)
                for m in range(k + 1):
                    c = s[j] if m == 0 else int(urn[pick.int(many)])
                    if m and c == s[j]:
                        continue
                    v = C[c].clone().requires_grad_()
                    gu, gv = torch.autograd.grad(F.softplus(-(u @ v) if m == 0 else u @ v), (u, v))
                    pull += gu
                    C[c] -= pace * gv
                U[a] -= pace * pull
ref.case('skip-gram, two rounds', X=X, columns=columns, way='skipgram', params={'width': d, 'window': window, 'least': 1, 'negative': k, 'rounds': rounds, 'rate': rate}, near=1e-9, expect={'vectors': U})

# GloVe: counted pairs in a new order each round
d, rounds, rate = 4, 5, 0.05
rng = training(1)
start, pick = rng.fork('start'), rng.fork('pairs')
W = torch.tensor([[(start.next() - 0.5) / d for _ in range(d)] for _ in range(V)])
C = torch.tensor([[(pick.next() - 0.5) / d for _ in range(d)] for _ in range(V)])
parts = [W, C, torch.zeros(V), torch.zeros(V)]
sums = [torch.ones_like(p) for p in parts]
pairs = [(a, c) for a in range(V) for c in range(V) if N[a, c]]
order = list(range(len(pairs)))
for _ in range(rounds):
    pick.shuffle(order)
    for o in order:
        a, c = pairs[o]
        own = [p[i].clone().requires_grad_() for p, i in zip(parts, (a, c, a, c))]
        w, v, b, e = own
        loss = 0.5 * min(1, (N[a, c] / 20) ** 0.75) * (w @ v + b + e - math.log(N[a, c])) ** 2
        for p, s, i, g in zip(parts, sums, (a, c, a, c), torch.autograd.grad(loss, own)):
            p[i] -= rate * g / s[i].sqrt()
            s[i] += g ** 2
ref.case('GloVe, five rounds', X=X, columns=columns, way='glove', params={'width': d, 'window': window, 'least': 1, 'rounds': rounds, 'pace': rate}, near=1e-9, expect={'vectors': parts[0] + parts[1]})
ref.write()
