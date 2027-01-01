const t = String.raw;

export default {
  slug: 'softmax-regression',
  title: 'Softmax regression',
  also: ['Multinomial logistic regression', 'Maximum entropy classifier'],
  family: 'linear',
  level: 2,
  about: 'Sorts rows into three or more classes, and says how likely each class is.',
  idea: [
    'You know four measurements of a penguin and want to know which of three species it is. Softmax regression gives every species its own weights and adds up one score for each.',
    'Scores can be any numbers, so the softmax turns them into shares: all are above 0, and together they make 1. The species with the greatest share is the answer, and the share says how sure the model is.',
    'To learn, it looks at the share that the true class of each row got. All weights are moved so that these shares grow. What one class gains, the others lose together, because the sum stays 1.',
    'With two classes it gives the same answers as logistic regression. It is also the last layer of almost every neural network that sorts things.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All weights are 0. Every class has the same score, so every class gets the same share.', eq: ['objective'] },
    { id: 'scores', title: 'Add up the scores', say: 'One row is watched closely. Each class multiplies the columns with its own weights and adds its fixed number.', eq: ['score'] },
    { id: 'share', title: 'Turn scores into shares', say: 'Each score goes into the exponential function, and the results are divided by their sum. One point more in the score multiplies a class by 2.72 against the others.', eq: ['softmax', 'jacobian'] },
    { id: 'miss', title: 'Compare with the truth', say: 'The true class should have the share 1, all others 0. What is missing or too much is at the same time the slope of the loss for each score.', eq: ['miss'] },
    { id: 'slope', title: 'Measure the slope', say: 'The misses of the rows, each times the value of a column, give the partial derivative for every weight. When a file comes in pieces, each small batch gives a slope and a step at once, whichever way is chosen.', eq: ['slope'] },
    { id: 'step', title: 'Step downhill', say: 'The weights of all classes move against their slopes at the same time. With batches there are many such steps in one round.', eq: ['step', 'momentum'], ways: ['descent', 'batch'] },
    { id: 'jump', title: 'Jump with the curvature', say: 'All second derivatives form a table of k·(d+1) rows. Solving it gives the lowest point of the bowl that fits best at this place. If the loss does not fall, the jump is halved.', eq: ['newton', 'hessian'], ways: ['newton'] },
    { id: 'guess', title: 'Step with a guessed curvature', say: 'How did the slope change over the last steps? From up to ten such pairs the direction is corrected, without any table.', eq: ['lbfgs'], ways: ['lbfgs'] },
    { id: 'done', title: 'Arrived', say: 'The slope is 0 or the rounds are used up. The weights are kept with the mean and the spread of each column.', eq: ['objective'] },
  ],
  math: [
    { id: 'score', title: 'The scores', tex: t`z_{ik} = b_k + \sum_{j=1}^{d} w_{kj}\, x_{ij}`, say: 'A weighted sum for every class. Each class has its own weights and its own fixed number.', signs: [['z_{ik}', 'score of class k for row i'], ['w_{kj}', 'weight of column j for class k'], ['b_k', 'fixed number of class k'], ['x_{ij}', 'value of column j in row i, brought to one scale'], ['d', 'number of columns']] },
    { id: 'softmax', title: 'The softmax', tex: t`p_{ik} = \frac{e^{z_{ik}}}{\sum_{c=1}^{K} e^{z_{ic}}}`, say: 'Only differences between scores count. The same number added to all of them changes nothing, and the code uses this: it takes off the greatest score first, so the exponential cannot overflow.', signs: [['p_{ik}', 'share of class k for row i'], ['K', 'number of classes']] },
    { id: 'objective', title: 'What is made small', tex: t`J(W) = -\frac{1}{n} \sum_{i=1}^{n} \log p_{i, y_i} + \frac{\lambda}{2} \sum_{k,j} w_{kj}^2`, say: 'The log loss looks only at the share of the true class. A share of 1 costs nothing, a share near 0 costs very much. The second part keeps the weights from growing without end.', signs: [['y_i', 'true class of row i'], ['n', 'number of rows'], [t`\lambda`, 'price on large weights, the fixed numbers are free']] },
    { id: 'jacobian', title: 'How shares react to scores', tex: t`\frac{\partial p_a}{\partial z_b} = p_a\, (\delta_{ab} - p_b), \qquad \frac{\partial p}{\partial z} = \operatorname{diag}(p) - p\,p^\top`, say: 'A table with one row and one column for each class. On the diagonal a share grows with its own score, everywhere else it shrinks. Every row adds up to 0.', signs: [[t`\delta_{ab}`, '1 if a and b are the same class, else 0'], [t`\operatorname{diag}(p)`, 'the shares on the diagonal of a table of zeros']] },
    { id: 'miss', title: 'The miss', tex: t`\frac{\partial \ell_i}{\partial z_{ik}} = p_{ik} - t_{ik}, \qquad \ell_i = -\log p_{i,y_i}`, say: 'Share minus truth, and nothing else is left of the exponentials and the logarithm.', signs: [[t`\ell_i`, 'loss of row i'], ['t_{ik}', '1 for the true class, 0 for the others']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`\frac{\partial J}{\partial w_{kj}} = \frac{1}{n} \sum_{i=1}^{n} (p_{ik} - t_{ik})\, x_{ij} + \lambda w_{kj}, \qquad \frac{\partial J}{\partial b_k} = \frac{1}{n} \sum_{i=1}^{n} (p_{ik} - t_{ik})`, say: 'The mean of miss times column. The second formula says more: at the end each class is given out as often, on average, as it occurs.', signs: [[t`\partial J / \partial w_{kj}`, 'how fast the loss changes with this weight']] },
    { id: 'step', title: 'The step', tex: t`W \leftarrow W - \eta\, \nabla J(W)`, say: 'The loss falls for certain while η is below 2 divided by the greatest curvature. On the set Penguins that limit is at about 1.46, and steps up to 10 went well too.', signs: [[t`\eta`, 'learning rate'], ['W', 'all weights and fixed numbers']] },
    { id: 'momentum', title: 'The step with a few rows', tex: t`v \leftarrow \beta v + \nabla J_B(W), \qquad W \leftarrow W - \eta_t\, v`, say: 'The slope of one batch is rough. The memory v smooths it, and the learning rate falls along a cosine so that the end is calm.', signs: [['B', 'rows of this batch'], ['v', 'memory of the last steps'], [t`\beta`, 'how much of it is kept'], [t`\eta_t`, 'learning rate at step t']] },
    { id: 'hessian', title: 'The second derivatives', tex: t`H_{ab} = \frac{1}{n} \sum_{i=1}^{n} p_{ia} (\delta_{ab} - p_{ib})\, \tilde x_i \tilde x_i^\top + \lambda\, \delta_{ab} D`, say: 'One block for every pair of classes. Inside it stands the same table as for shares and scores, once for each row.', signs: [['H_{ab}', 'block for the weights of the classes a and b'], [t`\tilde x_i`, 'row i with a 1 at the end'], ['D', 'ones on the diagonal, 0 for the fixed number']] },
    { id: 'newton', title: 'Newton\'s step', tex: t`W \leftarrow W - s\, \Big( H + \frac{\tau}{K}\, \mathbf 1 \mathbf 1^\top \otimes I \Big)^{-1} \nabla J(W)`, say: 'The same vector added to the weights of all classes changes no share, so without a price H is flat in that direction. The extra part closes the gap. It does not change the step as long as the weights of all classes add up to 0, and from a start at 0 they always do.', signs: [['s', '1, or a half, a quarter … until the loss falls'], [t`\tau`, 'any number above 0, here the mean of the diagonal'], [t`\mathbf 1 \mathbf 1^\top \otimes I`, 'joins equal columns of all classes']] },
    { id: 'lbfgs', title: 'L-BFGS', tex: t`C_{+} = \Big( I - \frac{s y^\top}{y^\top s} \Big)\, C\, \Big( I - \frac{y s^\top}{y^\top s} \Big) + \frac{s s^\top}{y^\top s}, \qquad W \leftarrow W - \alpha\, C\, \nabla J`, say: 'C stands for the inverse of H. Only the last ten pairs are kept and multiplied in one after the other, so C is never written down.', signs: [['s', 'last step of the weights'], ['y', 'change of the slope over that step'], [t`\alpha`, 'step length from a short search along the line']] },
  ],
  derive: [
    { tex: t`p_a = \frac{e^{z_a}}{S}, \qquad S = \sum_{c} e^{z_c}, \qquad \frac{\partial S}{\partial z_b} = e^{z_b}`, say: 'One row, all scores free. Give the sum below the line a name. Each score occurs in it exactly once.' },
    { tex: t`a = b: \quad \frac{\partial p_a}{\partial z_a} = \frac{e^{z_a} S - e^{z_a} e^{z_a}}{S^2} = \frac{e^{z_a}}{S} \Big( 1 - \frac{e^{z_a}}{S} \Big) = p_a (1 - p_a)`, say: 'The quotient rule for a share and its own score. The score is above and below the line.' },
    { tex: t`a \ne b: \quad \frac{\partial p_a}{\partial z_b} = \frac{0 \cdot S - e^{z_a} e^{z_b}}{S^2} = -p_a\, p_b`, say: 'For the score of another class the part above the line does not change.' },
    { tex: t`\frac{\partial p_a}{\partial z_b} = p_a (\delta_{ab} - p_b) \;\Longleftrightarrow\; \frac{\partial p}{\partial z} = \operatorname{diag}(p) - p\, p^\top`, say: 'Both cases in one line. The table is symmetric.' },
    { tex: t`\frac{\partial \ell}{\partial z_b} = -\sum_a \frac{t_a}{p_a}\, \frac{\partial p_a}{\partial z_b} = -\sum_a t_a (\delta_{ab} - p_b) = p_b - t_b`, say: 'The loss of the row is minus the sum of t times log p. With the chain rule the shares cancel, and the sum of all t is 1.' },
    { tex: t`\frac{\partial z_b}{\partial w_{bj}} = x_j, \quad \frac{\partial z_b}{\partial b_b} = 1 \;\Longrightarrow\; \frac{\partial \ell}{\partial w_{bj}} = (p_b - t_b)\, x_j`, say: 'A weight acts only through the score of its own class.' },
    { tex: t`\nabla J(W) = \frac{1}{n} (P - T)^\top \tilde X + \lambda W D`, say: 'The mean over all rows, in one line. P holds the shares and T the truth, each with a row for every row of the data.' },
    { tex: t`\frac{\partial^2 \ell}{\partial w_{aj}\, \partial w_{bl}} = \frac{\partial p_a}{\partial z_b}\, x_j x_l = p_a (\delta_{ab} - p_b)\, x_j x_l`, say: 'Once more the chain rule on p − t, in which only p depends on the scores. So the table of the softmax comes back in the second derivatives.' },
    { tex: t`v^\top \big( \operatorname{diag}(p) - p p^\top \big) v = \sum_a p_a v_a^2 - \Big( \sum_a p_a v_a \Big)^2 \ge 0`, say: 'For any v this is a variance, so it is never negative. The loss has one valley and no false bottom.' },
    { tex: t`\sum_b \Big| \frac{\partial p_a}{\partial z_b} \Big| = 2 p_a (1 - p_a) \le \frac{1}{2} \;\Longrightarrow\; L \le \frac{1}{2}\, \lambda_{\max} \Big( \frac{1}{n} \tilde X^\top \tilde X \Big) + \lambda`, say: 'No eigenvalue is greater than the largest sum of sizes in a row. This bounds the curvature everywhere, and with it the safe learning rate.' },
    { tex: t`K = 2: \quad p_2 = \frac{e^{z_2}}{e^{z_1} + e^{z_2}} = \frac{1}{1 + e^{-(z_2 - z_1)}}`, say: 'With two classes only the difference of the scores is left: logistic regression. Here two rows of weights share the work, so λ counts half as much as there.' },
  ],
  flow: {
    tex: t`\frac{dW}{dt} = -\nabla J(W), \qquad \frac{dz}{dt} = (t_i - p)\, \lVert \tilde x_i \rVert^2, \qquad \frac{dp_a}{dt} = p_a \Big( \dot z_a - \sum_c p_c\, \dot z_c \Big)`,
    say: 'Gradient descent with very short steps follows the first equation. For a single row without λ it can be written for the scores and then for the shares: a share grows when its score rises faster than the mean of all scores, weighted by the shares. Biologists know this form as the replicator equation, where kinds of animals compete for a fixed total. There is no formula for the solution, so the dashed line in the picture is computed with the method of Runge and Kutta. If the classes can be separated and λ is 0, the flow never comes to rest: the weights grow on, ever more slowly, and the border slowly turns to the one with the widest margin. The fixed numbers b count as weights in that, so it need not be the widest gap between the classes themselves.',
    signs: [['t', 'time of the flow, learning rate times number of steps'], [t`\dot z_a`, 'speed of the score of class a'], ['t_i', 'truth of row i, 1 for its class and 0 for the others'], [t`\lVert \tilde x_i \rVert^2`, 'squared length of row i with its 1']],
    view: 'flow',
  },
  ways: {
    descent: { say: 'Every step uses the exact slope over all rows. On Penguins the loss is 0.0597 after 200 rounds and 0.0501 after 1,000, and the lowest possible is 0.0498.', good: 'The simplest way, and safe below the limit for the learning rate.', bad: 'The last bit of the way takes very long, because some directions are nearly flat.' },
    batch: { say: 'The rows are shuffled and cut into batches, and each batch moves the weights. On 100,000 rows of the set Ten groups in eight columns five rounds came within 0.0001 of the lowest loss.', good: 'By far the least work on large tables: five looks at all rows instead of hundreds.', bad: 'It ends near the lowest point, not exactly on it, and has the most settings.' },
    newton: { say: 'It uses all second derivatives and needs 9 rounds on Penguins where descent needs thousands. Up to 420 weights the table is written out, above that only its products with a vector are computed.', good: 'Exact to the last digits in about ten rounds, with no learning rate.', bad: 'The table has k²·(d+1)² numbers. Many classes and columns make each round expensive. It needs all rows at once, so for a file in pieces batches with momentum take its place.' },
    lbfgs: { say: 'It learns the curvature from its own steps. Penguins took 29 rounds, the digits with their 650 weights about 155.', good: 'Nearly as exact as Newton at the price of plain descent for each round. scikit-learn uses it by default.', bad: 'It needs all rows in each round. When a file arrives in pieces, batches with momentum do the work in its place.' },
  },
  cost: { train: 'O(nKd)', predict: 'O(Kd)', memory: 'O(Kd)', say: 'n rows, K classes and d columns, for each round of descent, batches or L-BFGS. A round of Newton takes n·K²·d² steps and then solves a system with K·(d+1) unknowns.' },
  good: [
    'The shares can be used as probabilities. They fit the held-out rows better than separate models for each class: on Digits the log loss is about 0.10 in place of 0.15, the mean of five splits.',
    'There is one lowest point, and every way leads there.',
    'The weights can be read. On Digits the class 0 has its lowest weights in the middle of the picture, where a 0 is empty.',
    'Small and quick to ask: one product of a small table with the row.',
  ],
  bad: [
    'Borders between classes are always straight. On the set Two moons it cannot follow the bend.',
    'It must choose among the classes it knows. A row that fits none still gets shares that make 1.',
    'With many rare classes most of the weights are learned from very few rows.',
  ],
  mistakes: [
    'Computing e to the power of large scores. Take off the greatest score first, or the computer runs into infinity.',
    'Putting the softmax in twice: many libraries expect plain scores in their loss function.',
    'Reading the weights of one class alone. Only differences between classes have a meaning.',
    'Leaving λ at 0 when the classes can be separated. With λ at 0.000001 the weights of Penguins were 6 times as long as with 0.001.',
    'Using it when a row can belong to several classes at once. Then each class needs its own yes or no.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
centres = np.array([[0.0, 0.0], [2.5, 0.5], [0.5, 2.5]])
y = rng.integers(0, 3, size=240)
X = centres[y] + rng.normal(size=(240, 2))

def softmax(z):
    e = np.exp(z - z.max(axis=1, keepdims=True))    # the greatest score is taken off first
    return e / e.sum(axis=1, keepdims=True)

Z = (X - X.mean(axis=0)) / X.std(axis=0)
A = np.column_stack([Z, np.ones(len(Z))])
T = np.eye(3)[y]                                    # 1 for the true class, 0 for the others
W, rate, hold = np.zeros((3, 3)), 1.0, 0.01         # columns and a one, by classes

for step in range(4001):
    P = softmax(A @ W)
    price = hold * W
    price[-1] = 0                                   # the fixed numbers are free
    W -= rate * (A.T @ (P - T) / len(A) + price)
    if step % 1000 == 0:
        print(step, 'log loss', -np.log(P[np.arange(len(y)), y]).mean().round(5))

# how the shares of the first row react to its scores
p = P[0]
print((np.diag(p) - np.outer(p, p)).round(3))

answer = softmax(A @ W)`,
    library: `import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
centres = np.array([[0.0, 0.0], [2.5, 0.5], [0.5, 2.5]])
y = rng.integers(0, 3, size=240)
X = centres[y] + rng.normal(size=(240, 2))

# C is 1 / (rows * lambda)
model = make_pipeline(StandardScaler(), LogisticRegression(C=1 / (len(X) * 0.01), tol=1e-10, max_iter=10000))
model.fit(X, y)
print('right on these rows:', round(model.score(X, y), 3))

answer = model.predict_proba(X)`,
    way: 'newton', params: { lambda: 0.01 }, same: 'exact', near: 1e-6, gives: 'proba',
  },
  stage: { sets: ['penguins', 'blobs', 'iris', 'wine', 'moons', 'digits'], set: 'penguins', way: 'descent', show: [0, 1], views: ['plane', 'bars', 'matrix:jacobian', 'matrix:weights', 'pictures:weights', 'surface', 'flow', 'values'], params: {} },
  large: { server: 'mixture-large', gpu: null },
  related: ['logistic-regression', 'linear-discriminant-analysis', 'perceptron', 'newton-and-lbfgs', 'loss-functions', 'neural-network'],
  sources: [
    { title: 'scikit-learn: Logistic regression, the multinomial case and its solvers', url: 'https://scikit-learn.org/stable/modules/linear_model.html#multinomial-case' },
    { title: 'D. Böhning: Multinomial logistic regression algorithm (1992), with the bound on the curvature', url: 'https://doi.org/10.1007/BF00048682' },
    { title: 'D. Liu, J. Nocedal: On the limited memory BFGS method for large scale optimization (1989)', url: 'https://doi.org/10.1007/BF01589116' },
    { title: 'D. Soudry and others: The implicit bias of gradient descent on separable data (2017)', url: 'https://arxiv.org/abs/1710.10345' },
  ],
};
