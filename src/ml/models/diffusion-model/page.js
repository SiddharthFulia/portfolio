const t = String.raw;

export default {
  slug: 'diffusion-model',
  title: 'Diffusion model',
  also: ['DDPM', 'DDIM', 'Score-based model', 'Denoising diffusion'],
  family: 'making',
  level: 3,
  about: 'Mixes noise into the data, learns to see the noise again, and walks from pure noise back to new rows.',
  idea: [
    'Take a row and add a little noise, again and again. After enough steps nothing of the row is left, only a cloud that looks the same for every set of data. This direction needs no learning at all.',
    'Now turn the film around. At each moment the question is: which part of this point is noise? A net can learn the answer, because while training we mixed the noise in ourselves and know it exactly.',
    'To make something new, start with a point of pure noise. Ask the net what the noise in it is, take a part of it away, and ask again. Step by step a row appears that was never in the data, but could have been.',
    'The same answer can be read as an arrow. It points to where rows are more likely, and this field of arrows is called the score. That is why two differential equations describe the whole model, one for each direction.',
  ],
  phases: [
    { id: 'dissolve', title: 'Rows into noise', say: 'Each row is pulled towards the middle and pushed around by chance. The coloured ground is the exact density for this amount of noise, the points are rows that really walked.', eq: ['forward', 'closed'] },
    { id: 'guess', title: 'One guess from near', say: 'One row is marked, together with its noisy copy and the clean row that the net expects. A noisy point could have come from many rows, so even a perfect net is often wrong about a single one.', eq: ['loss', 'targets'], ways: ['noise', 'velocity', 'clean'] },
    { id: 'learn', title: 'Learn to see the noise', say: 'Each step takes one batch: rows by chance, a time for each, fresh noise. The plane shows what the net of this moment would make of the same starting points.', eq: ['loss', 'gradient', 'step'], ways: ['noise', 'velocity', 'clean'] },
    { id: 'back', title: 'Noise into new rows', say: 'A new cloud of pure noise goes the way back. Early steps decide which group a point belongs to, late steps only sharpen it. Lengths are told in deviations of a column.', eq: ['score', 'expected', 'ddpm', 'ddim', 'heun', 'rows'] },
    { id: 'done', title: 'New rows', say: 'The new cloud is compared with the data, and each new row with its nearest old one, in columns brought to deviation 1. The bars show what fewer steps would have given.', eq: ['energy'] },
  ],
  math: [
    { id: 'forward', title: 'The way into noise', tex: t`dx = -\tfrac12 \beta(t)\, x\, dt + \sqrt{\beta(t)}\; dW`, say: 'A pull to the middle and a push by chance. Both have the strength β(t) at time t, and together they keep the spread of the cloud at 1.', signs: [['x', 'a point on its way'], [t`\beta(t)`, 'how quickly noise comes in at time t'], ['W', 'Brownian motion, the sum of endless tiny pushes'], ['t', 'time, from 0 (data) to 1 (noise)']] },
    { id: 'closed', title: 'Any moment at once', tex: t`x_t = \sqrt{\bar\alpha_t}\; z + \sqrt{1 - \bar\alpha_t}\; \varepsilon, \qquad \bar\alpha_t = \exp\!\Big( -\!\int_0^t \beta(s)\, ds \Big)`, say: 'Nobody has to walk the steps one after the other. One draw of noise gives the point at any time.', signs: [['x_t', 'the noisy point at time t'], ['z', 'the clean row, brought to mean 0 and deviation 1'], [t`\varepsilon`, 'noise from the bell curve, one number for each column'], [t`\bar\alpha_t`, 'what is left of the row at time t, as a share of the variance']] },
    { id: 'loss', title: 'What is made small', tex: t`L(\theta) = \frac{1}{m d} \sum_{i=1}^{m} \big\lVert\, \varepsilon_i - \varepsilon_\theta(x_i, t_i) \,\big\rVert^2`, say: 'The mean squared miss between the noise that was mixed in and the noise that the net sees. When the net is asked for the clean row or the velocity, z or v takes the place of ε.', signs: [['L', 'mean squared miss'], [t`\varepsilon_\theta`, 'the net: it gets the noisy point and the time'], ['m', 'rows in a batch'], ['d', 'columns'], [t`\theta`, 'all weights of the net']] },
    { id: 'targets', title: 'Three things to ask for', tex: t`\varepsilon, \qquad z = \frac{x_t - \sqrt{1 - \bar\alpha_t}\, \varepsilon}{\sqrt{\bar\alpha_t}}, \qquad v = \sqrt{\bar\alpha_t}\; \varepsilon - \sqrt{1 - \bar\alpha_t}\; z`, say: 'Noise, clean row or velocity: who knows the point and one of the three knows the other two. What differs is which mistakes count most.', signs: [['v', 'the velocity: how x changes when the mixture is turned from row to noise']] },
    { id: 'gradient', title: 'The slope for the weights', tex: t`\frac{\partial L}{\partial \theta_k} = \frac{2}{m d} \sum_{i=1}^{m} \big( \varepsilon_\theta(x_i, t_i) - \varepsilon_i \big)^{\!\top} \frac{\partial \varepsilon_\theta(x_i, t_i)}{\partial \theta_k}`, say: 'Miss times sensitivity, as in any net that learns numbers. Backpropagation gives the last factor for all weights in one pass.', signs: [[t`\theta_k`, 'one weight']] },
    { id: 'step', title: 'The step of Adam', tex: t`\theta \leftarrow \theta - \eta\, \frac{\hat m}{\sqrt{\hat s} + \delta}`, say: 'Each weight moves along its mean slope, divided by the usual size of that slope.', signs: [[t`\eta`, 'learning rate, it falls to zero along a cosine'], [t`\hat m`, 'running mean of the slopes'], [t`\hat s`, 'running mean of their squares'], [t`\delta`, 'a tiny number against division by zero']] },
    { id: 'score', title: 'The score', tex: t`\nabla_{\!x} \log p_t(x) = -\,\frac{\mathbb E[\, \varepsilon \mid x_t = x \,]}{\sqrt{1 - \bar\alpha_t}} \approx -\,\frac{\varepsilon_\theta(x, t)}{\sqrt{1 - \bar\alpha_t}}`, say: 'The direction in which the density grows fastest is the opposite of the noise that is seen. The arrows on the stage are this, times the strength of the noise.', signs: [['p_t', 'density of the noisy rows at time t'], [t`\mathbb E[\varepsilon \mid x_t = x]`, 'the mean noise of all mixtures that end in x']] },
    { id: 'expected', title: 'The expected clean row', tex: t`\hat z = \frac{x_t - \sqrt{1 - \bar\alpha_t}\; \hat\varepsilon}{\sqrt{\bar\alpha_t}}, \qquad \hat\varepsilon = \varepsilon_\theta(x_t, t)`, say: 'Take the seen noise away and bring the rest back to size. The result is a mean over many possible rows, so at first it lies in the middle. It is held within the range of the data, with one deviation of room.', signs: [[t`\hat z`, 'the clean row that is expected'], [t`\hat\varepsilon`, 'the noise that is seen']] },
    { id: 'ddpm', title: 'A step back with chance (DDPM)', tex: t`x_{t'} = \sqrt{\bar\alpha_{t'}}\, \hat z + \sqrt{1 - \bar\alpha_{t'} - \tilde\sigma_t^2}\; \hat\varepsilon + \tilde\sigma_t\, \xi, \qquad \tilde\sigma_t^2 = \frac{1 - \bar\alpha_{t'}}{1 - \bar\alpha_t} \Big( 1 - \frac{\bar\alpha_t}{\bar\alpha_{t'}} \Big)`, say: 'Mix the expected row with less noise than before. A part of that noise is new, and it repairs small mistakes of earlier steps.', signs: [["t'", 'the time after the step, a little smaller than t'], [t`\tilde\sigma_t`, 'strength of the new noise'], [t`\xi`, 'new noise from the bell curve']] },
    { id: 'ddim', title: 'A step back without chance (DDIM)', tex: t`x_{t'} = \sqrt{\bar\alpha_{t'}}\; \hat z + \sqrt{1 - \bar\alpha_{t'}}\; \hat\varepsilon`, say: 'The same step with all the noise reused. One starting point now always leads to the same new row.', signs: [[t`x_{t'}`, 'the point after the step']] },
    { id: 'heun', title: 'A step with two looks (Heun)', tex: t`\frac{x_{t'}}{\sqrt{\bar\alpha_{t'}}} = \frac{x_t}{\sqrt{\bar\alpha_t}} + (\lambda_{t'} - \lambda_t)\, \frac{\hat\varepsilon(x_t, t) + \hat\varepsilon(\tilde x, t')}{2}, \qquad \lambda_t = \sqrt{\frac{1 - \bar\alpha_t}{\bar\alpha_t}}`, say: 'First a DDIM step to a trial point, then the net is asked there too, and the mean of both answers is used. The last step has one look.', signs: [[t`\lambda_t`, 'noise in parts of the signal'], [t`\tilde x`, 'the trial point, where DDIM would have landed']] },
    { id: 'rows', title: 'The best guess, as a formula', tex: t`\mathbb E[\, z \mid x_t = x \,] = \sum_{i=1}^{n} w_i\, z_i, \qquad w_i = \frac{\exp\!\big( -\lVert x - \sqrt{\bar\alpha_t}\, z_i \rVert^2 / 2(1 - \bar\alpha_t) \big)}{\sum_k \exp\!\big( -\lVert x - \sqrt{\bar\alpha_t}\, z_k \rVert^2 / 2(1 - \bar\alpha_t) \big)}`, say: 'If the data are these n rows and nothing else, no net is needed. Near rows get weight, far ones none. When hardly any noise is left, one row has all the weight, so with enough steps the walk ends on an old row. On Two moons 50 steps of DDIM are too few for that, with 200 about a third arrive.', signs: [['z_i', 'row i of the data'], ['w_i', 'how likely x came from row i'], ['n', 'number of rows']] },
    { id: 'energy', title: 'How good the new rows are', tex: t`D = 2\, \mathbb E \lVert a - b \rVert - \mathbb E \lVert a - a' \rVert - \mathbb E \lVert b - b' \rVert`, say: 'New rows a should be as far from old rows b as new ones are from each other, and old ones too. The energy distance is 0 only if both clouds have the same distribution.', signs: [['D', 'energy distance'], ["a, a'", 'two new rows'], ["b, b'", 'two old rows']] },
  ],
  derive: [
    { tex: t`x_k = \sqrt{1 - \beta_k}\; x_{k-1} + \sqrt{\beta_k}\; \xi_k, \qquad \xi_k \sim \mathcal N(0, I)`, say: 'Begin with small steps: shrink a little, add a little noise. If x had the variance 1 before, it has it after: 1 − β plus β.' },
    { tex: t`x_k = \sqrt{(1 - \beta_k)(1 - \beta_{k-1})}\; x_{k-2} + \sqrt{(1 - \beta_k)\, \beta_{k-1}}\; \xi_{k-1} + \sqrt{\beta_k}\; \xi_k`, say: 'Put two steps into each other. The two noises are independent and normal, so they are one noise with the sum of their variances, which is 1 − (1 − β) (1 − β′).' },
    { tex: t`q(x_k \mid z) = \mathcal N\big( \sqrt{\bar\alpha_k}\, z,\; (1 - \bar\alpha_k) I \big), \qquad \bar\alpha_k = \prod_{i=1}^{k} (1 - \beta_i)`, say: 'Go on like this down to the clean row. With tiny steps of the size β(t) dt the product becomes an exponential, and this is the closed form above.' },
    { tex: t`-\log p_\theta(z) \;\le\; \mathbb E_q \Big[ \sum_{k > 1} \mathrm{KL}\big( q(x_{k-1} \mid x_k, z) \,\big\Vert\, p_\theta(x_{k-1} \mid x_k) \big) - \log p_\theta(z \mid x_1) \Big] + \text{const}`, say: 'The chance of a row under the model is a sum over all walks that end in it, too many to add. Jensen gives a bound: each step back should be like the true step back, which is known as long as z is known.' },
    { tex: t`q(x_{k-1} \mid x_k, z) = \mathcal N( \tilde\mu, \tilde\sigma_k^2 I ), \qquad \tilde\mu = \frac{1}{\sqrt{1 - \beta_k}} \Big( x_k - \frac{\beta_k}{\sqrt{1 - \bar\alpha_k}}\, \varepsilon \Big)`, say: 'Bayes with three normal densities gives a normal density. Write z through x and ε, and only the noise stays unknown.' },
    { tex: t`\mathrm{KL} = \frac{\lVert \tilde\mu - \mu_\theta \rVert^2}{2 \tilde\sigma_k^2} = \frac{\beta_k^2}{2 \tilde\sigma_k^2 (1 - \beta_k)(1 - \bar\alpha_k)}\; \lVert \varepsilon - \varepsilon_\theta(x_k, k) \rVert^2`, say: 'Two normal densities of the same width differ only by the distance of their means. Give the model the same form with a guess of the noise, and the bound turns into a squared miss of the noise with a weight for each step.' },
    { tex: t`L(\theta) = \mathbb E_{z, \varepsilon, t}\, \lVert \varepsilon - \varepsilon_\theta(x_t, t) \rVert^2, \qquad \nabla_{\!\theta} L = 2\, \mathbb E \Big[ \Big( \frac{\partial \varepsilon_\theta}{\partial \theta} \Big)^{\!\top} ( \varepsilon_\theta - \varepsilon ) \Big]`, say: 'The paper on DDPM drops the weights, which are very large for tiny noise. What stays is the loss of this page, and its gradient is that of a plain regression.' },
    { tex: t`\nabla_{\!x} \log p_t(x) = \frac{\int p(z)\, \nabla_{\!x}\, q(x \mid z)\, dz}{\int p(z)\, q(x \mid z)\, dz} = \mathbb E\big[ \nabla_{\!x} \log q(x \mid z) \mid x \big] = -\frac{\mathbb E[\varepsilon \mid x]}{\sqrt{1 - \bar\alpha_t}}`, say: 'Score matching on noisy data: the slope of log p is the mean of slopes that are all known. A squared miss is smallest at the mean, so the best net gives this mean, and with it the score.' },
    { tex: t`u = \frac{x}{\sqrt{\bar\alpha_t}}, \quad \lambda = \sqrt{\frac{1 - \bar\alpha_t}{\bar\alpha_t}} \;\Longrightarrow\; \frac{du}{d\lambda} = \hat\varepsilon(x, t)`, say: 'In these units the equation without chance, shown below, has nothing on the right but the seen noise. One step of Euler in λ is exactly the DDIM step.' },
  ],
  flow: {
    tex: t`\begin{aligned} dx &= -\tfrac12 \beta x\, dt + \sqrt{\beta}\, dW && \text{into noise} \\ \frac{\partial p}{\partial t} &= \tfrac12 \beta\, \nabla\!\cdot (x\, p) + \tfrac12 \beta\, \Delta p && \text{its density} \\ dx &= -\beta \big[ \tfrac12 x + \nabla \log p \big] dt + \sqrt{\beta}\, d\bar W && \text{back, with chance} \\ \frac{dx}{dt} &= -\tfrac12 \beta \big[ x + \nabla \log p \big] && \text{back, without} \end{aligned}`,
    say: 'The first line moves one point, the second (Fokker and Planck) moves the whole density: a pull inwards, and spreading like heat. Write the spreading as Δp = ∇·(p ∇log p), and it is a flow as well, away from the crowded places. So the last line moves a cloud through exactly the same densities without any chance, and it can be run backwards. Anderson found the third line in 1982. DDPM is a step scheme for the third, DDIM for the last. Both need only the score. We checked all four on a mixture of three normals, whose score is known exactly. At 4,000 places the two sides of the second line differ by 1.4 millionths. Backwards without chance, 2,000 points end 0.034 from their true place with 50 steps of DDIM and 0.017 with 100: half the step, half the error. Heun comes to 0.0082 and 0.0029. With the known score and 50 steps, 8,000 new rows have an energy distance to true ones of 0.0014 with chance and below 0.001 without. What is wrong beyond that was learned wrong.',
    signs: [['p', 'density of the cloud at time t'], [t`\nabla \log p`, 'the score'], [t`\Delta p`, 'sum of the second derivatives: spreading like heat'], [t`\nabla\!\cdot`, 'how much flows out of a place'], [t`\bar W`, 'Brownian motion, time running backwards']],
    view: 'flow',
  },
  ways: {
    noise: { say: 'The net says which noise was mixed in, and its answer is given as a difference to the point itself, because at the end a point is nearly all noise.', good: 'The plain form that most texts and programs use. On the three sets with two columns that we compared, it came nearest with 50 steps of DDIM.', bad: 'At strong noise a small miss of the noise is a large miss of the row, since it is divided by what is left of the row.' },
    velocity: { say: 'The target turns from noise (at the start) into the negative row (at the end), so on average it has the same size at any time, and nothing is ever divided by a small number.', good: 'The steadiest of the three. On the handwritten digits it needs the fewest steps.', bad: 'Its loss stays near 1 on the sets here even when the net has learned well.' },
    clean: { say: 'The net says what was there before the noise. At the end of time that is simplest: the mean of all rows.', good: 'The answer can be looked at directly, as a row or a picture.', bad: 'For weak noise the answer is nearly the point itself, and its small errors decide how sharp the result is.' },
    rows: { say: 'For a list of known rows the best possible answer is a weighted mean of them. This is what an endlessly large net would learn in the end.', good: 'No training, and the equations can be checked with it to the last digit.', bad: 'It gives back old rows. That a net falls short of the formula is the very reason why it makes new ones.' },
  },
  cost: { train: t`O(T\, m\, P)`, predict: t`O(K P)`, memory: 'O(P)', say: 'P is the number of weights (4,866 here with two columns), T the training steps, m the rows in a batch. A new row asks the net once in each of K steps, and that is the price of this family: many questions for one answer.' },
  good: [
    'Training is a plain regression with a loss that falls. There is no second net to keep in balance.',
    'It reaches all groups of the data, also rare ones, and does not fall on a single one.',
    'The number of steps can be chosen after the training, one net serves all of them.',
    'The density of a row can be computed from the same net. With more than 8 columns this page gives a lower bound instead, because the exact way takes too long.',
  ],
  bad: [
    'Making one row takes many looks at the net.',
    'With few steps the rows lie between the groups, as the bars show.',
    'More steps back do not repair a net that learned too little: after 600 learning steps about 60 % of the new rows on Ring of eight lie further than four deviations from every group. Four times as many units change little, with the formula it is none.',
    'With few data and a long training it learns rows by heart.',
    'The loss hardly says how good new rows are: most of it can never go away.',
    'Pictures need more than this page gives them: after 600 steps with a small net, many of the new digits can hardly be read.',
  ],
  mistakes: [
    'Forgetting to tell the net the time. The same point means different things at weak and at strong noise.',
    'Columns on different scales. The noise has the strength 1 everywhere, so a small column drowns at once.',
    'Another noise schedule for making than for training, or a time counted from the wrong end.',
    'Adding new noise in the very last step as well. The rows then stay grainy.',
    'Comparing losses of different targets. The miss of noise, row and velocity are different quantities.',
    'Judging by the loss alone. Look at the energy distance, and at how near new rows are to old ones.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
angle = rng.integers(8, size=400) * np.pi / 4
X = 2 * np.column_stack([np.cos(angle), np.sin(angle)]) + rng.normal(scale=0.15, size=(400, 2))
Z = (X - X.mean(0)) / X.std(0)

def mix(t):  # what is left of a row, and how strong the noise is, for beta(t) = 0.1 + 19.9 t
    B = 0.1 * t + 9.95 * t**2
    return np.exp(-B / 2), np.sqrt(-np.expm1(-B))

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
    return x + a2 @ W[2] + W[5], (a0, a1, s1, a2, s2)

m, rate, rounds = 64, 0.008, 600
first, second = [np.zeros_like(w) for w in W], [np.zeros_like(w) for w in W]
for k in range(1, rounds + 1):
    z, noise = Z[rng.integers(len(Z), size=m)], rng.normal(size=(m, 2))
    t = (np.arange(m) + rng.random(m)) / m
    a, s = mix(t)
    guess, (a0, a1, s1, a2, s2) = net(a[:, None] * z + s[:, None] * noise, t)
    d3 = 2 * (guess - noise) / noise.size            # slope of the mean squared miss
    d2 = (d3 @ W[2].T) * s2
    d1 = (d2 @ W[1].T) * s1
    slopes = [a0.T @ d1, a1.T @ d2, a2.T @ d3, d1.sum(0), d2.sum(0), d3.sum(0)]
    step = rate * (1 + np.cos(np.pi * (k - 1) / rounds)) / 2
    for w, g, p, q in zip(W, slopes, first, second):  # Adam
        p += 0.1 * (g - p)
        q += 0.001 * (g * g - q)
        w -= step * (p / (1 - 0.9**k)) / (np.sqrt(q / (1 - 0.999**k)) + 1e-8)

def make(n, steps=50):  # from noise to new rows, with chance
    x = rng.normal(size=(n, 2))
    for k in range(steps, 0, -1):
        (a, s), (b, r) = mix(k / steps), mix((k - 1) / steps)
        noise = net(x, np.full(n, k / steps))[0]
        clean = np.clip((x - s * noise) / a, Z.min(0) - 1, Z.max(0) + 1)
        noise = (x - a * clean) / s
        jump = r * r / (s * s) * (1 - a * a / (b * b))
        x = b * clean + np.sqrt(r * r - jump) * noise + np.sqrt(jump) * rng.normal(size=(n, 2))
    return x * X.std(0) + X.mean(0)

print('five new rows:', make(5).round(2).tolist())
z, noise, t = np.repeat(Z, 20, 0), rng.normal(size=(20 * len(Z), 2)), rng.random(20 * len(Z))
a, s = mix(t)
answer = np.mean((net(a[:, None] * z + s[:, None] * noise, t)[0] - noise) ** 2)
print('mean squared miss of the noise:', round(answer, 3))`,
    library: `import math
import numpy as np
import torch
from torch import nn

torch.manual_seed(0)
rng = np.random.default_rng(0)
angle = rng.integers(8, size=400) * np.pi / 4
X = 2 * np.column_stack([np.cos(angle), np.sin(angle)]) + rng.normal(scale=0.15, size=(400, 2))
Z = torch.tensor((X - X.mean(0)) / X.std(0), dtype=torch.float32)

def mix(t):  # what is left of a row, and how strong the noise is
    B = 0.1 * t + 9.95 * t**2
    return torch.exp(-B / 2), torch.sqrt(-torch.expm1(-B))

class Net(nn.Module):
    def __init__(self, width=64):
        super().__init__()
        self.body = nn.Sequential(nn.Linear(8, width), nn.SiLU(), nn.Linear(width, width), nn.SiLU(), nn.Linear(width, 2))

    def forward(self, x, t):
        waves = [f(math.pi * k * t) for k in (1, 2) for f in (torch.cos, torch.sin)]
        return x + self.body(torch.cat([x, 2 * t - 1, t.sqrt(), *waves], 1))

def miss(net, z):  # one time and one noise for each row
    t, noise = torch.rand(len(z), 1), torch.randn_like(z)
    a, s = mix(t)
    return ((net(a * z + s * noise, t) - noise) ** 2).mean()

net, rounds = Net(), 600
adam = torch.optim.Adam(net.parameters(), lr=0.008)
falling = torch.optim.lr_scheduler.CosineAnnealingLR(adam, rounds)
for _ in range(rounds):
    loss = miss(net, Z[torch.randint(len(Z), (64,))])
    adam.zero_grad()
    loss.backward()
    adam.step()
    falling.step()

@torch.no_grad()
def make(n, steps=50, chance=True):  # DDPM with chance, DDIM without
    x = torch.randn(n, 2)
    for k in range(steps, 0, -1):
        t, before = torch.full((n, 1), k / steps), torch.full((n, 1), (k - 1) / steps)
        (a, s), (b, r) = mix(t), mix(before)
        clean = ((x - s * net(x, t)) / a).clamp(-3, 3)
        noise = (x - a * clean) / s
        jump = r**2 / s**2 * (1 - a**2 / b**2) * chance
        x = b * clean + (r**2 - jump).sqrt() * noise + jump.sqrt() * torch.randn(n, 2)
    return x.numpy() * X.std(0) + X.mean(0)

print('five new rows:', make(5).round(2).tolist())
with torch.no_grad():
    answer = float(miss(net, Z.repeat(20, 1)))
print('mean squared miss of the noise:', round(answer, 3))`,
    libraryName: 'PyTorch',
    way: 'noise',
    params: {},
    same: 'score',
    gives: 'miss',
    near: 0.035,
  },
  stage: {
    sets: ['moons', 'blobs', 'ring-of-eight', 'spirals', 'digits'], set: 'moons', way: 'noise', show: [0, 1], params: {},
    views: ['plane', 'flow', 'pictures', 'series', 'bars:steps', 'values'],
    names: { values: { loss: 'Mean squared miss', floor: 'Least possible on these rows', off: 'Distance from the true field', apart: 'Energy distance to the data', slope: 'Length of the slope' } },
  },
  large: null,
  related: ['flow-matching', 'variational-autoencoder', 'gan', 'neural-ode', 'autoencoder', 'neural-network'],
  sources: [
    { title: 'J. Ho, A. Jain, P. Abbeel: Denoising diffusion probabilistic models (2020)', url: 'https://arxiv.org/abs/2006.11239' },
    { title: 'Y. Song and others: Score-based generative modeling through stochastic differential equations (2021)', url: 'https://arxiv.org/abs/2011.13456' },
    { title: 'J. Song, C. Meng, S. Ermon: Denoising diffusion implicit models (2021)', url: 'https://arxiv.org/abs/2010.02502' },
    { title: 'A. Nichol, P. Dhariwal: Improved denoising diffusion probabilistic models (2021), the cosine schedule', url: 'https://arxiv.org/abs/2102.09672' },
    { title: 'T. Salimans, J. Ho: Progressive distillation for fast sampling of diffusion models (2022), the velocity', url: 'https://arxiv.org/abs/2202.00512' },
    { title: 'P. Vincent: A connection between score matching and denoising autoencoders (2011)', url: 'https://doi.org/10.1162/NECO_a_00142' },
    { title: 'B. Anderson: Reverse-time diffusion equation models (1982)', url: 'https://doi.org/10.1016/0304-4149(82)90051-5' },
    { title: 'R. Chen and others: Neural ordinary differential equations (2018), the density along a path', url: 'https://arxiv.org/abs/1806.07366' },
  ],
};
