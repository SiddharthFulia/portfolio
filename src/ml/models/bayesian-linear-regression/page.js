const t = String.raw;

export default {
  slug: 'bayesian-linear-regression',
  title: 'Bayesian linear regression',
  also: ['Bayesian ridge regression', 'Evidence approximation'],
  family: 'chance',
  level: 2,
  about: 'Keeps a belief about all lines instead of one best line, so every prediction says how unsure it is.',
  idea: [
    'Ordinary regression gives you one line and says nothing about how far it may be off. This model starts with a belief about all possible lines, before it has seen any row: flat ones are a little more likely than steep ones. That is the prior.',
    'Each row then makes the lines that miss it less likely. After a few rows only a narrow bundle is left. That is the posterior. To predict, the whole bundle is asked, and the answer is a value with a band around it: narrow where there were many rows, wide where there were none.',
    'Two numbers rule everything: α says how flat the lines are believed to be, β how close to the line the rows lie. You can choose them, or let the rows decide: take the pair under which these rows would have been least surprising. This is called the greatest evidence.',
  ],
  phases: [
    { id: 'start', title: 'The belief before', say: 'No weight is known, only how large weights are believed to be. The thin lines are drawn from this belief, and they go everywhere.', eq: ['prior', 'model', 'evidence', 'posterior'] },
    { id: 'row', title: 'One more row', say: 'First the model says what it expects for this row, with its doubt. Then it sees the true value. The mean line moves towards it, and the doubt shrinks.', eq: ['update', 'posterior'], ways: ['rows'] },
    { id: 'belief', title: 'Who decides the weights', say: 'With the precisions of this moment the best weights and their covariance are worked out. γ counts how many weights are fixed by the rows and not by the prior.', eq: ['gamma', 'posterior'], ways: ['evidence', 'em'] },
    { id: 'precision', title: 'New precisions', say: 'From the size of the weights follows a new α, from the errors that are left a new β. The point moves towards the top of the evidence.', eq: ['fixed', 'em', 'slopes'], ways: ['evidence', 'em'] },
    { id: 'band', title: 'Ask for a prediction', say: 'The doubt has two parts. Noise is the same everywhere and never goes away. Doubt about the line is small among the rows and grows with the distance from them.', eq: ['predictive'] },
    { id: 'done', title: 'Done', say: 'What is kept is one list of mean weights, one table with their doubt, and the two precisions. The rows are no longer needed.', eq: ['evidence'] },
  ],
  math: [
    { id: 'model', title: 'The model', tex: t`\begin{gathered} y = \varphi(x)^\top w + \varepsilon, \qquad \varepsilon \sim \mathcal N(0, \beta^{-1}), \\[4pt] \varphi(x) = (1, z_1, \dots, z_d)^\top \end{gathered}`, say: 'z are the columns brought to mean 0 and deviation 1, and y is brought to the same scale. Means and deviations are taken from all rows before the first step. With more than one power, φ also holds z², z³ and so on. The line becomes a curve, yet everything below stays the same, because the weights still only add up. In this scale β = 4 means noise of half the spread of y.', signs: [['w', 'weights, the first one is the fixed number'], [t`\varphi(x)`, 'the columns of a row, with a one in front'], [t`\varepsilon`, 'noise'], [t`\beta`, 'precision of the noise: 1 divided by its variance']] },
    { id: 'prior', title: 'The belief before', tex: t`p(w) = \mathcal N(w \mid 0,\, \alpha^{-1} I)`, say: 'A round bell around zero. A large α says that weights are small.', signs: [[t`\alpha`, 'precision of the prior: 1 divided by the variance of a weight'], ['I', 'identity: no weight is favoured and none depends on another']] },
    { id: 'posterior', title: 'The belief after', tex: t`\begin{gathered} p(w \mid y) = \mathcal N(w \mid m, S), \\[4pt] S^{-1} = \alpha I + \beta\, \Phi^\top \Phi, \qquad m = \beta\, S\, \Phi^\top y \end{gathered}`, say: 'A bell again, in another place and narrower. The mean weights are those of ridge regression with the penalty α/β. New is S, which says how sure they are.', signs: [['m', 'mean weights, also the most likely ones'], ['S', 'covariance of the weights: their doubt'], [t`\Phi`, 'table with one row φ for each row of the data'], ['y', 'the true values']] },
    { id: 'update', title: 'One row at a time', tex: t`\begin{gathered} m \leftarrow m + \frac{\beta\, S\varphi}{1 + \beta\, \varphi^\top S \varphi} \left( y - m^\top \varphi \right), \\[10pt] S \leftarrow S - \frac{\beta\, S \varphi \varphi^\top S}{1 + \beta\, \varphi^\top S \varphi} \end{gathered}`, say: 'The belief after one row is the prior for the next. The bracket is the surprise. In front of it stands how much this row may still change: much at first, little later. This is the Kalman filter for something that does not move. The run shows what was expected and what came in the units of y.', signs: [[t`m^\top \varphi`, 'what was expected for this row'], ['y', 'what it really was'], [t`\varphi`, 'the columns of this row']] },
    { id: 'predictive', title: 'The prediction with its band', tex: t`p(y_* \mid x_*) = \mathcal N\!\left( m^\top \varphi,\; \frac{1}{\beta} + \varphi^\top S \varphi \right)`, say: 'The band in the picture is 1.96 deviations wide on each side. If the model is right, about 95 % of new rows lie in it. The run shows both variances in squared units of y.', signs: [[t`1/\beta`, 'variance of the noise'], [t`\beta`, 'precision of the noise'], [t`\varphi^\top S \varphi`, 'variance from not knowing the line']] },
    { id: 'evidence', title: 'The evidence', tex: t`\begin{gathered} \log p(y \mid \alpha, \beta) = \frac{D}{2} \log \alpha + \frac{n}{2} \log \frac{\beta}{2\pi} \\[10pt] {} - \frac{\beta}{2} \lVert y - \Phi m \rVert^2 - \frac{\alpha}{2} m^\top m - \frac{1}{2} \log \lvert \alpha I + \beta\, \Phi^\top \Phi \rvert \end{gathered}`, say: 'How likely these values are when all lines count, each as much as it was believed in. The errors ask for a model that can bend, the last term charges for everything else it could have been. The run shows minus this number for each row, in the units of y.', signs: [[t`\alpha`, 'precision of the prior'], [t`\beta`, 'precision of the noise'], ['D', 'number of weights'], ['n', 'number of rows']] },
    { id: 'gamma', title: 'Weights decided by the rows', tex: t`\gamma = \sum_{k=1}^{D} \frac{\beta \lambda_k}{\alpha + \beta \lambda_k}`, say: 'Along each direction the rows pull with βλ and the prior with α. A share near 1 means that the rows decide, near 0 that the prior does.', signs: [[t`\gamma`, 'number of weights that the rows decide'], [t`\lambda_k`, 'eigenvalues of ΦᵀΦ'], [t`\alpha`, 'pull of the prior'], [t`\beta`, 'precision of the noise']] },
    { id: 'slopes', title: 'The partial derivatives', tex: t`\begin{gathered} \frac{\partial \log p(y)}{\partial \log \alpha} = \frac{1}{2} \left( \gamma - \alpha\, m^\top m \right), \\[10pt] \frac{\partial \log p(y)}{\partial \log \beta} = \frac{1}{2} \left( n - \gamma - \beta\, \lVert y - \Phi m \rVert^2 \right) \end{gathered}`, say: 'At the top both are zero: the weights are just as large as the prior says, and the errors just as large as the noise.', signs: [[t`\partial \log p(y)`, 'change of the log evidence']] },
    { id: 'fixed', title: 'The quick rule', tex: t`\alpha \leftarrow \frac{\gamma}{m^\top m}, \qquad \beta \leftarrow \frac{n - \gamma}{\lVert y - \Phi m \rVert^2}`, say: 'Set both derivatives to zero and solve as if γ and m stood still. They do not, so it is repeated until nothing moves.', signs: [[t`\alpha`, 'precision of the prior'], [t`\beta`, 'precision of the noise']] },
    { id: 'em', title: 'The careful rule', tex: t`\alpha \leftarrow \frac{D}{m^\top m + \operatorname{tr} S}, \qquad \beta \leftarrow \frac{n}{\lVert y - \Phi m \rVert^2 + \gamma / \beta}`, say: 'Expectation and maximisation: take the expected squares over the whole belief, then the best precisions for them. The evidence cannot fall in any round.', signs: [[t`\alpha`, 'precision of the prior'], [t`\beta`, 'precision of the noise'], [t`\operatorname{tr} S`, 'sum of the variances of all weights']] },
  ],
  derive: [
    { tex: t`\begin{gathered} p(w, y) = p(y \mid w)\, p(w) = p(w \mid y)\, p(y) \\[4pt] \Longrightarrow\; p(w \mid y) = \frac{p(y \mid w)\, p(w)}{\int p(y \mid w)\, p(w)\, dw} \end{gathered}`, say: 'The rule of Bayes, here for weights. What stands below does not contain w. It is the evidence.' },
    { tex: t`-\log p(w \mid y) = \frac{\beta}{2} \lVert y - \Phi w \rVert^2 + \frac{\alpha}{2} \lVert w \rVert^2 + \text{const}`, say: 'The bell curves of noise and prior give two squares. This is the error of ridge regression, seen as a belief.' },
    { tex: t`\begin{gathered} \nabla_w = -\beta\, \Phi^\top (y - \Phi w) + \alpha w = 0 \\[4pt] \Longrightarrow\; (\alpha I + \beta\, \Phi^\top \Phi)\, m = \beta\, \Phi^\top y \end{gathered}`, say: 'All partial derivatives set to zero. No descent is needed, one system of equations gives m.' },
    { tex: t`\begin{gathered} -\log p(w \mid y) = \frac{1}{2} (w - m)^\top S^{-1} (w - m) + \text{const}, \\[4pt] S^{-1} = \nabla_w^2 = \alpha I + \beta\, \Phi^\top \Phi \end{gathered}`, say: 'A square in w is fixed by its lowest point and its second derivatives. So the belief is exactly a bell, with centre m and covariance S.' },
    { tex: t`\begin{gathered} S_{\text{new}}^{-1} = S^{-1} + \beta\, \varphi \varphi^\top \\[4pt] \Longrightarrow\; S_{\text{new}} = S - \frac{\beta\, S \varphi \varphi^\top S}{1 + \beta\, \varphi^\top S \varphi} \end{gathered}`, say: 'One more row adds one term. The formula of Sherman and Morrison turns this into a small correction of S. Multiply both sides to check it.' },
    { tex: t`\begin{gathered} y_* = \varphi^\top w + \varepsilon \\[4pt] \Longrightarrow\; \mathbb E[y_*] = \varphi^\top m, \qquad \operatorname{Var}[y_*] = \varphi^\top S \varphi + \beta^{-1} \end{gathered}`, say: 'Weights and noise are independent bells, so their sum is a bell, and the variances add up.' },
    { tex: t`\begin{gathered} p(y) = \left( \frac{\beta}{2\pi} \right)^{n/2} \left( \frac{\alpha}{2\pi} \right)^{D/2} e^{-E(m)} \\[10pt] {} \times \int e^{-\frac{1}{2} (w - m)^\top S^{-1} (w - m)}\, dw, \\[4pt] \int \dots = (2\pi)^{D/2}\, \lvert S \rvert^{1/2} \end{gathered}`, say: 'E(m) is half β times the squared error plus half α times the squared length of m. The integral over a bell is known. The logarithm of all this is the evidence above.' },
    { tex: t`\begin{gathered} \frac{\partial \log p(y)}{\partial \alpha} = \frac{D}{2\alpha} - \frac{1}{2} m^\top m - \frac{1}{2} \operatorname{tr} S, \\[10pt] D - \alpha \operatorname{tr} S = \sum_k \left( 1 - \frac{\alpha}{\alpha + \beta \lambda_k} \right) = \gamma \end{gathered}`, say: 'm depends on α too, but E is lowest at m, so this part of the chain rule is zero. The derivative of log |A| is the trace of the inverse. Multiplied by α this is the slope for log α.' },
    { tex: t`\begin{gathered} \frac{\partial \log p(y)}{\partial \beta} = \frac{n}{2\beta} - \frac{1}{2} \lVert y - \Phi m \rVert^2 - \frac{1}{2} \operatorname{tr}(\Phi^\top \Phi\, S), \\[4pt] \beta \operatorname{tr}(\Phi^\top \Phi\, S) = \gamma \end{gathered}`, say: 'The same for β. Both set to zero give the quick rule.' },
    { tex: t`\log p(y) = \sum_{m=1}^{n} \log p(y_m \mid y_1, \dots, y_{m-1})`, say: 'The evidence can also be collected on the way: it is the sum of how well each row was foretold from the rows before it. So it tests predictions without holding rows back.' },
  ],
  flow: {
    tex: t`\begin{gathered} \frac{dS}{dt} = -\beta\, S \varphi \varphi^\top S, \quad \frac{dm}{dt} = \beta\, S \varphi\, (y - \varphi^\top m), \\[10pt] \frac{d \log \alpha}{ds} = \frac{\gamma - \alpha\, m^\top m}{2}, \quad \frac{d \log \beta}{ds} = \frac{n - \gamma - \beta \lVert y - \Phi m \rVert^2}{2} \end{gathered}`,
    say: 'There are two flows. The first line is the belief while rows stream in: the Riccati equation of Kalman and Bucy for a state that stands still. Let one row flow in for one unit of time. The inverse of S then grows in a straight line by β·φφᵀ, and the end of this flow is exactly the update for one row. So the way row by row makes no error of steps, however large they are. The second line walks uphill on the evidence. It is drawn as the dashed path in the picture of α and β. Neither rule follows it: they jump to where the slope would be zero if γ and m stood still. On the set Flats the quick rule arrives after 10 rounds and the careful one after 23, at the same top.',
    signs: [['t', 'time of the first flow, one unit for each row'], ['s', 'time of the second flow'], ['S', 'covariance of the weights'], ['m', 'mean weights'], [t`\varphi, y`, 'the row that flows in']],
    view: 'flow',
  },
  ways: {
    rows: { say: 'You set α and β, and the belief is complete after every row. The run adds each row to two small tables of sums and solves. The update formula gives the same: on Flats the two differ by 2 parts in 10¹⁵.', good: 'Shows how knowledge grows, and new rows can come at any time.', bad: 'The band is only as good as your β. On the set Line, β = 16 in place of 4 leaves 73 % of new rows inside the band that promises 95 %.' },
    evidence: { say: 'MacKay\'s rule of 1992. Both precisions come from the rows, no rows are held back, and no grid is searched. In the run on Flats it finds α = 24.2 and β = 5.38, and the log evidence rises from −318.7 to −305.4.', good: 'Few rounds. On 1,000 sets like Flats the error on new rows is 132, least squares has 138.', bad: 'It comes without the promise of the careful rule that no round goes down, though in a million rounds on random tables none did. And not every table has a top: if y follows no column, α mostly runs to its limit, and if all rows lie exactly on a line, β does.' },
    em: { say: 'Each round takes the expected squares over the whole belief and then the best α and β for them.', good: 'The evidence never falls, whatever the start.', bad: 'Slower: from a start at α = 10,000 it needs 45 rounds on Flats, the quick rule 13.' },
  },
  cost: { train: t`O(nD^2 + D^3)`, predict: t`O(D^2)`, memory: t`O(D^2)`, say: 'One pass collects two small tables of sums, then the eigenvectors of one of them make every further round cost only D steps. With 200,000 rows and 10 columns it took 0.08 seconds here. The mean alone costs D steps for a row, the band D².' },
  good: [
    'Each prediction comes with an honest band, if the shape of the model is right. On 1,000 sets like Line, 94 to 95 % of new rows lay in the band for 95 %.',
    'The strength of the penalty comes from the rows themselves, without trying values on held-out rows.',
    'Can choose between models. On the set Curve the evidence is greatest for six powers, and so it is with the error on new rows: 0.36, against 1.40 for a line.',
    'With many columns and few rows it stays calm, because the prior holds the weights back. Learned from 16 flats with 12 columns it is 160 off on new ones, least squares 291 (means of 600 sets).',
  ],
  bad: [
    'The band knows nothing of a wrong shape. A curve with six powers on the set Curve says 409 at x = 15, with a deviation of 85. The truth is 5.75.',
    'One noise for all rows. On the set Line with widening noise all new rows on the left lie inside the band, and only 82 % on the right.',
    'Outliers pull the line and widen the band for everyone, since a bell hardly allows them.',
    'With very few rows α and β are uncertain themselves, and the band is too narrow: learned from five rows of Line, only 82 % of the others were inside. The line itself was a little worse than that of least squares, 1.36 against 1.26 off.',
  ],
  mistakes: [
    'Reading the band of the line as the band for new rows. The line may be known well while single rows still scatter by the noise.',
    'Giving columns of different size to one α. The prior would then hold back some and not others. Here all columns are brought to one scale first.',
    'Punishing the height of the line by accident. Here y has mean 0 before the prior is applied, so the fixed number loses nothing.',
    'Comparing the evidence of models on different rows, or with y in different units. Only the same values can be compared.',
    'Trusting the band far away from the data, or for rows that come from another source.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(60, 2))
y = 2 + X @ np.array([0.7, -0.3]) + rng.normal(size=60)

# One scale for everything, and a one in front
Z = (X - X.mean(axis=0)) / X.std(axis=0)
t = (y - y.mean()) / y.std()
F = np.column_stack([np.ones(len(Z)), Z])
n, D = F.shape

# Greatest evidence: new precisions until nothing moves
lam, alpha, beta = np.linalg.eigvalsh(F.T @ F), 1.0, 4.0
for _ in range(200):
    S = np.linalg.inv(alpha * np.eye(D) + beta * F.T @ F)
    m = beta * S @ F.T @ t
    gamma = np.sum(beta * lam / (alpha + beta * lam))
    alpha, beta = gamma / (m @ m), (n - gamma) / np.sum((t - F @ m) ** 2)
print('alpha', alpha.round(4), 'beta', beta.round(4), 'weights decided by the rows', gamma.round(3))

# Row by row with these precisions: the same belief
m, S = np.zeros(D), np.eye(D) / alpha
for row, value in zip(F, t):
    gain = beta * S @ row / (1 + beta * row @ S @ row)
    m, S = m + gain * (value - m @ row), S - np.outer(gain, row @ S)

band = 1.96 * y.std() * np.sqrt(1 / beta + np.sum(F @ S * F, axis=1))
answer = y.mean() + y.std() * F @ m
print('inside the band:', np.mean(np.abs(y - answer) <= band).round(3))`,
    library: `import numpy as np
from sklearn.linear_model import BayesianRidge

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(60, 2))
y = 2 + X @ np.array([0.7, -0.3]) + rng.normal(size=60)

Z = (X - X.mean(axis=0)) / X.std(axis=0)
F = np.column_stack([np.ones(len(Z)), Z])
t = (y - y.mean()) / y.std()

# Careful with the names: scikit-learn calls the noise alpha_ and the prior lambda_
model = BayesianRidge(max_iter=5000, tol=1e-14, alpha_1=0, alpha_2=0, lambda_1=0, lambda_2=0, fit_intercept=False).fit(F, t)
print('alpha', model.lambda_.round(4), 'beta', model.alpha_.round(4))

mean, sd = model.predict(F, return_std=True)
answer = y.mean() + y.std() * mean
print('inside the band:', np.mean(np.abs(y - answer) <= 1.96 * y.std() * sd).round(3))`,
    way: 'evidence',
    params: { alpha: 1, beta: 4, degree: 1, rounds: 2000 },
    same: 'exact',
    near: 1e-7,
  },
  stage: { sets: ['line', 'curve', 'flats', 'line-widening', 'line-outliers', 'line-large'], set: 'line', way: 'rows', show: [0, 1], views: ['plane', 'plane:weights', 'surface', 'flow', 'bars', 'values'], params: {} },
  large: { server: 'line-large', gpu: null },
  related: ['ridge-regression', 'linear-regression', 'gaussian-process', 'kalman-filter', 'polynomial-regression'],
  sources: [
    { title: 'D. MacKay: Bayesian interpolation (1992)', url: 'https://doi.org/10.1162/neco.1992.4.3.415' },
    { title: 'M. Tipping: Sparse Bayesian learning and the relevance vector machine (2001)', url: 'https://www.jmlr.org/papers/v1/tipping01a.html' },
    { title: 'C. Rasmussen, C. Williams: Gaussian processes for machine learning, chapter 2 (2006)', url: 'https://gaussianprocess.org/gpml/chapters/RW2.pdf' },
    { title: 'R. Kalman, R. Bucy: New results in linear filtering and prediction theory (1961)', url: 'https://doi.org/10.1115/1.3658902' },
    { title: 'scikit-learn: Bayesian regression', url: 'https://scikit-learn.org/stable/modules/linear_model.html#bayesian-regression' },
  ],
};
