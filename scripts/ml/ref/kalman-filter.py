"""The Kalman filter against plain probability: the whole series is one Gaussian vector, every answer of the filter is a conditional mean of it.
Nothing here goes row after row, so a mistake in the recursions could not hide. The best noise levels come from scipy."""
import _ref
import numpy as np
from scipy.optimize import minimize
import sets

LN2PI = np.log(2 * np.pi)


class Dense:
    """y = A s0 + u + e. s0 (place, speed) has no prior at all, u is the pushed part of the path, e the measuring noise."""

    def __init__(self, t, y, speed):
        t, self.y, self.speed = np.asarray(t, float), np.asarray(y, float), speed
        self.unit = (t[-1] - t[0]) / (len(t) - 1)
        self.t = (t - t[0]) / self.unit
        self.base = self.cover(self.t, self.t)

    def cover(self, a, b):
        s, l = np.minimum.outer(a, b), np.maximum.outer(a, b)
        return s * s * (3 * l - s) / 6 if self.speed else s

    def start(self, t):
        return np.column_stack([np.ones(len(t)), t]) if self.speed else np.ones((len(t), 1))

    def at(self, times, q, r, rows):
        """Mean and variance of the true place at `times` from the first `rows` measurements."""
        t, y, n = self.t[:rows], self.y[:rows], rows
        C = q * self.base[:n, :n] + r * np.eye(n)
        A, B, c = self.start(t), self.start(times), q * self.cover(times, t)
        CA, Cy, Cc = np.linalg.solve(C, A), np.linalg.solve(C, y), np.linalg.solve(C, c.T)
        G = np.linalg.inv(A.T @ CA)
        beta = G @ (A.T @ Cy)
        mean = B @ beta + c @ np.linalg.solve(C, y - A @ beta)
        rest = B - Cc.T @ A
        var = q * np.diag(self.cover(times, times)) - np.einsum('ij,ji->i', c, Cc) + np.einsum('ij,jk,ik->i', rest, G, rest)
        return mean, var

    def loss(self, q, r):
        n, A = len(self.y), self.start(self.t)
        C = q * self.base + r * np.eye(n)
        CA = np.linalg.solve(C, A)
        M = A.T @ CA
        beta = np.linalg.solve(M, CA.T @ self.y)
        e = self.y - A @ beta
        k = A.shape[1]
        first = np.log(self.t[1]) if self.speed else 0.0          # the first two rows fix the start, they are not judged
        return 0.5 * (np.linalg.slogdet(C)[1] + np.linalg.slogdet(M)[1] + e @ np.linalg.solve(C, e) + (n - k) * LN2PI - 2 * first) / (n - k)

    def sized(self, ratio):
        """With the ratio of the two noises fixed, the best size of both."""
        n, A = len(self.y), self.start(self.t)
        C = ratio * self.base + np.eye(n)
        beta = np.linalg.solve(A.T @ np.linalg.solve(C, A), A.T @ np.linalg.solve(C, self.y))
        e = self.y - A @ beta
        r = e @ np.linalg.solve(C, e) / (n - A.shape[1])
        return ratio * r, r

    def em(self, q, r):
        """One round of EM from the posterior of all places and speeds at once: the expected squares of the pushes and of the errors."""
        t, n, k = self.t, len(self.t), 2 if self.speed else 1
        s = np.minimum.outer(t, t)
        A, P = self.start(t), q * self.base
        if self.speed:                                            # places first, then speeds
            A = np.vstack([A, np.column_stack([np.zeros(n), np.ones(n)])])
            a, b = t[:, None], t[None, :]
            xv = np.where(a <= b, a ** 2 / 2, a * b - b ** 2 / 2)
            P = q * np.block([[self.base, xv], [xv.T, s]])
        C, H, c = P[:n, :n] + r * np.eye(n), A[:n], P[:, :n]
        G = np.linalg.inv(H.T @ np.linalg.solve(C, H))
        beta = G @ (H.T @ np.linalg.solve(C, self.y))
        mean = A @ beta + c @ np.linalg.solve(C, self.y - H @ beta)
        rest = A - c @ np.linalg.solve(C, H)
        V = P - c @ np.linalg.solve(C, c.T) + rest @ G @ rest.T
        push = 0.0
        for i in range(1, n):
            g, D = t[i] - t[i - 1], np.zeros((k, k * n))
            D[0, i], D[0, i - 1] = 1, -1
            if self.speed:
                D[0, n + i - 1], D[1, n + i], D[1, n + i - 1] = -g, 1, -1
            W = np.array([[g ** 3 / 3, g ** 2 / 2], [g ** 2 / 2, g]]) if self.speed else np.array([[g]])
            d = D @ mean
            push += np.trace(np.linalg.solve(W, np.outer(d, d) + D @ V @ D.T))
        return push / (k * (n - 1)), (np.sum((self.y - mean[:n]) ** 2) + np.trace(V[:n, :n])) / n

    def best(self, q, r):
        f = lambda z: self.loss(np.exp(z[0]), np.exp(z[1]))
        z = np.log([q, r])
        for _ in range(3):
            z = minimize(f, z, method='Nelder-Mead', options=dict(xatol=1e-11, fatol=1e-16, maxiter=4000)).x
        return np.exp(z)

    def ahead(self, q, r, more):
        """Every row guessed from the rows before it, then the times after the last one."""
        n, k = len(self.y), 2 if self.speed else 1
        out = [self.y[0]] * k
        out += [self.at(self.t[i:i + 1], q, r, i)[0][0] for i in range(k, n)]
        return np.concatenate([out, self.at(more, q, r, n)[0]])


