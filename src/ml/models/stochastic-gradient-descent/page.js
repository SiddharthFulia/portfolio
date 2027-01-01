const t = String.raw;

const ROWS = `flipper = [193, 195, 180, 188, 195, 186, 181, 195, 195, 193, 205, 192, 181, 188, 186, 193, 187, 193, 210, 213,
           213, 209, 208, 225, 208, 219, 217, 221, 218, 203, 219, 230, 193, 193, 190, 200, 199, 196, 201, 194]
mass = [3450, 3450, 3800, 3300, 3900, 3500, 2850, 3350, 4250, 4200, 4300, 4100, 3175, 2900, 3050, 3500, 3475, 3750, 4550, 5850,
        4400, 4700, 5350, 5400, 4300, 4700, 5200, 5450, 4950, 4625, 5500, 5850, 3650, 3800, 3450, 3400, 3900, 3500, 3950, 3525]`;

export default {
  slug: 'stochastic-gradient-descent',
  title: 'Stochastic gradient descent',
  also: ['SGD', 'Mini-batch gradient descent'],
  family: 'training',
  level: 2,
  about: 'Steps downhill after a look at only a few rows. Each step is rough, but there are many of them.',
  idea: [
    'Gradient descent reads the whole table before it takes one step. With a million rows that is a lot of reading for one small move. But a few rows already say roughly which way is down.',
    'So each step takes a small batch of rows, works out the slope for these rows only, and moves. On average the direction is right. Each single time it is a little off, because the batch is not the whole table.',
    'The price shows at the end. The walk does not come to rest at the lowest place, it shakes around it in a small cloud. More rows in a batch or a shorter rate make the cloud smaller, and a rate that falls in the right way makes it vanish.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'One walk begins, and beside it many others from the same place with other chance. Together they show what is luck and what is not.', eq: ['risk'] },
    { id: 'draw', title: 'Few rows', say: 'The rows of this batch are chosen. The picture shows the slope that every single row asks for, and the chosen ones are lit.', eq: ['estimate'], ways: ['shuffle', 'draw', 'order'] },
    { id: 'slope', title: 'Slope', say: 'The mean slope of the batch stands in for the mean slope of all rows. The distance between the two is the noise of this step.', eq: ['estimate'], ways: ['shuffle', 'draw', 'order'] },
    { id: 'drift', title: 'Pull', say: 'The slope of all rows pulls the walk downhill, as in the plain flow.', eq: ['equation'], ways: ['equation'] },
    { id: 'shake', title: 'Push', say: 'A random push is added. Its size and direction have the same spread as the error of a batch.', eq: ['noise'], ways: ['equation'] },
    { id: 'step', title: 'Step', say: 'The place moves. The loss of all rows is measured here only to show it, the method itself never sees it.', eq: ['step', 'equation'] },
    { id: 'round', title: 'Round', say: 'As many rows were used as the table has. The cloud of runs is measured and compared with what the equation says.', eq: ['ball', 'falling'] },
    { id: 'done', title: 'End', say: 'The last place is kept. The middle of all places of the second half is often better, because the shaking cancels out in a mean.', eq: ['ball', 'falling', 'step'] },
  ],
  math: [
    { id: 'risk', title: 'The loss is a mean over rows', tex: t`L(\theta) = \frac1n \sum_{i=1}^{n} \ell_i(\theta), \qquad \nabla L = \frac1n \sum_{i=1}^{n} \nabla \ell_i`, say: 'Every row has a loss of its own. This is why a part of the rows can speak for all of them.', signs: [[t`\ell_i`, 'loss of row i'], ['n', 'number of rows, here 40 penguins or 64 rows of a made landscape'], [t`\theta = (a, b)^\top`, 'the two settings']] },
    { id: 'estimate', title: 'The slope of a batch', tex: t`\begin{gathered} g_B = \frac1m \sum_{i \in B} \nabla \ell_i(\theta) \\[4pt] \mathbb E[g_B] = \nabla L(\theta), \quad \operatorname{Cov}[g_B] = \frac{\Sigma(\theta)}{m} \end{gathered}`, say: 'The mean is right, the spread falls only with the root of m: four times the rows halve the error. If no row can come twice, the covariance is smaller by the factor (n − m)/(n − 1).', signs: [['B', 'the rows of this batch'], ['m', 'how many they are'], [t`\Sigma`, 'covariance of the slopes of single rows at this place']] },
    { id: 'step', title: 'The step', tex: t`\begin{gathered} \theta_{t+1} = \theta_t - \eta_t\, g_B(\theta_t) \\[4pt] \frac{\partial \ell_i}{\partial a} = (a x_i + b - y_i)\, x_i, \quad \frac{\partial \ell_i}{\partial b} = a x_i + b - y_i \end{gathered}`, say: 'The same step as before with the rough slope in place of the exact one. The two partial derivatives are those of one row in a regression.', signs: [[t`\eta_t`, 'learning rate at step t'], ['x_i, y_i', 'flipper and mass of penguin i']] },
    { id: 'ball', title: 'The cloud that is left', tex: t`\begin{gathered} HC + CH = \frac{\eta}{m}\, \Sigma \\[4pt] \mathbb E[L] - L(\theta^*) \approx \tfrac12 \operatorname{tr}(HC) = \frac{\eta}{4m} \operatorname{tr} \Sigma \end{gathered}`, say: 'With a fixed rate the walk never rests. Its cloud grows with the rate and shrinks with the batch. In the regression at the rate 0.2 the formula gives a loss of 0.0132, 0.0033 and 0.0008 above the lowest for 1, 4 and 16 rows. Real steps with rows drawn by chance come to 0.0181, 0.0038 and 0.0009.', signs: [['C', 'covariance of the place around the lowest one'], ['H', 'second derivatives of the loss at the lowest place'], [t`\operatorname{tr}`, 'trace, the sum of the diagonal']] },
    { id: 'falling', title: 'Falling rates (Robbins and Monro)', tex: t`\begin{gathered} \sum_{t} \eta_t = \infty, \qquad \sum_{t} \eta_t^2 < \infty \\[4pt] \eta_t = \frac{\eta_0}{(1 + t/\tau)^p} \;\text{ does both for }\; \tfrac12 < p \le 1 \end{gathered}`, say: 'The first sum says that the walk can reach any place, however far. The second makes sure that the noise dies out. It is on the safe side: at p = 0.5 the noise dies too, only more slowly. Starting at 0.2 with 4 drawn rows, 200 rounds leave a loss above the lowest of 0.0038 for p = 0, 0.00024 for p = 0.5 and 0.00002 for p = 1. For p = 1.5 it is 0.0029, because the steps die before the walk has arrived.', signs: [['p', 'how fast the rate falls'], [t`\tau`, 'number of steps in one round'], [t`\eta_0`, 'rate at the start']] },
    { id: 'equation', title: 'The stochastic differential equation', tex: t`d\theta = -\nabla L(\theta)\, dt + \sqrt{\frac{\eta}{m}\, \Sigma(\theta)}\; dW`, say: 'The pull downhill plus a push of chance at every moment. One step of the method is the time η. The root of a matrix is a matrix whose product with its transpose gives it back.', signs: [['dW', 'Brownian motion: independent normal pushes with variance dt'], ['dt', 'a moment of time'], [t`\eta / m`, 'rate over batch size. Apart from the clock, the two enter only here']] },
    { id: 'noise', title: 'The size of a push', tex: t`\Delta\theta_{\text{chance}} \sim \mathcal N\!\left(0,\; \eta \cdot \frac{\eta}{m}\, \Sigma(\theta)\right)`, say: 'In the time η of one step the pushes add up to a covariance of η² Σ/m. That is the covariance of the real step, so both walks spread equally fast.', signs: [[t`\mathcal N(0, S)`, 'normal distribution with mean 0 and covariance S']] },
  ],
  derive: [
    { tex: t`\mathbb E[g_B] = \frac1m \sum_{k=1}^{m} \mathbb E[\nabla \ell_{i_k}] = \frac1m \cdot m \cdot \frac1n \sum_{i=1}^n \nabla \ell_i = \nabla L`, say: 'Every drawn row is each of the n rows with the same chance. So the mean of its slope is the mean over all rows.' },
    { tex: t`\operatorname{Cov}[g_B] = \frac{1}{m^2} \sum_{k=1}^{m} \Sigma = \frac{\Sigma}{m}, \qquad \Sigma = \frac1n \sum_{i=1}^n (\nabla \ell_i - \nabla L)(\nabla \ell_i - \nabla L)^\top`, say: 'The draws are independent, so their covariances add up. The factor 1/m in front of the sum comes out squared.' },
    { tex: t`\theta_{t+1} - \theta_t = -\eta \nabla L + \eta\, \xi, \qquad \mathbb E[\xi] = 0, \quad \operatorname{Cov}[\eta\, \xi] = \frac{\eta^2}{m} \Sigma`, say: 'Write the step as the exact part plus an error. This is the whole statistics of one step that the equation has to copy.' },
    { tex: t`d\theta = -\nabla L\, dt + S\, dW \;\text{ over the time } \eta: \quad \text{mean } -\eta \nabla L, \;\; \text{covariance } \eta\, S S^\top`, say: 'An equation with pull and push moves like this in a short time. The means agree already.' },
    { tex: t`\eta\, S S^\top = \frac{\eta^2}{m} \Sigma \;\Longrightarrow\; S = \sqrt{\frac{\eta}{m}\, \Sigma}`, say: 'Make the covariances equal as well, and the push is known. This is where the rate under the root comes from.' },
    { tex: t`de = -H e\, dt + \sqrt{\tfrac{\eta}{m} \Sigma}\; dW, \qquad e = \theta - \theta^*`, say: 'Near the lowest place the slope is H times the distance, and Σ hardly changes. This is the Ornstein-Uhlenbeck process, a spring in a bath of pushes.' },
    { tex: t`\frac{dC}{dt} = -HC - CH + \frac{\eta}{m} \Sigma, \qquad C = \mathbb E[e e^\top]`, say: 'Itô\'s rule for the product of e with itself: the pull shrinks the cloud from both sides, the pushes add their covariance. The mean of e dies like exp(−Ht).' },
    { tex: t`\frac{dC}{dt} = 0: \quad HC + CH = \frac{\eta}{m} \Sigma \;\Longrightarrow\; 2 \operatorname{tr}(HC) = \frac{\eta}{m} \operatorname{tr} \Sigma`, say: 'The cloud stops growing when both are in balance. Take the trace on both sides. Half of tr(HC) is the mean height of the loss above the lowest place.' },
    { tex: t`C = (I - \eta H)\, C\, (I - \eta H) + \frac{\eta^2}{m} \Sigma \;\Longrightarrow\; v^\top C v = \frac{\eta\; v^\top \Sigma v}{m \lambda (2 - \eta \lambda)}`, say: 'The same balance for real steps, along an eigenvector v of H with the bend λ. The equation has 2 in place of 2 − ηλ: it is right for short steps, and too small for long ones.' },
    { tex: t`\mathbb E \lVert e_{t+1} \rVert^2 \le (1 - 2 \mu \eta_t)\, \mathbb E \lVert e_t \rVert^2 + \eta_t^2\, G^2`, say: 'With a rate that changes: μ is the smallest bend, and G² bounds the mean squared length of a batch slope. Each step forgets a part of the past and adds new noise.' },
    { tex: t`\prod_t (1 - 2\mu\eta_t) \to 0 \iff \sum_t \eta_t = \infty, \qquad \sum_t \eta_t^2 < \infty \;\Rightarrow\; \text{the added noise dies out}`, say: 'The start is forgotten only if the rates add up to infinity. The noise dies out if their squares add up to a finite number. These are the two conditions of Robbins and Monro.' },
  ],
  flow: {
    tex: t`d\theta = -\nabla L(\theta)\, dt + \sqrt{\tfrac{\eta}{m}\, \Sigma(\theta)}\; dW, \qquad C(t) = \int_0^t e^{-Hs}\, \tfrac{\eta}{m} \Sigma\, e^{-Hs}\, ds \;\text{ near } \theta^*`,
    say: 'The equation describes the cloud of all possible walks, not a single one. How well it fits can be worked out exactly for the regression with 4 drawn rows, because there each cloud follows from the one before. At the rate 0.05 the real steps spread 3 % more in variance than the equation, at 0.2 it is 12 %, at 0.4 already 28 %, and at 0.8 twice as much. At 1.2 the steps nearly lose their hold, and their cloud is 8 times as large while the equation still looks calm. So the equation is a good picture of short steps and a wrong one of long ones. It also assumes independent draws. Shuffled rounds are calmer: with 4 rows at the rate 0.2 they end 0.0012 above the lowest loss in place of 0.0038, because within a round the errors of the batches add up to nearly zero. In the picture with many runs the closed line is measured and the dashed one is what the equation says.',
    signs: [['C(t)', 'covariance of the cloud after the time t'], ['dW', 'a push of chance'], [t`e^{-Hs}`, 'how much of a push is left after the time s']],
    view: 'plane',
  },
  ways: {
    shuffle: { say: 'What almost every library does. In each round every row is used exactly once, in a new order.', good: 'The calmest of the three: after 30 rounds with 4 rows the mean loss above the lowest was 0.0012.', bad: 'The steps of a round depend on each other, so the simple theory does not describe it.' },
    draw: { say: 'Each batch is a fresh draw from the whole table. This is the case that the formulas assume.', good: 'Every step is independent of the last one, and the noise is known exactly.', bad: 'In a round about a third of the rows is never seen. The mean loss above the lowest was 0.0038, three times that of shuffled rounds.' },
    order: { say: 'The rows come as they stand. Here the penguins stand sorted by species, so the batches pull to one side after the other.', good: 'Nothing is left to chance, and the same run can be repeated anywhere. The code below does this.', bad: 'The end of the table has the last word. The walk ends at b = 4.05 where 4.11 is right, each time again.' },
    equation: { say: 'The differential equation itself, solved in short steps with Heun\'s method. Beside it run as many walks with real batches, so the two clouds can be compared.', good: 'Shows what follows from pull and noise alone.', bad: 'Needs the slope and the covariance over all rows at each moment, so it is for understanding, not for training.' },
  },
  cost: { train: t`O(mdT)`, predict: 'O(1)', memory: 'O(d)', say: 'A step costs m·d products, whatever the size of the table. That is the point: after one round over the 40 penguins, 10 steps with 4 rows had come to 0.054 above the lowest loss, while one step with all rows stood at 4.08.' },
  good: [
    'The cost of a step does not depend on the number of rows, so it also works for tables that do not fit into memory.',
    'Quick progress at the start: many rough steps beat one exact step.',
    'The mean of the last places is far better than each of them. Drawn batches came from 0.0038 to 0.0002 above the lowest loss.',
  ],
  bad: [
    'With a fixed rate it never rests.',
    'The loss of one batch jumps up and down and says little about progress.',
    'The longest safe rate is shorter than with all rows. In the regression all rows allow rates up to 2. With 4 drawn rows the mean loss grows without end from 1.29 on, with single rows from 0.62.',
  ],
  mistakes: [
    'Leaving a sorted table as it is. Shuffle the rows, or each batch sees only one kind.',
    'Letting the rate fall too fast. With p = 1 and a start at 0.02, the walk was still 0.75 above the lowest loss after 200 rounds.',
    'Comparing two settings by one run each. Look at the mean over several seeds.',
    'Changing the batch size and keeping the rate. The cloud depends on rate over batch size, so both belong together.',
  ],
  code: {
    numpy: `import numpy as np

# 40 Palmer penguins: length of the flipper in mm, body mass in g
${ROWS}
x, y = np.array(flipper, float), np.array(mass) / 1000
x = (x - x.mean()) / x.std()

theta, rate, size = np.array([-1.6, 1.4]), 0.2, 4      # weight and b
for _ in range(30):
    for start in range(0, len(x), size):               # in practice: shuffle the rows first
        u, v = x[start:start + size], y[start:start + size]
        error = theta[0] * u + theta[1] - v
        theta = theta - rate * np.array([(error * u).mean(), error.mean()])

best = np.polyfit(x, y, 1)
print('weight and b after 300 steps:', theta.round(4))
print('the best line:               ', best.round(4))
answer = theta`,
    library: `import torch
from torch.utils.data import DataLoader, TensorDataset

# 40 Palmer penguins: length of the flipper in mm, body mass in g
${ROWS}
x = torch.tensor(flipper, dtype=torch.float64)
x = (x - x.mean()) / x.std(correction=0)
y = torch.tensor(mass, dtype=torch.float64) / 1000

theta = torch.tensor([-1.6, 1.4], dtype=torch.float64, requires_grad=True)
optimiser = torch.optim.SGD([theta], lr=0.2)
rows = DataLoader(TensorDataset(x, y), batch_size=4, shuffle=False)    # in practice: shuffle=True
for _ in range(30):
    for u, v in rows:
        optimiser.zero_grad()
        loss = ((theta[0] * u + theta[1] - v) ** 2).mean() / 2
        loss.backward()
        optimiser.step()

print('weight and b after 300 steps:', theta.detach().numpy().round(4))
answer = theta.detach().numpy()`,
    libraryName: 'PyTorch',
    way: 'order',
    params: { ground: 'regression', size: 4, rate: 0.1, rounds: 30, power: 0 },
    gives: 'theta',
    same: 'exact',
    near: 1e-9,
  },
  stage: {
    sets: [], way: 'shuffle', views: ['surface', 'plane', 'plane:slopes', 'bars', 'values'], params: { ground: 'regression', size: 4, rate: 0.1, power: 0, rounds: 30 },
    names: { values: { loss: 'Loss of all rows', allRuns: 'Mean loss of all runs', spread: 'Spread of the runs', spreadOfSteps: 'Spread with real batches', rate: 'Learning rate' } },
  },
  large: null,
  related: ['gradient-descent', 'momentum', 'learning-rate-schedules', 'adam-family', 'linear-regression'],
  sources: [
    { title: 'H. Robbins, S. Monro: A stochastic approximation method (1951)', url: 'https://doi.org/10.1214/aoms/1177729586' },
    { title: 'L. Bottou, F. Curtis, J. Nocedal: Optimization methods for large-scale machine learning (2018)', url: 'https://arxiv.org/abs/1606.04838' },
    { title: 'Q. Li, C. Tai, W. E: Stochastic modified equations and adaptive stochastic gradient algorithms (2017)', url: 'https://arxiv.org/abs/1511.06251' },
    { title: 'S. Mandt, M. Hoffman, D. Blei: Stochastic gradient descent as approximate Bayesian inference (2017)', url: 'https://arxiv.org/abs/1704.04289' },
    { title: 'M. Gürbüzbalaban, A. Ozdaglar, P. Parrilo: Why random reshuffling beats stochastic gradient descent (2021)', url: 'https://arxiv.org/abs/1510.08560' },
    { title: 'B. Polyak, A. Juditsky: Acceleration of stochastic approximation by averaging (1992)', url: 'https://doi.org/10.1137/0330046' },
  ],
};
