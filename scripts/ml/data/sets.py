"""The data sets of src/ml/data in numpy. Needs numpy only, so the worker with the graphics card can copy this file.

  load('blobs')                                   the same numbers, to the last bit, as setOf('blobs').load() in the browser
  load('mixture-large', rows=1_000_000, seed=3)   made sets take rows, seed and noise
  load('iris')                                    real sets are read from src/ml/data/real (not there on the worker)

Gives a dict: X (n × d, float64), y (float64), names, classes (or None), and for some hidden, texts or text. made.js and this file change together.
"""
import json, os, re
import numpy as np

REAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'src', 'ml', 'data', 'real')
TWO_PI = 6.283185307179586


# --- exact.js ---------------------------------------------------------------------------------------------------------
def ln(x):
    m, k = np.frexp(x)
    low = m < 0.7071067811865476
    m, k = np.where(low, m * 2, m), np.where(low, k - 1, k).astype(np.float64)
    f = m - 1
    s = f / (2 + f)
    z = s * s
    r = z * (0.6666666666666735 + z * (0.3999999999940942 + z * (0.2857142874366239 + z * (0.22222198432149784
        + z * (0.1818357216161805 + z * (0.15313837699209373 + z * 0.14798198605116586))))))
    h = 0.5 * f * f
    return k * 0.6931471803691238 - ((h - (s * (h + r) + k * 1.9082149292705877e-10)) - f)


def exp(x):
    k = np.floor(x * 1.4426950408889634 + 0.5)
    hi = x - k * 0.6931471803691238
    lo = k * 1.9082149292705877e-10
    r = hi - lo
    t = r * r
    c = r - t * (0.16666666666666602 + t * (-0.0027777777777015593 + t * (0.00006613756321437934
        + t * (-0.0000016533902205465252 + t * 4.1381367970572385e-8))))
    return np.ldexp(1 - ((lo - (r * c) / (2 - c)) - hi), k.astype(np.int64))


def _sin(a):
    z = a * a
    return a + a * z * (-0.16666666666666632 + z * (0.00833333333332249 + z * (-0.0001984126982985795
        + z * (0.0000027557313707070068 + z * (-2.5050760253406863e-8 + z * 1.58969099521155e-10)))))


def _cos(a):
    z = a * a
    return 1 - (0.5 * z - z * z * (0.0416666666666666 + z * (-0.001388888888887411 + z * (0.00002480158728947673
        + z * (-2.7557314351390663e-7 + z * (2.087572321298175e-9 + z * -1.1359647557788195e-11))))))


def _turn(turns):
    t = turns - np.floor(turns)
    q = np.floor(t * 4 + 0.5)
    return q, (t - q * 0.25) * TWO_PI


def cos_turn(turns):
    q, a = _turn(turns)
    return np.where(q == 1, -_sin(a), np.where(q == 2, -_cos(a), np.where(q == 3, _sin(a), _cos(a))))


def sin_turn(turns):
    q, a = _turn(turns)
    return np.where(q == 1, _cos(a), np.where(q == 2, -_sin(a), np.where(q == 3, -_cos(a), _sin(a))))


def _key(seed, text):
    full = 0xffffffff
    h = (2166136261 ^ seed) & full
    for c in text:
        h = ((h ^ ord(c)) * 16777619) & full
    h ^= h >> 16
    h = (h * 0x21f0aaad) & full
    h ^= h >> 15
    h = (h * 0x735a2d97) & full
    return h ^ (h >> 15)


