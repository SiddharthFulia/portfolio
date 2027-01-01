const t = String.raw;

export default {
  slug: 'q-learning',
  title: 'Q-learning',
  also: ['Off-policy temporal difference control', 'Double Q-learning', 'Watkins Q(λ)'],
  family: 'reward',
  level: 2,
  about: 'A walker learns from rewards alone what every move in every cell is worth, and so the best way.',
  idea: [
    'A walker stands in a world that it doesn\'t know. It can move in four directions, and after each move it gets a number: −1 for a step, −100 for a fall down the cliff. Nobody tells it which move was right. It should find the way with the greatest sum of these numbers.',
    'Q-learning keeps a table with one number for every cell and every move: what this move is worth, together with everything that comes after it. At the beginning all numbers are 0. After each move one of them is corrected: it should be the reward plus the worth of the best move in the next cell.',
    'So the news of the goal travels backwards, one cell each time the walker passes. Now and then the walker makes a random move, or it would never see most of the world. The table still learns what the best behaviour is worth, as if these random moves did not exist. That is why its way on the cliff runs right along the edge.',
  ],
  phases: [
    { id: 'start', title: 'An empty table', say: 'All moves are worth 0, and the walker stands at the start. On the cliff every move costs something, so 0 is too hopeful, and that alone makes the walker try what it has not tried yet.', eq: ['value'] },
    { id: 'choose', title: 'Choose a move', say: 'Mostly the best move that the table knows in this cell, and with the chance ε any of the four.', eq: ['policy'] },
    { id: 'move', title: 'Move', say: 'The world answers with a new cell and a reward. The walker does not know the rules behind it, it only sees what happens.', eq: ['move'] },
    { id: 'learn', title: 'Correct the table', say: 'The old entry is compared with the reward plus the worth of the best next move. A part of the difference, the learning rate, is added.', eq: ['update', 'traces', 'double', 'replay'] },
    { id: 'episode', title: 'One episode after the other', say: 'The goal ends an episode, and the walker starts again with the same table. The picture shows the way of the last one. Colours and arrows show what the table says now.', eq: ['return'] },
    { id: 'done', title: 'Done', say: 'The way drawn now follows the best moves without any random ones; on the ice, where no two runs are alike, it is the way of the last episode. The second picture has the way of SARSA, trained with the same settings.', eq: ['bellman'] },
  ],
  math: [
    { id: 'value', title: 'What the table means', tex: t`Q(s,a) \approx \mathbb{E}\left[\, r_0 + \gamma r_1 + \gamma^2 r_2 + \cdots \mid s_0 = s,\; a_0 = a,\; \text{then the best moves} \right]`, say: 'The expected sum of all rewards from here on, when a is the next move and only best moves follow.', signs: [['Q(s,a)', 'worth of move a in cell s, one entry of the table'], ['r_i', 'reward of the i-th move from now'], [t`\gamma`, 'discount: what a reward is worth when it comes one move later']] },
    { id: 'policy', title: 'How the walker chooses', tex: t`a = \begin{cases} \text{any move} & \text{with chance } \varepsilon \\ \arg\max_{u} Q(s,u) & \text{else} \end{cases}`, say: 'Equal entries are decided by chance. With ε = 0 the walker would only do what it believes already.', signs: [[t`\varepsilon`, 'share of random moves'], ['u', 'any of the four moves']] },
    { id: 'move', title: 'What the world answers', tex: t`(r, s') \sim p(\,\cdot \mid s, a)`, say: 'On the cliff the answer is always the same for the same move. On the ice the walker slips, so there are up to three answers.', signs: [['r', 'reward of this move'], [t`s'`, 'the next cell'], ['p', 'the rules of the world, which the walker never gets to see']] },
    { id: 'update', title: 'One step of learning', tex: t`Q(s,a) \leftarrow Q(s,a) + \alpha \left[\, r + \gamma \max_{a'} Q(s',a') - Q(s,a) \right]`, say: 'The bracket is called the temporal difference error: what the table says one move later, minus what it said before. When an episode is over there is no next cell and the target is r alone.', signs: [[t`\alpha`, 'learning rate'], ['r', 'reward of this move'], [t`\gamma`, 'discount'], [t`\max_{a'} Q(s',a')`, 'worth of the best move in the next cell'], ['Q(s,a)', 'the entry that is corrected']] },
    { id: 'rate', title: 'A rate that falls', tex: t`\alpha_n = \frac{100\, \alpha}{99 + n}, \qquad \sum_n \alpha_n = \infty, \quad \sum_n \alpha_n^2 < \infty`, say: 'Each entry has a count n of its own. Nearly the full rate for the first hundred corrections, then it falls like 1 over n. The first sum lets an entry get anywhere, the second one calms the noise.', signs: [['n', 'how often this entry was corrected']] },
    { id: 'return', title: 'What an episode pays', tex: t`R = \sum_{i=0}^{T-1} r_i`, say: 'The plain sum, without the discount. The curve shows its mean over the last 20 episodes. Random moves are in it, so it stays below the worth of the way itself.', signs: [['R', 'sum of the rewards of one episode'], ['r_i', 'reward of move i'], ['T', 'number of moves in it']] },
    { id: 'bellman', title: 'The Bellman equation', tex: t`Q^*(s,a) = \sum_{s'\!,\,r} p(s', r \mid s, a) \left[\, r + \gamma \max_{a'} Q^*(s',a') \right], \qquad V(s) = \max_a Q(s,a)`, say: 'The exact table fits itself: every entry is the mean reward plus the discounted worth of the best move after it. The curve of the error compares the learned table with this one, which is worked out from the rules.', signs: [[t`Q^*`, 'the exact worth under the best behaviour'], ['V(s)', 'worth of a cell, that of its best move']] },
    { id: 'traces', title: 'With traces', tex: t`\delta = r + \gamma \max_{a'} Q(s',a') - Q(s,a), \quad e(s,a) \leftarrow 1, \quad Q \leftarrow Q + \alpha\, \delta\, e, \quad e \leftarrow \gamma \lambda\, e`, say: 'Every pair that was passed keeps a trace e, which fades with each move. One error corrects all of them at once. Before a move that is not the best one all traces are wiped out, because what follows it says nothing about the best behaviour.', signs: [[t`\delta`, 'the error of this step'], ['e', 'the trace of each pair'], [t`\lambda`, 'how slowly traces fade'], [t`\alpha`, 'learning rate'], [t`\max_{a'} Q(s',a')`, 'worth of the best next move']] },
    { id: 'double', title: 'With two tables', tex: t`A(s,a) \leftarrow A(s,a) + \alpha \left[\, r + \gamma\, B\big(s', \arg\max_{a'} A(s',a')\big) - A(s,a) \right], \qquad Q(s,a) = \tfrac12 \big( A(s,a) + B(s,a) \big)`, say: 'A coin decides which table learns; in half of the steps A and B change their parts. One table picks the move, the other one says what it is worth.', signs: [['A, B', 'the two tables'], ['Q(s,a)', 'the mean of both, by which the walker chooses'], [t`\alpha`, 'learning rate']] },
    { id: 'replay', title: 'With replay', tex: t`(s, a, r, s') \in \text{memory}: \quad Q(s,a) \leftarrow Q(s,a) + \alpha \left[\, r + \gamma \max_{a'} Q(s',a') - Q(s,a) \right]`, say: 'Each new move is learned and kept. Then some old moves are drawn from the memory and learned again, with what the table knows today.', signs: [['(s, a, r, s\')', 'one move as it happened'], [t`\max_{a'} Q(s',a')`, 'worth of the best next move as the table sees it now']] },
    { id: 'slope', title: 'The partial derivative', tex: t`L = \tfrac12 \left( y - Q(s,a) \right)^2, \qquad \frac{\partial L}{\partial Q(s,a)} = -\left( y - Q(s,a) \right), \qquad y = r + \gamma \max_{a'} Q(s',a')`, say: 'With the target y held still, the step is a step downhill on this error. But y is made of the table too. Its own derivative is left out on purpose, so no fixed function is being made small.', signs: [['y', 'the target of this step'], ['L', 'its squared error']] },
  ],
  derive: [
    { tex: t`G_t = r_t + \gamma r_{t+1} + \gamma^2 r_{t+2} + \cdots = r_t + \gamma\, G_{t+1}`, say: 'Take the first reward out of the sum. What is left is the same sum one move later. Everything else rests on this line.' },
    { tex: t`Q^*(s,a) = \mathbb{E}\left[\, r + \gamma\, G_{t+1} \mid s, a \right] = \mathbb{E}\left[\, r + \gamma \max_{a'} Q^*(s',a') \mid s, a \right]`, say: 'Take the mean, and let only best moves follow. The best that can be had from the next cell on is the worth of its best move. This is the Bellman equation.' },
    { tex: t`(\mathcal{T} Q)(s,a) = \sum_{s'\!,\,r} p(s', r \mid s, a) \left[\, r + \gamma \max_{a'} Q(s',a') \right], \qquad Q^* = \mathcal{T} Q^*`, say: 'Read the right side as a machine that turns any table into a new one. The exact table is the one that it leaves alone.' },
    { tex: t`\left| \max_a f(a) - \max_a g(a) \right| \le \max_a \left| f(a) - g(a) \right| \;\Longrightarrow\; \lVert \mathcal{T} Q - \mathcal{T} Q' \rVert_\infty \le \gamma\, \lVert Q - Q' \rVert_\infty`, say: 'The greatest values of two lists differ by no more than the lists do somewhere. The mean over p can only make it smaller. So after the machine two tables are closer together, by the factor γ.' },
    { tex: t`\lVert \mathcal{T}^k Q - Q^* \rVert_\infty \le \gamma^k\, \lVert Q - Q^* \rVert_\infty \longrightarrow 0`, say: 'For γ below 1 there is exactly one exact table, and repeating the machine leads to it from anywhere. That is value iteration, and it gives the exact values on this page. At γ = 1 it works as well where each move costs something, as on the cliff, because there a way without an end costs more and more.' },
    { tex: t`y = r + \gamma \max_{a'} Q(s',a'), \qquad \mathbb{E}[\, y \mid s, a \,] = (\mathcal{T} Q)(s,a)`, say: 'The walker doesn\'t know p, but each move is one draw from it. So the target y is right on average, for the table as it is now.' },
    { tex: t`Q(s,a) \leftarrow Q(s,a) + \alpha \big[ \underbrace{(\mathcal{T}Q)(s,a) - Q(s,a)}_{\text{direction}} + \underbrace{y - (\mathcal{T}Q)(s,a)}_{\text{noise, mean } 0} \big]`, say: 'Put the target into a small step. It goes towards the Bellman equation, plus noise that cancels out over many steps.' },
    { tex: t`\sum_n \alpha_n = \infty, \quad \sum_n \alpha_n^2 < \infty, \quad \text{every pair tried again and again} \;\Longrightarrow\; Q \to Q^*`, say: 'This is the theorem of Watkins and Dayan, for bounded rewards and γ below 1, with a sketch for worlds without discount that always come to an end. Tsitsiklis proves it for γ = 1 where each move costs something and the table begins at 0, as on the cliff. Neither asks how the moves were chosen. That is why Q-learning can learn from random moves, from old moves and from the moves of others.' },
  ],
  flow: {
    tex: t`\frac{dQ(s,a)}{dt} = \alpha\, d_Q(s,a) \left[ (\mathcal{T}Q)(s,a) - Q(s,a) \right]`,
    say: 'Average the noise away and let the steps become small: then the table flows. Each entry runs towards the right side of its Bellman equation, as quickly as the walker comes by. It stands still only where the equation holds for all pairs that are visited, and since the machine T pulls tables together, every solution ends there. If each pair has at least the share d, the greatest distance to the exact table falls at least like exp(−α d (1 − γ) t). This is how convergence is proved by the method of Borkar and Meyn. With γ = 1, as on the cliff, this line only says that the distance never grows. The picture solves the equation with an averaged walker of its own. Nothing of the run goes into it but the number of moves. With a fixed rate the learned worth of the start strays from it by at most 1.0 at rate 0.5, by 0.43 at 0.1 and by 0.18 at 0.02, as a mean of ten runs on the cliff: the smaller the steps, the closer the two.',
    signs: [['t', 'time, counted in moves'], ['d_Q(s,a)', 'share of the moves that are move a in cell s, with the table as it is'], [t`\mathcal{T}Q`, 'the right side of the Bellman equation'], [t`\alpha`, 'learning rate']],
    view: 'series:flow',
  },
  ways: {
    one: { say: 'Each move corrects one entry. To reach the start, news of the goal has to travel back cell by cell, mostly one cell in each episode.', good: 'On the cliff the learned way had 13 moves, the fewest there can be, in all of 1,000 runs.', bad: 'Slow when the goal is far: in the maze no run of 1,000 knew a way to the goal after 100 episodes, 92 % did after 200.' },
    traces: { say: 'The error of each step goes back along the whole way since the last random move, weaker with every cell. This form is the one of Watkins, who found Q-learning.', good: 'In the maze all of 1,000 runs knew a way to the goal after 50 episodes, with one step none did.', bad: 'The way is often not the shortest: 16.8 moves on average on the cliff instead of 13. And each random move that is not the best one cuts the traces.' },
    double: { say: 'The best of several noisy numbers is too high on average, and plain Q-learning takes the best one in every step. With two tables the one that picks a move does not judge it.', good: 'The estimates are not pulled up by luck. Van Hasselt shows worlds in which one table goes badly wrong and two do not.', bad: 'Each table gets half of the moves, and the estimates can be too low. On the frozen lake the start was worth 0.28 after 5,000 episodes, one table said 0.54, which is exact.' },
    replay: { say: 'Every move is kept, up to 20,000 of them. After each new move ten old ones are learned again. The walker makes no more moves, but gets more out of them.', good: 'After 20 episodes on the cliff 99 % of 1,000 runs knew a way to the goal, with one step 1 %. After 100 episodes the table is exact to two digits.', bad: 'Eleven corrections for each move instead of one, and a memory for the old moves. When the world changes, they teach what is no longer true.' },
  },
  cost: { train: t`O(M \cdot |A|)`, predict: t`O(|A|)`, memory: t`O(|S| \cdot |A|)`, say: 'For M moves in all, each one looks at the |A| entries of two cells and changes one. 500 episodes on the cliff are about 10,000 moves and take a few thousandths of a second here. The table is the limit: a game with many states has too many cells for it.' },
  good: [
    'Small worlds with few states and few moves, where the rules are unknown.',
    'Learning from moves that somebody else made, or from old records: the target does not ask who chose them.',
    'The best behaviour counts in the end, and falls during the training cost nothing, as in a simulation.',
  ],
  bad: [
    'Falls that are real. While it still tried random moves, the walker on the cliff lost 50 in each episode at the end of the training, SARSA lost 23.',
    'Worlds with many states, such as pictures. There a network takes the place of the table, see Deep Q-network.',
    'Rewards that come very late and very rarely. Without them the table stays at 0 and the walk is pure chance.',
  ],
  mistakes: [
    'Going on past the end: the target of the last move is r alone. With the worth of a next cell added, the goal would have a worth of its own.',
    'Leaving the random moves in when the result is used. Along the edge of the cliff 10 % random moves turn −13 into −50.6 on average.',
    'Too few episodes on the ice. After 500 the best moves reach the goal in 58 of 100 runs on average, after 5,000 in 73.6. With the exact table it would be 74.0.',
    'A rate of 1 where luck plays a part: then each outcome wipes out what was known. On the frozen lake the best moves then reached the goal in 1 of 100 runs on average after 5,000 episodes.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
W, H = 12, 4                                        # the cliff lies in the lowest row between start and goal
start, goal = (0, 3), (11, 3)
moves = [(0, -1), (1, 0), (0, 1), (-1, 0)]          # up, right, down, left

def step(cell, a):
    x = min(W - 1, max(0, cell[0] + moves[a][0]))
    y = min(H - 1, max(0, cell[1] + moves[a][1]))
    if y == 3 and 0 < x < 11:
        return start, -100, False                   # a fall: back to the start
    return (x, y), -1, (x, y) == goal

def best(q):
    return rng.choice(np.flatnonzero(q == q.max())) # chance decides between equal ones

Q = np.zeros((W, H, 4))
alpha, gamma, eps = 0.5, 1.0, 0.1
for episode in range(500):
    s, over = start, False
    while not over:
        a = rng.integers(4) if rng.random() < eps else best(Q[s])
        s2, r, over = step(s, a)
        target = r if over else r + gamma * Q[s2].max()
        Q[s][a] += alpha * (target - Q[s][a])
        s = s2

s, over, route = start, False, [start]
while not over and len(route) < 100:                # the learned way, without random moves
    s, _, over = step(s, Q[s].argmax())
    route.append(s)
print(len(route) - 1, 'moves:', route)

answer = np.array(route)`,
    library: `import torch

torch.manual_seed(0)
W, H = 12, 4
start, goal = (0, 3), (11, 3)
moves = [(0, -1), (1, 0), (0, 1), (-1, 0)]

def step(cell, a):
    x = min(W - 1, max(0, cell[0] + moves[a][0]))
    y = min(H - 1, max(0, cell[1] + moves[a][1]))
    if y == 3 and 0 < x < 11:
        return start, -100.0, False
    return (x, y), -1.0, (x, y) == goal

Q = torch.zeros(W, H, 4, requires_grad=True)
opt = torch.optim.SGD([Q], lr=0.5)
for episode in range(500):
    s, over = start, False
    while not over:
        q = Q[s]
        a = int(torch.randint(4, ())) if torch.rand(()) < 0.1 else int((q == q.max()).float().multinomial(1))
        s2, r, over = step(s, a)
        with torch.no_grad():                       # the target is held still
            target = r + (0.0 if over else Q[s2].max())
        loss = 0.5 * (target - q[a]) ** 2           # its gradient is exactly the step of Q-learning
        opt.zero_grad()
        loss.backward()
        opt.step()
        s = s2

s, over, route = start, False, [start]
while not over and len(route) < 100:
    s, _, over = step(s, int(Q[s].argmax()))
    route.append(s)
print(len(route) - 1, 'moves:', route)

answer = torch.tensor(route)`,
    libraryName: 'PyTorch',
    way: 'one',
    params: { episodes: 500, rate: 0.5, fall: false, explore: 0.1, discount: 1 },
    gives: 'route',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['cliff', 'windy', 'ice', 'ice-large', 'maze'], set: 'cliff', way: 'one', views: ['cells', 'series', 'series:flow', 'cells:other', 'bars', 'values'], names: { values: { loss: 'Mean distance from the exact table', reward: 'Reward, mean of 20 episodes' } } },
  large: null,
  related: ['sarsa', 'bandits', 'deep-q-network', 'policy-gradient', 'markov-chain'],
  sources: [
    { title: 'C. Watkins, P. Dayan: Q-learning (1992)', url: 'https://doi.org/10.1007/BF00992698' },
    { title: 'J. Tsitsiklis: Asynchronous stochastic approximation and Q-learning (1994)', url: 'https://doi.org/10.1007/BF00993306' },
    { title: 'R. Sutton, A. Barto: Reinforcement learning, an introduction, chapter 6 with the cliff and the windy field', url: 'https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf' },
    { title: 'H. van Hasselt: Double Q-learning (2010)', url: 'https://papers.nips.cc/paper/3964-double-q-learning' },
    { title: 'V. Borkar, S. Meyn: The O.D.E. method for convergence of stochastic approximation and reinforcement learning (2000)', url: 'https://doi.org/10.1137/S0363012997331639' },
    { title: 'Gymnasium: Frozen Lake, the rules and maps of the ice', url: 'https://gymnasium.farama.org/environments/toy_text/frozen_lake/' },
  ],
};
