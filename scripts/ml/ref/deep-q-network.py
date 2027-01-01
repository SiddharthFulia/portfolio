"""Deep Q network: what the trained behaviour is worth, against the best there can be. The best of the grids comes from _grid.py, the best of the car from value
iteration on a fine net of places and speeds (_valley.py), the best of the pole is an episode that lasts to its end. The model may be better, and worse by `near` at most."""
import _ref
import _grid
import _valley

r, G = _ref.Ref('deep-q-network', 'value iteration in numpy'), _grid.worlds()
for way in ('double', 'dqn'):
    r.case(f'pole, {way}', way=way, params={'agents': 1}, expect={'score.reward': 500, 'score.solved': 1}, same='score', near={'score.reward': 1, 'score.solved': 0.01})
for name, gamma in (('cliff', 1.0), ('maze', 1.0), ('ice', 0.99999)):
    pay, goal = G[name].play(G[name].soft(G[name].best(gamma), 0))
    for way in ('double', 'dqn'):
        r.case(f'{name}, {way}', data=G[name].world, way=way, params={'agents': 1}, expect={'score.reward': pay, 'score.solved': goal}, same='score', near=1e-6)
car = {'world': {'id': 'test', 'title': 'Test', 'about': '', 'kind': 'physics', 'rules': 'car', 'most': 200,
                 'set': {'motor': 0.001, 'pull': 0.0025, 'low': -1.2, 'high': 0.6, 'fast': 0.07, 'goal': 0.5}}}
r.case('car, double', data=car, way='double', params={'agents': 1}, expect={'score.reward': -_valley.best(places=451, speeds=351), 'score.solved': 1}, same='score', near={'score.reward': 6, 'score.solved': 0.01})
r.write()