class Chance:
    def __init__(self, seed, label):
        self.a, self.b = np.uint32(_key(seed, label)), np.uint32(_key(seed, label + '#'))

    def _mix(self, i):
        h = i.astype(np.uint32) * np.uint32(0x9e3779b9) + self.a
        h ^= h >> np.uint32(16)
        h = h * np.uint32(0x21f0aaad) + self.b
        h ^= h >> np.uint32(15)
        h = h * np.uint32(0x735a2d97)
        return h ^ (h >> np.uint32(15))

    def even(self, i):
        i = np.atleast_1d(np.asarray(i, dtype=np.int64))
        high, low = self._mix(2 * i) >> np.uint32(5), self._mix(2 * i + 1) >> np.uint32(6)
        return (high.astype(np.float64) * 67108864 + low.astype(np.float64)) / 9007199254740992

    def between(self, i, low, high):
        return low + (high - low) * self.even(i)

    def normal(self, i):
        i = np.atleast_1d(np.asarray(i, dtype=np.int64))
        return np.sqrt(-2 * ln(1 - self.even(2 * i))) * cos_turn(self.even(2 * i + 1))


# --- made.js ----------------------------------------------------------------------------------------------------------
THREE = [[-3.5, -1.5, 1, 0, 0, 1], [0.5, 3, 1, 0, 0, 1], [3.5, -2, 1, 0, 0, 1]]
LONG = [[-2.6, -1, 0.4, -1.8, 0.3, 1.6], [0, 0, 0.4, -1.8, 0.3, 1.6], [2.6, 1, 0.4, -1.8, 0.3, 1.6]]
DENSE = [[-3, -2, 0.3, 0, 0, 0.3], [-1, 2.5, 0.7, 0, 0, 0.7], [3.5, 0, 1.7, 0, 0, 1.7]]
SIX = [[-6, -2, 1, 0, 0, 1], [-2.5, 3.5, 0.8, 0.3, 0, 0.8], [2.5, 4, 1.1, 0, 0, 0.7], [6, 0, 0.8, 0, 0, 1.2], [2, -4, 1, -0.4, 0, 0.8], [-3, -6, 0.9, 0, 0.4, 0.9]]
SHARE = [0.18, 0.34, 0.48, 0.6, 0.7, 0.79, 0.87, 0.93, 0.97]
WEIGHTS = [3, -2, 0, 0, 1.5, 0, -0.5, 0, 0.8, 0.25]
FLAT = ['floor area (m²)', 'rooms', 'windows', 'minutes to the centre', 'minutes to work', 'stops to the centre', 'age of the house', 'storey', 'house number', 'letters in the street name', 'day of the advert', 'photos in the advert']
PEOPLE = 60
FILMS = np.array([
    [0.9, -0.4], [0.7, 0.1], [1, -0.7], [0.9, -0.2], [0.8, -0.5], [0.9, 0.3], [0.7, -0.8], [0.6, 0.2], [1, -0.6], [0.9, -0.3],
    [-0.8, 0.9], [-0.7, 0.8], [-0.9, 0.5], [-0.6, 0.7], [-0.3, 1], [-0.8, 0.6], [0.1, 0.9], [-0.9, 0.7], [-0.5, 0.8], [-0.2, 0.9],
    [0.7, 0.8], [0.5, 0.9], [0.3, 0.8], [0.8, 0.7], [0.6, 0.6], [-0.8, -0.6], [-0.6, -0.8], [-0.3, -0.7], [-0.9, -0.8], [-0.7, -0.5],
    [0.1, -0.9], [-0.8, -0.1], [-1, 0], [0.2, -0.6], [0.4, -0.5], [-0.3, -0.3], [0.1, 0.2], [0.6, -0.1], [-0.5, 0.3], [0, 0.4]])


def _letters(k):
    return [chr(65 + i) for i in range(k)]


def _groups(i, seed, noise, groups, of):
    g = np.array(groups, dtype=np.float64)[of]
    u, v = Chance(seed, 'a').normal(i) * noise, Chance(seed, 'b').normal(i) * noise
    X = np.stack([g[:, 0] + (g[:, 2] * u + g[:, 3] * v), g[:, 1] + (g[:, 4] * u + g[:, 5] * v)], 1)
    return X, of, ['x', 'y'], _letters(len(groups))


def line(i, seed, noise):
    x = Chance(seed, 'x').between(i, 0, 10)
    return x[:, None], 2 + 0.7 * x + noise * Chance(seed, 'noise').normal(i), ['x'], None


