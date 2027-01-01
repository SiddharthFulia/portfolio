const t = String.raw;

export default {
  slug: 'kalman-filter',
  title: 'Kalman filter',
  also: ['Linear Gaussian state space model', 'Linear quadratic estimator', 'Rauch-Tung-Striebel smoother'],
  family: 'time',
  level: 2,
  about: 'Follows something that moves, from measurements that are all a little wrong, and says how sure it is.',
  idea: [
    'You measure where something is, again and again, and every measurement is a little off. The Kalman filter keeps a best guess of the true place and a number for how uncertain that guess is. With each measurement it makes the guess better.',
    'It works in two turns. First it predicts: the thing moves on, so the guess moves on, and the uncertainty grows. Then it corrects: a new measurement comes in, and the guess moves towards it. How far depends on which of the two is less certain. This share is called the gain.',
    'When all measurements are in, a second walk backwards corrects every earlier guess by what came later. That is the smoother. And how strongly the thing is pushed about, and how bad the measurements are, can be learned from the same rows.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Nothing is known beforehand. One measurement gives a first place, two give a place and a speed, and their uncertainty follows from the noise.', eq: ['motion', 'matrices'] },
    { id: 'predict', title: 'Predict', say: 'The place moves on by the speed. Unseen pushes may have changed it, so the band gets wider.', eq: ['predict'] },
    { id: 'correct', title: 'Correct', say: 'The surprise is the distance between the measurement and the prediction. The gain says which share of it is believed. The band gets narrower.', eq: ['correct'] },
    { id: 'learn', title: 'Learn the noise', say: 'The two noise levels are changed until the surprises are as large as the filter expected them to be, no larger and no smaller.', eq: ['likelihood', 'slope', 'em'], ways: ['likelihood', 'em'] },
    { id: 'smooth', title: 'Walk back', say: 'From the last row to the first, each guess is corrected by what was learned after it. The last row stays as it is, because nothing came later.', eq: ['smoother'] },
    { id: 'forecast', title: 'Look ahead', say: 'Without new measurements there is only prediction. The place moves on with the last speed, and the band opens.', eq: ['ahead'] },
  ],
  math: [
    { id: 'motion', title: 'What is believed about the world', tex: t`\begin{gathered} x_t = \begin{pmatrix} p_t \\ v_t \end{pmatrix} = F_t\, x_{t-1} + w_t, \quad w_t \sim \mathcal N(0, Q_t) \\ y_t = H x_t + \varepsilon_t, \quad \varepsilon_t \sim \mathcal N(0, r) \end{gathered}`, say: 'The state is the true place and the true speed. It follows a simple motion with random pushes, and nobody sees it. What is seen is the place plus a measuring error.', signs: [['x_t', 'the true state at row t'], ['p_t', 'its place'], ['v_t', 'its speed, for one unit of the clock'], ['w_t', 'random push since the row before'], ['y_t', 'the measurement'], ['r', 'variance of a measurement'], ['H', 'picks the place out of the state']] },
    { id: 'matrices', title: 'The motion with place and speed', tex: t`F_t = \begin{pmatrix} 1 & h_t \\ 0 & 1 \end{pmatrix}, \quad Q_t = q \begin{pmatrix} h_t^3/3 & h_t^2/2 \\ h_t^2/2 & h_t \end{pmatrix}, \quad H = \begin{pmatrix} 1 & 0 \end{pmatrix}, \quad \lambda = \frac{q}{r}`, say: 'These are the exact solutions of a motion whose speed is pushed without a pause. So the steps of the clock may differ. With “Place only” the state is one number, with F = 1 and Q = q·h. Time is counted in mean steps of the clock.', signs: [['h_t', 'time since the row before, in mean steps'], ['q', 'strength of the pushes'], [t`\lambda`, 'the ratio of both noises, which the setting gives']] },
    { id: 'predict', title: 'Predict', tex: t`\hat x_t^- = \begin{pmatrix} \hat p_t^- \\ \hat v_t^- \end{pmatrix} = F_t\, \hat x_{t-1}, \qquad P_t^- = F_t\, P_{t-1} F_t^\top + Q_t`, say: 'The minus sign marks what is thought before row t is read. Moving on stretches the uncertainty, the pushes add to it.', signs: [[t`\hat p_t^-`, 'predicted place'], [t`P_t^-`, 'covariance of the predicted state'], ['P_{t,11}^-', 'its first entry, the variance of the predicted place']] },
    { id: 'correct', title: 'Correct', tex: t`\begin{gathered} e_t = y_t - H \hat x_t^-, \quad s_t = H P_t^- H^\top + r, \quad K_t = \frac{P_t^- H^\top}{s_t} \\ \hat x_t = \hat x_t^- + K_t e_t, \quad P_t = (I - K_t H)\, P_t^- \end{gathered}`, say: 'The gain for the place is the variance of the prediction divided by the variance of prediction and measurement together. It lies between 0 and 1.', signs: [['e_t', 'the surprise: measured minus predicted'], ['s_t', 'how large its square should be on average'], ['K_t', 'the gain'], ['K_{t,1}', 'its first entry, the share that goes into the place'], [t`\hat p_t`, 'corrected place, the first entry of the corrected state']] },
    { id: 'likelihood', title: 'How likely the measurements are', tex: t`L(q, r) = \frac{1}{2N} \sum_{t} \left( \log 2\pi s_t + \frac{e_t^2}{s_t} \right)`, say: 'This is minus the log likelihood, divided by the number of judged rows. Too little noise makes the second part large, too much makes the first part large. The rows that fix the start are not judged.', signs: [['L', 'what is made small'], ['N', 'judged rows: all but one with a place only, all but two with a speed']] },
    { id: 'slope', title: 'Its slope', tex: t`\begin{gathered} \frac{\partial L}{\partial \theta} = \frac{1}{2N} \sum_t \left[ \left( \frac{1}{s_t} - \frac{e_t^2}{s_t^2} \right) \frac{\partial s_t}{\partial \theta} + \frac{2 e_t}{s_t} \frac{\partial e_t}{\partial \theta} \right] \\ \theta \in \{\log q, \log r\} \end{gathered}`, say: 'The derivatives of e and s are carried along row by row, by differentiating the lines of predict and correct. Logarithms keep both noises above zero.', signs: [[t`\partial L/\partial\log q`, 'slope for the strength of the pushes'], [t`\partial L/\partial\log r`, 'slope for the measuring noise']] },
    { id: 'em', title: 'The step of EM', tex: t`\begin{gathered} q \leftarrow \frac{1}{k (n-1)} \sum_{t=2}^{n} \operatorname{tr}\!\left( q\, Q_t^{-1}\, \mathbb E[w_t w_t^\top \mid y] \right) \\ r \leftarrow \frac{1}{n} \sum_{t=1}^{n} \mathbb E\!\left[ (y_t - H x_t)^2 \mid y \right] \end{gathered}`, say: 'The smoother says how large the pushes and the measuring errors were, its own uncertainty included. Their mean squares are the new noise levels. The product q times the inverse of Q does not depend on q any more.', signs: [['q', 'strength of the pushes'], ['r', 'variance of a measurement'], ['k', 'numbers in the state, 1 or 2'], [t`\mathbb E[\cdot \mid y]`, 'mean over what is still possible once all rows are known']] },
    { id: 'smoother', title: 'The smoother', tex: t`\begin{gathered} C_t = P_t F_{t+1}^\top (P_{t+1}^-)^{-1}, \quad \hat x_t^s = \hat x_t + C_t (\hat x_{t+1}^s - \hat x_{t+1}^-) \\ P_t^s = P_t + C_t (P_{t+1}^s - P_{t+1}^-)\, C_t^\top \end{gathered}`, say: 'If the next state turned out further to the right than predicted, this one was probably further right as well. The matrix C says by how much.', signs: [[t`\hat x_t^s`, 'state at row t with all rows known'], [t`\hat p_t^s`, 'its place'], ['P_{t,11}^s', 'variance of this place']] },
    { id: 'ahead', title: 'Steps ahead', tex: t`\begin{gathered} \hat x_{n+h} = F(h)\, \hat x_n, \quad P_{n+h} = F(h)\, P_n F(h)^\top + Q(h) \\ \hat p_{n+h} \pm 1.96\, \sqrt{P_{n+h,11}} \end{gathered}`, say: 'The forecast is one long prediction. With a speed the variance grows with the third power of the time. For the next measurement, not the true place, r comes on top.', signs: [['h', 'steps after the last row'], [t`\hat p_{n+h}`, 'expected place'], ['P_{n+h,11}', 'its variance']] },
  ],
  derive: [
    { tex: t`\begin{pmatrix} x_t \\ y_t \end{pmatrix} \Big|\; y_{1:t-1} \sim \mathcal N\!\left( \begin{pmatrix} \hat x_t^- \\ H \hat x_t^- \end{pmatrix}, \begin{pmatrix} P_t^- & P_t^- H^\top \\ H P_t^- & H P_t^- H^\top + r \end{pmatrix} \right)`, say: 'Everything is a sum of bell curves, so state and measurement together follow one bell curve too. The measurement is H times the state plus its own noise, which gives the four blocks.' },
    { tex: t`x_t \mid y_{1:t} \sim \mathcal N\!\left( \hat x_t^- + \frac{P_t^- H^\top}{s_t} (y_t - H \hat x_t^-),\; P_t^- - \frac{P_t^- H^\top H P_t^-}{s_t} \right)`, say: 'This is the rule for a bell curve of which one part has become known. The factor in front of the surprise is the gain K, and the lines of “Correct” stand there.' },
    { tex: t`P(K) = (I - K H)\, P_t^- (I - K H)^\top + K r K^\top`, say: 'The same gain from another side, without bell curves. For any gain K, this is the covariance of the error after the correction: what is left of the old error plus what comes in from the measurement.' },
    { tex: t`\frac{\partial}{\partial K} \operatorname{tr} P(K) = -2 P_t^- H^\top + 2 K s_t = 0 \;\Longrightarrow\; K = \frac{P_t^- H^\top}{s_t}`, say: 'The sum of the variances is a bowl in K, because s is positive. Its lowest point is the gain of Kalman. So among all linear corrections this one has the smallest error, whatever shape the noise has.' },
    { tex: t`p(y_{1:n}) = \prod_t p(y_t \mid y_{1:t-1}) = \prod_t \mathcal N(y_t;\, H \hat x_t^-,\, s_t)`, say: 'The probability of all measurements splits into one factor for each row, and the filter has both numbers of each factor ready. Minus the logarithm, divided by N, is L.' },
    { tex: t`\frac{\partial \hat x_t^-}{\partial \theta} = F \frac{\partial \hat x_{t-1}}{\partial \theta}, \quad \frac{\partial P_t^-}{\partial \theta} = F \frac{\partial P_{t-1}}{\partial \theta} F^\top + \frac{\partial Q_t}{\partial \theta}, \quad \frac{\partial e_t}{\partial \theta} = -H \frac{\partial \hat x_t^-}{\partial \theta}, \quad \frac{\partial s_t}{\partial \theta} = H \frac{\partial P_t^-}{\partial \theta} H^\top + \frac{\partial r}{\partial \theta}`, say: 'Differentiate the lines of the filter one by one. The same is done with the gain and with the corrected state, and then the next row can use them. One pass gives L and its exact slope.' },
    { tex: t`F = I + hA + O(h^2), \quad r_h = \frac{r}{h}: \qquad P_t^- = P + h\,(A P + P A^\top + Q) + O(h^2)`, say: 'Now let the time h between two measurements shrink. More measurements come in the same time, so each has to be worse for the same information: its variance is r divided by h. A is the matrix of the motion dx/dt = Ax, here with a single 1 in the upper right corner, and Q now stands for the pushes in one unit of time.' },
    { tex: t`P_t = P_t^- - \frac{h\, P_t^- H^\top H P_t^-}{r + h\, H P_t^- H^\top} = P + h\,\big( A P + P A^\top + Q - P H^\top r^{-1} H P \big) + O(h^2)`, say: 'Put the small variance into the correction. To first order in h the two turns add up to one change. Divide by h and let it go to zero: that is the differential equation of Riccati.' },
    { tex: t`0 = q - \frac{b^2}{r}, \quad 0 = 2b - \frac{a^2}{r} \;\Longrightarrow\; b = \sqrt{q r}, \quad a = \sqrt{2 b r} = \sqrt 2\, q^{1/4} r^{3/4}`, say: 'At rest nothing changes any more. Here a is the variance of the place and b its covariance with the speed. For a place without a speed the same step gives 0 = q − a²/r, so a = √(qr).' },
  ],
  flow: {
    tex: t`\frac{dP}{dt} = A P + P A^\top + Q - P H^\top r^{-1} H P, \qquad \frac{d\hat x}{dt} = A \hat x + P H^\top r^{-1} (y - H \hat x)`,
    say: 'This is the filter for a measurement that never pauses, found by Kalman and Bucy. The first equation does not contain the measurements at all: how certain you will be is known before the first row is read. The motion and the pushes make P grow, the last term, with P squared, makes it shrink, and where both are equal it stays. For a place without a speed the solution is √(qr)·coth(t√(q/r) + c) when it starts above its goal √(qr). The real filter measures only once in a step, so its variance goes up and down like the teeth of a saw around this curve. On the set Noisy walk the learned noises give 0.980 before a measurement and 0.696 after it. Their product is exactly qr, and the steady state of the equation is its root, 0.826. With a speed this holds only nearly: on Noisy track the teeth run between 12.46 and 9.36, the root of their product is 10.80, and the equation ends at 10.76. The picture solves the equation exactly, by turning it into a linear one of twice the size.',
    signs: [['P', 'covariance of the state'], ['A', 'matrix of the motion, dx/dt = Ax'], ['Q', 'pushes in one unit of time'], ['r', 'variance of a measurement that lasts one unit of time'], [t`\hat x`, 'the guess, which follows the measurements y']],
    view: 'series:variance',
  },
  ways: {
    likelihood: { say: 'Exact derivatives of the likelihood lead downhill, with the L-BFGS method, in the logarithms of both noises. On Noisy track it goes from 3.420 to 3.391 in 10 rounds and ends at the same place from a start that is 100 times larger.', good: 'Few rounds: 9 to 12 on Noisy track, for starting ratios from 0.000001 to 100, all with the same end.', bad: 'There can be more than one valley. On the set Season and trend the start 0.01 ends at 3.552 and the start 1 at 3.221, which is the better one.' },
    em: { say: 'Smooth with the present noises, read off how large pushes and errors were, and use that as the new noises. No round makes the likelihood worse. On Noisy track 60 rounds end at 3.3942, and 300 rounds reach the 3.3913 of the way downhill.', good: 'Each round is a formula, without a slope and without a step length that could be wrong.', bad: 'Slow when one of the noises is small, because then each round changes it only a little.' },
    fixed: { say: 'You choose the ratio of the two noises, and the size of both follows from the data by a formula. On Noisy track the ratio 1 misses the next held-out measurement by 10.4 (root of the mean square), the ratio 0.01 by 7.64, and the learned one, 0.0017, by 7.27.', good: 'One pass. Right when you know the instrument, for example from its data sheet.', bad: 'A wrong ratio is not noticed by the filter itself: it follows too slowly or trembles along.' },
  },
  cost: { train: t`O(T n k^3)`, predict: 'O(k^2)', memory: 'O(n k^2)', say: 'One pass costs k³ for each of the n rows, with k numbers in the state, here 1 or 2. Learning needs such a pass, or a few, in each of T rounds. Running live it keeps only the last state: k numbers and k² for the covariance. The smoother needs the states of all rows.' },
  good: [
    'Live data: each measurement is used once and can then be forgotten.',
    'It says how sure it is. On 60 made walks, 95 % of the held-out measurements lay inside the 95 % band, up to 40 steps ahead.',
    'Gaps and uneven times are no problem, the prediction takes a longer step.',
    'On Noisy track the filter is 2.62 away from the true place, the measurements 5.93 and the smoother 1.36 (root of the mean square).',
  ],
  bad: [
    'The motion has to be linear and known in its form. A bend or a bounce is taken for noise.',
    'This form knows no season. On Season and trend it misses the next held-out value by 7.54, and smoothing with a season misses it by 2.24 (root of the mean square).',
    'One wild measurement pulls the guess along, since the squares of large errors count so much.',
    'Far ahead it goes straight on with the last speed. Over the 40 held-out steps of Noisy track, without new measurements, it is off by 24.4 (root of the mean square).',
  ],
  mistakes: [
    'Reading the band of the true place as a band for the next measurement. That one is wider, by the measuring noise.',
    'Using the smoothed line to judge a forecast. It has already seen the rows that come later.',
    'Giving it a speed where there is none. On Noisy walk the model with a speed misses the held-out rows by 4.90, the one without by 1.67.',
    'Setting the noise of the motion to zero. The gain then goes to zero, and after a while the filter stops listening.',
    'Trusting the learned push on few rows. Learned from 160 rows of Noisy track it is 0.25, and the set was made with 0.3.',
  ],
  code: {
    numpy: `import numpy as np

# Something moves, its speed changes by chance, and its place is measured badly
rng = np.random.default_rng(0)
n = 120
speed = 2 + np.cumsum(rng.normal(scale=0.3, size=n))
X = np.arange(n, dtype=float).reshape(-1, 1)
y = np.cumsum(speed) + rng.normal(scale=5.0, size=n)

F = np.array([[1.0, 1.0], [0.0, 1.0]])
Q1 = np.array([[1 / 3, 1 / 2], [1 / 2, 1.0]])


def run(q, r):
    """One pass. Gives the guess for each row from the rows before it, and both parts of the likelihood."""
    x = np.array([y[1], y[1] - y[0]])                     # two rows fix place and speed
    P = np.array([[r, r], [r, 2 * r + q / 3]])
    guess, logs, squares = [y[0], y[0]], 0.0, 0.0
    for value in y[2:]:
        x, P = F @ x, F @ P @ F.T + q * Q1                # predict
        guess.append(x[0])
        e, s = value - x[0], P[0, 0] + r                  # the surprise, and its variance
        K = P[:, 0] / s                                   # the gain
        x, P = x + K * e, P - np.outer(K, P[0])           # correct
        logs, squares = logs + np.log(s), squares + e * e / s
    return np.array(guess), logs, squares


def loss(log_ratio):
    # For a fixed ratio q / r the best r is known: the mean of e² / s, taken with r = 1
    _, logs, squares = run(np.exp(log_ratio), 1.0)
    return logs + (n - 2) * np.log(squares / (n - 2))


# Golden section: keep the part of the range that holds the lowest point
low, high, g = np.log(1e-5), np.log(10.0), (5 ** 0.5 - 1) / 2
for _ in range(60):
    a, b = high - g * (high - low), low + g * (high - low)
    low, high = (low, b) if loss(a) < loss(b) else (a, high)
ratio = np.exp((low + high) / 2)
r = run(ratio, 1.0)[2] / (n - 2)
print('push:', round(np.sqrt(ratio * r), 3), ' measuring noise:', round(np.sqrt(r), 3))

answer = run(ratio * r, r)[0]`,
    library: `import numpy as np
import torch

rng = np.random.default_rng(0)
n = 120
speed = 2 + np.cumsum(rng.normal(scale=0.3, size=n))
X = np.arange(n, dtype=float).reshape(-1, 1)
y = np.cumsum(speed) + rng.normal(scale=5.0, size=n)

F = torch.tensor([[1.0, 1.0], [0.0, 1.0]], dtype=torch.float64)
Q1 = torch.tensor([[1 / 3, 1 / 2], [1 / 2, 1.0]], dtype=torch.float64)


def run(log_q, log_r):
    q, r = log_q.exp(), log_r.exp()
    x = torch.tensor([y[1], y[1] - y[0]], dtype=torch.float64)
    P = r * torch.tensor([[1.0, 1.0], [1.0, 2.0]], dtype=torch.float64) + q * torch.tensor([[0.0, 0.0], [0.0, 1 / 3]], dtype=torch.float64)
    guess, loss = [y[0], y[0]], 0.0
    for value in y[2:]:
        x, P = F @ x, F @ P @ F.T + q * Q1
        guess.append(x[0].item())
        e, s = value - x[0], P[0, 0] + r
        K = P[:, 0] / s
        x, P = x + K * e, P - torch.outer(K, P[0])
        loss = loss + 0.5 * (torch.log(2 * torch.pi * s) + e * e / s)
    return guess, loss / (n - 2)


# PyTorch follows the derivative back through all rows
theta = torch.tensor([0.0, 2.0], dtype=torch.float64, requires_grad=True)
search = torch.optim.LBFGS([theta], max_iter=60, tolerance_grad=1e-10, tolerance_change=1e-13, line_search_fn='strong_wolfe')


def closure():
    search.zero_grad()
    loss = run(theta[0], theta[1])[1]
    loss.backward()
    return loss


search.step(closure)
push, noise = torch.exp(theta.detach() / 2).tolist()
print('push:', round(push, 3), ' measuring noise:', round(noise, 3))

with torch.no_grad():
    answer = np.array(run(theta[0], theta[1])[0])`,
    way: 'likelihood',
    params: { motion: 'speed', rounds: 200 },
    same: 'exact',
    near: 1e-4,
    libraryName: 'PyTorch',
  },
  stage: { sets: ['track', 'random-walk', 'series'], set: 'track', way: 'likelihood', views: ['series', 'bars', 'surface', 'series:variance', 'values'], params: {} },
  large: { server: 'random-walk' },
  related: ['exponential-smoothing', 'autoregression', 'hidden-markov-model', 'gaussian-process', 'bayesian-linear-regression'],
  sources: [
    { title: 'R. E. Kalman: A new approach to linear filtering and prediction problems (1960)', url: 'https://doi.org/10.1115/1.3662552' },
    { title: 'R. E. Kalman, R. S. Bucy: New results in linear filtering and prediction theory (1961)', url: 'https://doi.org/10.1115/1.3658902' },
    { title: 'H. E. Rauch, F. Tung, C. T. Striebel: Maximum likelihood estimates of linear dynamic systems (1965)', url: 'https://doi.org/10.2514/3.3166' },
    { title: 'R. H. Shumway, D. S. Stoffer: An approach to time series smoothing and forecasting using the EM algorithm (1982)', url: 'https://doi.org/10.1111/j.1467-9892.1982.tb00349.x' },
    { title: 'S. Särkkä: Bayesian filtering and smoothing (2013), the whole book as a file', url: 'https://users.aalto.fi/~ssarkka/pub/cup_book_online_20131111.pdf' },
  ],
};
