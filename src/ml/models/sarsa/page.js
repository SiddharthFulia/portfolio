const t = String.raw;

export default {
  slug: 'sarsa',
  title: 'SARSA',
  also: ['On-policy temporal difference control', 'Expected SARSA', 'n-step SARSA', 'SARSA(λ)'],
  family: 'reward',
  level: 2,
  about: 'Learns what each move is worth for a walker that still makes random moves, and so keeps away from the cliff.',
  idea: [
    'Like Q-learning, SARSA keeps a table that says what each move in each cell is worth, and corrects one entry after every move. The name lists what one correction needs: state, action, reward, next state, next action.',
    'The last word is the whole difference. Q-learning asks what the best next move would be worth. SARSA takes the next move that the walker really makes, random ones included. So its table says what the walker\'s own behaviour is worth, with all its slips.',
    'On the cliff you see what follows from that. A walker that makes a random move now and then will fall sooner or later if it walks along the edge. SARSA has felt these falls in its numbers and takes the long way at the top. Q-learning walks the edge and falls.',
  ],
  phases: [
    { id: 'start', title: 'An empty table', say: 'Every entry is 0. The exact value that the first sentence names is that of the best walker which keeps making random moves, so it is lower than the one on the page of Q-learning. When ε falls to 0, the two are the same.', eq: ['value'] },
    { id: 'choose', title: 'Choose a move', say: 'The best move of the table, or with the chance ε any of the four. The same rule also decides what counts as the next move in the correction.', eq: ['policy'] },
    { id: 'move', title: 'Move', say: 'The walker moves, the world pays and shows the next cell. Right after it the next move is chosen.', eq: ['move'] },
    { id: 'learn', title: 'Correct the table', say: 'The entry goes a part of the way towards the reward plus the worth of the next move. With n steps the walker must first wait until enough rewards have come in.', eq: ['update', 'expected', 'steps', 'traces'] },
    { id: 'episode', title: 'One episode after the other', say: 'The same again from the start, with the table as it is. Watch how the arrows near the cliff turn upwards after the first falls.', eq: ['return'] },
    { id: 'done', title: 'Done', say: 'The way of the best moves, without random ones. On the ice it is the way of the last episode instead. Compare it with the picture of Q-learning, which had the same settings.', eq: ['bellman'] },
  ],
  math: [
    { id: 'value', title: 'What the table means', tex: t`Q(s,a) \approx Q^{\pi}(s,a) = \mathbb{E}_{\pi}\left[\, r_0 + \gamma r_1 + \gamma^2 r_2 + \cdots \mid s_0 = s,\; a_0 = a \right]`, say: 'The expected sum of rewards when a is the next move and the walker then goes on in its own way π, random moves included.', signs: [['Q(s,a)', 'the entry of the table, an estimate of the exact worth'], [t`\pi`, 'the behaviour: how likely each move is in each cell'], [t`\gamma`, 'discount, what a reward one move later is worth']] },
    { id: 'policy', title: 'The behaviour', tex: t`\pi(a \mid s) = \begin{cases} 1 - \varepsilon + \frac{\varepsilon}{4} & a = \arg\max_u Q(s,u) \\ \frac{\varepsilon}{4} & \text{else} \end{cases}`, say: 'The random move can also hit the best one, so that one gets its quarter of ε as well. When the table changes, the behaviour changes with it.', signs: [[t`\varepsilon`, 'share of random moves'], ['4', 'number of moves']] },
    { id: 'move', title: 'Five things that are needed', tex: t`s,\; a \;\longrightarrow\; r,\; s' \sim p(\,\cdot \mid s, a) \;\longrightarrow\; a' \sim \pi(\,\cdot \mid s')`, say: 'State, action, reward, state, action. The second action is drawn before the first one is learned, and then it is really made.', signs: [['r', 'reward of this move'], [t`s'`, 'the next cell'], [t`a'`, 'the next move']] },
    { id: 'update', title: 'One step of learning', tex: t`Q(s,a) \leftarrow Q(s,a) + \alpha \left[\, r + \gamma\, Q(s',a') - Q(s,a) \right]`, say: 'The only difference from Q-learning is that no maximum stands here. After the last move the target is r alone.', signs: [[t`\alpha`, 'learning rate, it falls with the number of corrections when the switch is on'], ['r', 'reward of this move'], [t`\gamma`, 'discount'], [t`Q(s',a')`, 'worth of the move that is made next'], ['Q(s,a)', 'the entry that is corrected']] },
    { id: 'expected', title: 'The mean over the next moves', tex: t`Q(s,a) \leftarrow Q(s,a) + \alpha \Big[\, r + \gamma \sum_{a'} \pi(a' \mid s')\, Q(s',a') - Q(s,a) \Big]`, say: 'The chances of the next moves are known, they come from the own rule. So the mean can be worked out and need not be drawn. With ε = 0 this is the step of Q-learning.', signs: [[t`\pi(a' \mid s')`, 'chance of each next move'], [t`\alpha`, 'learning rate'], ['Q(s,a)', 'the entry that is corrected']] },
    { id: 'steps', title: 'n rewards before the value', tex: t`G = r_0 + \gamma r_1 + \cdots + \gamma^{n-1} r_{n-1} + \gamma^n Q(s_n, a_n), \qquad Q(s_0,a_0) \leftarrow Q(s_0,a_0) + \alpha \left[ G - Q(s_0,a_0) \right]`, say: 'The more real rewards, the less the target leans on a table that is still wrong, and the more luck is in it. n = 1 is plain SARSA. At the end of an episode there are fewer rewards and no value behind them.', signs: [['n', 'number of rewards'], ['G', 'the target'], [t`\alpha`, 'learning rate'], ['Q(s_0,a_0)', 'the entry of n moves ago, the one that is corrected']] },
    { id: 'traces', title: 'With traces', tex: t`\delta = r + \gamma\, Q(s',a') - Q(s,a), \quad e(s,a) \leftarrow 1, \quad Q \leftarrow Q + \alpha\, \delta\, e, \quad e \leftarrow \gamma \lambda\, e`, say: 'Each pair on the way keeps a trace that fades. An error reaches all of them at once, in the strength of their trace. Random moves cut nothing here, they belong to the behaviour that is being judged.', signs: [[t`\delta`, 'the error of this step'], ['e', 'the trace of each pair'], [t`\lambda`, 'how slowly traces fade: 0 is one step, 1 the whole way'], [t`Q(s',a')`, 'worth of the move that is made next']] },
    { id: 'return', title: 'What an episode pays', tex: t`R = \sum_{i=0}^{T-1} r_i`, say: 'The plain sum, without the discount. The curve is its mean over 20 episodes. SARSA is after the reward while it walks, with the random moves in it, and this is where you see it.', signs: [['R', 'sum of the rewards of one episode'], ['r_i', 'reward of move i'], ['T', 'number of its moves']] },
    { id: 'bellman', title: 'The Bellman equation of a behaviour', tex: t`Q^{\pi}(s,a) = \sum_{s'\!,\,r} p(s', r \mid s, a) \Big[\, r + \gamma \sum_{a'} \pi(a' \mid s')\, Q^{\pi}(s',a') \Big], \qquad V(s) = \sum_a \pi(a \mid s)\, Q(s,a)`, say: 'For a fixed behaviour this is a set of plain linear equations, one for each pair. The exact table on this page belongs to the best behaviour among those that make a random move with chance ε.', signs: [[t`Q^{\pi}`, 'the exact worth under the behaviour π'], ['V(s)', 'worth of cell s: the mean over the moves that the behaviour makes there']] },
    { id: 'slope', title: 'The partial derivative', tex: t`L = \tfrac12 \left( y - Q(s,a) \right)^2, \qquad \frac{\partial L}{\partial Q(s,a)} = Q(s,a) - y, \qquad y = r + \gamma\, Q(s',a')`, say: 'The step goes down this slope as if y were a fixed number. In truth y moves when the table moves. That is why it is called half a gradient, and why no single error is made small here.', signs: [['y', 'the target, held still for this step'], ['L', 'the squared error of this step']] },
  ],
  derive: [
    { tex: t`G_t = r_t + \gamma r_{t+1} + \gamma^2 r_{t+2} + \cdots = r_t + \gamma\, G_{t+1}`, say: 'The return of today is the reward of this move and the discounted return from the next move on.' },
    { tex: t`Q^{\pi}(s,a) = \mathbb{E}[\, r + \gamma\, G_{t+1} \mid s, a \,] = \mathbb{E}\big[\, r + \gamma\, Q^{\pi}(s',a') \mid s, a \,\big], \qquad a' \sim \pi(\,\cdot \mid s')`, say: 'Take the mean. The return from the next cell on, averaged over everything that can follow, is the worth of the next pair. No maximum appears, because the next move comes from π.' },
    { tex: t`Q^{\pi} = \bar r + \gamma P_{\pi} Q^{\pi} \;\Longleftrightarrow\; (I - \gamma P_{\pi})\, Q^{\pi} = \bar r`, say: 'Write all pairs as one vector. P holds the chances to come from one pair to another. This can be solved like any linear system, when the rules are known. The exact values in the pictures are found in this way.' },
    { tex: t`\lVert \mathcal{T}_{\pi} Q - \mathcal{T}_{\pi} Q' \rVert_\infty = \gamma\, \lVert P_{\pi} (Q - Q') \rVert_\infty \le \gamma\, \lVert Q - Q' \rVert_\infty`, say: 'Call the right side of the equation a machine that makes a new table from an old one. A row of P is a mean, and a mean is never greater than the greatest entry. So for γ below 1 two tables come closer with every turn, and there is one solution.' },
    { tex: t`y = r + \gamma\, Q(s',a') \;\Longrightarrow\; \mathbb{E}[\, y \mid s, a \,] = (\mathcal{T}_{\pi} Q)(s,a)`, say: 'The walker knows neither p nor P. But what happens to it is one draw from both, so this target is right on average. A small step towards it goes in the right direction, plus noise.' },
    { tex: t`\operatorname{Var}(y) = \operatorname{Var}\big( r + \gamma\, \mathbb{E}_{\pi} Q(s',\cdot) \big) + \gamma^2\, \mathbb{E}\big[ \operatorname{Var}_{\pi} Q(s',\cdot) \big]`, say: 'Split the noise into what the world does and what the own random move does. Expected SARSA takes the mean over the next move, and the second part is gone. Where the world itself has no luck, no noise is left at all.' },
    { tex: t`Q^{\pi}(s_0,a_0) = \mathbb{E}\big[ r_0 + \gamma r_1 + \cdots + \gamma^{n-1} r_{n-1} + \gamma^n Q^{\pi}(s_n,a_n) \big]`, say: 'Put the equation into itself n − 1 times. Every n gives a correct target, which is the n-step way. Traces mix all of them, with weights that fall like λ to the power n.' },
    { tex: t`Q^{\pi'}(s,a) \ge Q^{\pi}(s,a) \quad \text{for } \pi' = \varepsilon\text{-greedy in } Q^{\pi}`, say: 'Begin with a behaviour that gives every move at least its share ε / 4, and take the best move as often as that allows. Then the behaviour gets better or stays as good. SARSA does both at once: it judges the behaviour and improves it. Singh and others prove that it ends at the best table when the rate falls in the right way and ε falls to 0 while every pair is still tried without end.' },
  ],
  flow: {
    tex: t`\frac{dQ(s,a)}{dt} = \alpha\, d_Q(s,a) \Big[ \underbrace{\bar r(s,a) + \gamma \sum_{s'} p(s' \mid s,a) \sum_{a'} \pi_Q(a' \mid s')\, Q(s',a')}_{(\mathcal{T}_{\pi} Q)(s,a)} - Q(s,a) \Big]`,
    say: 'Average the noise away and let the steps become small. Each entry flows towards the mean of its targets, as quickly as the walker comes by. The behaviour stands in the equation twice, in the share of the visits and in the mean over the next move, and it jumps whenever another move becomes the best. Between two jumps the equation is linear. The picture solves it with an averaged walker of its own; only the number of moves is taken from the run. With a fixed rate the run stays close to it only for small steps: the learned worth of the start strays by up to 14.8 at rate 0.5, by 1.4 at 0.1 and by 0.5 at 0.02, as a mean of ten runs on the cliff. Large steps and a fall of 100 throw the table far away from any average, which the smooth equation can\'t know.',
    signs: [['t', 'time, counted in moves'], ['d_Q(s,a)', 'share of the moves that are move a in cell s'], [t`\bar r`, 'mean reward of the pair'], [t`\pi_Q`, 'the behaviour that follows from the table of this moment']],
    view: 'series:flow',
  },
  ways: {
    one: { say: 'The plain rule. A random next move counts as much as any other, so now and then a good cell is punished for a slip that came after it.', good: 'On the cliff 98 of 100 runs learned the way of 17 moves along the top. With 10 % random moves it pays −22.6 on average, the way of Q-learning −50.6.', bad: 'The falls shake the table. With a fixed rate of 0.5 only 83 of 100 runs knew a way to the goal at the end, with a falling rate 99.' },
    expected: { say: 'The target is the mean over all four next moves, each with its chance. It costs three more looks at the table and takes the luck of the own move out.', good: 'The best of the four ways on the cliff: 15 moves and −21.2 with random moves. After 5,000 episodes −20.7, which is the exact best for a walker like this.', bad: 'The chances of the next moves must be known. In a world full of luck most of the noise stays.' },
    steps: { say: 'The walker collects n rewards, adds the worth of the pair where it is now, and then corrects the pair of n moves ago.', good: 'News travels n cells at once. In the maze 86 % of 1,000 runs knew a way to the goal after 50 episodes, with one step none.', bad: 'Every random move among the n is in the target. On the cliff 6 of 100 runs knew no way to the goal at the end, and the table was 4.7 off on average, with one step 1.1.' },
    traces: { say: 'Instead of one fixed n all lengths are mixed, by letting each error run back along the way.', good: 'The quickest of the four in the maze: 97 % of 1,000 runs knew a way to the goal after 50 episodes, with 27.6 moves on average, where 27 is the shortest.', bad: 'One fall is charged to the whole way before it, also to moves that were right. On the cliff 3 of 100 runs knew no way to the goal at the end.' },
  },
  cost: { train: t`O(M \cdot |A|)`, predict: t`O(|A|)`, memory: t`O(|S| \cdot |A|)`, say: 'For M moves, each step chooses among |A| entries and corrects one; with traces it corrects every pair that still has one. 500 episodes on the cliff are about 12,000 moves and take a few thousandths of a second here.' },
  good: [
    'Learning in the real world, where falls during the training cost something. At the end of the training SARSA lost 23 in an episode on the cliff, Q-learning 50.',
    'When the finished walker will still make random moves, or its moves don\'t always work out.',
    'With a linear formula or a network instead of a table, learning about one\'s own behaviour is a safer choice than learning about another one.',
  ],
  bad: [
    'When the best way without random moves is asked for. SARSA takes 17 moves on the cliff where 13 are enough.',
    'Old moves can\'t be learned again without care: they came from a behaviour that is no longer the own one.',
    'A table has the same limit as with Q-learning: worlds with very many states do not fit in.',
  ],
  mistakes: [
    'Drawing the next move twice, once for the target and once for walking. The move in the target must be the one that is made. Only Expected SARSA may draw it anew.',
    'Expecting the exact best way while ε stays at 0.1. The table then belongs to a walker that still slips. Let ε fall to 0 for the other answer.',
    'A large rate that never falls. A single fall of 100 moves an entry by 50 at rate 0.5, and the table keeps shaking.',
    'Many random moves. With ε = 0.3 on the cliff 5 of 100 runs knew no way to the goal at the end, with ε = 0.5 it was 10: near the cliff even the goal looks dangerous.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(1)
W, H = 12, 4                                        # the cliff lies in the lowest row between start and goal
start, goal = (0, 3), (11, 3)
moves = [(0, -1), (1, 0), (0, 1), (-1, 0)]          # up, right, down, left

def step(cell, a):
    x = min(W - 1, max(0, cell[0] + moves[a][0]))
    y = min(H - 1, max(0, cell[1] + moves[a][1]))
    if y == 3 and 0 < x < 11:
        return start, -100, False                   # a fall: back to the start
    return (x, y), -1, (x, y) == goal

def choose(q, eps):
    return rng.integers(4) if rng.random() < eps else rng.choice(np.flatnonzero(q == q.max()))

Q, count = np.zeros((W, H, 4)), np.zeros((W, H, 4))
alpha, gamma, eps = 0.5, 1.0, 0.1
for episode in range(500):
    s, over = start, False
    a = choose(Q[s], eps)
    while not over:
        s2, r, over = step(s, a)
        a2 = choose(Q[s2], eps)                     # the move that is really made next
        target = r if over else r + gamma * Q[s2][a2]
        count[s][a] += 1
        Q[s][a] += alpha * 100 / (99 + count[s][a]) * (target - Q[s][a])
        s, a = s2, a2

def play(eps):                                      # one episode without learning
    s, over, reward = start, False, 0
    for _ in range(500):
        s, r, over = step(s, choose(Q[s], eps))
        reward += r
        if over:
            break
    return reward

print('without random moves:', play(0))
answer = np.mean([play(0.1) for _ in range(5000)])
print('with 10 % random moves:', answer)`,
    library: `import torch

torch.manual_seed(1)
W, H = 12, 4
start, goal = (0, 3), (11, 3)
moves = [(0, -1), (1, 0), (0, 1), (-1, 0)]

def step(cell, a):
    x = min(W - 1, max(0, cell[0] + moves[a][0]))
    y = min(H - 1, max(0, cell[1] + moves[a][1]))
    if y == 3 and 0 < x < 11:
        return start, -100.0, False
    return (x, y), -1.0, (x, y) == goal

def choose(q, eps):
    return int(torch.randint(4, ())) if torch.rand(()) < eps else int((q == q.max()).float().multinomial(1))

Q, count = torch.zeros(W, H, 4, requires_grad=True), torch.zeros(W, H, 4)
opt = torch.optim.SGD([Q], lr=1.0)
for episode in range(500):
    s, over = start, False
    a = choose(Q[s], 0.1)
    while not over:
        s2, r, over = step(s, a)
        a2 = choose(Q[s2], 0.1)
        with torch.no_grad():                       # the target is held still
            target = r + (0.0 if over else Q[s2][a2])
        count[s][a] += 1
        rate = 0.5 * 100 / (99 + count[s][a])
        loss = rate * 0.5 * (target - Q[s][a]) ** 2 # its gradient is exactly the step of SARSA
        opt.zero_grad()
        loss.backward()
        opt.step()
        s, a = s2, a2

table = Q.detach()
rewards = []
for _ in range(1000):                               # episodes without learning, with 10 % random moves
    s, over, reward = start, False, 0.0
    while not over and reward > -5000:
        s, r, over = step(s, choose(table[s], 0.1))
        reward += r
    rewards.append(reward)

answer = sum(rewards) / len(rewards)
print('with 10 % random moves:', answer)`,
    libraryName: 'PyTorch',
    way: 'one',
    params: { episodes: 500, rate: 0.5, fall: true, explore: 0.1, discount: 1 },
    gives: 'trying',
    same: 'score',
    near: 1.5,
  },
  stage: { sets: ['cliff', 'windy', 'ice', 'ice-large', 'maze'], set: 'cliff', way: 'one', views: ['cells', 'series', 'cells:other', 'series:flow', 'bars', 'values'], names: { values: { loss: 'Mean distance from the exact table', reward: 'Reward, mean of 20 episodes' } } },
  large: null,
  related: ['q-learning', 'bandits', 'policy-gradient', 'deep-q-network', 'markov-chain'],
  sources: [
    { title: 'S. Singh, T. Jaakkola, M. Littman, C. Szepesvári: Convergence results for single-step on-policy reinforcement-learning algorithms (2000)', url: 'https://doi.org/10.1023/A:1007678930559' },
    { title: 'H. van Seijen, H. van Hasselt, S. Whiteson, M. Wiering: A theoretical and empirical analysis of Expected Sarsa (2009)', url: 'https://doi.org/10.1109/ADPRL.2009.4927542' },
    { title: 'R. Sutton, A. Barto: Reinforcement learning, an introduction, chapter 6 and 7', url: 'https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf' },
    { title: 'V. Borkar, S. Meyn: The O.D.E. method for convergence of stochastic approximation and reinforcement learning (2000)', url: 'https://doi.org/10.1137/S0363012997331639' },
  ],
};
