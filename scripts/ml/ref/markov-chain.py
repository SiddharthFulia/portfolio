"""The same counts made in another way: every run of signs is a key of a Counter, chances come from the formulas as they stand on the page, steady shares from scipy."""
import _ref
import re
from collections import Counter, defaultdict

import numpy as np
from scipy.linalg import null_space

import sets


class Chain:
    def __init__(self, seq, size, order, way, alpha=0.1):
        self.size, self.order, self.way, self.alpha = size, order, way, alpha
        n, ring = len(seq), list(seq) + list(seq[:order])
        self.after = [defaultdict(Counter) for _ in range(order + 1)]
        for j in range(order + 1):
            for t in range(n):
                self.after[j][tuple(ring[t:t + j])][ring[t + j]] += 1

    def chances(self, past):
        """Chances of all signs after these signs."""
        past = tuple(past[-self.order:])
        if self.way == 'mix':
            p = np.full(self.size, 1 / self.size)
            for j in range(len(past) + 1):
                seen = self.after[j].get(past[len(past) - j:])
                if seen is None:
                    break
                kinds, p = len(seen), p * len(seen)
                for s, c in seen.items():
                    p[s] += c
                p = p / (sum(seen.values()) + kinds)
            return p
        seen = self.after[len(past)].get(past, {})
        p = np.zeros(self.size)
        for s, c in seen.items():
            p[s] = c
        if self.way == 'smooth':
            return (p + self.alpha) / (p.sum() + self.alpha * self.size)
        return p / max(1, p.sum())

    def judge(self, seq):
        bits = hit = never = known = 0
        for t in range(1, len(seq)):
            p = self.chances(seq[max(0, t - self.order):t])
            hit += seq[t] == int(np.argmax(p))
            if seq[t] < 0 or p[seq[t]] == 0:
                never += 1
            else:
                bits -= np.log2(p[seq[t]])
                known += 1
        m = len(seq) - 1
        return {'score.surprise': bits / known, 'score.accuracy': hit / m, 'score.impossible': never / m}


def table(seq, size, way, alpha=0.1):
    c = Chain(seq, size, 1, way, alpha)
    P = np.array([c.chances([s]) for s in range(size)])
    for s in np.flatnonzero(P.sum(1) == 0):
        P[s, s] = 1
    return P


def steady(P, used):
    pi = null_space((P[np.ix_(used, used)] - np.eye(len(used))).T)
    assert pi.shape[1] == 1
    out = np.zeros(len(P))
    out[used] = pi[:, 0] / pi.sum()
    return out


r = _ref.Ref('markov-chain', 'numpy and scipy')
d = sets.load('sonnets')
letters = [c if isinstance(c, str) else str(c) for c in d['classes']]
seq = np.asarray(d['X'], int).ravel()[:3000]
column = [{'name': 'letter', 'kind': 'class', 'classes': letters}]
S = len(letters)
for way in ['count', 'smooth', 'mix']:
    P = table(seq, S, way)
    used = np.unique(seq) if way == 'count' else np.arange(S)
    want = {'chances': P, 'steady': steady(P, used), 'predict': P[seq].argmax(1), **Chain(seq, S, 1, way).judge(seq)}
    r.case(f'letters, one back, {way}', X=seq, columns=column, way=way, params=dict(order=1, alpha=0.1), expect=want, near=1e-10)
for way, order in [('count', 3), ('smooth', 2), ('mix', 3), ('mix', 5)]:
    r.case(f'letters, {order} back, {way}', X=seq[:1500], columns=column, way=way, params=dict(order=order, alpha=0.1), expect=Chain(seq[:1500], S, order, way).judge(seq[:1500]), near=1e-10)
# the descent ends where counting does
r.case('letters, two back, descent', X=seq[:1500], columns=column, way='descent', params=dict(order=2, rate=3, rounds=1000), expect=Chain(seq[:1500], S, 2, 'count').judge(seq[:1500]), near=1e-4)

kind = np.array([0 if c in 'aeiou' else 1 if c.isalpha() else 2 for c in letters])
P = table(kind[seq], 3, 'count')
r.case('vowels and consonants', X=seq, columns=column, way='count', params=dict(order=1, unit='kind'), expect={'chances': P, 'steady': steady(P, np.arange(3))}, near=1e-10)

words = re.findall(r"[a-z']+|[^a-z' ]", ''.join(letters[s] for s in seq))
names = sorted(set(words))
told = [names.index(w) for w in words]
r.case('words, two back, mix', X=seq, columns=column, way='mix', params=dict(order=2, unit='word'), expect=Chain(told, len(names), 2, 'mix').judge(told), near=1e-10)

rng = np.random.default_rng(3)
x = rng.integers(0, 5, 200) * 1.5 - 2                       # numbers, not classes
s = np.unique(x, return_inverse=True)[1]
P = table(s, 5, 'count')
r.case('numbers as signs', X=x, way='count', params=dict(order=1), expect={'chances': P, 'steady': steady(P, np.arange(5)), 'predict': np.unique(x)[P[s].argmax(1)]}, near=1e-10)
r.write()
