"""Policy gradient: what the trained behaviour is worth, against the best there can be. The best of the grids is worked out from rules written down a second time
(_grid.py), the best of the pole is an episode that lasts to its end. The model may be better than `expect`, and worse by `near` at most.

The losses, their gradients, five steps of Adam and the motion of the pole were compared with PyTorch and scipy by a script of their own; the page's PyTorch code
trains the same way again."""
import _ref
import _grid

r, G = _ref.Ref('policy-gradient', 'value iteration in numpy'), _grid.worlds()
best = {name: G[name].play(G[name].soft(G[name].best(1.0 if name != 'ice' else 0.99999), 0)) for name in ('cliff', 'maze', 'ice')}
for way in ('reinforce', 'baseline', 'actor', 'ppo'):
    r.case(f'pole, {way}', way=way, params={'agents': 1}, expect={'score.reward': 500, 'score.solved': 1}, same='score', near={'score.reward': 1, 'score.solved': 0.01})
# once a way is found the policy is soon sure of it, so it may stay on one that is a few moves longer than the shortest
r.case('cliff, ppo', data=G['cliff'].world, way='ppo', params={'agents': 1}, expect={'score.reward': best['cliff'][0], 'score.solved': 1}, same='score', near={'score.reward': 4.01, 'score.solved': 0.001})
r.case('maze, ppo', data=G['maze'].world, way='ppo', params={'agents': 1}, expect={'score.reward': best['maze'][0], 'score.solved': 1}, same='score', near={'score.reward': 2.01, 'score.solved': 0.001})
for way in ('reinforce', 'ppo'):
    r.case(f'ice, {way}', data=G['ice'].world, way=way, params={'agents': 1}, expect={'score.reward': best['ice'][0], 'score.solved': best['ice'][1]}, same='score', near=0.02)
r.write()
