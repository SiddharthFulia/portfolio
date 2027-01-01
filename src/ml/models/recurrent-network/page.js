const t = String.raw;

export default {
  slug: 'recurrent-network',
  title: 'Recurrent network',
  also: ['RNN', 'Elman network', 'Vanilla RNN'],
  family: 'neural',
  level: 2,
  about: 'Reads a sequence step by step and carries a small state along. That state is all it knows of the past.',
  idea: [
    'A usual net looks at one row and forgets it. A recurrent net reads rows in their order and keeps some numbers, the state. At each step it mixes what comes in with the state it has, bends the sum, and that is the new state. The answer is read from the state.',
    'The same weights work at every step. Drawn along the time, this one small net becomes a long chain: the net unrolled. To learn, the error walks back along this chain, step by step, and asks at each place what the state should have been.',
    'On each step back the error is multiplied by the same weights and by the slope of the bend. Many factors below one leave almost nothing, many above one blow up. This is why the plain cell learns what lies a few steps back and has trouble with what lies far back.',
    'The first set tests just that. A red or blue mark passes, quiet steps follow, and then a question: which colour was it?',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All weights are small random numbers and the state is zero. The net has one set of weights, no matter how long the sequence is.', eq: ['state', 'out'] },
    { id: 'read', title: 'Read a step', say: 'One row comes in. Each unit adds up the input and all units of the old state, and bends the sum to a number between −1 and 1. The picture shows always the same stretch of the rows, from an empty state.', eq: ['state'] },
    { id: 'loss', title: 'Compare the answer', say: 'At the last step of the stretch the answer is compared with the truth. One number says how wrong it was.', eq: ['loss', 'square'] },
    { id: 'back', title: 'Walk back', say: 'The error of this one answer goes back along the chain. What is left of it after k steps is all that the net can learn about things k steps ago.', eq: ['back', 'bound'] },
    { id: 'step', title: 'Change the weights', say: 'In training every step of the passage has an error, and the slopes of all steps are added up, because all of them used the same weights. A sum that is too long is shortened, then the weights move.', eq: ['clip', 'step', 'adam'] },
    { id: 'alone', title: 'On its own', say: 'The updates are over. Now the net is asked without help: marks from near and far, or its own answer comes back as the next input.', eq: ['state'] },
    { id: 'done', title: 'Done', say: 'The weights stay as they are. Reading one more row costs the same as the first one.', eq: ['loss', 'square'] },
  ],
  math: [
    { id: 'state', title: 'The state', tex: t`h_t = \tanh\!\left( x_t W + h_{t-1} U + b \right), \qquad h_0 = 0`, say: 'States and inputs are rows of numbers. W reads the input, U reads the old state, and tanh keeps every unit between −1 and 1.', signs: [['h_t', 'state after step t, one number for each unit'], ['h_{t-1}', 'state one step before'], ['x_t', 'input of step t, a class column as zeros and a single one'], ['W', 'weights from the input, inputs × units'], ['U', 'weights from state to state, units × units: the loop'], ['b', 'a fixed number for each unit'], ['t', 'number of the step']] },
    { id: 'out', title: 'The answer', tex: t`z_t = h_t V + c_0, \qquad p_{t,k} = \frac{e^{z_{t,k}}}{\sum_j e^{z_{t,j}}} \quad \text{or} \quad \hat y_t = \bar y + s_y z_t`, say: 'For classes the outputs become shares that add up to 1. For a number there is one output, on a scale with mean 0 and spread 1, and it is turned back into the old unit.', signs: [['V, c_0', 'weights and fixed numbers of the answer'], ['p_{t,k}', 'share of class k at step t'], [t`\bar y, s_y`, 'mean and spread of the values to learn']] },
    { id: 'loss', title: 'The error for classes', tex: t`L = -\frac{1}{T} \sum_{t=1}^{T} \log p_{t, y_t}`, say: 'Small when the right answers got large shares. In the picture of one stretch only the last step counts, so that the way back can be followed.', signs: [['L', 'the loss'], ['y_t', 'right answer at step t'], ['T', 'steps in a passage']] },
    { id: 'square', title: 'The error for numbers', tex: t`L = \frac{1}{2T} \sum_{t=1}^{T} \left( z_t - \frac{y_t - \bar y}{s_y} \right)^2`, say: 'Half the mean of the squared errors, measured on the scale with spread 1.', signs: [['L', 'the loss'], ['z_t', 'output at step t'], ['y_t', 'true number at step t']] },
    { id: 'back', title: 'What is left after k steps back', tex: t`g_k = \frac{\lVert \delta_{T-k} \rVert}{\lVert \delta_T \rVert}, \qquad \delta_{t-1} = U\, \mathrm{diag}\!\left( 1 - h_t^2 \right) \delta_t`, say: 'Here only the last answer has an error. Each step back is one multiplication with a matrix. The curves in the picture are measured, not estimated, for all three cells on the same eight stretches.', signs: [['g_k', 'length of the gradient k steps back, as a share of the length at the end'], [t`\delta_t`, 'slope of the loss for the state at step t, written as a column'], ['k', 'steps back'], [t`1 - h_t^2`, 'slope of tanh in each unit, between 0 and 1']] },
    { id: 'bound', title: 'When it dies out', tex: t`\lVert \delta_{T-k} \rVert \;\le\; \left( \sigma_{\max}(U)\, \gamma \right)^k \lVert \delta_T \rVert, \qquad \gamma = \max_{t, i}\, (1 - h_{t,i}^2) \le 1`, say: 'If the product in the bracket is below 1, the gradient must fall at least as fast as its powers. If it is above 1 the gradient may explode, but it need not.', signs: [[t`\sigma_{\max}(U)`, 'greatest singular value: how much U can stretch a vector at most'], [t`\gamma`, 'the steepest slope of tanh that occurs']] },
    { id: 'clip', title: 'Shorten a long gradient', tex: t`g \leftarrow g \cdot \min\!\left( 1, \frac{c}{\lVert g \rVert} \right)`, say: 'Only the length changes, the direction stays. One wild passage can then not throw the weights far away.', signs: [['g', 'gradient of the whole passage, for all weights together'], [t`\lVert g \rVert`, 'its length'], ['c', 'longest gradient that is allowed']] },
    { id: 'step', title: 'The step of SGD', tex: t`\theta \leftarrow \theta - \eta\, g`, say: 'All weights move against their slope, in proportion to it.', signs: [[t`\theta`, 'all weights W, U, b, V and c₀ in one list'], [t`\eta`, 'learning rate']] },
    { id: 'adam', title: 'The step of Adam', tex: t`\begin{aligned} m &\leftarrow 0.9\, m + 0.1\, g, \qquad s \leftarrow 0.999\, s + 0.001\, g^2 \\ \theta &\leftarrow \theta - \eta\, \frac{m / (1 - 0.9^k)}{\sqrt{s / (1 - 0.999^k)} + 10^{-8}} \end{aligned}`, say: 'The faded mean of the slopes is divided by their usual size, for each weight alone. Weights with tiny slopes move as well, and slopes from far back are tiny.', signs: [['m, s', 'faded means of the slopes and of their squares'], ['k', 'number of the update'], [t`\eta`, 'learning rate']] },
  ],
  derive: [
    { tex: t`a_t = x_t W + h_{t-1} U + b, \quad h_t = \tanh(a_t), \quad z_t = h_t V + c_0, \quad L = \sum_{t=1}^{T} \ell_t(z_t)`, say: 'The net unrolled over a passage of T steps. The factor 1/T is taken into the single losses. W, U, b, V and c₀ appear once in every step, and they are the same each time.' },
    { tex: t`\delta_t := \left( \frac{\partial L}{\partial h_t} \right)^{\!\top}, \qquad e_t := \left( \frac{\partial \ell_t}{\partial z_t} \right)^{\!\top} = \frac{1}{T} \left( p_t - \mathbf 1_{y_t} \right)^{\!\top}`, say: 'Two names. The slope of cross-entropy behind softmax is share minus truth. For numbers it is the error on the scale of the net. Both are columns.' },
    { tex: t`\frac{\partial h_{t,j}}{\partial a_{t,j}} = 1 - \tanh^2(a_{t,j}) = 1 - h_{t,j}^2, \qquad \frac{\partial a_{t,j}}{\partial h_{t-1,i}} = U_{ij}`, say: 'The two local slopes of one step: through the bend, and through the loop.' },
    { tex: t`\frac{\partial h_{t,j}}{\partial h_{t-1,i}} = U_{ij} \left( 1 - h_{t,j}^2 \right) \;\Longrightarrow\; J_t := \left( \frac{\partial h_t}{\partial h_{t-1}} \right)^{\!\top} = U D_t, \quad D_t = \mathrm{diag}(1 - h_t^2)`, say: 'The Jacobian of one step. It holds the slope of every new unit for every old unit.' },
    { tex: t`\delta_t = V e_t + J_{t+1}\, \delta_{t+1}, \qquad \delta_T = V e_T`, say: 'The state at step t touches the loss in two ways: through its own answer, and through the next state. So the slopes are worked out from the last step to the first. This is backpropagation through time.' },
    { tex: t`\frac{\partial L}{\partial U_{ij}} = \sum_{t=1}^{T} \frac{\partial L}{\partial a_{t,j}}\, \frac{\partial a_{t,j}}{\partial U_{ij}} = \sum_{t=1}^{T} h_{t-1,i} \left( 1 - h_{t,j}^2 \right) \delta_{t,j}`, say: 'The weight is used in every step. Pretend it had another name in each step, take the slope for each name, and add them up, since all names mean the same number.' },
    { tex: t`\frac{\partial L}{\partial U} = \sum_t h_{t-1}^{\top} (D_t \delta_t)^{\top}, \quad \frac{\partial L}{\partial W} = \sum_t x_t^{\top} (D_t \delta_t)^{\top}, \quad \frac{\partial L}{\partial b} = \sum_t (D_t \delta_t)^{\top}`, say: 'The same for the three groups of weights of the cell: what went in, times the error that came back.' },
    { tex: t`\frac{\partial L}{\partial V} = \sum_t h_t^{\top} e_t^{\top}, \qquad \frac{\partial L}{\partial c_0} = \sum_t e_t^{\top}`, say: 'The weights of the answer need no walk through time.' },
    { tex: t`\delta_{s} = \sum_{t \ge s} \left( J_{s+1} J_{s+2} \cdots J_t \right) V e_t`, say: 'Put the rule into itself. What an error at step t says to step s has passed a product of t − s Jacobians, and nothing else connects the two.' },
    { tex: t`\left\lVert J_{s+1} \cdots J_t \right\rVert \le \prod_{r=s+1}^{t} \lVert U \rVert\, \lVert D_r \rVert \le \left( \sigma_{\max}(U)\, \gamma \right)^{t-s}`, say: 'The length of a product is at most the product of the lengths. With a greatest singular value below 1/γ the error must vanish like a power. The first loops here have one of about 1.05, so the bound promises nothing, and still the measured factor is only about 0.57 for each step.' },
    { tex: t`J_r \approx U D \;\; \forall r: \quad \left( U D \right)^k = S \Lambda^k S^{-1}, \qquad |\lambda_1| > 1 \Rightarrow \text{grows like } |\lambda_1|^k`, say: 'If the state hardly moves, all Jacobians are nearly one matrix. In the long run its greatest eigenvalue decides: above 1 in size the error grows, below 1 it dies out, though it may grow for some steps first. This is not the singular value of the line above. In the first loops here the eigenvalue of U is about 0.6. An eigenvalue of U above 1 need not explode either, because D is small where the units are full.' },
    { tex: t`\delta_t \approx \sum_{r=t}^{t_0 + T} \left( J_{t+1} \cdots J_r \right) V e_r, \qquad \frac{\partial h_{t_0}}{\partial \theta} := 0`, say: 'Truncated: a long sequence is cut into passages of T steps. The state is handed on from passage to passage, the gradient is not. The result is an approximation that leaves out everything from before t₀.' },
  ],
  flow: {
    tex: t`\tau \frac{dh}{dt} = -h + \tanh\!\left( x(t) W + h U + b \right) \;\;\xrightarrow{\;\text{Euler, } \Delta t\;}\;\; h_{t+1} = \left( 1 - \tfrac{\Delta t}{\tau} \right) h_t + \tfrac{\Delta t}{\tau} \tanh\!\left( x_{t+1} W + h_t U + b \right)`,
    say: 'This is a true differential equation: a leaking state that is driven towards the bent sum. Take Euler steps of length Δt = τ and the old state drops out of the first term, which leaves exactly the plain cell. So the plain cell has one time constant, the same for all units: a single step. Whatever it keeps longer, it has to keep by going around in the loop U. A small error v of the state follows τ dv/dt = −v + v U D. It dies out where all eigenvalues of U D have a real part below 1; for the steps of the net their size has to be below 1. The same force lets the gradient vanish on its way back. The arrows show where one step moves the state when the same quiet input comes again and again. In 16 runs that had learned the marks, the states after red and after blue were still apart after 2,000 quiet steps, at two resting places or in two small cycles. That is the memory of this cell: it does not store a mark, it falls into one of two valleys.',
    signs: [[t`\tau`, 'time constant: how long the state needs to forget'], [t`\Delta t`, 'length of an Euler step'], ['x(t)', 'input at time t'], ['v', 'a small error of the state']],
    view: 'flow',
  },
  ways: {
    adam: { say: 'Each weight gets a step length of its own. In 72 runs on the marks with other first weights, 18 found out the trick with a limit of 1 and 57 with a limit of 0.1. With a limit of 100, which is as good as none, it was 7 of 48.', good: 'Learns from the faint slopes that come from far back.', bad: 'Still a matter of luck for this cell: other first weights, another result.' },
    clipped: { say: 'The plain rule, with long gradients cut to the limit. At a rate of 1 the marks were not learned in 600 updates, in 12 runs with each of the three cells.', good: 'Nothing explodes: on the wave all 48 runs went to the end at a rate of 1. At 3 they did too, but most ended far worse than a guess of the mean.', bad: 'Slopes from far back are tiny, and here they move the weights hardly at all.' },
    free: { say: 'The same without the limit. On the wave at a rate of 1, 31 of 48 runs blew up within 17 updates. The longest gradient there was 12,104, where the other way allows 1.', good: 'Shows why the limit was invented.', bad: 'One long gradient destroys what was learned before. At a rate of 3 no run got further than 5 updates.' },
  },
  cost: { train: t`O(K\, B\, T\, m (m + d))`, predict: 'O(m (m + d))', memory: 'O(B\\,T\\,m)', say: 'K updates, each with B passages of T steps and m units. Training has to keep all states of a passage for the way back. Reading needs only the last state, and takes the same time for each row.' },
  good: [
    'Few weights, and the same number for a sequence of any length.',
    'Quick: a step is one product with a matrix and one bend. It took a third of the time of the LSTM here.',
    'Good enough where the answer depends on the last few steps: on the wave its error is 0.27, the GRU has 0.25 and the noise alone is 0.2.',
  ],
  bad: [
    'Forgets, or never learns to keep. Before the training, 40 steps back, the gradient has shrunk to about a ten thousand millionth.',
    'Training depends on luck. The same rows and settings gave anything from guessing to all right answers.',
    'Steps have to be worked out one after the other, so a long sequence cannot be split among many processors.',
  ],
  mistakes: [
    'Shuffling the rows. Then the order is gone, and the order is what this net learns from.',
    'Training without a limit for the gradient. It may go well for a long time and then break in a single update.',
    'Setting the state to zero at every row, or handing it on between sequences that have nothing to do with each other.',
    'Holding back random rows for the test. Take the last part of the time, as it is done here.',
    'Taking a low loss for a good memory. On the marks 95 % of all steps need no memory, so look at the share right among the questions.',
    'Making the passages shorter than the distance that has to be learned, and then blaming the cell.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
t = np.arange(601)
wave = np.sin(0.25 * t) + 0.5 * np.sin(0.6 * t) + rng.normal(scale=0.1, size=601)
X, y = wave[:-1, None], wave[1:]                  # this value, the next value
x, goal = (X - X.mean()) / X.std(), (y - y.mean()) / y.std()

m, T, rate, limit = 16, 40, 0.01, 1.0
start = lambda *size: rng.uniform(-1, 1, size) / np.sqrt(m)
W, U, b, V, c = theta = [start(1, m), start(m, m), np.zeros(m), start(m, 1), np.zeros(1)]
mean, square = [np.zeros_like(p) for p in theta], [np.zeros_like(p) for p in theta]

def read(rows, h):
    states = [h]
    for row in rows:
        states.append(np.tanh(row @ W + states[-1] @ U + b))
    return np.array(states)

h, at = np.zeros(m), 0
for k in range(1, 601):
    if at >= len(x):
        h, at = np.zeros(m), 0                    # a new round begins with an empty state
    rows, want = x[at:at + T], goal[at:at + T]
    states = read(rows, h)
    error = ((states[1:] @ V + c)[:, 0] - want) / len(rows)

    # Backpropagation through time: from the last step to the first
    dW, dU, db, back = np.zeros_like(W), np.zeros_like(U), np.zeros(m), np.zeros(m)
    for i in reversed(range(len(rows))):
        delta = V[:, 0] * error[i] + back         # from the answer, and from the next state
        d = (1 - states[i + 1] ** 2) * delta      # through the bend
        dW += np.outer(rows[i], d)
        dU += np.outer(states[i], d)
        db += d
        back = U @ d                              # through the loop, one step back
    grad = [dW, dU, db, states[1:].T @ error[:, None], np.array([error.sum()])]

    length = np.sqrt(sum((g ** 2).sum() for g in grad))
    for p, g, a, s in zip(theta, grad, mean, square):
        g = g * min(1, limit / length)            # shorten, then a step of Adam
        a += 0.1 * (g - a)
        s += 0.001 * (g * g - s)
        p -= rate * a / (1 - 0.9 ** k) / (np.sqrt(s / (1 - 0.999 ** k)) + 1e-8)
    h, at = states[-1], at + T                    # the state goes on, the gradient does not

guess = y.mean() + y.std() * (read(x, np.zeros(m))[1:] @ V + c)[:, 0]
answer = np.sqrt(np.mean((guess - y) ** 2))
print('error:', answer.round(3), ' repeating the last value:', np.sqrt(np.mean((X[:, 0] - y) ** 2)).round(3))`,
    library: `import numpy as np
import torch
from torch import nn

rng = np.random.default_rng(0)
t = np.arange(601)
wave = np.sin(0.25 * t) + 0.5 * np.sin(0.6 * t) + rng.normal(scale=0.1, size=601)
X, y = wave[:-1, None], wave[1:]
x = torch.tensor((X - X.mean()) / X.std(), dtype=torch.float32)
goal = torch.tensor((y - y.mean()) / y.std(), dtype=torch.float32)

torch.manual_seed(0)
cell, out = nn.RNN(1, 16), nn.Linear(16, 1)
weights = [*cell.parameters(), *out.parameters()]
adam = torch.optim.Adam(weights, lr=0.01)

state, at = None, 0
for k in range(600):
    if at >= len(x):
        state, at = None, 0
    states, state = cell(x[at:at + 40], state)
    loss = 0.5 * ((out(states)[:, 0] - goal[at:at + 40]) ** 2).mean()
    adam.zero_grad()
    loss.backward()
    nn.utils.clip_grad_norm_(weights, 1.0)
    adam.step()
    state, at = state.detach(), at + 40           # the state goes on, the gradient does not

with torch.no_grad():
    guess = y.mean() + y.std() * out(cell(x)[0])[:, 0].numpy()
answer = np.sqrt(np.mean((guess - y) ** 2))
print('error:', answer.round(3))`,
    libraryName: 'PyTorch',
    way: 'adam', params: { units: 16, back: 40, size: 1, steps: 600, pace: 0.01, clip: 1 }, same: 'score', gives: 'rmse', near: 0.03,
  },
  stage: {
    sets: ['mark', 'sonnets', 'noisy-wave', 'weather'], set: 'mark', way: 'adam', params: {},
    views: ['graph', 'series:back', 'matrix:state', 'tokens', 'series:answer', 'flow', 'series:race', 'values'],
    names: { values: { loss: 'Loss of the last passages', slope: 'Gradient', right: 'Right answers' } },
  },
  large: { server: 'sonnets' },
  related: ['gru', 'lstm', 'neural-network', 'hidden-markov-model', 'attention', 'neural-ode'],
  sources: [
    { title: 'J. Elman: Finding structure in time (1990)', url: 'https://doi.org/10.1207/s15516709cog1402_1' },
    { title: 'P. Werbos: Backpropagation through time: what it does and how to do it (1990)', url: 'https://doi.org/10.1109/5.58337' },
    { title: 'Y. Bengio, P. Simard, P. Frasconi: Learning long-term dependencies with gradient descent is difficult (1994)', url: 'https://doi.org/10.1109/72.279181' },
    { title: 'R. Pascanu, T. Mikolov, Y. Bengio: On the difficulty of training recurrent neural networks (2013)', url: 'https://arxiv.org/abs/1211.5063' },
    { title: 'PyTorch: torch.nn.RNN', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.RNN.html' },
  ],
};
