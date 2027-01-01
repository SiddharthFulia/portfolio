const t = String.raw;

export default {
  slug: 'poisson-regression',
  title: 'Poisson regression',
  also: ['Log-linear model', 'Generalised linear model with a logarithm as link'],
  family: 'linear',
  level: 2,
  about: 'Predicts how many: counts that are never below zero, where each column multiplies the mean.',
  idea: [
    'How many visitors come, how many calls, how many faults? Such answers are whole numbers from 0 upwards. A straight line does not know that. On the set with the visitors it promises less than nobody for 21 of the 200 days.',
    'Poisson regression draws the line through the logarithm of the mean. Back from the logarithm the mean is always above 0, and a step to the right no longer adds something, it multiplies. Here one more hour of sun means 1.33 times as many visitors.',
    'It also knows that large counts shake more. Around a mean of 4 a count is usually off by 2, around a mean of 100 by 10. So an error of 5 weighs much on a quiet day and little on a busy one.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Every row gets the same mean, the mean of all answers. The dashed lines show between which counts nine of ten rows should lie.', eq: ['model', 'chance', 'objective'] },
    { id: 'work', title: 'Lay out the logarithms', say: 'Each answer is carried over to the scale of the logarithm, along the slope at the present mean. Each row gets a weight, which is its mean.', eq: ['work'], ways: ['newton'] },
    { id: 'solve', title: 'Least squares with weights', say: 'A straight line is laid through these points. That is ordinary linear regression, only that rows with a great mean count more.', eq: ['solve'], ways: ['newton'] },
    { id: 'slope', title: 'Find the slope', say: 'For each row the expected mean minus the count. Times the column and averaged, this says which way the loss falls.', eq: ['slope'], ways: ['descent', 'batch'] },
    { id: 'step', title: 'Move the curve', say: 'The weights go to their new place, in one jump or by a small step, and the curve bends.', eq: ['newton', 'step', 'batch'] },
    { id: 'done', title: 'Ready', say: 'The slope is 0 as far as the computer can tell. The expected and the seen counts can be compared.', eq: ['factor', 'objective'] },
  ],
  math: [
    { id: 'model', title: 'The model', tex: t`\eta_i = b + w_1 x_{i1} + \dots + w_d x_{id}, \qquad \mu_i = e^{\eta_i}`, say: 'The sum may be any number, the mean is always above 0. The logarithm that joins them is called the link.', signs: [[t`\mu_i`, 'mean that the model expects for row i'], [t`\eta_i`, 'its logarithm'], ['w_j', 'weight of column j'], ['b', 'logarithm of the mean where all columns are 0']] },
    { id: 'factor', title: 'What a weight says', tex: t`\frac{\mu(x_j + 1)}{\mu(x_j)} = \frac{e^{b + \dots + w_j (x_j + 1)}}{e^{b + \dots + w_j x_j}} = e^{w_j}`, say: 'One unit more in column j multiplies the mean, whatever the other columns are. A weight of 0 is the factor 1, no effect.', signs: [['w_j', 'weight of column j'], [t`e^{w_j}`, 'its factor']] },
    { id: 'chance', title: 'The chance of a count', tex: t`P(y \mid \mu) = \frac{\mu^y e^{-\mu}}{y!}, \qquad \text{mean} = \text{variance} = \mu`, say: 'This is the Poisson distribution: how often something happens if it can happen at any moment and no case waits for another. Its spread comes with its mean, there is no second number.', signs: [['P(y \\mid \\mu)', 'chance of the count y when the mean is known'], ['y!', '1 · 2 · … · y']] },
    { id: 'objective', title: 'What is made small', tex: t`J(w, b) = \frac{1}{n} \sum_{i=1}^{n} \Big( y_i \log \frac{y_i}{\mu_i} - y_i + \mu_i \Big) + \frac{\alpha}{2} \sum_j w_j^2`, say: 'The first part is half the mean deviance. It is 0 if every mean hits its count exactly. For a count of 0 the first term is 0. The last part is the penalty, and b is free of it.', signs: [['J', 'the loss'], ['y_i', 'count of row i'], ['n', 'number of rows'], [t`\alpha`, 'strength of the penalty']] },
    { id: 'slope', title: 'The slope', tex: t`\frac{\partial J}{\partial w_j} = \frac{1}{n} \sum_{i=1}^{n} (\mu_i - y_i)\, x_{ij} + \alpha w_j, \qquad \frac{\partial J}{\partial b} = \frac{1}{n} \sum_{i=1}^{n} (\mu_i - y_i)`, say: 'The same form as in linear and logistic regression: what is expected minus what was seen, times the column.', signs: [[t`\partial J / \partial w_j`, 'how the loss changes with the weight of column j'], [t`\partial J / \partial b`, 'the same for b'], [t`\mu_i - y_i`, 'how much too high the mean of row i is']] },
    { id: 'step', title: 'A step downhill', tex: t`(w, b) \leftarrow (w, b) - \frac{\eta}{\bar y}\, \nabla J`, say: 'The bend of this loss grows with the counts. Divided by the mean count, the same rate works for few and for many visitors.', signs: [['w', 'all weights'], [t`\eta`, 'learning rate'], [t`\bar y`, 'mean of all counts'], [t`\nabla J`, 'all parts of the slope together']] },
    { id: 'batch', title: 'A step on a few rows', tex: t`(w, b) \leftarrow (w, b) - \frac{\eta}{\bar y \cdot \max(1, \frac{d+1}{m})}\, \nabla J_{\text{batch}}`, say: 'The slope of m rows stands for the slope of all. If a batch has fewer rows than the model has numbers, the step is made shorter. This last part is a rule of our own, to keep small batches from jumping too far. You will not find it in the books.', signs: [['w', 'all weights'], [t`\eta`, 'learning rate'], ['m', 'rows in a batch'], ['d', 'number of columns']] },
    { id: 'newton', title: 'A Newton step', tex: t`H = \frac{1}{n} \sum_{i=1}^{n} \mu_i \begin{pmatrix} x_i \\ 1 \end{pmatrix} \begin{pmatrix} x_i \\ 1 \end{pmatrix}^{\!\top} + \alpha I_w, \qquad (w, b) \leftarrow (w, b) - H^{-1} \nabla J`, say: 'H tells how the slope changes. With it the step goes to the lowest point of the parabola that fits best here. If J does not fall, the step is halved.', signs: [['w', 'all weights'], ['H', 'table of the second derivatives'], ['I_w', '1 on the diagonal for the weights, 0 for b']] },
    { id: 'work', title: 'The working answer', tex: t`z_i = \eta_i + \frac{y_i - \mu_i}{\mu_i}, \qquad \text{weight}_i = \mu_i`, say: 'A count can be 0, and 0 has no logarithm. So the curve is replaced by its tangent at the present mean, and the count is read off there.', signs: [['z_i', 'count of row i on the scale of the logarithm'], ['y_i', 'the count itself'], [t`\mu_i`, 'its mean at present'], [t`\eta_i`, 'logarithm of this mean']] },
    { id: 'solve', title: 'Least squares with weights', tex: t`\min_{w, b} \sum_{i=1}^{n} \mu_i \big( z_i - b - w^\top x_i \big)^2`, say: 'The line that solves this is the same as the one after the Newton step. That is why the method is also called iteratively reweighted least squares.', signs: [['w^\\top x_i', 'weighted sum of the columns of row i']] },
  ],
  derive: [
    { tex: t`-\log P(y_i \mid \mu_i) = \mu_i - y_i \log \mu_i + \log y_i! = e^{\eta_i} - y_i \eta_i + \log y_i!`, say: 'The best weights make the counts we have seen most likely. Chances of many rows are multiplied, so we take the logarithm and add, with a minus to have something to make small.' },
    { tex: t`J_i = \log P(y_i \mid y_i) - \log P(y_i \mid \mu_i) = y_i \log \frac{y_i}{\mu_i} - y_i + \mu_i`, say: 'Subtract the best that any mean could reach for this row, which is the count itself. The factorial drops out, the place of the lowest point stays. Twice this is the deviance.' },
    { tex: t`\frac{\partial J_i}{\partial \eta_i} = e^{\eta_i} - y_i = \mu_i - y_i, \qquad \frac{\partial \eta_i}{\partial w_j} = x_{ij}, \quad \frac{\partial \eta_i}{\partial b} = 1`, say: 'The derivative of an exponential is itself. That is why the logarithm is the natural link here. The chain rule gives the slope.' },
    { tex: t`\frac{\partial J}{\partial b} = 0 \;\Longrightarrow\; \sum_i \mu_i = \sum_i y_i`, say: 'At the best place the expected visitors of all days add up to the visitors that came.' },
    { tex: t`\frac{\partial^2 J}{\partial w_j\, \partial w_k} = \frac1n \sum_i \mu_i\, x_{ij} x_{ik}, \qquad v^\top H v = \frac1n \sum_i \mu_i (v^\top x_i)^2 \ge 0`, say: 'Derive once more. All means are above 0, so the loss bends upwards in every direction. There is one valley and no wrong one.' },
    { tex: t`H \begin{pmatrix} w \\ b \end{pmatrix}_{\!\text{new}} = H \begin{pmatrix} w \\ b \end{pmatrix} - \nabla J = \frac1n \sum_i \begin{pmatrix} x_i \\ 1 \end{pmatrix} \big( \mu_i \eta_i + y_i - \mu_i \big) = \frac1n \sum_i \mu_i \begin{pmatrix} x_i \\ 1 \end{pmatrix} z_i`, say: 'Write the Newton step so that the new weights stand alone, here without a penalty. On the right appears z, and the whole line is the normal equation of least squares with the weights μ.' },
  ],
  flow: {
    tex: t`\frac{d(w, b)}{dt} = \frac1n \sum_{i=1}^n (y_i - \mu_i) \begin{pmatrix} x_i \\ 1 \end{pmatrix}, \qquad \text{for } b \text{ alone:}\quad \frac{d\mu}{dt} = \mu\,(\bar y - \mu) \;\Longrightarrow\; \mu(t) = \frac{\bar y}{1 + (\bar y / \mu_0 - 1)\, e^{-\bar y t}}`,
    say: 'Smaller and smaller steps downhill become this differential equation. With columns there is no formula for its solution. For b alone there is one: put μ = exp(b) and the chain rule gives the logistic equation, the same that describes a population in a limited space. Slow at first if the mean is far too low, then quick, then slow again at the mean of the counts. The speed near the end is the mean count itself, which is why the rate is divided by it. Newton steps do not follow this curve. From a mean of 1, with 8 as the goal, b would jump from 0 to 7, which is a mean of 1,097. This is the place where halving the step is needed.',
    signs: [[t`\mu_0`, 'mean at the start'], [t`\bar y`, 'mean of the counts'], ['t', 'time of the flow, rate times number of rounds']],
    view: 'flow',
  },
  ways: {
    newton: { say: 'Five rounds are enough on the visitors. The slope is 5 at the start, 1.7 after the first round, 0.0064 after the third and 0.00000000002 after the fifth. The right digits about double with each round.', good: 'No rate to choose, and few rounds: 200,000 rows with one column take about 0.2 seconds.', bad: 'The table of second derivatives costs d² products for each row, and d³ steps to solve.' },
    descent: { say: 'The simplest way. With the rate 0.3 it needs about 200 rounds for what Newton does in five.', good: 'Each round only costs a product with the table, so it also works with thousands of columns.', bad: 'The bend changes on the way. On the visitors a rate of 1.0 still settles, at 1.2 the steps jump to and fro for ever.' },
    batch: { say: 'Sixteen rows decide each step. After 20 rounds the loss is 0.50246, and 0.50245 is the lowest possible. Gradient descent with all rows is at 0.507 then.', good: 'Good weights after a few rounds, and the rows may come in pieces.', bad: 'The steps shake, so the rate has to fall towards the end.' },
  },
  cost: { train: t`O(T \cdot nd)`, predict: 'O(d)', memory: 'O(nd)', say: 'T rounds for the two kinds of steps. A Newton round costs nd² + d³ in place of nd, but a handful of rounds is usually enough.' },
  good: [
    'Counts: visitors, calls, accidents, goals, faults. The mean is never below 0, and the spread grows with it.',
    'Effects that multiply. Each weight becomes a factor that can be read aloud.',
    'Counts over different times or areas: put the logarithm of the time beside the sum, and the model predicts a rate.',
    'Other answers from 0 upwards as well, as long as the mean is what you want to know. They need not be whole numbers.',
  ],
  bad: [
    'The counts spread more than their mean, which is common. With luck of its own for each row our test gave a spread of 3.2 in place of 1. The weights were still right, but ranges made from the model were far too narrow.',
    'Many more zeros than the mean allows, for example because most shops were closed. That needs a second model for open or closed.',
    'Reading far outside of the data. The exponential runs away: 22 visitors after 10 hours of sun become about 380 after 20.',
    'Counts with an upper limit, like 7 of 10 questions. Logistic regression is made for those.',
  ],
  mistakes: [
    'Taking the logarithm of the counts and then ordinary least squares. A count of 0 has no logarithm, and adding 1 everywhere changes the factors.',
    'Leaving alpha at 1 in scikit-learn, where the penalty is on by default. With the hours brought to deviation 1 the factor per hour falls from 1.33 to about 1.27.',
    'Judging by the mean square error alone. Busy days decide it. The deviance measures every error against the spread that its mean allows.',
    'Not looking at the spread. Divide each squared error by its mean and take the average: well above 1 means that the counts are not Poisson.',
    'Forgetting that days are of different length. Twice the hours bring twice the cases, and a column with something else may get the credit.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(200, 2))
y = rng.poisson(np.exp(0.3 + 0.28 * X[:, 0] - 0.1 * X[:, 1]))

def loss(theta):
    mu = np.exp(A @ theta)
    with np.errstate(divide='ignore', invalid='ignore'):
        part = np.where(y > 0, y * np.log(y / mu), 0)
    return (part - y + mu).mean()

A = np.column_stack([X, np.ones(len(X))])
theta = np.array([0, 0, np.log(y.mean())])        # the same mean for all

for turn in range(50):
    mu = np.exp(A @ theta)
    slope = A.T @ (mu - y) / len(y)
    H = (A.T * mu) @ A / len(y)
    step = np.linalg.solve(H, slope)
    part = 1.0
    while loss(theta - part * step) > loss(theta) + 1e-12:
        part /= 2
    theta = theta - part * step
    if abs(slope).max() < 1e-10:
        break

print('rounds:', turn, ' weights and b:', theta.round(4))
print('factor of each column:', np.exp(theta[:2]).round(3))

mu = np.exp(A @ theta)
print('spread, 1 is Poisson:', ((y - mu) ** 2 / mu).mean().round(3))

answer = mu`,
    library: `import numpy as np
from sklearn.linear_model import PoissonRegressor

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(200, 2))
y = rng.poisson(np.exp(0.3 + 0.28 * X[:, 0] - 0.1 * X[:, 1]))

