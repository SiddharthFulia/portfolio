const t = String.raw;

export default {
  slug: 'gaussian-mixture',
  title: 'Gaussian mixture',
  also: ['GMM', 'Expectation maximisation', 'EM algorithm'],
  family: 'clustering',
  level: 2,
  about: 'Finds groups shaped like stretched clouds and tells for every row how much it belongs to each.',
  idea: [
    'Imagine every group as a cloud of points that is thick in the middle and thin at the edge. Each cloud has a place, a shape and a share of all rows. A Gaussian mixture looks for the clouds that would most likely have made your table.',
    'There is a circle to break. If you knew which row came from which cloud, you could measure each cloud. If you knew the clouds, you could tell where each row came from. Expectation maximisation, EM for short, guesses the clouds and then does both in turn, and every round fits the rows at least as well as the one before.',
    'A row between two clouds is not forced to one side. It can belong 70 % to one and 30 % to the other, and it pulls at both of them with that weight.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'First one cloud over all rows, as a measure. Then the first guess of all clouds: the groups of k-means, or random rows as centres with wide rings around them.', eq: ['objective', 'model'] },
    { id: 'expect', title: 'E step: shares', say: 'For every row the density of each cloud is worked out at its place and multiplied by the share of the cloud. Divided by their sum, these are the shares of the row. The clouds stand still meanwhile.', eq: ['share', 'bell'], ways: ['kmeans', 'random'] },
    { id: 'maximise', title: 'M step: clouds', say: 'Every cloud takes the mean and the spread of the rows, each counted with its share. Centres move, rings turn and stretch. The shares of the rows stand still meanwhile. How far a centre moves is told in deviations of the columns, so that grams and millimetres can be added.', eq: ['centre', 'spread'], ways: ['kmeans', 'random'] },
    { id: 'piece', title: 'A piece of rows', say: 'A few rows get their shares, and the running means of all clouds move a little towards what these rows say. The clouds move after every piece, not once per round.', eq: ['piece'], ways: ['pieces'] },
    { id: 'again', title: 'Another start', say: 'EM only climbs to the next top. So it runs again from other starts, and the best end is kept.', eq: ['objective'], ways: ['kmeans', 'random'] },
    { id: 'count', title: 'How many?', say: 'The same search for 1, 2, 3 and more clouds. BIC weighs how well each one fits against how many numbers it needed.', eq: ['bic'] },
    { id: 'done', title: 'Kept', say: 'Each row is shown with the cloud it belongs to most. The pale places on the ground are those where two clouds have nearly the same say.', eq: ['model'] },
  ],
  math: [
    { id: 'model', title: 'The density of a mixture', tex: t`p(x) = \sum_{k=1}^{K} \pi_k\, \mathcal N(x \mid \mu_k, \Sigma_k)`, say: 'All clouds add up, each with its share.', signs: [['K', 'number of groups'], [t`\pi_k`, 'share of group k, all shares add up to 1'], [t`\mu_k`, 'centre of group k'], [t`\Sigma_k`, 'covariance of group k: how wide it is, and in which direction'], [t`\mathcal N`, 'the bell curve of the next formula']] },
    { id: 'bell', title: 'One bell curve', tex: t`\mathcal N(x \mid \mu, \Sigma) = \frac{\exp\!\left( -\tfrac12 (x - \mu)^\top \Sigma^{-1} (x - \mu) \right)}{(2\pi)^{d/2} \det(\Sigma)^{1/2}}`, say: 'High at the centre, lower with the distance. Σ measures this distance differently in each direction. The rings in the picture are the places at one and at two deviations from a centre.', signs: [[t`\mu`, 'the centre'], [t`\Sigma`, 'the covariance'], ['d', 'number of columns']] },
    { id: 'objective', title: 'What is made large', tex: t`\ell(\theta) = \frac1n \sum_{i=1}^{n} \log \sum_{k=1}^{K} \pi_k\, \mathcal N(x_i \mid \mu_k, \Sigma_k)`, say: 'The mean log likelihood: how well the clouds explain the rows. The number called loss on the stage is the same with a minus in front.', signs: [[t`\ell`, 'mean log likelihood of a row'], ['K', 'how many clouds are added up'], [t`\theta`, 'all shares, centres and covariances together'], ['n', 'number of rows']] },
    { id: 'share', title: 'E step: the shares of a row', tex: t`r_{ik} = \frac{\pi_k\, \mathcal N(x_i \mid \mu_k, \Sigma_k)}{\sum_{l=1}^{K} \pi_l\, \mathcal N(x_i \mid \mu_l, \Sigma_l)}`, say: 'The rule of Bayes: how likely is it that row i came from group k, now that its values are known? The shares of a row add up to 1.', signs: [['r_{ik}', 'share of row i in group k'], ['i', 'number of the row'], ['k', 'number of the group'], ['K', 'how many groups there are']] },
    { id: 'centre', title: 'M step: share and centre', tex: t`N_k = \sum_{i=1}^{n} r_{ik}, \qquad \pi_k = \frac{N_k}{n}, \qquad \mu_k = \frac{1}{N_k} \sum_{i=1}^{n} r_{ik}\, x_i`, say: 'The centre is a mean in which each row counts with its share.', signs: [['N_k', 'rows in group k, parts of rows added up'], ['k', 'the group that is moved']] },
    { id: 'spread', title: 'M step: the covariance', tex: t`\Sigma_k = \frac{1}{N_k} \sum_{i=1}^{n} r_{ik}\, (x_i - \mu_k)(x_i - \mu_k)^\top + \varepsilon I`, say: 'The spread around the new centre. This is what lets a ring turn. The small number on the diagonal keeps a group from shrinking to a point.', signs: [['N_k', 'rows in this group, as in the formula before'], ['k', 'the group whose ring changes'], [t`\varepsilon`, 'least variance, set below the picture'], ['I', 'ones on the diagonal, zeros elsewhere']] },
    { id: 'bound', title: 'The lower bound', tex: t`F(r, \theta) = \frac1n \sum_{i=1}^{n} \sum_{k=1}^{K} r_{ik} \log \frac{\pi_k\, \mathcal N(x_i \mid \mu_k, \Sigma_k)}{r_{ik}} \;\le\; \ell(\theta)`, say: 'Both steps raise this one number. The E step raises it until it touches the likelihood, the M step lifts both. The derivation below shows why.', signs: [['F', 'lower bound of the mean log likelihood'], ['r', 'any shares that add up to 1 for each row']] },
    { id: 'piece', title: 'EM in pieces', tex: t`s \leftarrow (1 - \rho_t)\, s + \rho_t\, \frac{1}{m} \sum_{i \in B} s(x_i), \qquad \rho_t = (t + 2)^{-\kappa}`, say: 'The M step needs only three means: of the shares, of share times row, and of share times row times row. They are kept as running means over the pieces, and after each piece the clouds are computed from them.', signs: [['s', 'the three running means of every group'], ['B', 'the rows of this piece'], ['m', 'how many they are'], ['t', 'how many pieces came before'], [t`\rho_t`, 'how much piece t counts'], [t`\kappa`, 'how fast that falls, above 0.5 and at most 1']] },
    { id: 'bic', title: 'How many groups', tex: t`\mathrm{BIC} = p \log n - 2 n\, \ell(\hat\theta), \quad p = K \big( 1 + d + \tfrac{d(d+1)}{2} \big) - 1`, say: 'Less is better. More groups always fit better, so each free number costs log n. A group has one share, d numbers for its centre and d(d + 1)/2 for its covariance. That last part is d with ellipses along the columns, and 1 with circles. One share is never free, as all add up to 1.', signs: [[t`\mathrm{BIC}`, 'Bayesian information criterion'], ['p', 'how many numbers were free'], ['K', 'groups that were tried'], ['n', 'rows they were tried on'], [t`\hat\theta`, 'the mixture that EM found']] },
  ],
  derive: [
    { tex: t`\ell(\theta) = \frac1n \sum_i \log \sum_k \pi_k\, \mathcal N_{ik}, \qquad \mathcal N_{ik} = \mathcal N(x_i \mid \mu_k, \Sigma_k)`, say: 'The trouble is the sum inside the logarithm. It ties all groups together, so setting the derivatives to zero gives no formula that can be solved.' },
    { tex: t`\log \sum_k \pi_k \mathcal N_{ik} = \log \sum_k r_{ik}\, \frac{\pi_k \mathcal N_{ik}}{r_{ik}} \;\ge\; \sum_k r_{ik} \log \frac{\pi_k \mathcal N_{ik}}{r_{ik}}`, say: 'Multiply and divide by any positive shares that add up to 1. The logarithm bends downwards, so the log of a mean is at least the mean of the logs. That is Jensen\'s inequality. Averaged over the rows, the right side is F.' },
    { tex: t`\ell(\theta) - F(r, \theta) = \frac1n \sum_i \sum_k r_{ik} \log \frac{r_{ik}}{p(k \mid x_i)} \;\ge\; 0, \qquad p(k \mid x_i) = \frac{\pi_k \mathcal N_{ik}}{\sum_l \pi_l \mathcal N_{il}}`, say: 'The gap is the Kullback-Leibler divergence between the chosen shares and those of Bayes. It is zero exactly when they are equal. So the E step closes the gap.' },
    { tex: t`n F = \sum_i \sum_k r_{ik} \Big[ \log \pi_k - \tfrac12 \log \det \Sigma_k - \tfrac12 (x_i - \mu_k)^\top \Sigma_k^{-1} (x_i - \mu_k) \Big] + \text{const}`, say: 'Now keep the shares and change the clouds. The logarithm stands directly at each Gaussian, and the groups no longer mix.' },
    { tex: t`\frac{\partial\, n F}{\partial \mu_k} = \sum_i r_{ik}\, \Sigma_k^{-1} (x_i - \mu_k) = 0 \;\Longrightarrow\; \mu_k = \frac{1}{N_k} \sum_i r_{ik} x_i`, say: 'The derivative of the square by the centre. The covariance can be taken away on the left, and the weighted mean is left.' },
    { tex: t`\frac{\partial\, n F}{\partial \Sigma_k} = \tfrac12\, \Sigma_k^{-1} \Big( \sum_i r_{ik} (x_i - \mu_k)(x_i - \mu_k)^\top - N_k \Sigma_k \Big) \Sigma_k^{-1} = 0`, say: 'Two rules are used: the derivative of log det Σ is the inverse of Σ, and that of the inverse is minus the inverse twice, once on each side. The bracket must be zero, which gives the covariance of the M step.' },
    { tex: t`\Sigma_k = \operatorname{diag}(\sigma_{k1}^2, \dots, \sigma_{kd}^2): \quad \frac{\partial\, n F}{\partial \sigma_{kj}^2} = \frac{1}{2 \sigma_{kj}^4} \sum_i r_{ik} (x_{ij} - \mu_{kj})^2 - \frac{N_k}{2 \sigma_{kj}^2} = 0`, say: 'For ellipses along the columns only the diagonal is free: each variance is the weighted mean of the squares in its column. For circles one variance serves all columns, and it is the mean of these d values.' },
    { tex: t`L = \sum_k N_k \log \pi_k + \lambda \Big( 1 - \sum_k \pi_k \Big), \qquad \frac{\partial L}{\partial \pi_k} = \frac{N_k}{\pi_k} - \lambda = 0, \qquad \frac{\partial L}{\partial \lambda} = 1 - \sum_k \pi_k = 0`, say: 'The shares must add up to 1, so a Lagrange multiplier λ comes in. The first equation says that every share is N divided by λ.' },
    { tex: t`1 = \sum_k \pi_k = \frac{1}{\lambda} \sum_k N_k = \frac{n}{\lambda} \;\Longrightarrow\; \lambda = n, \quad \pi_k = \frac{N_k}{n}`, say: 'The second equation fixes λ, since the shares of all rows together add up to n.' },
    { tex: t`\ell(\theta^{\text{new}}) \;\ge\; F(r, \theta^{\text{new}}) \;\ge\; F(r, \theta^{\text{old}}) = \ell(\theta^{\text{old}})`, say: 'First the bound, then the M step, then the closed gap after the E step. So no round of EM makes the likelihood smaller. This says nothing about the highest top, only that the way never leads down. The small ε on the diagonal is not part of this proof, and near the end it can cost a tiny bit.' },
    { tex: t`\frac{\partial \ell}{\partial \mu_k} = \frac1n\, \Sigma_k^{-1} \sum_i r_{ik} (x_i - \mu_k) \;\Longrightarrow\; \mu_k^{\text{new}} - \mu_k = \frac{n}{N_k}\, \Sigma_k\, \frac{\partial \ell}{\partial \mu_k}`, say: 'The slope of the likelihood itself has the same sum in it. So the M step moves a centre along this slope, stretched by a matrix that only has positive eigenvalues. EM is an uphill walk that chooses its own step.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} = M(\theta) - \theta, \qquad \frac{d\mu_k}{dt} = \frac{n}{N_k}\, \Sigma_k\, \frac{\partial \ell}{\partial \mu_k}, \qquad \frac{d\pi_k}{dt} = \pi_k \Big( \frac{\partial \ell}{\partial \pi_k} - \sum_l \pi_l \frac{\partial \ell}{\partial \pi_l} \Big)`,
    say: 'Call one whole round of EM M. Then a round is Euler\'s step of length 1 for this equation: the new value is the old one plus M(θ) − θ. For the centres and the shares it is a gradient flow in a bent space, where each group measures distance with its own covariance. The equation for the shares is the one that describes how kinds compete in nature: a group grows when it explains the rows better than the average does, and the sum stays 1. The equation has no solution in closed form, so the dashed line is worked out with the Runge-Kutta method. The arrows show where the next M step would put the centre of group 1 from any place, with everything else as it is now.',
    signs: [[t`M(\theta)`, 'the mixture after one round of EM from θ'], ['t', 'time, one unit is one round']],
    view: 'flow',
  },
  ways: {
    kmeans: { say: 'K-means gives hard groups, and their means and spreads are the first clouds. Then E and M steps follow until the likelihood stands still.', good: 'A safe start. On Stretched blobs a single start found the best top in 1,000 of 1,000 tries.', bad: 'K-means likes round groups of one size. When the truth is very different, EM has a long way from there.' },
    random: { say: 'K random rows are the centres, and each cloud is as wide as the whole table. They all see everything at first, and then part.', good: 'It can find tops that k-means misses. On Two moons with two groups 216 of 1,000 single starts ended higher than any of 1,000 from k-means.', bad: 'Single starts can fail. On Stretched blobs 86 of 1,000 ended at a lower top, so give it several.' },
    pieces: { say: 'The clouds move after every few rows, by running means that forget the past more and more slowly. It starts from k-means on a sample.', good: 'Gets good clouds from one look at a very long table, and never needs all rows in memory.', bad: 'The way is shaky, and it stops early on hard tables. On Stretched blobs it ends at −3.97 where full rounds reach −3.67.' },
  },
  cost: { train: t`O(T n K d^2)`, predict: t`O(K d^2)`, memory: t`O(K d^2)`, say: 'T rounds, and in each of them every row meets every group. With ellipses along the columns or circles, d² becomes d. One start on 100,000 rows with two columns and three groups took 0.4 seconds of processor time here.' },
  good: [
    'Groups may be long, tilted and of different size. On Stretched blobs the Rand index is 0.98, and k-means gets 0.42.',
    'It gives shares, not only names. You see which rows are doubtful.',
    'It is a real density. You can ask how likely a new row is, or draw new rows from it.',
    'With BIC there is a fair way to choose the number of groups.',
  ],
  bad: [
    'It only knows clouds. On Two rings with two groups it does no better than chance, with a Rand index of 0.',
    'The number of groups must be given, or tried out.',
    'EM ends at a top near its start, which need not be the highest.',
    'Full ellipses need about d²/2 numbers for each group. With many columns and few rows, use diagonal ones.',
  ],
  mistakes: [
    'Stopping too early. EM can creep for many rounds and then move on. On scaled Stretched blobs scikit-learn, with its usual tolerance of 0.001, stopped with a Rand index below 0.6 in 977 of 1,000 tries. With 0.000001 it passed 0.9 in 988.',
    'Letting a group shrink onto a single row. Its density grows without end there, and so does the likelihood. The least variance prevents it.',
    'Choosing the number of groups by the likelihood alone. It goes on rising with every group you add.',
    'Reading BIC as a proof. It assumes that the groups really are Gaussian. On Two moons it asks for six clouds, three to cover each moon.',
    'Trusting one start. Run several, and compare where they end.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(3)
turn = np.array([[1.5, 1.2], [0.0, 0.4]])
X = np.concatenate([rng.normal(size=(120, 2)) @ turn + c for c in [(0, 0), (1, 6), (8, 1)]])
(n, d), K = X.shape, 3

def log_parts(X, shares, centres, covs):
    "log of share times density, a row for each row and a column for each group"
    out = np.empty((len(X), K))
    for k in range(K):
        L = np.linalg.cholesky(covs[k])
        z = np.linalg.solve(L, (X - centres[k]).T)
        out[:, k] = np.log(shares[k]) - d / 2 * np.log(2 * np.pi) - np.log(np.diag(L)).sum() - (z**2).sum(0) / 2
    return out

# Start: rows that lie far apart as centres, each with the spread of the whole table
centres = X[[0]]
while len(centres) < K:
    far = ((X[:, None] - centres) ** 2).sum(2).min(1)
    centres = np.vstack([centres, X[far.argmax()]])
covs, shares = np.stack([np.cov(X.T)] * K), np.full(K, 1 / K)

before = -np.inf
for step in range(1000):
    # E step. The greatest log is taken out first, so nothing overflows
    parts = log_parts(X, shares, centres, covs)
    top = parts.max(1, keepdims=True)
    total = top + np.log(np.exp(parts - top).sum(1, keepdims=True))
    r = np.exp(parts - total)
    if total.mean() - before < 1e-9:
        break
    before = total.mean()
    # M step
    N = r.sum(0)
    shares, centres = N / n, r.T @ X / N[:, None]
    for k in range(K):
        D = X - centres[k]
        covs[k] = (r[:, [k]] * D).T @ D / N[k] + 1e-6 * np.eye(d)

p = (K - 1) + K * d + K * d * (d + 1) // 2
print('rounds:', step, ' mean log likelihood:', before.round(5), ' BIC:', (-2 * n * before + p * np.log(n)).round(2))
print(centres.round(3))

answer = r.argmax(1)`,
    library: `import numpy as np
from sklearn.mixture import GaussianMixture

rng = np.random.default_rng(3)
turn = np.array([[1.5, 1.2], [0.0, 0.4]])
X = np.concatenate([rng.normal(size=(120, 2)) @ turn + c for c in [(0, 0), (1, 6), (8, 1)]])

model = GaussianMixture(n_components=3, covariance_type='full', tol=1e-9, max_iter=1000, n_init=3, random_state=0).fit(X)
print('rounds:', model.n_iter_, ' mean log likelihood:', round(model.score(X), 5), ' BIC:', round(model.bic(X), 2))
print(model.means_.round(3))

answer = model.predict(X)`,
    way: 'kmeans',
    params: { k: 3, scale: false, tol: 1e-9, rounds: 1000 },
    same: 'labels',
    near: 0,
  },
  stage: { sets: ['blobs-stretched', 'blobs', 'blobs-density', 'moons', 'penguins', 'blobs-large'], set: 'blobs-stretched', way: 'kmeans', show: [0, 1], views: ['plane', 'flow', 'bars', 'series:bic', 'values'], params: {}, names: { class: 'Group', values: { loss: 'Minus the mean log likelihood', bound: 'Minus the lower bound' } } },
  large: { server: 'mixture-large', gpu: null },
  related: ['k-means', 'dbscan', 'mean-shift', 'linear-discriminant-analysis', 'gaussian-naive-bayes', 'variational-autoencoder'],
  sources: [
    { title: 'A. Dempster, N. Laird, D. Rubin: Maximum likelihood from incomplete data via the EM algorithm (1977)', url: 'https://doi.org/10.1111/j.2517-6161.1977.tb01600.x' },
    { title: 'R. Neal, G. Hinton: A view of the EM algorithm that justifies incremental, sparse, and other variants (1998)', url: 'https://www.cs.toronto.edu/~hinton/absps/em.htm' },
    { title: 'L. Xu, M. Jordan: On convergence properties of the EM algorithm for Gaussian mixtures (1996)', url: 'https://doi.org/10.1162/neco.1996.8.1.129' },
    { title: 'O. Cappé, E. Moulines: Online EM algorithm for latent data models (2009)', url: 'https://arxiv.org/abs/0712.4273' },
    { title: 'G. Schwarz: Estimating the dimension of a model (1978)', url: 'https://doi.org/10.1214/aos/1176344136' },
    { title: 'scikit-learn: Gaussian mixture models', url: 'https://scikit-learn.org/stable/modules/mixture.html' },
  ],
};
