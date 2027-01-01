"""The generator of src/ml/core/rng.js in Python, bit for bit: a reference can begin with the same weights, the same order of rows and the
same noise as model.js, so that a trained net can be compared number by number.

    from _chance import Chance, training
    rng = training(seed)                 # what model.train gets from run.js
    w = rng.fork('weights').normal()
"""
import math

M = 0xFFFFFFFF


def _hash(text):
    h = 0x811C9DC5
    for c in text:
        h = ((h ^ ord(c)) * 0x01000193) & M
    return h


def _mix(h):
    h = (h + 0x9E3779B9) & M
    z = h
    z = ((z ^ (z >> 16)) * 0x21F0AAAD) & M
    z = ((z ^ (z >> 15)) * 0x735A2D97) & M
    return h, z ^ (z >> 15)


class Chance:
    def __init__(self, seed=1):
        h = (int(seed) & M) ^ (int(seed) >> 32 & M) if isinstance(seed, int) else _hash(str(seed))
        self.root, self.spare = h, None
        h, self.a = _mix(h)
        h, self.b = _mix(h)
        h, self.c = _mix(h)
        self.d = 1
        for _ in range(12):
            self.bits()

    def bits(self):
        t = (self.a + self.b + self.d) & M
        self.d = (self.d + 1) & M
        self.a = self.b ^ (self.b >> 9)
        self.b = (self.c + (self.c << 3)) & M
        self.c = ((self.c << 21) | (self.c >> 11)) & M
        self.c = (self.c + t) & M
        return t

    def next(self):
        return self.bits() / 4294967296

    def normal(self):
        if self.spare is not None:
            s, self.spare = self.spare, None
            return s
        while True:
            u = self.next() * 2 - 1
            v = self.next() * 2 - 1
            s = u * u + v * v
            if 0 < s < 1:
                break
        f = math.sqrt(-2 * math.log(s) / s)
        self.spare = v * f
        return u * f

    def int(self, n):
        return math.floor(self.next() * n)

    def shuffle(self, items):
        for i in range(len(items) - 1, 0, -1):
            j = self.int(i + 1)
            items[i], items[j] = items[j], items[i]
        return items

    def order(self, n):
        return self.shuffle(list(range(n)))

    def fork(self, label):
        return Chance(_hash(f'{self.root}/{label}'))


def training(seed=1):
    return Chance(seed).fork('train')
