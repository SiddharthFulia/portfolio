const t = String.raw;

export default {
  slug: 'lstm',
  title: 'LSTM',
  also: ['Long short-term memory'],
  family: 'neural',
  level: 3,
  about: 'A recurrent cell with a store of its own. Three gates decide what is kept, what is added and what is shown.',
  idea: [
    'The trouble with a plain recurrent net is that its memory goes through a matrix and a bend at every step. The LSTM gives each unit a second number, the cell. From step to step the cell is only multiplied by a gate and added to. Nothing bends it, and no matrix mixes it.',
    'Three gates between 0 and 1 stand around it. The forget gate says how much of the cell stays. The input gate says how much of a new value is added. The output gate says how much of the cell the rest of the net may see.',
    'So a unit can hold something for a long time without showing it, and bring it out when it is asked for. That is what the marks on the first set need: take in the colour, sit still for up to 40 steps, answer.',
    'On the way back the gradient of the cell is multiplied by the forget gates and by nothing else, as long as the other roads are quiet. Near 1 they let it through almost whole.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All weights are random, the cell and the state are empty. The fixed number of the forget gate begins at 1, so each cell keeps about 73 % of itself per step before anything is learned.', eq: ['forget', 'cell'] },
    { id: 'forget', title: 'Forget gate', say: 'How much of the cell stays? One number for each unit, worked out from the input and the state. The name is turned around: 1 means keep everything.', eq: ['forget'] },
    { id: 'write', title: 'Write into the cell', say: 'The input gate weighs a new value between −1 and 1 and adds it to what was kept. Because it is a sum, the cell can also count: it may grow far beyond 1.', eq: ['cell', 'input'] },
    { id: 'output', title: 'Show a part', say: 'The cell is bent into the range from −1 to 1, and the output gate decides how much of it becomes the state. Only the state is seen by the answer and by the gates of the next step.', eq: ['output'] },
    { id: 'loss', title: 'Compare the answer', say: 'The answer at the last step of the stretch meets the truth, and one number says how wrong it was.', eq: ['loss', 'square'] },
    { id: 'back', title: 'Walk back', say: 'The error walks back on two roads, through the state and through the cell. The picture shows the length of both together, as a share of the length at the end.', eq: ['back', 'jacobian'] },
    { id: 'step', title: 'Change the weights', say: 'All steps of the passage give slopes for the same weights. They are added up, a sum that is too long is shortened, and the weights move.', eq: ['clip', 'step', 'adam'] },
    { id: 'alone', title: 'On its own', say: 'No more updates. Marks from 1 to 40 steps back are asked for, or the net writes on with its own answers as input.', eq: ['output'] },
    { id: 'done', title: 'Done', say: 'The picture of the forget gate now has bright rows: units that keep their cell through all quiet steps.', eq: ['loss', 'square'] },
  ],
  math: [
    { id: 'forget', title: 'The forget gate', tex: t`f_t = \sigma\!\left( x_t W_f + h_{t-1} U_f + b_f \right), \qquad \sigma(a) = \frac{1}{1 + e^{-a}}`, say: 'With b at 1 and small weights the gate starts near σ(1) = 0.73. The first LSTM of 1997 had no such gate. It was added in 1999.', signs: [['f_t', 'forget gate at step t: the share of the cell that stays'], ['x_t', 'input of step t as a row of numbers'], ['h_{t-1}', 'state one step before'], ['W_f, U_f, b_f', 'weights of this gate'], [t`\sigma`, 'sigmoid, brings any sum between 0 and 1']] },
    { id: 'input', title: 'Input gate and new value', tex: t`i_t = \sigma\!\left( x_t W_i + h_{t-1} U_i + b_i \right), \qquad \tilde c_t = \tanh\!\left( x_t W_c + h_{t-1} U_c + b_c \right)`, say: 'What could be written, and how much of it is written, are two questions with weights of their own.', signs: [['i_t', 'input gate: the share of the new value that is added'], [t`\tilde c_t`, 'new value between −1 and 1']] },
    { id: 'cell', title: 'The cell', tex: t`c_t = f_t \odot c_{t-1} + i_t \odot \tilde c_t`, say: 'The heart of the model. The two gates do not have to add up to 1, unlike in the GRU, so a unit can keep everything and add to it as well.', signs: [['c_t', 'cell after step t'], ['c_{t-1}', 'cell before it'], ['f_t', 'forget gate'], ['i_t', 'input gate'], [t`\tilde c_t`, 'new value'], [t`\odot`, 'product number by number']] },
    { id: 'output', title: 'The state', tex: t`o_t = \sigma\!\left( x_t W_o + h_{t-1} U_o + b_o \right), \qquad h_t = o_t \odot \tanh(c_t)`, say: 'A closed output gate hides the cell. It goes on holding its value all the same.', signs: [['o_t', 'output gate: the share that is shown'], ['h_t', 'state: what the answer and the next step see'], ['c_t', 'cell']] },
    { id: 'loss', title: 'The error for classes', tex: t`z_t = h_t V + c_0, \qquad L = -\frac{1}{T} \sum_{t=1}^{T} \log \frac{e^{z_{t, y_t}}}{\sum_j e^{z_{t,j}}}`, say: 'Softmax turns the outputs into shares. The loss is small when the right class gets most of them.', signs: [['L', 'the loss'], ['V, c_0', 'weights and fixed numbers of the answer'], ['y_t', 'right class at step t'], ['T', 'steps in a passage']] },
    { id: 'square', title: 'The error for numbers', tex: t`L = \frac{1}{2T} \sum_{t=1}^{T} \left( z_t - \frac{y_t - \bar y}{s_y} \right)^2`, say: 'The mean of the squared errors, halved, with the values brought to mean 0 and spread 1.', signs: [['L', 'the loss'], ['z_t', 'output at step t'], [t`\bar y, s_y`, 'mean and spread of the values']] },
    { id: 'back', title: 'What is left after k steps back', tex: t`g_k = \sqrt{ \frac{ \lVert \partial L / \partial h_{T-k} \rVert^2 + \lVert \partial L / \partial c_{T-k} \rVert^2 }{ \lVert \partial L / \partial h_T \rVert^2 + \lVert \partial L / \partial c_T \rVert^2 } }`, say: 'Only the last step has an error here. Before the training 40 steps back leave about 0.06 % of the gradient, after it about 1 % (the middle one of 24 runs).', signs: [['g_k', 'length of the gradient k steps back, as a share of the length at the end'], ['k', 'steps back']] },
    { id: 'jacobian', title: 'The open road', tex: t`\frac{\partial c_t}{\partial c_{t-1}} = \mathrm{diag}(f_t) + (\text{roads through } h_{t-1}), \qquad \prod_{s=t-k+1}^{t} f_s`, say: 'From cell to cell there is a road with a single factor, the forget gate. The product of the gates says what is left after k steps on it.', signs: [[t`\mathrm{diag}(f_t)`, 'each unit has its own factor and does not mix with the others']] },
    { id: 'clip', title: 'Shorten a long gradient', tex: t`g \leftarrow g \cdot \min\!\left( 1, \frac{c}{\lVert g \rVert} \right)`, say: 'The roads through the states can still explode. The limit keeps one wild passage from ruining the weights.', signs: [['g', 'gradient of the passage, for all weights'], [t`\lVert g \rVert`, 'its length'], ['c', 'longest gradient that is allowed']] },
    { id: 'step', title: 'The step of SGD', tex: t`\theta \leftarrow \theta - \eta\, g`, say: 'Each weight moves against its slope, as far as the slope is steep.', signs: [[t`\theta`, 'all weights in one list'], [t`\eta`, 'learning rate']] },
    { id: 'adam', title: 'The step of Adam', tex: t`\begin{aligned} m &\leftarrow 0.9\, m + 0.1\, g, \qquad s \leftarrow 0.999\, s + 0.001\, g^2 \\ \theta &\leftarrow \theta - \eta\, \frac{m / (1 - 0.9^k)}{\sqrt{s / (1 - 0.999^k)} + 10^{-8}} \end{aligned}`, say: 'The mean slope is divided by its usual size, so weights with faint slopes move too.', signs: [['m, s', 'faded means of the slopes and of their squares'], ['k', 'number of the update'], [t`\eta`, 'learning rate']] },
  ],
  derive: [
    { tex: t`\left( a^i_t,\; a^f_t,\; a^c_t,\; a^o_t \right) = x_t W + h_{t-1} U + b, \qquad W = (W_i, W_f, W_c, W_o), \;\; U = (U_i, U_f, U_c, U_o)`, say: 'Four sums for each unit. Put side by side they are one product with one wide matrix, and that is how the program does it.' },
    { tex: t`\alpha_t := \left( \frac{\partial L}{\partial h_t} \right)^{\!\top}, \qquad \gamma_t := \left( \frac{\partial L}{\partial c_t} \right)^{\!\top}`, say: 'Two numbers go from step to step, so there are two errors to hand back: one at the state and one at the cell.' },
    { tex: t`\frac{\partial h_t}{\partial c_t} = o_t \odot \left( 1 - \tanh^2 c_t \right) \;\Longrightarrow\; \gamma_t = f_{t+1} \odot \gamma_{t+1} + \alpha_t \odot o_t \odot \left( 1 - \tanh^2 c_t \right)`, say: 'The cell touches the loss through the next cell and through its own state. The first road is the gate alone: no matrix, no bend.' },
    { tex: t`d^o_t := \frac{\partial L}{\partial a^o_t} = \alpha_t \odot \tanh(c_t) \odot o_t \odot (1 - o_t)`, say: 'The error at the sum of the output gate. An empty cell gives it no slope: there is nothing to show or to hide.' },
    { tex: t`d^f_t := \frac{\partial L}{\partial a^f_t} = \gamma_t \odot c_{t-1} \odot f_t \odot (1 - f_t)`, say: 'The forget gate is judged by what was in the cell. Would the loss be smaller if more of it had stayed?' },
    { tex: t`d^i_t := \frac{\partial L}{\partial a^i_t} = \gamma_t \odot \tilde c_t \odot i_t \odot (1 - i_t), \qquad d^c_t := \frac{\partial L}{\partial a^c_t} = \gamma_t \odot i_t \odot \left( 1 - \tilde c_t^2 \right)`, say: 'The input gate and the new value are two factors of one product, so each has the other one in its slope.' },
    { tex: t`\frac{\partial L}{\partial W_\bullet} = \sum_{t=1}^{T} x_t^{\top} d^\bullet_t, \quad \frac{\partial L}{\partial U_\bullet} = \sum_{t=1}^{T} h_{t-1}^{\top} d^\bullet_t, \quad \frac{\partial L}{\partial b_\bullet} = \sum_{t=1}^{T} d^\bullet_t \qquad (\bullet = i, f, c, o)`, say: 'The slopes of all weights: what went in, times the error at the sum. The steps are added up, because the same weights worked in each of them. All d are rows here.' },
    { tex: t`\alpha_{t-1} = V e_{t-1} + U_i d^i_t + U_f d^f_t + U_c d^c_t + U_o d^o_t, \qquad \alpha_T = V e_T`, say: 'The state before touched its own answer, whose error is e, and all four sums. Here the errors are columns. Together with the rule for the cell this is the whole way back.' },
    { tex: t`\frac{\partial c_t}{\partial c_{t-k}} = \prod_{s=t-k+1}^{t} \mathrm{diag}(f_s) + \left( \text{roads through the states} \right)`, say: 'The product along the cell. In the plain cell each factor is U times a slope of tanh. Here it is a number that the net can push towards 1 whenever that helps.' },
    { tex: t`f_s = 1 - \varepsilon: \quad \prod_{s=1}^{k} f_s = (1 - \varepsilon)^k \approx e^{-k \varepsilon}, \qquad 0.73^{40} \approx 3.4 \cdot 10^{-6}, \quad 0.99^{40} \approx 0.67`, say: 'The first gates, at 0.73, would leave next to nothing over 40 steps. Measured before the training it is about 6 · 10⁻⁴, because some units start a little higher and because the roads through the states carry something too.' },
  ],
  flow: {
    tex: t`\tau_t \frac{dc}{dt} = -c + \kappa_t, \qquad c_t = e^{-\Delta t / \tau_t}\, c_{t-1} + \left( 1 - e^{-\Delta t / \tau_t} \right) \kappa_t \;\Longrightarrow\; f_t = e^{-\Delta t / \tau_t}, \quad \tau_t = -\frac{\Delta t}{\ln f_t}, \quad \kappa_t = \frac{i_t \odot \tilde c_t}{1 - f_t}`,
    say: 'The cell is a leaking store with an inflow. Keep the inflow and the leak fixed during one step, solve the equation exactly, and the formula of the cell comes out. So the forget gate is a time constant that is learned, and that may be different at every step. At f = 1 the leak is shut: the equation is then dc/dt = i · c̃ / Δt, a pure sum, and the store is a counter. Measured on the marks: before the training the slowest unit has a time constant of about 4 steps. After it 6 to 14 of the 16 units hold on for more than 20 quiet steps. Still it is a store with a leak: when 2,000 quiet steps followed a mark, 7 of 22 trained nets had forgotten the colour. The arrows show where one quiet step moves state and cell together, on the plane in which they spread most.',
    signs: [[t`\tau_t`, 'time constant of a unit at step t'], [t`\kappa_t`, 'the value the cell would settle at if the step went on for ever'], [t`\Delta t`, 'the time of one step'], ['f_t', 'forget gate']],
    view: 'flow',
  },
  ways: {
    adam: { say: 'Each weight gets its own step length. With a limit of 1, 43 of 48 runs with other first weights learned the marks. With a limit of 100, which is as good as none, it was 41.', good: 'Gets there from nearly every start.', bad: 'Needs more updates than the GRU: after 500 of them 10 of 48 runs had not learned the marks.' },
    clipped: { say: 'The plain rule with long gradients shortened. At a rate of 3 and with 2,000 updates, 20 of 24 runs learned the marks.', good: 'On the wave it does as well as Adam, at a rate of 0.3.', bad: 'On the marks nothing was learned in 600 updates at a rate of 1.' },
    free: { say: 'The same without the limit. On the wave at a rate of 1 no run blew up, the greatest gradient was 1.1. At 3 all 24 did, within 9 updates.', good: 'As good as with a limit while the rate is small.', bad: 'Gates do not save a rate that is too large: the gradient reached more than 10,000.' },
  },
  cost: { train: t`O(4\, K\, B\, T\, m (m + d))`, predict: 'O(4\\, m (m + d))', memory: 'O(5\\, B\\,T\\,m)', say: 'K updates, B passages of T steps, m units, d inputs. Four sums for each unit, so four times the weights of a plain cell. Measured here it took about three times as long as that, and a third longer than the GRU.' },
  good: [
    'Holds on to things over many steps, and can hide them until they are needed.',
    'Can count, because the cell adds up without a bend.',
    'Well tried for more than twenty years, from handwriting to speech.',
  ],
  bad: [
    'The most weights of the three cells, and the slowest.',
    'On the marks the smaller GRU learned faster and surer.',
    'The cell can grow without a limit. On the marks it went beyond 10 in all of 22 trained nets, and there tanh is flat and learns nothing new.',
  ],
  mistakes: [
    'Reading “forget gate at 1” as “forgets everything”. It is the other way around.',
    'Counting on a memory without end. The cell leaks a little at each step, and what was never asked for so late was never learned.',
    'Carrying only the state to the next passage and losing the cell. Both belong together.',
    'Making the passages too short. With 5 steps in a passage 18 of 48 runs learned the marks, with 40 it was 43.',
    'Shuffling the rows, or testing on rows from the middle of the sequence. Hold back the end of it.',
    'Hoping that a good first number for the forget gate does the work. With 3, 1 and −2 the marks were learned in 40, 43 and 42 of 48 runs, which is no clear difference.',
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
# Four sums side by side: input, forget, new, output. The forget gate starts with a bias of 1
W, U, V, c0 = start(1, 4 * m), start(m, 4 * m), start(m, 1), np.zeros(1)
b = np.repeat([0.0, 1.0, 0.0, 0.0], m)
theta = [W, U, b, V, c0]
mean, square = [np.zeros_like(p) for p in theta], [np.zeros_like(p) for p in theta]

def step(row, h, c):
    i, f, new, o = np.split(row @ W + h @ U + b, 4)
    i, f, new, o = sigmoid(i), sigmoid(f), np.tanh(new), sigmoid(o)
    after = f * c + i * new
    return o * np.tanh(after), after, (i, f, new, o)

h, c, at = np.zeros(m), np.zeros(m), 0
for k in range(1, 601):
    if at >= len(x):
        h, c, at = np.zeros(m), np.zeros(m), 0
    rows, want = x[at:at + T], goal[at:at + T]
    states, cells, gates = [h], [c], []
    for row in rows:
        h, c, seen = step(row, h, c)
        states.append(h)
        cells.append(c)
        gates.append(seen)
    states = np.array(states)
    error = ((states[1:] @ V + c0)[:, 0] - want) / len(rows)

    dW, dU, db, back, dc = np.zeros_like(W), np.zeros_like(U), np.zeros(4 * m), np.zeros(m), np.zeros(m)
    for s in reversed(range(len(rows))):
        i, f, new, o = gates[s]
        shown = np.tanh(cells[s + 1])
        dh = V[:, 0] * error[s] + back            # the state: its answer, and the next step
        dc = dc + dh * o * (1 - shown ** 2)       # the cell: the next cell, and its state
        d = np.concatenate([dc * new * i * (1 - i), dc * cells[s] * f * (1 - f), dc * i * (1 - new ** 2), dh * shown * o * (1 - o)])
        dW += np.outer(rows[s], d)
        dU += np.outer(states[s], d)
        db += d
        back = U @ d                              # one step back through the four sums
        dc = dc * f                               # one step back along the cell: the gate alone
    grad = [dW, dU, db, states[1:].T @ error[:, None], np.array([error.sum()])]

    length = np.sqrt(sum((g ** 2).sum() for g in grad))
    for p, g, a, q in zip(theta, grad, mean, square):
        g = g * min(1, limit / length)
        a += 0.1 * (g - a)
        q += 0.001 * (g * g - q)
        p -= rate * a / (1 - 0.9 ** k) / (np.sqrt(q / (1 - 0.999 ** k)) + 1e-8)
    at += T

h, c, guess = np.zeros(m), np.zeros(m), []
for row in x:
    h, c, _ = step(row, h, c)
    guess.append(y.mean() + y.std() * (h @ V + c0)[0])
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
cell, out = nn.LSTM(1, 16), nn.Linear(16, 1)
with torch.no_grad():
    cell.bias_ih_l0[16:32] = 1.0                  # the forget gate, second of the four parts
    cell.bias_hh_l0[16:32] = 0.0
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
    state, at = tuple(s.detach() for s in state), at + 40      # state and cell go on, the gradient does not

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
    names: { values: { loss: 'Loss of the last passages', slope: 'Gradient', right: 'Right answers' } },
  },
  large: { server: 'sonnets' },
  related: ['gru', 'recurrent-network', 'attention', 'transformer', 'neural-ode', 'residual-network'],
  sources: [
    { title: 'S. Hochreiter, J. Schmidhuber: Long short-term memory (1997)', url: 'https://doi.org/10.1162/neco.1997.9.8.1735' },
    { title: 'F. Gers, J. Schmidhuber, F. Cummins: Learning to forget: continual prediction with LSTM (1999, journal 2000)', url: 'https://doi.org/10.1162/089976600300015015' },
    { title: 'K. Greff and others: LSTM: a search space odyssey (2015)', url: 'https://arxiv.org/abs/1503.04069' },
    { title: 'C. Tallec, Y. Ollivier: Can recurrent neural networks warp time? (2018)', url: 'https://arxiv.org/abs/1804.11188' },
    { title: 'PyTorch: torch.nn.LSTM', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.LSTM.html' },
  ],
};