def line_outliers(i, seed, noise):
    far = i % 10 == 7
    u = Chance(seed, 'x')
    x = np.where(far, u.between(i, 6, 10), u.between(i, 0, 10))
    return x[:, None], 2 + 0.7 * x + noise * Chance(seed, 'noise').normal(i) + np.where(far, Chance(seed, 'far').between(i, 8, 14), 0), ['x'], None


def line_widening(i, seed, noise):
    x = Chance(seed, 'x').between(i, 0, 10)
    return x[:, None], 2 + 0.7 * x + noise * (0.2 + 0.3 * x) * Chance(seed, 'noise').normal(i), ['x'], None


def curve(i, seed, noise):
    x = Chance(seed, 'x').between(i, 0, 10)
    return x[:, None], 2 * sin_turn(x * 0.15) + 0.25 * x + noise * Chance(seed, 'noise').normal(i), ['x'], None


def counts(i, seed, noise):
    x = Chance(seed, 'x').between(i, 0, 10)
    left, mean = Chance(seed, 'count').even(i), exp(0.3 + 0.28 * x)
    p, k = exp(-mean), np.zeros(len(i))
    for _ in range(200):
        more = left >= p
        if not more.any():
            break
        left, k = np.where(more, left - p, left), np.where(more, k + 1, k)
        p = np.where(more, p * mean / np.maximum(k, 1), p)
    return x[:, None], k, ['hours of sun'], None


def flats(i, seed, noise):
    big, far, o, u = Chance(seed, 'size').normal(i), Chance(seed, 'far').normal(i), Chance(seed, 'own'), Chance(seed, 'even')
    near = lambda v: np.maximum(1, np.floor(v + 0.5))
    pick = lambda j, low, count: low + np.floor(count * u.even(6 * i + j))
    X = np.stack([near(72 + 20 * big), near(3 + big + 0.35 * o.normal(4 * i)), near(5 + 1.6 * big + 0.5 * o.normal(4 * i + 1)),
                  near(28 + 9 * far), near(31 + 9 * far + 3.5 * o.normal(4 * i + 2)), near(9 + 3 * far + o.normal(4 * i + 3)),
                  pick(0, 0, 91), pick(1, 0, 9), pick(2, 1, 140), pick(3, 5, 14), pick(4, 1, 28), pick(5, 2, 19)], 1)
    y = np.floor(650 + 8 * X[:, 0] + 30 * X[:, 1] - 6 * X[:, 3] - 2 * X[:, 6] + noise * Chance(seed, 'noise').normal(i) + 0.5)
    return X, y, FLAT, None


def blobs(i, seed, noise):
    return _groups(i, seed, noise, THREE, i % 3)


def blobs_stretched(i, seed, noise):
    return _groups(i, seed, noise, LONG, i % 3)


def blobs_density(i, seed, noise):
    return _groups(i, seed, noise, DENSE, np.where(i % 10 < 4, 0, np.where(i % 10 < 7, 1, 2)))


def blobs_large(i, seed, noise):
    return _groups(i, seed, noise, SIX, i % 6)


def strays(i, seed, noise):
    a, b = Chance(seed, 'a'), Chance(seed, 'b')
    u, v, odd, stray = a.normal(i) * noise, b.normal(i) * noise, i % 2 == 1, i % 20 == 13
    x = np.where(stray, a.between(2 * i, -7, 7), np.where(odd, -2 + 0.9 * u, 2 + 0.6 * u))
    y = np.where(stray, b.between(2 * i, -7, 7), np.where(odd, -1.5 + (0.5 * u + 0.6 * v), 2 + 0.6 * v))
    return np.stack([x, y], 1), stray, ['x', 'y'], ['usual', 'stray']


def moons(i, seed, noise):
    k, half = i % 2 == 1, 0.5 * Chance(seed, 't').even(i)
    c, s = cos_turn(half), sin_turn(half)
    X = np.stack([np.where(k, 1 - c, c) + noise * Chance(seed, 'a').normal(i), np.where(k, 0.5 - s, s) + noise * Chance(seed, 'b').normal(i)], 1)
    return X, k, ['x', 'y'], ['upper', 'lower']


