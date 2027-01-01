const t = String.raw;

export default {
  slug: 'policy-gradient',
  title: 'Policy gradient',
  also: ['REINFORCE', 'Actor and critic', 'Advantage actor-critic (A2C)', 'Proximal policy optimisation (PPO)'],
  family: 'reward',
  level: 3,
  about: 'A net gives every action a chance. What paid off becomes more likely, until a pole stays upright on its cart.',
  idea: [
    'A pole stands on a cart. Every 20 milliseconds the cart is pushed to the left or to the right, and for each moment in which the pole still stands there is a reward of 1. Nobody says which push was right. The agent only finds out, a second later, that the pole fell.',
    'A net looks at the cart and the pole and gives each push a chance. Then a die is thrown. The chances are the policy. After some episodes each push is asked how much reward came after it. Pushes that were followed by much become a little more likely, the others a little less. That is the whole method, and it is a step uphill on the expected reward.',
    'Its trouble is noise. A bad push in a lucky episode is praised too. So a second net, the critic, learns what was to be expected in each state, and only the difference counts. Later forms do not even wait for the end of an episode, and PPO uses each move several times without letting the policy run away.',
  ],
  phases: [
    { id: 'start', title: 'A policy that knows nothing', say: 'The last weights are close to 0, so all actions are about equally likely. By pure chance the pole falls after about 20 moves, less than half a second.', eq: ['policy'] },
    { id: 'act', title: 'Act by the chances', say: 'In each state the net gives the chances and one action is drawn. The picture with the arrows shows where the pole goes from every lean and every turning speed when it is pushed by this policy.', eq: ['policy', 'return'] },
    { id: 'noise', title: 'How noisy is one episode?', say: 'Three ways to weigh the moves have the same mean and differ in their noise. The policy is held still, 16 episodes are played, and the variance of their gradients is measured.', eq: ['variance'] },
    { id: 'judge', title: 'Weigh each move', say: 'Each move gets a weight: what came after it, or how much better that was than the critic had expected. The dots are the states of these moves, coloured by their weight.', eq: ['return', 'baseline', 'trace'] },
    { id: 'again', title: 'The same moves again', say: 'PPO learns from the same moves several times. When the chance of an action has moved too far from its old one, the move stops pulling on it.', eq: ['clip'], ways: ['ppo'] },
    { id: 'learn', title: 'One step uphill after the other', say: 'The weights go along the gradient, new moves are made with the new policy, and the old ones are thrown away. The curve shows all agents, because one run alone can be luck.', eq: ['gradient', 'step', 'softmax', 'baseline', 'critic', 'trace', 'clip'] },
    { id: 'done', title: 'Done', say: 'The weights with the best 20 episodes in a row are kept, and no die is thrown any more: the likeliest action is taken. Below the training you can push the pole yourself.', eq: ['objective'] },
  ],
  math: [
    { id: 'policy', title: 'The policy', tex: t`\pi(a|s) = \frac{e^{z_a}}{\sum_{j} e^{z_j}}, \qquad z = W_2 \tanh(W_1 s + b_1) + b_2`, say: 'The net gives one raw number for each action, and softmax turns them into chances that add up to 1. On a grid the first layer is a table with one row for each cell.', signs: [[t`\pi(a|s)`, 'chance of action a in state s'], ['z_a', 'raw number of action a'], ['W_1, b_1, W_2, b_2', 'the weights of the policy, together θ']] },
    { id: 'return', title: 'What came after a move', tex: t`G_t = r_t + \gamma r_{t+1} + \gamma^2 r_{t+2} + \cdots = r_t + \gamma\, G_{t+1}`, say: 'Worked out from the last move backwards. Rewards far away count less, and rewards before the move do not count at all.', signs: [['G_t', 'the return: all rewards from move t on, discounted'], ['G_0', 'the return of the whole episode'], ['r_t', 'reward of move t'], [t`\gamma`, 'discount: what a reward is worth one move later']] },
    { id: 'objective', title: 'What is made large', tex: t`J(\theta) = \mathbb{E}_{\pi_\theta}\left[ G_0 \right]`, say: 'The mean return over all episodes that this policy can have. It depends on the weights only through the chances of the actions.', signs: [['J', 'expected return'], [t`\theta`, 'all weights of the policy'], [t`\mathbb{E}_{\pi_\theta}`, 'mean over episodes that are played with these weights']] },
    { id: 'gradient', title: 'The policy gradient', tex: t`\nabla_\theta J = \mathbb{E}\left[ \sum_{t} \gamma^t\, G_t\, \nabla_\theta \log \pi(a_t|s_t) \right] \;\approx\; \frac1m \sum_{\text{episodes}} \sum_t G_t\, \nabla_\theta \log \pi(a_t|s_t)`, say: 'No derivative of the world is needed, only that of the log chance. On the right is what REINFORCE computes from m episodes. Like nearly every program it leaves out the factor γᵗ, or the moves late in an episode would hardly be learned. Strictly it is then no longer the gradient of J, which Nota and Thomas prove.', signs: [['m', 'episodes before each step'], ['G_t', 'the return from move t on'], [t`\nabla_\theta \log \pi`, 'the direction in which this action becomes more likely'], [t`\gamma`, 'discount']] },
    { id: 'softmax', title: 'The partial derivatives', tex: t`\frac{\partial \log \pi(a|s)}{\partial z_j} = [\,j = a\,] - \pi(j|s), \qquad L = -\frac1n \sum_{i=1}^{n} w_i \log \pi(a_i|s_i), \qquad \frac{\partial L}{\partial z_{ij}} = \frac{w_i}{n} \left( \pi(j|s_i) - [\,j = a_i\,] \right)`, say: 'This is the cross entropy of a classifier whose labels are the actions that were drawn, with a weight for each row. From here the chain rule runs through the net. A surprising action with a large weight pulls most.', signs: [['w_i', 'weight of move i: its return, or how much better it was than expected'], ['n', 'number of moves in the batch'], ['[j = a]', '1 if it holds, otherwise 0']] },
    { id: 'step', title: 'The step', tex: t`\theta \leftarrow \theta - \eta\, \text{Adam}\left( \nabla_\theta L \right), \qquad \lVert \nabla_\theta L \rVert \le 1`, say: 'Longer gradients are cut to length 1. The rate falls in a straight line over the run, down to a hundredth. Only the extra lessons of the critic keep the full rate.', signs: [[t`\eta`, 'learning rate'], [t`\theta`, 'all weights, those of the critic too']] },
    { id: 'baseline', title: 'Less noise with a baseline', tex: t`w_t = G_t - V(s_t), \qquad \mathbb{E}_{a \sim \pi}\left[ \nabla_\theta \log \pi(a|s)\; V(s) \right] = 0`, say: 'What was to be expected is taken off. That changes the mean of the gradient by nothing, and its noise a lot.', signs: [['V(s_t)', 'what the critic expects from state s on'], ['G_t', 'what really came'], ['w_t', 'weight of the move, also called its advantage']] },
    { id: 'critic', title: 'How the critic learns', tex: t`L_V = \frac{1}{2n} \sum_{i=1}^{n} \left( V(s_i) - y_i \right)^2, \qquad \frac{\partial L_V}{\partial V(s_i)} = \frac{V(s_i) - y_i}{n}`, say: 'Plain regression. With whole episodes y is the return. With stretches it is the old guess plus the weight of the move. An episode that is cut at 500 moves has not ended, so the guess of the critic stands for the rest.', signs: [['y_i', 'what the critic should have said'], ['V(s_i)', 'what it says']] },
    { id: 'trace', title: 'Without waiting for the end', tex: t`\delta_t = r_t + \gamma V(s_{t+1}) - V(s_t), \qquad w_t = \delta_t + \gamma\lambda\, \delta_{t+1} + (\gamma\lambda)^2 \delta_{t+2} + \cdots`, say: 'δ says how much better one move went than the critic had thought. The sum runs to the end of the stretch. At λ = 1 it is the return minus V, noisy but honest. At λ = 0 the critic is trusted blindly.', signs: [[t`\delta_t`, 'surprise of one move'], [t`\lambda`, 'how far real rewards are trusted'], [t`\gamma`, 'discount'], ['r_t', 'reward of the move']] },
    { id: 'clip', title: 'The clipped step of PPO', tex: t`\rho_i = \frac{\pi_\theta(a_i|s_i)}{\pi_{\text{old}}(a_i|s_i)}, \qquad L = -\frac1n \sum_i \min\!\left( \rho_i w_i,\; \operatorname{clip}(\rho_i,\, 1-\epsilon,\, 1+\epsilon)\, w_i \right)`, say: 'The moves were made by the old policy, and the ratio corrects for that. Once it has gone far enough in the good direction, the derivative of this move is 0. The weights of a batch are brought to mean 0 and deviation 1 first.', signs: [[t`\rho_i`, 'new chance of the action divided by its old one'], [t`\epsilon`, 'how far the ratio may go before it stops paying'], ['w_i', 'weight of the move']] },
    { id: 'entropy', title: 'A reward for doubt', tex: t`L_H = \beta \cdot \frac1n \sum_i \sum_a \pi(a|s_i) \log \pi(a|s_i)`, say: 'A policy that is sure never tries anything else. This small part of the loss, minus the mean entropy, holds the chances away from 0 and 1.', signs: [[t`\beta`, 'how much doubt is worth']] },
    { id: 'variance', title: 'The noise that is measured', tex: t`\operatorname{Var}(g) = \mathbb{E} \lVert g \rVert^2 - \lVert \mathbb{E}\, g \rVert^2, \qquad g = \sum_t \nabla_\theta \log \pi(a_t|s_t) \cdot \begin{cases} G_0 \\ \gamma^t G_t \\ \gamma^t (G_t - V(s_t)) \end{cases}`, say: 'The gradient of one single episode, weighed in three ways. All three have the mean ∇J. The bars show the variance of each, as a share of the first.', signs: [['g', 'gradient from one episode'], ['G_0', 'the whole return for every move'], ['V(s_t)', 'the baseline']] },
  ],
  derive: [
    { tex: t`J(\theta) = \sum_\tau p_\theta(\tau)\, G_0(\tau), \qquad p_\theta(\tau) = p(s_0) \prod_t \pi_\theta(a_t|s_t)\; p(s_{t+1}|s_t, a_t)`, say: 'Write the mean as a sum over all possible episodes τ. The chance of an episode is the product of all chances on its way: those of the policy and those of the world.' },
    { tex: t`\nabla p_\theta = p_\theta\, \nabla \log p_\theta \;\Longrightarrow\; \nabla J = \sum_\tau p_\theta(\tau)\, G_0(\tau)\, \nabla \log p_\theta(\tau) = \mathbb{E}\left[ G_0\, \nabla \log p_\theta(\tau) \right]`, say: 'The derivative of a logarithm is ∇p divided by p. Turn that around, and the gradient of a mean is a mean again. So it can be estimated from episodes that were really played.' },
    { tex: t`\log p_\theta(\tau) = \log p(s_0) + \sum_t \log \pi_\theta(a_t|s_t) + \sum_t \log p(s_{t+1}|s_t,a_t) \;\Longrightarrow\; \nabla J = \mathbb{E}\left[ G_0 \sum_t \nabla \log \pi_\theta(a_t|s_t) \right]`, say: 'The logarithm makes a sum of the product. The rules of the world do not contain θ, their derivative is 0 and they drop out. That is why nobody has to know them.' },
    { tex: t`\mathbb{E}_{a \sim \pi}\left[ \nabla \log \pi(a|s) \right] = \sum_a \pi(a|s) \frac{\nabla \pi(a|s)}{\pi(a|s)} = \nabla \sum_a \pi(a|s) = \nabla 1 = 0`, say: 'The chances add up to 1 for every θ, so this mean is 0. Multiplied by anything that is settled before the action is drawn, it stays 0.' },
    { tex: t`G_0 = \underbrace{\sum_{i<t} \gamma^i r_i}_{\text{settled before } a_t} + \gamma^t G_t \;\Longrightarrow\; \nabla J = \mathbb{E}\left[ \sum_t \gamma^t\, G_t\, \nabla \log \pi_\theta(a_t|s_t) \right]`, say: 'Split the return at move t. The rewards before it are settled, so by the last line their part is 0 on average and may be left out. They were only noise.' },
    { tex: t`\nabla J = \mathbb{E}\left[ \sum_t \gamma^t \left( G_t - b(s_t) \right) \nabla \log \pi_\theta(a_t|s_t) \right]`, say: 'The same line allows any number b(s) that depends on the state alone to be taken off. This is the baseline. Over 400,000 episodes on the ice the gradient met the exact one with and without a baseline, as well as the noise that was left allows.' },
    { tex: t`\frac{\partial}{\partial b}\, \mathbb{E}\left[ \lVert \nabla \log \pi \rVert^2 (G - b)^2 \right] = 0 \;\Longrightarrow\; b^* = \frac{\mathbb{E}\left[ \lVert \nabla \log \pi \rVert^2\, G \right]}{\mathbb{E}\left[ \lVert \nabla \log \pi \rVert^2 \right]} \approx V(s)`, say: 'For one state the mean is fixed, so the best b is the one with the smallest mean square. It is a weighted mean of the returns. The plain mean, V(s), is close to it and easy to learn.' },
    { tex: t`\sum_{k=0}^{K-1} \gamma^k \delta_{t+k} = \sum_{k=0}^{K-1} \gamma^k r_{t+k} + \gamma^K V(s_{t+K}) - V(s_t)`, say: 'Add up the surprises: each V shows up once with plus and once with minus, and only the first and the last are left. So at λ = 1 the weight is the return minus V, with the critic standing in for what comes after the stretch. A λ below 1 lets the later surprises fade.' },
    { tex: t`\mathbb{E}_{a \sim \pi_{\text{old}}}\!\left[ \frac{\pi_\theta(a|s)}{\pi_{\text{old}}(a|s)}\, w \right] = \mathbb{E}_{a \sim \pi_\theta}\left[ w \right], \qquad \nabla \rho = \rho\, \nabla \log \pi_\theta \;\;\xrightarrow{\;\theta = \theta_{\text{old}}\;}\;\; \nabla \log \pi_\theta`, say: 'The ratio turns a mean over old actions into one over new actions. At the old weights it is 1, and the gradient is the same as for actor and critic. Only from the second step on do the two differ. The states still come from the old policy, and that is why the ratio must not go far.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} = \nabla_\theta J(\theta), \qquad \ddot h = \frac{g \sin h - \frac{\cos h}{M+m} \left( \bar F + m l\, \dot h^2 \sin h \right)}{l \left( \frac43 - \frac{m \cos^2 h}{M+m} \right)}, \qquad \bar F = 10\,\text{N} \cdot \left( 2\pi_\theta(\text{right}|s) - 1 \right)`,
    say: 'Two equations run here. With small steps the weights flow uphill on J. Take one state, two actions, and let one pay Δ more. Its chance p grows by the rule dz/dt = 2p(1−p)Δ, where z is the difference of the two raw numbers, and the solution is 2z + eᶻ − e⁻ᶻ = 2Δt + C. So learning is slow while the policy is sure of the wrong action, quickest at one half, and slow again at the end: the chance of the worse action falls only like 1/(2Δt). The second equation is that of the pole. It comes from Lagrange\'s method with T = ½(M+m)ẋ² + mlẋḣ cos h + ⅔ml²ḣ² and V = mgl cos h, and the program solves it by Runge-Kutta. Without a push a small lean grows like exp(3.97 t) and doubles every 0.17 seconds. The arrows show the same equation with the mean force of the policy, the cart in the middle and at rest. Before the training nearly all of them lead away from the upright pole. In all of 24 trained agents they lead back to it.',
    signs: [['h', 'lean of the pole from upright'], [t`\bar F`, 'mean force of the policy on the cart'], ['M, m', 'mass of the cart, 1 kg, and of the pole, 0.1 kg'], ['l', 'half the length of the pole, 0.5 m'], ['g', '9.8 m/s²'], [t`\theta`, 'weights of the policy']],
    view: 'flow',
  },
  ways: {
    reinforce: { say: 'Williams\' form of 1992. Whole episodes are played, each move is weighed by all reward that came after it. On the pole all rewards are positive, so every action is praised, the better ones only more.', good: 'Short, and there is no second net that could be wrong. 300,000 moves for three agents take about 2 seconds.', bad: 'The noisiest way: 62 of 100 agents reached a mean of 475 out of 500 on the pole, and it took 92,000 moves until half of all were there. None of 20 agents got through the maze.' },
    baseline: { say: 'The critic learns the return of each state from the same episodes, and the policy learns only from the difference. The mean of the gradient stays what it was.', good: '92 of 100 agents reached 475, half of all within 56,000 moves. After 20,000 moves the gradient of an episode had about 5 % of the variance it has without the baseline, after 100,000 about 1 %.', bad: 'It still waits for the end of each episode. Where chance never finds the goal, as in the maze, the baseline is of no help.' },
    actor: { say: 'Sixteen worlds run side by side for 32 moves, then the critic guesses the rest and the policy takes a step. The critic learns eight times from each stretch, the policy once.', good: 'All of 40 agents reached 475, half of them within 49,000 moves, and in the maze all of 20 found the goal. It also works where episodes never end.', bad: 'It stands and falls with the critic. With one lesson instead of eight only 7 of 20 agents got there, and with λ = 0 none did. On the cliff 29 of 30 agents did not learn the way to the goal.' },
    ppo: { say: 'The way most used today. Each stretch is learned from four times in small parts, and the clip takes the pull off every move whose chance has already changed enough.', good: 'All of 40 agents reached 475 and ended with 500, half of them within 43,000 moves, with ten passes within 25,000. It is the only way here that masters the cliff, in about three of four runs.', bad: 'Four passes take more than three times as long as REINFORCE, and there are more settings. Once it is sure it stays: on the cliff it mostly keeps a way of 15 or 17 moves, where 13 would do. On the frozen lake the baseline does better.' },
  },
  cost: { train: t`O(N \cdot E \cdot P)`, predict: t`O(P)`, memory: t`O(P + n\,(d + h))`, say: 'N moves, E passes over each move, P weights, n moves in a batch, d inputs, h hidden units. The pole itself costs less than a millionth of a second for each move. Three agents with 100,000 moves each take 2 seconds with REINFORCE and about 6 with PPO on one core.' },
  good: [
    'Actions that are not a short list, such as angles and forces: a policy can give a mean and a spread instead of chances.',
    'When the best behaviour is itself a matter of chance, as in games against others who would learn a fixed one.',
    'Simulations, where moves cost next to nothing. Walking robots and the tuning of language models with human feedback use PPO or close relatives.',
  ],
  bad: [
    'When every move is expensive. Moves are thrown away after a few passes, and the pole already takes tens of thousands. Deep Q-network keeps them in a memory.',
    'Rewards that chance never finds. Ten agents with REINFORCE tried to get the car out of the valley for 100,000 moves each, and the mean of their episodes stayed at about −200, the worst there is.',
    'Small worlds with known states. A table does it with less, see Q-learning.',
  ],
  mistakes: [
    'Judging by one run. With the same settings one agent of REINFORCE reached 475 after 40,000 moves, and another did not within 100,000.',
    'Letting the baseline depend on the action. Then its part of the gradient is no longer 0 on average, and the policy learns something else.',
    'Backpropagating through the weights w. The critic learns from its own loss. In the loss of the policy its values are plain numbers.',
    'Treating the cut after 500 moves as a fall. The pole still stands, so the guess of the critic belongs at the end of the sum, not 0.',
    'Reusing moves without the ratio and the clip. With ten passes and next to no clip two of 20 agents never got there, and others fell back after they had.',
    'Testing with the chances still on, or training without them. The agent needs the die to learn and does better without it afterwards.',
  ],
  code: {
    numpy: `import numpy as np
rng = np.random.default_rng(1)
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
def net(W, X):                                    # one hidden layer with tanh
    H = np.tanh(X @ W[0] + W[1])
    return H, H @ W[2] + W[3]
def back(W, X, H, d):                             # the chain rule, d = dL/d(output)
    e = d @ W[2].T * (1 - H**2)
    return [X.T @ e, e.sum(0), H.T @ d, d.sum(0)]
def start(out, size):
    e = np.sqrt(6 / 36)
    return [rng.uniform(-e, e, (4, 32)), np.zeros(32), size * rng.uniform(-e, e, (32, out)), np.zeros(out)]
def play(W, n, best=False):                       # n poles at once, each until it falls or for 500 moves
    s, alive, log = rng.uniform(-0.05, 0.05, (n, 4)), np.ones(n, bool), []
    for t in range(500):
        z = net(W, see(s))[1]
        a = z.argmax(1) if best else (rng.random(n) < 1 / (1 + np.exp(z[:, 0] - z[:, 1]))).astype(int)
        new, lost = move(s, a)
        log.append((s, a, alive.copy()))
        alive &= ~lost
        s = np.where(alive[:, None], new, s)
        if not alive.any(): break
    return [np.array(q) for q in zip(*log)] + [alive, s]

policy, value = start(2, 0.01), start(1, 1)
theta, N = policy + value, 100
m1, m2 = [0 * p for p in theta], [0 * p for p in theta]
for k in range(1, N + 1):
    S, A, on, alive, last = play(policy, 8)
    G, after = np.zeros(on.shape), np.where(alive, net(value, see(last))[1][:, 0], 0)   # a cut episode goes on
    for t in range(len(on) - 1, -1, -1):
        after = np.where(on[t], 0.01 + 0.99 * after, after)          # reward 1, in units of 1 / (1 - 0.99)
        G[t] = after
    X, a, G = see(S[on]), A[on], G[on]
    H, z = net(policy, X)
    p = np.exp(z - z.max(1, keepdims=True)); p /= p.sum(1, keepdims=True)
    Hv, v = net(value, X)
    better = G - v[:, 0]                                             # the return minus what was expected
    grad = back(policy, X, H, (p - np.eye(2)[a]) * better[:, None] / len(a)) + back(value, X, Hv, -better[:, None] / len(a))
    grad = [q * min(1, 1 / np.sqrt(sum((q**2).sum() for q in grad))) for q in grad]
    for i, q in enumerate(grad):                                     # Adam
        m1[i] = 0.9 * m1[i] + 0.1 * q
        m2[i] = 0.999 * m2[i] + 0.001 * q**2
        theta[i] -= 0.01 * m1[i] / (1 - 0.9**k) / (np.sqrt(m2[i] / (1 - 0.999**k)) + 1e-8)
answer = play(policy, 100, best=True)[2].sum() / 100
print(answer)`,
    library: `import numpy as np
import torch
from torch import nn
from torch.distributions import Categorical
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
policy = nn.Sequential(nn.Linear(4, 32), nn.Tanh(), nn.Linear(32, 2))
value = nn.Sequential(nn.Linear(4, 32), nn.Tanh(), nn.Linear(32, 1))
with torch.no_grad():
    policy[2].weight *= 0.01                      # at the start both pushes are equally likely

@torch.no_grad()
def play(n, best=False):                          # n poles at once, each until it falls or for 500 moves
    s, alive, log = (0.1 * torch.rand(n, 4) - 0.05).numpy(), np.ones(n, bool), []
    for t in range(500):
        z = policy(torch.tensor(s) / size)
        a = z.argmax(1) if best else Categorical(logits=z).sample()
        new, lost = move(s, a.numpy())
        log.append((s, a.numpy(), alive))
        alive = alive & ~lost
        s = np.where(alive[:, None], new, s)
        if not alive.any(): break
    return [torch.tensor(np.array(q)) for q in zip(*log)] + [torch.tensor(alive), torch.tensor(s)]

theta = [*policy.parameters(), *value.parameters()]
adam = torch.optim.Adam(theta, lr=0.01)
for k in range(60):
    S, A, on, alive, last = play(8)
    with torch.no_grad():
        G, after = torch.zeros(on.shape), value(last / size)[:, 0] * alive    # a cut episode goes on
        for t in range(len(on) - 1, -1, -1):
            after = torch.where(on[t], 0.01 + 0.99 * after, after)            # reward 1, in units of 1 / (1 - 0.99)
            G[t] = after
    X, a, G = S[on] / size, A[on], G[on]
    v = value(X)[:, 0]
    loss = -(Categorical(logits=policy(X)).log_prob(a) * (G - v.detach())).mean() + 0.5 * ((v - G)**2).mean()
    adam.zero_grad()
    loss.backward()
    nn.utils.clip_grad_norm_(theta, 1)
    adam.step()
answer = play(100, best=True)[2].sum().item() / 100
print(answer)`,
    libraryName: 'PyTorch',
    way: 'baseline',
    params: {},
    gives: 'reward',
    same: 'score',
    near: 5,
  },
  stage: {
    sets: ['pole', 'car-energy', 'car', 'cliff', 'ice', 'maze'], set: 'pole', way: 'ppo',
    views: ['plane:world', 'cells', 'series', 'bars', 'flow', 'plane:mind', 'bars:noise', 'values'],
    names: { values: { reward: 'Reward, mean of 20 episodes', doubt: 'Doubt of the policy, in bits', miss: 'Error of the critic', clipped: 'Ratios outside the clip' } },
  },
  large: null,
  related: ['deep-q-network', 'q-learning', 'sarsa', 'bandits', 'logistic-regression', 'adam-family'],
  sources: [
    { title: 'R. Williams: Simple statistical gradient-following algorithms for connectionist reinforcement learning (1992)', url: 'https://doi.org/10.1007/BF00992696' },
    { title: 'R. Sutton, D. McAllester, S. Singh, Y. Mansour: Policy gradient methods for reinforcement learning with function approximation (1999)', url: 'https://papers.nips.cc/paper/1999/hash/464d828b85b0bed98e80ade0a5c43b0f-Abstract.html' },
    { title: 'E. Greensmith, P. Bartlett, J. Baxter: Variance reduction techniques for gradient estimates in reinforcement learning (2004)', url: 'https://www.jmlr.org/papers/v5/greensmith04a.html' },
    { title: 'J. Schulman and others: High-dimensional continuous control using generalized advantage estimation (2015)', url: 'https://arxiv.org/abs/1506.02438' },
    { title: 'J. Schulman and others: Proximal policy optimization algorithms (2017)', url: 'https://arxiv.org/abs/1707.06347' },
    { title: 'C. Nota, P. Thomas: Is the policy gradient a gradient? (2019)', url: 'https://arxiv.org/abs/1906.07073' },
    { title: 'F. Pardo and others: Time limits in reinforcement learning (2017)', url: 'https://arxiv.org/abs/1712.00378' },
    { title: 'R. Florian: Correct equations for the dynamics of the cart-pole system (2005)', url: 'https://coneural.org/florian/papers/05_cart_pole.pdf' },
    { title: 'A. Barto, R. Sutton, C. Anderson: Neuronlike adaptive elements that can solve difficult learning control problems (1983)', url: 'https://doi.org/10.1109/TSMC.1983.6313077' },
    { title: 'A. Ng, D. Harada, S. Russell: Policy invariance under reward transformations (1999), on paying for energy', url: 'https://people.eecs.berkeley.edu/~pabbeel/cs287-fa09/readings/NgHaradaRussell-shaping-ICML1999.pdf' },
  ],
};
