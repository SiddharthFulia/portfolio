"""ARIMA against scipy: Yule and Walker as a Toeplitz system, least squares as a regression on lagged columns, and the exact likelihood
as that of one Gaussian vector with the whole covariance matrix. Nothing here goes row after row like the filter in model.js."""
import _ref
import numpy as np
from scipy.linalg import cho_factor, cho_solve, solve_toeplitz, toeplitz
from scipy.optimize import least_squares, minimize
from scipy.signal import lfilter
import sets

LN2PI = np.log(2 * np.pi)


def lags(w, k, rows):
    return np.column_stack([np.ones(len(rows))] + [w[rows - i] for i in range(1, k + 1)])


def covariances(phi, theta, K, far=6000):
    """Autocovariances of the process at rest for surprises of variance 1, from the long sum over the echoes of a surprise."""
    psi = lfilter(np.r_[1.0, theta], np.r_[1.0, -np.asarray(phi, float)], np.r_[1.0, np.zeros(far + K - 1)])
    return np.array([psi[:far] @ psi[k:k + far] for k in range(K)])


class Whole:
    """w = mean + a Gaussian vector with the covariance s2 * G."""

    def __init__(self, w, mu, phi, theta):
        self.w, self.mu, self.g = w, mu, covariances(phi, theta, len(w) + 40)
        self.G = toeplitz(self.g[:len(w)])
        self.low = cho_factor(self.G, lower=True)
        self.z = w - mu
        self.a = cho_solve(self.low, self.z)
        self.s2 = self.z @ self.a / len(w)
        self.loss = (np.log(self.s2) + LN2PI + 1 + 2 * np.log(np.diag(self.low[0])).sum() / len(w)) / 2

    def guesses(self, more):
        """Every value from the ones before it, then the ones after the last: conditional means."""
        n = len(self.w)
        out = [self.mu]
        for t in range(1, n):
            out.append(self.mu + self.g[1:t + 1][::-1] @ np.linalg.solve(self.G[:t, :t], self.z[:t]))
        for h in range(more):
            out.append(self.mu + self.g[h + 1:h + 1 + n][::-1] @ self.a)
        return np.array(out)


def recursion(w, mu, phi, theta, more):
    """The same from the recursion, everything before the first value counting as 0."""
    z, e, out = list(w - mu), [], []
    for t in range(len(w) + more):
        v = sum(f * z[t - 1 - i] for i, f in enumerate(phi) if t - 1 - i >= 0) + sum(f * e[t - 1 - j] for j, f in enumerate(theta) if t - 1 - j >= 0)
        out.append(mu + v)
        if t < len(w):
            e.append(z[t] - v)
        else:
            z.append(v)
            e.append(0.0)
    return np.array(out)


def undo(y, d, guess):
    """From guesses for the differences to guesses for the series. The first d rows have nothing to lean on: the first value stands there."""
    n, out = len(y), [y[0]] * d
    for t in range(d, n):
        known = y[t - 1] if d == 1 else 2 * y[t - 1] - y[t - 2] if d == 2 else 0.0
        out.append(known + guess[t - d])
    tail = list(y)
    for g in guess[n - d:]:
        known = tail[-1] if d == 1 else 2 * tail[-1] - tail[-2] if d == 2 else 0.0
        tail.append(known + g)
    return np.array(out + tail[n:])


def polish(f, x):
    for _ in range(4):
        x = minimize(f, x, method='BFGS', options=dict(gtol=1e-10)).x
        x = minimize(f, x, method='Nelder-Mead', options=dict(xatol=1e-10, fatol=1e-15, maxiter=3000)).x
    return x