def circles(i, seed, noise):
    k, angle = i % 2, Chance(seed, 't').even(i)
    r = np.where(k == 1, 0.45, 1)
    return np.stack([r * cos_turn(angle) + noise * Chance(seed, 'a').normal(i), r * sin_turn(angle) + noise * Chance(seed, 'b').normal(i)], 1), k, ['x', 'y'], ['outer', 'inner']


def spirals(i, seed, noise):
    k, along = i % 2, np.sqrt(Chance(seed, 't').even(i))
    r, angle = 0.1 + 0.9 * along, 1.5 * along + 0.5 * k
    return np.stack([r * cos_turn(angle) + noise * Chance(seed, 'a').normal(i), r * sin_turn(angle) + noise * Chance(seed, 'b').normal(i)], 1), k, ['x', 'y'], ['first', 'second']


def xor(i, seed, noise):
    right, top = i % 2 == 1, i % 4 > 1
    x = np.where(right, 1, -1) * Chance(seed, 'a').between(i, 0.1, 1) + noise * Chance(seed, 'p').normal(i)
    y = np.where(top, 1, -1) * Chance(seed, 'b').between(i, 0.1, 1) + noise * Chance(seed, 'q').normal(i)
    return np.stack([x, y], 1), right != top, ['x', 'y'], ['same', 'different']


def swiss_roll(i, seed, noise):
    e = Chance(seed, 'noise')
    turns = 0.75 * (1 + 2 * Chance(seed, 't').even(i))
    r = turns * TWO_PI
    X = [r * cos_turn(turns) + noise * e.normal(3 * i), 21 * Chance(seed, 'h').even(i) + noise * e.normal(3 * i + 1), r * sin_turn(turns) + noise * e.normal(3 * i + 2)]
    return np.stack(X, 1), r, ['x', 'height', 'z'], None


def s_curve(i, seed, noise):
    e = Chance(seed, 'noise')
    turns = 1.5 * (Chance(seed, 't').even(i) - 0.5)
    c = cos_turn(turns)
    X = [sin_turn(turns) + noise * e.normal(3 * i), 2 * Chance(seed, 'h').even(i) + noise * e.normal(3 * i + 1), np.where(turns < 0, 1 - c, c - 1) + noise * e.normal(3 * i + 2)]
    return np.stack(X, 1), turns * TWO_PI, ['x', 'height', 'z'], None


def mixed_signals(i, seed, noise):
    wave, saw = 1.4 * sin_turn(i * 0.0173), i * 0.0271
    steps = 3.4 * (saw - np.floor(saw)) - 1.7
    X = np.stack([(wave + 0.6 * steps) + noise * Chance(seed, 'p').normal(i), (0.5 * wave - steps) + noise * Chance(seed, 'q').normal(i)], 1)
    return X, i, ['microphone 1', 'microphone 2'], None, np.stack([wave, steps], 1)


def series(i, seed, noise):
    return i[:, None], 50 + 0.35 * i + 10 * sin_turn(i / 12) + 4 * cos_turn(i / 6) + noise * Chance(seed, 'noise').normal(i), ['month'], None


def random_walk(i, seed, noise):
    hidden = np.add.accumulate(0.5 * Chance(seed, 'step').normal(i))
    return i[:, None], hidden + noise * Chance(seed, 'noise').normal(i), ['time'], None, hidden


def track(i, seed, noise):
    u, w = Chance(seed, 'push').normal(i), Chance(seed, 'drift').normal(i)
    place, speed, hidden = 0.0, 2.0, np.zeros((len(i), 2))
    for t in range(len(i)):
        if t:
            place += speed + 0.3 * (0.5 * u[t] + w[t] * 0.28867513459481287)
            speed += 0.3 * u[t]
        hidden[t] = place, speed
    return i[:, None], hidden[:, 0] + noise * Chance(seed, 'noise').normal(i), ['second'], None, hidden


