"""Exponential smoothing against its closed form (level) and the textbook averages of Holt and Winters, the best shares from scipy.
The recursions here are written as weighted averages, model.js uses the form with the error: the two must agree to the last digits."""
import _ref
import numpy as np
from scipy.optimize import minimize
import sets

LOW, HIGH = 1e-4, 1 - 1e-4


def start(y, kind, m):
    """Level one step before the first row, trend, season."""
    if kind == 'season':
        a, b = y[:m].mean(), y[m:2 * m].mean()
        slope = (b - a) / m
        line = a + slope * (np.arange(2 * m) - (m - 1) / 2)
        off = (y[:2 * m] - line).reshape(2, m)
        return line[0] - slope, slope, off.mean(axis=0)
    k = min(10, len(y))
    if kind == 'level':
        return y[:k].mean(), 0.0, None
    slope, first = np.polyfit(np.arange(k), y[:k], 1)
    return first - slope, slope, None


def smooth(y, kind, m, shares, more=0):
    """The guess for every row from the rows before it, then `more` forecasts."""
    n = len(y)
    l, b, s = start(y, kind, m)
    if kind == 'level':
        a = shares[0]
        out = []
        for t in range(n + 1):                                       # closed form: all past values with weights that fall by (1 - a)
            k = np.arange(t)
            out.append((1 - a) ** t * l + np.sum(a * (1 - a) ** k * y[:t][::-1]))
        return np.array(out[:n] + [out[n]] * more)
    a, g = shares[:2]
    out, season = [], list(s) if s is not None else None
    for t in range(n):
        old = season[t] if season else 0.0                           # the season of one period ago: the list starts one period early
        out.append(l + b + old)
        new = a * (y[t] - old) + (1 - a) * (l + b)
        b = g * (new - l) + (1 - g) * b
        l = new
        if season:
            season.append(shares[2] * (y[t] - l) + (1 - shares[2]) * old)
    for h in range(1, more + 1):
        out.append(l + h * b + (season[n + (h - 1) % m] if season else 0.0))
    return np.array(out)


def best(y, kind, m, starts=([0.5, 0.3, 0.3], [0.1, 0.1, 0.1], [0.8, 0.05, 0.05], [0.3, 0.05, 0.6])):
    k = {'level': 1, 'trend': 2, 'season': 3}[kind]
    f = lambda p: np.mean((y - smooth(y, kind, m, p)) ** 2)
    found = None
    for first in starts:
        r = minimize(f, first[:k], method='L-BFGS-B', bounds=[(LOW, HIGH)] * k, options=dict(ftol=1e-15, gtol=1e-12, maxiter=500))
        if found is None or r.fun < found.fun:
            found = r
    return found


if __name__ == '__main__':
    ref = _ref.Ref('exponential-smoothing', 'closed forms (numpy) and scipy')
    rng = np.random.default_rng(5)
    e, level, rise, year = rng.normal(size=120), 20.0, 0.2, 3 * np.sin(np.arange(6) * np.pi / 3)
    moving = []
    for t in range(120):                                             # a series whose level, trend and season really wander: shares 0.4, 0.1, 0.3
        moving.append(level + rise + year[t % 6] + e[t])
        level, rise = level + rise + 0.4 * e[t], rise + 0.4 * 0.1 * e[t]
        year[t % 6] += 0.3 * 0.6 * e[t]
    series = {'series': (sets.load('series')['y'][:100], 12), 'walk': (sets.load('random-walk')['y'][:100], 7), 'moving': (np.array(moving), 6)}
    for name, (y, m) in series.items():
        t = np.arange(len(y)) * 2.0 + 5
        test = np.concatenate([t, t[-1] + 2.0 * np.arange(1, 31)])
        for kind in ('level', 'trend', 'season'):
            params = {'kind': kind, 'period': m, 'alpha': 0.35, 'beta': 0.2, 'gamma': 0.45, 'rounds': 100}
            ref.case(f'{name}, {kind}, shares by hand', X=t, y=y, way='hand', params=params, test=test, expect={'predict': smooth(y, kind, m, [0.35, 0.2, 0.45], 30)}, near=1e-11)
            clear = kind == 'level' or (name == 'moving' and kind == 'season')     # one clear valley: shares and forecasts must agree. Else: at least as good
            for way, r in (('descent', best(y, kind, m, ([0.3, 0.1, 0.1],))), ('grid', best(y, kind, m))):       # downhill ends in the valley where it begins
                print(name, kind, way, 'shares', r.x.round(5), 'error', np.sqrt(r.fun))
                ref.case(f'{name}, {kind}, {way}', X=t, y=y, way=way, params={**params, 'alpha': 0.3, 'beta': 0.1, 'gamma': 0.1}, test=test,
                         expect={'score.rmse': np.sqrt(r.fun), **({'predict': smooth(y, kind, m, r.x, 30), 'a': r.x} if clear else {})},
                         same={'score.rmse': 'score'}, near={'score.rmse': 1e-5 if clear else 3e-2, 'predict': 1e-4, 'a': 1e-4})
    ref.write()
