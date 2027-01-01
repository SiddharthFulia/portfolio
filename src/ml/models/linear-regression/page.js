const t = String.raw;

export default {
  slug: 'linear-regression',
  title: 'Linear regression',
  also: ['Ordinary least squares', 'Least squares line'],
  family: 'linear',
  level: 1,
  about: 'Draws the straight line that misses the points by as little as possible, in any number of columns.',
  idea: [
    'You have rows with some numbers and one value you want to predict, for example the size of flats and their price. Linear regression gives each column a weight, adds everything up, and adds one fixed number. That sum is the prediction.',
    'To find good weights it looks at the error of every row, squares it, and takes the mean. Squares make a big miss count much more than a small one. The best weights are those with the smallest mean.',
    'This error has only one valley, so every way downhill ends at the lowest error there is. Two roads lead there: work the line out in one pass, or start anywhere and walk downhill.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'The columns are centred and brought to one scale first (for the descent you can switch that off), so a weight in the run counts for one standard deviation of its column. In the end the weights are turned back to the columns as they came. All weights are 0. In the exact way the fixed number is already the mean of the values, the best guess when no column may help.', eq: ['model', 'objective'] },
    { id: 'turn', title: 'Turn into a triangle', say: 'The table is turned, block after block, until only a small triangle is left. Turning changes no length, so the squared error of every line stays the same.', eq: ['qr'], ways: ['exact'] },
    { id: 'back', title: 'Solve from below', say: 'The last row of the triangle has one unknown weight, the row above it two, and so on. From below upwards each weight follows from those already known.', eq: ['back'], ways: ['exact'] },
    { id: 'slope', title: 'Measure the slope', say: 'For each weight: does the error grow or shrink when this weight grows a little? The answer is the partial derivative.', eq: ['slope'], ways: ['descent', 'batch'] },
    { id: 'step', title: 'Step downhill', say: 'Every weight moves against its slope. Steep slopes give long steps, flat ones short steps.', eq: ['step', 'batch'], ways: ['descent', 'batch'] },
    { id: 'done', title: 'Arrived', say: 'The slope is zero in every direction, or the rounds are used up. The weights are kept.', eq: ['objective'] },
  ],
  math: [
    { id: 'model', title: 'The prediction', tex: t`\hat y_i = b + \sum_{j=1}^{d} w_j x_{ij}`, say: 'Each column has one weight. The fixed number b moves the whole line up or down.', signs: [[t`\hat y_i`, 'prediction for row i'], ['x_{ij}', 'value of column j in row i'], ['w_j', 'weight of column j'], ['b', 'fixed number, also called the intercept'], ['d', 'number of columns']] },
    { id: 'objective', title: 'What is made small', tex: t`J(w, b) = \frac{1}{2n} \sum_{i=1}^{n} \left( \hat y_i - y_i \right)^2`, say: 'Half the mean of the squared errors. The half changes nothing about the best weights, it only makes the derivative shorter.', signs: [['J', 'the error that is made small'], ['y_i', 'true value of row i'], ['n', 'number of rows']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`\frac{\partial J}{\partial w_j} = \frac{1}{n} \sum_{i=1}^{n} (\hat y_i - y_i)\, x_{ij}, \qquad \frac{\partial J}{\partial b} = \frac{1}{n} \sum_{i=1}^{n} (\hat y_i - y_i)`, say: 'The slope for a weight is the mean of error times column. If errors and a column have nothing in common, that weight is already right.', signs: [[t`\partial J / \partial w_j`, 'how fast the error changes when weight j grows'], [t`\partial J / \partial b`, 'the same for the fixed number']] },
    { id: 'step', title: 'The step', tex: t`w_j \leftarrow w_j - \eta\, \frac{\partial J}{\partial w_j}, \qquad b \leftarrow b - \eta\, \frac{\partial J}{\partial b}`, say: 'All weights move at the same time, each against its own slope.', signs: [[t`\eta`, 'learning rate, it sets the length of the steps'], ['w_j', 'weight of column j']] },
    { id: 'batch', title: 'The step with a few rows', tex: t`w_j \leftarrow w_j - \eta_t\, \frac{1}{|B|} \sum_{i \in B} (\hat y_i - y_i)\, x_{ij}`, say: 'The mean over a small random batch stands in for the mean over all rows. On average it is the same slope, each single time it is a little off.', signs: [['B', 'the rows of this batch'], [t`\eta_t`, 'learning rate at step t, it may fall over time'], ['w_j', 'weight of column j']] },
    { id: 'qr', title: 'The turn into a triangle', tex: t`A = \begin{pmatrix} 1 & x_1^\top \\ \vdots & \vdots \\ 1 & x_n^\top \end{pmatrix} = QR, \qquad Q^\top Q = I`, say: 'A is the table with a column of ones in front. Q only turns, R is a triangle with as many rows as there are unknowns. In the run the columns are centred and scaled first: the same line with less rounding.', signs: [['A', 'the table with a column of ones'], ['n', 'number of rows that are in the triangle'], ['Q', 'a turn: its columns have length 1 and stand at right angles'], ['R', 'triangle, zeros below the diagonal']] },
    { id: 'back', title: 'From below upwards', tex: t`\theta_k = \frac{1}{R_{kk}} \Big( q_k - \sum_{l > k} R_{kl}\, \theta_l \Big), \qquad q = Q^\top y`, say: 'In row k all unknowns to the right are known already.', signs: [[t`\theta`, 'the fixed number and all weights in one list'], [t`\theta_k`, 'unknown number k: the fixed number for k = 1, then the weights'], ['k', 'row of the triangle'], ['q_k', 'entry k of the turned values']] },
    { id: 'chance', title: 'Why squares', tex: t`y_i = b + w^\top x_i + \varepsilon_i, \quad \varepsilon_i \sim \mathcal N(0, \sigma^2) \;\Rightarrow\; -\log p(y) = \frac{1}{2\sigma^2} \sum_{i} (\hat y_i - y_i)^2 + \text{const}`, say: 'If the errors follow the bell curve with the same width everywhere and do not influence each other, the line with the smallest squares is the one that makes the data most likely.', signs: [[t`\varepsilon_i`, 'chance error of row i'], [t`\sigma^2`, 'its variance']] },
  ],
  derive: [
    { tex: t`J = \frac{1}{2n} \sum_i e_i^2, \qquad e_i = b + \sum_j w_j x_{ij} - y_i`, say: 'Write the error of row i as its own quantity. J depends on the weights only through these errors.' },
    { tex: t`\frac{\partial J}{\partial w_j} = \frac{1}{2n} \sum_i 2\, e_i\, \frac{\partial e_i}{\partial w_j}`, say: 'The chain rule: outer derivative of the square times inner derivative of the error.' },
    { tex: t`\frac{\partial e_i}{\partial w_j} = x_{ij}, \qquad \frac{\partial e_i}{\partial b} = 1`, say: 'In the sum only one term contains this weight, and it is multiplied by the value of its column. The fixed number is multiplied by 1.' },
    { tex: t`\frac{\partial J}{\partial w_j} = \frac{1}{n} \sum_i e_i x_{ij}, \qquad \frac{\partial J}{\partial b} = \frac{1}{n} \sum_i e_i`, say: 'Put it in: the 2 cancels the half.' },
    { tex: t`\nabla J(\theta) = \frac{1}{n} A^\top (A\theta - y), \qquad \theta = (b, w_1, \dots, w_d)^\top`, say: 'All partial derivatives in one line. Row i of A is a one followed by the columns of row i.' },
    { tex: t`H = \nabla^2 J = \frac{1}{n} A^\top A, \qquad z^\top H z = \frac{1}{n} \lVert A z \rVert^2 \ge 0`, say: 'The second derivatives do not depend on the weights and are never negative in any direction z. So J is a bowl, and where the slope is zero it is lowest.' },
    { tex: t`\nabla J = 0 \;\Longleftrightarrow\; A^\top A\, \theta = A^\top y`, say: 'These are the normal equations. The errors of the best line stand at right angles to every column.' },
    { tex: t`R^\top Q^\top Q R\, \theta = R^\top Q^\top y \;\Longrightarrow\; R\,\theta = Q^\top y`, say: 'Put in A = QR. The product of Q with itself is the identity, and the triangle R can be taken away on the left when no column can be made from the others. This never forms the square of A, which would double the digits lost to rounding.' },
    { tex: t`\theta^{(k+1)} = \theta^{(k)} - \eta\, \nabla J(\theta^{(k)})`, say: 'The other road: no system is solved, each round only needs the slope.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} = -\nabla J(\theta) = -H(\theta - \theta^*) \;\Longrightarrow\; \theta(t) = \theta^* + V e^{-\Lambda t}\, V^\top (\theta_0 - \theta^*)`,
    say: 'Make the steps smaller and smaller and the descent becomes a smooth flow down the bowl. This equation can be solved exactly: along each eigenvector of H the distance to the goal shrinks like an exponential. Gradient descent is Euler\'s method with step η, where each factor is 1 − ηλ in place of the true exp(−ηλ). From every start it arrives only if η is below 2 divided by the greatest eigenvalue. On the 64 training rows of Line with noise the column as it came gives the eigenvalues 35.8 and 0.202. So the rate must stay below 0.0558, and with 0.05 the flat direction takes 230 rounds to come within 1 % of the lowest error. Brought to one scale both eigenvalues are 1, and a rate of 1 arrives in one step.',
    signs: [[t`\theta^*`, 'the best weights'], ['H', 'matrix of the second derivatives, the shape of the bowl'], [t`V, \Lambda`, 'eigenvectors and eigenvalues of H'], [t`\theta_0`, 'the start'], ['t', 'time of the flow, rate times number of steps']],
    view: 'flow',
  },
  ways: {
    exact: { say: 'Householder QR turns the table into a triangle and solves it. There is no rate to choose, and nothing to wait for.', good: 'The best answer in one pass, also when columns are nearly the same.', bad: 'The work grows with the square of the number of columns.' },
    descent: { say: 'Every step uses the exact slope over all rows, so the path is smooth and the error never goes up while the rate is small enough.', good: 'Needs little memory and works for models that have no formula for the best weights.', bad: 'One look at all rows buys only one step.' },
    batch: { say: 'The rows are shuffled each round and cut into small batches. Each batch gives a rough slope and one step.', good: 'Many steps for one look at all rows, which pays on large tables.', bad: 'With a fixed rate the weights keep shaking around the goal. Let the rate fall to end it.' },
  },
  cost: { train: t`O(nd^2)`, predict: 'O(d)', memory: 'O(d^2)', say: 'The exact way needs n·d² steps and a triangle of d² numbers. Descent needs n·d steps in each round. Predicting a row is one product for each column.' },
  good: [
    'The weights can be read: one unit more in a column changes the prediction by its weight, all else equal.',
    'The lowest error is found every time, from any start. Several sets of weights reach it only when a column can be made from the others, or when there are fewer rows than unknowns.',
    'Very quick, and a good measure to compare any other model with.',
  ],
  bad: [
    'It can only draw straight lines and flat planes. On the set Curve it explains only 30 % of the variation.',
    'A few rows far away pull the line towards them, because their errors are squared. On Line with outliers every tenth row is wrong, and the slope goes from 0.64 to 0.91.',
    'When two columns say almost the same, their single weights mean little, though the predictions stay good.',
  ],
  mistakes: [
    'Descending on columns of very different size. One rate is then too long for one column and too short for another.',
    'Reading weights as importance without bringing the columns to one scale.',
    'Taking a weight for a cause. It says how values go together in these rows, nothing more.',
    'Judging the line by the rows it was fitted to. The held-out rows tell the truth.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(200, 3))
y = 0.5 + X @ np.array([2.0, -1.0, 0.0]) + rng.normal(scale=0.3, size=200)

# Exact: turn the table into a triangle and solve it
A = np.column_stack([np.ones(len(X)), X])
Q, R = np.linalg.qr(A)
theta = np.linalg.solve(R, Q.T @ y)
print('b and weights:', theta.round(4))

# Gradient descent walks to the same place
walk, rate = np.zeros(A.shape[1]), 0.1
for _ in range(500):
    error = A @ walk - y
    walk -= rate * A.T @ error / len(y)
print('greatest difference:', np.abs(walk - theta).max())

answer = A @ theta`,
    library: `import numpy as np
from sklearn.linear_model import LinearRegression

rng = np.random.default_rng(0)
X = rng.normal(size=(200, 3))
y = 0.5 + X @ np.array([2.0, -1.0, 0.0]) + rng.normal(scale=0.3, size=200)

model = LinearRegression().fit(X, y)
print('b and weights:', model.intercept_.round(4), model.coef_.round(4))

answer = model.predict(X)`,
    way: 'exact',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['line', 'line-outliers', 'curve', 'line-large'], set: 'line', way: 'descent', show: [0, 1], views: ['plane', 'surface', 'flow', 'bars', 'values'], params: {} },
  large: { server: 'line-large', gpu: 'line-large' },
  related: ['ridge-regression', 'polynomial-regression', 'quantile-regression', 'bayesian-linear-regression', 'gradient-descent'],
  sources: [
    { title: 'G. Golub: Numerical methods for solving linear least squares problems (1965)', url: 'https://doi.org/10.1007/BF01436075' },
    { title: 'L. Bottou, F. Curtis, J. Nocedal: Optimization methods for large-scale machine learning (2018)', url: 'https://arxiv.org/abs/1606.04838' },
    { title: 'scikit-learn: Ordinary least squares', url: 'https://scikit-learn.org/stable/modules/linear_model.html#ordinary-least-squares' },
  ],
};
