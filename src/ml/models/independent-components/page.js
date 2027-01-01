const t = String.raw;

export default {
  slug: 'independent-components',
  title: 'Independent component analysis',
  also: ['ICA', 'FastICA', 'Infomax', 'Blind source separation'],
  family: 'reduction',
  level: 3,
  about: 'Takes mixed signals apart again, such as two voices in two microphones, without knowing how they were mixed.',
  idea: [
    'Two people talk in a room with two microphones. Each microphone hears both, one louder than the other. Nobody tells you how the voices were mixed, and still they can be taken apart. That is what independent component analysis does, with any columns that are sums of hidden signals.',
    'It uses two facts. The signals have nothing to do with each other, so knowing one tells nothing about the other. And a sum of several signals usually looks more like a bell curve than the signals themselves. So look for the directions in which the rows look least like a bell curve.',
    'Three things can\'t be found out, because the mix would be the same: in which order the signals come, whether a signal is upside down, and how loud it was. Here each signal gets the width 1, and the one that adds most to the table comes first.',
  ],
  phases: [
    { id: 'start', title: 'The mix', say: 'Only the columns are given. When the set knows the true signals, they are drawn as dashed lines to compare with. The training never uses them.', eq: ['mix'] },
    { id: 'white', title: 'Make the rows white', say: 'The mean is taken away, the cloud is turned to its principal directions, and each is divided by its spread. Afterwards no column tells anything about another one by a straight line, and only a turn is missing. With the switch on, the columns are brought to one scale before.', eq: ['white'] },
    { id: 'turn', title: 'Turn away from the bell curve', say: 'Each direction takes a Newton step towards the place where its signal looks least like a bell curve. Then the directions are set at right angles again.', eq: ['fast', 'single', 'contrast'], ways: ['parallel', 'single'] },
    { id: 'climb', title: 'Climb the likelihood', say: 'All rows vote for a small change that makes them more likely. When signals still have something in common, the change turns their directions apart.', eq: ['natural', 'likelihood'], ways: ['natural'] },
    { id: 'order', title: 'Put them in order', say: 'The signals are sorted by how much they add to the table, and each sign is chosen so that its greatest part in a column is positive. This is a habit, not a finding.', eq: ['share', 'order'] },
  ],
  math: [
    { id: 'mix', title: 'The mix', tex: t`x_i = m + A^\top s_i, \qquad p(s) = \prod_{c=1}^{k} p_c(s_c)`, say: 'Every row is the mean plus a weighted sum of the hidden signals. Independent means: the probability of all signals together is the product of the single ones.', signs: [['x_i', 'row i as it was measured'], ['s_i', 'the hidden signals of this row'], ['A', 'mixing, one row for each signal and one column for each measured column'], ['m', 'means of the columns'], ['k', 'number of signals']] },
    { id: 'white', title: 'Whitening', tex: t`z = \Lambda^{-1/2}\, V^\top (x - m), \qquad \frac{1}{n} \sum_{i=1}^{n} z_i z_i^\top = I`, say: 'V and Λ are the eigenvectors and eigenvalues of the covariance. Any further turn keeps the rows white, so whitening alone can\'t find the signals. It leaves exactly the turn open.', signs: [['z', 'the white row'], ['V', 'principal directions'], [t`\Lambda`, 'variances along them'], ['n', 'number of rows']] },
    { id: 'contrast', title: 'Distance from a bell curve', tex: t`\max_{\lVert w \rVert = 1} \Big( \mathbb{E}[G(w^\top z)] - \mathbb{E}[G(\nu)] \Big)^2, \qquad \nu \sim \mathcal N(0, 1)`, say: 'G is ln cosh u, or −exp(−u²/2), or u⁴/4. For a bell curve the difference is 0. Flat signals and signals with long tails lie on different sides of 0, so the square is taken. The distance in the sentences is the size of the difference for G = ln cosh, its mean over the signals.', signs: [['w', 'direction of one signal among the white columns'], ['G', 'contrast function'], [t`\nu`, 'a number drawn from the bell curve']] },
    { id: 'fast', title: 'FastICA, all together', tex: t`w_c^{+} = \mathbb{E}[z\, g(w_c^\top z)] - \mathbb{E}[g'(w_c^\top z)]\, w_c, \qquad W_{t+1} = \big(W^{+} {W^{+}}^{\top}\big)^{-1/2}\, W^{+}`, say: 'g is the derivative of G. The second part sets all directions at right angles at once, with the smallest change that does it, so none is preferred.', signs: [['g, g\'', 'first and second derivative of G'], ['w_c', 'direction c, a row of W'], [t`W^{+}`, 'all directions after the Newton step'], ['W_{t+1}', 'the same at right angles again, after round t + 1']] },
    { id: 'single', title: 'FastICA, one by one', tex: t`w_c \leftarrow w_c - \sum_{l < c} (w_c^\top w_l)\, w_l, \qquad w_c \leftarrow \frac{w_c}{\lVert w_c \rVert}`, say: 'The same Newton step for one direction only. Then everything that it shares with the signals already found is taken out.' },
    { id: 'likelihood', title: 'The likelihood', tex: t`L(W) = -\frac{1}{n} \sum_{i=1}^{n} \sum_{c=1}^{k} \ln p_c(u_{ic}) - \ln \lvert \det W \rvert, \qquad u_i = W z_i`, say: 'How surprised the model is by one row, on average, in nats. The determinant is there because stretching the space thins the probability out.', signs: [['L', 'minus the mean log likelihood'], ['u_{ic}', 'signal c in row i, as unmixed so far'], ['p_c', 'assumed distribution of signal c']] },
    { id: 'density', title: 'Two kinds of signals', tex: t`\ln p_c(u) = -\frac{u^2}{2} - \kappa_c \ln \cosh u + \text{const}, \qquad \phi_c(u) = -\frac{\partial \ln p_c}{\partial u} = u + \kappa_c \tanh u`, say: 'With κ = 1 the distribution has longer tails than a bell curve, with κ = −1 it is flatter. The run chooses for each signal: κ is the sign of E[1 − tanh²u] E[u²] − E[u tanh u].', signs: [[t`\kappa_c`, 'kind of signal c, 1 or −1'], [t`\phi_c`, 'score function of signal c']] },
    { id: 'natural', title: 'The step uphill', tex: t`W_{t+1} = W_t + \eta\, \Big( I - \mathbb{E}[\phi(u)\, u^\top] \Big)\, W_t, \qquad u = W_t z`, say: 'The bracket is zero when no signal tells anything about the score of another, and when each has the right size. No matrix has to be inverted.', signs: [['W_t', 'the weights after t rounds'], [t`\eta`, 'learning rate'], ['I', 'ones on the diagonal, else zeros']] },
    { id: 'share', title: 'How much a signal adds', tex: t`q_c = \frac{\sum_{j} A_{cj}^2}{\sum_{j} \operatorname{var}(x_j)}`, say: 'Every signal has the width 1, so the squares of its parts are the variance that it brings to the columns. Both sums are taken over the scaled columns when the switch is on. The signal with the greatest share becomes number 1. After the climb the signals can still go together a little, and then the shares don\'t add up exactly.', signs: [['q_c', 'share of signal c in the variance of the table'], ['A_{cj}', 'part of signal c in column j']] },
    { id: 'order', title: 'What stays open', tex: t`A^\top s = (A^\top D^{-1} P^\top)\,(P D\, s)`, say: 'P changes the order, D changes sign and size. Both sides give the same columns, so the rows can never tell which one was true.', signs: [['P', 'any change of order'], ['D', 'diagonal, any numbers except 0']] },
  ],
  derive: [
    { tex: t`p(z) = \lvert \det W \rvert \prod_{c=1}^{k} p_c(w_c^\top z)`, say: 'If u = Wz are the signals, the probability of z is that of u times the factor by which W stretches the space.' },
    { tex: t`\frac{\partial}{\partial W} \big( -\ln p_c(w_c^\top z) \big)_{cj} = \phi_c(u_c)\, z_j`, say: 'Chain rule: the derivative of minus the logarithm is the score function, times the inner derivative z.' },
    { tex: t`\frac{\partial \ln \lvert \det W \rvert}{\partial W} = W^{-\top}`, say: 'The determinant changes with an entry by the cofactor of that entry. Divided by the determinant this is the inverse, mirrored at the diagonal.' },
    { tex: t`\nabla L(W) = \mathbb{E}[\phi(u)\, z^\top] - W^{-\top}`, say: 'Both parts together, with the mean over the rows written as E.' },
    { tex: t`-\nabla L\; W^\top W = \Big( I - \mathbb{E}[\phi(u)\, u^\top] \Big)\, W`, say: 'Multiply the direction downhill by WᵀW. The inverse disappears, and zᵀWᵀ becomes uᵀ. This is the natural gradient: it measures a step by what it does to the signals, not by the size of the weights.' },
    { tex: t`\mathbb{E}[\phi_a(u_a)\, u_b] = 0 \quad (a \ne b), \qquad \mathbb{E}[\phi_a(u_a)\, u_a] = 1`, say: 'Where the slope is zero. Independent signals with mean 0 fulfil the first part whatever the score function is, so the right directions are a resting point even if the assumed distribution is not quite true. It can be an unstable one when a signal is taken for the wrong kind, which is why κ is chosen anew in each round.' },
    { tex: t`\mathbb{E}[z\, g(w^\top z)] - \beta w = 0`, say: 'The other road. Make E[G(wᵀz)] greatest or smallest among directions of length 1. β is the multiplier that holds the length.' },
    { tex: t`\frac{\partial}{\partial w} \Big( \mathbb{E}[z\, g(w^\top z)] - \beta w \Big) = \mathbb{E}[z z^\top g'(w^\top z)] - \beta I \approx \big( \mathbb{E}[g'(w^\top z)] - \beta \big)\, I`, say: 'For Newton\'s method the derivative is needed once more. Because the rows are white, E[zzᵀ] is I, and the mean of the product is taken as the product of the means.' },
    { tex: t`w^+ = w - \frac{\mathbb{E}[z\, g(w^\top z)] - \beta w}{\mathbb{E}[g'(w^\top z)] - \beta} \;\propto\; \mathbb{E}[z\, g(w^\top z)] - \mathbb{E}[g'(w^\top z)]\, w`, say: 'Multiply by the number below the line. β falls out, and the length is set to 1 anyway. This is the FastICA step: Newton\'s method without a matrix to solve and without a learning rate.' },
  ],
  flow: {
    tex: t`\frac{dW}{dt} = \Big( I - \mathbb{E}[\phi(W z)\,(W z)^\top] \Big)\, W, \qquad P = W B \;\Longrightarrow\; \frac{dP}{dt} = \Big( I - \mathbb{E}[\phi(P s)\,(P s)^\top] \Big)\, P`,
    say: 'The steps uphill are Euler\'s method for this equation. It has no solution in closed form, because the mean runs over a curved function of W. But it shows something useful. Write the white rows as z = Bs with the true signals s, and look at P = WB, which says how much of each true signal is in each unmixed one. Its equation does not contain B at all. So the way the signals come apart depends on the signals and the start, not on how badly they were mixed. With the ordinary gradient the matrix BᵀB stands in this equation, so there the mix does count. Here the rows are white already, and B is nearly a pure turn, so the difference is small. On rows as they came it is large. The picture shows the movement of the weights of signal 1 while the other signal stands still at its place of this moment, and the line is the way the run has gone. FastICA follows no differential equation: it jumps with Newton steps, and near the goal the error shrinks much quicker than along any such flow.',
    signs: [['B', 'mixing of the true signals into white columns'], ['P', 'how much of each true signal is in each unmixed one'], ['t', 'time, learning rate times number of steps']],
    view: 'flow',
  },
  ways: {
    parallel: { say: 'All directions take their Newton step together and are then set at right angles, so that no signal is found first.', good: 'Very quick: on the two microphones the directions stand still after 6 or 7 rounds, with nothing to tune.', bad: 'Forces the signals to be uncorrelated in these rows, which true signals in few rows never quite are.' },
    single: { say: 'Finds one signal, keeps it, and looks for the next at right angles to it.', good: 'Can stop after the first few signals when only those are wanted.', bad: 'Small errors add up. What is found first depends on the start, and the last signal gets what the others leave.' },
    natural: { say: 'Takes small steps towards weights that make the rows more likely, with the natural gradient. It also finds out which signals have long tails and which are flat.', good: 'Has a loss that can be watched, and can learn from rows that keep coming in.', bad: 'Needs a learning rate and many more steps: with the rate 0.2 it takes about 60 steps to agree with the true signals to 0.9988, FastICA is there after two rounds.' },
  },
  cost: { train: t`O(nd^2 + Tnk^2)`, predict: 'O(dk)', memory: t`O(nk + d^2)`, say: 'Whitening takes n·d² steps once. Each round compares every row with each of the k directions and adds up k × k numbers. On 100,000 rows with two signals FastICA took 0.1 s of processor time and 300 steps uphill took 4.2 s.' },
  good: [
    'It finds what principal components can\'t. On the two microphones both signals agree with the true ones to 0.999, those of PCA only to 0.96.',
    'Nothing has to be known about the mixing, only that the signals are independent.',
    'Gives both ways at once: how to unmix the columns, and how much of each signal is in each column.',
  ],
  bad: [
    'Bell-shaped signals can\'t be separated: their mix looks the same from every angle. With two of them in 2,000 rows the agreement was a matter of luck, anywhere from 0.69 to 1 in 1,000 tries.',
    'It needs at least as many columns as signals, and it knows nothing of noise that each column has for itself.',
    'It only undoes sums. Echoes and delays, as in a real room, need a method that looks at several moments together.',
  ],
  mistakes: [
    'Reading something into the order, the sign or the size of a signal. All three are free.',
    'Using the fourth power as contrast when there are strays. With 5 of 500 rows moved by five deviations it agreed to 0.88, the other two to 0.998, each the middle of 1,000 tries. Ten deviations spoil the whitening, then all three fail.',
    'Asking for too many signals. What is left after the true ones is noise, and the search makes spikes out of it.',
    'Expecting independent signals because the program found some. It always gives the least bell-shaped directions, whether or not the columns are a mix.',
    'Trusting a single start of FastICA. With two signals in the ten groups in eight columns, 274 of 1,000 starts ended only 0.011 away from a bell curve, the others at 0.024. Compare this distance over a few seeds.',
    'Comparing two runs column by column without matching order and sign first.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
n = 2000
S = np.column_stack([rng.laplace(size=n), rng.uniform(-1, 1, n), rng.choice([-1.0, 1.0], n) * rng.uniform(0.5, 1, n)])
X = S @ np.array([[1.0, 0.5, 0.2], [0.4, -1.0, 0.6], [-0.3, 0.7, 1.5]]) + 2

# White rows: mean 0, width 1 in every direction
mean = X.mean(0)
values, vectors = np.linalg.eigh(np.cov(X.T, bias=True))
white = vectors.T / np.sqrt(values)[:, None]
Z = (X - mean) @ white.T

# FastICA with G = ln cosh: a Newton step for all, then right angles again
W = np.linalg.qr(rng.normal(size=(3, 3)))[0]
for _ in range(200):
    U = Z @ W.T
    G = np.tanh(U)
    W = G.T @ Z / n - (1 - G ** 2).mean(0)[:, None] * W
    left, _, right = np.linalg.svd(W)
    W = left @ right

# Order and sign are free: the signal that adds most comes first
Y = Z @ W.T
mixing = Y.T @ ((X - mean) / X.std(0)) / n
answer = Y[:, np.argsort(-(mixing ** 2).sum(1))]`,
    library: `import numpy as np
from sklearn.decomposition import FastICA

rng = np.random.default_rng(0)
n = 2000
S = np.column_stack([rng.laplace(size=n), rng.uniform(-1, 1, n), rng.choice([-1.0, 1.0], n) * rng.uniform(0.5, 1, n)])
X = S @ np.array([[1.0, 0.5, 0.2], [0.4, -1.0, 0.6], [-0.3, 0.7, 1.5]]) + 2

model = FastICA(n_components=3, whiten='unit-variance', tol=1e-12, max_iter=500, random_state=0)
Y = model.fit_transform(X)

# Order and sign are free: the signal that adds most comes first
mixing = Y.T @ ((X - X.mean(0)) / X.std(0)) / n
answer = Y[:, np.argsort(-(mixing ** 2).sum(1))]`,
    way: 'parallel',
    params: { k: 3, contrast: 'logcosh', rounds: 500 },
    gives: 'space',
    same: 'sign',
    near: 1e-6,
    libraryName: 'scikit-learn',
  },
  stage: {
    sets: ['mixed-signals', 'penguins', 'digits', 'iris', 'mixture-large'], set: 'mixed-signals', way: 'natural', show: [0, 1],
    views: ['plane', 'series', 'flow', 'series:mixed', 'series:contrast', 'bars', 'matrix', 'pictures', 'values'], params: { k: 2 },
    names: { values: { loss: 'Cost of one row, in nats', away: 'Distance from a bell curve', moved: 'Movement in this round', slope: 'Slope', match: 'Agreement with the true signals', rows: 'Rows seen' } },
  },
  large: { server: 'mixture-large' },
  related: ['pca', 'kernel-pca', 'matrix-factorisation', 'autoencoder', 'hidden-markov-model'],
  sources: [
    { title: 'A. Hyvärinen, E. Oja: Independent component analysis, algorithms and applications (2000)', url: 'https://doi.org/10.1016/S0893-6080(00)00026-5' },
    { title: 'A. Hyvärinen: Fast and robust fixed-point algorithms for independent component analysis (1999)', url: 'https://doi.org/10.1109/72.761722' },
    { title: 'A. Bell, T. Sejnowski: An information-maximization approach to blind separation and blind deconvolution (1995)', url: 'https://doi.org/10.1162/neco.1995.7.6.1129' },
    { title: 'S. Amari: Natural gradient works efficiently in learning (1998)', url: 'https://doi.org/10.1162/089976698300017746' },
    { title: 'T.-W. Lee, M. Girolami, T. Sejnowski: Independent component analysis using an extended infomax algorithm (1999)', url: 'https://doi.org/10.1162/089976699300016719' },
    { title: 'scikit-learn: Independent component analysis', url: 'https://scikit-learn.org/stable/modules/decomposition.html#independent-component-analysis-ica' },
  ],
};
