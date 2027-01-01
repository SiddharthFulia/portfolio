const t = String.raw;

export default {
  slug: 'umap',
  title: 'UMAP',
  also: ['uniform manifold approximation and projection'],
  family: 'reduction',
  level: 3,
  about: 'Ties near rows together with threads and looks for a flat map on which the same rows hold together.',
  idea: [
    'You have a table with many columns and want to see it as one picture. UMAP ties every row to its nearest rows with threads, strong ones to the very near and weak ones to the others. Then it looks for a flat map on which the same rows hold together.',
    'Each row measures with its own ruler. In a crowd a small distance already counts as far, in an empty region a large one still counts as near. So every row has neighbours, and dense and thin parts of the table get threads of the same kind.',
    'The map begins with the slowest waves of the web of threads, like a net that swings. Then the threads pull their two ends together, while rows that are not tied push each other apart. As with t-SNE, the neighbours on the map can be trusted. The size of a group and the gap between two groups can not.',
  ],
  phases: [
    { id: 'near', title: 'Find the neighbours', say: 'For each row the k − 1 nearest other rows are looked for. From here on only these distances count, nothing else of the table is used. Before that every column is brought to the same scale, unless you switch that off. Pictures stay as they are.', eq: ['width'] },
    { id: 'width', title: 'Set the ruler', say: 'The nearest row always gets the full strength 1. The width says how fast the strength falls for the others. It is searched so that all strengths of a row together make log₂ k.', eq: ['width'] },
    { id: 'join', title: 'Join both directions', say: 'Row i may hold row j tightly while j hardly knows i. Both strengths are read as chances, and the thread stays when at least one of the two holds.', eq: ['join'] },
    { id: 'curve', title: 'Shape the curve of the map', say: 'On the map the strength depends on the distance alone. You choose how close rows may lie before closer makes no difference, and the curve with the numbers a and b is fitted to that wish.', eq: ['curve'] },
    { id: 'spectrum', title: 'Draw a first map', say: 'The two slowest waves of the web give each row a first place. Rows tied by many threads swing together, so they begin side by side. Parts without any thread between them are placed one by one.', eq: ['spectrum'] },
    { id: 'walk', title: 'Pull and push', say: 'Threads pull, other rows push. The steps get shorter from round to round and end at 0. With drawn pairs the long steps at the beginning shake the map. On small tables the loss therefore rises at first.', eq: ['step', 'slope'] },
    { id: 'done', title: 'Done', say: 'The steps have reached 0. The threads drawn on the map show what it was made from: long ones are neighbours that the flat map could not keep together.', eq: ['loss'] },
  ],
  math: [
    { id: 'width', title: 'How strongly row i holds row j', tex: t`w_{j \mid i} = \exp\left( -\frac{\max(0,\, d_{ij} - \rho_i)}{\sigma_i} \right), \qquad \sum_{j} w_{j \mid i} = \log_2 k`, say: 'Distances count from the nearest row on. The sum runs over the k − 1 nearest other rows, all others get 0. The second equation fixes the width. When too many rows are equally near it has no solution, and σ stops at a thousandth of the mean distance.', signs: [[t`w_{j \mid i}`, 'strength with which row i holds row j, from 0 to 1'], [t`d_{ij}`, 'distance of the two rows in the table'], [t`\rho_i`, 'distance from row i to the nearest row that is not the same as it'], [t`\sigma_i`, 'width that belongs to row i'], ['k', 'number of neighbours, the row itself counted']] },
    { id: 'join', title: 'The thread between two rows', tex: t`w_{ij} = w_{j \mid i} + w_{i \mid j} - w_{j \mid i}\, w_{i \mid j}`, say: 'The chance that at least one of two independent things happens. If one of the two strengths is 1, the thread has strength 1.', signs: [[t`w_{ij}`, 'strength of the thread, the same in both directions'], [t`w_{j \mid i}`, 'strength seen from row i'], [t`w_{i \mid j}`, 'strength seen from row j']] },
    { id: 'curve', title: 'The same on the map', tex: t`v_{ij} = \frac{1}{1 + a \lVert y_i - y_j \rVert^{2b}}, \qquad \min_{a,\, b} \sum_{x} \left( \frac{1}{1 + a x^{2b}} - \psi(x) \right)^2`, say: 'The wanted curve ψ(x) is 1 up to the least distance and falls like an exponential behind it. It has a corner, so a smooth curve is fitted to it at 300 places between 0 and 3.', signs: [[t`v_{ij}`, 'strength of a pair on the map'], ['y_i', 'place of row i'], ['a', 'first number of the curve'], ['b', 'second number of the curve'], [t`\psi`, 'wanted curve']] },
    { id: 'spectrum', title: 'The first map', tex: t`L = I - D^{-1/2} W D^{-1/2}, \qquad L \varphi = \lambda \varphi, \qquad D_{ii} = \sum_j w_{ij}`, say: 'The eigenvectors with the second and third smallest λ are the two coordinates, each stretched to a width of 10. The smallest λ is 0 and its eigenvector tells nothing. A graph in several parts has one λ = 0 for each part, so every part gets waves of its own.', signs: [['W', 'table of all threads'], ['D', 'sum of the threads of each row'], ['L', 'normalised Laplacian of the graph'], [t`\varphi`, 'eigenvector: one number for each row'], [t`\lambda`, 'eigenvalue: small means that the wave changes little along the threads']] },
    { id: 'loss', title: 'What is made small', tex: t`C = -\frac{1}{n} \sum_{i < j} \left[ w_{ij} \ln v_{ij} + h_{ij} \ln (1 - v_{ij}) \right]`, say: 'The first part wants tied rows close, the second wants all others apart. The weight h is not the same in the two ways, so they show different numbers for the same map.', signs: [['C', 'loss for each row'], [t`w_{ij}`, 'strength in the table'], [t`v_{ij}`, 'strength on the map'], [t`h_{ij}`, 'weight of the push'], ['n', 'number of rows']] },
    { id: 'weight', title: 'The weight of the push', tex: t`h_{ij} = \begin{cases} 1 - w_{ij} & \text{all pairs} \\[2pt] \dfrac{m (d_i + d_j)}{4n} & \text{drawn pairs} \end{cases}`, say: 'With all pairs C is the cross entropy of the paper, for each row. With drawn pairs a push happens only as often as it is drawn, and its weight is much smaller.', signs: [[t`h_{ij}`, 'weight of the push'], [t`w_{ij}`, 'strength in the table'], ['m', 'pushes for each pull'], ['d_i', 'sum of the threads of row i'], ['n', 'number of rows']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`n \frac{\partial C}{\partial y_i} = \sum_{j \ne i} \left( 2ab\, w_{ij}\, s_{ij}^{b-1} v_{ij} - \frac{2b\, h_{ij}\, v_{ij}}{s_{ij}} \right) (y_i - y_j), \qquad s_{ij} = \lVert y_i - y_j \rVert^2`, say: 'The first term pulls, the second pushes. The step uses n times the slope, so it does not get shorter when there are more rows.', signs: [['C', 'loss for each row'], [t`s_{ij}`, 'squared distance on the map'], ['a', 'first number of the curve'], ['b', 'second number of the curve']] },
    { id: 'step', title: 'One drawn pair', tex: t`\begin{aligned} y_i &\leftarrow y_i - \eta\, 2ab\, s_{ij}^{b-1} v_{ij} (y_i - y_j) \\ y_i &\leftarrow y_i + \eta \frac{2b\, v_{il}}{s_{il}} (y_i - y_l) \quad (m \text{ times}) \end{aligned}`, say: 'A thread of strength 1 pulls in every round, one of strength 0.5 in every second. Row j moves the other way. After each pull m rows l are drawn by chance, and each pushes row i away. No single move is longer than 4η in any direction, and the program divides by s + 0.001, so that two rows on one point do no harm.', signs: [[t`\eta`, 'step length, it falls in a straight line to 0'], ['m', 'pushes for each pull'], ['l', 'a row drawn by chance']] },
  ],
  derive: [
    { tex: t`\ln v = -\ln(1 + a s^b) \;\Longrightarrow\; \frac{\partial \ln v}{\partial s} = -\frac{a b\, s^{b-1}}{1 + a s^b} = -ab\, s^{b-1} v`, say: 'Take one pair with the squared distance s. Since |y|²ᵇ = sᵇ, only the chain rule is needed.' },
    { tex: t`\ln (1 - v) = \ln \frac{a s^b}{1 + a s^b} \;\Longrightarrow\; \frac{\partial \ln(1 - v)}{\partial s} = \frac{b}{s} - ab\, s^{b-1} v`, say: 'For the push 1 − v is a fraction as well. The logarithm splits it into ln a + b ln s and the part we had already.' },
    { tex: t`\frac{b}{s} - ab\, s^{b-1} v = \frac{b}{s} \left( 1 - \frac{a s^b}{1 + a s^b} \right) = \frac{b}{s}\, v`, say: 'Take b/s out of the bracket. What stays is 1 − (1 − v) = v.' },
    { tex: t`\frac{\partial s_{ij}}{\partial y_i} = 2 (y_i - y_j)`, say: 'The squared distance is a sum of two squares. Each coordinate gives twice its difference.' },
    { tex: t`n \frac{\partial C}{\partial y_i} = -\sum_{j \ne i} \left[ w_{ij} \left( -ab\, s_{ij}^{b-1} v_{ij} \right) + h_{ij} \frac{b\, v_{ij}}{s_{ij}} \right] 2 (y_i - y_j)`, say: 'Row i stands in n − 1 pairs, each counted once. Multiply out, and the formula of the slope is there.' },
    { tex: t`\text{pull on } i: \; 2 w_{ij}, \qquad \text{push on } i: \; \sum_{l} w_{il} \cdot \frac{m}{n} = \frac{m\, d_i}{n}, \qquad d_i = \sum_l w_{il}`, say: 'Now the drawn pairs. Count what happens to row i in one round on average. The thread to j is used from both ends, so it pulls 2w times. Each pull that starts at i brings m pushes, and each of them hits a given row with the chance 1/n.' },
    { tex: t`h_{ij} = \frac{m\, d_i}{2n} \quad \text{in place of} \quad 1 - w_{ij}`, say: 'Divide both by 2 to compare with the loss. On the digits d is 6.3 on average, so with m = 5 the push has a weight of 0.009 and not of nearly 1. This is what Damrich and Hamprecht pointed out in 2021. The curve of the loss uses the mean of both rows, m(dᵢ + dⱼ)/4n.' },
    { tex: t`\sigma^{-1} = \tau: \quad f(\tau) = \sum_j e^{-\tau e_j}, \qquad f'(\tau) = -\sum_j e_j e^{-\tau e_j} \le 0, \qquad f''(\tau) = \sum_j e_j^2 e^{-\tau e_j} \ge 0`, say: 'And the width, with e = max(0, d − ρ). The sum falls and is bent upwards, so Newton\'s method started at τ = 0 comes nearer with every try and never goes too far.' },
  ],
  flow: {
    tex: t`\frac{d y_i}{dt} = \sum_{j \ne i} \left( \frac{2b\, h_{ij}\, v_{ij}}{s_{ij}} - 2ab\, w_{ij}\, s_{ij}^{b-1} v_{ij} \right) (y_i - y_j)`,
    say: 'Again bodies in a plane, tied by threads and pushing each other. With all pairs this is the flow straight down the loss, dyᵢ/dt = −n ∂C/∂yᵢ, and the loss can only fall. With drawn pairs each move is a throw of dice, and only the mean of many moves follows the equation, with the small weights h = m dᵢ/2n. Those are not the same for both rows of a pair, so strictly this mean is not the slope of any loss. Near each other two rows push with a strength that grows like 1/distance. With all pairs a thread of full strength has no push at all, since h = 1 − 1 = 0, and only the other rows keep its two ends apart. The picture shows the mean force on one row at any place of the map while all others stand still.',
    signs: [['y_i', 'place of row i'], ['t', 'time of the flow'], [t`w_{ij}`, 'thread in the table'], [t`v_{ij}`, 'strength on the map'], [t`h_{ij}`, 'weight of the push'], [t`s_{ij}`, 'squared distance on the map']],
    view: 'flow',
  },
  ways: {
    sampled: { say: 'The classic rule of the program umap-learn: threads are used one after the other, and every pull comes with a few pushes from rows drawn by chance. The numbers here were checked against the formulas of the paper, not against that program.', good: 'Time grows with the threads and not with the pairs: on 1,797 digits it is more than ten times quicker than all pairs.', bad: 'The loss of the paper stays high. On the penguins it ends at 21.5 for each row in the mean of 200 runs, with all pairs at 7.0.' },
    all: { say: 'The loss as it stands in the paper, with its whole slope in every round. Each number has its own step length, which grows while the slope keeps its sign.', good: 'It lowers the loss it talks about and throws no dice. On Three blobs the far distances keep their order better: 0.94, with drawn pairs about 0.8.', bad: 'With many rows the pushes tear neighbours apart. On the digits the trustworthiness is 0.954, with drawn pairs 0.988.' },
  },
  cost: { train: t`O(r\,n\,k\,m)`, predict: t`O(n\,d)`, memory: t`O(n\,k)`, say: 'For r rounds with drawn pairs, after the search of the neighbours. That search looks at every pair once for some thousand rows. For more rows random cuts give first guesses, and then the neighbours of neighbours are tried. All pairs take n² steps in each round.' },
  good: [
    'Large tables. After the search of the neighbours only the threads cost time, and they grow with the rows, not with the pairs.',
    'Bent sheets and threads: only near distances count, so the map may unroll what is rolled up.',
    'Seeing groups. On the penguins 98 % of the 10 nearest rows on the map have the same species.',
  ],
  bad: [
    'Keeping the very nearest rows. On the digits 49 % of the 10 nearest stay the 10 nearest, with t-SNE 59 %.',
    'Far distances. On the digits their order agrees with the table by 0.36, where 1 is the same. The two widest directions of PCA have 0.59.',
    'New rows. Here they go between their nearest known rows: of 359 digits that were kept back, 97 % landed beside a row with the same digit, in the mean of 20 splits.',
  ],
  mistakes: [
    'Reading the size of a group. In Blobs of different density the narrowest group is 0.18 as wide as the widest in the table, and on the map 0.90 in the mean of 200 runs. In 46 of them it was even the widest. That comes from the ruler of each row.',
    'Reading which groups are close. In the table the Gentoo penguins lie nearer to the Chinstrap than to the Adelie. In 228 of 500 runs that started by chance the map said the opposite, with the usual start in 19 of 1,000.',
    'Leaving the columns as they are. Without one scale only 64 % of the 10 nearest rows on the map of the penguins have the same species, because the weight in grams drowns the rest.',
    'Taking tight clumps for a discovery. The least distance makes them: on the penguins a row has its nearest one typically 0.06 away with 0 and 0.33 away with 0.99, and both maps have a trustworthiness of 0.98.',
    'Using one number of neighbours only. With 5 the digits keep 52 % of their 10 nearest rows, with 100 they keep 43 %. Look at several maps.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(3)
angle = rng.uniform(0, 4.5, 150)
X = np.stack([np.cos(angle), np.sin(angle), 0.4 * rng.normal(size=150)], 1)
n, k = len(X), 15
a, b = 1.5769, 0.8951                                   # the fitted curve for a least distance of 0.1

# the threads
D = np.sqrt(((X[:, None] - X[None]) ** 2).sum(-1))
W = np.zeros((n, n))
for i in range(n):
    near = [j for j in D[i].argsort() if j != i][:k - 1]
    e = D[i, near] - D[i, near].min()
    low, high = 1e-6, 1e3
    for _ in range(100):
        sigma = np.sqrt(low * high)
        low, high = (low, sigma) if np.exp(-e / sigma).sum() > np.log2(k) else (sigma, high)
    W[i, near] = np.exp(-e / sigma)
W = W + W.T - W * W.T

# the first map: eigenvectors 2 and 3 of the normalised Laplacian, 10 wide
root = np.sqrt(W.sum(1))
Y = np.linalg.eigh(np.eye(n) - W / np.outer(root, root))[1][:, 1:3]
Y = 10 * (Y - Y.min(0)) / np.ptp(Y, axis=0) + 1e-4 * rng.normal(size=Y.shape)

def parts(Y):
    s = ((Y[:, None] - Y[None]) ** 2).sum(-1)
    np.fill_diagonal(s, 1)
    return s, 1 / (1 + a * s ** b)

# all pairs pull and push
v, gain, rounds = np.zeros_like(Y), np.ones_like(Y), 600
for r in range(rounds):
    s, V = parts(Y)
    f = 2 * a * b * W * s ** (b - 1) * V - 2 * b * (1 - W) * V / s
    np.fill_diagonal(f, 0)
    slope = f.sum(1)[:, None] * Y - f @ Y               # sum over j of f_ij (y_i - y_j)
    gain = np.where(v * slope < 0, gain + 0.2, np.maximum(0.01, gain * 0.8))
    v = 0.8 * v - 0.03 * (1 - r / rounds) * gain * np.clip(slope, -4, 4)
    Y = Y + v

V, pairs = parts(Y)[1], np.triu_indices(n, 1)
answer = -np.sum(W[pairs] * np.log(V[pairs]) + (1 - W[pairs]) * np.log(1 - V[pairs])) / n
print('cross entropy for each row:', answer.round(4))`,
    library: `# With the program umap-learn this is one line: umap.UMAP(n_neighbors=15).fit_transform(X).
# Here the same loss is built from scikit-learn, scipy and PyTorch, and the slope comes by itself.
import numpy as np
import torch
from scipy.optimize import brentq, curve_fit
from sklearn.manifold import spectral_embedding, trustworthiness
from sklearn.neighbors import NearestNeighbors

rng = np.random.default_rng(3)
angle = rng.uniform(0, 4.5, 150)
X = np.stack([np.cos(angle), np.sin(angle), 0.4 * rng.normal(size=150)], 1)
n, k, least = len(X), 15, 0.1

far, at = NearestNeighbors(n_neighbors=k).fit(X).kneighbors(X)
W = np.zeros((n, n))
for i in range(n):
    e = far[i, 1:] - far[i, 1]
    sigma = brentq(lambda s: np.exp(-e / s).sum() - np.log2(k), 1e-6, 1e6)
    W[i, at[i, 1:]] = np.exp(-e / sigma)
W = W + W.T - W * W.T

x = np.linspace(0, 3, 300)
a, b = curve_fit(lambda x, a, b: 1 / (1 + a * x ** (2 * b)), x, np.where(x <= least, 1, np.exp(least - x)))[0]

start = spectral_embedding(W, n_components=2, random_state=0)
Y = torch.tensor(10 * (start - start.min(0)) / np.ptp(start, axis=0), requires_grad=True)
i, j = np.triu_indices(n, 1)
w = torch.tensor(W[i, j])
optimiser = torch.optim.Adam([Y], lr=0.3)
fall = torch.optim.lr_scheduler.LinearLR(optimiser, 1, 0.01, 1000)
for _ in range(1000):
    optimiser.zero_grad()
    v = 1 / (1 + a * ((Y[i] - Y[j]) ** 2).sum(1) ** b)
    loss = -(w * torch.log(v) + (1 - w) * torch.log1p(-v)).sum()
    loss.backward()
    optimiser.step()
    fall.step()
print('cross entropy for each row:', round(loss.item() / n, 4))
print('trustworthiness:', round(trustworthiness(X, Y.detach().numpy(), n_neighbors=10), 4))

answer = loss.item() / n`,
    way: 'all',
    params: { neighbours: 15, rounds: 600, scale: false },
    gives: 'entropy',
    same: 'score',
    near: 0.02,
  },
  stage: { sets: ['penguins', 'digits', 'swiss-roll', 'blobs-density', 'wine'], set: 'penguins', way: 'sampled', show: [0, 1], views: ['plane', 'flow', 'series', 'bars', 'series:curve', 'series:kept', 'values'], params: {}, names: { class: 'Class', values: { loss: 'Loss of this way, for each row' } } },
  large: { server: 'mixture-large', gpu: null },
  related: ['t-sne', 'pca', 'self-organising-map', 'spectral-clustering', 'autoencoder', 'k-nearest-neighbours'],
  sources: [
    { title: 'L. McInnes, J. Healy, J. Melville: UMAP (2018)', url: 'https://arxiv.org/abs/1802.03426' },
    { title: 'S. Damrich, F. Hamprecht: On UMAP\'s true loss function (2021)', url: 'https://arxiv.org/abs/2103.14608' },
    { title: 'umap-learn: the source of the walk with drawn pairs', url: 'https://github.com/lmcinnes/umap/blob/master/umap/layouts.py' },
    { title: 'scikit-learn: trustworthiness', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.manifold.trustworthiness.html' },
  ],
};
