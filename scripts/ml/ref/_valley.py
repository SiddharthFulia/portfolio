"""The car in the valley, written down a second time, and the fewest moves in which it can be done: value iteration on a fine net of places and speeds."""
import numpy as np


def best(most=200, places=901, speeds=701, motor=0.001, pull=0.0025, low=-1.2, high=0.6, fast=0.07, goal=0.5):
    x, v = np.linspace(low, high, places), np.linspace(-fast, fast, speeds)
    X, W = np.meshgrid(x, v, indexing='ij')
    roads = []
    for u in (-1, 0, 1):
        w = np.clip(W + motor * u - pull * np.cos(3 * X), -fast, fast)
        y = np.clip(X + w, low, high)
        w = np.where((y == low) & (w < 0), 0, w)
        i, j = (y - low) / (high - low) * (places - 1), (w + fast) / (2 * fast) * (speeds - 1)
        a, b = np.minimum(i.astype(int), places - 2), np.minimum(j.astype(int), speeds - 2)
        roads.append((y >= goal, a, b, i - a, j - b))
    V = np.zeros_like(X)                                     # moves still needed, worked out backwards from the goal
    for _ in range(most):
        new = np.full_like(V, np.inf)
        for over, a, b, p, q in roads:
            then = (1 - p) * ((1 - q) * V[a, b] + q * V[a, b + 1]) + p * ((1 - q) * V[a + 1, b] + q * V[a + 1, b + 1])
            new = np.minimum(new, np.where(over, 1, 1 + then))
        V = new
    k = speeds // 2
    return float(np.interp(np.linspace(-0.6, -0.4, 401), x, V[:, k]).mean())


if __name__ == '__main__':
    print(best(), best(places=1801, speeds=1401))
