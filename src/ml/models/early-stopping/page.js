const t = String.raw;

export default {
  slug: 'early-stopping',
  title: 'Early stopping',
  also: ['Patience', 'Implicit regularisation'],
  family: 'training',
  level: 2,
  about: 'Ends the training when held-out rows stop getting better, and keeps the best weights seen so far.',
  idea: [
    'A model with a lot of freedom learns the coarse shape of the rows first and their chance details later. The training error falls all the time. The error on rows it never learns from falls as well at first, and then it turns and grows.',
    'Early stopping watches that second error. Every time it reaches a new low, the weights are put aside. When a number of rounds in a row, called the patience, bring nothing better, the training ends and the weights put aside come back.',
    'So the number of rounds becomes a setting like the strength of a penalty. For a linear model with squared errors this can be proved: stopping after the time t does nearly the same as ridge regression with λ = 1/t. The fourth way shows the two side by side.',
  ],
  phases: [
    { id: 'start', title: 'Hold rows back', say: 'Some rows, here every third one, are set aside and never learned from. The model starts as a flat line, or with small random weights if it is a network.', eq: ['objective'] },
    { id: 'learn', title: 'A new best', say: 'The round made the held-out error smaller than ever before. The weights are copied and the waiting starts again at 0.', eq: ['step', 'batch', 'adam'], ways: ['descent', 'batch', 'network'] },
    { id: 'wait', title: 'Wait', say: 'The held-out error did not get better. That can be chance, or the two curves have parted. The patience decides how long to go on before believing it.', eq: ['patience'], ways: ['descent', 'batch', 'network'] },
    { id: 'back', title: 'Stop and go back', say: 'The patience is used up. Training stops, and the model returns to the weights of its best round.', eq: ['patience'], ways: ['descent', 'batch', 'network'] },
    { id: 'beyond', title: 'What would have come', say: 'Only to compare, the training goes on to the last round. The dashed curve is the one that was kept.', eq: ['step', 'batch', 'adam'], ways: ['descent', 'batch', 'network'] },
    { id: 'compare', title: 'Flow beside ridge', say: 'At each time t the flow is worked out exactly, and ridge is solved with λ = 1/t. As time passes, ridge gets weaker and the flow goes further.', eq: ['both', 'shares'], ways: ['flow'] },
    { id: 'done', title: 'The result', say: 'The kept weights are measured on the true curve, which the model never saw. The curves jump from the last round back to these numbers. In real work a third set of rows measures them.', eq: ['patience', 'both'] },
  ],
  math: [
    { id: 'objective', title: 'What the training makes small', tex: t`J(w) = \frac{1}{2n} \sum_{i=1}^{n} \big( f_w(x_i) - y_i \big)^2, \qquad w \in \mathbb R^p`, say: 'Half the mean of the squared errors, over the rows that are learned from. The held-out rows do not appear in it.', signs: [['J', 'the error that training makes small'], ['f_w', 'the model with the weights w'], ['n', 'rows that are learned from'], ['p', 'number of weights']] },
    { id: 'model', title: 'The model of waves', tex: t`f_w(x) = b + \sum_{j=1}^{p} w_j\, \big( \varphi_j(x) - \bar\varphi_j \big), \qquad \varphi_j(x) = \frac{\sqrt 2\, \cos(j\pi x)}{j}`, say: 'Column j is a cosine with j half turns, and its height falls with j. So the coarse waves pull strongly and are learned first, the fine ones pull weakly and come late.', signs: [['w_j', 'weight of wave j'], [t`\bar\varphi_j`, 'mean of the column over the rows trained on'], ['b', 'mean of y over the same rows']] },
    { id: 'step', title: 'One round of descent', tex: t`w^{(k)} = w^{(k-1)} - \eta\, \nabla J\big( w^{(k-1)} \big)`, say: 'All rows give one step downhill. After k rounds the weights can\'t have gone further than k steps allow, and that is what holds the model back.', signs: [['k', 'the round'], [t`\eta`, 'learning rate']] },
    { id: 'batch', title: 'One round of small batches', tex: t`w \leftarrow w - \frac{\eta}{m} \sum_{i \in B} \big( f_w(x_i) - y_i \big)\, \nabla_{\!w} f_w(x_i), \qquad B \in \text{round } k`, say: 'The rows are shuffled and cut into batches of m rows. Each batch gives a rough step, so a round goes further and the held-out error shakes.', signs: [['B', 'rows of this batch'], ['m', 'rows in a batch'], [t`\eta`, 'learning rate'], ['k', 'the round']] },
    { id: 'adam', title: 'One round of the network', tex: t`w \leftarrow w - \eta\, \frac{\hat m}{\sqrt{\hat v} + 10^{-8}}, \qquad \begin{aligned} m &\leftarrow 0.9\, m + 0.1\, \nabla J \\ v &\leftarrow 0.999\, v + 0.001\, (\nabla J)^2 \end{aligned}`, say: 'Adam divides the running mean of the slope by its usual size, weight by weight. The hats stand for a correction in the first rounds.', signs: [[t`\eta`, 'learning rate of Adam'], ['m', 'running mean of the slope'], ['v', 'running mean of its square']] },
    { id: 'patience', title: 'When to stop', tex: t`k^* = \arg\min_{j \le k} E_{\text{held}}\big( w^{(j)} \big), \qquad \text{stop when } k - k^* \ge P`, say: 'The best round so far is remembered together with its weights. The training ends P rounds after it, if nothing better came.', signs: [['k^*', 'the best round so far'], ['k', 'the round'], ['P', 'patience'], [t`E_{\text{held}}`, 'mean squared error on the held-out rows']] },
    { id: 'both', title: 'The flow and ridge, solved', tex: t`w(t) = \sum_k \frac{1 - e^{-s_k t}}{s_k}\, v_k v_k^\top c, \qquad w_\lambda = \sum_k \frac{1}{s_k + \lambda}\, v_k v_k^\top c`, say: 'Both answers are sums over the same directions. Only the factor in front differs.', signs: [['t', 'time of the flow: learning rate times rounds'], ['s_k, v_k', 'eigenvalues and eigenvectors of H'], ['c', 'the pull of the rows at w = 0'], [t`w_\lambda`, 'the answer of ridge']] },
    { id: 'shares', title: 'How much of a direction is learned', tex: t`1 - e^{-st} \quad \text{against} \quad \frac{s}{s + \lambda} = \frac{st}{1 + st}, \qquad \lambda = \frac{1}{t}`, say: 'The share of the full least squares answer that is reached along a direction with steepness s. Both start at 0, both end at 1, and the flow is always a little ahead.', signs: [['s', 'steepness of the direction, an eigenvalue of H'], ['t', 'time of the flow'], [t`\lambda`, 'strength of ridge']] },
  ],
  derive: [
    { tex: t`J(w) = \tfrac12\, w^\top H w - c^\top w + \text{const}, \qquad H = \frac{1}{n} Z^\top Z, \quad c = \frac{1}{n} Z^\top y`, say: 'For a linear model the error is a bowl. Z is the table of columns with their means taken off, H holds its second derivatives.' },
    { tex: t`\frac{dw}{dt} = -\nabla J(w) = c - Hw, \qquad w(0) = 0`, say: 'Descent with very small steps is this differential equation. The start at 0 matters, as it is the point early stopping stays close to.' },
    { tex: t`a_k = v_k^\top w: \qquad \frac{da_k}{dt} = \gamma_k - s_k a_k, \qquad \gamma_k = v_k^\top c`, say: 'Seen along the eigenvectors of H, every direction has an equation of its own with a single unknown.' },
    { tex: t`a_k(t) = \frac{\gamma_k}{s_k} \big( 1 - e^{-s_k t} \big)`, say: 'The solution: each direction closes in on its goal like an exponential, steep ones quickly and flat ones slowly.' },
    { tex: t`(H + \lambda I)\, w_\lambda = c \;\Longrightarrow\; a_k = \frac{\gamma_k}{s_k + \lambda} = \frac{\gamma_k}{s_k} \cdot \frac{s_k}{s_k + \lambda}`, say: 'Ridge regression in the same directions. So both methods multiply the least squares answer by a share between 0 and 1.' },
    { tex: t`F(u) = 1 - e^{-u}, \quad R(u) = \frac{u}{1 + u}, \qquad u = s_k t, \quad \lambda = \frac1t`, say: 'With λ = 1/t both shares depend on one number u only. For small u both are close to u, for large u both are close to 1.' },
    { tex: t`0 \le F(u) - R(u) = \frac{1}{1 + u} - e^{-u} \le 0.204`, say: 'The first part holds because exp(u) is never below 1 + u. The gap is greatest where (1 + u)² = exp(u), at u = 2.51: there the flow has learned 92 % and ridge 72 %.' },
    { tex: t`e^{-2u} \le \frac{1}{(1 + u)^2}, \qquad F(u)^2 \le 1.69\, R(u)^2`, say: 'The error of the weights is made of these two, direction by direction: what is still missing, and the noise that got in. The flow misses less than ridge, and its part from noise is at most 1.69 times as large.' },
    { tex: t`\mathbb E\, \lVert w(t) - w_{\text{true}} \rVert^2 \;\le\; 1.69\; \mathbb E\, \lVert w_{1/t} - w_{\text{true}} \rVert^2 \quad \text{for every } t`, say: 'Add up all directions: on average over the noise, stopping is never much worse than ridge. This is the theorem of Ali, Kolter and Tibshirani. The summary at the head of their paper has "no less than" by a slip, theorem and proof say "no more than". A single sample can lie above the bound.' },
    { tex: t`1 - (1 - \eta s)^k \approx 1 - e^{-s \eta k} \;\Longrightarrow\; t = \eta k, \quad \lambda \approx \frac{1}{\eta k}`, say: 'Real descent takes steps. After k rounds with a small rate the share is nearly that of the flow at time ηk. Ten times the rounds is a tenth of the penalty.' },
  ],
  flow: {
    tex: t`\frac{dw}{dt} = c - Hw \;\Longrightarrow\; w(t) = V\, \operatorname{diag}\!\Big( \frac{1 - e^{-s_k t}}{s_k} \Big)\, V^\top c`,
    say: 'Here the differential equation is the whole story, and it is solved exactly with the eigenvectors of H. On the first sample the flow does best when it is stopped at t = 14.2, with a held-out error of 0.223. Ridge does best at λ = 0.038, with 0.231. Over the whole path the two curves are at most 0.16 apart, at t = 23. The picture shows two of the weights: the flow goes its bent way towards least squares, ridge takes a slightly different one between the same two ends. A network has no such formula, since its H changes as it learns, but the same thing is seen there.',
    signs: [['H', 'matrix of the second derivatives of J'], ['c', 'the pull of the rows at w = 0'], ['V, s_k', 'eigenvectors and eigenvalues of H'], ['t', 'time, learning rate times rounds']],
    view: 'flow',
  },
  ways: {
    descent: { say: 'Every round is one step over all rows, so the held-out error falls and rises once or twice and hardly shakes. Here even a patience of 1 finds a good moment.', good: 'Smooth curves, and the link to ridge can be seen in every round.', bad: 'Slow on large tables, and with a flat direction the held-out error may creep down for very long.' },
    batch: { say: 'A few rows decide each step, and the held-out error jumps up and down. Over 1,000 samples, a patience of 1 ends with an error of 0.20 on new rows, a patience of 5 with 0.19.', good: 'Far fewer rounds: over 1,000 samples the best one came after 15 on average, with all rows in each step after 131.', bad: 'A single lucky round can look like the best. The more rounds are compared, the more the lowest value flatters.' },
    network: { say: 'One hidden layer with tanh, trained by Adam from random weights. The first rounds often go the wrong way, so a patience of 1 mostly stops before anything is learned.', good: 'Networks have far more freedom than they need, and stopping costs nothing extra.', bad: 'The result depends on the random start, and the error can fall again after a long rise.' },
    flow: { say: 'No rounds, no rate, no patience: 80 moments on a scale of powers of ten, and beside each one ridge with λ = 1/t.', good: 'Shows why stopping works, and how close it comes to a penalty.', bad: 'Needs the eigenvectors of H, so it is for linear models with squared errors.' },
  },
  cost: { train: 'O(Knp)', predict: 'O(p)', memory: 'O(p)', say: 'K is the number of rounds really trained, often far below the limit. Extra are one pass over the held-out rows in each round and one copy of the weights.' },
  good: [
    'It saves time in place of costing it: the first example stops after 94 rounds and not after 2,000.',
    'One training run tries every strength from very strong to very weak. A model that learns in rounds needs a new run for each strength of a penalty.',
    'It works for anything that learns in rounds: networks, boosting, factorisation.',
    'In 995 of 1,000 samples the kept weights were better on new rows than the last ones, 0.19 against 0.25 on average. The noise alone is 0.16.',
  ],
  bad: [
    'The held-out rows are lost for learning, unless the model is trained once more on all rows for the number of rounds that was found.',
    'The moment depends on chance: over 1,000 samples of the same kind, the best round lay between 47 and 176 in eight out of ten, and anywhere from 18 to 2,000 in the others.',
    'It mixes two things, how well the error is made small and how far the model is held back. A penalty keeps them apart.',
  ],
  mistakes: [
    'Reporting the held-out error of the best round as the result. It was chosen for being low. With one row in ten held back, batches show 0.14 where new rows give 0.21.',
    'Keeping the last weights after the stop. They lie a whole patience past the best round and are already worse.',
    'Setting the patience to 1 when the curve shakes. The network above then ends with an error of 0.67 on average in place of 0.19.',
    'Stopping by the training error. It goes on falling long after the model has begun to learn the noise.',
    'Changing the learning rate and keeping the number of rounds. What counts is their product.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
n, p = 60, 40
X = ((np.arange(n) + 0.5) / n)[:, None]
y = np.sin(1.5 * np.pi * (2 * X[:, 0] - 1)) + rng.normal(scale=0.4, size=n)

j = np.arange(1, p + 1)
waves = np.sqrt(2) * np.cos(np.pi * X * j) / j
held = np.arange(n) % 3 == 1                    # every third row is held back
middle, base = waves[~held].mean(axis=0), y[~held].mean()
Z, t = waves - middle, y - base

rate, patience = 0.3, 50
w = np.zeros(p)
best, kept, best_round = np.mean(t[held] ** 2), w.copy(), 0
for k in range(1, 2001):
    error = Z[~held] @ w - t[~held]
    w -= rate * Z[~held].T @ error / len(error)
    now = np.mean((Z[held] @ w - t[held]) ** 2)
    if now < best:
        best, kept, best_round = now, w.copy(), k
    elif k - best_round >= patience:
        break
print(f'stopped in round {k}, kept round {best_round}, held-out error {best:.4f}')

# Ridge with lambda = 1 / (rate * rounds) ends up close by
A = Z[~held]
ridge = np.linalg.solve(A.T @ A / len(A) + np.eye(p) / (rate * best_round), A.T @ t[~held] / len(A))
print('mean distance of the two curves:', np.abs(Z @ (ridge - kept)).mean().round(3))

answer = Z @ kept + base`,
    library: `import copy
import numpy as np
import torch

torch.set_default_dtype(torch.float64)
rng = np.random.default_rng(0)
n, p = 60, 40
X = ((np.arange(n) + 0.5) / n)[:, None]
y = np.sin(1.5 * np.pi * (2 * X[:, 0] - 1)) + rng.normal(scale=0.4, size=n)

j = np.arange(1, p + 1)
waves = np.sqrt(2) * np.cos(np.pi * X * j) / j
held = np.arange(n) % 3 == 1
base = y[~held].mean()
Z = torch.as_tensor(waves - waves[~held].mean(axis=0))
t = torch.as_tensor(y - base)[:, None]
held = torch.as_tensor(held)

model = torch.nn.Linear(p, 1, bias=False)
torch.nn.init.zeros_(model.weight)
step = torch.optim.SGD(model.parameters(), lr=0.3)
loss = torch.nn.MSELoss()

best, kept, waited = loss(model(Z[held]), t[held]).item(), copy.deepcopy(model.state_dict()), 0
for k in range(2000):
    step.zero_grad()
    (loss(model(Z[~held]), t[~held]) / 2).backward()
    step.step()
    with torch.no_grad():
        now = loss(model(Z[held]), t[held]).item()
    if now < best:
        best, kept, waited = now, copy.deepcopy(model.state_dict()), 0
    else:
        waited += 1
        if waited >= 50:
            break
model.load_state_dict(kept)

answer = (model(Z)[:, 0] + base).detach().numpy()`,
    libraryName: 'PyTorch',
    way: 'descent',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: [], way: 'descent', views: ['plane', 'values', 'series', 'flow'], params: {}, names: { classes: ['learned from', 'held out'], values: { loss: 'Training error', held: 'Held-out error', newRows: 'Error on new rows', waited: 'Rounds waited', gap: 'Distance to ridge' } } },
  large: null,
  related: ['regularisation', 'ridge-regression', 'gradient-descent', 'cross-validation', 'neural-network', 'gradient-boosting'],
  sources: [
    { title: 'A. Ali, J. Z. Kolter, R. Tibshirani: A continuous-time view of early stopping for least squares (2018)', url: 'https://arxiv.org/abs/1810.10082' },
    { title: 'I. Goodfellow, Y. Bengio, A. Courville: Deep Learning, section 7.8 (2016)', url: 'https://www.deeplearningbook.org/contents/regularization.html' },
    { title: 'L. Prechelt: Early stopping, but when? In: Neural Networks: Tricks of the Trade (1998)', url: 'https://doi.org/10.1007/3-540-49430-8_3' },
  ],
};
