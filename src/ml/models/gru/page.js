const t = String.raw;

export default {
  slug: 'gru',
  title: 'GRU',
  also: ['Gated recurrent unit'],
  family: 'neural',
  level: 3,
  about: 'A recurrent cell with two gates. They decide at each step how much of the old state stays and how much is new.',
  idea: [
    'A plain recurrent cell overwrites its whole state at every step. To remember something it has to write it again and again, and each time the gradient pays with a factor. A gated cell can do something better: leave a number alone.',
    'Each unit has an update gate, a number between 0 and 1. At 1 the unit keeps its old value and ignores the step. At 0 it takes the new one. In between it mixes the two. The gate is worked out from the input and the state, so the net learns when to hold and when to write.',
    'A second gate, the reset gate, decides how much of the old state the new value may see. Closed, the unit starts afresh, as if nothing had been before.',
    'Where the update gate stays near 1 the state passes unchanged, and so does the gradient on its way back. In the picture that compares the three cells this is the line that stays up.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All weights are small random numbers, so every gate stands near one half. Each unit forgets half of itself at every step, and the gradient fades nearly as fast as in the plain cell.', eq: ['update', 'mix'] },
    { id: 'reset', title: 'Reset gate', say: 'How much of the old state may the new value see? A number for each unit, worked out from what comes in and from the whole old state.', eq: ['reset', 'new'] },
    { id: 'update', title: 'Update gate', say: 'How much of the old value stays? Also one number for each unit. Here 1 means keep, as in PyTorch. The first paper writes it like this too, other texts turn it around.', eq: ['update'] },
    { id: 'mix', title: 'Mix old and new', say: 'The new state lies between the old value and the new one, at the place where the update gate points. Unlike in the plain cell nothing has to be squeezed through a bend to be kept.', eq: ['mix', 'new'] },
    { id: 'loss', title: 'Compare the answer', say: 'The last answer of the stretch is compared with the truth, as in every other net.', eq: ['loss', 'square'] },
    { id: 'back', title: 'Walk back', say: 'The error goes back from step to step. Units with an open road, an update gate near 1, hand it on almost whole. That is the whole point of the gate.', eq: ['back', 'jacobian'] },
    { id: 'step', title: 'Change the weights', say: 'The slopes of all steps of the passage are added up. If the sum is too long it is shortened. Then the weights move, those of the gates like all others.', eq: ['clip', 'step', 'adam'] },
    { id: 'alone', title: 'On its own', say: 'The updates are over. The net answers questions about marks from near and far, or writes on alone with its own answers as input.', eq: ['mix'] },
    { id: 'done', title: 'Done', say: 'Look at the picture of the update gate: some rows are dark for most steps, and a few stay bright from the mark to the question. Those units hold the colour.', eq: ['loss', 'square'] },
  ],
  math: [
    { id: 'reset', title: 'The reset gate', tex: t`r_t = \sigma\!\left( x_t W_r + h_{t-1} U_r + b_r \right), \qquad \sigma(a) = \frac{1}{1 + e^{-a}}`, say: 'The sigmoid brings any sum to a number between 0 and 1.', signs: [['r_t', 'reset gate at step t, one number for each unit'], ['x_t', 'input of step t as a row of numbers'], ['h_{t-1}', 'state one step before'], ['W_r, U_r, b_r', 'weights of this gate alone, learned like all others']] },
    { id: 'update', title: 'The update gate', tex: t`u_t = \sigma\!\left( x_t W_u + h_{t-1} U_u + b_u \right)`, say: 'The same form with its own weights. Raising the fixed number b makes the cell hold on to its state from the start. On the marks that was not needed: with a first b of 0, 3 and 5 all runs learned.', signs: [['u_t', 'update gate: the share of the old state that stays'], ['W_u, U_u, b_u', 'its weights']] },
    { id: 'new', title: 'The new value', tex: t`\tilde h_t = \tanh\!\left( x_t W_n + b_n + r_t \odot (h_{t-1} U_n + b_n') \right)`, say: 'Like the plain cell, only that the reset gate stands between the old state and the sum. The first paper closes the gate before the product with U, here it comes after it, as in PyTorch.', signs: [[t`\tilde h_t`, 'proposal for the new state'], [t`\odot`, 'product number by number'], ['W_n, U_n', 'weights of the new value']] },
    { id: 'mix', title: 'Old and new', tex: t`h_t = u_t \odot h_{t-1} + (1 - u_t) \odot \tilde h_t`, say: 'A mean of two numbers with a weight that the net chooses itself, for each unit and each step.', signs: [['h_t', 'state after step t'], ['h_{t-1}', 'state before it'], ['u_t', 'share that stays'], [t`\tilde h_t`, 'proposal for the new state']] },
    { id: 'loss', title: 'The error for classes', tex: t`z_t = h_t V + c_0, \qquad L = -\frac{1}{T} \sum_{t=1}^{T} \log \frac{e^{z_{t, y_t}}}{\sum_j e^{z_{t,j}}}`, say: 'The state gives one output for each class, softmax makes shares of them, and the share of the right class should be large.', signs: [['L', 'the loss'], ['V, c_0', 'weights and fixed numbers of the answer'], ['y_t', 'right class at step t'], ['T', 'steps in a passage']] },
    { id: 'square', title: 'The error for numbers', tex: t`L = \frac{1}{2T} \sum_{t=1}^{T} \left( z_t - \frac{y_t - \bar y}{s_y} \right)^2`, say: 'Half the mean squared error, on a scale where the values have mean 0 and spread 1.', signs: [['L', 'the loss'], ['z_t', 'output at step t'], [t`\bar y, s_y`, 'mean and spread of the values']] },
    { id: 'back', title: 'What is left after k steps back', tex: t`g_k = \frac{\lVert \delta_{T-k} \rVert}{\lVert \delta_T \rVert}, \qquad \delta_t = \left( \frac{\partial L}{\partial h_t} \right)^{\!\top}`, say: 'Measured on the trained weights, with an error at the last step only. Before the training 40 steps leave about 10⁻⁸ of the gradient, afterwards about 2 % (the middle one of 8 runs).', signs: [['g_k', 'length of the gradient k steps back, as a share of the length at the end'], [t`\delta_t`, 'slope of the loss for the state at step t'], ['k', 'steps back']] },
    { id: 'jacobian', title: 'One step back', tex: t`\delta_{t-1} = u_t \odot \delta_t + U_u\, d^u_t + U_r\, d^r_t + U_n \left( r_t \odot d^n_t \right)`, say: 'The first term has no matrix and no bend in it. With u near 1 and quiet gates the gradient goes back as it came.', signs: [[t`d^u_t, d^r_t, d^n_t`, 'errors at the sums of the two gates and of the new value, see the derivation']] },
    { id: 'clip', title: 'Shorten a long gradient', tex: t`g \leftarrow g \cdot \min\!\left( 1, \frac{c}{\lVert g \rVert} \right)`, say: 'The length is cut to the limit and the direction stays as it is.', signs: [['g', 'gradient of the passage, for all weights'], [t`\lVert g \rVert`, 'its length'], ['c', 'longest gradient that is allowed']] },
    { id: 'step', title: 'The step of SGD', tex: t`\theta \leftarrow \theta - \eta\, g`, say: 'Every weight moves against its slope.', signs: [[t`\theta`, 'all weights in one list'], [t`\eta`, 'learning rate']] },
    { id: 'adam', title: 'The step of Adam', tex: t`\begin{aligned} m &\leftarrow 0.9\, m + 0.1\, g, \qquad s \leftarrow 0.999\, s + 0.001\, g^2 \\ \theta &\leftarrow \theta - \eta\, \frac{m / (1 - 0.9^k)}{\sqrt{s / (1 - 0.999^k)} + 10^{-8}} \end{aligned}`, say: 'The mean slope over its usual size. Each weight moves by about the learning rate, whether its slopes are large or small.', signs: [['m, s', 'faded means of the slopes and of their squares'], ['k', 'number of the update'], [t`\eta`, 'learning rate']] },
  ],
  derive: [
    { tex: t`\begin{aligned} a^r_t &= x_t W_r + h_{t-1} U_r + b_r, & a^u_t &= x_t W_u + h_{t-1} U_u + b_u \\ q_t &= h_{t-1} U_n + b_n', & a^n_t &= x_t W_n + b_n + r_t \odot q_t \end{aligned}`, say: 'Give names to the sums in front of the bends. The state before the step stands in four places: in the three sums and directly in the mean.' },
    { tex: t`\sigma'(a) = \sigma(a)(1 - \sigma(a)), \qquad \tanh'(a) = 1 - \tanh^2(a)`, say: 'The slopes of the two bends, written with their own results. Nothing new has to be worked out on the way back.' },
    { tex: t`\frac{\partial h_t}{\partial u_t} = h_{t-1} - \tilde h_t, \qquad \frac{\partial h_t}{\partial \tilde h_t} = 1 - u_t, \qquad \left. \frac{\partial h_t}{\partial h_{t-1}} \right|_{\text{direct}} = u_t`, say: 'The mean of old and new, unit by unit. If both are equal the update gate has no slope, because it then makes no difference.' },
    { tex: t`d^n_t := \frac{\partial L}{\partial a^n_t} = \delta_t \odot (1 - u_t) \odot (1 - \tilde h_t^2)`, say: 'The error at the sum of the new value. A unit that keeps its state, with u near 1, lets hardly any error in here.' },
    { tex: t`d^u_t := \frac{\partial L}{\partial a^u_t} = \delta_t \odot (h_{t-1} - \tilde h_t) \odot u_t \odot (1 - u_t)`, say: 'The error at the update gate. It says: would the loss fall if this unit held on a little longer?' },
    { tex: t`d^r_t := \frac{\partial L}{\partial a^r_t} = d^n_t \odot q_t \odot r_t \odot (1 - r_t)`, say: 'The reset gate touches the loss only through the new value, so its error is made from the one above.' },
    { tex: t`\begin{aligned} \frac{\partial L}{\partial W_\bullet} &= \sum_t x_t^{\top} d^\bullet_t, & \frac{\partial L}{\partial b_\bullet} &= \sum_t d^\bullet_t \quad (\bullet = r, u, n) \\ \frac{\partial L}{\partial U_r} &= \sum_t h_{t-1}^{\top} d^r_t, & \frac{\partial L}{\partial U_u} &= \sum_t h_{t-1}^{\top} d^u_t \\ \frac{\partial L}{\partial U_n} &= \sum_t h_{t-1}^{\top} (r_t \odot d^n_t), & \frac{\partial L}{\partial b_n'} &= \sum_t r_t \odot d^n_t \end{aligned}`, say: 'The slope of every weight: what went in, times the error at the sum, added up over all steps because the same weights were used in each. All d are rows here.' },
    { tex: t`\delta_{t-1} = V e_{t-1} + u_t \odot \delta_t + U_r d^r_t + U_u d^u_t + U_n (r_t \odot d^n_t)`, say: 'Four roads lead back to the state before, and its own answer adds the first term, with e the error of that answer. Here all errors are columns. This rule runs from the last step to the first.' },
    { tex: t`\frac{\partial h_t}{\partial h_{t-k}} = \prod_{s=t-k+1}^{t} \mathrm{diag}(u_s) + (\text{products in which a matrix } U \text{ occurs})`, say: 'Multiply the steps out. One road goes through the gates alone. In the plain cell this road does not exist.' },
    { tex: t`\prod_{s} u_s = e^{-\sum_s \ln(1 / u_s)}, \qquad 0.5^{40} \approx 9 \cdot 10^{-13}, \quad 0.99^{40} \approx 0.67`, say: 'The gate at one half forgets, the gate at 0.99 remembers. The net can choose, and it can choose again at every step.' },
  ],
  flow: {
    tex: t`\tau_t \frac{dh}{dt} = -h + \tilde h(x, h), \qquad h_t = e^{-\Delta t / \tau_t}\, h_{t-1} + \left( 1 - e^{-\Delta t / \tau_t} \right) \tilde h_t \;\Longrightarrow\; u_t = e^{-\Delta t / \tau_t}, \quad \tau_t = -\frac{\Delta t}{\ln u_t}`,
    say: 'The state leaks towards the proposal, and each unit does so at its own speed. Hold the proposal and the speed fixed during one step and the equation can be solved exactly: the result is the formula of the GRU, letter by letter. With one Euler step in place of the exact solution the gate would be u = 1 − Δt/τ, which is nearly the same for slow units. So the update gate is a time constant that the net sets itself, at every step. Measured on the marks: before the training the slowest unit has a time constant of about 1.8 steps. After it 2 to 4 of the 16 units hold on for more than 20 quiet steps, the slowest of them for many thousands, and the other units stay quick. The arrows show where one step moves the state when a quiet step follows. Where they are short, the cell remembers.',
    signs: [[t`\tau_t`, 'time constant of a unit at step t: after this time 37 % of the old value are left'], [t`\Delta t`, 'the time of one step'], [t`\tilde h`, 'the proposal, where the state is pulled to'], ['u_t', 'update gate']],
    view: 'flow',
  },
  ways: {
    adam: { say: 'Each weight gets a step length of its own. All 16 runs with other first weights learned the marks, with a limit of 0.3, of 1, and with a limit so high that it never counted.', good: 'The surest way: 100 updates were enough in all of 12 runs.', bad: 'Keeps two more numbers for each weight.' },
    clipped: { say: 'The plain rule, with the limit. It needs a large rate and patience here: at a rate of 3, 2 of 4 runs learned the marks in 600 updates, and all 6 runs in 2,000.', good: 'One number to choose, no memory of earlier slopes.', bad: 'At a rate of 1 or below nothing was learned in 600 updates.' },
    free: { say: 'The same without the limit. At a rate of 1 all 8 runs on the wave went well, where half of the plain nets blew up. At 3 all 8 blew up within 6 updates.', good: 'Shows that gates tame the gradient, up to a point.', bad: 'The point comes without a warning.' },
  },
  cost: { train: t`O(3\, K\, B\, T\, m (m + d))`, predict: 'O(3\\, m (m + d))', memory: 'O(4\\, B\\,T\\,m)', say: 'K updates with B passages of T steps, m units and d inputs. Three sums for each unit where the plain cell has one. Measured here: twice the time of the plain cell and three quarters of that of the LSTM.' },
  good: [
    'Learns what lies many steps back, and does so from nearly every start.',
    'A quarter fewer weights than an LSTM with as many units, and one state to look after.',
    'The gates can be read: they show when a unit holds and when it writes.',
  ],
  bad: [
    'Three times the weights of a plain cell. On short sequences with little data that is a burden.',
    'What it shows it also keeps: the state is memory and answer in one. The LSTM can hold something back.',
    'It still reads one step after the other, which is slow on long texts.',
  ],
  mistakes: [
    'Mixing up the two directions of the update gate. In other papers, such as the one of Chung and others, 1 means “take the new value”.',
    'Copying weights from another library without looking where the reset gate stands. Before or after the product with U gives two different nets.',
    'Thinking that gates end every trouble with gradients. They can still explode, so keep the limit.',
    'Handing the state on from one sequence to another that has nothing to do with it. Begin each of them with an empty state.',
    'Comparing two cells by one run each. Take several seeds, the plain cell shows why.',
    'Judging a forecast without looking at the simplest one. On the wave, repeating the last value has an error of 0.35, this net 0.24.',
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
sigmoid = lambda a: 1 / (1 + np.exp(-a))
# The three sums stand side by side: reset, update, new
W, U, b, bh, V, c = theta = [start(1, 3 * m), start(m, 3 * m), np.zeros(3 * m), np.zeros(3 * m), start(m, 1), np.zeros(1)]
mean, square = [np.zeros_like(p) for p in theta], [np.zeros_like(p) for p in theta]
R, K, N = slice(0, m), slice(m, 2 * m), slice(2 * m, 3 * m)

def step(row, h):
    p, q = row @ W + b, h @ U + bh
    r, u = sigmoid(p[R] + q[R]), sigmoid(p[K] + q[K])
    new = np.tanh(p[N] + r * q[N])
    return u * h + (1 - u) * new, r, u, new, q[N]

h, at = np.zeros(m), 0
for k in range(1, 601):
    if at >= len(x):
        h, at = np.zeros(m), 0
    rows, want = x[at:at + T], goal[at:at + T]
    states, seen = [h], []
    for row in rows:
        after, *gates = step(row, states[-1])
        states.append(after)
        seen.append(gates)
    states = np.array(states)
    error = ((states[1:] @ V + c)[:, 0] - want) / len(rows)

    dW, dU, db, dbh, back = np.zeros_like(W), np.zeros_like(U), np.zeros(3 * m), np.zeros(3 * m), np.zeros(m)
    for i in reversed(range(len(rows))):
        old, (r, u, new, q) = states[i], seen[i]
        delta = V[:, 0] * error[i] + back
        dn = delta * (1 - u) * (1 - new ** 2)     # the new value
        du = delta * (old - new) * u * (1 - u)    # the update gate
        dr = dn * q * r * (1 - r)                 # the reset gate
        into_x, into_h = np.concatenate([dr, du, dn]), np.concatenate([dr, du, r * dn])
        dW += np.outer(rows[i], into_x)
        db += into_x
        dU += np.outer(old, into_h)
        dbh += into_h
        back = u * delta + U @ into_h             # the open road, and the three sums
    grad = [dW, dU, db, dbh, states[1:].T @ error[:, None], np.array([error.sum()])]

    length = np.sqrt(sum((g ** 2).sum() for g in grad))
    for p, g, a, s in zip(theta, grad, mean, square):
        g = g * min(1, limit / length)
        a += 0.1 * (g - a)
        s += 0.001 * (g * g - s)
        p -= rate * a / (1 - 0.9 ** k) / (np.sqrt(s / (1 - 0.999 ** k)) + 1e-8)
    h, at = states[-1], at + T

h, guess = np.zeros(m), []
for row in x:
    h = step(row, h)[0]
    guess.append(y.mean() + y.std() * (h @ V + c)[0])
answer = np.sqrt(np.mean((np.array(guess) - y) ** 2))
print('error:', answer.round(3))`,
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
cell, out = nn.GRU(1, 16), nn.Linear(16, 1)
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
    views: ['graph', 'matrix:gates', 'series:back', 'series:gates', 'matrix:state', 'tokens', 'series:answer', 'flow', 'series:race', 'values'],
    names: { values: { loss: 'Loss of the last passages', slope: 'Length of the gradient', right: 'Right answers' } },
  },
  large: { server: 'sonnets' },
  related: ['lstm', 'recurrent-network', 'neural-ode', 'attention', 'exponential-smoothing', 'neural-network'],
  sources: [
    { title: 'K. Cho and others: Learning phrase representations using RNN encoder-decoder for statistical machine translation (2014)', url: 'https://arxiv.org/abs/1406.1078' },
    { title: 'J. Chung, C. Gulcehre, K. Cho, Y. Bengio: Empirical evaluation of gated recurrent neural networks on sequence modeling (2014)', url: 'https://arxiv.org/abs/1412.3555' },
    { title: 'C. Tallec, Y. Ollivier: Can recurrent neural networks warp time? (2018)', url: 'https://arxiv.org/abs/1804.11188' },
    { title: 'R. Jozefowicz, W. Zaremba, I. Sutskever: An empirical exploration of recurrent network architectures (2015)', url: 'https://proceedings.mlr.press/v37/jozefowicz15.html' },
    { title: 'PyTorch: torch.nn.GRU', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.GRU.html' },
  ],
};
