const t = String.raw;

export default {
  slug: 'logistic-regression',
  title: 'Logistic regression',
  also: ['Logit model', 'Maximum entropy classifier'],
  family: 'linear',
  level: 1,
  about: 'Says how likely a row belongs to a class, from a weighted sum of its columns.',
  idea: [
    'You have rows of two kinds, for example messages that are wanted and messages that are not, and you want to know the kind of a new one. Logistic regression gives each column a weight and adds everything up, like a line does. Then it bends the sum into a number between 0 and 1. That number is a probability.',
    'The training looks for the weights that make the true kinds of all rows as likely as possible. A confident wrong answer costs much, a careful one costs little.',
    'The border between the two kinds, where the probability is one half, is always a straight line or a flat plane.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'The columns are centred and brought to one scale, if you leave that on. A weight in the run then counts for one standard deviation of its column. All weights are 0, so every row gets the probability one half: the model knows nothing yet.', eq: ['model', 'objective'] },
    { id: 'guess', title: 'Compare with the truth', say: 'Each row gets a probability from the weights as they are now. The error is this probability minus the truth, which is 1 or 0.', eq: ['slope'] },
    { id: 'step', title: 'Move the weights', say: 'The errors of all rows together say where each weight has to go. Descent takes a step of a set length, momentum keeps some of the last step, Newton measures the curvature and jumps.', eq: ['step', 'momentum', 'newton'] },
    { id: 'done', title: 'Arrived', say: 'The slope is zero in every direction, or the rounds are used up.', eq: ['objective'] },
  ],
  math: [
    { id: 'model', title: 'From a sum to a probability', tex: t`z_i = b + \sum_{j=1}^{d} w_j x_{ij}, \qquad p_i = \sigma(z_i) = \frac{1}{1 + e^{-z_i}}`, say: 'The bend σ turns any number into one between 0 and 1. At z = 0 it gives one half.', signs: [['z_i', 'weighted sum of row i'], ['w_j', 'weight of column j'], ['b', 'fixed number'], ['p_i', 'probability of class 1 for row i'], [t`\sigma`, 'the logistic function']] },
    { id: 'objective', title: 'What is made small', tex: t`J = -\frac{1}{n} \sum_{i=1}^{n} \big[ t_i \log p_i + (1 - t_i) \log (1 - p_i) \big] + \frac{\lambda}{2} \sum_{j=1}^{d} w_j^2`, say: 'The log loss: how surprised the model is by the truth, in the mean over all rows. The second part is a small price on large weights. The fixed number b pays nothing.', signs: [['J', 'the loss that is made small'], ['t_i', 'truth of row i, 1 or 0'], ['n', 'number of rows'], [t`\lambda`, 'price on large weights']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`\frac{\partial J}{\partial w_j} = \frac{1}{n} \sum_{i} (p_i - t_i)\, x_{ij} + \lambda w_j, \qquad \frac{\partial J}{\partial b} = \frac{1}{n} \sum_{i} (p_i - t_i)`, say: 'Error times column, in the mean. The same form as in linear regression, only the prediction is a probability now.', signs: [['p_i', 'probability for row i'], ['t_i', 'truth of row i, 1 or 0'], ['p_i - t_i', 'error of row i, between −1 and 1']] },
    { id: 'step', title: 'Gradient descent', tex: t`\theta \leftarrow \theta - \eta\, \nabla J(\theta), \qquad \theta = (w, b)`, say: 'All weights take one step against their slope.', signs: [[t`\eta`, 'learning rate'], [t`\theta`, 'all weights and the fixed number in one list']] },
    { id: 'momentum', title: 'Batches with momentum', tex: t`v \leftarrow \beta v + \nabla J_B(\theta), \qquad \theta \leftarrow \theta - \eta_t\, v`, say: 'The velocity v remembers the last steps. What shakes from batch to batch cancels out, what points the same way adds up.', signs: [['v', 'velocity'], [t`\beta`, 'how much of it is kept'], ['J_B', 'log loss over the rows of one batch'], [t`\eta_t`, 'learning rate at step t, it falls along a cosine']] },
    { id: 'curve', title: 'The second derivatives', tex: t`\frac{\partial^2 J}{\partial w_j\, \partial w_k} = \frac{1}{n} \sum_{i} p_i (1 - p_i)\, x_{ij} x_{ik} + \lambda\, \delta_{jk}`, say: 'Rows near the border, with p around one half, count most. Rows the model is sure about hardly bend the loss.', signs: [[t`\delta_{jk}`, '1 if j = k, else 0'], ['p_i(1 - p_i)', 'how unsure the model is about row i, at most one quarter']] },
    { id: 'newton', title: 'Newton\'s step', tex: t`H s = \nabla J, \qquad \theta \leftarrow \theta - s, \qquad H = \frac{1}{n} A^\top S A + \lambda I_0`, say: 'H holds all second derivatives. Solving this small system gives direction and length at once. If the loss would grow, the step is halved.', signs: [['s', 'the step, for all weights at once'], ['H', 'matrix of the second derivatives'], ['A', 'the table with a column of ones'], ['S', t`diagonal matrix with the values p(1 - p)`], ['I_0', 'ones on the diagonal, but 0 for b']] },
    { id: 'many', title: 'More than two classes', tex: t`P(\text{class } c \mid x) = \frac{\sigma(z_c)}{\sum_{g} \sigma(z_g)}`, say: 'One model for each class learns this class against all others. Their probabilities are divided by their sum. Softmax regression learns all classes together instead.', signs: [['z_c', 'weighted sum of the model for class c']] },
  ],
  derive: [
    { tex: t`\log \frac{p}{1 - p} = z \;\Longleftrightarrow\; p = \frac{e^z}{1 + e^z} = \frac{1}{1 + e^{-z}} = \sigma(z)`, say: 'The model says: the logarithm of the odds is a weighted sum. Solve for p.' },
    { tex: t`L = \prod_i p_i^{t_i} (1 - p_i)^{1 - t_i}`, say: 'The chance of seeing exactly these classes, when rows do not influence each other. For each row only one of the two factors differs from 1.' },
    { tex: t`\ell_i = -t_i \log p_i - (1 - t_i) \log(1 - p_i) = \log(1 + e^{z_i}) - t_i z_i`, say: 'Take minus the logarithm, so that a product becomes a sum and large becomes small. Put in p and sort: this form never takes the logarithm of 0.' },
    { tex: t`\sigma'(z) = \frac{e^{-z}}{(1 + e^{-z})^2} = \sigma(z)\,(1 - \sigma(z))`, say: 'The derivative of the bend, by the quotient rule. It is greatest in the middle and goes to 0 on both sides.' },
    { tex: t`\frac{\partial \ell_i}{\partial z_i} = \frac{e^{z_i}}{1 + e^{z_i}} - t_i = p_i - t_i`, say: 'How the loss of one row changes with its sum: the error itself.' },
    { tex: t`\frac{\partial z_i}{\partial w_j} = x_{ij}, \qquad \frac{\partial z_i}{\partial b} = 1`, say: 'The sum is a straight line in each weight.' },
    { tex: t`\frac{\partial J}{\partial w_j} = \frac{1}{n} \sum_i \frac{\partial \ell_i}{\partial z_i} \frac{\partial z_i}{\partial w_j} + \frac{\partial}{\partial w_j} \frac{\lambda}{2} w_j^2 = \frac{1}{n} \sum_i (p_i - t_i) x_{ij} + \lambda w_j`, say: 'The chain rule for each row, then the mean, then the price on weights.' },
    { tex: t`\frac{\partial^2 J}{\partial w_j\, \partial w_k} = \frac{1}{n} \sum_i \frac{\partial p_i}{\partial z_i} \frac{\partial z_i}{\partial w_k}\, x_{ij} + \lambda \delta_{jk} = \frac{1}{n} \sum_i p_i (1 - p_i)\, x_{ij} x_{ik} + \lambda \delta_{jk}`, say: 'Derive once more. Only p depends on the weights.' },
    { tex: t`u^\top H u = \frac{1}{n} \sum_i p_i (1 - p_i)\, (A u)_i^2 + \lambda \sum_{j} u_j^2 \ge 0`, say: 'In every direction u the loss bends upwards. So there is one valley, and any way downhill leads into it. It has a lowest point, unless a border can separate the classes and λ is 0: then it goes down for ever.' },
    { tex: t`J(\theta - s) \approx J - \nabla J^\top s + \tfrac12 s^\top H s, \qquad \frac{\partial}{\partial s} = 0 \;\Longrightarrow\; H s = \nabla J`, say: 'Near θ the loss looks like a parabola. Its lowest point gives Newton\'s step.' },
    { tex: t`A^\top S A\, \theta_{\text{new}} = A^\top S \tilde z, \qquad \tilde z = A\theta - S^{-1}(p - t) \qquad (\lambda = 0)`, say: 'Sorted in another way the same step is a linear regression with weights on the rows. Hence its other name: iteratively reweighted least squares.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} = -\nabla J(\theta), \qquad \ddot\theta + \gamma\, \dot\theta = -\nabla J(\theta), \quad \gamma = \frac{1 - \beta}{\sqrt{\eta}}`,
    say: 'The first equation is the gradient flow, of which gradient descent is Euler\'s method with step η. In general there is no formula for its solution, so the dashed line in the picture is worked out with Runge and Kutta\'s method. With momentum and a rate that stays the same the weights behave like a ball with friction, which is the second equation: one step of the method is one step of length √η in its time. Near the goal, in a direction of curvature h, the ball swings when γ is below 2√h and creeps when it is above. If the classes can be separated by a line and λ is 0, the flow never ends. The weights grow like the logarithm of t, and the border slowly turns to the one with the widest gap, where b counts as one more weight. With centred columns that is nearly the widest gap between the classes, without them it can be far from it.',
    signs: [['t', 'time of the flow'], [t`\gamma`, 'friction'], [t`\beta`, 'momentum'], [t`\eta`, 'learning rate']],
    view: 'flow',
  },
  ways: {
    descent: { say: 'Each round all rows give the exact slope, and the weights take one step of set length.', good: 'Nothing but a slope is needed, and the loss falls smoothly.', bad: 'Slow where the valley is flat, and it depends on the rate. On Breast cancer it takes about 1,200 rounds with the rate 0.5 to come within 1 % of the lowest loss, with 10 about 100.' },
    batch: { say: 'The rows are shuffled and cut into batches. Each batch pushes the weights, and momentum carries them on.', good: 'With the rate 0.5 about 30 rounds are enough on Breast cancer for the same 1 %, since each round makes 15 steps.', bad: 'Rate, batch and momentum have to fit together. Too much of all three overshoots.' },
    newton: { say: 'The second derivatives give the right length for every direction, so there is no rate to choose.', good: 'After 9 rounds it stands still on Breast cancer, with the loss exact to ten digits.', bad: 'Each round builds and solves a system with d² numbers. With thousands of columns that is too much. When the classes can be separated, a round only divides the loss by about 2.7, until the price on weights stops it.' },
  },
  cost: { train: t`O(n\,d\,r)`, predict: 'O(d)', memory: t`O(n\,d)`, say: 'Descent needs n·d steps in each of r rounds. Newton needs n·d² + d³ in each round, but only about ten rounds. When a large file comes in pieces, Newton still adds up all rows before each step, while gradient descent steps with every batch.' },
  good: [
    'When you need a probability and not only a yes or no.',
    'The weights can be read: one unit more in a column multiplies the odds by e to the power of its weight.',
    'Little data and many columns, with λ to hold the weights small.',
  ],
  bad: [
    'Borders that bend. On Two moons it gets 88 % of new rows right, on Four corners 45 %, no better than a coin.',
    'Columns that only matter together. Somebody has to add their product as a new column.',
    'Classes that a border can separate without any error. With λ = 0 the weights then grow for ever and every answer sounds certain. That is why the price here is never 0.',
  ],
  mistakes: [
    'Almost no price on weights. On Breast cancer λ = 0.000001 gives a log loss of 0.51 on new rows, λ = 0.001 gives 0.04.',
    'Descending on raw columns. On Breast cancer the loss then does not fall at all with the same rate, because one column goes up to 4,254.',
    'Taking one half as the border in every case. When one kind of mistake costs more, move the threshold.',
    'Judging by accuracy when one class is rare. Calling everything the common class looks good then.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(1)
X = rng.normal(size=(300, 2))
y = (X @ np.array([2.0, -1.0]) + 0.5 + rng.logistic(size=300) > 0).astype(int)

lam = 0.01
A = np.column_stack([X, np.ones(len(X))])
price = lam * np.diag([1.0, 1.0, 0.0])                  # the fixed number pays nothing
theta = np.zeros(3)
for turn in range(1, 21):
    p = 1 / (1 + np.exp(-A @ theta))
    slope = A.T @ (p - y) / len(y) + price @ theta
    curve = (A * (p * (1 - p))[:, None]).T @ A / len(y) + price
    step = np.linalg.solve(curve, slope)
    theta -= step
    if np.abs(step).max() < 1e-12:
        break
print('rounds:', turn, ' weights and b:', theta.round(4))

p = 1 / (1 + np.exp(-A @ theta))
answer = np.column_stack([1 - p, p])`,
    library: `import numpy as np
from sklearn.linear_model import LogisticRegression

rng = np.random.default_rng(1)
X = rng.normal(size=(300, 2))
y = (X @ np.array([2.0, -1.0]) + 0.5 + rng.logistic(size=300) > 0).astype(int)

lam = 0.01                                              # scikit-learn takes C = 1 / (n lambda)
model = LogisticRegression(C=1 / (len(y) * lam), solver='newton-cholesky', tol=1e-10).fit(X, y)
print('weights and b:', model.coef_.round(4), model.intercept_.round(4))

answer = model.predict_proba(X)`,
    way: 'newton',
    params: { lambda: 0.01, scale: false },
    same: 'exact',
    near: 1e-9,
    gives: 'proba',
  },
  stage: { sets: ['moons', 'penguins', 'breast-cancer', 'xor', 'moons-large'], set: 'moons', way: 'descent', show: [0, 1], views: ['plane', 'surface', 'flow', 'bars', 'values'], params: {}, names: { values: { loss: 'Loss with the price on weights', slope: 'Length of the slope' } } },
  large: { server: 'moons-large', gpu: 'moons-large' },
  related: ['linear-regression', 'softmax-regression', 'perceptron', 'linear-svm', 'neural-network'],
  sources: [
    { title: 'D. R. Cox: The regression analysis of binary sequences (1958)', url: 'https://doi.org/10.1111/j.2517-6161.1958.tb00292.x' },
    { title: 'B. T. Polyak: Some methods of speeding up the convergence of iteration methods (1964)', url: 'https://doi.org/10.1016/0041-5553(64)90137-5' },
    { title: 'D. Soudry and others: The implicit bias of gradient descent on separable data (2018)', url: 'https://arxiv.org/abs/1710.10345' },
    { title: 'scikit-learn: Logistic regression', url: 'https://scikit-learn.org/stable/modules/linear_model.html#logistic-regression' },
  ],
};