if __name__ == '__main__':
    ref = _ref.Ref('kalman-filter', 'dense Gaussian algebra (numpy) and scipy')
    rng = np.random.default_rng(3)
    uneven = np.cumsum(rng.uniform(0.3, 2.5, 50)) + 7
    wave = 4 * np.sin(uneven / 9) + rng.normal(scale=0.8, size=50)
    track, walk = sets.load('track'), sets.load('random-walk')
    series = {'track': (track['X'][:80, 0], track['y'][:80]), 'walk': (walk['X'][:90, 0], walk['y'][:90]), 'uneven times': (uneven, wave)}
    for name, (t, y) in series.items():
        for speed in (True, False):
            D = Dense(t, y, speed)
            more = np.arange(1, 13) * 1.0
            test = np.concatenate([t, t[-1] + more * D.unit])
            params = {'motion': 'speed' if speed else 'place', 'ratio': 0.05, 'rounds': 300}
            q, r = D.sized(0.05)
            ref.case(f'{name}, noise by hand, {params["motion"]}', X=t, y=y, way='fixed', params=params, test=test, expect={'predict': D.ahead(q, r, D.t[-1] + more), 'q': q, 'r': r}, near=1e-9)
            for rounds in (1, 3):
                a, b = q, r
                for _ in range(rounds):
                    a, b = D.em(a, b)
                ref.case(f'{name}, EM, {rounds} rounds, {params["motion"]}', X=t, y=y, way='em', params={**params, 'rounds': rounds}, expect={'q': a, 'r': b}, near=1e-9)
            q, r = D.best(q, r)
            print(name, speed, 'q', q, 'r', r, 'loss', D.loss(q, r))
            ref.case(f'{name}, likelihood, {params["motion"]}', X=t, y=y, way='likelihood', params=params, test=test, expect={'predict': D.ahead(q, r, D.t[-1] + more), 'q': q, 'r': r}, near=1e-6)
            if not speed:                                         # with a speed EM needs thousands of rounds: its single rounds are compared above
                ref.case(f'{name}, EM to the end, {params["motion"]}', X=t, y=y, way='em', params=params, test=test, expect={'predict': D.ahead(q, r, D.t[-1] + more), 'q': q, 'r': r}, near=1e-4)
    ref.write()
