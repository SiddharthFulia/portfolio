const t = String.raw;

export default {
  slug: 'quantile-regression',
  title: 'Quantile regression',
  also: ['Median regression', 'Least absolute deviations, for the share 0.5', 'Pinball loss'],
  family: 'linear',
  level: 2,
  about: 'Draws a line with a chosen share of the rows below it, and a band that holds most of them.',
  idea: [
    'Ordinary regression answers with a mean. Often we want to know something else: how long does the journey take on nine days out of ten? Then we need a line with 90 % of the rows below it. Such a line is a quantile, and the share is called τ.',
    'The trick is an unfair price for errors. For τ = 0.9 a row above the line costs nine times as much as a row below it at the same distance. The cheapest line is then the one with nine of ten rows below it.',
    'Two such lines make a band. It may be narrow on one side and wide on the other, because each line finds its own slope. Nothing has to be known about the shape of the noise.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Three lines begin flat at the mean: the one for τ and the two outer ones. The price of an error is fixed.', eq: ['model', 'pinball', 'objective'] },
    { id: 'edge', title: 'Let go of one row', say: 'There is always a best line that lies on as many rows as it has numbers, two for one column. One of them is let go, the one that makes the loss fall fastest, and the line turns around the rest.', eq: ['edge'], ways: ['corners'] },
    { id: 'corner', title: 'Stop at the next row', say: 'While the line turns, it passes rows, and each one makes the fall less steep. Where the loss would rise again it stops. It lies on a row there, and that is the next corner.', eq: ['corner'], ways: ['corners'] },
    { id: 'bend', title: 'A Newton step', say: 'The loss with a round corner has a bend, so a parabola can be laid on it. The line jumps to the lowest point of the parabola.', eq: ['newton'], ways: ['smooth'] },
    { id: 'narrow', title: 'Sharpen the corner', say: 'The round corner becomes three times narrower, and the steps go on from where the line is. So it comes closer and closer to the real loss.', eq: ['rounded'], ways: ['smooth'] },
    { id: 'pull', title: 'Pull and push', say: 'Each row above pulls the line up with the strength τ, each row below pushes it down with 1 − τ. How far away the row is does not matter.', eq: ['slope'], ways: ['subgradient'] },
    { id: 'step', title: 'A small step', say: 'The line follows the sum of all pulls. The steps become shorter with the root of the round, because the slope never becomes 0 near a corner.', eq: ['step'], ways: ['subgradient'] },
    { id: 'level', title: 'The next line', say: 'The next of the three lines begins where the one before has ended. Only the price of an error is changed.', eq: ['level'], ways: ['corners', 'smooth'] },
    { id: 'done', title: 'Ready', say: 'All three lines lie where they should. The bars show which share of the rows is below each. Rows that lie on a line count as neither below nor above, so with few rows the share can be a good deal smaller than τ.', eq: ['objective'] },
  ],
  math: [
    { id: 'model', title: 'The line', tex: t`\hat q_\tau(x) = b + w_1 x_1 + \dots + w_d x_d`, say: 'The same form as in linear regression. Only what the line should do is different. Each share has its own w and b.', signs: [[t`\hat q_\tau(x)`, 'height below which the share τ of the answers should lie'], ['w_j', 'weight of column j'], ['b', 'height of the line where all columns are 0']] },
    { id: 'pinball', title: 'The price of one error', tex: t`\rho_\tau(r) = \begin{cases} \tau\, r & r \ge 0 \\ (\tau - 1)\, r & r < 0 \end{cases}, \qquad r_i = y_i - \hat q_\tau(x_i)`, say: 'It is called the pinball loss. Both sides are straight, with different slopes. For τ = 0.5 it is half the size of the error.', signs: [['r_i', 'error of row i, above 0 when the row lies above the line'], [t`\tau`, 'share of rows that should lie below']] },
    { id: 'objective', title: 'What is made small', tex: t`J(w, b) = \frac{1}{n} \sum_{i=1}^{n} \rho_\tau(r_i)`, say: 'The mean price over all rows. It has one valley, but it is made of flat pieces with corners between them, so it has no derivative everywhere.', signs: [['J', 'the loss'], ['n', 'number of rows']] },
    { id: 'slope', title: 'The pull of the rows', tex: t`\frac{\partial J}{\partial w} = -\frac{1}{n} \sum_{i=1}^{n} \psi_i\, x_i, \quad \frac{\partial J}{\partial b} = -\frac{1}{n} \sum_{i=1}^{n} \psi_i, \qquad \psi_i = \begin{cases} \tau & r_i \ge 0 \\ \tau - 1 & r_i < 0 \end{cases}`, say: 'Only the side on which a row lies counts. That is why rows far away can not pull the line to them. Where a row lies exactly on the line this is one of many possible slopes, a subgradient.', signs: [[t`\psi_i`, 'pull of row i']] },
    { id: 'step', title: 'A subgradient step', tex: t`(w, b) \leftarrow (w, b) - \frac{\eta}{\sqrt t}\; \nabla J`, say: 'A subgradient does not always point downhill, so the loss may rise for a moment. The best line that was seen is kept.', signs: [[t`\eta`, 'learning rate, in deviations of the answer'], ['t', 'number of the round'], [t`\nabla J`, 'both parts of the slope together']] },
    { id: 'edge', title: 'Leaving a corner', tex: t`B \delta_k = e_k, \;\; g = \sum_{i \notin H} \psi_i \begin{pmatrix} x_i \\ 1 \end{pmatrix}, \;\; n \frac{dJ}{ds} = \begin{cases} 1 - \tau - g^\top \delta_k & \text{up} \\ \tau + g^\top \delta_k & \text{down} \end{cases}`, say: 'If one row is let go and the others are held, the line can only move along one direction. Its slope is the pull of all free rows along it and the price of the row that is let go.', signs: [['H', 'the d + 1 rows on which the line lies'], ['B', 'table of these rows, each with a 1 at its end'], ['e_k', '1 in place k, 0 elsewhere'], [t`\delta_k`, 'how w and b move when row k is let go'], ['s', 'how far the line goes up or down at row k']] },
    { id: 'corner', title: 'How far to go', tex: t`a_i = \delta_k^\top \begin{pmatrix} x_i \\ 1 \end{pmatrix}, \quad t_i = \frac{r_i}{a_i}, \qquad t = \min \Big\{ t_i : \; n\,\frac{dJ}{ds} + \sum_{t_j \le t_i} |a_j| \ge 0 \Big\}`, say: 'The line meets row i after the way t_i. At that moment the row changes sides and the slope rises by the size of a_i. At the row where it is no longer below 0 the walk ends.', signs: [['a_i', 'how quickly the line comes nearer to row i, with the other sign when the walk goes down'], ['t_i', 'way until row i is met, only rows ahead count'], [t`\tau`, 'share of the line that walks, it is inside dJ/ds'], ['t', 'way to the next corner']] },
    { id: 'level', title: 'The three shares', tex: t`\tau, \qquad \tau_{\text{low}} = \frac{1 - \beta}{2}, \qquad \tau_{\text{high}} = \frac{1 + \beta}{2}`, say: 'For a band with 80 % of the rows the outer lines are those for 0.1 and 0.9.', signs: [[t`\beta`, 'share of rows between the outer lines']] },
    { id: 'rounded', title: 'The round corner', tex: t`\rho_{\tau, h}(r) = \tau\, r + h \log\!\big(1 + e^{-r/h}\big)`, say: 'Far from 0 it is the same as the pinball loss. Near 0 it is round, and h says how wide. It is never below the real loss, and at most 0.69 h above it.', signs: [['h', 'width of the round corner']] },
    { id: 'newton', title: 'A Newton step', tex: t`p_i = \frac{1}{1 + e^{r_i / h}}, \quad H_h = \frac{1}{nh} \sum_i p_i (1 - p_i) \begin{pmatrix} x_i \\ 1 \end{pmatrix} \begin{pmatrix} x_i \\ 1 \end{pmatrix}^{\!\top}, \qquad (w, b) \leftarrow (w, b) - H_h^{-1} \nabla J_h`, say: 'Now a row is below the line only to the degree p. Only rows near the line have a bend. If a full step does not lower the loss, it is halved.', signs: [['p_i', 'how much row i counts as below'], ['H_h', 'second derivatives of the round loss'], [t`\tau`, 'share of the line, it is inside the slope of J'], ['J_h', 'the loss with the round corner']] },
  ],
  derive: [
    { tex: t`J(b) = \frac1n \Big( \tau \sum_{y_i \ge b} (y_i - b) + (1 - \tau) \sum_{y_i < b} (b - y_i) \Big)`, say: 'Begin with a line that has only a height b, no columns. Split the sum into the rows above and below.' },
    { tex: t`\frac{\partial J}{\partial b} = -\tau\, \frac{\#\{y_i \ge b\}}{n} + (1 - \tau)\, \frac{\#\{y_i < b\}}{n} = F_n(b) - \tau`, say: 'F is the share of rows below b. The shares above and below add up to 1, and most of it cancels.' },
    { tex: t`\frac{\partial J}{\partial b} = 0 \;\Longrightarrow\; F_n(b) = \tau`, say: 'The loss is lowest where the share of rows below is τ. So the unfair price leads to the quantile. For τ = 0.5 that is the median.' },
    { tex: t`0 \in \partial J(w, b) \;\Longrightarrow\; -\tau \le g^\top \delta_k \le 1 - \tau \quad \text{for every } k \in H`, say: 'With columns: at the best corner no edge goes down, in neither direction. These are the two slopes from above, both at least 0. It is the test by which the exact way knows that it is ready.' },
    { tex: t`\min_{w,\, b,\, u,\, v} \; \tau \sum_i u_i + (1 - \tau) \sum_i v_i \quad \text{with} \quad b + w^\top x_i + u_i - v_i = y_i, \;\; u, v \ge 0`, say: 'The same problem with an up part u and a down part v for each error. All of it is linear. A linear programme has a best answer at a corner, and at a corner d + 1 of the errors are 0. So there is a best line that lies on d + 1 rows. Others may be just as good: for τ = 0.5, no columns and an even number of rows every height between the two middle ones is.' },
    { tex: t`0 \le \rho_{\tau, h}(r) - \rho_\tau(r) = h \log\!\big(1 + e^{-|r|/h}\big) \le h \log 2`, say: 'How wrong the round loss can be: take the two formulas apart for r above and below 0. The same bound holds for the means, so the line found with h has a loss at most 0.69 h above the best one.' },
    { tex: t`\frac{\partial \rho_{\tau, h}}{\partial r} = \tau - \frac{1}{1 + e^{r/h}} = \tau - p, \qquad \frac{\partial^2 \rho_{\tau, h}}{\partial r^2} = \frac{p (1 - p)}{h}`, say: 'The jump of the pull has become a smooth change from τ − 1 to τ. The second derivative is above 0 everywhere, so Newton steps work.' },
  ],
  flow: {
    tex: t`\frac{d(w, b)}{dt} = \frac1n \sum_{i=1}^n \psi_i \begin{pmatrix} x_i \\ 1 \end{pmatrix}, \qquad \text{for } b \text{ alone:}\quad \frac{db}{dt} = \tau - F(b)`,
    say: 'Smaller and smaller subgradient steps become this differential equation. The right side jumps each time the line meets a row, so the curve is made of straight pieces, and there is no single formula for it. For a height alone it reads well: b rises while less than the share τ lies below it, and it rests at the quantile. If the answers are spread evenly over a length a, it can be solved: the distance to the quantile fades like exp(−t/a). In general the speed near the end is the density of the answers there. Rows are thin at the edges, so the outer lines arrive later than the middle one. The corner walk and the Newton steps do not follow this curve, they jump.',
    signs: [['F(b)', 'share of the answers below b'], ['t', 'time of the flow'], [t`\psi_i`, 'pull of row i, τ above the line and τ − 1 below']],
    view: 'flow',
  },
  ways: {
    corners: { say: 'The line always lies on rows. On the set with the widening noise it needs 11 corners for all three lines. Long tables begin with a part of the rows, and the corner found there is where the walk on more rows starts.', good: 'Exact, and quick with few columns: 200,000 rows with one column take about 0.3 seconds.', bad: 'The number of corners grows with the columns. 50,000 rows with 80 columns needed 2,122 corners on all rows, and 21 seconds.' },
    smooth: { say: 'Rounds the corner, and makes it three times narrower with each stage. With h = 0.02 deviations the mean loss of the three lines is 0.03 % above the best one on the same rows.', good: 'The number of steps hardly depends on the number of rows, and the work of a step can be shared out over pieces of a table.', bad: 'A wide corner spoils the outer lines: with h = 0.3 deviations the band that should hold 80 % of new rows holds 95 %.' },
    subgradient: { say: 'The simplest of the three: count who is above and who is below, and move. After 300 rounds the loss is the same as the exact one to four digits.', good: 'Each round is cheap, and nothing is solved. The same steps train neural networks that predict quantiles.', bad: 'With a rate of 0.05 the lines are still on their way after 300 rounds: the loss of the middle line is 0.545 where 0.408 is possible.' },
  },
  cost: { train: t`O(C \cdot nd)`, predict: 'O(d)', memory: 'O(nd + d^2)', say: 'C is the number of corners. In our tests it was about 5 to 30 for each number of a line, all three lines together, and it grew with the rows and columns. A Newton step costs d² products for each row near the line, a subgradient round 3d.' },
  good: [
    'You need a promise and not a mean: delivery times, stock, load, costs. The line for 0.9 is the promise that holds nine times out of ten.',
    'The spread of the answer changes with the columns. Each line finds its own slope.',
    'A few rows are far off. On the line with outliers the middle line has the slope 0.71 and least squares 1.00, where the rows were made with 0.70.',
    'Nothing is known about the shape of the noise.',
  ],
  bad: [
    'Few rows for many columns. On 60 flats with 12 columns a band for 80 % holds 60 % of new flats.',
    'Shares near 0 or 1. Of 200 rows only two lie above the line for 0.99, so very few rows decide where it goes.',
    'The relation is not straight. Then groups of rows lie on one side of the line, although the share is right over all rows.',
    'You need the whole shape of the answer. Each share is a model of its own.',
  ],
  mistakes: [
    'Leaving alpha at 1 in scikit-learn. That punishes the weights: on the widening line the slope of the middle line falls from 0.73 to 0.29. Set alpha=0 for plain quantile regression.',
    'Reading the lines outside of the data. Here the outer two cross at −1.3, and the rows begin at 0. Left of that the 10 % line is above the 90 % line.',
    'Judging the 0.9 line by its mean square error or R². It is not meant to lie in the middle. Use the pinball loss, and count the rows below.',
    'Checking the band on the rows it was trained on. With 50 columns and 200 rows it held 98 % of them, and only 59 % of new ones.',
    'Putting a band of equal width around a least squares line. On the widening noise it held all new rows with x below 2, and 60 % of those above 8. The quantile lines held 83 % and 75 %.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
x = rng.uniform(0, 10, size=200)
X = x[:, None]
y = 2 + 0.7 * x + (0.1 + 0.2 * x) * rng.normal(size=200)
tau = 0.9

# Start on two rows near the least squares line
A = np.column_stack([X, np.ones(len(X))])
c = A.shape[1]
r = y - A @ np.linalg.lstsq(A, y, rcond=None)[0]
hold = np.argsort(abs(r))[:c]

corners = 0
while True:
    D = np.linalg.inv(A[hold])            # column k: the way to go when row k is let go
    theta = D @ y[hold]
    r = y - A @ theta
    r[hold] = 0
    pull = np.where(r < 0, tau - 1, tau)
    pull[hold] = 0
    g = pull @ A @ D
    slope = np.concatenate([1 - tau - g, tau + g])
    k = slope.argmin()
    if slope[k] > -1e-9:
        break                             # no edge goes down any more
    a = (A @ D[:, k % c]) * (1 if k < c else -1)
    ahead = np.flatnonzero(a * r > 1e-12)
    ahead = ahead[np.argsort(r[ahead] / a[ahead])]
    stop = np.searchsorted(np.cumsum(abs(a[ahead])), -slope[k])
    hold[k % c] = ahead[stop]             # this row stops the walk
    corners += 1

print('corners:', corners, ' weight and height:', theta.round(4))
print('share below:', (y < A @ theta - 1e-9).mean())

answer = A @ theta`,
    library: `import numpy as np
from sklearn.linear_model import QuantileRegressor

rng = np.random.default_rng(0)
x = rng.uniform(0, 10, size=200)
X = x[:, None]
y = 2 + 0.7 * x + (0.1 + 0.2 * x) * rng.normal(size=200)

# alpha is a penalty on the weights, and it is 1 if you don't say otherwise
low, mid, high = (QuantileRegressor(quantile=q, alpha=0).fit(X, y) for q in (0.1, 0.5, 0.9))
print('slopes:', low.coef_, mid.coef_, high.coef_)
print('inside:', ((low.predict(X) <= y + 1e-9) & (y <= high.predict(X) + 1e-9)).mean())

answer = high.predict(X)`,
    way: 'corners',
    params: { tau: 0.9 },
    same: 'exact',
    near: 1e-8,
  },
  stage: { names: { classes: ['below', 'inside', 'above'], values: { loss: 'Loss, mean of the lines', tau: 'Loss of the line for τ', slope: 'Length of the slope' } }, sets: ['line-widening', 'line-outliers', 'line', 'curve', 'flats', 'counts'], set: 'line-widening', way: 'corners', show: [0, 1], views: ['plane', 'series:edge', 'surface', 'flow', 'bars', 'series', 'values'], params: {} },
  large: { server: 'line-large' },
  related: ['linear-regression', 'poisson-regression', 'gradient-boosting', 'bayesian-linear-regression'],
  sources: [
    { title: 'R. Koenker, G. Bassett: Regression quantiles (1978)', url: 'https://doi.org/10.2307/1913643' },
    { title: 'R. Koenker, K. Hallock: Quantile regression (2001)', url: 'https://doi.org/10.1257/jep.15.4.143' },
    { title: 'I. Barrodale, F. Roberts: An improved algorithm for discrete l1 linear approximation (1973)', url: 'https://doi.org/10.1137/0710069' },
    { title: 'S. Portnoy, R. Koenker: The Gaussian hare and the Laplacian tortoise (1997), starting on a part of the rows', url: 'https://doi.org/10.1214/ss/1030037960' },
    { title: 'S. Zheng: Gradient descent algorithms for quantile regression with smooth approximation (2011)', url: 'https://doi.org/10.1007/s13042-011-0031-2' },
    { title: 'S. Volgushev, S. Chao, G. Cheng: Distributed inference for quantile regression processes (2019), the mean over pieces', url: 'https://doi.org/10.1214/18-AOS1730' },
    { title: 'scikit-learn: QuantileRegressor', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.QuantileRegressor.html' },
  ],
};
