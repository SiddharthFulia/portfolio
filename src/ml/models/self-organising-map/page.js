const t = String.raw;

export default {
  slug: 'self-organising-map',
  title: 'Self-organising map',
  also: ['Kohonen map', 'SOM'],
  family: 'reduction',
  level: 2,
  about: 'Lays a flat net of nodes into the data, so that nodes side by side on the net stand for similar rows.',
  idea: [
    'Think of a net of nodes joined by threads, like a fishing net. It is laid into your data, and every row pulls at the node that is nearest to it. That node moves towards the row and takes its neighbours on the net along.',
    'At first a pull is felt by half the net, so the net moves as a whole and finds the large shape. Then the reach shrinks, until nearly only the nearest node follows. The net unfolds and each part of it settles in one part of the data.',
    'In the end every node stands for a kind of row, and nodes side by side stand for similar kinds. Spread the net out flat, and you have a map. A new row finds its place at once: it belongs to its nearest node.',
  ],
  phases: [
    { id: 'start', title: 'Lay out the net', say: 'The net begins flat, along the two directions in which the rows spread most, or crumpled on rows drawn by chance. All distances on this page are those of columns brought to the same scale, unless you switch that off. Pictures stay as they are.', eq: ['error'] },
    { id: 'match', title: 'Find the nearest node', say: 'Every row looks for the node that is nearest to it in the table. All rows look at the same net, nothing moves yet.', eq: ['winner'], ways: ['batch'] },
    { id: 'move', title: 'Move all nodes', say: 'Every node goes to a mean of all rows. Its own rows count fully, those of its neighbours on the net less, those far away on the net nearly nothing. Then the reach shrinks.', eq: ['batch', 'reach', 'shrink'], ways: ['batch'] },
    { id: 'pull', title: 'Row by row', say: 'One row comes, its nearest node goes a part of the way towards it, and the neighbours go a smaller part. Then the next row comes. The step length and the reach shrink with every row.', eq: ['online', 'reach', 'shrink'], ways: ['online'] },
    { id: 'done', title: 'Done', say: 'The net lies in the data. Two numbers say how well: how far a row is from its node, and how many rows lie across a fold, where the two nearest nodes do not touch on the net.', eq: ['error'] },
  ],
  math: [
    { id: 'winner', title: 'Which node a row belongs to', tex: t`c_i = \arg\min_{k} \lVert x_i - m_k \rVert^2`, say: 'The nearest node, measured in the table and not on the net. Equal distances go to the lower number.', signs: [['c_i', 'number of the node of row i'], ['c', 'number of a node'], ['x_i', 'row i'], ['m_k', 'where node k stands in the table, one number for each column']] },
    { id: 'reach', title: 'How much a neighbour feels', tex: t`h_{ck} = \exp\left( -\frac{\lVert r_c - r_k \rVert^2}{2 \sigma^2} \right)`, say: 'This distance is measured on the net, where the next node is 1 away. The node itself has h = 1.', signs: [[t`h_{ck}`, 'how much node k feels a pull at node c'], ['r_k', 'fixed place of node k on the net'], [t`\sigma`, 'reach, in steps of the net']] },
    { id: 'batch', title: 'All rows together', tex: t`m_k \leftarrow \frac{\sum_i h_{c_i k}\, x_i}{\sum_i h_{c_i k}}, \qquad h_{ck} = e^{-\lVert r_c - r_k \rVert^2 / 2\sigma^2}`, say: 'A weighted mean of all rows. Without the neighbours it would be the step of k-means.', signs: [['m_k', 'where node k stands in the table'], [t`h_{ck}`, 'weight of a neighbour'], [t`\sigma`, 'reach, in steps of the net']] },
    { id: 'online', title: 'One row', tex: t`m_k \leftarrow m_k + \eta\, h_{ck}\, (x_i - m_k), \qquad h_{ck} = e^{-\lVert r_c - r_k \rVert^2 / 2\sigma^2}`, say: 'The rule of Kohonen. The nearest node c goes the part η of the way to the row, its neighbours the smaller part ηh.', signs: [[t`\eta`, 'step length, between 0 and 1'], [t`h_{ck}`, 'how much node k feels'], [t`\sigma`, 'reach, in steps of the net']] },
    { id: 'shrink', title: 'How reach and step shrink', tex: t`\sigma(t) = \sigma_0 \left( \frac{\sigma_1}{\sigma_0} \right)^{t/T}, \qquad \eta(t) = \eta_0 \left( \frac{0.01}{\eta_0} \right)^{t/T}`, say: 'By the same factor in every step. A large reach orders the net, a small one brings it close to the rows.', signs: [[t`\sigma`, 'reach now'], [t`\sigma_0`, 'first reach'], [t`\sigma_1`, 'last reach'], [t`\eta`, 'step length now'], [t`\eta_0`, 'first step length'], ['t / T', 'part of the training that is over']] },
    { id: 'error', title: 'How well the net lies', tex: t`E = \frac{1}{n} \sum_{i=1}^{n} \min_{k \le K} \lVert x_i - m_k \rVert^2, \qquad F = \frac{1}{n}\, \#\{ i : \text{the two nearest nodes do not touch} \}`, say: 'E wants the net close to the rows, F wants it without folds. On the square net two nodes that meet at a corner count as touching too. More nodes and a small last reach make E small and F large.', signs: [['E', 'mean squared distance from a row to its node'], ['F', 'share of rows that lie across a fold'], ['K', 'number of nodes'], ['n', 'number of rows']] },
    { id: 'energy', title: 'The energy behind the step', tex: t`J(m_1, \dots, m_K) = \frac{1}{2n} \sum_{i=1}^{n} \sum_{k=1}^{K} h_{c_i k}\, \lVert x_i - m_k \rVert^2`, say: 'Springs between every row and every node, strong for the own node and weaker for the nodes around it.', signs: [['J', 'energy of all springs'], [t`h_{c_i k}`, 'strength of the spring between row i and node k']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`\frac{\partial J}{\partial m_k} = \frac{1}{n} \sum_{i=1}^{n} h_{c_i k}\, (m_k - x_i)`, say: 'With the nodes of the rows held fixed. Each node feels all rows, the far ones on the net only faintly.', signs: [['m_k', 'where node k stands in the table']] },
  ],
  derive: [
    { tex: t`J = \frac{1}{2n} \sum_i \sum_k h_{c_i k} \sum_{l} (x_{il} - m_{kl})^2`, say: 'Write out the columns l. Hold fixed for a moment which node each row belongs to, then every h is a plain number.' },
    { tex: t`\frac{\partial J}{\partial m_{kl}} = \frac{1}{2n} \sum_i h_{c_i k} \cdot 2 (x_{il} - m_{kl}) \cdot (-1) = \frac{1}{n} \sum_i h_{c_i k} (m_{kl} - x_{il})`, say: 'The chain rule: twice the bracket, times the derivative of the bracket, which is −1. All other nodes drop out.' },
    { tex: t`\frac{\partial J}{\partial m_{kl}} = 0 \;\Longrightarrow\; m_{kl} = \frac{\sum_i h_{c_i k}\, x_{il}}{\sum_i h_{c_i k}} = \tilde x_{kl}`, say: 'Set it to zero and solve. This is the step of the way with all rows together.' },
    { tex: t`\frac{\partial^2 J}{\partial m_{kl}^2} = \frac{1}{n} \sum_i h_{c_i k} = H_k > 0`, say: 'The second derivative is positive, so the mean is the lowest place and not the highest. Going there is at the same time the step of Newton\'s method.' },
    { tex: t`-\eta \frac{\partial}{\partial m_k} \frac{1}{2} \sum_{q} h_{c_i q} \lVert x_i - m_q \rVert^2 = \eta\, h_{c_i k}\, (x_i - m_k)`, say: 'Take the energy of a single row and go a small step down. That is the rule of Kohonen.' },
    { tex: t`\sum_i h_{c_i k}\, x_i = \sum_{c} h_{ck} \sum_{i:\, c_i = c} x_i`, say: 'To save time, first add up the rows of each node and then mix the sums. So a round costs nK distances and K² mixings, and not both multiplied.' },
    { tex: t`c_i = \arg\min_c \sum_k h_{ck} \lVert x_i - m_k \rVert^2 \quad \text{and not} \quad \arg\min_c \lVert x_i - m_c \rVert^2`, say: 'One honest gap is left. For J to fall in the first half of the round too, a row would have to choose the node that is cheapest together with its neighbours, as Heskes showed. The usual map takes the nearest node, which is quicker but not the same: on the trained net of the penguins both choices agree for 45 % of the rows. So it has no energy that always falls.' },
    { tex: t`\sigma \to 0: \quad h_{ck} \to \begin{cases} 1 & k = c \\ 0 & k \ne c \end{cases}`, say: 'Without any reach each node is the mean of its own rows, and the map becomes k-means with K centres.' },
  ],
  flow: {
    tex: t`\frac{d m_k}{dt} = -\frac{\partial J}{\partial m_k} = H_k (\tilde x_k - m_k) \;\Longrightarrow\; m_k(t) = \tilde x_k + e^{-H_k t} \left( m_k(0) - \tilde x_k \right)`,
    say: 'Let every node flow down the energy. As long as no row changes its node, the equation is solved exactly: each node runs straight to its weighted mean, and nodes that feel many rows run faster. The way with all rows together jumps to the end of this flow in one step, then the rows choose again and the reach shrinks. Row by row the net follows the same flow in small steps that are thrown by chance, one row at a time. Because the reach shrinks, it is a flow whose field changes with time. The picture shows where one node would be pulled from any place while the others stand still. The field bends where rows would change their node.',
    signs: [['m_k', 'where node k stands'], [t`\tilde x_k`, 'weighted mean of the rows for node k'], ['H_k', 'mean weight with which node k feels a row'], ['t', 'time of the flow']],
    view: 'flow',
  },
  ways: {
    batch: { say: 'All rows look for their node, then all nodes move at once. No step length has to be chosen, and the same start always gives the same net.', good: 'On the digits it needs less than a third of the time of the other way. It also ends closer to the rows: on the penguins the error is 0.20 and not 0.25.', bad: 'It has to see every row before the nodes move once, so a long file is read many times.' },
    online: { say: 'Each row pulls as soon as it comes. The order of the rows is drawn anew in every round.', good: 'The net stays a little smoother: on the penguins 2.0 % of the rows lie across a fold in the mean of 300 runs, with all rows together 3.3 %.', bad: 'Step length and order matter. Five runs on the digits ended between 449 and 453, all rows together at 435.' },
  },
  cost: { train: t`O(r\,n\,K\,d)`, predict: t`O(K\,d)`, memory: t`O(n\,d + K^2)`, say: 'In each of r rounds n rows look at K nodes over d columns. A new row is compared with the K nodes only, the old rows are not needed any more.' },
  good: [
    'A table that is too long to draw: thousands of rows become a hundred nodes that can be looked at one by one.',
    'New rows. Each one finds its node at once, by a rule and not by guessing.',
    'Long files. The net can learn from pieces. On 10,000 rows of ten groups in eight columns two passes row by row reach an error between 1.6 and 1.7, and 30 rounds with all rows at hand 1.45.',
    'Pictures: with the digits every node is itself a picture, and the net shows how one digit turns into another.',
  ],
  bad: [
    'Fine neighbourhoods. On the digits the trustworthiness is 0.976, t-SNE has 0.993 there.',
    'Data that bends in more directions than two. The flat net has to fold then.',
    'Few rows. On a net of 30 × 30 nodes the 333 penguins leave most nodes without any row.',
  ],
  mistakes: [
    'Reading distances off the net. Two nodes side by side may be far apart in the table. Look at the picture of the mean distances: on Three blobs nodes without rows are 0.51 away from their neighbours, nodes with rows 0.31.',
    'Reading sizes off the net. In Blobs of different density the widest group has 90 rows and gets 40 nodes, the narrowest has 120 rows and gets 31.',
    'Starting crumpled with a small reach. With a first reach of 0.05 on average 16 % of the penguins lie across a fold, with 0.5 it is 4 %.',
    'Shrinking the reach too far. With a last reach of 0.1 the error halves from 0.20 to 0.10, but 20 % of the penguins lie across a fold.',
    'Leaving the columns as they are. With one scale 99 % of the penguins belong to the most frequent species of their node, without it 81 %.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(4)
X = np.concatenate([rng.normal(m, 0.7, size=(50, 3)) for m in [(0, 0, 0), (4, 1, 0), (1, 5, 2)]])
across, up, rounds = 6, 4, 12

# places of the nodes on the net: a honeycomb
k = np.arange(across * up)
r = np.stack([k % across + 0.5 * (k // across % 2), k // across * np.sqrt(0.75)], 1)
gap = ((r[:, None] - r[None]) ** 2).sum(-1)

# start: flat along the two widest directions, one deviation to each side
Xc = X - X.mean(0)
s, dirs = np.linalg.svd(Xc, full_matrices=False)[1:]
dirs = dirs[:2] * np.sign(dirs[[0, 1], np.abs(dirs[:2]).argmax(1)])[:, None]
M = X.mean(0) + (2 * r / r.max(0) - 1) * (s[:2] / np.sqrt(len(X))) @ dirs

for t in range(rounds):
    reach = 3.0 * (0.7 / 3.0) ** (t / (rounds - 1))
    node = ((X[:, None] - M[None]) ** 2).sum(-1).argmin(1)      # nearest node of each row
    h = np.exp(-gap[node] / (2 * reach ** 2))                   # rows x nodes
    M = h.T @ X / h.sum(0)[:, None]                             # weighted means

print('mean squared distance to the node:', ((X[:, None] - M[None]) ** 2).sum(-1).min(1).mean().round(4))
answer = M`,
    library: `# scikit-learn has no such map. PyTorch does the same steps on the graphics card too, and scikit-learn helps with the start.
import numpy as np
import torch
from sklearn.decomposition import PCA

rng = np.random.default_rng(4)
X = np.concatenate([rng.normal(m, 0.7, size=(50, 3)) for m in [(0, 0, 0), (4, 1, 0), (1, 5, 2)]])
across, up, rounds = 6, 4, 12

k = torch.arange(across * up, dtype=torch.float64)
row = torch.div(k, across, rounding_mode='floor')
r = torch.stack([k % across + 0.5 * (row % 2), row * 0.75 ** 0.5], 1)
gap = torch.cdist(r, r) ** 2

pca = PCA(2).fit(X)
dirs = pca.components_ * np.sign(pca.components_[[0, 1], np.abs(pca.components_).argmax(1)])[:, None]
wide = pca.singular_values_ / np.sqrt(len(X))
x = torch.tensor(X)
M = x.mean(0) + (2 * r / r.amax(0) - 1) * torch.tensor(wide) @ torch.tensor(dirs)

for t in range(rounds):
    reach = 3.0 * (0.7 / 3.0) ** (t / (rounds - 1))
    node = torch.cdist(x, M).argmin(1)
    h = torch.exp(-gap[node] / (2 * reach ** 2))
    M = h.T @ x / h.sum(0)[:, None]

print('mean squared distance to the node:', round((torch.cdist(x, M).amin(1) ** 2).mean().item(), 4))
answer = M.numpy()`,
    way: 'batch',
    params: { across: 6, up: 4, rounds: 12, reach: 0.5, last: 0.7, scale: false },
    gives: 'nodes',
    near: 1e-9,
  },
  stage: { sets: ['moons', 'penguins', 'digits', 's-curve', 'blobs-density'], set: 'moons', way: 'batch', show: [0, 1], views: ['plane', 'graph', 'matrix', 'flow', 'pictures', 'values'], params: {}, names: { class: 'Class', values: { loss: 'Mean squared distance to the node', fold: 'Share of rows across a fold' } } },
  large: { server: 'mixture-large', gpu: null },
  related: ['k-means', 't-sne', 'umap', 'pca', 'autoencoder'],
  sources: [
    { title: 'T. Kohonen: Self-organized formation of topologically correct feature maps (1982)', url: 'https://doi.org/10.1007/BF00337288' },
    { title: 'E. Erwin, K. Obermayer, K. Schulten: Self-organizing maps: ordering, convergence properties and energy functions (1992)', url: 'https://doi.org/10.1007/BF00201801' },
    { title: 'T. Heskes: Energy functions for self-organizing maps (1999)', url: 'https://doi.org/10.1016/B978-044450270-4/50024-3' },
    { title: 'A. Gepperth, B. Pfülb: A rigorous link between self-organizing maps and Gaussian mixture models (2020)', url: 'https://arxiv.org/abs/2009.11710' },
    { title: 'T. Kohonen: Essentials of the self-organizing map (2013)', url: 'https://doi.org/10.1016/j.neunet.2012.09.018' },
  ],
};
