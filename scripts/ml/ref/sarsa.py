"""SARSA against exact tables. With explore 1 the behaviour never changes, so its worth is the answer of one linear system (numpy.linalg.solve). With explore below 1
the best behaviour that still makes random moves comes from the Bellman equation of _grid.py. Expected SARSA has no noise where the world has none, so it must be
exact; the other ways draw the next move, so their distance is a statistical one."""
import _ref
import _grid
import numpy as np

r, G = _ref.Ref('sarsa', 'a linear system solved by numpy'), _grid.worlds()


def random_walk(name, world, way, gamma, near, start_only=False, **params):
    g = G[world]
    q = g.worth(np.full((g.n, 4), 0.25), gamma).ravel()
    expect = {f'q.{i}': q[i] for i in range(g.start * 4, g.start * 4 + 4)} if start_only else {'q': q}      # the start is visited most, so its noise is small
    r.case(name, data=g.world, way=way, params={'discount': gamma, 'explore': 1, **params}, expect=expect, near=near)


def best(name, world, way, gamma, eps, near, scores_only=False, **params):
    g = G[world]
    Q = g.best(gamma, eps)
    calm, loose = g.play(g.soft(Q, 0)), g.play(g.soft(Q, 0.1))
    expect = {'score.reward': calm[0], 'score.trying': loose[0], 'score.found': calm[1]} if scores_only else {'q': Q.ravel(), 'score.reward': calm[0], 'score.trying': loose[0], 'score.gap': 0}
    r.case(name, data=g.world, way=way, params={'discount': gamma, 'explore': eps, **params}, expect=expect, near=near)


random_walk('cliff, random behaviour, expected', 'cliff', 'expected', 0.9, 1e-9, rate=1, fall=False, episodes=3000)
random_walk('maze, random behaviour, expected', 'maze', 'expected', 0.95, 1e-9, rate=1, fall=False, episodes=20000)
best('cliff, 30 % random moves, expected', 'cliff', 'expected', 1, 0.3, 1e-6, rate=1, fall=False, episodes=20000)
best('windy field, 30 % random moves, expected', 'windy', 'expected', 0.9, 0.3, 0.01, scores_only=True, rate=1, fall=False, episodes=20000)
for way, more in (('one', {}), ('steps', {'steps': 4}), ('traces', {'lambda': 0.8}), ('expected', {})):
    random_walk(f'cliff, random behaviour, {way}', 'cliff', way, 0.9, 0.05, start_only=True, rate=0.5, fall=True, episodes=20000, **more)
    random_walk(f'ice, random behaviour, {way}', 'ice', way, 0.99, 0.004, start_only=True, rate=0.5, fall=True, episodes=20000, **more)
best('ice, 10 % random moves', 'ice', 'one', 0.99, 0.1, 0.03, scores_only=True, rate=0.5, fall=True, episodes=20000)
best('cliff, the 15 moves', 'cliff', 'expected', 1, 0.1, 1e-6, scores_only=True, rate=0.5, fall=True, episodes=5000)
r.write()