def weather(i, seed, noise):
    change, show = [[0.8, 0.15, 0.05], [0.3, 0.5, 0.2], [0.15, 0.35, 0.5]], [[0.7, 0.25, 0.05], [0.3, 0.45, 0.25], [0.05, 0.25, 0.7]]
    s, o = Chance(seed, 'state').even(i), Chance(seed, 'seen').even(i)
    draw = lambda u, p: 0 if u < p[0] else 1 if u < p[0] + p[1] else 2
    at, X, y = 0, np.zeros((len(i), 1)), np.zeros(len(i))
    for t in range(len(i)):
        if t:
            at = draw(s[t], change[at])
        X[t, 0], y[t] = draw(o[t], show[at]), at
    return X, y, ['what a friend did'], ['sun', 'clouds', 'rain']


def mark(i, seed, noise):
    c, g = Chance(seed, 'mark').even(i), Chance(seed, 'gap').even(i)
    X, y, hidden = np.zeros(len(i)), np.zeros(len(i)), np.zeros(len(i))
    k, since, gap = 0, 0, 1 + int(40 * g[0])
    for t in range(len(i)):
        colour = 1 if c[k] < 0.5 else 2
        if since == gap:
            X[t], y[t], hidden[t] = 3, colour, gap
            k, since = k + 1, 0
            gap = 1 + int(40 * g[k])
        else:
            X[t] = 0 if since else colour
            since += 1
    return X[:, None], y, ['sign'], ['nothing', 'red', 'blue'], hidden


def noisy_wave(i, seed, noise):
    e = Chance(seed, 'noise')
    wave = lambda i: sin_turn(i * 0.04) + 0.5 * sin_turn(i * 0.0175)
    x = lambda i: wave(i) + noise * e.normal(i)
    return x(i)[:, None], x(i + 1), ['value now'], None, wave(i + 1)


def dice(i, seed, noise):
    s, o = Chance(seed, 'state').even(i), Chance(seed, 'seen').even(i)
    loaded, y = 0, np.zeros(len(i))
    for t in range(len(i)):
        if t:
            loaded = (0 if s[t] < 0.1 else 1) if loaded else int(s[t] < 0.05)
        y[t] = loaded
    return np.where(y == 1, np.where(o < 0.5, 5, np.floor((o - 0.5) * 10)), np.floor(6 * o))[:, None], y, ['roll'], ['fair', 'loaded']


FIELDS = {
    'spiral': (['x', 'y'], [[2, 0], [0, 1.5], [-1, -1], [1.2, -1.6]], lambda x, y: (-0.15 * x - 1.2 * y, 1.2 * x - 0.15 * y)),
    'pendulum': (['angle', 'speed'], [[0.6, 0], [1.4, 0], [-2.2, 0], [2.8, 0]], lambda x, y: (y, -1.5 * sin_turn(x / TWO_PI) - 0.15 * y)),
    'predator-prey': (['prey', 'predators'], [[2, 1.4], [2, 1], [3, 2], [4, 1.5]], lambda x, y: (x - 0.5 * x * y, 0.4 * x * y - 0.8 * y)),
}


