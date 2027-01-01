const t = String.raw;

export default {
  slug: 'mean-shift',
  title: 'Mean shift',
  also: ['Mode seeking', 'Density gradient clustering'],
  family: 'clustering',
  level: 2,
  about: 'Lets every point climb to the nearest peak of the density. Points that meet on a peak are a group.',
  idea: [
    'Put a small hill of sand on every point. Where many points are close, the hills pile up into a mountain. Now let every point climb: points that reach the same peak belong together.',
    'The climb needs no map. A point looks around in a window, takes the mean of all points it sees there, and goes to it. More of them stand on the uphill side, so the mean lies uphill. It does the same again from the new place, until the mean is where it already stands.',
    'The number of groups comes out by itself. What you choose is the width of the window. A narrow one sees every small bump as a peak, a wide one sees one great mountain.',
  ],
  phases: [
    { id: 'density', title: 'The density', say: 'Every row gets its hill, and the ground shows the sum of all. The arrows point uphill. The ring shows how far the window of one row reaches. Widths and lengths of steps are told with every column brought to deviation 1, places in the units of the table.', eq: ['density'] },
    { id: 'seed', title: 'Few starts', say: 'The rows are sorted into squares as wide as the window. One climber starts in the middle of every square that is not empty, in place of all its rows.', eq: ['seeds'], ways: ['bins'] },
    { id: 'climb', title: 'The climb', say: 'In each round all climbers go to the mean of their window. The steps are long on a slope and short near the peak, without anybody choosing a rate. Who hardly moves any more stands still.', eq: ['shift', 'flat'] },
    { id: 'join', title: 'Who is together?', say: 'With the Gaussian window, ends at the same place are one peak. With the flat window the best end is kept and all others within its radius go, then the next best.', eq: ['peak'] },
    { id: 'done', title: 'Back home', say: 'The rows return to their places in the colour of their peak. The ground shows which peak each place belongs to.', eq: ['peak'] },
  ],
  math: [
    { id: 'density', title: 'The density', tex: t`\hat f(x) = \frac{1}{n\, (2\pi h^2)^{d/2}} \sum_{i=1}^{n} \exp\!\left( -\frac{\lVert x - x_i \rVert^2}{2 h^2} \right)`, say: 'One bell of width h on every row, all added up. This is called a kernel density estimate. The flat window has domes in place of bells, as shown in the derivation.', signs: [[t`\hat f(x)`, 'estimated density at place x'], ['x_i', 'row i'], ['h', 'width of the window'], ['n', 'number of rows'], ['d', 'number of columns']] },
    { id: 'shift', title: 'The shift, Gaussian window', tex: t`x \leftarrow m(x) = \frac{\sum_i w_i(x)\, x_i}{\sum_i w_i(x)}, \quad w_i(x) = \exp\!\left( -\frac{\lVert x - x_i \rVert^2}{2 h^2} \right)`, say: 'The new place is the mean of all rows, and near ones weigh more.', signs: [['m(x)', 'weighted mean around x'], ['w_i(x)', 'weight of row i, seen from x'], ['h', 'width of the bell']] },
    { id: 'flat', title: 'The shift, flat window', tex: t`x \leftarrow m(x) = \frac{1}{N(x)} \sum_{\lVert x - x_i \rVert \le h} x_i`, say: 'The plain mean of the rows within the radius. All others count nothing.', signs: [['N(x)', 'how many rows are within h of x'], ['h', 'radius of the window']] },
    { id: 'slope', title: 'The slope of the log density', tex: t`\frac{\partial \log \hat f}{\partial x_j} = \frac{m_j(x) - x_j}{h^2}`, say: 'Column by column, the way to the mean is the slope times h². This is the heart of the method: nobody has to work out a derivative, the mean is one.', signs: [['x_j', 'column j of the place'], ['m_j(x)', 'column j of the mean']] },
    { id: 'seeds', title: 'The starts', tex: t`\{\, h \cdot \operatorname{round}(x_i / h) : i = 1, \dots, n \,\}`, say: 'Every row is rounded to the middle of its square. Equal places are kept once.', signs: [['h', 'side of a square, the same as the width of the window'], ['n', 'how many rows are rounded']] },
    { id: 'peak', title: 'Groups', tex: t`x_i \text{ and } x_j \text{ in one group} \;\Longleftrightarrow\; \lim_{t \to \infty} x_i^{(t)} = \lim_{t \to \infty} x_j^{(t)}`, say: 'Two rows belong together when they climb to the same peak. In the run, a climber stands still when its step is shorter than a thousandth of h, and ends closer than a tenth of h count as the same.', signs: [[t`x_i^{(t)}`, 'where row i stands after t steps']] },
    { id: 'rule', title: 'A first width', tex: t`h = s\, n^{-1/(d+4)}, \qquad h_{\text{flat}} = h \sqrt{d + 2}`, say: 'Scott\'s rule for columns with deviation 1: the more rows, the finer one may look. It is made for drawing a density, so the setting s makes it narrower or wider. A flat window of radius h times √(d + 2) spreads as far as a bell of width h.', signs: [['s', 'part of that width, set below the picture']] },
  ],
  derive: [
    { tex: t`\hat f(x) = c \sum_i w_i(x), \qquad \frac{\partial w_i}{\partial x_j} = w_i(x)\, \frac{x_{ij} - x_j}{h^2}`, say: 'The chain rule: the derivative of the exponential is itself, times the derivative of what stands in it. c is the number in front.' },
    { tex: t`\frac{\partial \hat f}{\partial x_j} = \frac{c}{h^2} \sum_i w_i(x)\, (x_{ij} - x_j) = \frac{c}{h^2} \Big( \sum_i w_i(x) \Big) \big( m_j(x) - x_j \big)`, say: 'Take the sum of the weights out of the bracket. What is left in it is the weighted mean minus the place itself.' },
    { tex: t`\nabla \log \hat f(x) = \frac{\nabla \hat f(x)}{\hat f(x)} = \frac{m(x) - x}{h^2} \;\Longrightarrow\; m(x) = x + h^2\, \nabla \log \hat f(x)`, say: 'Divided by the density, the sum of the weights cancels. So each shift is a step uphill on the log density, with the rate h². In empty places the density is tiny and its slope too, but the slope of the log is not: that is why far points take long steps.' },
    { tex: t`\log \frac{\hat f(y)}{\hat f(x)} = \log \sum_i p_i \exp\!\left( \frac{\lVert x - x_i \rVert^2 - \lVert y - x_i \rVert^2}{2h^2} \right), \qquad p_i = \frac{w_i(x)}{\sum_l w_l(x)}`, say: 'Does a step ever lead down? Write the new density with the old weights. The p add up to 1.' },
    { tex: t`\log \frac{\hat f(y)}{\hat f(x)} \;\ge\; \sum_i p_i\, \frac{\lVert x - x_i \rVert^2 - \lVert y - x_i \rVert^2}{2 h^2}`, say: 'Jensen\'s inequality, as in the EM algorithm: the log of a mean is at least the mean of the logs. The right side is greatest when y is the weighted mean of the rows, and that is m(x).' },
    { tex: t`y = m(x): \qquad \log \hat f(m(x)) - \log \hat f(x) \;\ge\; \frac{\lVert m(x) - x \rVert^2}{2 h^2} \;\ge\; 0`, say: 'Multiply out the squares and nearly everything cancels. So the density rises with every shift, and by more when the step is longer. No rate had to be found for this.' },
    { tex: t`\hat f_E(x) = \frac{c_E}{n} \sum_{\lVert x - x_i \rVert \le h} \left( 1 - \frac{\lVert x - x_i \rVert^2}{h^2} \right), \qquad \frac{\partial \hat f_E}{\partial x_j} = \frac{2 c_E\, N(x)}{n h^2} \big( m_j(x) - x_j \big)`, say: 'For the flat window the hills are domes, named after Epanechnikov. The derivative of each dome is the way to its row, with the same factor for all of them, and so the plain mean appears. Flat shifts climb this density, not the one made of bells.' },
  ],
  flow: {
    tex: t`\frac{dx}{dt} = \nabla \log \hat f(x), \qquad x_{t+1} = x_t + h^2\, \nabla \log \hat f(x_t)`,
    say: 'This is a true gradient flow. Each row moves along the steepest way up the log density, and a shift is Euler\'s step of length h² for it. A round cloud with variance σ² shows what that means. Blurred by the window its variance is σ² + h², the slope of the log is −(x − μ) / (σ² + h²), and the equation can be solved: the distance to the peak shrinks like exp(−t / (σ² + h²)). One shift multiplies it by σ² / (σ² + h²), which is always between 0 and 1. So in such a cloud the steps never jump over the peak, and a narrow window climbs slowly. On Three blobs 30 % of the width of Scott\'s rule takes 195 rounds, 150 % takes 11. With the flat window the way to the mean follows the slope of the density of domes in the same way, only the length of the step changes from place to place. The dashed line is the flow, worked out with the Runge-Kutta method, and the full one the steps.',
    signs: [['t', 'time, one shift lasts h²'], [t`\sigma^2`, 'variance of the round cloud in the example'], [t`\mu`, 'its centre']],
    view: 'flow',
  },
  ways: {
    gauss: { say: 'The window has no edge: near rows count much and far ones next to nothing. Every row climbs to its own end.', good: 'The density is smooth, so it has no edges that make false peaks. Each shift is exactly a step of length h² on the log density.', bad: 'In every round each climber meets all rows. 2,000 rows with eight columns took 7.3 seconds of processor time.' },
    flat: { say: 'All rows within the radius weigh the same. This is the window of scikit-learn, and the answers agree.', good: 'Only the squares around a climber are asked, and it ends after a finite number of steps. The same 2,000 rows took 0.7 seconds.', bad: 'The density has edges, and that can make false peaks. Each row goes to the nearest peak in the end, not to the one it climbed to.' },
    bins: { say: 'Few climbers start from the middles of the filled squares. All rows go to the nearest peak in the end.', good: '100,000 rows in two columns took 1.2 seconds.', bad: 'Some starts end beside a peak and make a group too many. On Three blobs it finds a fourth group.' },
  },
  cost: { train: t`O(T n^2 d)`, predict: t`O(T n d)`, memory: 'O(n d)', say: 'T rounds, n climbers, n rows around each of them. With few starts it is T times starts times rows. A new row has to climb as well. On large tables it goes only a part of the way and then takes the answer of the nearest row.' },
  good: [
    'Nobody has to say how many groups there are.',
    'Only one setting, and it has a meaning: how far apart two things must be to be two.',
    'No start to choose and no chance involved, so the same rows give the same groups.',
    'The peaks are typical places of each group, where the rows are densest. Strays hardly move them.',
  ],
  bad: [
    'Slow. Twice the rows are four times the work.',
    'Long or bent groups break into pieces, because their ridge has several tops. With the Gaussian window Two moons become five groups.',
    'One width for the whole table: what is right for a crowded place is too narrow for a thin one.',
    'With many columns the rows lie so far apart that an estimated density means little.',
  ],
  mistakes: [
    'Choosing too narrow a window. On Three blobs, 30 % of the width of Scott\'s rule gives 27 groups, and 15 of them are a single row. One of the 27 is no peak at all, its four rows stopped on ground that is nearly flat.',
    'Leaving the columns at different scales. One window then has to fit metres and millimetres.',
    'Reading every small group as a find. A stray row has its own little peak. On Two groups with strays, five of nine groups are one row.',
    'Setting the two windows to the same number. A flat window of radius h sees less than a bell of width h.',
    'Expecting groups of equal shares. Mean shift looks for peaks, and a low peak far away is a group as well.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(1)
X = np.concatenate([rng.normal(c, 0.6, size=(80, 2)) for c in [(0, 0), (5, 1), (1, 6)]])
h = 2.0

# Every row climbs: it goes to the mean of all rows within h
at = X.copy()
for step in range(300):
    far = np.sqrt(((at[:, None] - X) ** 2).sum(2))
    w = (far <= h).astype(float)            # flat window. Gaussian: np.exp(-far**2 / (2 * h**2))
    new = w @ X / w.sum(1, keepdims=True)
    moved = np.abs(new - at).max()
    at = new
    if moved < 1e-3 * h:
        break

# The best end is kept, all others within h of it go
count = (np.sqrt(((at[:, None] - X) ** 2).sum(2)) <= h).sum(1)
peaks = []
for i in np.argsort(-count, kind='stable'):
    if all(np.linalg.norm(at[i] - p) > h for p in peaks):
        peaks.append(at[i])
peaks = np.array(peaks)
print(step + 1, 'rounds,', len(peaks), 'peaks')
print(peaks.round(3))

answer = ((X[:, None] - peaks) ** 2).sum(2).argmin(1)`,
    library: `import numpy as np
from sklearn.cluster import MeanShift

rng = np.random.default_rng(1)
X = np.concatenate([rng.normal(c, 0.6, size=(80, 2)) for c in [(0, 0), (5, 1), (1, 6)]])

model = MeanShift(bandwidth=2.0).fit(X)
print(len(model.cluster_centers_), 'peaks')
print(model.cluster_centers_.round(3))

answer = model.labels_`,
    way: 'flat',
    params: { pick: false, h: 2, scale: false },
    same: 'labels',
    near: 0,
  },
  stage: { sets: ['blobs', 'blobs-density', 'blobs-stretched', 'moons', 'penguins'], set: 'blobs', way: 'gauss', show: [0, 1], views: ['plane', 'flow', 'bars', 'values'], params: {}, names: { class: 'Peak', values: { loss: 'Minus the mean log density', moved: 'Mean step', left: 'Still climbing' } } },
  large: { server: 'blobs-large', gpu: null },
  related: ['dbscan', 'k-means', 'gaussian-mixture', 'hierarchical-clustering', 'gradient-descent'],
  sources: [
    { title: 'K. Fukunaga, L. Hostetler: The estimation of the gradient of a density function, with applications in pattern recognition (1975)', url: 'https://doi.org/10.1109/TIT.1975.1055330' },
    { title: 'D. Comaniciu, P. Meer: Mean shift, a robust approach toward feature space analysis (2002)', url: 'https://doi.org/10.1109/34.1000236' },
    { title: 'M. Carreira-Perpiñán: A review of mean-shift algorithms for clustering (2015)', url: 'https://arxiv.org/abs/1503.00687' },
    { title: 'E. Arias-Castro, D. Mason, B. Pelletier: On the estimation of the gradient lines of a density and the consistency of the mean-shift algorithm (2016)', url: 'https://jmlr.org/papers/v17/ariascastro16a.html' },
    { title: 'scikit-learn: Mean shift', url: 'https://scikit-learn.org/stable/modules/clustering.html#mean-shift' },
  ],
};
