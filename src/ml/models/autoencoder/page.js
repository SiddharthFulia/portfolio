const t = String.raw;

export default {
  slug: 'autoencoder',
  title: 'Autoencoder',
  also: ['Auto-association net', 'Bottleneck network'],
  family: 'neural',
  level: 2,
  about: 'A net that must give back its own input through a narrow middle, and so learns what is worth keeping.',
  idea: [
    'Copying a row is easy, unless there is a narrow place on the way. An autoencoder sends each row through a middle layer of only a few numbers and then tries to build the whole row again from them. The right answer is the row itself, so nobody has to label anything.',
    'With two numbers for a picture of 64 points most of it cannot pass. The net has to find out what matters: here which digit it is and how it is drawn. Pictures that look alike land near each other in the middle, and that makes a map.',
    'The map works in both directions. Every row has a place on it, and every place on it can be turned into a row by the second half of the net, also places where no row lies. A row that is rebuilt badly is a row unlike the others, and that finds strange ones.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All weights are small random numbers. The copies are about as good as giving the mean row every time, so the whole variation is lost.', eq: ['objective'] },
    { id: 'spoil', title: 'Add noise', say: 'The net is shown a spoiled row, and has to give back the clean one. Copying the input is then the wrong answer, even if the middle were wide.', eq: ['noise'], ways: ['noisy'] },
    { id: 'squeeze', title: 'Squeeze', say: 'The first half of the net makes few numbers out of many. Whatever they don\'t hold is gone, the second half never sees the row itself.', eq: ['encoder'] },
    { id: 'rebuild', title: 'Rebuild', say: 'The second half makes a whole row out of these numbers. The difference to the real row is the error.', eq: ['decoder', 'objective'] },
    { id: 'blame', title: 'Send the error back', say: 'The error walks back through both halves. In the middle it says in which direction the place of this row should move, so that the copy gets better.', eq: ['delta', 'slopes'] },
    { id: 'learn', title: 'Learn', say: 'All weights take a step against their slope. On the map rows with the same look come together, and the copies get sharper.', eq: ['adam', 'descent', 'sparse'] },
    { id: 'compare', title: 'Compare with PCA', say: 'Without bends the best plane is known: that of the main directions. The net never saw it, and is now measured against it.', eq: ['same'], ways: ['linear'] },
    { id: 'strange', title: 'Find strange rows', say: 'Every row goes through once more. The ones with the worst copies come first in the list.', eq: ['strange'] },
    { id: 'done', title: 'Done', say: 'The first half gives each new row its place, the second half makes a row for each place. Walk over the map and look what it draws.', eq: ['objective'] },
  ],
  math: [
    { id: 'objective', title: 'What is made small', tex: t`L(\theta) = \frac{1}{n\,V} \sum_{i=1}^{n} \lVert g(f(x_i)) - x_i \rVert^2, \qquad V = \frac{1}{n} \sum_{i=1}^{n} \lVert x_i \rVert^2`, say: 'The mean squared distance between rows and copies, as a share of the whole variation. 1 is as bad as giving the mean row each time, 0 is a perfect copy. The share of PCA can be read on the same scale.', signs: [['x_i', 'row i, mean 0 in every column, brought to one scale'], ['f', 'encoder, the first half of the net'], ['g', 'decoder, the second half'], ['V', 'mean squared length of a row, the whole variation'], [t`\theta`, 'all weights and fixed numbers of both halves']] },
    { id: 'encoder', title: 'The way to the middle', tex: t`z = f(x) = h_E W_E + b_E, \qquad h_E = \varphi(\cdots \varphi(x W_1 + b_1) \cdots), \qquad z \in \mathbb R^{k}`, say: 'Some layers with a bend, and a last one without. The k numbers of z are all that is left of the row.', signs: [['z', 'the numbers of the middle layer, the place on the map'], ['k', 'width of the middle'], [t`\varphi`, 'the bend, for example ReLU'], ['h_E', 'what the last hidden layer before the middle gives']] },
    { id: 'decoder', title: 'The way back', tex: t`\hat x = g(z) = h_D W_D + b_D, \qquad h_D = \varphi(\cdots \varphi(z W'_1 + b'_1) \cdots), \qquad \hat x \in \mathbb R^{d}`, say: 'The same layers the other way around. Without any bend it is one table of weights, and all copies lie on a plane. With bends they lie on a curved sheet.', signs: [[t`\hat x`, 'the copy'], ['d', 'number of columns'], ['h_D', 'what the last hidden layer before the copy gives']] },
    { id: 'delta', title: 'The error in the middle', tex: t`\frac{\partial L}{\partial \hat x_{ij}} = \frac{2}{nV} (\hat x_{ij} - x_{ij}), \qquad \frac{\partial L}{\partial z_{iq}} = \sum_{j=1}^{d} \frac{\partial L}{\partial \hat x_{ij}}\, \frac{\partial \hat x_{ij}}{\partial z_{iq}}`, say: 'The error of the copy, seen through the decoder. It is the pull on the place of row i: where should it lie, so that the decoder draws it better?', signs: [['z_{iq}', 'number q of the middle for row i'], [t`\partial \hat x_{ij} / \partial z_{iq}`, 'how column j of the copy changes when the place moves along number q']] },
    { id: 'slopes', title: 'The slopes of the weights around the middle', tex: t`\frac{\partial L}{\partial W'_1} = z^{\top} \frac{\partial L}{\partial s'_1}, \qquad \frac{\partial L}{\partial W_E} = h_E^{\top}\, \frac{\partial L}{\partial z}, \qquad \frac{\partial L}{\partial b_E} = \mathbf 1^{\top} \frac{\partial L}{\partial z}`, say: 'For all rows of a batch at once. Each weight gets what came in, times the error that came out. All other layers follow the same pattern, as in every net.', signs: [["s'_1", "the sums of the first layer after the middle, before its bend"], [t`\mathbf 1`, 'a column of ones']] },
    { id: 'adam', title: 'The step', tex: t`\begin{aligned} m &\leftarrow \beta_1 m + (1 - \beta_1) g, & s &\leftarrow \beta_2 s + (1 - \beta_2) g^2 \\ \theta &\leftarrow \theta - \eta_t \frac{m / (1 - \beta_1^t)}{\sqrt{s / (1 - \beta_2^t)} + \varepsilon}, & \eta_t &= \frac{\eta}{2} \Big( 1 + \cos \frac{\pi (t - 1)}{N} \Big) \end{aligned}`, say: 'Adam: each weight moves by its mean slope divided by the usual size of it. The learning rate falls to 0 along a cosine.', signs: [['g', 'slope of the loss on this batch'], ['m, s', 'running means of the slope and of its square'], [t`\eta_t`, 'learning rate at step t of N'], [t`\beta_1, \beta_2, \varepsilon`, '0.9, 0.999 and 0.00000001']] },
    { id: 'descent', title: 'The step without bends', tex: t`W \leftarrow W - \eta\, \Sigma\, (W D - I)\, D^{\top}, \qquad D \leftarrow D - \eta\, W^{\top} \Sigma\, (W D - I), \qquad \Sigma = \frac{1}{n} X^{\top} X`, say: 'Plain gradient descent on all rows, with the slopes of V L / 2, which is lowest in the same place. Only the table Σ of the rows is needed, so a step costs the same for a hundred rows and for a million.', signs: [['W', 'weights to the middle, d × k'], ['D', 'weights back, k × d'], [t`\Sigma`, 'how the columns vary together'], ['I', 'the table that changes nothing'], [t`\eta`, 'learning rate']] },
    { id: 'same', title: 'The best plane', tex: t`\min_{W, D} L = 1 - \frac{\lambda_1 + \dots + \lambda_k}{\lambda_1 + \dots + \lambda_d}, \qquad W D = \sum_{j=1}^{k} v_j v_j^{\top}`, say: 'No net without bends can lose less than PCA with k directions. The best one projects on exactly the same plane, as long as direction k varies more than direction k + 1. The two weight tables themselves are not fixed: any turn or stretch in the middle that is undone on the way back gives the same copies.', signs: [[t`\lambda_j, v_j`, 'the variances and directions of PCA, the largest first'], ['angle', 'greatest angle between the plane of the net and that of PCA']] },
    { id: 'noise', title: 'Noise on the input', tex: t`\tilde x = x + \sigma \varepsilon, \quad \varepsilon \sim \mathcal N(0, I), \qquad L = \frac{1}{nV} \sum_i \lVert g(f(\tilde x_i)) - x_i \rVert^2, \qquad r^{*}(\tilde x) = \mathbb E[x \mid \tilde x] = \tilde x + \sigma^2 \nabla \log p_\sigma(\tilde x)`, say: 'The best possible answer to a spoiled row is the mean of all clean rows it may come from. The step from the spoiled row to that answer points uphill to where rows are dense.', signs: [[t`\sigma`, 'deviation of the noise'], [t`r^{*}`, 'the best answer that any net could give'], [t`p_\sigma`, 'density of the spoiled rows']] },
    { id: 'sparse', title: 'The price of speaking', tex: t`L = \frac{1}{nV} \sum_i \lVert \hat x_i - x_i \rVert^2 + \frac{\lambda}{n \sqrt V} \sum_i \sum_{j=1}^{m} z_{ij}\, \lVert D_j \rVert, \qquad z = \max(0,\; x W + b)`, say: 'Used only with the mostly silent middle. Each unit pays for how much it adds to a copy. Without this length in the price the net would make z tiny and the weights back huge, and pay nothing.', signs: [['m', 'number of units in the middle'], ['D_j', 'what unit j adds to a copy when it says 1'], [t`\lambda`, 'price of a unit that speaks']] },
    { id: 'strange', title: 'How strange a row is', tex: t`e_i = \frac{\lVert g(f(x_i)) - x_i \rVert^2}{V}`, say: 'The net spent its few numbers on what is common. What is rare it cannot copy.', signs: [['e_i', 'share that row i loses, 1 is as much as a usual row varies']] },
  ],
  derive: [
    { tex: t`J(W, D) = \frac{1}{2n} \sum_i \lVert x_i W D - x_i \rVert^2 = \tfrac12 \operatorname{tr}\!\big( (WD - I)^{\top} \Sigma\, (WD - I) \big), \qquad L = \frac{2J}{V}`, say: 'First the net without bends, because there everything can be worked out. The rows are lines, so x W D is the copy. Writing out the squares leaves only Σ of the data.' },
    { tex: t`dJ = \operatorname{tr}\!\big( (WD - I)^{\top} \Sigma\, (dW\, D + W\, dD) \big)`, say: 'Move both tables a little. The square gives twice the same term, which cancels the half.' },
    { tex: t`\frac{\partial J}{\partial W} = \Sigma\, (WD - I)\, D^{\top}, \qquad \frac{\partial J}{\partial D} = W^{\top} \Sigma\, (WD - I)`, say: 'Read off what stands next to dW and dD. These are the slopes that the steps use.' },
    { tex: t`\frac{\partial J}{\partial D} = 0 \;\Longrightarrow\; D = (W^{\top} \Sigma W)^{-1} W^{\top} \Sigma`, say: 'For a fixed way to the middle the best way back is a plain linear regression of the row on its code.' },
    { tex: t`\frac{\partial J}{\partial W} = 0 \;\Longrightarrow\; \Sigma W D D^{\top} = \Sigma D^{\top} \;\Longrightarrow\; W = D^{\top} (D D^{\top})^{-1}, \qquad P = WD = D^{\top}(D D^{\top})^{-1} D`, say: 'The other condition, when Σ can be inverted and D has full rank. P is then the projection on the plane that the lines of D span.' },
    { tex: t`W^{\top} \Sigma\, (P - I) = 0 \;\Longrightarrow\; P\, \Sigma = P\, \Sigma\, P = \Sigma\, P`, say: 'Put this into the first condition. P Σ P is symmetric, so P and Σ commute. A projection that commutes with Σ is built from directions of PCA.' },
    { tex: t`P = \sum_{j \in S} v_j v_j^{\top}, \qquad J = \tfrac12 \sum_{j \notin S} \lambda_j, \qquad |S| \le k`, say: 'So every resting point keeps some set S of directions and loses the others. The best set is the k largest, and that is PCA.' },
    { tex: t`j \in S,\; i \notin S,\; \lambda_i > \lambda_j: \quad v_j \to \cos\epsilon\, v_j + \sin\epsilon\, v_i \;\Longrightarrow\; J(\epsilon) = J(0) - \tfrac12 \sin^2\!\epsilon\, (\lambda_i - \lambda_j)`, say: 'Any other set is a saddle. Turn one direction a little towards a better one that was left out, and the loss falls at once. If S holds fewer than k directions, a unit of the middle is free, and giving it a little of a missing direction lowers the loss as well. So there is no bad valley to get stuck in, only saddles to rest on. The start near 0 is one of them, with S empty.' },
    { tex: t`W \to W R, \quad D \to R^{-1} D: \qquad W R R^{-1} D = W D`, say: 'The plane is fixed, the numbers in the middle are not. PCA asks for directions at right angles in the order of their variance, a net does not.' },
    { tex: t`\frac{\partial L}{\partial \hat X} = \frac{2}{nV}(\hat X - X), \qquad \Delta^{l} = \big( \Delta^{l+1} {W^{l+1}}^{\top} \big) \odot \varphi'(S^{l}), \qquad \frac{\partial L}{\partial W^{l}} = {A^{l-1}}^{\top} \Delta^{l}`, say: 'Now with bends. There is no closed answer any more, but the slopes follow from the chain rule, layer by layer from the copy to the input. S are the sums of a layer, A is what it gives, and Δ is the slope of the loss for S. In the middle the bend is missing, so there the factor φ′ is 1.' },
    { tex: t`\mathbb E \lVert r(\tilde x) - x \rVert^2 = \mathbb E \lVert r(\tilde x) - \mathbb E[x \mid \tilde x] \rVert^2 + \mathbb E \lVert x - \mathbb E[x \mid \tilde x] \rVert^2`, say: 'With noise on the input. The mixed term is 0, because for each spoiled row the differences of the clean rows from their mean add up to 0. Only the first part depends on the net, and it is smallest when r gives that mean.' },
    { tex: t`\nabla p_\sigma(\tilde x) = \int p(x)\, \frac{x - \tilde x}{\sigma^2}\, \mathcal N(\tilde x; x, \sigma^2 I)\, dx \;\Longrightarrow\; \mathbb E[x \mid \tilde x] - \tilde x = \sigma^2\, \frac{\nabla p_\sigma(\tilde x)}{p_\sigma(\tilde x)}`, say: 'Differentiate the density of the spoiled rows under the integral and divide by it. The best repair moves a row along the slope of the log density. Diffusion models are built on this line.' },
    { tex: t`\frac{\partial}{\partial z_{ij}}: \frac{\lambda}{n \sqrt V} \lVert D_j \rVert, \qquad \frac{\partial}{\partial D_{jc}}: \frac{\lambda}{n \sqrt V} \Big( \sum_i z_{ij} \Big) \frac{D_{jc}}{\lVert D_j \rVert}`, say: 'The price adds these two terms to the slopes. The first pushes each speaking unit down by the same amount whatever its size, so small voices fall silent completely.' },
  ],
  flow: {
    tex: t`\begin{aligned} \frac{dW}{dt} &= \Sigma\, (I - WD)\, D^{\top}, \qquad \frac{dD}{dt} = W^{\top} \Sigma\, (I - WD), \qquad \frac{d}{dt}\big( W^{\top} W - D D^{\top} \big) = 0 \\ \frac{du_j}{dt} &= 2 \lambda_j\, u_j (1 - u_j) \;\Longrightarrow\; u_j(t) = \frac{1}{1 + (1/u_j(0) - 1)\, e^{-2 \lambda_j t}} \end{aligned}`,
    say: 'With short steps the training without bends follows the first two equations. They rest wherever W D keeps some directions of PCA and loses the others, and every resting point that is not a best one is a saddle. Weights near 0 begin beside the first saddle and leave it slowly, because a small u grows only in proportion to itself. If both tables begin small, equally large and along the directions of PCA, each direction solves the last equation alone: it rises like an S, and strong directions come first. In the first run of this page direction 1 of the digits is half learned after 24 steps and direction 2 after 28. In 20 runs it took 22 to 29 and 25 to 70 steps. First weights that are ten times smaller cost nine steps more: the loss leaves 99 % after 9, 18, 27 and 36 steps when they begin at 0.1, 0.01, 0.001 and 0.0001. The steps give log 10 / log 1.3 = 8.8 for it. The third equation says what never changes on the way. In the picture the dashed line is the exact flow from the same weights, solved with the Runge-Kutta method. With bends the equation of plain descent is still dθ/dt = −∇L, but nobody can write down its solution, and Adam does not follow it exactly, because it scales the step of each weight on its own.',
    signs: [['t', 'time of the flow, learning rate times number of steps'], ['u_j', 'how much of direction j comes back in the copies, from 0 to 1'], [t`\lambda_j`, 'variance of the rows along direction j']],
    view: 'flow',
  },
  ways: {
    bends: { say: 'Hidden layers with a bend on both sides of the middle. The copies may lie on a curved sheet, so few numbers go further than with PCA.', good: 'On the digits two numbers lose 42 % of the variation of held-out rows, mean of 40 runs. PCA with two directions loses 72 %.', bad: 'Every start ends with another map. The 40 runs lost between 38 % and 46 %.' },
    linear: { say: 'One table of weights to the middle, one back, no bend, and plain gradient descent. This is the case in which everything can be proved.', good: 'After 400 steps on the digits its plane stands 0.02° away from that of PCA, median of 20 runs. The worst one was still 0.6° away.', bad: 'It finds a plane and nothing more, and PCA gets the same plane from one calculation.' },
    noisy: { say: 'The net sees rows with noise and is judged by the clean ones. It learns to push a row back to where rows usually are.', good: 'Digits with noise of deviation 1, a middle of 16: this net leaves an error of 31 %, one that was trained without noise 50 %.', bad: 'Clean training rows are copied a little worse, 38 % are lost instead of 35 %. For held-out rows it is the other way around, 41 % instead of 42 %, means of 40 runs.' },
    sparse: { say: 'The middle is wide, but speaking costs something. So each row uses a few units of its own choice, and each unit stands for one piece that many rows share.', good: 'On the digits about 12 of 64 units speak for a row and 11 % is lost. PCA with 12 directions loses 21 %.', bad: 'The price has to be tried out: at 0.01 a row uses 46 units, at 0.5 only 3, and then 31 % is lost.' },
  },
  cost: { train: t`O\Big(T\, n \sum_l n_{l-1} n_l\Big)`, predict: t`O\Big(\sum_l n_{l-1} n_l\Big)`, memory: t`O\Big(n\,d + \sum_l n_{l-1} n_l\Big)`, say: 'T rounds over n rows, each through both halves and back. Without bends the rows are read once for the table Σ, which takes n·d² products, and after that a step takes k·d².' },
  good: [
    'It needs no labels. Every table or pile of pictures can be used as it is.',
    'It follows curved sheets. On Swiss roll two numbers lose about 7 % of the held-out rows, 3.7 to 11 % in 60 runs. A plane loses 30 %.',
    'One training gives four things: a map, a shorter form of each row, a maker of new rows, and a mark for strange ones.',
    'It marks strange rows. On Strays the error of the net without bends puts a stray above a usual row in 99.8 of 100 pairs.',
  ],
  bad: [
    'With more room PCA wins. With 32 numbers it loses 4 % of the held-out digits, this net 15 % after 40 rounds.',
    'Strange is not the same as wrong or ill. On Breast cancer the error ranks a malignant row above a benign one in only about 67 of 100 pairs.',
    'A net that can bend learns to copy strays as well. On Strays it ranks about 93 of 100 pairs the right way, 85 to 100 in 40 runs.',
    'Nothing in the loss asks for a tidy map. It has gaps, and a place in a gap gives a mixture that looks like no real row.',
    'The axes of the map have no meaning of their own, and they change with every start.',
  ],
  mistakes: [
    'Making the middle as wide as the table, with neither noise nor a price. With 64 units and the price 0 the digits lose 0.01 %, and nothing was learned but copying.',
    'Judging by the training rows. From 40 to 160 rounds their loss falls from 35 % to 29 %, for held-out rows only from 42 % to 41 %, mean of six runs.',
    'Reading the map like a town map. Distances are stretched in some places and pressed in others, and only the decoder knows where.',
    'Giving each point of a picture its own scale. Points at the edge that are nearly always empty then count as much as those in the middle.',
    'Steps that are too long. Without bends, 1.1 divided by the largest variance is enough: on the digits the loss jumps up after about 100 steps.',
  ],
  code: {
    numpy: `import numpy as np
from sklearn.datasets import load_digits

X = load_digits().data
Z = X - X.mean(0)
Z /= np.sqrt(X.var(0).mean())                 # one scale for all points
n, d = Z.shape
V = (Z ** 2).sum() / n                        # the whole variation of a row
rng = np.random.default_rng(0)

sizes = [d, 48, 24, 2, 24, 48, d]             # narrow in the middle
straight = {2, 5}                             # the middle and the copy do not bend
W = [rng.uniform(-1, 1, (a, o)) / np.sqrt(a) for a, o in zip(sizes, sizes[1:])]
b = [rng.uniform(-1, 1, o) / np.sqrt(a) for a, o in zip(sizes, sizes[1:])]
P = W + b
m, s = [np.zeros_like(p) for p in P], [np.zeros_like(p) for p in P]


def through(x):
    acts = [x]
    for l in range(len(W)):
        x = x @ W[l] + b[l]
        if l not in straight:
            x = np.maximum(x, 0)
        acts.append(x)
    return acts


rounds, size, t = 40, 32, 0
steps = rounds * -(-n // size)
for _ in range(rounds):
    order = rng.permutation(n)
    for i in range(0, n, size):
        x = Z[order[i:i + size]]
        acts = through(x)
        delta = 2 * (acts[-1] - x) / (len(x) * V)           # slope of the loss at the copy
        gW, gb = [None] * len(W), [None] * len(W)
        for l in reversed(range(len(W))):
            gW[l], gb[l] = acts[l].T @ delta, delta.sum(0)
            if l:
                delta = delta @ W[l].T
                if l - 1 not in straight:
                    delta = delta * (acts[l] > 0)
        rate = 0.005 * (1 + np.cos(np.pi * t / steps))      # from 0.01 down to 0
        t += 1
        for p, g, a, c in zip(P, gW + gb, m, s):            # Adam
            a += 0.1 * (g - a)
            c += 0.001 * (g * g - c)
            p -= rate * (a / (1 - 0.9 ** t)) / (np.sqrt(c / (1 - 0.999 ** t)) + 1e-8)

acts = through(Z)
codes = acts[3]                               # two numbers for each digit
answer = float(1 - ((acts[-1] - Z) ** 2).sum() / (Z ** 2).sum())
print('kept:', round(answer, 3))`,
    library: `import torch
from sklearn.datasets import load_digits
from torch import nn

torch.manual_seed(0)
X = load_digits().data
Z = torch.tensor(X - X.mean(0), dtype=torch.float32)
Z = Z / Z.pow(2).mean().sqrt()                # one scale for all points
n, d = Z.shape

into = nn.Sequential(nn.Linear(d, 48), nn.ReLU(), nn.Linear(48, 24), nn.ReLU(), nn.Linear(24, 2))
back = nn.Sequential(nn.Linear(2, 24), nn.ReLU(), nn.Linear(24, 48), nn.ReLU(), nn.Linear(48, d))
net = nn.Sequential(into, back)

rounds, size = 40, 32
go = torch.optim.Adam(net.parameters(), lr=0.01)
fall = torch.optim.lr_scheduler.CosineAnnealingLR(go, rounds * -(-n // size))
for _ in range(rounds):
    for x in Z[torch.randperm(n)].split(size):
        loss = nn.functional.mse_loss(net(x), x)
        go.zero_grad()
        loss.backward()
        go.step()
        fall.step()

with torch.no_grad():
    codes = into(Z)                           # two numbers for each digit
    answer = float(1 - (back(codes) - Z).pow(2).sum() / Z.pow(2).sum())
print('kept:', round(answer, 3))`,
    libraryName: 'PyTorch',
    way: 'bends',
    params: { middle: 2, width: 48, depth: 2, act: 'relu', rate: 0.01, rounds: 40, size: 32, scale: 'one' },
    same: 'score',
    gives: 'kept',
    near: 0.05,
  },
  stage: { sets: ['digits', 'swiss-roll', 'strays', 'breast-cancer', 'penguins', 'wine'], set: 'digits', way: 'bends', views: ['plane', 'pictures:made', 'pictures', 'net', 'matrix', 'series', 'flow', 'bars', 'values'], names: { values: { loss: 'Loss', lost: 'Share lost', clean: 'Share lost, clean rows', speaking: 'Units that speak', angle: 'Angle to the plane of PCA' } }, params: {} },
  large: { server: 'mixture-large', gpu: 'fashion-mnist' },
  related: ['pca', 'variational-autoencoder', 'neural-network', 'kernel-pca', 'isolation-forest', 'diffusion-model'],
  sources: [
    { title: 'H. Bourlard, Y. Kamp: Auto-association by multilayer perceptrons and singular value decomposition (1988)', url: 'https://doi.org/10.1007/BF00332918' },
    { title: 'P. Baldi, K. Hornik: Neural networks and principal component analysis, learning from examples without local minima (1989)', url: 'https://doi.org/10.1016/0893-6080(89)90014-2' },
    { title: 'G. Hinton, R. Salakhutdinov: Reducing the dimensionality of data with neural networks (2006)', url: 'https://doi.org/10.1126/science.1127647' },
    { title: 'P. Vincent and others: Extracting and composing robust features with denoising autoencoders (2008)', url: 'https://doi.org/10.1145/1390156.1390294' },
    { title: 'P. Vincent: A connection between score matching and denoising autoencoders (2011)', url: 'https://doi.org/10.1162/NECO_a_00142' },
    { title: 'G. Alain, Y. Bengio: What regularized auto-encoders learn from the data generating distribution (2012)', url: 'https://arxiv.org/abs/1211.4246' },
    { title: 'A. Saxe, J. McClelland, S. Ganguli: Exact solutions to the nonlinear dynamics of learning in deep linear neural networks (2013)', url: 'https://arxiv.org/abs/1312.6120' },
  ],
};
