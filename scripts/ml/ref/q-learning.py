"""Q-learning against the exact table. The worlds and the Bellman equation are written down a second time in _grid.py; nothing is learned here.

A walker that only makes random moves (explore 1) must still learn the best behaviour: that is what off-policy means. Where the world has no luck and the rate is 1,
its table must be exact to the last digits. On the ice the noise stays, so there the distance is a statistical one."""
import _ref
import _grid

r, G = _ref.Ref('q-learning', 'value iteration in numpy'), _grid.worlds()


def case(name, world, way, gamma, near, luck=False, **params):
    g = G[world]
    Q = g.best(gamma)
    calm, loose = g.play(g.soft(Q, 0)), g.play(g.soft(Q, 0.1))
    expect = {'q': Q.ravel(), 'values': Q.max(1), 'score.reward': calm[0], 'score.trying': loose[0], 'score.found': calm[1], 'score.gap': 0}
    if luck:                                                         # pairs that are hardly ever tried stay far from exact: compare what the table is good for
        expect = {k: v for k, v in expect.items() if k.startswith('score')}
    r.case(name, data=g.world, way=way, params={'discount': gamma, **params}, expect=expect, near=near)


sure = {'rate': 1, 'fall': False, 'explore': 1}
case('cliff, random walker', 'cliff', 'one', 1, 1e-9, episodes=2000, **sure)
case('cliff, random walker, discount', 'cliff', 'one', 0.9, 1e-9, episodes=2000, **sure)
case('windy field, random walker', 'windy', 'one', 1, 1e-9, episodes=10000, **sure)
case('maze, random walker, discount', 'maze', 'one', 0.95, 1e-9, episodes=5000, **sure)
case('cliff, two tables', 'cliff', 'double', 1, 1e-9, episodes=5000, **sure)
case('cliff, replay', 'cliff', 'replay', 1, 1e-9, episodes=500, replays=5, **sure)
case('windy field, replay', 'windy', 'replay', 0.9, 1e-9, episodes=3000, replays=5, **sure)
case('cliff, traces of length 0', 'cliff', 'traces', 1, 1e-9, episodes=2000, **{**sure, 'lambda': 0})
case('maze, traces', 'maze', 'traces', 0.95, 1e-9, episodes=5000, **{**sure, 'lambda': 0.8})
for way, near, more in (('one', 0.02, {'episodes': 20000}), ('double', 0.1, {'episodes': 20000}), ('replay', 0.02, {'episodes': 5000, 'replays': 10}), ('traces', 0.03, {'episodes': 20000, 'lambda': 0.3})):
    case(f'ice, {way}', 'ice', way, 0.99, near, luck=True, rate=0.5, fall=True, explore=0.3, **more)
r.write()
