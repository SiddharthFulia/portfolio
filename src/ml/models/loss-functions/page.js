const t = String.raw;

export default {
  slug: 'loss-functions',
  title: 'Loss functions',
  also: ['Cost functions', 'Error functions'],
  family: 'training',
  level: 1,
  about: 'The rule that says how bad a miss is, and with it whether a model learns a mean, a median or a chance.',
  idea: [
    'A model makes a guess, and the truth turns out different. A loss function turns that miss into a number. Training does nothing else than make the mean of these numbers small.',
    'The choice matters more than it seems. Give a model many values and allow it only one guess for all of them. Under squared errors the best guess is the mean, under plain distances it is the median, under lopsided prices a quantile. Same data, other rule, other answer.',
    'You can see why in the slope of the curve. The slope is the force with which a row pulls at the guess. If far rows pull harder, one stray value drags everything along. Move the stray with the slider and watch.',
    'For classes the guess is a score or a probability. Here the question is another one: does the loss lead to the true share, only to the right side, or to something in between?',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All rows get the same guess, and its mean loss is worked out.', eq: ['mean'] },
    { id: 'curve', title: 'One row', say: 'One error goes from far on one side to far on the other. The curve says what it costs, its slope how hard the row pulls.', eq: ['squares', 'absolute', 'huber', 'pinball', 'logistic', 'hinge', 'focal', 'classes'] },
    { id: 'pull', title: 'All rows pull', say: 'The slope of the mean loss is the mean of the slopes of all rows. Some pull up, others pull down.', eq: ['slope'] },
    { id: 'step', title: 'Step', say: 'The guess moves against the slope. Under a loss with a corner each row pulls with full force until the very end, so the guess jumps to and fro until the steps get short.', eq: ['step'] },
    { id: 'best', title: 'The best guess', say: 'Now without steps: the place where all pulls cancel is worked out exactly.', eq: ['zero'] },
    { id: 'sweep', title: 'What moves it', say: 'One value is taken from the middle to far away, or the share of class 1 from 5 % to 95 %. Each time the best guess is worked out anew.', eq: ['zero'] },
    { id: 'done', title: 'Done', say: 'The exact answer is compared with the place where the steps ended.', eq: ['zero'] },
  ],
  math: [
    { id: 'mean', title: 'What is made small', tex: t`J(c) = \frac1n \sum_{i=1}^{n} \ell(c - y_i)`, say: 'The mean loss of one guess for all rows.', signs: [['J', 'mean loss'], ['c', 'the guess'], ['y_i', 'true value of row i'], [t`\ell`, 'loss of one row'], ['n', 'number of rows']] },
    { id: 'squares', title: 'Squares', tex: t`\ell(e) = \tfrac12 e^2, \qquad \ell'(e) = e`, say: 'Twice as far costs four times as much and pulls twice as hard.', signs: [['e', 'error: guess minus true value']] },
    { id: 'absolute', title: 'Absolute error', tex: t`\ell(e) = |e|, \qquad \ell'(e) = \operatorname{sign}(e)`, say: 'Every row pulls with force 1, near or far. Only the side counts. At 0 the curve has a corner and no slope, the code takes 0 there.' },
    { id: 'huber', title: 'Huber', tex: t`\ell(e) = \begin{cases} \tfrac12 e^2 & |e| \le \delta \\ \delta \left( |e| - \tfrac12 \delta \right) & |e| > \delta \end{cases}, \qquad \ell'(e) = \max(-\delta, \min(\delta, e))`, say: 'A bowl in the middle, straight arms outside. Value and slope fit together at the edge.', signs: [[t`\delta`, 'edge between both parts']] },
    { id: 'pinball', title: 'Pinball', tex: t`\ell(e) = \begin{cases} -\tau\, e & e < 0 \\ (1 - \tau)\, e & e \ge 0 \end{cases}, \qquad \ell'(e) = \begin{cases} -\tau & e < 0 \\ 1 - \tau & e > 0 \end{cases}`, say: 'Guessing too low costs τ for each unit, guessing too high 1 − τ. With τ = 0.5 it is half the absolute error.', signs: [[t`\tau`, 'the share that should lie below the guess']] },
    { id: 'logistic', title: 'Logistic loss', tex: t`\ell(m) = -\log \sigma(m) = \log(1 + e^{-m}), \qquad \ell'(m) = -\sigma(-m)`, say: 'For two classes the margin is the score times +1 or −1, so it is positive when the score is on the right side.', signs: [['m', 'margin'], [t`\sigma(m) = 1/(1 + e^{-m})`, 'probability given to what really happened']] },
    { id: 'hinge', title: 'Hinge', tex: t`\ell(m) = \max(0,\, 1 - m), \qquad \ell'(m) = \begin{cases} -1 & m < 1 \\ 0 & m > 1 \end{cases}`, say: 'A row that is right with a margin of 1 costs nothing and no longer pulls.' },
    { id: 'focal', title: 'Focal loss', tex: t`\ell(m) = -(1 - q)^\gamma \log q, \quad q = \sigma(m), \qquad \ell'(m) = -(1 - q)^\gamma \big( (1 - q) - \gamma\, q \log q \big)`, say: 'Cross entropy times a factor that is nearly zero for rows already known well.', signs: [['q', 'probability given to the true class'], [t`\gamma`, 'focus, zero gives the logistic loss']] },
    { id: 'classes', title: 'Cross entropy and KL', tex: t`\ell = -\log q_y, \qquad J = -\sum_k p_k \log q_k = \underbrace{-\sum_k p_k \log p_k}_{H(p)} + \underbrace{\sum_k p_k \log \frac{p_k}{q_k}}_{\mathrm{KL}(p \,\|\, q)}`, say: 'The mean cross entropy has two parts: the entropy of the true shares, which no model can remove, and the KL divergence, the price of guessing wrong shares.', signs: [['p_k', 'true share of class k'], ['q_k', 'guessed share, the softmax of the scores'], ['q_y', 'guessed share of the class that really came'], ['H(p)', 'entropy']] },
    { id: 'slope', title: 'The pull of all rows', tex: t`J'(c) = \frac{\partial J}{\partial c} = \frac1n \sum_{i=1}^{n} \ell'(c - y_i)`, say: 'Each row gives the slope of its own loss. For classes the scores take the place of the guess.', signs: [["J'", 'slope of the mean loss']] },
    { id: 'step', title: 'The walk', tex: t`c \leftarrow c - \eta\, J'(c)`, say: 'Against the slope, as far as the learning rate says.', signs: [[t`\eta`, 'learning rate']] },
    { id: 'zero', title: 'Where it ends', tex: t`J'(c^*) = 0, \quad \text{or } J' \text{ jumps from} < 0 \text{ to} > 0 \text{ at } c^*`, say: 'All of these mean losses have one valley, so this is the lowest place. All are convex except the focal loss: its slope grows a little beyond 1 and then shrinks again on the wrong side. Losses with corners may have no zero slope, only a place where the sign changes, or a flat bottom: with an even number of values, every guess between the two middle ones is a median.', signs: [['c^*', 'the best guess']] },
  ],
  derive: [
    { tex: t`\frac1n \sum_i (c - y_i) = 0 \;\Longleftrightarrow\; c^* = \frac1n \sum_i y_i`, say: 'Squares: bring c to one side. The best guess is the mean. Every value has a part in it, so a value that moves by 1 moves the guess by 1/n, however far away it is.' },
    { tex: t`\frac1n \big( \#\{y_i < c\} - \#\{y_i > c\} \big) = 0`, say: 'Absolute error: every value below gives +1, every one above −1. They cancel when as many lie below as above. That is the median, and where exactly the far ones are does not matter.' },
    { tex: t`(1 - \tau)\, \#\{y_i < c\} - \tau\, \#\{y_i > c\} = 0 \;\Longrightarrow\; \#\{y_i < c\} = \tau\, n`, say: 'Pinball: the same count with unequal forces. If no value is equal to c, all n lie below or above, and the share below must be τ. That is a quantile.' },
    { tex: t`\sum_{|c - y_i| \le \delta} (c - y_i) + \delta\,(n_{\text{low}} - n_{\text{high}}) = 0 \;\Longrightarrow\; c^* = \bar y_{\text{near}} + \delta\, \frac{n_{\text{high}} - n_{\text{low}}}{n_{\text{near}}}`, say: 'Huber: near values pull like squares, far ones with the fixed force δ. So the guess is the mean of the near values, moved a little to the side with more far ones. Which values are near depends on c, so the code looks for the right piece.' },
    { tex: t`\ell(m) = \log(1 + e^{-m}) \;\Longrightarrow\; \ell'(m) = \frac{-e^{-m}}{1 + e^{-m}} = -\sigma(-m)`, say: 'The logistic loss is minus the log of a probability. Its slope is minus the probability given to the wrong class.' },
    { tex: t`J'(z) = -\pi\, \sigma(-z) + (1 - \pi)\, \sigma(z) = \sigma(z) - \pi = 0 \;\Longrightarrow\; \sigma(z^*) = \pi`, say: 'A share π of the rows is of class 1 and pulls up, the rest pulls down. Put in σ(−z) = 1 − σ(z): most of it cancels. At the best score the probability is the true share. That is why this loss gives probabilities one can trust.' },
    { tex: t`J'(z) = (1 - \pi) - \pi = 1 - 2\pi \quad \text{for } -1 < z < 1`, say: 'Hinge: between −1 and 1 all rows pull with force 1, so the larger class wins and the score runs to −1 or 1. The share itself is lost. With π = 0.5 the bottom is flat and every score between −1 and 1 is equally good.' },
    { tex: t`\frac{dq}{dm} = q(1 - q), \qquad \frac{d}{dq}\Big[ -(1 - q)^\gamma \log q \Big] = \gamma (1 - q)^{\gamma - 1} \log q - \frac{(1 - q)^\gamma}{q}`, say: 'Focal loss: the product rule for the outer part, the slope of the sigmoid for the inner one. Multiply both and take out (1 − q) to the power γ to get the slope above.' },
    { tex: t`\pi\, (1 - s)^\gamma \big( (1 - s) - \gamma s \log s \big) = (1 - \pi)\, s^\gamma \big( s - \gamma (1 - s) \log(1 - s) \big), \qquad s = \sigma(z^*)`, say: 'Setting its mean slope to zero gives an equation without a neat solution. With γ = 0 it says s = π. With any other γ that is no longer true, unless both classes are equally large. A loss whose best answer is the true share is called proper. Logistic loss and cross entropy are, focal and hinge are not.' },
    { tex: t`\frac{\partial \log q_j}{\partial z_k} = [j = k] - q_k \;\Longrightarrow\; \frac{\partial J}{\partial z_k} = -\sum_j p_j \big( [j = k] - q_k \big) = q_k - p_k`, say: 'Several classes: take the log of the softmax, e to the score over the sum of all of them, and derive. The shares add up to 1, and guessed minus true share is left.' },
    { tex: t`-\mathrm{KL}(p \,\|\, q) = \sum_k p_k \log \frac{q_k}{p_k} \le \sum_k p_k \Big( \frac{q_k}{p_k} - 1 \Big) = 1 - 1 = 0`, say: 'Because log u is never above u − 1, and equal only at u = 1. So KL is never negative, and it is zero only when all guessed shares are the true ones.' },
  ],
  flow: {
    tex: t`\frac{dc}{dt} = -J'(c): \qquad \text{squares: } c(t) = \bar y + (c_0 - \bar y)\, e^{-t}, \qquad \text{absolute: } \frac{dc}{dt} = \frac{n_{\text{above}} - n_{\text{below}}}{n}`,
    say: 'With tiny steps the walk becomes a flow, and the loss decides its form. Under squares the distance to the mean fades like an exponential: fast at first, and never quite there. Under absolute errors the guess runs at constant speed between two values and brakes only when it passes one. From 14 it reaches the median 5 after the time 18.4 and rests. Steps with a fixed learning rate jump over it: with the rate 2.5 and no falling rate the guess ends up jumping between 4.91 and 5.14 for ever. The dashed line in the picture is the exact flow.',
    signs: [['c_0', 'first guess'], [t`\bar y`, 'mean of the values'], [t`n_{\text{above}}, n_{\text{below}}`, 'how many values lie above and below the guess'], ['t', 'time: the sum of all learning rates so far']],
    view: 'flow',
  },
  ways: {
    squares: { say: 'Half the squared error. The best guess is the mean, and far values pull hardest. With the stray at 5 the best guess is 4.86, with the stray at 60 it is 9.86, above all ten other values.', good: 'Smooth everywhere and solved by one formula. Right when the errors follow a bell curve.', bad: 'One wrong entry in the data can move the answer as far as it likes.' },
    absolute: { say: 'The plain distance. The best guess is the median: 5, whether the stray is at 5 or at 60.', good: 'A few wild values change next to nothing.', bad: 'The slope never fades near the goal, so steps must get shorter to arrive.' },
    huber: { say: 'Squares near the guess, straight arms further out. With the edge at 1.5 the best guess stays at 5 while the stray goes from 10 to 60. A very small edge gives the median, a very large one the mean.', good: 'Smooth like squares, and a stray pulls only with a limited force.', bad: 'The edge must be chosen, and it depends on the unit of the values.' },
    pinball: { say: 'Too low and too high have different prices. With a quantile of 0.8 the best guess is 7: eight of the eleven values lie below it, two above.', good: 'Answers questions such as how much stock covers four days of five.', bad: 'For a quantile near 0 or 1 the answer rests on the few rows that lie out there.' },
    logistic: { say: 'Minus the log of the probability given to what happened. With 20 of 100 rows in class 1, the best probability is 0.2. Sure and wrong is very expensive.', good: 'The score becomes a probability that matches the true share.', bad: 'A row with a wrong label and a sure score has a large say.' },
    hinge: { say: 'Right with a margin of 1 costs nothing. The best score is −1 for every share below one half and 1 for every share above it. The slope jumps from −1 to 0 at the margin 1.', good: 'Rows that are safely right drop out, which makes support vector machines sparse.', bad: 'The score says which class, and nothing about how sure.' },
    focal: { say: 'Made for images in which nearly everything is background. With a focus of 2 a row known with 90 % costs 100 times less than under cross entropy.', good: 'Easy rows cannot drown the few hard ones by their number.', bad: 'Its probabilities are not the true shares: at 5 % in class 1 the best one is 0.25.' },
    classes: { say: 'Cross entropy for any number of classes. The best shares are the true ones, and what is left over is the entropy, 1.26 for the shares on this page. The KL divergence is the part above that.', good: 'One loss for two or for thousands of classes, and its slope by a score is only guessed share minus true share.', bad: 'Never reaches zero on classes that overlap, so the plain number says little without the entropy.' },
  },
  cost: { train: 'O(n)', predict: 'O(1)', memory: 'O(1)', say: 'Each row costs a few operations, whichever loss is chosen. What differs is the number of steps: squares have a formula, the median needs the values in order, and most others need a search.' },
  good: [
    'The loss is the place to say what matters: which misses are dear, and which are not.',
    'Its slope alone tells how a stray value will act, before any training.',
    'The same model can learn a mean, a median or a 90 % line by changing nothing but the loss.',
  ],
  bad: [
    'A loss is not the goal itself. Nobody asks for a small cross entropy, people ask for right answers.',
    'Values of different losses cannot be compared with each other.',
    'The right one depends on the noise in the data, and that is rarely known beforehand.',
  ],
  mistakes: [
    'Squares on data with wrong entries. Look at the largest errors first, or take Huber.',
    'Reading the score of a hinge or focal loss as a probability.',
    'Putting a sigmoid or a softmax in front of a library loss that already has one inside. Training still runs, only badly.',
    'Taking the log of a probability that was rounded to 0. Use the form that works with scores, as the code here does.',
    'Judging by the mean error after training for the median, or the other way round. Measure with the loss that fits the question.',
  ],
  code: {
    numpy: `import numpy as np

values = np.array([2, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 20])   # the last one is the stray
edge, tau, share, gamma = 1.5, 0.8, 0.2, 2
sigmoid = lambda z: 1 / (1 + np.exp(-z))

def zero(slope, low, high):
    """Halve the piece in which the slope changes its sign."""
    for _ in range(100):
        middle = (low + high) / 2
        low, high = (middle, high) if slope(middle) < 0 else (low, middle)
    return (low + high) / 2

def focal_slope(m):
    q = sigmoid(m)
    return -(1 - q) ** gamma * ((1 - q) - gamma * q * np.log(q))

mean = values.mean()                                            # squares
median = np.median(values)                                      # absolute
huber = zero(lambda c: np.clip(c - values, -edge, edge).mean(), values.min(), values.max())
quantile = np.quantile(values, tau, method='inverted_cdf')      # pinball
logistic = share                                                # the probability, not the score
hinge = 1.0 if share > 0.5 else -1.0                            # the score
focal = sigmoid(zero(lambda z: share * focal_slope(z) - (1 - share) * focal_slope(-z), -30, 30))
classes = np.array([20, 46, 23, 11]) / 100                      # cross entropy: the true shares

for name, v in dict(mean=mean, median=median, huber=huber, quantile=quantile, focal=focal).items():
    print(name, round(float(v), 4))
answer = np.array([mean, median, huber, quantile, logistic, hinge, focal, *classes])`,
    library: `import numpy as np
from scipy.optimize import minimize, minimize_scalar
from scipy.special import expit, huber, softmax
from sklearn.metrics import hinge_loss, log_loss, mean_absolute_error, mean_pinball_loss, mean_squared_error

values = np.array([2, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8, 20])
label = np.repeat([1, 0], [20, 80])                  # 20 rows of class 1, 80 of class 0
four = np.repeat([0, 1, 2, 3], [20, 46, 23, 11])
same = lambda c, n: np.full(n, c)

def best(loss, low, high):
    """Only looks at the loss, knows nothing of means or medians."""
    return minimize_scalar(loss, bounds=(low, high), method='bounded', options={'xatol': 1e-11}).x

def focal(z):
    q = np.where(label == 1, expit(z), expit(-z))
    return np.mean(-(1 - q) ** 2 * np.log(q))

answer = np.array([
    best(lambda c: mean_squared_error(values, same(c, 11)), 2, 20),
    best(lambda c: mean_absolute_error(values, same(c, 11)), 2, 20),
    best(lambda c: huber(1.5, c - values).mean(), 2, 20),
    best(lambda c: mean_pinball_loss(values, same(c, 11), alpha=0.8), 2, 20),
    expit(best(lambda z: log_loss(label, same(expit(z), 100)), -5, 5)),
    best(lambda z: hinge_loss(2 * label - 1, same(z, 100)), -5, 5),
    expit(best(focal, -5, 5)),
    *softmax(minimize(lambda z: log_loss(four, np.tile(softmax(z), (100, 1))), np.zeros(4), tol=1e-9).x),
])
print(answer.round(4))`,
    libraryName: 'scipy and scikit-learn',
    way: 'squares',
    params: {},
    gives: 'all',
    same: 'exact',
    near: 1e-5,
  },
  stage: { sets: [], way: 'squares', views: ['plane', 'series:one', 'series:all', 'bars', 'series:sweep', 'values'], params: {} },
  large: null,
  related: ['linear-regression', 'quantile-regression', 'logistic-regression', 'softmax-regression', 'linear-svm', 'backpropagation'],
  sources: [
    { title: 'P. Huber: Robust estimation of a location parameter (1964)', url: 'https://doi.org/10.1214/aoms/1177703732' },
    { title: 'R. Koenker, G. Bassett: Regression quantiles (1978)', url: 'https://doi.org/10.2307/1913643' },
    { title: 'T. Gneiting: Making and evaluating point forecasts (2009)', url: 'https://arxiv.org/abs/0912.0902' },
    { title: 'T.-Y. Lin, P. Goyal, R. Girshick, K. He, P. Dollár: Focal loss for dense object detection (2017)', url: 'https://arxiv.org/abs/1708.02002' },
    { title: 'N. Charoenphakdee and others: On focal loss for class-posterior probability estimation (2020)', url: 'https://arxiv.org/abs/2011.09172' },
    { title: 'scikit-learn: Metrics and scoring, which loss fits which statistic', url: 'https://scikit-learn.org/stable/modules/model_evaluation.html' },
  ],
};
