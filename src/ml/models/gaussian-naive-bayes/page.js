const t = String.raw;

export default {
  slug: 'gaussian-naive-bayes',
  title: 'Gaussian naive Bayes',
  also: ['GaussianNB', 'Naive Bayes for measured values'],
  family: 'chance',
  level: 1,
  about: 'Learns a bell curve for every column in every class, then asks which class fits a new row best.',
  idea: [
    'You have rows with measured values and the class of each row, for example the sizes of penguins and their species. For each class the model looks at one column at a time and keeps two numbers: the mean, and how far the values lie around it. Together they make a bell curve.',
    'A new row comes without its class. Each class has a curve for each column, and the height of the curve says how usual this value is there. Multiply the heights of all columns, and multiply by the share of the class. The class with the greatest product wins.',
    'It is called naive because it treats the columns as if they had nothing to do with each other inside a class. That is seldom true. The winner is often right all the same, but the chances it names are then too sure.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'No class has a curve of its own yet. Before any row is read nothing tells the classes apart.', eq: ['objective', 'running'] },
    { id: 'count', title: 'Count the rows', say: 'How many rows does each class have? Its part of all rows is the chance of the class before a single column is looked at.', eq: ['prior'], ways: ['all'] },
    { id: 'mean', title: 'Find the means', say: 'For each class and each column the values are added up and divided by the number of rows. This is the middle of the curve. A large file comes in pieces: each piece gets its own means and spreads, and they are joined to those so far.', eq: ['mean', 'merge'], ways: ['all'] },
    { id: 'spread', title: 'Find the spreads', say: 'A second pass takes the squared distance of each value from the mean of its class. Their mean says how wide the curve is.', eq: ['spread'], ways: ['all'] },
    { id: 'row', title: 'Take one row', say: 'The row moves the means of its class a little, by its distance divided by the number of rows so far. The spreads are corrected in the same moment. Then the row is forgotten.', eq: ['running', 'merge'], ways: ['rows'] },
    { id: 'smooth', title: 'Add a little safety', say: 'A column in which all rows of a class are equal would have spread 0, and its curve would be endlessly high. So a small part of the widest column is added to every squared spread.', eq: ['safety'] },
    { id: 'border', title: 'Draw the borders', say: 'Every place of the plane goes to the class with the greatest product. Where two products are equal, there is the border. With more than two columns the others are held at their mean for this picture.', eq: ['rule'] },
    { id: 'ask', title: 'Ask about one row', say: 'The row that was hardest to judge is taken once more. Column after column is multiplied in, and the chances move with each of them.', eq: ['bayes'] },
    { id: 'done', title: 'Done', say: 'Shares, means and spreads are all the model keeps. The rows are no longer needed.', eq: ['objective'] },
  ],
  math: [
    { id: 'bayes', title: 'The rule of Bayes', tex: t`P(c \mid x) = \frac{\pi_c \prod_{j=1}^{d} p(x_j \mid c)}{\sum_{k} \pi_k \prod_{j=1}^{d} p(x_j \mid k)}`, say: 'From “how usual is this row in class c” to “how likely is class c for this row”. The sum below makes all chances together 1.', signs: [[t`P(c \mid x)`, 'chance of class c after the row was seen'], [t`\pi_c`, 'chance of class c before, its share'], [t`p(x_j \mid c)`, 'height of the curve of class c for column j'], ['x_j', 'value of the row in column j'], ['d', 'number of columns']] },
    { id: 'curve', title: 'The bell curve', tex: t`p(x_j \mid c) = \frac{1}{\sqrt{2\pi\sigma_{cj}^2}} \exp\left( -\frac{(x_j - \mu_{cj})^2}{2\sigma_{cj}^2} \right)`, say: 'Highest at the mean, lower with every step away from it. A narrow curve is higher, because the area below each curve is 1. Here the letter π without an index is the number 3.14…', signs: [[t`\mu_{cj}`, 'mean of column j in class c'], [t`\sigma_{cj}^2`, 'squared spread of column j in class c, the variance']] },
    { id: 'objective', title: 'What is made small', tex: t`J = -\frac{1}{n} \sum_{i=1}^{n} \left[ \log \pi_{y_i} + \sum_{j=1}^{d} \log p(x_{ij} \mid y_i) \right]`, say: 'The mean surprise over the rows and their classes: small when the curves are high where the rows really lie. Logarithms turn the long product into a sum, so nothing becomes too small for the computer.', signs: [['J', 'mean surprise, in natural logarithms'], ['n', 'number of rows'], ['y_i', 'class of row i']] },
    { id: 'prior', title: 'The share of a class', tex: t`\pi_c = \frac{n_c}{n}`, say: 'Count and divide. If the classes will be equally frequent later, set all shares alike instead.', signs: [['n_c', 'number of rows of class c']] },
    { id: 'mean', title: 'The mean', tex: t`\mu_{cj} = \frac{1}{n_c} \sum_{i:\, y_i = c} x_{ij}`, say: 'Only the rows of class c count. One sum for every class and column.', signs: [['x_{ij}', 'value of row i in column j']] },
    { id: 'spread', title: 'The spread', tex: t`\sigma_{cj}^2 = \frac{1}{n_c} \sum_{i:\, y_i = c} \left( x_{ij} - \mu_{cj} \right)^2`, say: 'The mean of the squared distances. It is divided by the number of rows, not by one less, because this is the value that makes J smallest.' },
    { id: 'running', title: 'The same with one row at a time', tex: t`\begin{gathered} \mu^{(m)} = \mu^{(m-1)} + \frac{x_m - \mu^{(m-1)}}{m}, \\[4pt] S^{(m)} = S^{(m-1)} + \left( x_m - \mu^{(m-1)} \right)\left( x_m - \mu^{(m)} \right) \end{gathered}`, say: 'Welford\'s rule of 1962. Mean and sum of squares are right after every single row, and S divided by m is the squared spread. It loses fewer digits than adding up the squares and taking something off at the end.', signs: [['m', 'rows of this class so far'], ['x_m', 'value of the newest row'], [t`\mu^{(m)}`, 'mean of the first m rows'], ['S^{(m)}', 'sum of their squared distances from it']] },
    { id: 'merge', title: 'Two parts become one', tex: t`\begin{gathered} \mu = \mu_a + \frac{n_b}{n_a + n_b}\, \delta, \\[10pt] S = S_a + S_b + \frac{n_a n_b}{n_a + n_b}\, \delta^2, \qquad \delta = \mu_b - \mu_a \end{gathered}`, say: 'Large files are read in pieces. Each piece gets its own mean and sum, and two of them are joined without looking at a row again.', signs: [['n_a', 'rows in the first part'], ['n_b', 'rows in the second part'], [t`\delta`, 'distance between the two means']] },
    { id: 'safety', title: 'The safety', tex: t`\sigma_{cj}^2 \leftarrow \sigma_{cj}^2 + \varepsilon, \qquad \varepsilon = \varepsilon_0 \cdot \max_j \operatorname{Var}(x_j)`, say: 'The same amount for all columns, measured by the widest of them, as in scikit-learn. With the usual setting it only matters for columns that hardly vary.', signs: [[t`\varepsilon`, 'what is added to every squared spread'], [t`\varepsilon_0`, 'the setting']] },
    { id: 'rule', title: 'The answer', tex: t`\begin{gathered} \hat y(x) = \arg\max_{c} \Big[ \log \pi_c \\[4pt] {} - \sum_{j=1}^{d} \left( \frac{(x_j - \mu_{cj})^2}{2\sigma_{cj}^2} + \frac{1}{2} \log \sigma_{cj}^2 \right) \Big] \end{gathered}`, say: 'To find the winner the sum below the fraction is not needed, it is the same for all classes. What is left is a distance from the mean, measured in spreads, and a charge for wide curves.', signs: [[t`\hat y(x)`, 'class that is predicted']] },
    { id: 'slopes', title: 'The partial derivatives', tex: t`\begin{gathered} \frac{\partial J}{\partial \mu_{cj}} = -\frac{1}{n} \sum_{i:\, y_i = c} \frac{x_{ij} - \mu_{cj}}{\sigma_{cj}^2}, \\[10pt] \frac{\partial J}{\partial \sigma_{cj}^2} = \frac{1}{2n} \sum_{i:\, y_i = c} \left[ \frac{1}{\sigma_{cj}^2} - \frac{(x_{ij} - \mu_{cj})^2}{\sigma_{cj}^4} \right] \end{gathered}`, say: 'Nobody has to walk along these slopes. Both can be set to zero and solved, and that gives the mean and the spread above.', signs: [[t`\partial J / \partial \mu_{cj}`, 'how J changes when this mean moves'], [t`\partial J / \partial \sigma_{cj}^2`, 'how J changes when this curve gets wider']] },
  ],
  derive: [
    { tex: t`P(c, x) = P(c)\, p(x \mid c) = p(x)\, P(c \mid x)`, say: 'A class and a row that come together can be told in two orders: first the class and then the row, or first the row and then the class. Both give the same chance.' },
    { tex: t`\begin{gathered} P(c \mid x) = \frac{P(c)\, p(x \mid c)}{p(x)}, \\[4pt] p(x) = \sum_{k} P(k)\, p(x \mid k) \end{gathered}`, say: 'Divide by p(x). That is the rule of Bayes. The sum below collects all the ways in which this row can come about.' },
    { tex: t`p(x \mid c) = \prod_{j=1}^{d} p(x_j \mid x_1, \dots, x_{j-1}, c) \;\approx\; \prod_{j=1}^{d} p(x_j \mid c)`, say: 'The left part is always true. The right part is the naive step: inside a class a column is believed to say nothing about another one. It turns one curve over d dimensions into d simple curves.' },
    { tex: t`\begin{gathered} J(\pi, \mu, \sigma^2) = -\frac{1}{n} \sum_{c} \Big[ n_c \log \pi_c \\[10pt] {} - \sum_{j} \left( \frac{n_c}{2} \log 2\pi\sigma_{cj}^2 + \sum_{i:\, y_i = c} \frac{(x_{ij} - \mu_{cj})^2}{2\sigma_{cj}^2} \right) \Big] \end{gathered}`, say: 'Put in the bell curve and sort the rows by class. Each mean and each spread stands in its own part of the sum, so each can be found alone.' },
    { tex: t`\begin{gathered} \frac{\partial J}{\partial \mu_{cj}} = -\frac{1}{n\,\sigma_{cj}^2} \sum_{i:\, y_i = c} (x_{ij} - \mu_{cj}) = 0 \\[10pt] \Longrightarrow\; \mu_{cj} = \frac{1}{n_c} \sum_{i:\, y_i = c} x_{ij} \end{gathered}`, say: 'The distances above and below must cancel. Only the mean does that.' },
    { tex: t`\begin{gathered} \frac{\partial J}{\partial \sigma_{cj}^2} = \frac{1}{2n\,\sigma_{cj}^2} \left[ n_c - \frac{1}{\sigma_{cj}^2} \sum_{i:\, y_i = c} (x_{ij} - \mu_{cj})^2 \right] = 0 \\[10pt] \Longrightarrow\; \sigma_{cj}^2 = \frac{1}{n_c} \sum_{i:\, y_i = c} (x_{ij} - \mu_{cj})^2 \end{gathered}`, say: 'Here the variance is the variable, not its root. The bracket is zero when the variance is the mean squared distance.' },
    { tex: t`\begin{gathered} \frac{\partial}{\partial \pi_c} \left[ J + \lambda \Big( \sum_k \pi_k - 1 \Big) \right] = -\frac{n_c}{n\,\pi_c} + \lambda = 0 \\[10pt] \Longrightarrow\; \pi_c = \frac{n_c}{\lambda n}, \quad \lambda = 1 \end{gathered}`, say: 'The shares must add up to 1. A multiplier λ takes care of this condition, and adding up all shares shows that it is 1.' },
    { tex: t`\begin{gathered} \frac{\partial^2 J}{\partial \mu_{cj}^2} = \frac{n_c}{n\,\sigma_{cj}^2} > 0, \\[10pt] \frac{\partial^2 J}{\partial (\sigma_{cj}^2)^2} = \frac{n_c}{2n\,\sigma_{cj}^4} > 0, \\[10pt] \frac{\partial^2 J}{\partial \mu_{cj}\, \partial \sigma_{cj}^2} = 0 \end{gathered}`, say: 'The second derivatives at this place are positive and do not mix. It is the only place where all slopes are zero, and J grows without end towards the edges, so it is the lowest one. The exception is a column that does not vary inside a class: there J falls without end as the spread goes to 0, and the safety stops it.' },
    { tex: t`\begin{gathered} \log \frac{P(a \mid x)}{P(b \mid x)} = \log \frac{\pi_a}{\pi_b} \\[10pt] {} + \sum_{j} \left[ \frac{1}{2} \log \frac{\sigma_{bj}^2}{\sigma_{aj}^2} + \frac{(x_j - \mu_{bj})^2}{2\sigma_{bj}^2} - \frac{(x_j - \mu_{aj})^2}{2\sigma_{aj}^2} \right] \end{gathered}`, say: 'The border between two classes is where this is zero. It contains squares of the columns, so in the plane the border is usually an ellipse, a parabola or a hyperbola. If both classes have the same spreads, the squares cancel and it is a straight line.' },
    { tex: t`\begin{gathered} m\,\mu^{(m)} = (m-1)\,\mu^{(m-1)} + x_m \\[4pt] \Longrightarrow\; \mu^{(m)} = \mu^{(m-1)} + \frac{x_m - \mu^{(m-1)}}{m} \end{gathered}`, say: 'The running mean is the same sum, written so that only the last mean has to be known.' },
  ],
  flow: {
    tex: t`\begin{gathered} \frac{d\mu}{ds} = \bar x - \mu, \\[10pt] \frac{d\sigma^2}{ds} = \bar\sigma^2 + (\bar x - \mu)^2 - \sigma^2, \qquad s = \ln m \end{gathered}`,
    say: 'With all rows at once no gradient is followed: the slopes are set to zero and solved, so there is no path and no equation for it. Row by row there is one. The step for row m has the length 1/m, and 1/m is nearly how far the clock s = ln m moves. On average over the rows the running mean is Euler\'s method for the first equation, which walks down the slope of half the squared distance to the true mean. Its solution is μ(s) = x̄ + (μ₀ − x̄)·exp(−s): the error of the start fades like 1/m. The spread follows, and for a while it is too large if the mean started far away. The arrows in the picture are this flow, the dashed line is the solution, and the real path shakes around it because rows come by chance.',
    signs: [['s', 'time of the flow, the logarithm of the number of rows'], [t`\bar x`, 'true mean of the class in this column'], [t`\bar\sigma^2`, 'true squared spread'], [t`\mu, \sigma^2`, 'what is known at this moment']],
    view: 'flow',
  },
  ways: {
    all: { say: 'The first pass gives the means, the second the distances from them. With 100,000 rows of eight columns and ten classes both passes together took 0.05 seconds here.', good: 'Nothing to wait for: one answer, exact up to the small safety.', bad: 'All rows must be there, or be read twice.' },
    rows: { say: 'Every row moves the means and spreads of its class and can then be thrown away. On the penguins the result differs from the other way only in the last digits, by 2 parts in 10¹⁵.', good: 'New rows can come at any time, also years later, and their order changes only the last digits.', bad: 'Old rows keep their full weight. If the world changes, the curves follow more and more slowly.' },
  },
  cost: { train: t`O(nd)`, predict: t`O(kd)`, memory: t`O(kd)`, say: 'One or two passes over the table, whatever it holds. For k classes and d columns it keeps k shares, k·d means and k·d spreads. Predicting a row needs one curve for each class and column.' },
  good: [
    'Learns in one pass, and never needs the old rows again.',
    'Needs few rows: with only 33 penguins to learn from it is right for about 95 % of the others, with 266 it is 97 %. Both are means of 300 splits that keep the share of each species.',
    'Its borders can bend. On the set Two rings it is right for 99.7 % of new points, while a straight line is no better than a coin.',
    'Every number in it can be read: this class, this column, this mean, this spread.',
  ],
  bad: [
    'Columns that say the same are counted each time. With the bill length of the penguins given ten times, the log loss on new rows grows from 0.11 to 0.63, although the same things are known.',
    'It cannot see that two columns matter only together. On the set Four corners it is right for 46 %, no better than a coin.',
    'Its chances are often far too sure. On the set Breast cancer 94 % are right, but the log loss is 0.62, eight times that of softmax regression.',
    'A class with a single row, or with rows that are all equal, gets a curve as thin as a needle and wins nowhere else. Then the safety has to be larger.',
    'One bell for each column: a class with two separate groups, or with a few extreme values, gets a curve that fits nobody.',
  ],
  mistakes: [
    'Taking the chances at their word. They are good for ranking rows, and poor as true probabilities when columns depend on each other.',
    'Making the safety large while columns have very different size. It is measured by the widest column: with 0.01 the body mass in grams drowns the millimetres, and the penguins fall from 96.9 % to 72 %.',
    'Leaving the safety tiny where many columns hardly vary. On the handwritten digits 0.01 in place of 0.000000001 lifts the hits from 84 % to 92 %.',
    'Keeping the shares of the training rows when the classes will be mixed differently later.',
    'Giving a column of classes as numbers, such as 1 for red and 2 for blue. A bell curve over them means nothing.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
y = rng.integers(0, 3, 300)
centre = np.array([[0.0, 0.0], [3.0, 1.0], [0.0, 4.0]])
width = np.array([[1.0, 0.5], [0.7, 1.5], [1.5, 1.0]])
X = centre[y] + width[y] * rng.normal(size=(300, 2))

# Learn: a share, a mean and a squared spread for each class
classes = np.unique(y)
share = np.array([np.mean(y == c) for c in classes])
mean = np.array([X[y == c].mean(axis=0) for c in classes])
var = np.array([X[y == c].var(axis=0) for c in classes]) + 1e-9 * X.var(axis=0).max()

# Row by row gives the same mean
m, running = 0, np.zeros(2)
for row in X[y == 0]:
    m += 1
    running += (row - running) / m
print('mean of class 0:', mean[0].round(4), 'row by row:', running.round(4))

# Predict: add logarithms, then turn them into chances that add up to 1
logs = np.log(share) - 0.5 * (np.log(2 * np.pi * var) + (X[:, None, :] - mean) ** 2 / var).sum(axis=2)
logs -= logs.max(axis=1, keepdims=True)
answer = np.exp(logs) / np.exp(logs).sum(axis=1, keepdims=True)
print('right:', np.mean(answer.argmax(axis=1) == y))`,
    library: `import numpy as np
from sklearn.naive_bayes import GaussianNB

rng = np.random.default_rng(0)
y = rng.integers(0, 3, 300)
centre = np.array([[0.0, 0.0], [3.0, 1.0], [0.0, 4.0]])
width = np.array([[1.0, 0.5], [0.7, 1.5], [1.5, 1.0]])
X = centre[y] + width[y] * rng.normal(size=(300, 2))

model = GaussianNB(var_smoothing=1e-9).fit(X, y)
print('means:', model.theta_.round(4))
print('squared spreads:', model.var_.round(4))

answer = model.predict_proba(X)
print('right:', model.score(X, y))`,
    way: 'all',
    gives: 'proba',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['penguins', 'iris', 'circles', 'moons', 'xor', 'wine', 'breast-cancer', 'mixture-large'], set: 'penguins', way: 'rows', show: [0, 1], views: ['plane', 'series', 'bars', 'flow', 'values'], params: {} },
  large: { server: 'mixture-large', gpu: null },
  related: ['text-naive-bayes', 'linear-discriminant-analysis', 'logistic-regression', 'gaussian-mixture', 'bayesian-linear-regression'],
  sources: [
    { title: 'P. Domingos, M. Pazzani: On the optimality of the simple Bayesian classifier under zero-one loss (1997)', url: 'https://doi.org/10.1023/A:1007413511361' },
    { title: 'D. Hand, K. Yu: Idiot\'s Bayes, not so stupid after all? (2001)', url: 'https://doi.org/10.1111/j.1751-5823.2001.tb00465.x' },
    { title: 'B. P. Welford: Note on a method for calculating corrected sums of squares and products (1962)', url: 'https://doi.org/10.1080/00401706.1962.10490022' },
    { title: 'T. Chan, G. Golub, R. LeVeque: Algorithms for computing the sample variance (1983)', url: 'https://doi.org/10.1080/00031305.1983.10483115' },
    { title: 'H. Robbins, S. Monro: A stochastic approximation method (1951)', url: 'https://doi.org/10.1214/aoms/1177729586' },
    { title: 'scikit-learn: Naive Bayes', url: 'https://scikit-learn.org/stable/modules/naive_bayes.html' },
  ],
};
