const t = String.raw;

export default {
  slug: 'exponential-smoothing',
  title: 'Exponential smoothing',
  also: ['Simple exponential smoothing', 'Holt\'s method', 'Holt-Winters'],
  family: 'time',
  level: 1,
  about: 'Forecasts a series by letting a level, a trend and a season follow the newest values by a fixed share.',
  idea: [
    'You have one number for each month or day and want the next ones. Exponential smoothing remembers a level, which is where the series stands now. When a new value comes in, the level moves a part of the way towards it. That part, the share, is the same every time.',
    'A large share follows quickly and also follows every accident. A small share stays calm and is late when something really changes. In the next guess the newest value counts most, and older values count less and less.',
    'Two more memories can be added. A trend says how much the level rises from row to row, and a season says how much each month lies above or below it. Both follow in the same way, with shares of their own. This full form is named after Holt and Winters.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Before the first row something has to be believed. The level starts at the mean of the first rows, a trend at the line through them, and a season is read off the first two periods.', eq: ['start'] },
    { id: 'guess', title: 'Guess', say: 'Level, trend and season are added up. That is the guess for the next row, made before the row is looked at.', eq: ['forecast'] },
    { id: 'correct', title: 'Look and correct', say: 'The true value comes in. The difference is the surprise, and each memory takes its share of it.', eq: ['error', 'averages', 'weights'] },
    { id: 'learn', title: 'Find the shares', say: 'The whole series is smoothed again and again with other shares. Those with the smallest surprises are kept.', eq: ['objective', 'slope', 'grid'], ways: ['descent', 'grid'] },
    { id: 'forecast', title: 'Look ahead', say: 'After the last row nothing can be corrected. The level goes on with its trend, the season repeats, and the band opens.', eq: ['band'] },
  ],
  math: [
    { id: 'forecast', title: 'The guess', tex: t`\hat y_t = \ell_{t-1} + b_{t-1} + s_{t-m}`, say: 'Level, trend and the season of the same place one period ago. Without a trend b is 0, without a season s is 0.', signs: [[t`\hat y_t`, 'guess for row t, made one row before'], [t`\ell_{t-1}`, 'level after the row before'], ['b_{t-1}', 'trend: change of the level in one step'], ['s_{t-m}', 'season of the same place in the period before'], ['m', 'rows in one period, 12 for months']] },
    { id: 'error', title: 'The correction', tex: t`\begin{gathered} e_t = y_t - \hat y_t, \qquad \ell_t = \ell_{t-1} + b_{t-1} + \alpha e_t \\ b_t = b_{t-1} + \alpha\beta e_t, \qquad s_t = s_{t-m} + \gamma (1 - \alpha) e_t \end{gathered}`, say: 'One surprise, three shares of it. This is the form that the program computes.', signs: [['e_t', 'the surprise: measured minus guessed'], [t`\alpha`, 'share for the level'], [t`\beta`, 'share for the trend'], [t`\gamma`, 'share for the season'], [t`\ell_t`, 'the new level']] },
    { id: 'averages', title: 'The same as averages', tex: t`\begin{aligned} \ell_t &= \alpha\,(y_t - s_{t-m}) + (1 - \alpha)(\ell_{t-1} + b_{t-1}) \\ b_t &= \beta\,(\ell_t - \ell_{t-1}) + (1 - \beta)\, b_{t-1} \\ s_t &= \gamma\,(y_t - \ell_t) + (1 - \gamma)\, s_{t-m} \end{aligned}`, say: 'This is how textbooks write it: each memory is a mean of what the new row says and what was believed before.', signs: [['y_t - s_{t-m}', 'the value without its season'], [t`\ell_t - \ell_{t-1}`, 'how much the level has just risen']] },
    { id: 'weights', title: 'How the past counts', tex: t`\ell_t = \alpha \sum_{k=0}^{t-1} (1 - \alpha)^k\, y_{t-k} + (1 - \alpha)^t\, \ell_0`, say: 'For the level alone: the weights of older values fall by the same factor from row to row. That is where the word exponential comes from. All weights together make 1.', signs: [['(1 - \\alpha)^k', 'how much a value counts k rows later, next to the newest'], [t`\ell_0`, 'the level at the start']] },
    { id: 'start', title: 'The start', tex: t`\begin{gathered} b_0 = \frac{\bar y_{2} - \bar y_{1}}{m}, \qquad \ell_0 = \bar y_1 - \frac{m+1}{2}\, b_0 \\ s_{i-m} = \frac{(y_i - \bar y_1) + (y_{i+m} - \bar y_2)}{2} - \Big( i - \frac{m+1}{2} \Big)\, b_0 \end{gathered}`, say: 'With a season, from the first two periods: their means give the trend, and what is left in each place is its season. With a trend alone it is the straight line through the first ten rows, without one it is their mean.', signs: [[t`\bar y_1, \bar y_2`, 'means of the first and the second period'], [t`\ell_0`, 'level one step before the first row'], ['b_0', 'trend at the start'], ['i', 'place in the period, 1 to m']] },
    { id: 'objective', title: 'What is made small', tex: t`J(\alpha, \beta, \gamma) = \frac{1}{2n} \sum_{t=1}^{n} e_t^2`, say: 'Half the mean square of the surprises, each one a guess of a row that had not been seen yet.', signs: [['J', 'the error one step ahead'], ['n', 'number of rows']] },
    { id: 'slope', title: 'Its partial derivatives', tex: t`\begin{gathered} \frac{\partial J}{\partial \alpha} = \frac{1}{n} \sum_t e_t \frac{\partial e_t}{\partial \alpha} \\ \frac{\partial e_t}{\partial \alpha} = -\left( \frac{\partial \ell_{t-1}}{\partial \alpha} + \frac{\partial b_{t-1}}{\partial \alpha} + \frac{\partial s_{t-m}}{\partial \alpha} \right) \end{gathered}`, say: 'The share has worked on all memories before row t. So their derivatives are carried along through the whole series. The same holds for the other two shares.', signs: [[t`\partial J/\partial\alpha`, 'slope for the share of the level'], [t`\partial J/\partial\beta`, 'slope for the share of the trend'], [t`\partial J/\partial\gamma`, 'slope for the share of the season']] },
    { id: 'grid', title: 'The search on a grid', tex: t`\alpha, \beta, \gamma \in \{0.05,\, 0.2,\, \dots,\, 0.95\}, \qquad J \to \min, \qquad c \leftarrow \tfrac{c}{2}`, say: 'First every combination of seven values for each share. Then only the neighbours of the best one, in cells that are halved round after round.', signs: [['J', 'the smallest error found so far'], ['c', 'width of a cell, 0.15 at first']] },
    { id: 'band', title: 'Steps ahead', tex: t`\begin{gathered} \hat y_{n+h} = \ell_n + h\, b_n + s_{n+h-m\lceil h/m \rceil} \\ \hat y_{n+h} \pm 1.96\, \sigma \sqrt{1 + \sum_{j=1}^{h-1} c_j^2} \\ c_j = \alpha (1 + \beta j) + \gamma (1 - \alpha)\, [m \mid j] \end{gathered}`, say: 'A surprise at one step stays in the level, the trend and the season, and so moves all later values by c times its size. The bracket is 1 when j is a whole number of periods, and else 0.', signs: [['h', 'steps after the last row'], [t`\hat y_{n+h}`, 'the forecast'], [t`\sigma`, 'usual size of a surprise one step ahead'], ['c_j', 'what is left of a surprise j steps later']] },
  ],
  derive: [
    { tex: t`\ell_t = \ell_{t-1} + \alpha (y_t - \ell_{t-1}) = \alpha y_t + (1 - \alpha)\, \ell_{t-1}`, say: 'Start with the level alone. Moving a share of the way towards the new value is the same as taking a mean with two weights.' },
    { tex: t`\ell_t = \alpha y_t + \alpha (1 - \alpha)\, y_{t-1} + (1 - \alpha)^2\, \ell_{t-2} = \dots`, say: 'Put in the level of the row before, then the one before that. Each round brings one more old value and one more factor.' },
    { tex: t`\alpha \sum_{k=0}^{t-1} (1 - \alpha)^k + (1 - \alpha)^t = 1 - (1 - \alpha)^t + (1 - \alpha)^t = 1`, say: 'The sum of a geometric series. So the level is a true mean of all past values and the start.' },
    { tex: t`\begin{gathered} x_t = x_{t-1} + w_t, \quad y_t = x_t + \varepsilon_t, \qquad P^- = P + q, \quad \alpha = \frac{P^-}{P^- + r}, \quad P = (1 - \alpha)\, P^- = \alpha r \\ \Longrightarrow\quad \frac{\alpha r}{1 - \alpha} - \alpha r = q \quad\Longleftrightarrow\quad \frac{\alpha^2}{1 - \alpha} = \frac{q}{r} \end{gathered}`, say: 'When is a fixed share the best one? Let a true level x wander, with variance q in each step, and be measured with variance r. The Kalman filter is the best guess there, and after some rows its gain stands still. From then on it is this smoothing. With the noises that the filter learns on Noisy walk, q/r = 0.119, the share is 0.290.' },
    { tex: t`y_t - s_{t-m} = \ell_{t-1} + b_{t-1} + e_t \;\Longrightarrow\; \ell_t = \ell_{t-1} + b_{t-1} + \alpha e_t, \quad \ell_t - \ell_{t-1} = b_{t-1} + \alpha e_t`, say: 'With trend and season: put the surprise into the line for the level, and both parts that do not hold the surprise add up to the old guess.' },
    { tex: t`b_t = \beta (b_{t-1} + \alpha e_t) + (1 - \beta)\, b_{t-1} = b_{t-1} + \alpha \beta e_t, \qquad y_t - \ell_t = s_{t-m} + (1 - \alpha)\, e_t`, say: 'The trend only sees what went into the level, so its share is α times β. The season sees what the level has left over, which gives the factor 1 − α.' },
    { tex: t`\frac{\partial \ell_t}{\partial \alpha} = \frac{\partial \ell_{t-1}}{\partial \alpha} + \frac{\partial b_{t-1}}{\partial \alpha} + e_t + \alpha \frac{\partial e_t}{\partial \alpha}, \qquad \frac{\partial b_t}{\partial \alpha} = \frac{\partial b_{t-1}}{\partial \alpha} + \beta e_t + \alpha\beta \frac{\partial e_t}{\partial \alpha}, \qquad \frac{\partial s_t}{\partial \alpha} = \frac{\partial s_{t-m}}{\partial \alpha} - \gamma e_t + \gamma (1 - \alpha) \frac{\partial e_t}{\partial \alpha}`, say: 'Differentiate the three corrections by the product rule. All of them begin with 0, because the start does not depend on the shares. For β and γ only the middle terms are others: αe in the trend, and (1 − α)e in the season.' },
    { tex: t`\alpha = l + (u - l)\, \sigma(a), \qquad \frac{\partial J}{\partial a} = \frac{\partial J}{\partial \alpha}\, \frac{(\alpha - l)(u - \alpha)}{u - l}`, say: 'The search downhill must not leave the range from l = 0.0001 to u = 0.9999. So it moves a free number a, and the S-shaped curve σ turns that into a share. The factor is the derivative of this curve.' },
    { tex: t`y_{n+h} - \hat y_{n+h} = e_{n+h} + \sum_{j=1}^{h-1} c_j\, e_{n+h-j} \;\Longrightarrow\; \operatorname{Var} = \sigma^2 \Big( 1 + \sum_{j=1}^{h-1} c_j^2 \Big)`, say: 'Follow one surprise: j steps later it is still in the level with α, in the trend with αβ for each step, and after full periods in the season with γ(1 − α). If surprises have nothing to do with each other, their variances add up.' },
  ],
  flow: {
    tex: t`\frac{d\ell}{d\tau} = \kappa\, \big( y(\tau) - \ell(\tau) \big) \;\Longrightarrow\; \ell(t) = y_t + \big( \ell(t-1) - y_t \big)\, e^{-\kappa}, \qquad \alpha = 1 - e^{-\kappa}`,
    say: 'The level alone is a first-order differential equation: it is drawn towards the series, the harder the further away it is. A cup of coffee cools towards the room by the same law, and an electric low-pass filter follows its input by it. If the series stands still between two rows, the equation can be solved for one step, and out comes the smoothing with α = 1 − exp(−κ), exactly and not only for small shares. After 1/κ steps a jump is followed by 63 %. For α = 0.3 that is 2.8 steps. The simple way, Euler\'s method with step 1, would set α = κ, which is only good when κ is small. With a trend there are two equations, dℓ/dτ = b + α(y − ℓ) and db/dτ = αβ(y − ℓ). Smoothing is then a step of Euler\'s kind, a little beside the true curve, and it may overshoot before it comes to rest. In the picture the series jumps from 0 to 1: the steps are the smoothing, the dashed line is the equation.',
    signs: [[t`\tau`, 'time, one unit for each row'], [t`\kappa`, 'how hard the level is pulled'], ['y', 'the series'], [t`\ell`, 'the level']],
    view: 'series:jump',
  },
  ways: {
    descent: { say: 'Exact derivatives lead downhill, by the L-BFGS method, in free numbers that keep every share between 0 and 1. On the set Season and trend the usual surprise falls from 2.84 with the shares 0.5, 0.3 and 0.3 to 2.136.', good: 'Few passes, and shares as exact as you like. With a level alone every start that was tried on Noisy walk ends at 0.282.', bad: 'The error can have more than one valley, and then the start decides which one it finds.' },
    grid: { say: 'Tries 343 sets of shares when there are three of them, then walks around the best in finer and finer cells. On Season and trend it stops at 2.142 after 2,153 tries.', good: 'Looks everywhere first, so a second valley is harder to miss. Needs no derivative.', bad: 'Each more share makes the grid seven times larger. And in a narrow, leaning valley it can stop a little above the lowest place, as it does here.' },
    hand: { say: 'You set the shares and the series is smoothed once. With 0.5, 0.3 and 0.3 the held-out rows of Season and trend are missed by 4.19, with the shares found downhill by 2.36 (root of the mean square).', good: 'To see what each share does, and for calm forecasts that should not change their manner every week.', bad: 'Nothing tells you that the shares are wrong, except the surprises.' },
  },
  cost: { train: t`O(T n)`, predict: 'O(1)', memory: 'O(m)', say: 'One pass is a handful of multiplications for each of the n rows. T is the number of passes: 1 by hand, some dozens downhill, and with three shares about two thousand on the grid. To go on forecasting it needs only the level, the trend and the m numbers of the season.' },
  good: [
    'Short series. A season needs two full periods for its start, a level alone only a few rows.',
    'Every part can be read: where the series stands, how fast it rises, what each month adds.',
    'On 60 made series like Season and trend the held-out rows are missed by 2.26 on average, 38 steps without a correction. The noise alone is 2.',
    'It runs along with live data and keeps only a few numbers.',
  ],
  bad: [
    'The shares are judged one step ahead, and that says little about a hundred steps. On Carbon dioxide they miss the next month by 0.32 ppm and ten years by 2.2, as medians of 63 places to cut the series. From cut to cut the ten years went from 0.5 to 4.1.',
    'The band counts the surprises to come, but not that the shares were learned. In series made by the model itself, 160 rows each, it held 95 % with the true shares. With learned ones it held 94 % for a level, 92 % with a trend, 86 to 89 % with 12 seasons.',
    'It knows one series. What else drives it, such as prices or holidays, can\'t be told to it.',
    'The trend goes on for ever in a straight line, which is rarely true far ahead.',
    'A season must have a fixed and known length. With 11 in place of 12 rows the held-out error on Season and trend goes from 2.36 to 10.8.',
  ],
  mistakes: [
    'Judging by rows taken out at random. The model must never see what comes after the row it has to guess, so the last part of the time is held out here.',
    'Adding a trend because it looks better. On Noisy walk, which has none, the held-out error goes from 1.67 to 3.27 with it.',
    'Leaving the season out. Without it the held-out error on Season and trend is 20.1, no better than repeating the last value.',
    'Using this form when the season grows with the level. Then take logarithms first, or smooth with a season that multiplies.',
    'Taking a share near 1 for a good sign. It says that the newest value is the best guess, and that there is nothing to smooth.',
  ],
  code: {
    numpy: `import numpy as np

# A level that wanders, a rising trend and a season of 12 rows
rng = np.random.default_rng(0)
n, m = 120, 12
X = np.arange(n, dtype=float).reshape(-1, 1)
y = 50 + np.cumsum(0.3 + rng.normal(scale=0.8, size=n)) + 8 * np.sin(2 * np.pi * np.arange(n) / m) + rng.normal(size=n)

# The start, from the first two periods
first, second = y[:m], y[m:2 * m]
trend0 = (second.mean() - first.mean()) / m
level0 = first.mean() - trend0 * (m + 1) / 2
season0 = (first - first.mean() + second - second.mean()) / 2 - trend0 * (np.arange(1, m + 1) - (m + 1) / 2)


def smooth(alpha, beta, gamma):
    level, trend, season, guess = level0, trend0, season0.copy(), np.empty(n)
    for i in range(n):
        guess[i] = level + trend + season[i % m]
        e = y[i] - guess[i]
        level += trend + alpha * e
        trend += alpha * beta * e
        season[i % m] += gamma * (1 - alpha) * e
    return guess


def error(shares):
    return np.mean((y - smooth(*shares)) ** 2) / 2


# A grid of 7 x 7 x 7 shares, then the neighbours of the best in smaller and smaller cells
grid = np.linspace(0.05, 0.95, 7)
best = min(((a, b, c) for a in grid for b in grid for c in grid), key=error)
cell = 0.15
while cell > 1e-7:
    near = [np.clip([v - cell, v, v + cell], 1e-4, 1 - 1e-4) for v in best]
    found = min(((a, b, c) for a in near[0] for b in near[1] for c in near[2]), key=error)
    if error(found) < error(best):
        best = found
    else:
        cell /= 2
print('shares:', np.round(best, 4), ' usual surprise:', round(np.sqrt(2 * error(best)), 4))

answer = smooth(*best)`,
    library: `import numpy as np
from scipy.optimize import minimize

rng = np.random.default_rng(0)
n, m = 120, 12
X = np.arange(n, dtype=float).reshape(-1, 1)
y = 50 + np.cumsum(0.3 + rng.normal(scale=0.8, size=n)) + 8 * np.sin(2 * np.pi * np.arange(n) / m) + rng.normal(size=n)

first, second = y[:m], y[m:2 * m]
trend0 = (second.mean() - first.mean()) / m
level0 = first.mean() - trend0 * (m + 1) / 2
season0 = (first - first.mean() + second - second.mean()) / 2 - trend0 * (np.arange(1, m + 1) - (m + 1) / 2)


def smooth(shares):
    (alpha, beta, gamma), level, trend, season, guess = shares, level0, trend0, season0.copy(), []
    for i, value in enumerate(y):
        guess.append(level + trend + season[i % m])
        e = value - guess[-1]
        level, trend = level + trend + alpha * e, trend + alpha * beta * e
        season[i % m] += gamma * (1 - alpha) * e
    return np.array(guess)


# scipy looks for the shares inside their bounds
found = minimize(lambda a: np.mean((y - smooth(a)) ** 2) / 2, [0.5, 0.3, 0.3], method='L-BFGS-B',
                 bounds=[(1e-4, 1 - 1e-4)] * 3, options={'ftol': 1e-15, 'gtol': 1e-10})
print('shares:', found.x.round(4), ' usual surprise:', round(np.sqrt(2 * found.fun), 4))

answer = smooth(found.x)`,
    way: 'descent',
    params: { kind: 'season', period: 12, rounds: 100 },
    same: 'exact',
    near: 1e-4,
    libraryName: 'SciPy',
  },
  stage: { sets: ['series', 'co2', 'random-walk', 'track'], set: 'series', way: 'descent', views: ['series', 'surface', 'bars:weights', 'bars:season', 'series:jump', 'values'], params: {} },
  large: { server: 'random-walk' },
  related: ['kalman-filter', 'autoregression', 'linear-regression', 'newton-and-lbfgs', 'cross-validation'],
  sources: [
    { title: 'C. C. Holt: Forecasting seasonals and trends by exponentially weighted moving averages (1957, printed again in 2004)', url: 'https://doi.org/10.1016/j.ijforecast.2003.09.015' },
    { title: 'P. R. Winters: Forecasting sales by exponentially weighted moving averages (1960)', url: 'https://doi.org/10.1287/mnsc.6.3.324' },
    { title: 'J. F. Muth: Optimal properties of exponentially weighted forecasts (1960)', url: 'https://doi.org/10.1080/01621459.1960.10482064' },
    { title: 'R. J. Hyndman, G. Athanasopoulos: Forecasting, principles and practice, chapter on Holt-Winters', url: 'https://otexts.com/fpp3/holt-winters.html' },
  ],
};
