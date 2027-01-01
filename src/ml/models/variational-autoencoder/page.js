const t = String.raw;

export default {
  slug: 'variational-autoencoder',
  title: 'Variational autoencoder',
  also: ['VAE', 'Auto-encoding variational Bayes'],
  family: 'making',
  level: 3,
  about: 'Every row becomes a small cloud on one common map, so every place of the map can be turned into a new row.',
  idea: [
    'A plain autoencoder gives each row a point in its middle layer. Between the points are gaps, and nobody trained the second half for a gap. So it can copy rows, but what it makes from a random place may look like nothing.',
    'Here the first half gives each row a cloud: a centre and a spread. One place is drawn from the cloud by chance, and the second half must rebuild the row from it. All places in a cloud have to give nearly the same row, so the map becomes smooth.',
    'A price keeps the clouds near one bell curve around 0. Without it they would drift apart and shrink to points. With it they fill the bell curve together. To make something new, draw a place from the bell curve and let the second half work. On the map you can walk from a 3 to an 8 and see every picture in between.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Both halves have random weights. The copies are bad, the clouds lie anywhere, and the loss adds up both.', eq: ['objective'] },
    { id: 'encode', title: 'Give a cloud', say: 'The first half ends in two numbers for each number of the middle: the centre of the cloud, and the logarithm of its variance. The logarithm may be any number, and the variance stays above 0.', eq: ['encoder'] },
    { id: 'draw', title: 'Draw a place', say: 'One place is drawn from the cloud. The chance comes from outside, as noise from a fixed bell curve, and is stretched and moved by the net.', eq: ['trick', 'scored'] },
    { id: 'rebuild', title: 'Rebuild', say: 'The second half makes a whole row from the place. The model says: the real row scatters around it with the spread s, which is learned as well.', eq: ['decoder'] },
    { id: 'price', title: 'Ask the price', say: 'The further a cloud is from the common bell curve, the more it costs. The price is known as a formula and needs no draws.', eq: ['kl'] },
    { id: 'blame', title: 'Send the error back', say: 'The error walks back through the second half, through the draw, and into centre and spread. Without the trick it would stop at the draw.', eq: ['slopes', 'scored'] },
    { id: 'learn', title: 'Learn', say: 'All weights take a step. Copies pull the clouds apart, the price pulls them together, and the map settles where both pulls are equal.', eq: ['step', 'warm'] },
    { id: 'walk', title: 'Make new ones', say: 'The first half is not needed any more. Each place that the bell curve gives becomes a new row.', eq: ['make'] },
    { id: 'done', title: 'Done', say: 'Put a finger on the map and move it. Near places give similar rows, and the middle of the map is the most likely place.', eq: ['objective'] },
  ],
  math: [
    { id: 'objective', title: 'What is made small', tex: t`L = \frac{1}{n} \sum_{i=1}^{n} \Big( \underbrace{\mathbb E_{z \sim q(z|x_i)} \big[ -\log p(x_i | z) \big]}_{\text{how badly the copy fits}} + \beta\, \underbrace{\mathrm{KL}\big( q(z|x_i) \,\Vert\, p(z) \big)}_{\text{price of the cloud}} \Big)`, say: 'In nats for each row. With β = 1 the loss is an upper bound for −log p(x), so the model that gets it lower gives the rows a higher probability, as far as the bound can tell.', signs: [['x_i', 'row i, mean 0 in every column, brought to one scale'], ['z', 'the numbers of the middle layer, a place on the map'], ['q(z|x)', 'the cloud that the encoder gives to row x'], ['p(z)', 'the common bell curve: mean 0, variance 1, in every number alone'], ['p(x|z)', 'how likely the row is when the place is z'], [t`\beta`, 'weight of the price']] },
    { id: 'encoder', title: 'The cloud of a row', tex: t`(\mu, \ell) = h_E W_E + b_E, \qquad \sigma_j^2 = e^{\ell_j}, \qquad q(z|x) = \prod_{j=1}^{k} \mathcal N(z_j;\, \mu_j, \sigma_j^2)`, say: 'The layers of the first half end in 2k numbers. The first k are the centre, the others the logarithms of the variances.', signs: [[t`\mu`, 'centre of the cloud'], [t`\sigma`, 'spread of the cloud in each direction'], [t`\ell`, 'logarithm of the variance'], ['k', 'width of the middle'], ['h_E', 'what the last hidden layer of the encoder gives']] },
    { id: 'trick', title: 'The trick with the noise', tex: t`z = \mu + \sigma \odot \varepsilon, \qquad \varepsilon \sim \mathcal N(0, I)`, say: 'The same cloud as before, but now z is a plain sum in which the chance has its own place. For a given ε one can ask how z changes when μ or σ changes.', signs: [[t`\varepsilon`, 'noise from a fixed bell curve, new for every row in every step'], [t`\odot`, 'multiply number by number']] },
    { id: 'decoder', title: 'The copy and its spread', tex: t`\hat x = g(z), \qquad -\log p(x|z) = \frac{\lVert x - \hat x \rVert^2}{2 s^2} + \frac{d}{2} \log\big( 2 \pi s^2 \big)`, say: 'The smaller s, the more a wrong copy costs, and the second term stops s from growing without need. The best s² is the mean squared error of a column, so s says how exact the copies are.', signs: [['g', 'decoder, the second half of the net'], ['s', 'spread of the real rows around the copies, one number for all columns, learned (s² stays above 0.0001)'], ['d', 'number of columns']] },
    { id: 'kl', title: 'The price of a cloud', tex: t`\mathrm{KL} = \frac12 \sum_{j=1}^{k} \big( \mu_j^2 + \sigma_j^2 - \log \sigma_j^2 - 1 \big)`, say: 'It is 0 only for centre 0 and spread 1, and then the cloud says nothing about its row. A narrow cloud costs more: halving a spread that is small already adds about log 2 = 0.69 nats, as much as one answer to a yes or no question.', signs: [['KL', 'how far the cloud is from the bell curve, in nats']] },
    { id: 'slopes', title: 'The slopes at the middle', tex: t`\frac{\partial L}{\partial \mu_j} = \frac{\partial(-\log p)}{\partial z_j} + \beta \mu_j, \qquad \frac{\partial L}{\partial \ell_j} = \frac{\partial(-\log p)}{\partial z_j} \cdot \frac{\sigma_j \varepsilon_j}{2} + \frac{\beta}{2} \big( \sigma_j^2 - 1 \big)`, say: 'For one row and one draw. The first parts come back through the decoder, the second parts from the price. From here the error goes on through the encoder as in every net.', signs: [[t`\partial(-\log p) / \partial z_j`, 'how the misfit changes when the place moves along number j']] },
    { id: 'scored', title: 'The slope without the trick', tex: t`\nabla\, \mathbb E_{q}[f(z)] = \mathbb E_{q}\big[ (f(z) - c)\, \nabla \log q(z|x) \big], \qquad \frac{\partial \log q}{\partial \mu_j} = \frac{z_j - \mu_j}{\sigma_j^2}, \quad \frac{\partial \log q}{\partial \ell_j} = \frac12 \Big( \frac{(z_j - \mu_j)^2}{\sigma_j^2} - 1 \Big)`, say: 'Used by the third way. Draws that went well pull the cloud to them, bad ones push it away. It never asks how f changes with z, and pays for that with noise.', signs: [['f(z)', 'the misfit −log p(x|z) of this draw'], ['c', 'mean misfit of the other rows in the batch, it takes away some of the noise']] },
    { id: 'step', title: 'The step', tex: t`\begin{aligned} m &\leftarrow \beta_1 m + (1 - \beta_1) g, & v &\leftarrow \beta_2 v + (1 - \beta_2) g^2 \\ \theta &\leftarrow \theta - \eta_t \frac{m / (1 - \beta_1^t)}{\sqrt{v / (1 - \beta_2^t)} + 10^{-8}}, & \eta_t &= \frac{\eta}{2} \Big( 1 + \cos \frac{\pi (t - 1)}{N} \Big) \end{aligned}`, say: 'Adam, for the weights of both halves and for s together. The learning rate falls to 0 along a cosine.', signs: [['g', 'slope of the loss on this batch'], ['m, v', 'running means of the slope and of its square'], [t`\eta_t`, 'learning rate at step t of N'], [t`\beta_1, \beta_2`, '0.9 and 0.999, they have nothing to do with the weight β']] },
    { id: 'warm', title: 'A price that comes in slowly', tex: t`\beta_t = \beta \cdot \min\Big( 1,\; \frac{t - 1}{r N} \Big)`, say: 'Used by the second way. At first a cloud costs nothing, so every number of the middle finds a use before it has to pay.', signs: [[t`\beta_t`, 'weight of the price at step t of N'], ['r', 'share of all steps until the full price']] },
    { id: 'make', title: 'A new row', tex: t`z \sim \mathcal N(0, I), \qquad x_{\text{new}} = g(z) \;\;(+\, s\, \varepsilon')`, say: 'For pictures the noise at the end is left out, because it would only look like snow. In tables it belongs to the row and is added in the plane of made rows.', signs: [[t`\varepsilon'`, 'one more draw of noise, one number for each column']] },
  ],
  derive: [
    { tex: t`p(x) = \int p(x|z)\, p(z)\, dz`, say: 'We want weights that make the real rows likely. A row can come from any place z, so its probability is a sum over all places. For a net this integral has no formula, and random places almost never fit a given row.' },
    { tex: t`\log p(x) = \int q(z|x) \log p(x)\, dz = \mathbb E_q \Big[ \log \frac{p(x, z)}{p(z|x)} \Big]`, say: 'Take any cloud q. The left side does not depend on z, so its mean over q is itself. And p(x, z) = p(z|x) p(x) by the rule for joint probabilities.' },
    { tex: t`\log p(x) = \mathbb E_q \Big[ \log \frac{p(x, z)}{q(z|x)} \Big] + \mathbb E_q \Big[ \log \frac{q(z|x)}{p(z|x)} \Big] = B(x) + \mathrm{KL}\big( q(z|x) \,\Vert\, p(z|x) \big)`, say: 'Multiply and divide by q inside the logarithm and split it. Nothing was lost so far, this is an equation.' },
    { tex: t`-\mathrm{KL}(q \Vert p) = \mathbb E_q \Big[ \log \frac{p}{q} \Big] \le \mathbb E_q \Big[ \frac{p}{q} - 1 \Big] = \int p\, dz - 1 = 0`, say: 'The logarithm lies below its tangent: log u ≤ u − 1. So the second part is never negative, and it is 0 only when both clouds are the same.' },
    { tex: t`\log p(x) \ge B(x) = \mathbb E_q [\log p(x|z)] - \mathrm{KL}\big( q(z|x) \,\Vert\, p(z) \big)`, say: 'Put p(x, z) = p(x|z) p(z) into the first part. This is the lower bound. Its gap is exactly the distance between our cloud and the true one, so pushing B up makes the rows more likely, or the cloud more true, or both.' },
    { tex: t`\mathrm{KL}_j = \mathbb E_q \Big[ -\tfrac12 \log \sigma^2 - \frac{(z - \mu)^2}{2 \sigma^2} + \frac{z^2}{2} \Big] = -\tfrac12 \log \sigma^2 - \tfrac12 + \tfrac12 (\mu^2 + \sigma^2)`, say: 'For one number of the middle. The terms with 2π cancel. The mean of (z − μ)² is σ², the mean of z² is μ² + σ². The numbers are independent, so their prices add up.' },
    { tex: t`\frac{\partial\, \mathrm{KL}_j}{\partial \mu} = \mu, \qquad \frac{\partial\, \mathrm{KL}_j}{\partial \sigma} = \sigma - \frac{1}{\sigma}, \qquad \frac{\partial\, \mathrm{KL}_j}{\partial \ell} = \tfrac12 (e^{\ell} - 1), \qquad \frac{\partial^2 \mathrm{KL}_j}{\partial \mu^2} = 1, \quad \frac{\partial^2 \mathrm{KL}_j}{\partial \ell^2} = \tfrac12 e^{\ell}`, say: 'The pull of the price. It is 0 at centre 0 and spread 1, and because both second derivatives are positive there is no other resting place.' },
    { tex: t`\nabla_\phi\, \mathbb E_{q_\phi}[f(z)] = \int f(z)\, \nabla_\phi q_\phi(z)\, dz = \mathbb E_{q_\phi}\big[ f(z)\, \nabla_\phi \log q_\phi(z) \big]`, say: 'Now the misfit. The draw itself depends on the weights φ of the encoder, so the slope can\'t be moved inside the mean. With ∇q = q ∇log q it becomes a mean again, but f only stands there as a number: it says how good the draw was and not where a better one lies.' },
    { tex: t`\mathbb E_{q}[f(z)] = \mathbb E_{\varepsilon}[f(\mu + \sigma \varepsilon)] \;\Longrightarrow\; \frac{\partial}{\partial \mu} = \mathbb E_\varepsilon [f'(z)], \qquad \frac{\partial}{\partial \ell} = \mathbb E_\varepsilon \big[ f'(z) \cdot \tfrac12 \sigma \varepsilon \big]`, say: 'The trick. The chance ε does not depend on any weight, so the slope may go inside. Since σ = exp(ℓ/2), the derivative of z for ℓ is σε/2. Now the slope of the decoder is used.' },
    { tex: t`f(z) = a_0 + a z: \quad \text{with the trick } f' = a, \;\; \mathrm{Var} = 0, \qquad \text{without it } \frac{f(z)\, \varepsilon}{\sigma}, \;\; \mathrm{Var} = \frac{(a_0 + a \mu)^2}{\sigma^2} + 2 a^2`, say: 'Both have the same mean a. On a straight line the trick makes no error at all, while the other estimate trembles more the narrower the cloud is. Taking a mean value c off helps against the first part only.' },
    { tex: t`\frac{\partial}{\partial s^2} \Big( \frac{\mathbb E \lVert x - \hat x \rVert^2}{2 s^2} + \frac d2 \log s^2 \Big) = 0 \;\Longrightarrow\; s^2 = \frac{\mathbb E \lVert x - \hat x \rVert^2}{d}`, say: 'The learned spread settles at the mean squared error of a column. When the copies get better, s falls, and errors cost more.' },
    { tex: t`\hat x = w z: \quad \mu = \frac{w\, x}{w^2 + \beta s^2}, \qquad \sigma^2 = \frac{\beta s^2}{w^2 + \beta s^2}, \qquad L(w) = \frac{\beta}{2} \Big( \frac{\lambda}{w^2 + \beta s^2} + \log \frac{w^2 + \beta s^2}{\beta s^2} \Big) + \text{const}`, say: 'Without hidden layers everything can be solved. Take one direction in which the rows have the variance λ. Setting the slopes for μ and ℓ to zero gives the best cloud, and putting it back leaves a function of w alone.' },
    { tex: t`\frac{\partial L}{\partial (w^2)} = 0 \;\Longrightarrow\; w^2 = \lambda - \beta s^2 \;\text{ if } \lambda > \beta s^2, \qquad \text{otherwise } w = 0`, say: 'With β = 1 this is probabilistic PCA. It also shows when a number of the middle is given up: when its direction holds less variance than β times the noise. Then the cloud is the bell curve itself, for every row.' },
  ],
  flow: {
    tex: t`\begin{aligned} \frac{d\mu}{dt} &= -\frac{\partial L}{\partial \mu}, \qquad \frac{d\ell}{dt} = -\frac{\partial L}{\partial \ell} \\ \hat x = w z: \quad \mu(t) &= \mu^{*} + \big( \mu(0) - \mu^{*} \big) e^{-c t}, \qquad c = \frac{w^2}{s^2} + \beta, \quad \mu^{*} = \frac{w\, x}{s^2 c} \\ \sigma^2(t) &= \frac{v^{*}}{1 + \big( v^{*} / \sigma^2(0) - 1 \big) e^{-\beta t / 2}}, \qquad v^{*} = \frac{\beta}{c} \end{aligned}`,
    say: 'Hold the decoder still and let the cloud of one row run downhill. Its centre and the logarithm of its variance follow two equations, and the picture shows them for the decoder of this moment. The arrows are the slopes for number 1 of the middle, with the mean over its draws worked out as a sum over 641 places, while the other numbers stay at their centres. The dashed line is the flow from centre 0 and spread 1, solved with the Runge-Kutta method. The other line is where the encoder really puts the cloud of this row, round by round. With a straight decoder the equations can be solved: the centre comes closer like an exponential, the variance follows an S-curve whose speed depends only on β. Without hidden layers, on the first 400 digits, the drawn flow ended at the log variance −2.584, and the formula says −2.586. With bends there is no formula, and there may be several resting places. The whole training, in which the decoder moves too, has no such solution. The price alone also has a famous equation: if the cloud itself flows downhill, in the sense of Jordan, Kinderlehrer and Otto, it obeys the Fokker-Planck equation, which turns any cloud into the bell curve. Diffusion models use the same one.',
    signs: [['t', 'time of the flow'], [t`\mu^{*}, v^{*}`, 'centre and variance at rest'], ['w', 'weight of the straight decoder'], ['c', 'how steep the valley is for the centre']],
    view: 'flow',
  },
  ways: {
    usual: { say: 'The noise is drawn first, then stretched and moved. So the draw is a plain sum, and the error can walk through it into the encoder.', good: 'In the middle of the training on the digits the variance of the slope was 2.6 to 6.4 times smaller than without the trick, in ten runs.', bad: 'At the start a place costs more than it brings, and numbers may be given up for good. With a middle of 16 two of eight runs gave up all of them, and the others lost between 29 % and 77 % of the held-out digits.' },
    warm: { say: 'The weight of the price rises evenly from 0 during the first half of the steps. First the copies get good, then the clouds have to come together.', good: 'With a middle of 16 the bound on held-out digits was between −61 and −63 in five runs. The usual way ended between −64 and −91 in eight.', bad: 'With a middle of 2 it changes nothing that could be seen: −74.0 against −73.8, means of five starts.' },
    score: { say: 'The encoder is only told how well each draw went, compared with the other rows of the batch. This is how one learns when no slope exists, as in learning by reward.', good: 'It never needs the slope of the second half, so it also works when a place is a choice and not a number.', bad: 'After the same 40 rounds the bound is −80 instead of −74. With the learning rate 0.01 three of twelve runs went astray, to −109, −260 and −3,942.' },
  },
  cost: { train: t`O\Big(T\, n \sum_l n_{l-1} n_l\Big)`, predict: t`O\Big(\sum_l n_{l-1} n_l\Big)`, memory: t`O\Big(n\,d + \sum_l n_{l-1} n_l\Big)`, say: 'The same as a plain autoencoder of this size. The draws and the price add a few products for each row. To make a new row only the second half is needed.' },
  good: [
    'It makes new rows from plain noise, in one walk through half a net.',
    'With 8 numbers in the middle a made digit lies 2.4 of 16 grey steps a point from the nearest real one. From a plain autoencoder, with places drawn from a bell curve fitted to its map, it is 2.7. Real digits lie 2.1 from their nearest neighbour.',
    'The loss can be compared on held-out rows. With the slow price, 2, 4, 8 and 16 numbers reach −74, −65, −61 and −62, so more than 8 bring nothing here.',
    'Each row comes with a spread. It says how surely the row can be placed.',
  ],
  bad: [
    'Its pictures are soft. When several rows fit a place, the copy is their mean. Two numbers lose 48 % of the held-out digits here, a plain autoencoder 42 %.',
    'The bound is not the probability itself. How large the gap is cannot be read from it.',
    'In tables with few columns there is little to gain. On Moons the middle stays nearly unused, with 0.2 nats for a row.',
    'It does not know the classes. A place between a 3 and an 8 gives a picture that is neither.',
  ],
  mistakes: [
    'A price that is too high. With the weight 8 every cloud became the bell curve, and every place gives the same picture: the mean of all digits.',
    'A price of 0. The clouds shrink and drift away, 23 nats for a row, and the bound on held-out digits falls from −74 to −91.',
    'Taking the mean over the columns for the misfit, but the sum over the middle for the price. With 64 points the price then weighs 64 times too much.',
    'Using the plain squared error and forgetting s. That means s² = ½, and it fixes what an error costs against the price without saying so.',
    'Letting the net give σ directly. It may become negative. The logarithm of the variance can be any number.',
    'Comparing losses with different weights of the price. They add up different things, and below 1 the loss is not even a bound. The score on this page always uses 1.',
  ],
  code: {
    numpy: `import numpy as np
from sklearn.datasets import load_digits

X = load_digits().data
Z = (X - X.mean(0)) / np.sqrt(X.var(0).mean())          # one scale for all points
n, d, k = *Z.shape, 2
rng = np.random.default_rng(0)


def layers(*sizes):
    return [[rng.normal(size=(i, o)) * np.sqrt(2 / i), np.zeros(o)] for i, o in zip(sizes, sizes[1:])]


def forward(net, x):
    acts = [x]
    for l, (W, b) in enumerate(net):
        x = x @ W + b
        acts.append(np.maximum(x, 0) if l < len(net) - 1 else x)
        x = acts[-1]
    return acts


def backward(net, acts, delta):                         # slopes of all weights, and of the input
    slopes = []
    for l in reversed(range(len(net))):
        slopes = [acts[l].T @ delta, delta.sum(0)] + slopes
        delta = delta @ net[l][0].T * (acts[l] > 0 if l else 1)
    return slopes, delta


into, back = layers(d, 48, 24, 2 * k), layers(k, 24, 48, d)
r = np.zeros(1)                                         # log of the spread s squared


def loss(x, eps):
    m = len(x)
    enc = forward(into, x)
    mu, log_var = enc[-1][:, :k], enc[-1][:, k:]
    sigma = np.exp(log_var / 2)
    dec = forward(back, mu + sigma * eps)               # the trick
    far, s2 = dec[-1] - x, np.exp(r[0])
    fit = (far ** 2).sum() / m / (2 * s2) + d / 2 * np.log(2 * np.pi * s2)
    price = 0.5 * (mu ** 2 + sigma ** 2 - log_var - 1).sum() / m
    g_back, g_z = backward(back, dec, far / (m * s2))
    g_mu = g_z + mu / m
    g_log_var = g_z * sigma * eps / 2 + (sigma ** 2 - 1) / (2 * m)
    g_into, _ = backward(into, enc, np.hstack([g_mu, g_log_var]))
    g_r = np.array([d / 2 - (far ** 2).sum() / m / (2 * s2)])
    return fit + price, g_into + g_back + [g_r]


P = [p for layer in into + back for p in layer] + [r]
m1, m2 = [np.zeros_like(p) for p in P], [np.zeros_like(p) for p in P]
rounds, size, t = 40, 32, 0
steps = rounds * -(-n // size)
for _ in range(rounds):
    order = rng.permutation(n)
    for i in range(0, n, size):
        x = Z[order[i:i + size]]
        _, G = loss(x, rng.normal(size=(len(x), k)))
        rate = 0.0025 * (1 + np.cos(np.pi * t / steps))  # from 0.005 down to 0
        t += 1
        for p, g, a, c in zip(P, G, m1, m2):            # Adam
            a += 0.1 * (g - a)
            c += 0.001 * (g * g - c)
            p -= rate * (a / (1 - 0.9 ** t)) / (np.sqrt(c / (1 - 0.999 ** t)) + 1e-8)

answer = -float(np.mean([loss(Z, rng.normal(size=(n, k)))[0] for _ in range(10)]))
print('lower bound of log p(x):', round(answer, 2))

new = forward(back, rng.normal(size=(5, k)))[-1]        # five new digits
new = new * np.sqrt(X.var(0).mean()) + X.mean(0)`,
    library: `import torch
from sklearn.datasets import load_digits
from torch import nn
from torch.distributions import Normal, kl_divergence

torch.manual_seed(0)
X = load_digits().data
Z = torch.tensor(X - X.mean(0), dtype=torch.float32)
Z = Z / Z.pow(2).mean().sqrt()                           # one scale for all points
n, d, k = *Z.shape, 2

into = nn.Sequential(nn.Linear(d, 48), nn.ReLU(), nn.Linear(48, 24), nn.ReLU(), nn.Linear(24, 2 * k))
back = nn.Sequential(nn.Linear(k, 24), nn.ReLU(), nn.Linear(24, 48), nn.ReLU(), nn.Linear(48, d))
log_s = nn.Parameter(torch.zeros(1))


def bound(x):
    mu, log_var = into(x).chunk(2, dim=1)
    cloud = Normal(mu, (log_var / 2).exp())
    z = cloud.rsample()                                  # the trick: mu + sigma * noise
    fit = Normal(back(z), log_s.exp()).log_prob(x).sum(1)
    price = kl_divergence(cloud, Normal(0.0, 1.0)).sum(1)
    return (fit - price).mean()


rounds, size = 40, 32
go = torch.optim.Adam([*into.parameters(), *back.parameters(), log_s], lr=0.005)
fall = torch.optim.lr_scheduler.CosineAnnealingLR(go, rounds * -(-n // size))
for _ in range(rounds):
    for x in Z[torch.randperm(n)].split(size):
        go.zero_grad()
        (-bound(x)).backward()
        go.step()
        fall.step()

with torch.no_grad():
    answer = float(sum(bound(Z) for _ in range(10)) / 10)
    new = back(torch.randn(5, k))                        # five new digits, on the scale of Z
print('lower bound of log p(x):', round(answer, 2))`,
    libraryName: 'PyTorch',
    way: 'usual',
    params: { middle: 2, beta: 1, width: 48, depth: 2, act: 'relu', rate: 0.005, rounds: 40, size: 32, scale: 'one' },
    same: 'score',
    gives: 'bound',
    near: 3,
  },
  stage: { sets: ['digits', 'breast-cancer', 'penguins', 'wine', 'swiss-roll'], set: 'digits', way: 'usual', views: ['plane', 'pictures:made', 'pictures', 'pictures:new', 'plane:rows', 'net', 'matrix', 'flow', 'bars:price', 'values'], names: { values: { loss: 'Loss', lost: 'Share lost', kl: 'Price in nats', weight: 'Weight of the price' } }, params: {} },
  large: { server: 'mixture-large' },
  related: ['autoencoder', 'pca', 'diffusion-model', 'gan', 'gaussian-mixture', 'neural-network'],
  sources: [
    { title: 'D. Kingma, M. Welling: Auto-encoding variational Bayes (2013)', url: 'https://arxiv.org/abs/1312.6114' },
    { title: 'D. Rezende, S. Mohamed, D. Wierstra: Stochastic backpropagation and approximate inference in deep generative models (2014)', url: 'https://arxiv.org/abs/1401.4082' },
    { title: 'D. Kingma, M. Welling: An introduction to variational autoencoders (2019)', url: 'https://doi.org/10.1561/2200000056' },
    { title: 'S. Mohamed and others: Monte Carlo gradient estimation in machine learning (2019)', url: 'https://arxiv.org/abs/1906.10652' },
    { title: 'S. Bowman and others: Generating sentences from a continuous space, with a price that comes in slowly (2015)', url: 'https://arxiv.org/abs/1511.06349' },
    { title: 'J. Lucas and others: Don\'t blame the ELBO! A linear VAE perspective on posterior collapse (2019)', url: 'https://arxiv.org/abs/1911.02469' },
    { title: 'O. Rybkin, K. Daniilidis, S. Levine: Simple and effective VAE training with calibrated decoders (2020)', url: 'https://arxiv.org/abs/2006.13202' },
    { title: 'M. Tipping, C. Bishop: Probabilistic principal component analysis (1999)', url: 'https://doi.org/10.1111/1467-9868.00196' },
    { title: 'R. Jordan, D. Kinderlehrer, F. Otto: The variational formulation of the Fokker-Planck equation (1998)', url: 'https://doi.org/10.1137/S0036141096303359' },
  ],
};
