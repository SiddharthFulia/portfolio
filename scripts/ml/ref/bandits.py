"""Bandits: the expected regret of two coins worked out without chance (every state of the two counts), a case without luck, and larger worlds simulated with numpy."""
import _ref
import numpy as np
from scipy.special import betaln

r = _ref.Ref('bandits', 'numpy and scipy: exact sums over all states, and 4,000 simulated runs')


def arms(means, pay='coin', spread=0):
    return {'world': {'id': 'test', 'title': 'Test', 'about': '', 'kind': 'arms', 'pay': pay, 'spread': spread, 'arms': [{'label': f'M{i + 1}', 'mean': m} for i, m in enumerate(means)]}}


def beats(s1, f1, s2, f2):
    """P(x > y) for x ~ Beta(1 + s1, 1 + f1) and y ~ Beta(1 + s2, 1 + f2), all whole numbers: a finite sum, no simulation."""
    i = np.arange(0, int(s1.max()) + 1)[:, None]
    term = np.where(i <= s1, np.exp(betaln(1 + s2 + i, 2 + f1 + f2) - np.log(1 + f1 + i) - betaln(1 + i, 1 + f1) - betaln(1 + s2, 1 + f2)), 0)
    return term.sum(0)


def exact(means, T, way, eps=0.1, c=1.41):
    """Expected regret and share of the best of two coins after T pulls: the chance of every state (n1, s1, s2) is carried from pull to pull."""
    (p, q), gap = means, max(means) - np.array(means)
    P = np.zeros((T + 2, T + 2, T + 2))
    P[0, 0, 0] = 1
    regret, good = 0.0, 0.0
    for t in range(1, T + 1):
        n1, s1, s2 = np.nonzero(P)
        w, n2 = P[n1, s1, s2], t - 1 - n1
        if way == 'thompson':
            first = beats(s1, n1 - s1, s2, n2 - s2)
        else:
            with np.errstate(divide='ignore', invalid='ignore'):
                bonus = c if way == 'ucb' else 0
                a = np.where(n1 == 0, np.inf, s1 / n1 + bonus * np.sqrt(np.log(t) / n1))
                b = np.where(n2 == 0, np.inf, s2 / n2 + bonus * np.sqrt(np.log(t) / n2))
            first = np.where(a == b, 0.5, a > b)
            if way == 'epsilon':
                first = (1 - eps) * first + eps / 2
        regret += (w * (first * gap[0] + (1 - first) * gap[1])).sum()
        good += (w * np.where(gap[0] == 0, first, 1 - first)).sum()
        P = np.zeros_like(P)
        np.add.at(P, (n1 + 1, s1 + 1, s2), w * first * p)
        np.add.at(P, (n1 + 1, s1, s2), w * first * (1 - p))
        np.add.at(P, (n1, s1, s2 + 1), w * (1 - first) * q)
        np.add.at(P, (n1, s1, s2), w * (1 - first) * (1 - q))
    return regret, good / T


def simulate(means, T, way, rng, runs=4000, eps=0.1, calm=False, c=1.41, spread=None):
    means, row, k = np.array(means), np.arange(runs), len(means)
    N, S, regret = np.zeros((runs, k)), np.zeros((runs, k)), np.zeros(runs)
    for t in range(1, T + 1):
        if way == 'thompson':
            score = rng.beta(1 + S, 1 + N - S) if spread is None else rng.normal(S / (N + 0.01), spread / np.sqrt(N + 0.01))
        else:
            with np.errstate(divide='ignore', invalid='ignore'):
                score = S / N + (c * (1 if spread is None else 2 * spread) * np.sqrt(np.log(t) / N) if way == 'ucb' else 0)
            score[N == 0] = np.inf
        ties = score == score.max(1, keepdims=True)
        a = np.where(ties, rng.random((runs, k)), -1).argmax(1)                  # chance decides between equal ones
        if way == 'epsilon':
            e = eps * 100 / t if calm and t > 100 else eps
            a = np.where(rng.random(runs) < e, rng.integers(k, size=runs), a)
        pay = rng.random(runs) < means[a] if spread is None else rng.normal(means[a], spread)
        N[row, a] += 1
        S[row, a] += pay
        regret += means.max() - means[a]
    return regret.mean(), N[:, means.argmax()].mean() / T


if __name__ == '__main__':
    for way, near in (('epsilon', 0.1), ('ucb', 0.04), ('thompson', 0.06)):
        regret, best = exact((0.4, 0.6), 50, way)
        print('exact', way, regret, best)
        r.case(f'two coins, exact, {way}', data=arms([0.4, 0.6]), way=way, params={'pulls': 50, 'runs': 300}, expect={'score.regret': regret, 'score.best': best}, near=near)
    # a machine that always pays and two that never do: no luck in it, so the bound alone decides and the answer is exact
    regret, best = simulate([1, 0, 0], 1000, 'ucb', np.random.default_rng(0), runs=50)
    r.case('without luck, ucb', data=arms([1, 0, 0]), way='ucb', params={'pulls': 1000, 'runs': 20}, expect={'score.regret': regret, 'score.best': best}, near=1e-9)
    rng = np.random.default_rng(1)
    five, bells = [0.3, 0.55, 0.15, 0.7, 0.45], [0.2, -0.8, 1.5, 0.4, 1.2, -1.5, -0.1, -1.0, 0.9, -0.5]
    for name, world, spread, way, near, more in (
        ('five coins', five, None, 'epsilon', 0.1, {}), ('five coins, falling', five, None, 'epsilon', 0.15, {'calm': True}), ('five coins', five, None, 'ucb', 0.03, {}), ('five coins', five, None, 'thompson', 0.06, {}),
        ('ten bells', bells, 1, 'ucb', 0.03, {}), ('ten bells', bells, 1, 'thompson', 0.06, {}),
    ):
        regret, best = simulate(world, 1000, way, rng, spread=spread, **more)
        print(name, way, regret, best)
        r.case(f'{name}, {way}', data=arms(world, 'coin' if spread is None else 'bell', spread or 0), way=way, params={'pulls': 1000, 'runs': 300, **more}, expect={'score.regret': regret, 'score.best': best}, near=near)
    r.write()