# alpha is the penalty, and it is 1 if you don't say otherwise
model = PoissonRegressor(alpha=0, solver='newton-cholesky', tol=1e-10).fit(X, y)
print('weights:', model.coef_, ' b:', model.intercept_)
print('share of the deviance explained:', model.score(X, y))

answer = model.predict(X)`,
    way: 'newton',
    same: 'exact',
    near: 1e-8,
  },
  stage: { names: { values: { loss: 'Loss', slope: 'Length of the slope' } }, sets: ['counts', 'line', 'flats'], set: 'counts', way: 'newton', show: [0, 1], views: ['plane', 'plane:work', 'series', 'surface', 'flow', 'bars', 'values'], params: {} },
  large: { server: 'counts' },
  related: ['linear-regression', 'logistic-regression', 'quantile-regression', 'ridge-regression'],
  sources: [
    { title: 'J. Nelder, R. Wedderburn: Generalized linear models (1972)', url: 'https://doi.org/10.2307/2344614' },
    { title: 'P. Green: Iteratively reweighted least squares for maximum likelihood estimation (1984)', url: 'https://doi.org/10.1111/j.2517-6161.1984.tb01288.x' },
    { title: 'scikit-learn: Generalized linear models', url: 'https://scikit-learn.org/stable/modules/linear_model.html#generalized-linear-models' },
    { title: 'scikit-learn: PoissonRegressor', url: 'https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.PoissonRegressor.html' },
  ],
};
