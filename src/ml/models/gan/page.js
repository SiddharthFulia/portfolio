const t = String.raw;

export default {
  slug: 'gan',
  title: 'Generative adversarial network',
  also: ['GAN', 'Adversarial training'],
  family: 'making',
  level: 3,
  about: 'Two nets against each other: one makes rows from noise, the other tries to tell them from real ones.',
  idea: [
    'You have pictures or rows and want new ones of the same kind. A generative adversarial network trains two nets for this. The maker turns random numbers into a row. The judge looks at a row and says how likely it is to be real.',
    'They take turns. The judge learns to tell the real rows from the made ones. Then the maker learns from the judge: the slope of the judge says for every made row in which direction it would look more real. The maker never sees a real row itself.',
    'When the made rows lie exactly like the real ones, the best judge can only guess. The way there is not a walk downhill, because the two pull in opposite directions. They can circle around each other, and the maker can forget whole groups. This page shows that on purpose, and then the cure.',
  ],
  phases: [
    { id: 'start', title: 'Random weights', say: 'Both nets begin with random weights. The maker bends a cloud of noise a little, and the made rows lie anywhere. All rows are brought to one scale first: distances and slopes count in deviations of the columns, for pictures in halves of the range of a pixel.', eq: ['made'] },
    { id: 'judge', title: 'The judge learns', say: 'The judge gets a batch of real rows and a batch of made ones, and takes a step towards telling them apart. The colour behind the rows is its opinion of every place.', eq: ['value', 'squares', 'earth'] },
    { id: 'slope', title: 'Keep the judge smooth', say: 'A penalty looks at the slope of the judge by its input. For three of the ways it pulls the slope at the real rows towards 0, for Wasserstein it pulls the slope between real and made rows towards 1.', eq: ['calm', 'hold'] },
    { id: 'maker', title: 'The maker learns', say: 'The slope of the judge at each made row is an arrow: this way you would look more real. The chain rule carries all arrows back into the weights of the maker.', eq: ['makerSlope', 'squares', 'earth'] },
    { id: 'forget', title: 'Groups are forgotten', say: 'Here the judge learns ten times slower than the maker, and has no penalty. The maker runs to the one place that the judge likes best just now. By the time the judge has noticed, the maker moves on, and most made rows move with it. This is called mode collapse.', eq: ['groups'] },
    { id: 'cure', title: 'The cure', say: 'The judge gets its full speed and its penalty back. Now it notices at once where too many made rows lie, and its smooth slope points to the groups that are missing.', eq: ['calm', 'hold'] },
    { id: 'play', title: 'The game goes on', say: 'Judge and maker take turns, with a learning rate that slowly falls. The distance, the rows that fit and the groups are measured by comparing rows, not by asking the judge.', eq: ['distance'] },
    { id: 'done', title: 'Keep the best maker', say: 'The made rows never stand quite still, and the last round is often not the best. So the maker with the smallest distance is kept. Once it is smaller than between two samples of real rows, the rows that fit and that are reached decide.', eq: ['distance'] },
  ],
  math: [
    { id: 'made', title: 'A made row', tex: t`x = G_\theta(z), \qquad z \sim \mathcal{N}(0, I)`, say: 'Noise goes in, a row comes out. Nearby noise gives nearby rows, so the maker is a bent sheet of noise.', signs: [['z', 'the random numbers for one row'], ['G(z)', 'the made row'], ['x', 'a row'], [t`\theta`, 'weights of the maker'], [t`\mathcal{N}(0, I)`, 'the normal distribution']] },
    { id: 'value', title: 'The game', tex: t`\min_G \max_D V, \quad V = \mathbb{E}_{x \sim p} \log D(x) + \mathbb{E}_{z} \log \bigl( 1 - D(G(z)) \bigr), \quad D = \sigma(s), \quad L_D = -V`, say: 'V is large when the judge gives real rows a chance near 1 and made rows a chance near 0. The judge pushes V up, the maker pushes it down.', signs: [['V', 'the value of the game'], ['D(x)', 'how likely the judge holds a real row to be real'], ['D(G(z))', 'the same for a made row'], ['L_D', 'loss of the judge, without the penalty'], ['s', 'the plain number that the net of the judge gives'], [t`\sigma(s)`, '1 / (1 + e⁻ˢ), squeezes any number between 0 and 1'], ['p', 'the distribution of the real rows']] },
    { id: 'best', title: 'The best judge', tex: t`D^*(x) = \frac{p(x)}{p(x) + q(x)}`, say: 'It compares how dense the real and the made rows lie at this place. Where both are equally dense it says one half. Where neither has any rows, every answer is as good.', signs: [['p(x)', 'density of the real rows'], ['q(x)', 'density of the made rows']] },
    { id: 'js', title: 'What the maker then makes small', tex: t`V(D^*, G) = -\log 4 + 2\, \mathrm{JS}(p \,\|\, q), \qquad \mathrm{JS}(p \,\|\, q) = \tfrac{1}{2} \mathrm{KL}\!\left( p \,\Big\|\, \tfrac{p + q}{2} \right) + \tfrac{1}{2} \mathrm{KL}\!\left( q \,\Big\|\, \tfrac{p + q}{2} \right)`, say: 'The Jensen-Shannon divergence says how different two distributions are: 0 when they are the same, and never more than log 2. So when the made rows lie exactly like the real ones, the best judge still has a loss of log 4, which is 1.39, and not 0.', signs: [[t`\mathrm{JS}`, 'Jensen-Shannon divergence, its root is a true distance'], [t`\mathrm{KL}(p \,\|\, m)`, 'mean of log(p/m) over rows from p']] },
    { id: 'makerSlope', title: 'The slope for the maker', tex: t`\frac{\partial L_G}{\partial s} = \underbrace{-D(G(z))}_{\text{original}} \quad \text{or} \quad \underbrace{-\bigl( 1 - D(G(z)) \bigr)}_{\text{non-saturating}}, \qquad \nabla_\theta L_G = \mathbb{E}_z \left[ \frac{\partial L_G}{\partial s}\, \frac{\partial G_\theta(z)}{\partial \theta}^{\!\top} \nabla_x s \right]`, say: 'Both losses send a made row in the same direction. They differ in strength: when the judge is sure that a row is made, the original loss hardly pulls, the other one pulls with full strength.', signs: [['L_G', 'loss of the maker'], [t`\nabla_x s`, 'slope of the judge at the made row'], [t`\partial G / \partial \theta`, 'how the row moves with each weight']] },
    { id: 'squares', title: 'Least squares', tex: t`L_D = \tfrac{1}{2} \mathbb{E}_x (s(x) - 1)^2 + \tfrac{1}{2} \mathbb{E}_z\, s(G(z))^2, \qquad L_G = \tfrac{1}{2} \mathbb{E}_z (s(G(z)) - 1)^2`, say: 'The judge aims at 1 for real and at 0 for made rows. A made row that is far on the wrong side is pulled all the more.', signs: [['s(x)', 'number of the judge for a real row'], ['s(G(z))', 'number of the judge for a made row'], ['L_D', 'loss of the judge, without the penalty'], ['L_G', 'loss of the maker']] },
    { id: 'earth', title: 'Wasserstein', tex: t`W(p, q) = \max_{\lVert \nabla s \rVert \le 1} \mathbb{E}_x\, s(x) - \mathbb{E}_z\, s(G(z)), \qquad L_D = -W, \qquad L_G = -\mathbb{E}_z\, s(G(z))`, say: 'How much has to be carried how far to turn one distribution into the other. Of all judges whose slope is nowhere steeper than 1, the best one reads that off as a difference of two means.', signs: [['W', 'the Wasserstein distance, also called earth mover\'s distance'], ['s(x)', 'number of the judge for a real row'], ['s(G(z))', 'number of the judge for a made row'], ['L_D', 'loss of the judge, without the penalty'], ['L_G', 'loss of the maker']] },
    { id: 'hold', title: 'The gradient penalty', tex: t`L_D \leftarrow L_D + \lambda\, \mathbb{E}_{\hat x} \left( \lVert \nabla_{\hat x} s(\hat x) \rVert - 1 \right)^2, \qquad \hat x = \varepsilon\, x + (1 - \varepsilon)\, G(z)`, say: 'The rule about the slope is asked for at random places between a real and a made row.', signs: [[t`\lambda`, 'strength of the penalty'], [t`\lVert \nabla_{\hat x} s(\hat x) \rVert`, 'length of the slope there, in the run its mean over the batch'], [t`\hat x`, 'a place between a real and a made row'], [t`\varepsilon`, 'a random number between 0 and 1']] },
    { id: 'calm', title: 'The penalty at the real rows', tex: t`L_D \leftarrow L_D + \frac{\gamma}{2}\, \mathbb{E}_{x \sim p} \lVert \nabla_x s(x) \rVert^2`, say: 'Where the real rows lie, the judge should be flat. Then a made row that has arrived is not pushed away again. This penalty is also called R1.', signs: [[t`\gamma`, 'strength of the penalty'], [t`\lVert \nabla_x s(x) \rVert`, 'length of the slope at a real row, in the run its mean over the batch']] },
    { id: 'step', title: 'One step', tex: t`\theta \leftarrow \theta - \eta\, \frac{\hat m}{\sqrt{\hat v} + 10^{-8}}`, say: 'Both nets learn with Adam: the running mean of the gradient, divided by the root of its running mean square. The rate falls in a straight line to a tenth.', signs: [[t`\eta`, 'learning rate'], [t`\hat m`, 'running mean of the gradient, with β₁ = 0.5, for Wasserstein 0'], [t`\hat v`, 'running mean of its square, with β₂ = 0.9']] },
    { id: 'distance', title: 'How far the made rows are off', tex: t`\mathrm{SW} = \frac{1}{R} \sum_{r=1}^{R} \frac{1}{m} \sum_{i=1}^{m} \bigl| (X w_r)_{(i)} - (\hat X w_r)_{(i)} \bigr|`, say: 'Look at all rows along one direction, sort the real and the made ones, and compare them place by place. On a line this is the least that has to be moved. The mean over many directions is the sliced Wasserstein distance.', signs: [[t`\mathrm{SW}`, 'distance between made and real rows'], ['w_r', 'direction r, of length 1'], [t`\hat X`, 'the made rows'], ['{}_{(i)}', 'the i-th smallest value']] },
    { id: 'groups', title: 'Groups found', tex: t`K = \sum_{c} \left[\, q_c \ge \tfrac{1}{4}\, p_c \,\right]`, say: 'A made row fits when it lies as near to a real row as the fifth neighbour of that row does. A group counts as found when a quarter of its fair share of rows fits there. Training never sees the groups, only this count does.', signs: [['K', 'number of groups found'], ['q_c', 'share of the made rows that fit and are nearest to group c'], ['p_c', 'share of the real rows in group c']] },
  ],
  derive: [
    { tex: t`V(D, G) = \int p(x) \log D(x) + q(x) \log \bigl( 1 - D(x) \bigr)\, dx`, say: 'Write both means as integrals over the rows x. The made rows have some density q, which belongs to the maker.' },
    { tex: t`\frac{\partial}{\partial D} \Bigl[ p \log D + q \log (1 - D) \Bigr] = \frac{p}{D} - \frac{q}{1 - D} = 0 \;\Longrightarrow\; p (1 - D) = q D \;\Longrightarrow\; D^* = \frac{p}{p + q}`, say: 'With a fixed maker the judge may choose D at every place x for itself. So where both kinds of rows lie, the derivative has to be 0.' },
    { tex: t`\frac{\partial^2}{\partial D^2} \Bigl[ p \log D + q \log (1 - D) \Bigr] = -\frac{p}{D^2} - \frac{q}{(1 - D)^2} < 0`, say: 'Where rows lie the curve bends downwards, so this is its one highest point. With only real or only made rows at a place the formula still holds: the best D sits at the edge, 1 or 0.' },
    { tex: t`V(D^*, G) = \int p \log \frac{p}{p + q} + q \log \frac{q}{p + q}\, dx = -\log 4 + \int p \log \frac{p}{(p + q)/2} + q \log \frac{q}{(p + q)/2}\, dx`, say: 'Put the best judge in. Then take a factor one half out of each logarithm: that gives minus log 2 twice.' },
    { tex: t`V(D^*, G) = -\log 4 + \mathrm{KL}\!\left( p \,\Big\|\, \tfrac{p+q}{2} \right) + \mathrm{KL}\!\left( q \,\Big\|\, \tfrac{p+q}{2} \right) = -\log 4 + 2\, \mathrm{JS}(p \,\|\, q) \ge -\log 4`, say: 'What remains are two KL divergences. Neither can be negative, and both are 0 only for p = q. So against the best judge the best maker copies the real distribution, if its net is able to.' },
    { tex: t`\frac{\partial}{\partial s} \log \sigma(s) = 1 - \sigma(s), \qquad \frac{\partial}{\partial s} \log \bigl( 1 - \sigma(s) \bigr) = -\sigma(s)`, say: 'For the gradients write the judge as D = σ(s). These two derivatives are all that is needed.' },
    { tex: t`\nabla_\phi V = \mathbb{E}_x \bigl[ (1 - D(x))\, \nabla_\phi s(x) \bigr] - \mathbb{E}_z \bigl[ D(G(z))\, \nabla_\phi s(G(z)) \bigr]`, say: 'The gradient of the judge with weights φ. Real rows pull s up, made rows pull it down, each as strongly as the judge is wrong about it.' },
    { tex: t`\nabla_\theta V = -\mathbb{E}_z \left[ D(G_\theta(z))\, \frac{\partial G_\theta(z)}{\partial \theta}^{\!\top} \nabla_x s \right]`, say: 'The gradient of the maker. It goes through the judge first and then through the maker. The factor D is the trouble: early on the judge is sure, D is almost 0, and nothing arrives.' },
    { tex: t`L_G = -\mathbb{E}_z \log D(G_\theta(z)), \qquad \nabla_\theta L_G = -\mathbb{E}_z \left[ \bigl( 1 - D(G_\theta(z)) \bigr)\, \frac{\partial G_\theta(z)}{\partial \theta}^{\!\top} \nabla_x s \right]`, say: 'The non-saturating loss makes the chance to pass as real large, not the chance to be caught small. The factor is now almost 1 just when the judge is sure. The point of rest is the same.' },
    { tex: t`\frac{\partial}{\partial \phi}\, \frac{\gamma}{2} \lVert \nabla_x s \rVert^2 = \gamma \left( \frac{\partial^2 s}{\partial x\, \partial \phi} \right)^{\!\top} \nabla_x s`, say: 'A penalty on a slope needs the slope of a slope. In a net with bent lines as units the slope by the input is a product of weights, so it can be written down and derived like any other output.' },
  ],
  flow: {
    tex: t`\frac{dx}{dt} = -\frac{\partial V}{\partial x}, \quad \frac{dy}{dt} = +\frac{\partial V}{\partial y}, \qquad V = x y \;\Longrightarrow\; \begin{aligned} \dot x &= -y \\ \dot y &= x \end{aligned} \;\Longrightarrow\; \frac{d}{dt} (x^2 + y^2) = -2xy + 2xy = 0`,
    say: 'Training a GAN is two flows at once: the maker goes down, the judge goes up. The smallest example has one real row at 0, a maker that makes the single row x, and a judge that gives a row u the number −y·u, so the Wasserstein value is V = xy. The exact solution is a circle around the point of rest: from any other start it never arrives. Euler steps of size h for both at once make it worse, since each one multiplies x² + y² by 1 + h², and the path winds outwards. One after the other, as the training here does it, x² + y² + hxy keeps its value and the path stays on an ellipse. The penalty at the real rows adds the term −γy to the judge. Then the sum of the squares falls as −2γy², and the path winds inwards. The Wasserstein penalty pulls the length of the slope to 1 and not to 0, so its path finds no rest and goes on around it. The picture shows the penalty of the chosen way, for Wasserstein with λ up to 0.4, and h = 0.15, one step for each frame.',
    signs: [['x', 'the one number of the maker'], ['y', 'the one number of the judge'], ['V', 'value of the game'], ['t', 'time of the flow'], [t`\dot x`, 'the derivative dx/dt']],
    view: 'flow',
  },
  ways: {
    nonsaturating: { say: 'The judge learns as in the original game. The maker makes −log D(G(z)) small, so it is pulled most where the judge is surest. The first paper on GANs already advises it for the early rounds.', good: 'With a judge that is far too strong (five steps at five times the speed, rate 0.002, no penalty) it still found 4.0 of 8 groups in 1,000 rounds, the original loss 1.5. Both are means over 40 starts.', bad: 'Against the best judge its slope belongs to KL(q‖p) − 2 JS(p‖q). The second part has the wrong sign, and the first forgives a maker that leaves groups out.' },
    original: { say: 'One number V for both, the judge pushes it up and the maker pushes it down. Against a perfect judge this makes the Jensen-Shannon divergence small.', good: 'The best judge and the Jensen-Shannon divergence are derived for this loss. With the penalty it keeps up with the others: 7.93 of 8 groups in the mean of 40 starts.', bad: 'When the judge is sure, the slope for the maker is almost 0. Without the penalty it found 7.1 of 8 groups, and 5.6 when groups were forgotten on purpose first.' },
    squares: { say: 'Plain squared errors take the place of the logarithms. The slope grows with the distance from the target, so it does not die out for rows the judge is sure about.', good: 'Nothing is squeezed, and the formulas are the shortest. Over 40 starts it found 7.90 of 8 groups, and 78 % of its made rows fitted.', bad: 'Without the penalty the 40 starts gave 7.2 of 8 groups. And the judge gives no probability.' },
    wasserstein: { say: 'The judge gives a plain number. As long as its slope stays at most 1, the difference of its means is a distance that also works when real and made rows do not overlap at all. The penalty asks for the slope.', good: 'The maker gets a slope however sure the judge is. 40 starts found 7.98 of 8 groups on average.', bad: 'The slope has to be derived at a third set of places in each round, which took about 1.2 times as long here. And its loss is a distance only while the slope stays near 1: with λ = 0.1 it was 1.3 to 1.9 in the middle of three runs.' },
  },
  cost: { train: t`O(T\,m\,(k\,|\phi| + |\theta|))`, predict: t`O(|\theta|)`, memory: t`O(|\theta| + |\phi| + n\,d)`, say: 'T rounds with m rows in a batch, k steps of the judge in each, and as much work for each row as the nets have weights. The number of rows in the data plays no part. To make a row takes one pass through the maker.' },
  good: [
    'A new row comes out of one single pass through the maker. Diffusion models usually need many passes for each row.',
    'Nothing has to be said about the form of the distribution. The judge finds out what makes a row look real.',
    'The maker gives a map from noise to rows without jumps. You can walk through it, see the question below the run.',
    'Few numbers of noise are enough. On the small digits 8 of them gave 9.6 of the 10 digits in the mean of 20 starts, with 2 it was 5.3.',
  ],
  bad: [
    'Training is a game and no descent. There is no promise that it arrives, and small changes of a setting can spoil it: with a learning rate of 0.03 the non-saturating loss found 4.8 of 8 groups on average, with 0.005 it found 7.95.',
    'Groups can be forgotten without any sign in the losses.',
    'It can\'t say how likely a given row is. The judge only compares with the made rows it has seen.',
    'Sharp edges between groups are hard: the sheet of noise does not tear, so some of the noise lands on the way between two groups.',
  ],
  mistakes: [
    'Reading the losses as progress. A judge with a loss near log 4, which is 1.39, may have a perfect maker before it, or may just be weak. Measure the made rows.',
    'Looking at a few nice made rows only. Ask also how many real rows are reached: a maker that always gives the same good row fits by 100 % and covers almost nothing.',
    'Leaving out the penalty. The non-saturating loss found 7.95 of 8 groups with it and 6.8 without, and after forgetting on purpose 7.85 and 6.7. All numbers in this list are means over 40 starts on the ring, the others without forgetting on purpose.',
    'A judge that learns too slowly. At 0.3 times the speed of the maker and without a penalty only 5.5 of 8 groups were found, at 3 times the speed 6.8.',
    'Too few numbers of noise. With a single one the maker can only draw a line: 43 % of the real rows were reached, with two 72 %.',
    'Stopping early. After 500 rounds 47 % of the made rows fitted, after 2,000 rounds 76 %.',
    'Keeping the last maker without a look. In most runs the best one came before the last round.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(4)
angle = 2 * np.pi * np.arange(400) / 8                # eight groups on a circle
X = 2 * np.c_[np.cos(angle), np.sin(angle)] + rng.normal(0, 0.1, (400, 2))
Z = (X - X.mean(0)) / X.std(0)
width, m, rounds, rate, gamma = 32, 32, 2000, 0.005, 0.1

def make_net(a, b):                                   # three tables of weights, then the offsets
    sizes = [(a, width), (width, width), (width, b)]
    return [rng.normal(0, (2 / i) ** 0.5, (i, o)) for i, o in sizes] + [np.zeros(o) for _, o in sizes]

def forward(net, x, low):                             # low: the slope of a unit below zero
    A, B, C, a, b, c = net
    h1 = x @ A + a; s1 = np.where(h1 > 0, 1, low); h1 = h1 * s1
    h2 = h1 @ B + b; s2 = np.where(h2 > 0, 1, low); h2 = h2 * s2
    return h2 @ C + c, (x, h1, h2, s1, s2)

def backward(net, memory, e):                         # e: slope of the loss by the output
    A, B, C, *_ = net
    x, h1, h2, s1, s2 = memory
    e2 = e @ C.T * s2
    e1 = e2 @ B.T * s1
    return [x.T @ e1, h1.T @ e2, h2.T @ e, e1.sum(0), e2.sum(0), e.sum(0)], e1 @ A.T

def penalty(net, memory):                             # slopes of gamma/2 times the mean of |ds/dx|^2
    A, B, C, *_ = net
    s1, s2 = memory[3:]
    u = C.T * s2
    v = u @ B.T * s1
    g = v @ A.T                                       # ds/dx of every row
    w = g @ A * s1
    return [gamma / m * t for t in (g.T @ v, w.T @ u, (w @ B * s2).sum(0)[:, None])]

def adam(net):
    first, second, t = [0] * 6, [0] * 6, [0]
    def step(slopes, rate):
        t[0] += 1
        for i, g in enumerate(slopes):
            first[i] = 0.5 * first[i] + 0.5 * g
            second[i] = 0.9 * second[i] + 0.1 * g * g
            net[i] -= rate * first[i] / (1 - 0.5 ** t[0]) / (np.sqrt(second[i] / (1 - 0.9 ** t[0])) + 1e-8)
    return step

sigmoid = lambda s: 1 / (1 + np.exp(-s))
G, D = make_net(2, 2), make_net(2, 1)
step_G, step_D = adam(G), adam(D)
for k in range(rounds):
    fall = 1 - 0.9 * k / rounds
    real, made = Z[rng.integers(400, size=m)], forward(G, rng.normal(size=(m, 2)), 0)[0]
    s, seen = forward(D, real, 0.2)
    up, _ = backward(D, seen, -(1 - sigmoid(s)) / m)          # -log D(x)
    flat = penalty(D, seen) + [0, 0, 0]
    s, seen = forward(D, made, 0.2)
    down, _ = backward(D, seen, sigmoid(s) / m)               # -log(1 - D(G(z)))
    step_D([a + b + c for a, b, c in zip(up, down, flat)], 3 * rate * fall)
    made, memory = forward(G, rng.normal(size=(m, 2)), 0)
    s, seen = forward(D, made, 0.2)
    _, pull = backward(D, seen, -(1 - sigmoid(s)) / m)        # -log D(G(z)), down to the made rows
    slopes, _ = backward(G, memory, pull)
    step_G(slopes, rate * fall)

made = forward(G, rng.normal(size=(400, 2)), 0)[0]
turn = np.pi * np.arange(16) / 16
ways = np.array([np.cos(turn), np.sin(turn)])
answer = np.abs(np.sort(made @ ways, 0) - np.sort(Z @ ways, 0)).mean()
groups = 2 * np.c_[np.cos(angle[:8]), np.sin(angle[:8])]
near = np.linalg.norm((made * X.std(0) + X.mean(0))[:, None] - groups, axis=2)
print('distance to the real rows:', answer.round(3))
print('made rows close to each group:', np.bincount(near.argmin(1)[near.min(1) < 0.3], minlength=8))`,
    library: `import numpy as np
import torch
from torch import nn
from torch.nn.functional import softplus

rng = np.random.default_rng(4)
torch.manual_seed(0)
angle = 2 * np.pi * np.arange(400) / 8
X = 2 * np.c_[np.cos(angle), np.sin(angle)] + rng.normal(0, 0.1, (400, 2))
Z = torch.tensor((X - X.mean(0)) / X.std(0), dtype=torch.float32)

G = nn.Sequential(nn.Linear(2, 32), nn.ReLU(), nn.Linear(32, 32), nn.ReLU(), nn.Linear(32, 2))
D = nn.Sequential(nn.Linear(2, 32), nn.LeakyReLU(0.2), nn.Linear(32, 32), nn.LeakyReLU(0.2), nn.Linear(32, 1))
step_G = torch.optim.Adam(G.parameters(), lr=0.005, betas=(0.5, 0.9))
step_D = torch.optim.Adam(D.parameters(), lr=0.015, betas=(0.5, 0.9))
falls = [torch.optim.lr_scheduler.LinearLR(s, 1, 0.1, 2000) for s in (step_G, step_D)]

for _ in range(2000):
    real = Z[torch.randint(400, (32,))].requires_grad_()
    made = G(torch.randn(32, 2)).detach()
    s = D(real)
    slope, = torch.autograd.grad(s.sum(), real, create_graph=True)      # may be derived once more
    loss_D = softplus(-s).mean() + softplus(D(made)).mean() + 0.1 / 2 * (slope ** 2).sum(1).mean()
    step_D.zero_grad()
    loss_D.backward()
    step_D.step()

    loss_G = softplus(-D(G(torch.randn(32, 2)))).mean()                 # -log D(G(z))
    step_G.zero_grad()
    loss_G.backward()
    step_G.step()
    for fall in falls:
        fall.step()

with torch.no_grad():
    made = G(torch.randn(400, 2))
turn = torch.pi * torch.arange(16) / 16
ways = torch.stack([turn.cos(), turn.sin()])
answer = ((made @ ways).sort(0).values - (Z @ ways).sort(0).values).abs().mean()
print('distance to the real rows:', round(answer.item(), 3))`,
    libraryName: 'PyTorch',
    way: 'nonsaturating',
    params: { rounds: 2000, rate: 0.005, lead: 3, turns: 1, calm: 0.1, noise: 2, width: 32, size: 32, trap: false },
    gives: 'distance',
    same: 'score',
    near: 0.02,
  },
  stage: {
    sets: ['ring-of-eight', 'moons', 'digits'], set: 'ring-of-eight', way: 'nonsaturating', show: [0, 1], params: { trap: true },
    views: ['plane', 'pictures', 'bars', 'flow', 'plane:sheet', 'values'],
    names: { classes: ['real', 'made'], values: { distance: 'Distance to the real rows', groups: 'Groups found', fits: 'Share that fits', covered: 'Share of real rows reached', judge: 'Loss of the judge', maker: 'Loss of the maker' } },
  },
  large: { server: 'mixture-large' },
  related: ['diffusion-model', 'flow-matching', 'variational-autoencoder', 'neural-network', 'autoencoder'],
  sources: [
    { title: 'I. Goodfellow and others: Generative adversarial networks (2014)', url: 'https://arxiv.org/abs/1406.2661' },
    { title: 'M. Arjovsky, L. Bottou: Towards principled methods for training generative adversarial networks (2017)', url: 'https://arxiv.org/abs/1701.04862' },
    { title: 'X. Mao and others: Least squares generative adversarial networks (2016)', url: 'https://arxiv.org/abs/1611.04076' },
    { title: 'M. Arjovsky, S. Chintala, L. Bottou: Wasserstein GAN (2017)', url: 'https://arxiv.org/abs/1701.07875' },
    { title: 'I. Gulrajani and others: Improved training of Wasserstein GANs (2017)', url: 'https://arxiv.org/abs/1704.00028' },
    { title: 'L. Mescheder, A. Geiger, S. Nowozin: Which training methods for GANs do actually converge? (2018)', url: 'https://arxiv.org/abs/1801.04406' },
    { title: 'L. Metz and others: Unrolled generative adversarial networks (2016)', url: 'https://arxiv.org/abs/1611.02163' },
    { title: 'M. Naeem and others: Reliable fidelity and diversity metrics for generative models (2020)', url: 'https://arxiv.org/abs/2002.09797' },
  ],
};
