const t = String.raw;

export default {
  slug: 'deep-q-network',
  title: 'Deep Q-network',
  also: ['DQN', 'Double DQN', 'Deep Q-learning'],
  family: 'reward',
  level: 3,
  about: 'A net learns what each action will bring, from a memory of old moves and a slow copy of itself.',
  idea: [
    'Q-learning keeps a table with the worth of every move in every state. A pole on a cart has no table: its place, speed and lean are numbers with endlessly many values. So a net takes the place of the table. It gets the four numbers and says for each push how much reward is still to come.',
    'To learn, it needs an answer to aim at. It builds one itself: the reward of this move, plus what it promises for the best move in the next state. That is a net which learns from its own words, and left alone it talks itself into promises that no world can keep.',
    'Two parts hold it down. A memory keeps the last 20,000 moves, and each step learns from 64 of them drawn by chance, not from the last second of one episode. And the promise for the next state comes from a copy of the net that follows slowly. Take one of them away on this page and see what happens.',
  ],
  phases: [
    { id: 'start', title: 'A net that promises nothing', say: 'The last weights are close to 0, so the net says about 0 for both pushes. The second curve compares what it promises with what it really gets.', eq: ['value', 'greedy'] },
    { id: 'act', title: 'Act by the greatest promise', say: 'The bars show what the net expects from each action, and the greater one is done. Episodes like this one are tests, nothing is learned from them.', eq: ['greedy', 'gap'] },
    { id: 'draw', title: 'Draw old moves', say: 'The agent makes moves, some of them by chance, and each is written down with its reward and the state after it. For a step 64 of them are drawn. The dots are their states, coloured by how far the net was off.', eq: ['loss'] },
    { id: 'target', title: 'Build the target', say: 'Reward plus the discounted promise for the next state. When the pole has fallen nothing follows, and the target is the reward alone. Every move on the pole pays the same, so only the falls tell the net what was wrong.', eq: ['target', 'double'] },
    { id: 'step', title: 'One step downhill', say: 'The net moves a little towards the targets. They count as fixed numbers in this step, although they come from a net too.', eq: ['loss', 'slope'] },
    { id: 'copy', title: 'The copy follows', say: 'The copy goes a small part of the way towards the net. So the targets change slowly, and the net has something to aim at that does not run ahead of it.', eq: ['copy'], ways: ['double', 'dqn', 'no-memory'] },
    { id: 'learn', title: 'One step for every four moves', say: 'The same again, thousands of times, with less and less chance in the moves. After each part of the run five test episodes are played. Good agents often get worse again for a while, which is normal for this method.', eq: ['chance', 'bellman'] },
    { id: 'done', title: 'Done', say: 'The weights with the best test are kept, and new episodes show what they are worth. Below the training you can push the pole yourself.', eq: ['greedy'] },
  ],
  math: [
    { id: 'value', title: 'What the net says', tex: t`Q_\theta(s, a) = \left( W_2 \max(0,\, W_1 s + b_1) + b_2 \right)_a \;\approx\; \mathbb{E}\left[\, r_0 + \gamma r_1 + \gamma^2 r_2 + \cdots \mid s, a \right]`, say: 'One output for each action: the discounted sum of all rewards to come, when this action is next and the best ones follow. Inside, all rewards are multiplied by 1 − γ, so that the numbers stay near 1. On a grid the first layer is a table with one row for each cell.', signs: [[t`Q_\theta(s,a)`, 'what the net promises for action a in state s'], [t`\theta`, 'all its weights'], [t`\gamma`, 'discount: what a reward is worth one move later']] },
    { id: 'greedy', title: 'The best action', tex: t`a^*(s) = \arg\max_a Q_\theta(s, a)`, say: 'Try both pushes in the net and do the one with the greater promise. This is how the trained agent acts.', signs: [['a^*', 'the action with the greatest promise']] },
    { id: 'chance', title: 'How much chance is left', tex: t`\varepsilon_n = \max\left( 0.05,\; 1 - 0.95\, \frac{n}{\xi N} \right)`, say: 'With this chance the agent does any action instead of the best one. At the beginning all moves are chance, or the memory would hold only what the net already believes.', signs: [[t`\varepsilon`, 'chance of any action'], ['n', 'moves made so far, out of N'], [t`\xi`, 'time to explore, as a share of the run']] },
    { id: 'target', title: 'The target', tex: t`y = r + \gamma\, \max_{a'} Q_{\bar\theta}(s', a')`, say: 'What the net should have said. If the episode is over, y = r. A pole that still stands when the time is up has not fallen, so there the promise for the next state is kept.', signs: [['y', 'target for this move'], ['r', 'reward of the move'], [t`s'`, 'the state after it'], [t`\bar\theta`, 'weights of the slow copy; without a copy the same as θ'], [t`\gamma`, 'discount']] },
    { id: 'double', title: 'The double choice', tex: t`y = r + \gamma\, Q_{\bar\theta}\!\left( s',\; \arg\max_{a'} Q_\theta(s', a') \right)`, say: 'The net chooses the next action and the copy says what it is worth. So one lucky error can no longer choose itself and praise itself.', signs: [[t`\theta`, 'the net: it chooses'], [t`\bar\theta`, 'the copy: it judges'], ['r', 'reward of the move'], [t`\gamma`, 'discount'], ['y', 'target']] },
    { id: 'loss', title: 'The loss', tex: t`L(\theta) = \frac1B \sum_{i=1}^{B} H\!\left( Q_\theta(s_i, a_i) - y_i \right), \qquad H(e) = \begin{cases} \tfrac12 e^2 & |e| \le 1 \\ |e| - \tfrac12 & |e| > 1 \end{cases}`, say: 'The mean over the moves that were drawn. Huber\'s loss is a square for small errors and a straight line for large ones, so that a single wild target cannot tear the net apart.', signs: [['B', 'number of moves for a step'], ['e', 'error: what the net said minus the target'], ['H', 'Huber loss']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`\frac{\partial L}{\partial Q_\theta(s_i, a_i)} = \frac1B\, \max\!\left( -1,\, \min(1,\, e_i) \right), \qquad \nabla_\theta L = \sum_i \frac{\partial L}{\partial Q_\theta(s_i, a_i)}\, \nabla_\theta Q_\theta(s_i, a_i)`, say: 'Only the output of the action that was done gets a derivative, the other one is left alone. The target y has none: it is held still on purpose.', signs: [['e_i', 'error of move i'], [t`\nabla_\theta Q_\theta`, 'how the promise changes with each weight, by the chain rule']] },
    { id: 'copy', title: 'The slow copy', tex: t`\bar\theta \leftarrow \bar\theta + \tau\, (\theta - \bar\theta)`, say: 'The first form of 2015 copied all weights at once after thousands of steps. Following a little after each step is the later form, by Lillicrap and others, and the one used here.', signs: [[t`\tau`, 'share of the way after each step'], [t`\bar\theta`, 'weights of the copy'], [t`\theta`, 'weights of the net']] },
    { id: 'gap', title: 'Promised and real', tex: t`\max_a Q_\theta(s_0, a) \quad \text{against} \quad G_0 = \sum_t \gamma^t r_t, \qquad G_0 \le \frac{1}{1 - \gamma}`, say: 'At the start of each test the promise is written down and compared with what came. On the pole each move pays 1, so with γ = 0.99 no agent can get more than 100. A promise above that is wrong for certain.', signs: [['G_0', 'discounted reward of the episode'], ['s_0', 'its first state'], [t`\gamma`, 'discount']] },
    { id: 'bellman', title: 'What it should lead to', tex: t`Q^*(s,a) = \mathbb{E}\left[\, r + \gamma \max_{a'} Q^*(s', a') \mid s, a \right]`, say: 'The Bellman equation. The exact values fit it in every state. For a table Q-learning is proved to get there. For a net there is no such proof, and the examples without the copy show why.', signs: [[t`Q^*`, 'the exact worth of each action'], [t`\mathbb{E}`, 'mean over what the world can answer']] },
  ],
  derive: [
    { tex: t`G_t = r_t + \gamma G_{t+1} \;\Longrightarrow\; Q^*(s,a) = \mathbb{E}\left[\, r + \gamma \max_{a'} Q^*(s',a') \mid s, a \right] =: (\mathcal{T} Q^*)(s,a)`, say: 'Take the first reward out of the sum and let only best moves follow. The right side is a rule T that turns any function into a new one, and the exact values are the function it leaves alone.' },
    { tex: t`\left| (\mathcal{T}Q)(s,a) - (\mathcal{T}Q')(s,a) \right| \le \gamma\, \mathbb{E}\left[ \max_{a'} \left| Q(s',a') - Q'(s',a') \right| \right] \le \gamma\, \lVert Q - Q' \rVert_\infty`, say: 'Two greatest values differ by no more than the lists differ somewhere. So T brings any two functions closer by the factor γ, and repeating it leads to the exact values from anywhere.' },
    { tex: t`\mathbb{E}\left[ (y - q)^2 \mid s, a \right] = \left( (\mathcal{T} Q_{\bar\theta})(s,a) - q \right)^2 + \operatorname{Var}(y \mid s, a)`, say: 'T needs the rules of the world, and the agent has only single moves. But the target y is right on average, and its noise is a part that no q can change. So plain regression on y, with the copy held still, finds T applied to the copy.' },
    { tex: t`\lVert Q_{k+1} - \mathcal{T} Q_k \rVert_\infty \le \epsilon \;\Longrightarrow\; \lVert Q_{k+1} - Q^* \rVert_\infty \le \gamma\, \lVert Q_k - Q^* \rVert_\infty + \epsilon \;\Longrightarrow\; \limsup_k \lVert Q_k - Q^* \rVert_\infty \le \frac{\epsilon}{1 - \gamma}`, say: 'Each round of regression misses T by up to ε. Add that to the line before and sum the geometric series. With γ = 0.99 an error of the net can grow a hundredfold, and the bound only holds if the net is good in all states at once.' },
    { tex: t`\nabla_\theta\, \tfrac12 (Q_\theta - y)^2 = (Q_\theta - y) \left( \nabla_\theta Q_\theta - \gamma \nabla_\theta Q_\theta(s', a') \right) \;\;\text{or}\;\; (Q_\theta - y)\, \nabla_\theta Q_\theta`, say: 'The full derivative has a second part, because y is made by a net as well. Keeping it also punishes luck in the world, which is wrong where the same move can end in different ways. Deep Q-learning drops it, and so it is not a descent on any fixed loss.' },
    { tex: t`Q(s_1) = w, \;\; Q(s_2) = 2w, \;\; r = 0: \quad \frac{dw}{dt} = \alpha\, (\gamma \cdot 2w - w) = \alpha\, (2\gamma - 1)\, w \;\Longrightarrow\; w(t) = w_0\, e^{\alpha (2\gamma - 1) t}`, say: 'What can go wrong, in one weight, after an example by Tsitsiklis and Van Roy. Only the move from the first state to the second is learned. Raising the first value raises the second one twice as much, and the target runs away. The true value is 0, yet for γ above one half w grows without end.' },
    { tex: t`\frac{dw}{dt} = \alpha\, (2\gamma \bar w - w), \quad \frac{d\bar w}{dt} = \tau\, (w - \bar w) \;\Longrightarrow\; \lambda \approx \frac{\alpha \tau\, (2\gamma - 1)}{\alpha + \tau}`, say: 'The same with a slow copy. The growth is still there, but its speed is now about τ and no longer α. The copy buys time, in which moves from other states can bring the truth in. It is a brake and no cure.' },
    { tex: t`\mathbb{E}\left[ \max_a X_a \right] \ge \max_a \mathbb{E}\left[ X_a \right], \qquad \text{two equal actions with normal noise } \sigma: \;\; \mathbb{E}\left[ \max \right] = \frac{\sigma}{\sqrt{\pi}}`, say: 'The greatest of several noisy numbers is never below each of them, so its mean is not below the greatest mean. Every target takes such a maximum, and the small excess is passed on from state to state.' },
    { tex: t`b = \arg\max_a A(a), \quad B \text{ independent of } A \;\Longrightarrow\; \mathbb{E}\left[ B(b) \right] = \mathbb{E}\left[ Q(b) \right] \le \max_a Q(a)`, say: 'Let one set of numbers choose and another one judge. If their errors have nothing to do with each other, the excess is gone. The net and its copy are relatives, so here it only gets smaller.' },
    { tex: t`\operatorname{Var}\!\left( \frac1B \sum_i g_i \right) = \frac{\sigma^2}{B} \left( 1 + (B - 1)\, \rho \right)`, say: 'Why the memory: the noise of a mean of B rows only falls like 1/B when the rows are unrelated. The newest 64 moves are the last 1.3 seconds, each almost the same as the one before. Then ρ is close to 1, and 64 rows are worth little more than one.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} = -\eta\, \nabla_\theta L(\theta, \bar\theta), \qquad \frac{d\bar\theta}{dt} = \tau\, (\theta - \bar\theta), \qquad \ddot h = \frac{g \sin h - \frac{\cos h}{M+m} \left( F + m l\, \dot h^2 \sin h \right)}{l \left( \frac43 - \frac{m \cos^2 h}{M+m} \right)}, \quad F = \pm 10\,\text{N}`,
    say: 'With small steps two sets of weights flow: the net runs down a loss that the copy defines, and the copy follows the net. The second equation can be solved: the copy is the mean of all earlier nets, weighed by exp(−τ × age). At τ = 0.02 it looks back about 50 steps, which are 200 moves. When the net stands still the copy meets it, and both solve the Bellman equation as well as the net is able to. The derivation shows that nothing forces them to get there. The third equation moves the pole. It follows from Lagrange\'s method and is solved by Runge-Kutta in steps of 0.02 seconds. The picture shows it for the trained agent, which always pushes with full force to one side or the other. Where the two halves of the field meet the arrows point at each other, so the pole is driven to this line and then shakes along it. The picture holds the cart still, and there the pole settles beside the upright place, by 6.5 degrees in the median of 24 trained agents.',
    signs: [[t`\bar\theta`, 'weights of the copy'], [t`\eta`, 'learning rate'], [t`\tau`, 'speed of the copy'], ['h', 'lean of the pole from upright'], ['F', 'push on the cart, by the sign of Q(s, right) − Q(s, left)'], ['M, m', 'mass of the cart, 1 kg, and of the pole, 0.1 kg'], ['l, g', 'half the length of the pole, 0.5 m, and 9.8 m/s²']],
    view: 'flow',
  },
  ways: {
    double: { say: 'The classic form with one change by van Hasselt: the net chooses the next action, the copy says what it is worth.', good: 'Of 240 agents 239 kept the pole up for 9.5 of 10 seconds in some test, and 192 still did at the end. On the cliff all of 20 found the shortest way, in the maze 17 of 20, and the other three needed two moves more.', bad: 'The promises are still too high: 117 on average after the training, 121 without the double choice. The most there can be is 100.' },
    dqn: { say: 'The form that learned to play Atari games from the screen in 2013: moves from a memory and targets by the greatest promise, since 2015 with a separate copy.', good: 'All of 240 agents got there too, with a fifth less work for each step than with the double choice.', bad: 'At the end of the run 176 of the 240 could still do it, a few less than with the double choice, which may still be luck. Keep the best weights, not the last ones.' },
    'no-copy': { say: 'The memory stays, but the net makes its own targets. Each step that raises a promise raises the target as well.', good: 'On the grids, where each cell has a row of its own, it often still works: all of 20 agents found the shortest way on the cliff, and 13 of 20 got through the maze.', bad: 'On the pole only one of 40 agents kept it up in any test, and lost it again. The promises grew beyond 1,000,000, where 100 is the most there can be. At a rate twenty times smaller six of ten got there for a while.' },
    'no-memory': { say: 'The copy stays, but each step sees only the 64 newest moves, one after the other. That is as much work as with the memory.', good: 'The pole is a kind world: it keeps showing the same few states, and all of 80 agents learned it for a while.', bad: 'Worlds with a long way punish it. None of 20 agents got through the maze, and with the car that is paid at the goal 6 of 20 got out of the valley in at least half of their episodes. With the memory all did.' },
    neither: { say: 'Q-learning with a net and nothing else, as one would write it down first. The newest moves, and targets made by the net itself.', good: 'On the frozen lake, a small world of 16 cells, nine of ten agents still found the best way.', bad: 'None of 30 agents learned the pole, and none of 20 got through the maze. The promises explode as they do without the copy.' },
  },
  cost: { train: t`O\!\left( \tfrac{N}{k} \cdot B \cdot P \right)`, predict: t`O(P)`, memory: t`O(M d + P)`, say: 'N moves with a step after every k of them, B moves for a step, P weights, M moves of d numbers in the memory. Each step asks the net two or three times and goes back through it once. Three agents with 60,000 moves each take about 12 seconds on one core, with double Q.' },
  good: [
    'Moves that are expensive: each one is used about sixteen times here, and old records of other players can be learned from as well.',
    'A short list of actions and a state of many numbers or a picture. For games the first layers are convolutions.',
    'The best behaviour counts in the end, and mistakes during the training cost nothing.',
  ],
  bad: [
    'Actions that are not a list, such as a steering angle: the greatest value over all angles is a search of its own. Policy gradient does it directly.',
    'When a training has to work the first time. Agents get worse and recover again and again, also with all parts in place.',
    'Small worlds. A table gets the exact values there, with a proof, in a few thousandths of a second. See Q-learning.',
    'Worlds where the best behaviour is a matter of chance. The greatest promise always gives the same action.',
  ],
  mistakes: [
    'Believing the promise. Without the copy it climbs by the minute while the agent does not stand for a fifth of a second. Only test episodes count.',
    'Testing with the chance of any action still on. Then the number mixes what the net knows with pushes that were drawn: 24 trained agents lasted 499 moves without them and 486 with one in twenty.',
    'Writing “over” into the memory when only the time was up. Then the net learns that a pole that stands for 10 seconds is about to fall.',
    'Keeping the last weights. Of 240 agents of the classic form 64 could no longer do at the end what they had done in an earlier test.',
    'Judging a change by one run. With the same settings one agent got there after 1,500 moves and another one after 44,000.',
    'Letting the derivative run through the target. It is a plain number in this step, in PyTorch with torch.no_grad.',
  ],
  code: {
    numpy: `import numpy as np
rng = np.random.default_rng(0)
M, m, l, g, dt, tilt = 1.0, 0.1, 0.5, 9.8, 0.02, np.radians(12)   # cart, pole, half its length

def slope(s, F):                                  # the equations of motion, one row per pole
    x, v, h, w = s.T
    a = (F + m * l * w**2 * np.sin(h)) / (M + m)
    turn = (g * np.sin(h) - a * np.cos(h)) / (l * (4 / 3 - m * np.cos(h)**2 / (M + m)))
    return np.stack([v, a - m * l * turn * np.cos(h) / (M + m), w, turn], 1)

def move(s, a):                                   # 20 milliseconds, Runge-Kutta
    F = np.where(a == 1, 10.0, -10.0)
    k1 = slope(s, F); k2 = slope(s + dt / 2 * k1, F); k3 = slope(s + dt / 2 * k2, F); k4 = slope(s + dt * k3, F)
    s = s + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return s, (np.abs(s[:, 0]) > 2.4) | (np.abs(s[:, 2]) > tilt)

see = lambda s: s / [2.4, 2, tilt, 2]
def net(W, X):                                    # one hidden layer of 64 units with ReLU
    H = np.maximum(X @ W[0] + W[1], 0)
    return H, H @ W[2] + W[3]
def test(W, n):                                   # mean length of n episodes without chance
    s, alive, total = rng.uniform(-0.05, 0.05, (n, 4)), np.ones(n, bool), 0
    for t in range(500):
        total += alive.sum()
        s, lost = move(s, net(W, see(s))[1].argmax(1))
        alive &= ~lost
        if not alive.any(): break
    return total / n

E, N = 8, 40000                                   # eight poles at once, so numpy has more to do in one call
theta = [rng.normal(0, 0.7, (4, 64)), np.zeros(64), rng.normal(0, 0.002, (64, 2)), np.zeros(2)]
copy, kept, best = [p.copy() for p in theta], None, -1
m1, m2, k = [0 * p for p in theta], [0 * p for p in theta], 0
S, A, R, Z, end = np.zeros((N, 4)), np.zeros(N, int), np.full(N, 0.01), np.zeros((N, 4)), np.zeros(N, bool)
s, age = rng.uniform(-0.05, 0.05, (E, 4)), np.zeros(E, int)
for n in range(0, N, E):
    chance = max(0.05, 1 - 0.95 * n / (0.2 * N))
    a = np.where(rng.random(E) < chance, rng.integers(2, size=E), net(theta, see(s))[1].argmax(1))
    new, lost = move(s, a)
    S[n:n + E], A[n:n + E], Z[n:n + E], end[n:n + E] = s, a, new, lost
    age += 1
    over = lost | (age >= 500)                    # cut after 500 moves, but only a fall is an end
    s, age = np.where(over[:, None], rng.uniform(-0.05, 0.05, (E, 4)), new), np.where(over, 0, age)
    for _ in range(4 if n >= 1000 else 0):
        i = rng.integers(n + E, size=64)                                      # 64 moves from the memory
        nxt, row = see(Z[i]), np.arange(64)
        choice = net(theta, nxt)[1].argmax(1)                                 # the net chooses, the copy judges
        y = R[i] + 0.99 * ~end[i] * net(copy, nxt)[1][row, choice]
        X = see(S[i])
        H, q = net(theta, X)
        d = np.zeros((64, 2))
        d[row, A[i]] = np.clip(q[row, A[i]] - y, -1, 1) / 64                  # the slope of the Huber loss
        e = d @ theta[2].T * (H > 0)
        k += 1
        for j, grad in enumerate([X.T @ e, e.sum(0), H.T @ d, d.sum(0)]):     # Adam, then the copy follows
            m1[j] = 0.9 * m1[j] + 0.1 * grad
            m2[j] = 0.999 * m2[j] + 0.001 * grad**2
            theta[j] -= 0.002 * (1 - n / N) * m1[j] / (1 - 0.9**k) / (np.sqrt(m2[j] / (1 - 0.999**k)) + 1e-8)
            copy[j] += 0.01 * (theta[j] - copy[j])
    if n % 1000 == 0 and (now := test(theta, 5)) >= best:                     # keep the best, a later step can undo it
        best, kept = now, [p.copy() for p in theta]
answer = test(kept, 100)
print(answer)`,
    library: `import copy
import numpy as np
import torch
from torch import nn
torch.manual_seed(0)
torch.set_default_dtype(torch.float64)            # numpy moves the poles, both count with the same digits
M, m, l, g, dt, tilt = 1.0, 0.1, 0.5, 9.8, 0.02, np.radians(12)   # cart, pole, half its length

def slope(s, F):                                  # the equations of motion, one row per pole
    x, v, h, w = s.T
    a = (F + m * l * w**2 * np.sin(h)) / (M + m)
    turn = (g * np.sin(h) - a * np.cos(h)) / (l * (4 / 3 - m * np.cos(h)**2 / (M + m)))
    return np.stack([v, a - m * l * turn * np.cos(h) / (M + m), w, turn], 1)

def move(s, a):                                   # 20 milliseconds, Runge-Kutta
    F = np.where(a == 1, 10.0, -10.0)
    k1 = slope(s, F); k2 = slope(s + dt / 2 * k1, F); k3 = slope(s + dt / 2 * k2, F); k4 = slope(s + dt * k3, F)
    s = s + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    return s, (np.abs(s[:, 0]) > 2.4) | (np.abs(s[:, 2]) > tilt)


size = torch.tensor([2.4, 2, tilt, 2])
def begin(n): return (0.1 * torch.rand(n, 4) - 0.05).numpy()
@torch.no_grad()
def test(net, n):                                 # mean length of n episodes without chance
    s, alive, total = begin(n), np.ones(n, bool), 0
    for t in range(500):
        total += alive.sum()
        s, lost = move(s, net(torch.tensor(s) / size).argmax(1).numpy())
        alive &= ~lost
        if not alive.any(): break
    return float(total / n)

E, N = 8, 40000                                   # eight poles at once, so torch has more to do in one call
net = nn.Sequential(nn.Linear(4, 64), nn.ReLU(), nn.Linear(64, 2))
with torch.no_grad():
    net[2].weight *= 0.01                         # at the start the net promises about nothing
slow, kept, best = copy.deepcopy(net), None, -1   # the slow copy gives the targets
adam = torch.optim.Adam(net.parameters(), lr=0.002)
fall = torch.optim.lr_scheduler.LambdaLR(adam, lambda k: max(0.01, 1 - 4 * k / N))
S, A, Z, end = torch.zeros(N, 4), torch.zeros(N, dtype=torch.long), torch.zeros(N, 4), torch.zeros(N)
s, age = begin(E), np.zeros(E)
for n in range(0, N, E):
    chance = max(0.05, 1 - 0.95 * n / (0.2 * N))
    with torch.no_grad():
        a = torch.where(torch.rand(E) < chance, torch.randint(2, (E,)), net(torch.tensor(s) / size).argmax(1))
    new, lost = move(s, a.numpy())
    for memory, part in zip((S, A, Z, end), (s, a, new, lost)):
        memory[n:n + E] = torch.as_tensor(part)
    age += 1
    over = lost | (age >= 500)                    # cut after 500 moves, but only a fall is an end
    s, age = np.where(over[:, None], begin(E), new), np.where(over, 0, age)
    for _ in range(2 if n >= 1000 else 0):
        i = torch.randint(n + E, (64,))                                       # 64 moves from the memory
        with torch.no_grad():
            choice = net(Z[i] / size).argmax(1, keepdim=True)                 # the net chooses, the copy judges
            y = 0.01 + 0.99 * (1 - end[i]) * slow(Z[i] / size).gather(1, choice)[:, 0]
        loss = nn.functional.smooth_l1_loss(net(S[i] / size).gather(1, A[i][:, None])[:, 0], y)
        adam.zero_grad()
        loss.backward()
        adam.step()
        fall.step()
        with torch.no_grad():
            for c, p in zip(slow.parameters(), net.parameters()):
                c += 0.01 * (p - c)                                           # the copy follows
    if n % 1000 == 0 and (now := test(net, 5)) >= best:                       # keep the best, a later step can undo it
        best, kept = now, copy.deepcopy(net)
answer = test(kept, 100)
print(answer)`,
    libraryName: 'PyTorch',
    way: 'double',
    params: {},
    gives: 'reward',
    same: 'score',
    near: 5,
  },
  stage: {
    sets: ['pole', 'car', 'car-energy', 'cliff', 'maze', 'ice'], set: 'pole', way: 'double',
    views: ['plane:world', 'cells', 'series', 'series:trust', 'bars', 'plane:mind', 'flow', 'values'],
    names: { values: { reward: 'Reward of a test episode', chance: 'Chance of any action', promise: 'Promised at the start', real: 'Really got, discounted', miss: 'Error against the targets' } },
  },
  large: null,
  related: ['q-learning', 'policy-gradient', 'sarsa', 'backpropagation', 'adam-family', 'markov-chain'],
  sources: [
    { title: 'V. Mnih and others: Playing Atari with deep reinforcement learning (2013)', url: 'https://arxiv.org/abs/1312.5602' },
    { title: 'V. Mnih and others: Human-level control through deep reinforcement learning (2015)', url: 'https://doi.org/10.1038/nature14236' },
    { title: 'H. van Hasselt, A. Guez, D. Silver: Deep reinforcement learning with double Q-learning (2015)', url: 'https://arxiv.org/abs/1509.06461' },
    { title: 'L. Lin: Self-improving reactive agents based on reinforcement learning, planning and teaching (1992), on replay', url: 'https://doi.org/10.1007/BF00992699' },
    { title: 'T. Lillicrap and others: Continuous control with deep reinforcement learning (2015), on the slow copy', url: 'https://arxiv.org/abs/1509.02971' },
    { title: 'J. Tsitsiklis, B. Van Roy: Feature-based methods for large scale dynamic programming (1996), on divergence', url: 'https://doi.org/10.1007/BF00114724' },
    { title: 'F. Pardo and others: Time limits in reinforcement learning (2017)', url: 'https://arxiv.org/abs/1712.00378' },
    { title: 'R. Florian: Correct equations for the dynamics of the cart-pole system (2005)', url: 'https://coneural.org/florian/papers/05_cart_pole.pdf' },
  ],
};
