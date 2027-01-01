const t = String.raw;

export default {
  slug: 'autoregression',
  title: 'Autoregression and ARIMA',
  also: ['AR(p)', 'ARMA', 'ARIMA(p, d, q)', 'Box-Jenkins model'],
  family: 'time',
  level: 2,
  about: 'Forecasts the next value of a series as a weighted sum of its own last values and last surprises.',
  idea: [
    'Many series remember. A warm day is mostly followed by a warm day, and a good December by another one twelve months later. Autoregression puts that into numbers: the next value is a weighted sum of the last ones, plus something new that nobody could know.',
    'A series that rises all the time has no middle to return to. So the model often works on the steps from row to row instead of on the values. These are the differences, and the forecast adds them up again.',
    'A third part remembers the last surprises, that is, by how much the last guesses were wrong. The three numbers of ARIMA(p, d, q) say how much there is of each: p past values, d differences, q past surprises.',
  ],
  phases: [
    { id: 'difference', title: 'Take differences', say: 'Each row minus the one before. What remains should swing around one middle, with about the same spread at the beginning and at the end.', eq: ['difference'] },
    { id: 'correlate', title: 'Look for memory', say: 'The series is laid over itself, shifted by 1, 2, 3 rows and so on. Where both copies rise and fall together, old values say something about new ones.', eq: ['acf'] },
    { id: 'fit', title: 'Find the weights', say: 'The weights are computed from the correlations, by least squares, or by the likelihood of all rows.', eq: ['model', 'yule', 'levinson', 'least', 'gauss', 'likelihood'] },
    { id: 'roots', title: 'Does it come to rest?', say: 'The weights hide a few numbers, the roots. If all of them lie inside the circle with radius 1, every swing fades. On the circle it goes on for ever, outside it grows.', eq: ['roots'] },
    { id: 'check', title: 'Look at the leftovers', say: 'If the model has found all memory, its errors have none. Bars beyond the limits say that something is still in there.', eq: ['acf'] },
    { id: 'predict', title: 'Guess known rows', say: 'For the last rows, one by one: the guess from the rows before, the true value, and the error.', eq: ['model'] },
    { id: 'forecast', title: 'Look ahead', say: 'Each forecast is used for the next one. Surprises to come are counted as 0 in the forecast, and with their full size in the band.', eq: ['ahead', 'band'] },
  ],
  math: [
    { id: 'difference', title: 'Differences', tex: t`w = \Delta^d y, \qquad \Delta y_t = y_t - y_{t-1}, \qquad \Delta^2 y_t = \Delta y_t - \Delta y_{t-1}`, say: 'One difference takes away a straight trend, two take away a bend. Each one costs a row.', signs: [['y_t', 'the series'], ['w_t', 'what the model works on'], ['d', 'how many differences are taken']] },
    { id: 'acf', title: 'Autocorrelation', tex: t`c_k = \frac{1}{N} \sum_{t=k+1}^{N} (w_t - \bar w)(w_{t-k} - \bar w), \qquad r_k = \frac{c_k}{c_0}, \qquad |r_k| > \frac{1.96}{\sqrt N}`, say: 'The correlation of the series with itself, k rows apart. In a series without any memory 95 of 100 such bars stay within the limit on the right.', signs: [['k', 'rows between both values'], ['r_k', 'their correlation, between −1 and 1'], ['c_k', 'their covariance'], ['N', 'number of values']] },
    { id: 'model', title: 'The model', tex: t`\begin{gathered} w_t - \mu = \sum_{i=1}^{p} \phi_i\, (w_{t-i} - \mu) + \varepsilon_t + \sum_{j=1}^{q} \theta_j\, \varepsilon_{t-j} \\ \varepsilon_t \sim \mathcal N(0, \sigma^2) \end{gathered}`, say: 'The first sum is the autoregression, the second one the moving average of past surprises. All that is known goes into the guess, and the new surprise is what the guess misses.', signs: [[t`\mu`, 'the middle of the series, or the mean step when d is 1'], [t`\phi_i`, 'weight of the value i rows back'], [t`\theta_j`, 'weight of the surprise j rows back'], [t`\varepsilon_t`, 'the new surprise at row t'], ['p, q', 'how many past values and past surprises']] },
    { id: 'yule', title: 'Yule and Walker', tex: t`\sum_{j=1}^{p} \phi_j\, c_{|i-j|} = c_i, \quad i = 1, \dots, p`, say: 'The weights must give back the covariances that were measured. These are p equations for p weights, and the rows themselves are not needed any more.', signs: [['c_0', 'the variance, covariance of a row with itself'], ['c_i', 'covariance of values i rows apart']] },
    { id: 'levinson', title: 'Order by order', tex: t`\begin{gathered} \phi_{kk} = \frac{c_k - \sum_{j<k} \phi_{k-1,j}\, c_{k-j}}{v_{k-1}}, \qquad v_k = v_{k-1} (1 - \phi_{kk}^2) \\ \phi_{kj} = \phi_{k-1,j} - \phi_{kk}\, \phi_{k-1,k-j} \quad (j < k) \end{gathered}`, say: 'The method of Levinson and Durbin. From the weights for k − 1 past values come those for k. The last weight is the partial autocorrelation: what the value k rows back adds, when all between are known.', signs: [['k', 'past values used so far'], [t`\phi_{kk}`, 'weight of the newest one added, the partial autocorrelation'], [t`\phi_{kj}`, 'weight j among k'], ['v_k', 'variance that is left, v with index 0 is the whole variance']] },
    { id: 'least', title: 'Least squares', tex: t`J(\mu, \phi, \theta) = \frac{1}{2(N-p)} \sum_{t=p+1}^{N} \varepsilon_t^2`, say: 'Half the mean square of the surprises. Without past surprises this is a linear regression whose columns are the same series, shifted. The first p rows have no full past and are not judged.', signs: [['J', 'the error that is made small'], ['N - p', 'rows that are judged']] },
    { id: 'gauss', title: 'The round of Gauss and Newton', tex: t`\Big( \sum_t g_t g_t^\top + \lambda D \Big)\, \delta = -\sum_t g_t\, \varepsilon_t, \qquad g_t = \nabla \varepsilon_t`, say: 'Past surprises depend on the weights themselves, so one linear system is not enough. Each round takes the surprises as straight lines in the weights, solves, and moves by δ. If the error grows, λ makes the step shorter.', signs: [['g_t', 'derivatives of surprise t with respect to the mean and all weights'], [t`\delta`, 'the step'], [t`\lambda D`, 'a small addition on the diagonal'] ] },
    { id: 'likelihood', title: 'The exact likelihood', tex: t`L = \frac12 \Big( \log 2\pi \hat\sigma^2 + 1 + \frac1N \sum_{t} \log f_t \Big), \qquad \hat\sigma^2 = \frac1N \sum_{t} \frac{u_t^2}{f_t}`, say: 'Minus the log likelihood of all rows, for each row. A Kalman filter gives the best guess for every row, the very first included, and says how much wider than σ² its error is. So nothing has to be made up before the first row.', signs: [['L', 'what is made small'], ['u_t', 'error of the best guess from the rows before'], ['f_t', 'its variance in units of σ², falling towards 1'], [t`\hat\sigma^2`, 'variance of the surprises, the best one for these weights']] },
    { id: 'partial', title: 'Weights that stay at rest', tex: t`r_k = \tanh(u_k), \qquad (r_1, \dots, r_p) \;\longmapsto\; (\phi_1, \dots, \phi_p)`, say: 'Any p numbers between −1 and 1, taken as partial autocorrelations, give weights with all roots inside the circle, by the lines of Levinson and Durbin. So the search for the likelihood moves free numbers u and can never leave the good region.', signs: [['u_k', 'free number that the search moves'], ['r_k', 'partial autocorrelation made from it']] },
    { id: 'roots', title: 'The roots', tex: t`z^p = \phi_1 z^{p-1} + \phi_2 z^{p-2} + \dots + \phi_p, \qquad |z| < 1 \text{ for every root}`, say: 'Without surprises the series is a sum of powers of these numbers. A pair of complex roots is a swing, its angle tells the length and its distance from the middle tells how slowly it fades.', signs: [['z', 'a root, a point in the plane'], ['|z|', 'distance of the outermost root from the middle']] },
    { id: 'ahead', title: 'Steps ahead', tex: t`\begin{gathered} \hat w_{n+h} - \mu = \sum_{i=1}^{p} \phi_i\, (\hat w_{n+h-i} - \mu) + \sum_{j=h}^{q} \theta_j\, \varepsilon_{n+h-j} \\ \hat y_{n+h} = \hat y_{n+h-1} + \hat w_{n+h} \quad (d = 1) \end{gathered}`, say: 'Where the past is known the true values stand in, behind that the forecasts. Differences are added up again, once for each that was taken.', signs: [['h', 'steps after the last row'], [t`\hat y_{n+h}`, 'the forecast for the series']] },
    { id: 'band', title: 'The band', tex: t`\begin{gathered} \psi_0 = 1, \quad \psi_j = \theta_j + \sum_{i=1}^{\min(j, p)} \phi_i\, \psi_{j-i} \\ \sigma_h^2 = \sigma^2 \sum_{j=0}^{h-1} \Psi_j^2, \quad \Psi = \Sigma^d \psi \end{gathered}`, say: 'ψ tells how a surprise of size 1 lives on. With differences it is summed up d times. Without a difference the band ends at the spread of the series, with one it opens for ever.', signs: [['h', 'steps after the last row'], [t`\sigma_h`, 'usual error h steps ahead, the band is 1.96 times as wide'], [t`\psi_j`, 'what is left of a surprise j rows later'], [t`\Sigma^d`, 'running sum, taken d times']] },
  ],
  derive: [
    { tex: t`\begin{gathered} z_t = w_t - \mu, \qquad \mathbb E[z_t z_{t-k}] = \sum_i \phi_i\, \mathbb E[z_{t-i} z_{t-k}] + \mathbb E[\varepsilon_t z_{t-k}] \\ \Longrightarrow\quad \gamma_k = \sum_i \phi_i\, \gamma_{|k-i|} \quad (k \ge 1) \end{gathered}`, say: 'Multiply the model without past surprises by an old value and take the mean. The new surprise has nothing to do with the past, so its term is 0. Put the measured c in the place of the true γ: those are the equations of Yule and Walker.' },
    { tex: t`\frac{\partial J}{\partial \phi_i} = \frac{1}{N-p} \sum_t \varepsilon_t \frac{\partial \varepsilon_t}{\partial \phi_i} = -\frac{1}{N-p} \sum_t \varepsilon_t\, z_{t-i} = 0`, say: 'Least squares with q = 0. The error of the best weights has no correlation with any of the p past values. These equations are linear in the weights and are solved once, by turning the table into a triangle.' },
    { tex: t`\frac{\partial \varepsilon_t}{\partial \phi_i} = -z_{t-i} - \sum_{k=1}^{q} \theta_k \frac{\partial \varepsilon_{t-k}}{\partial \phi_i}, \qquad \frac{\partial \varepsilon_t}{\partial \theta_j} = -\varepsilon_{t-j} - \sum_{k=1}^{q} \theta_k \frac{\partial \varepsilon_{t-k}}{\partial \theta_j}, \qquad \frac{\partial \varepsilon_t}{\partial \mu} = -1 + \sum_{i=1}^{p} \phi_i - \sum_{k=1}^{q} \theta_k \frac{\partial \varepsilon_{t-k}}{\partial \mu}`, say: 'With past surprises the derivatives follow a recursion of their own. They run along with the errors in the same pass.' },
    { tex: t`\varepsilon(\beta + \delta) \approx \varepsilon(\beta) + G \delta \;\Longrightarrow\; \min_\delta \lVert \varepsilon + G\delta \rVert^2 \;\Longleftrightarrow\; G^\top G\, \delta = -G^\top \varepsilon`, say: 'The rows of G are the derivatives g. Seen as straight lines, the errors give a plain least squares problem for the step. This is the round of Gauss and Newton.' },
    { tex: t`z_t = \sum_i \phi_i z_{t-i}, \quad z_t = \zeta^t \;\Longrightarrow\; \zeta^p = \phi_1 \zeta^{p-1} + \dots + \phi_p`, say: 'Leave the surprises out and try a power. It solves the recursion exactly when its base is a root. Sums of such powers solve it too, so all of them fade if and only if every root is smaller than 1 in size.' },
    { tex: t`z_t = \sum_{j=0}^{\infty} \psi_j\, \varepsilon_{t-j}, \qquad \psi_j = \theta_j + \sum_i \phi_i\, \psi_{j-i}`, say: 'Put the model into itself again and again: every value is a sum of all surprises so far. Comparing what stands in front of each one gives the recursion for ψ.' },
    { tex: t`w_{n+h} - \hat w_{n+h} = \sum_{j=0}^{h-1} \psi_j\, \varepsilon_{n+h-j}, \qquad y_{n+h} - \hat y_{n+h} = \sum_{j=0}^{h-1} (\psi_0 + \dots + \psi_j)\, \varepsilon_{n+h-j} \quad (d = 1)`, say: 'The forecast holds everything that comes from known surprises. Its error is the part that is still to come. The surprises are independent, so the squares of their factors add up to the variance of the band.' },
    { tex: t`\frac{\partial L}{\partial u_k} = \sum_i \frac{\partial L}{\partial \phi_i} \frac{\partial \phi_i}{\partial r_k} (1 - r_k^2)`, say: 'The chain rule for the free numbers. The derivative of L with respect to the weights comes from a second pass through the Kalman filter, backwards from the last row, and the middle factor from differentiating the lines of Levinson and Durbin.' },
    { tex: t`dx = -\kappa (x - \mu)\, d\tau + s\, dB \;\Longrightarrow\; x(\tau + 1) - \mu = e^{-\kappa} (x(\tau) - \mu) + \varepsilon, \quad \operatorname{Var} \varepsilon = s^2\, \frac{1 - e^{-2\kappa}}{2\kappa}`, say: 'Multiply by exp(κτ) and integrate over one step. Looked at once in every step, this process is exactly an autoregression with one weight, φ = exp(−κ).' },
  ],
  flow: {
    tex: t`dx = -\kappa (x - \mu)\, d\tau + s\, dB, \quad \phi = e^{-\kappa}, \qquad \psi(\tau) = \sum_i a_i\, e^{\lambda_i \tau}, \quad \lambda_i = \log z_i`,
    say: 'With one past value and a weight between 0 and 1, autoregression is a differential equation with chance in it, looked at once in every row: the process of Ornstein and Uhlenbeck, which is pulled back to its middle and pushed about all the time. With more past values each root z gives one solution e^(λτ). Two complex roots together are a swing with friction. The real part of λ is the friction, the imaginary part the angle per row. On Season and trend the outermost pair of least squares has the size 0.9992 and turns once in 12.00 rows. So it says that a yearly rhythm needs 1,313 rows to fade to 37 %. Yule and Walker make it 0.9907, which fades in 107 rows. In the picture one surprise of size 1 lives on: the points are the recursion, the dashed curve is the sum of these solutions, and they meet at every whole row. A negative real root jumps from side to side in each row. No real equation of first order does that, so the curve then swings once in two rows.',
    signs: [[t`\tau`, 'time, one unit for each row'], [t`\kappa`, 'strength of the pull to the middle'], ['B', 'Brownian motion, pushes without a pause'], ['s', 'how strong these pushes are'], ['z_i', 'the roots'], ['a_i', 'how much of each solution there is']],
    view: 'series:echo',
  },
  ways: {
    likelihood: { say: 'The Kalman filter gives the exact likelihood of all rows and its derivatives, and L-BFGS goes downhill in numbers that keep all roots inside the circle. In 200 made series of 60 rows with roots near the circle the weights were 0.049 away from the true ones, against 0.055 with least squares and 0.194 with Yule and Walker.', good: 'The best use of short series. The weights always belong to a series that comes to rest.', bad: 'The most work of the three, and with past surprises there can be several valleys. It therefore starts from the better one of two starts.' },
    least: { say: 'Without past surprises one linear system gives the weights at once. With them it takes rounds of Gauss and Newton. On Season and trend, with 12 past values, the mean square error of a step falls from 30.5 to 5.09, and the held-out rows are missed by 2.43.', good: 'Quick, and easy to check: it is a linear regression on shifted copies of the series.', bad: 'The first p rows are not judged, and nothing keeps the roots inside the circle, so a forecast may run away.' },
    yule: { say: 'The weights are read off the autocorrelations, one order after the other. On the same rows the variance that is left is 11.0 where least squares reaches 5.09, and the held-out rows are missed by 3.38. The covariances of a strong, slow swing come out too small in a short series.', good: 'Needs only p + 1 sums over the rows. The roots lie inside the circle, whatever the data.', bad: 'Draws strong rhythms too calm, the more so the shorter the series. It knows no past surprises.' },
  },
  cost: { train: t`O(n p^2)`, predict: 'O(p + q)', memory: 'O(n + p^2)', say: 'This is for least squares, once without past surprises and once in every round with them. Yule and Walker need n·p steps for the sums and p² for the weights. The likelihood carries a covariance of r × r numbers, r the larger of p and q + 1, so a pass costs n·r² and its start some more r³. The next forecast needs only the last p values and q errors.' },
  good: [
    'Forecasts from nothing but the series itself, with a band that says how sure they are. On 60 made series like Season and trend, 96.5 % of the held-out rows lay in the 95 % band of the likelihood.',
    'A rhythm is found without being told its length, if p reaches back far enough.',
    'Its parts can be read: how long a swing is and how slowly it fades.',
    'Much of the rest is in it. ARIMA(0, 1, 1) without a mean gives the same forecasts as the Kalman filter for a place without a speed, and as smoothing with the share 1 + θ: 0.290 on Noisy walk.',
  ],
  bad: [
    'It is linear. Thresholds, and swings that change their shape with their size, are beyond it.',
    'Far ahead a forecast without differences goes back to the mean and says nothing new.',
    'One wild value counts as surprise in its own row and as a false past in the p rows after it.',
    'Gaps in the clock are not seen. The rows are counted as if they stood at even steps.',
  ],
  mistakes: [
    'Too few past values. On Season and trend the held-out rows are missed by 17.9 with p = 1, by 10.2 with p = 6 and by 2.43 with p = 12.',
    'Taking a lower training error for a better model. With p = 24 in place of 12 it falls from 2.26 to 1.93, but the held-out error rises from 2.43 to 2.53. In 60 other series of this kind it fell, from 2.57 to 2.40, less than the training rows promise.',
    'One difference too many. With d = 2 the same model misses the held-out rows by 5.43, and its mean becomes a bend that goes on for ever.',
    'One difference too few. Carbon dioxide rose by 1.5 ppm a year around 1980 and by 2.6 around 2020. With d = 1 the 95 % band held only 72 % of ten held-out years, as the median of 63 places to cut the series. With d = 2 it held all of them.',
    'Trusting one cut between learning and held-out rows. For the last ten years of Carbon dioxide d = 2 misses by 1.04 and d = 1 by 5.21. With two months more to learn from it is 3.39 and 4.86, and over the 63 cuts each of them was ahead about half of the time.',
    'Leaving the mean out when the series rises. Without it the held-out error on Season and trend goes from 2.43 to 8.41.',
    'Judging with rows taken out at random. Their neighbours on both sides give the answer away. Here the last part of the time is held out.',
    'Reading the bars one by one. With 24 bars about one passes the limit by chance alone.',
  ],
  code: {
    numpy: `import numpy as np

# The steps of this series remember their last two values
rng = np.random.default_rng(0)
n, p = 200, 3
X = np.arange(n, dtype=float).reshape(-1, 1)
step = np.zeros(n)
for i in range(2, n):
    step[i] = 0.6 * step[i - 1] - 0.3 * step[i - 2] + rng.normal()
y = 10 + np.cumsum(0.5 + step)

w = np.diff(y)                                            # one difference: d = 1

# Least squares: each step from the three before it
A = np.column_stack([np.ones(len(w) - p)] + [w[p - i:len(w) - i] for i in range(1, p + 1)])
fixed, *phi = np.linalg.lstsq(A, w[p:], rcond=None)[0]
phi = np.array(phi)
mu = fixed / (1 - phi.sum())
print('weights:', phi.round(4), ' mean step:', round(mu, 4))

# The roots: does every swing fade?
roots = np.roots(np.r_[1, -phi])
print('size of the roots:', np.abs(roots).round(4))

# One step ahead. Before the first row every step counts as the mean
z = np.r_[np.zeros(p), w - mu]
guess = np.array([mu + phi @ z[i:i + p][::-1] for i in range(len(w))])
answer = np.r_[y[0], y[:-1] + guess]`,
    library: `import numpy as np
from sklearn.linear_model import LinearRegression

rng = np.random.default_rng(0)
n, p = 200, 3
X = np.arange(n, dtype=float).reshape(-1, 1)
step = np.zeros(n)
for i in range(2, n):
    step[i] = 0.6 * step[i - 1] - 0.3 * step[i - 2] + rng.normal()
y = 10 + np.cumsum(0.5 + step)

# An autoregression is a linear regression on windows of the series
w = np.diff(y)
past = np.lib.stride_tricks.sliding_window_view(w[:-1], p)[:, ::-1]
model = LinearRegression().fit(past, w[p:])
mu = model.intercept_ / (1 - model.coef_.sum())
print('weights:', model.coef_.round(4), ' mean step:', round(mu, 4))

padded = np.r_[np.full(p, mu), w]
windows = np.lib.stride_tricks.sliding_window_view(padded[:-1], p)[:, ::-1]
answer = np.r_[y[0], y[:-1] + model.predict(windows)]`,
    way: 'least',
    params: { p: 3, d: 1, q: 0, constant: true },
    same: 'exact',
    near: 1e-8,
  },
  stage: { sets: ['series', 'co2', 'random-walk', 'track'], set: 'series', way: 'least', views: ['series', 'bars:lags', 'plane:roots', 'series:echo', 'values'], params: {} },
  large: { server: 'random-walk' },
  related: ['exponential-smoothing', 'kalman-filter', 'linear-regression', 'recurrent-network', 'markov-chain'],
  sources: [
    { title: 'G. U. Yule: On a method of investigating periodicities in disturbed series, with special reference to Wolfer\'s sunspot numbers (1927)', url: 'https://doi.org/10.1098/rsta.1927.0007' },
    { title: 'J. Durbin: The fitting of time-series models (1960)', url: 'https://doi.org/10.2307/1401322' },
    { title: 'R. H. Jones: Maximum likelihood fitting of ARMA models to time series with missing observations (1980)', url: 'https://doi.org/10.1080/00401706.1980.10486171' },
    { title: 'E. J. Hannan, J. Rissanen: Recursive estimation of mixed autoregressive-moving average order (1982)', url: 'https://doi.org/10.1093/biomet/69.1.81' },
    { title: 'G. E. Uhlenbeck, L. S. Ornstein: On the theory of the Brownian motion (1930)', url: 'https://doi.org/10.1103/PhysRev.36.823' },
    { title: 'R. J. Hyndman, G. Athanasopoulos: Forecasting, principles and practice, chapter on ARIMA models', url: 'https://otexts.com/fpp3/arima.html' },
  ],
};