def _paths(field):
    names, starts, change = FIELDS[field]

    def maker(i, seed, noise):
        n = len(i)
        per = -(-n // 4)
        gap = 12 / (per - 1)
        h = gap / 20
        half, sixth = 0.5 * h, h / 6
        x, y = np.array(starts, dtype=np.float64).T
        at = np.empty((per, 4, 2))
        for k in range(per):
            for _ in range(20 if k else 0):
                a1, b1 = change(x, y)
                a2, b2 = change(x + half * a1, y + half * b1)
                a3, b3 = change(x + half * a2, y + half * b2)
                a4, b4 = change(x + h * a3, y + h * b3)
                x, y = x + sixth * (a1 + 2 * a2 + 2 * a3 + a4), y + sixth * (b1 + 2 * b2 + 2 * b3 + b4)
            at[k] = np.stack([x, y], 1)
        k, p = i % per, i // per
        hidden = at[k, p]
        X = np.stack([k * gap, hidden[:, 0] + noise * Chance(seed, 'a').normal(i), hidden[:, 1] + noise * Chance(seed, 'b').normal(i)], 1)
        return X, p, ['time', *names], ['path 1', 'path 2', 'path 3', 'path 4'], hidden
    return maker


def ring_of_eight(i, seed, noise):
    k = i % 8
    return np.stack([2 * cos_turn(k / 8) + noise * Chance(seed, 'a').normal(i), 2 * sin_turn(k / 8) + noise * Chance(seed, 'b').normal(i)], 1), k, ['x', 'y'], _letters(8)


def ratings(i, seed, noise):
    taste, mood, good, e, pick = (Chance(seed, name) for name in ('taste', 'mood', 'good', 'noise', 'seen'))
    films = len(FILMS)
    lot = pick.even(np.arange(PEOPLE * films))
    at = np.sort(np.argsort(lot, kind='stable')[:len(i)])
    u, f = at // films, at % films
    score = 3.1 + 0.35 * mood.normal(u) + 0.35 * good.normal(f) + 1.1 * (taste.normal(2 * u) * FILMS[f, 0] + taste.normal(2 * u + 1) * FILMS[f, 1]) + noise * e.normal(at)
    return np.stack([u, f], 1), np.minimum(5, np.maximum(0.5, np.floor(score * 2 + 0.5) / 2)), ['person', 'film'], None


def line_large(i, seed, noise):
    a, total = Chance(seed, 'x'), np.full(len(i), 4.0)
    X = np.empty((len(i), 10))
    for j in range(10):
        X[:, j] = a.normal(10 * i + j)
        total += WEIGHTS[j] * X[:, j]
    return X, total + noise * Chance(seed, 'noise').normal(i), [f'x{j + 1}' for j in range(10)], None


def mixture_large(i, seed, noise):
    c, a, at = Chance(7, 'middles'), Chance(seed, 'x'), np.arange(80)
    middle, wide = np.where(at % 8 > 5, 0, c.between(at, -6, 6)), c.between(1000 + at, 0.5, 1.6)
    lean = np.where(at % 8 > 5, 0, c.between(2000 + at, -0.8, 0.8))
    k, shared = np.searchsorted(SHARE, Chance(seed, 'group').even(i), side='right'), a.normal(9 * i + 8)
    X = np.empty((len(i), 8))
    for j in range(8):
        X[:, j] = middle[8 * k + j] + noise * (wide[8 * k + j] * a.normal(9 * i + j) + lean[8 * k + j] * shared)
    return X, k, [f'x{j + 1}' for j in range(8)], _letters(10)


# The rows and the noise that index.js gives when nothing is asked for.
MADE = {
    'line': (line, 80, 1), 'line-outliers': (line_outliers, 80, 0.6), 'line-widening': (line_widening, 200, 0.6), 'curve': (curve, 120, 0.35),
    'counts': (counts, 200, 0), 'flats': (flats, 60, 120), 'blobs': (blobs, 300, 1), 'blobs-stretched': (blobs_stretched, 300, 0.8), 'blobs-density': (blobs_density, 300, 1),
    'strays': (strays, 300, 1), 'moons': (moons, 300, 0.1), 'circles': (circles, 300, 0.06), 'spirals': (spirals, 500, 0.02), 'xor': (xor, 300, 0.05),
    'swiss-roll': (swiss_roll, 800, 0.2), 's-curve': (s_curve, 800, 0.03), 'mixed-signals': (mixed_signals, 500, 0.05), 'series': (series, 192, 2),
    'random-walk': (random_walk, 200, 1.5), 'track': (track, 200, 6), 'weather': (weather, 300, 0), 'dice': (dice, 600, 0), 'mark': (mark, 8000, 0), 'noisy-wave': (noisy_wave, 1000, 0.2),
    'ring-of-eight': (ring_of_eight, 400, 0.1),
    'spiral-path': (_paths('spiral'), 240, 0.05), 'pendulum': (_paths('pendulum'), 240, 0.05), 'predator-prey': (_paths('predator-prey'), 240, 0.05),
    'ratings': (ratings, 900, 0.3), 'line-large': (line_large, 10000, 1),
    'moons-large': (moons, 10000, 0.15), 'blobs-large': (blobs_large, 10000, 1), 'mixture-large': (mixture_large, 10000, 1),
}


def load(name, rows=None, seed=1, noise=None):
    if name not in MADE:
        return _real(name)
    maker, n, wide = MADE[name]
    X, y, names, classes, *hidden = maker(np.arange(n if rows is None else rows, dtype=np.int64), seed, wide if noise is None else noise)
    out = dict(X=np.ascontiguousarray(X, dtype=np.float64), y=np.asarray(y, dtype=np.float64), names=names, classes=classes)
    if hidden:
        out['hidden'] = np.ascontiguousarray(hidden[0], dtype=np.float64)
    return out


# --- words.js ---------------------------------------------------------------------------------------------------------
def words_of(text):
    parts = re.findall(r"(?:[^\W_]|')+", text.replace('\u2018', "'").replace('\u2019', "'").lower())
    return [w for w in (p.strip("'") for p in parts) if w]


def vocabulary_of(texts, least=2, most=300):
    times = {}
    for text in texts:
        for word in words_of(text):
            times[word] = times.get(word, 0) + 1
    often = sorted((w for w in times if times[w] >= least), key=lambda w: (-times[w], w))
    return sorted(often[:most])


def counts_of(texts, vocabulary):
    place, X = {w: j for j, w in enumerate(vocabulary)}, np.zeros((len(texts), len(vocabulary)))
    for i, text in enumerate(texts):
        for word in words_of(text):
            if word in place:
                X[i, place[word]] += 1
    return X


def _real(name):
    if not re.fullmatch(r'[a-z0-9-]{1,40}', name):
        raise ValueError('no such data set')
    with open(os.path.join(REAL, name + '.js'), encoding='utf-8') as f:
        text = f.read()
    if name == 'messages':
        texts = [json.loads(line) for line in re.findall(r'^    (".*"),$', text, re.M)]
        labels, words = re.search(r'^  y: "(\d+)"', text, re.M).group(1), vocabulary_of(texts)
        return dict(X=counts_of(texts, words), y=np.array([float(v) for v in labels]), names=words, classes=['usual', 'spam'], texts=texts)
    if name == 'sentences':
        lines = json.loads(re.search(r'^  lines: (".*"),$', text, re.M).group(1))
        words = [w for line in lines.split('\n') for w in [*line.split(' '), '.']]
        classes = sorted(set(words))
        place = {w: k for k, w in enumerate(classes)}
        at = np.array([place[w] for w in words], dtype=np.float64)
        return dict(X=at[:-1, None].copy(), y=at[1:].copy(), names=['word'], classes=classes, text=lines)
    if name == 'sonnets':
        poems = json.loads(re.search(r'^  text: (".*"),$', text, re.M).group(1))
        alphabet = sorted(set(poems.lower()))
        at = np.array([alphabet.index(c) for c in poems.lower()], dtype=np.float64)
        return dict(X=at[:-1, None].copy(), y=at[1:].copy(), names=['letter'], classes=alphabet, text=poems)
    field = lambda key: (lambda m: json.loads(m.group(1)) if m else None)(re.search(rf'^  {key}: (.*),$', text, re.M))
    names, target, labels, points = field('columns'), field('target'), field('y'), field('points')
    y = np.array([float(v) for v in (labels.split(' ') if ' ' in labels else labels)])
    if field('yPlaces'):
        y = y / 10.0 ** field('yPlaces')
    if points is not None:
        X = np.array([int(c, 17) for c in points], dtype=np.float64).reshape(len(y), -1)
    else:
        X = np.stack([np.array(line.split(' '), dtype=np.float64) / 10.0 ** p for line, p in zip(re.findall(r"^    '(.*)',$", text, re.M), field('places'))], 1)
    return dict(X=X, y=y, names=names, classes=target.get('classes'))
