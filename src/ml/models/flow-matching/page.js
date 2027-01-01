const t = String.raw;

export default {
  slug: 'flow-matching',
  title: 'Flow matching',
  also: ['Conditional flow matching', 'Rectified flow', 'Continuous normalising flow'],
  family: 'making',
  level: 3,
  about: 'Draws straight lines from noise to data and learns the mean velocity along them, so that few steps are enough.',
  idea: [
    'Imagine a cloud of random points that should drift until it has the shape of your data. All that is missing is a wind: at every place and every moment, which way and how fast?',
    'Flow matching builds this wind from something very plain. Give each row of the data a random starting point and join the two by a straight line. A point that travels the line in one unit of time has a constant velocity, and we know it: end minus start.',
    'Many lines pass near the same place, and they disagree. A net that is trained to guess the velocity of a single line can only learn their mean. This mean is exactly the wind that carries the whole cloud from noise to data.',
    'To make new rows, drop a random point into the wind and let it go. The straighter the paths, the longer the steps may be, and the fewer questions the net has to answer.',
  ],
  phases: [
    { id: 'slide', title: 'Straight lines', say: 'Here time runs backwards, from the rows (t = 1) to their noise (t = 0). Each point keeps to its own line. The arrows show the mean velocity of all lines at a place.', eq: ['line', 'marginal', 'pairs'] },
    { id: 'guess', title: 'One line from near', say: 'One point half way is marked, with the two ends of its line, and the end that the net expects. The net does not know which line it is on, so it names a place between all possible ends.', eq: ['loss', 'marginal'], ways: ['straight', 'paired', 'again'] },
    { id: 'learn', title: 'Learn the velocity', say: 'Each step takes a batch of lines and one point on each. No path has to be solved while learning, that is what makes it cheap. The plane shows what five steps would make at this moment.', eq: ['loss', 'gradient', 'step'], ways: ['straight', 'paired', 'again'] },
    { id: 'again', title: 'New partners', say: 'The net has learned a first wind. 1,024 noises are carried along it, and each is now the partner of the row where it arrived. Lines between these partners hardly cross, and the second half of the training learns them.', eq: ['again'], ways: ['again'] },
    { id: 'flow', title: 'Noise flows into rows', say: 'A new cloud follows the wind from t = 0 to t = 1. Within a step every point goes straight on, at the end of it the net is asked again. Speeds are told in deviations of a column per unit of time.', eq: ['ode', 'euler', 'heun', 'rk4', 'rows'] },
    { id: 'done', title: 'New rows', say: 'The new cloud is compared with the data, in columns brought to deviation 1. The bars show the result when the net may be asked only once, twice, and so on.', eq: ['energy'] },
  ],
  math: [
    { id: 'line', title: 'A straight line', tex: t`x_t = (1 - t)\, \varepsilon + t\, z, \qquad \frac{dx_t}{dt} = z - \varepsilon`, say: 'At time 0 the point is pure noise, at time 1 it is the row. In between it moves with one fixed velocity.', signs: [['x_t', 'the point at time t'], [t`\varepsilon`, 'noise from the bell curve, the start of the line'], ['z', 'a row, brought to mean 0 and deviation 1, the end of the line'], ['t', 'time, from 0 (noise) to 1 (data)']] },
    { id: 'marginal', title: 'The mean of all lines', tex: t`v(x, t) = \mathbb E[\, z - \varepsilon \mid x_t = x \,]`, say: 'All lines that pass through x at time t, each counted by how likely it is. This is the wind.', signs: [['v', 'the velocity field, one arrow for each place and time'], [t`\mathbb E[\,\cdot \mid x_t = x]`, 'mean over all lines through x']] },
    { id: 'pairs', title: 'Near partners', tex: t`\pi^* = \arg\min_{\pi} \sum_{i=1}^{m} \big\lVert z_i - \varepsilon_{\pi(i)} \big\rVert^2`, say: 'In the second way the noises of a batch are dealt out anew, so that all lines together are as short as possible. The Hungarian method finds the best deal in teams of 64.', signs: [[t`\pi`, 'who gets whom: row i gets the noise number π(i)'], ['m', 'rows in a batch']] },
    { id: 'loss', title: 'What is made small', tex: t`L(\theta) = \frac{1}{m d} \sum_{i=1}^{m} \big\lVert\, v_\theta(x_i, t_i) - (z_i - \varepsilon_i) \,\big\rVert^2`, say: 'The mean squared miss of the velocity of single lines. It never comes near 0 where lines cross: one arrow cannot agree with all of them.', signs: [['L', 'mean squared miss'], [t`v_\theta`, 'the net: it gets a point and the time'], ['d', 'columns'], [t`\theta`, 'all weights of the net']] },
    { id: 'gradient', title: 'The slope for the weights', tex: t`\frac{\partial L}{\partial \theta_k} = \frac{2}{m d} \sum_{i=1}^{m} \big( v_\theta(x_i, t_i) - (z_i - \varepsilon_i) \big)^{\!\top} \frac{\partial v_\theta(x_i, t_i)}{\partial \theta_k}`, say: 'A plain regression. No equation has to be solved to get this slope.', signs: [[t`\theta_k`, 'one weight']] },
    { id: 'step', title: 'The step of Adam', tex: t`\theta \leftarrow \theta - \eta\, \frac{\hat m}{\sqrt{\hat s} + \delta}`, say: 'The mean slope of each weight, divided by its usual size, times the learning rate.', signs: [[t`\eta`, 'learning rate, it falls to zero along a cosine'], [t`\hat m`, 'running mean of the slopes'], [t`\hat s`, 'running mean of their squares'], [t`\delta`, 'a tiny number against division by zero']] },
    { id: 'again', title: 'Partners from the first wind', tex: t`z'_i = \varepsilon_i + \int_0^1 v_\theta(x_t, t)\, dt, \qquad (\varepsilon_i, z_i) \;\to\; (\varepsilon_i, z'_i)`, say: 'The end of each path replaces the random partner. This is called reflow or rectified flow.', signs: [["z'_i", 'the place where noise i arrives'], [t`v_\theta`, 'the field after the first half of the training']] },
    { id: 'ode', title: 'Following the wind', tex: t`\frac{dx}{dt} = v_\theta(x, t), \qquad x(0) = \varepsilon`, say: 'From one starting point there is exactly one path, so chance enters only once, at the beginning.', signs: [['x(0)', 'the start, pure noise']] },
    { id: 'euler', title: 'One look a step (Euler)', tex: t`x_{t+h} = x_t + h\, v_\theta(x_t, t), \qquad h = \tfrac1K`, say: 'Ask for the velocity, go straight on for the time h, ask again.', signs: [['h', 'length of a step in time'], ['K', 'number of steps']] },
    { id: 'heun', title: 'Two looks a step (Heun)', tex: t`\tilde x = x_t + h\, v_\theta(x_t, t), \qquad x_{t+h} = x_t + \tfrac h2 \big( v_\theta(x_t, t) + v_\theta(\tilde x, t + h) \big)`, say: 'Go there on trial, ask at the far end as well, and use the mean of both answers.', signs: [[t`\tilde x`, 'the trial point']] },
    { id: 'rk4', title: 'Four looks a step (Runge-Kutta)', tex: t`x_{t+h} = x_t + \tfrac h6 ( k_1 + 2 k_2 + 2 k_3 + k_4 )`, say: 'One look at the start, two half way and one at the far end, each from the place the last one points to.', signs: [['k_1', 'velocity at the start'], ['k_2, k_3', 'two looks at half the time'], ['k_4', 'velocity at the trial end']] },
    { id: 'rows', title: 'The wind, as a formula', tex: t`v(x, t) = \frac{1}{1 - t} \Big( \sum_{i=1}^{n} w_i\, z_i - x \Big), \qquad w_i \propto \exp\!\Big( \!-\frac{\lVert x - t\, z_i \rVert^2}{2 (1 - t)^2} \Big)`, say: 'For a list of known rows and partners by chance, the mean can be written down. Each row pulls with the weight of how likely the point is on a line to it.', signs: [['w_i', 'weight of row i, all weights add up to 1'], ['n', 'number of rows']] },
    { id: 'energy', title: 'How good the new rows are', tex: t`D = 2\, \mathbb E \lVert a - b \rVert - \mathbb E \lVert a - a' \rVert - \mathbb E \lVert b - b' \rVert`, say: 'The energy distance between new rows a and old rows b. It is 0 only if both clouds have the same distribution.', signs: [['D', 'energy distance'], ["a, a'", 'two new rows'], ["b, b'", 'two old rows']] },
  ],
  derive: [
    { tex: t`\frac{d}{dt}\, \mathbb E[ f(x_t) ] = \mathbb E\big[ \nabla f(x_t)^{\!\top} (z - \varepsilon) \big] = \mathbb E\big[ \nabla f(x_t)^{\!\top} v(x_t, t) \big]`, say: 'Watch the mean of any smooth function f over the sliding points. The chain rule brings in the velocity of each line. Given the place, only its mean counts, so v may stand in for it.' },
    { tex: t`\int f\, \frac{\partial p_t}{\partial t}\, dx = \int \nabla f^\top v\, p_t\, dx = -\int f\; \nabla\!\cdot ( p_t v )\, dx`, say: 'Write both sides with the density and shift the derivative to the other factor. Far outside the density is zero, so nothing is left at the edge.' },
    { tex: t`\frac{\partial p_t}{\partial t} = - \nabla\!\cdot ( p_t\, v )`, say: 'This holds for every f, so it holds at every place. It is the continuity equation of a fluid: density changes only by what flows in and out. Points that follow v therefore have the same density as the points on the lines, at any time.' },
    { tex: t`\mathbb E \lVert v_\theta - (z - \varepsilon) \rVert^2 = \mathbb E \lVert v_\theta - v \rVert^2 + 2\, \mathbb E\big[ (v_\theta - v)^{\!\top} ( v - (z - \varepsilon) ) \big] + \mathbb E \lVert v - (z - \varepsilon) \rVert^2`, say: 'We would like to compare the net with v, but v is not known. So compare it with a single line, and put v in between.' },
    { tex: t`\mathbb E\big[ v - (z - \varepsilon) \mid x_t \big] = 0 \;\Longrightarrow\; \nabla_{\!\theta}\, \mathbb E \lVert v_\theta - (z - \varepsilon) \rVert^2 = \nabla_{\!\theta}\, \mathbb E \lVert v_\theta - v \rVert^2`, say: 'The middle term is zero, because v is the mean at each place. The last one has no weights in it. Both losses differ by a fixed number and have the same gradient, and this is the whole trick.' },
    { tex: t`\frac{d}{dt} \log p_t(x(t)) = \frac{1}{p_t} \Big( \frac{\partial p_t}{\partial t} + v^\top \nabla p_t \Big) = - \nabla\!\cdot v`, say: 'Ride along with a point. Put in the continuity equation, and only the spreading of the wind is left. Add it up along the way back to the noise, and you have the density of a row.' },
    { tex: t`\hat z = x + (1 - t)\, v, \quad \hat\varepsilon = x - t\, v \;\Longrightarrow\; x + h\, v = (t + h)\, \hat z + (1 - t - h)\, \hat\varepsilon`, say: 'The bridge to diffusion: the velocity names both ends of the line. A step of Euler mixes them anew, just like a step of DDIM does, here with the shares t and 1 − t.' },
    { tex: t`v(x, t) = \frac{1}{t} \big( x + (1 - t)\, \nabla \log p_t(x) \big)`, say: 'With partners by chance, the velocity and the score of a diffusion model say the same thing in two ways. A net for one can be turned into a net for the other.' },
  ],
  flow: {
    tex: t`\frac{dx}{dt} = v(x, t), \qquad \frac{\partial p}{\partial t} = -\nabla\!\cdot (p\, v), \qquad \frac{d}{dt} \log p(x(t)) = -\nabla\!\cdot v`,
    say: 'This model is a differential equation, there is no other part. The first equation moves a point, the second the density, the third tells how the density changes for someone who rides along. We checked them on a mixture of three normals, where the field is known exactly. At 4,000 places the two sides of the second equation differ by 2.3 millionths. With Euler, 2,000 points end 0.023 from their true place after 50 steps and 0.011 after 100: half the step, half the error. Heun comes to 0.00044 and 0.00011, a quarter for half the step. Diffusion without chance has the same known field behind it: from the same noise both reach the same ends, 0.00005 apart. The ways differ in how the steps are spread over time. With 50 steps of DDIM and the usual schedule the error is 0.034 instead of 0.023, and with 4 steps the energy distance is 0.10 instead of 0.030. Near partners and learning twice do change the paths: on Two moons they were 119 % longer than straight lines after the first half, and 2.1 % at the end.',
    signs: [['p', 'density of the cloud at time t'], [t`\nabla\!\cdot`, 'divergence: how much more flows out of a place than in'], ['x(t)', 'a point on its path']],
    view: 'flow',
  },
  ways: {
    straight: { say: 'Every row gets any noise. Lines cross a lot, the net learns their mean, and the paths bend where groups part. With a few steps this is already enough.', good: 'Nothing to compute besides the net. On Ring of eight, 5 steps come to 0.027, where diffusion trained alike needs 8 steps of DDIM for 0.026.', bad: 'One single step gives little: at the start all arrows point to the middle of the data.' },
    paired: { say: 'The cheapest deal between 64 rows and 64 noises is found in every batch. Lines hardly cross any more, so each place has nearly one velocity.', good: 'Two steps are enough in the plane: 0.014 on Ring of eight, as good as 50 steps of DDIM with 0.015, means of 20 starts.', bad: 'The deal takes extra time, here the training took more than a third longer. With many columns all noises are about equally far, and the gain shrinks: on the digits it helps with one step and hardly with five.' },
    again: { say: 'Half of the training learns a first wind. Then its own paths give the partners for the second half, and the net learns to go there directly.', good: 'Nearly straight paths, also in many columns. One step on the digits comes to 0.098, with partners by chance to 0.19. Both are means of twelve starts.', bad: 'Mistakes of the first half are learned as truth by the second, so with many steps it is worse: 0.046 against 0.033 on the digits with 25.' },
    rows: { say: 'The mean over all lines to the known rows, worked out anew for every point. This is the field that a perfect net would learn from these rows.', good: 'No training. It shows what the equation does when nothing is learned wrong.', bad: 'With enough steps every path ends on an old row. Nothing new is made.' },
  },
  cost: { train: t`O(T\, m\, P)`, predict: t`O(K P)`, memory: 'O(P)', say: 'P is the number of weights, T the training steps, m the lines in a batch, K the looks at the net for one new row. One training step costs the same as for diffusion. Dealing out near partners adds work of the order of 64³ for each team of 64, at worst.' },
  good: [
    'Few steps: with the same net, data and time as a diffusion model it came nearer with 5 steps. Means of 20 starts with 600 learning steps: 0.027 against 0.068 on Ring of eight, 0.036 against 0.061 on Two spirals. With 50 steps there was little between them.',
    'The training is a plain regression, and no schedule of noise has to be chosen.',
    'It can start from any cloud, not only from the bell curve, for example to turn one kind of data into another.',
    'The density of each row comes out of the same field. Beyond 8 columns the page computes only a lower bound, which is much quicker.',
  ],
  bad: [
    'The loss stays high even when all is well, so it does not tell you when to stop.',
    'No fresh chance on the way: what went wrong early is carried along to the end.',
    'The net draws the edges too softly. On Ring of eight more than half of the new rows lie further than four deviations from every group, even with 50 steps and near partners. The formula leaves none there.',
    'The formula shows where a perfect net would end: it gives back old rows. A large net that trains for long on few rows goes that way.',
    'Many columns need a larger net and more time. With the settings of this page only some of the new digits are clear.',
  ],
  mistakes: [
    'Mixing up the direction of time. Here 0 is noise and 1 is data, many diffusion texts count the other way.',
    'Waiting for a loss of zero. Lines that cross leave a rest that no net can remove.',
    'Believing that straight lines give straight paths. Where lines cross, the mean bends.',
    'Counting steps instead of looks. A step of Heun asks the net twice, one of Runge-Kutta four times.',
    'Columns on different scales. The noise has the same strength in each, so bring them to one scale first.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
angle = rng.uniform(0, 3 * np.pi, size=500)
X = (1 + angle / 3)[:, None] * np.column_stack([np.cos(angle), np.sin(angle)]) + rng.normal(scale=0.1, size=(500, 2))
Z = (X - X.mean(0)) / X.std(0)

def table(x, t):  # the net reads the point and the time, the time in six numbers
    waves = [f(np.pi * k * t) for k in (1, 2) for f in (np.cos, np.sin)]
    return np.column_stack([x, 2 * t - 1, np.sqrt(t), *waves])

def silu(h):
    gate = 1 / (1 + np.exp(-h))
    return h * gate, gate * (1 + h * (1 - gate))

wide = [8, 64, 64, 2]
W = [rng.normal(scale=np.sqrt(2 / (a + b)), size=(a, b)) for a, b in zip(wide, wide[1:])] + [np.zeros(b) for b in wide[1:]]

def net(x, t):
    a0 = table(x, t)
    a1, s1 = silu(a0 @ W[0] + W[3])
    a2, s2 = silu(a1 @ W[1] + W[4])
    return a2 @ W[2] + W[5], (a0, a1, s1, a2, s2)

m, rate, rounds = 64, 0.008, 600
first, second = [np.zeros_like(w) for w in W], [np.zeros_like(w) for w in W]
for k in range(1, rounds + 1):
    z, noise = Z[rng.integers(len(Z), size=m)], rng.normal(size=(m, 2))
    t = (np.arange(m) + rng.random(m)) / m
    x = (1 - t)[:, None] * noise + t[:, None] * z        # a point of the straight line
    v, (a0, a1, s1, a2, s2) = net(x, t)
    d3 = 2 * (v - (z - noise)) / v.size                  # slope of the mean squared miss
    d2 = (d3 @ W[2].T) * s2
    d1 = (d2 @ W[1].T) * s1
    slopes = [a0.T @ d1, a1.T @ d2, a2.T @ d3, d1.sum(0), d2.sum(0), d3.sum(0)]
    step = rate * (1 + np.cos(np.pi * (k - 1) / rounds)) / 2
    for w, g, p, q in zip(W, slopes, first, second):     # Adam
        p += 0.1 * (g - p)
        q += 0.001 * (g * g - q)
        w -= step * (p / (1 - 0.9**k)) / (np.sqrt(q / (1 - 0.999**k)) + 1e-8)

def make(n, steps=10):  # Euler's method from noise to data
    x = rng.normal(size=(n, 2))
    for k in range(steps):
        x += net(x, np.full(n, k / steps))[0] / steps
    return x * X.std(0) + X.mean(0)

print('five new rows:', make(5).round(2).tolist())
z, noise, t = np.repeat(Z, 20, 0), rng.normal(size=(20 * len(Z), 2)), rng.random(20 * len(Z))
v = net((1 - t)[:, None] * noise + t[:, None] * z, t)[0]
answer = np.mean((v - (z - noise)) ** 2)
print('mean squared miss of the velocity:', round(answer, 3))`,
    library: `import math
import numpy as np
import torch
from torch import nn

torch.manual_seed(0)
rng = np.random.default_rng(0)
angle = rng.uniform(0, 3 * np.pi, size=500)
X = (1 + angle / 3)[:, None] * np.column_stack([np.cos(angle), np.sin(angle)]) + rng.normal(scale=0.1, size=(500, 2))
Z = torch.tensor((X - X.mean(0)) / X.std(0), dtype=torch.float32)

class Velocity(nn.Module):
    def __init__(self, width=64):
        super().__init__()
        self.body = nn.Sequential(nn.Linear(8, width), nn.SiLU(), nn.Linear(width, width), nn.SiLU(), nn.Linear(width, 2))

    def forward(self, x, t):
        waves = [f(math.pi * k * t) for k in (1, 2) for f in (torch.cos, torch.sin)]
        return self.body(torch.cat([x, 2 * t - 1, t.sqrt(), *waves], 1))

def miss(v, z):  # one noise and one time for each row
    noise, t = torch.randn_like(z), torch.rand(len(z), 1)
    return ((v((1 - t) * noise + t * z, t) - (z - noise)) ** 2).mean()

v, rounds = Velocity(), 600
adam = torch.optim.Adam(v.parameters(), lr=0.008)
falling = torch.optim.lr_scheduler.CosineAnnealingLR(adam, rounds)
for _ in range(rounds):
    loss = miss(v, Z[torch.randint(len(Z), (64,))])
    adam.zero_grad()
    loss.backward()
    adam.step()
    falling.step()

@torch.no_grad()
def make(n, steps=5):  # Heun's method: two looks for each step
    x, h = torch.randn(n, 2), 1 / steps
    for k in range(steps):
        t = torch.full((n, 1), k * h)
        one = v(x, t)
        two = v(x + h * one, t + h)
        x += h * (one + two) / 2
    return x.numpy() * X.std(0) + X.mean(0)

print('five new rows:', make(5).round(2).tolist())
with torch.no_grad():
    answer = float(miss(v, Z.repeat(20, 1)))
print('mean squared miss of the velocity:', round(answer, 3))`,
    libraryName: 'PyTorch',
    way: 'straight',
    params: {},
    same: 'score',
    gives: 'miss',
    near: 0.06,
  },
  stage: {
    sets: ['moons', 'ring-of-eight', 'blobs', 'spirals', 'digits'], set: 'moons', way: 'straight', show: [0, 1], params: {},
    views: ['plane', 'flow', 'pictures', 'series', 'bars:steps', 'values'],
    names: { values: { loss: 'Mean squared miss', floor: 'Least possible on these rows', off: 'Distance from the true field', apart: 'Energy distance to the data', slope: 'Length of the slope' } },
  },
  large: null,
  related: ['diffusion-model', 'neural-ode', 'gan', 'variational-autoencoder', 'neural-network'],
  sources: [
    { title: 'Y. Lipman and others: Flow matching for generative modeling (2023)', url: 'https://arxiv.org/abs/2210.02747' },
    { title: 'X. Liu, C. Gong, Q. Liu: Flow straight and fast, rectified flow (2023)', url: 'https://arxiv.org/abs/2209.03003' },
    { title: 'A. Tong and others: Improving and generalizing flow-based generative models with minibatch optimal transport (2024)', url: 'https://arxiv.org/abs/2302.00482' },
    { title: 'A. Pooladian and others: Multisample flow matching, straightening flows with minibatch couplings (2023)', url: 'https://arxiv.org/abs/2304.14772' },
    { title: 'R. Chen and others: Neural ordinary differential equations (2018), the density along a path', url: 'https://arxiv.org/abs/1806.07366' },
    { title: 'Y. Lipman and others: Flow matching guide and code (2024)', url: 'https://arxiv.org/abs/2412.06264' },
  ],
};