if __name__ == '__main__':
    ref = _ref.Ref('autoregression', 'scipy and dense Gaussian algebra')
    rng = np.random.default_rng(11)
    e = rng.normal(size=260)
    ar, arma = np.zeros(260), np.zeros(260)
    for t in range(2, 260):
        ar[t] = 1.2 * ar[t - 1] - 0.6 * ar[t - 2] + e[t]
        arma[t] = 0.7 * arma[t - 1] + e[t] + 0.5 * e[t - 1]
    series = {'swinging': (5 + ar[140:], 0), 'warm': (arma[140:], 0), 'visitors': (sets.load('series')['y'][:110], 1), 'walk': (sets.load('random-walk')['y'][:110], 1), 'line of steps': (np.cumsum(np.cumsum(arma[60:150] * 0.1)), 2)}
    for name, (y, d) in series.items():
        w, t = np.diff(y, n=d), np.arange(len(y)) * 1.0
        more, N = 20, len(w)
        test = np.arange(len(y) + more) * 1.0
        for p, constant in ((1, False), (2, True), (6, True)):
            params = dict(p=p, d=d, q=0, constant=constant, rounds=200)
            tag = f'{name}, p {p}{"" if constant else ", no mean"}'
            mu = w.mean() if constant else 0.0
            c = np.array([(w[k:] - mu) @ (w[:N - k] - mu) / N for k in range(p + 1)])
            phi = solve_toeplitz(c[:p], c[1:])
            ref.case(f'{tag}, Yule and Walker', X=t, y=y, way='yule', params=params, test=test, expect={'mu': mu, 'phi': phi, 'predict': undo(y, d, recursion(w, mu, phi, [], more))}, near=1e-9)
            A = lags(w, p, np.arange(p, N))[:, 0 if constant else 1:]
            x = np.linalg.lstsq(A, w[p:], rcond=None)[0]
            phi = x[1:] if constant else x
            mu = x[0] / (1 - phi.sum()) if constant else 0.0
            ref.case(f'{tag}, least squares', X=t, y=y, way='least', params=params, test=test, expect={'mu': mu, 'phi': phi, 'predict': undo(y, d, recursion(w, mu, phi, [], more))}, near=1e-8)
    for name, p, q in (('swinging', 2, 0), ('warm', 1, 1), ('warm', 0, 2), ('walk', 0, 1), ('visitors', 2, 1), ('line of steps', 1, 1)):
        y, d = series[name]
        w, t = np.diff(y, n=d), np.arange(len(y)) * 1.0
        test, unit = np.arange(len(y) + 20) * 1.0, w.std()

        def parts(x):
            return w.mean() + unit * x[0], x[1:1 + p], x[1 + p:]

        def errors(x):
            mu, phi, theta = parts(x)
            z, out = w - mu, np.zeros(len(w))
            for k in range(len(w)):
                out[k] = z[k] - sum(phi[i] * z[k - 1 - i] for i in range(min(p, k))) - sum(theta[j] * out[k - 1 - j] for j in range(min(q, k)))
            return out[p:] / unit

        def loss(x):
            mu, phi, theta = parts(x)
            if (p and np.abs(np.roots(np.r_[1, -phi])).max() > 0.995) or (q and np.abs(np.roots(np.r_[1, theta])).max() > 0.9999999):
                return 50.0
            return Whole(w, mu, phi, theta).loss

        # several starts, because a moving average can have more than one valley. One weight θ stays within ±0.995
        begins = [np.r_[0.0, [f] * p, [g] * q] for f in (-0.3, 0.3) for g in ((-0.8, 0.2, 0.8) if q else (0,))]
        wide = np.full(1 + p + q, np.inf)
        if q == 1:
            wide[-1] = 0.995
        params = dict(p=p, d=d, q=q, constant=True, rounds=200)
        x = min((least_squares(errors, b, bounds=(-wide, wide), xtol=1e-15, ftol=1e-15, gtol=1e-15) for b in begins), key=lambda r: r.cost).x
        mu, phi, theta = parts(x)
        ref.case(f'{name}, ARMA({p}, {q}), least squares', X=t, y=y, way='least', params=params, test=test, expect={'mu': mu, 'phi': phi, 'theta': theta, 'predict': undo(y, d, recursion(w, mu, phi, theta, 20))}, near=1e-5)
        x = polish(loss, min((minimize(loss, b, method='Nelder-Mead', options=dict(maxiter=400)) for b in [x] + begins), key=lambda r: r.fun).x)
        mu, phi, theta = parts(x)
        W = Whole(w, mu, phi, theta)
        print(name, p, q, 'likelihood', W.loss, 'mu', mu, 'phi', phi, 'theta', theta, 's2', W.s2)
        ref.case(f'{name}, ARMA({p}, {q}), likelihood', X=t, y=y, way='likelihood', params=params, test=test, expect={'mu': mu, 'phi': phi, 'theta': theta, 'predict': undo(y, d, W.guesses(20))}, near=1e-5)
    ref.write()
