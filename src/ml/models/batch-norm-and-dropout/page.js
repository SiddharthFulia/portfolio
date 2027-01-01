const t = String.raw;

export default {
  slug: 'batch-norm-and-dropout',
  title: 'Batch norm and dropout',
  also: ['Batch normalisation', 'Layer normalisation', 'Dropout'],
  family: 'training',
  level: 2,
  about: 'Two small additions: one helps deep nets to learn at all, the other keeps wide nets from learning by heart.',
  idea: [
    'A net passes its numbers from layer to layer. In a deep net they can grow, shrink or drift on the way, and then the first layers hardly learn. Batch norm stops this: in every step it brings the numbers of each unit back to mean 0 and spread 1, measured over the rows of the batch.',
    'Dropout is for another trouble. A wide net can learn its rows by heart, mistakes included. Dropout switches off some units by chance in every step, so no unit can rely on one certain other unit.',
    'Both behave one way while the net learns and another way when it is in use. In use nothing is switched off, and batch norm takes mean and spread from memory, because a single row has no batch. Layer norm is a relative that works along one row, so it needs no memory.',
    'Here the same net is trained in four ways. Twelve thin layers on Spirals show what a norm does. For dropout take Breast cancer, two layers of 64 units, 100 rounds and a fifth of wrong classes.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'A quarter of the rows is kept aside, only to watch. All ways begin with the same weights, and every step is a plain step downhill. So what differs later comes from the way.', eq: ['layer'] },
    { id: 'signals', title: 'Signals go forward', say: 'A batch goes through the net. The bars show how widely the numbers spread that arrive at the bend of each layer. Without a norm each layer changes this spread, with a norm it starts at 1.', eq: ['layer'] },
    { id: 'norm', title: 'Normalise', say: 'Mean and spread are measured and taken out. Then each unit may stretch and shift its numbers again, with two weights that are learned like all others. Batch norm measures one unit over the batch, layer norm one row over the units.', eq: ['batch', 'layernorm'], ways: ['batch', 'layer'] },
    { id: 'drop', title: 'Switch off', say: 'For every row and every unit a number is drawn. With the chance p the unit gives 0 in this step. The others are made larger, so that the next layer gets as much as before on average.', eq: ['drop'], ways: ['drop'] },
    { id: 'backward', title: 'Gradient goes back', say: 'The bars show how long the gradient is in each layer. In batch norm it also goes through mean and spread, because every row of the batch had a part in them.', eq: ['loss', 'batchback'] },
    { id: 'step', title: 'Step', say: 'All weights move against their slope. The picture is always that of the net in use. Without decay, weights in front of a norm can only get longer.', eq: ['step', 'invariance'] },
    { id: 'use', title: 'Learning against use', say: 'One row is asked twelve times as in learning, each time with other rows beside it or other units switched off. Then it is asked as in use, where the answer is always the same.', eq: ['kept', 'drop', 'layernorm', 'layer'] },
    { id: 'done', title: 'Trained', say: 'The rounds are used up. What counts is the loss of the rows kept aside, not that of the rows it learned from.', eq: ['loss'] },
  ],
  math: [
    { id: 'layer', title: 'One layer', tex: t`a^{l} = h^{l-1} W^{l} + b^{l}, \qquad h^{l} = \varphi\big( \mathrm N(a^{l}) \big), \qquad l = 1, \dots, L`, say: 'The norm stands between the weights and the bend. In front of batch norm the fixed number b is left out, because taking out the mean would remove it again.', signs: [['l', 'number of the layer'], ['L', 'number of hidden layers'], [t`h^{l-1}`, 'what the layer before gives, for the first layer the row itself'], [t`W^{l}`, 'weights, one row for each input. PyTorch stores them turned over'], [t`b^{l}`, 'fixed numbers'], [t`\mathrm N`, 'batch norm, layer norm, or nothing'], [t`\varphi`, 'the bend, for example ReLU']] },
    { id: 'batch', title: 'Batch norm while learning', tex: t`\mu = \frac 1B \sum_{i=1}^{B} a_i, \qquad \sigma^2 = \frac 1B \sum_{i=1}^{B} (a_i - \mu)^2, \qquad z_i = \gamma\, \frac{a_i - \mu}{\sqrt{\sigma^2 + \varepsilon}} + \beta`, say: 'For one unit, over the rows of the batch. With γ and β the net can set any spread and mean it likes, and it learns them directly instead of through all layers before.', signs: [['a_i', 'the number of this unit for row i, before the norm'], ['z_i', 'the same after the norm'], ['B', 'rows in the batch'], [t`\mu`, 'mean over the batch'], [t`\sigma`, 'spread over the batch'], [t`\gamma`, 'learned stretch, starts at 1'], [t`\beta`, 'learned shift, starts at 0'], [t`\varepsilon`, '0.00001, against a division by 0']] },
    { id: 'kept', title: 'Batch norm in use', tex: t`\begin{gathered} \mu_{\text{use}} \leftarrow (1 - \rho)\, \mu_{\text{use}} + \rho\, \mu, \qquad \sigma^2_{\text{use}} \leftarrow (1 - \rho)\, \sigma^2_{\text{use}} + \rho\, \frac{B}{B - 1}\, \sigma^2 \\ z = \gamma\, \frac{a - \mu_{\text{use}}}{\sqrt{\sigma^2_{\text{use}} + \varepsilon}} + \beta \end{gathered}`, say: 'Every learning step moves the kept mean and variance a little towards those of its batch. In use they stand still. So the answer for a row no longer depends on the other rows.', signs: [[t`\mu_{\text{use}}`, 'kept mean'], [t`\sigma^2_{\text{use}}`, 'kept variance'], [t`\rho`, '0.1, how much a new batch counts'], [t`\frac{B}{B - 1}`, 'a batch looks a little too narrow, this puts it right']] },
    { id: 'layernorm', title: 'Layer norm', tex: t`\mu = \frac 1m \sum_{j=1}^{m} a_j, \qquad \sigma^2 = \frac 1m \sum_{j=1}^{m} (a_j - \mu)^2, \qquad z_j = \gamma_j\, \frac{a_j - \mu}{\sqrt{\sigma^2 + \varepsilon}} + \beta_j`, say: 'The same sum in the other direction: one row, over its units. No other row takes part, so learning and use are the same calculation.', signs: [['a_j', 'what unit j gives for this row'], ['m', 'units in the layer'], [t`\mu`, 'mean of the row'], [t`\sigma`, 'spread of the row'], [t`\gamma_j, \beta_j`, 'stretch and shift of unit j']] },
    { id: 'drop', title: 'Dropout', tex: t`\tilde h_j = \frac{r_j}{1 - p}\, h_j, \qquad r_j = \begin{cases} 0 & \text{with chance } p \\ 1 & \text{with chance } 1 - p \end{cases}`, say: 'Drawn anew for every row and every step. In use all units stay and nothing is multiplied.', signs: [['h_j', 'what unit j gives after the bend'], [t`\tilde h_j`, 'what the next layer gets'], ['r_j', 'the switch of unit j'], ['p', 'share that is switched off']] },
    { id: 'loss', title: 'The loss', tex: t`J = -\frac 1n \sum_{i=1}^{n} \log q_{i,\,y_i}`, say: 'The mean of minus the logarithm of the share that the true class got. With two classes, a net that only guesses has the loss log 2 = 0.693.', signs: [['J', 'the number that shall fall'], ['q_{i, y_i}', 'share that row i gives its true class'], ['n', 'number of rows']] },
    { id: 'batchback', title: 'Batch norm, the way back', tex: t`\frac{\partial J}{\partial a_i} = \frac{\gamma}{s} \Big( g_i - \overline{g} - \hat a_i\, \overline{g\, \hat a} \Big), \qquad \frac{\partial J}{\partial \gamma} = \sum_{i=1}^{B} g_i\, \hat a_i, \qquad \frac{\partial J}{\partial \beta} = \sum_{i=1}^{B} g_i`, say: 'The gradient that comes in loses its mean and the part that only stretches the signals. What is left is divided by the spread.', signs: [[t`g_i = \partial J / \partial z_i`, 'gradient that comes from the bend'], [t`\hat a_i = (a_i - \mu)/s`, 'the number with mean 0 and spread 1'], [t`s = \sqrt{\sigma^2 + \varepsilon}`, 'what was divided by'], [t`\overline{g}`, 'mean over the batch'], [t`\overline{g\, \hat a}`, 'mean of the products over the batch']] },
    { id: 'step', title: 'The step', tex: t`\theta \leftarrow \theta - \eta\, \nabla J(\theta)`, say: 'The same plain step for all ways, without momentum and without decay.', signs: [[t`\theta`, 'all weights, with γ and β'], [t`\eta`, 'learning rate'], [t`\nabla J`, 'gradient of this batch']] },
    { id: 'invariance', title: 'Only the direction counts', tex: t`J(c\,W) = J(W) \;\;(c > 0) \quad\Longrightarrow\quad \langle W, \nabla_W J \rangle = 0 \quad\Longrightarrow\quad \lVert W - \eta \nabla_W J \rVert^2 = \lVert W \rVert^2 + \eta^2 \lVert \nabla_W J \rVert^2`, say: 'Without the tiny ε, weights in front of a batch norm can be doubled and the net answers the same. The gradient then stands at a right angle to them, and every step makes them a little longer. With layer norm this holds for W and b taken together.', signs: [['W', 'weights in front of the norm'], ['c', 'any positive number'], [t`\langle \cdot, \cdot \rangle`, 'multiply entry by entry and add up']] },
  ],
  derive: [
    { tex: t`\hat a_i = \frac{a_i - \mu}{s}, \qquad s = \sqrt{\sigma^2 + \varepsilon}, \qquad z_i = \gamma\, \hat a_i + \beta, \qquad g_i := \frac{\partial J}{\partial z_i}`, say: 'One unit, B rows. The gradient behind the norm is known, because the pass goes back from the loss. Wanted are the slopes by γ, β and every number in front of the norm.' },
    { tex: t`\frac{\partial J}{\partial \gamma} = \sum_{i=1}^{B} g_i\, \frac{\partial z_i}{\partial \gamma} = \sum_{i=1}^{B} g_i\, \hat a_i, \qquad \frac{\partial J}{\partial \beta} = \sum_{i=1}^{B} g_i, \qquad \frac{\partial J}{\partial \hat a_i} = \gamma\, g_i`, say: 'The two learned numbers touch every row of the batch, so their slopes are sums over the rows.' },
    { tex: t`\frac{\partial \hat a_i}{\partial \sigma^2} = -\frac{a_i - \mu}{2\, s^3} = -\frac{\hat a_i}{2\, s^2} \quad\Longrightarrow\quad \frac{\partial J}{\partial \sigma^2} = -\frac{\gamma}{2\, s^2} \sum_{i=1}^{B} g_i\, \hat a_i`, say: 'The variance sits below all B numbers. The derivative of 1/s by σ² is minus 1 over 2s³.' },
    { tex: t`\frac{\partial \sigma^2}{\partial \mu} = -\frac 2B \sum_{i=1}^{B} (a_i - \mu) = 0 \quad\Longrightarrow\quad \frac{\partial J}{\partial \mu} = \sum_{i=1}^{B} \gamma\, g_i \cdot \Big( -\frac 1s \Big) = -\frac{\gamma}{s} \sum_{i=1}^{B} g_i`, say: 'The mean acts directly and through the variance. The second road is closed: the distances from a mean add up to 0.' },
    { tex: t`\frac{\partial J}{\partial a_i} = \underbrace{\gamma\, g_i \cdot \frac 1s}_{\text{directly}} + \underbrace{\frac{\partial J}{\partial \sigma^2} \cdot \frac{2 (a_i - \mu)}{B}}_{\text{through the variance}} + \underbrace{\frac{\partial J}{\partial \mu} \cdot \frac 1B}_{\text{through the mean}}`, say: 'Three roads lead from one number to the loss. The chain rule adds them up. Two of them run through all rows of the batch.' },
    { tex: t`\frac{\partial J}{\partial a_i} = \frac{\gamma}{s} \Big( g_i - \frac 1B \sum_{k=1}^{B} g_k - \hat a_i\, \frac 1B \sum_{k=1}^{B} g_k\, \hat a_k \Big)`, say: 'Put both slopes in, and use that the distance from the mean is s times the normalised number. One factor s cancels, and γ/s stands in front of everything. This is the formula in the code below.' },
    { tex: t`\sum_{i=1}^{B} \frac{\partial J}{\partial a_i} = 0, \qquad \sum_{i=1}^{B} \hat a_i\, \frac{\partial J}{\partial a_i} = \frac{\gamma}{s}\, \frac{\varepsilon}{s^2} \sum_{i=1}^{B} g_i\, \hat a_i \approx 0`, say: 'A check. Shifting the whole batch or stretching it would change nothing behind the norm, so the gradient asks for neither. For the second sum use that the squares of the normalised numbers have the mean 1 − ε/s².' },
    { tex: t`\frac{\partial J}{\partial a_j} = \frac 1s \Big( d_j - \frac 1m \sum_{k=1}^{m} d_k - \hat a_j\, \frac 1m \sum_{k=1}^{m} d_k\, \hat a_k \Big), \qquad d_j = \gamma_j\, g_j`, say: 'Layer norm: the same steps with the units of one row in place of the rows of the batch. Each unit has its own stretch, so γ stays inside the sums.' },
    { tex: t`z = \gamma\, \frac{a - \mu_{\text{use}}}{\sqrt{\sigma^2_{\text{use}} + \varepsilon}} + \beta \quad\Longrightarrow\quad \frac{\partial z}{\partial a} = \frac{\gamma}{\sqrt{\sigma^2_{\text{use}} + \varepsilon}}`, say: 'In use the kept numbers are constants. Batch norm is then a straight line for each unit, and could be merged into the weights before it.' },
    { tex: t`a = x W: \quad (cW) \;\Rightarrow\; c\,a_i, \;\; c\,\mu, \;\; c\,\sigma \;\Rightarrow\; \frac{c\,a_i - c\,\mu}{c\,\sigma} = \frac{a_i - \mu}{\sigma} \quad\Longrightarrow\quad J(cW) = J(W)`, say: 'Leave out the tiny ε. A positive factor on the weights goes through mean and spread and cancels.' },
    { tex: t`0 = \frac{d}{dc}\, J(cW) \Big|_{c=1} = \langle W, \nabla_W J \rangle, \qquad \nabla J(cW) = \frac 1c\, \nabla J(W)`, say: 'The derivative by this factor is 0 at every place, and by the chain rule it is the product of weights and gradient. Longer weights get a shorter gradient. So their direction turns more slowly, as if the learning rate were η divided by their squared length.' },
    { tex: t`\mathbb E[r_j] = 1 - p \;\Rightarrow\; \mathbb E[\tilde h_j] = h_j, \qquad \mathbb E[r_j^2] = 1 - p \;\Rightarrow\; \operatorname{Var}[\tilde h_j] = h_j^2 \Big( \frac{1}{1 - p} - 1 \Big) = \frac{p}{1 - p}\, h_j^2`, say: 'Dropout. Dividing by 1 − p keeps the mean. What it adds is noise, and the noise grows with the signal: at p = 0.5 its variance is the square of the signal itself.' },
    { tex: t`u = \sum_{j} w_j\, \tilde h_j: \quad \mathbb E[u] = \sum_j w_j\, h_j, \qquad \operatorname{Var}[u] = \frac{p}{1 - p} \sum_j w_j^2\, h_j^2`, say: 'What the next unit gets. Many small weights make less noise than one large weight with the same sum, and this is what dropout rewards. After a bend the mean is no longer kept exactly, so the net in use is only close to the average over all switched nets.' },
    { tex: t`\frac{1}{2n} \sum_{i=1}^{n} \mathbb E\Big[ \Big( \sum_j w_j\, \tilde x_{ij} - y_i \Big)^2 \Big] = \frac{1}{2n} \sum_{i=1}^{n} \Big( \sum_j w_j\, x_{ij} - y_i \Big)^2 + \frac{p}{1 - p}\, \frac{1}{2n} \sum_j w_j^2 \sum_{i=1}^{n} x_{ij}^2`, say: 'One linear unit, squared errors, dropout on the columns of x. A mean square is the square of the mean plus the variance. So on average dropout is a decay of the weights, stronger for columns with large numbers.' },
    { tex: t`\frac{\partial J}{\partial h_j} = \frac{r_j}{1 - p}\, \frac{\partial J}{\partial \tilde h_j}`, say: 'The way back uses the same switches. Weights that lead into a unit that is off get no slope from this row.' },
  ],
  flow: {
    view: 'series:length',
    tex: t`\begin{aligned} \frac{dW}{dt} = -\nabla_W J \quad &\Longrightarrow\quad \frac{d}{dt} \lVert W \rVert^2 = -2\, \langle W, \nabla_W J \rangle = 0 \\ \frac{dW}{dt} = -\nabla_W J - \lambda W \quad &\Longrightarrow\quad \frac{d}{dt} \lVert W \rVert^2 = -2 \lambda \lVert W \rVert^2 \\ W_{k+1} = W_k - \eta\, \nabla_W J \quad &\Longrightarrow\quad \lVert W_K \rVert^2 = \lVert W_0 \rVert^2 + \eta^2 \sum_{k < K} \lVert \nabla_W J_k \rVert^2 \\ \theta_{k+1} = \theta_k - \eta\, \nabla J(\theta_k, r_k) \quad &\xrightarrow{\;\eta \to 0\;}\quad \frac{d\theta}{dt} = -\nabla\, \mathbb E_r\big[ J(\theta, r) \big] \end{aligned}`,
    say: 'With steps that get shorter and shorter, training is a flow downhill, and a norm gives this flow a rule: the weights in front of it turn, but their length never changes. Real steps are Euler\'s method for this flow. Each one leaves the circle along a straight line and ends a little outside: the squared length of the weights grows by that of the step. The picture shows both sides of the third line for the first layer, and with a norm the two curves lie on each other. In 100 runs with batch norm they never differed by more than one part in 10,000. Without a norm they part, by 7 % as the median of 100 runs. The growth comes from the length of the steps: 30 rounds at the rate 0.1 added 4 %, and 300 rounds at the rate 0.01, which is the same time of the flow, 1.5 %, both as the median of 100 runs. With decay the flow would shrink the length, and the steps would stretch it again. Dropout adds chance to every step. Over many short steps the chance averages out, and what is left is the last line: a flow downhill on the mean loss over all switches, not on the loss without dropout.',
    signs: [['t', 'time of the flow, learning rate times number of steps'], ['r_k', 'the switches of dropout in step k'], [t`\mathbb E_r`, 'mean over all ways the switches can fall'], [t`\lambda`, 'weight decay, 0 on this page'], ['K', 'number of steps'], [t`\nabla_W J_k`, 'gradient of the weights in step k']],
  },
  ways: {
    plain: { say: 'Weights, bend, weights, bend, and nothing between them. The size of the first weights alone has to keep the signals in order through all layers.', good: 'Nothing to add and nothing to go wrong. With 8 layers on Spirals it got 95 % of the test rows right, as the median of 100 starts.', bad: 'Depth makes it a matter of luck. With 12 layers the median of 100 starts was 74 %, the best 100 %, the worst 50 %.' },
    batch: { say: 'Every unit is centred and scaled over the rows of the batch, before the bend. In use, kept means and variances take their place.', good: 'The same 12 layers got 97 % right as the median of 100 starts, and never less than 71 %. Learning rates from 0.01 to 0.3 all worked, with at least 94 %.', bad: 'A row\'s answer depends on its neighbours while learning. With two rows in a batch only +1 and −1 are left: two layers of 16 units on Digits, at the rate 0.006, got 48 % right with it and 95 % without. With 32 rows at the rate 0.1 it got 96 %.' },
    layer: { say: 'Every row is centred and scaled over its own units. Nothing is kept for later, and learning and use are the same.', good: 'It does not care how large the batch is, and a single row is enough. Nets for text, like the transformer, use it.', bad: 'It takes away how large a row\'s signals are as a whole. On Spirals, with two columns only, it stayed at 66 % right, worse than no norm.' },
    drop: { say: 'Between bend and next layer, units are set to 0 by chance. The others are enlarged to make up for it.', good: 'With a fifth of wrong classes in Breast cancer, half of the units off raised the test rows from 82.5 % to 92 % right, both as the median of 100 starts.', bad: 'It adds noise in every layer. In the thin net with 12 layers even p = 0.2 left only 51.5 % right, hardly better than guessing.' },
  },
  cost: { train: t`O\Big( T\, n \sum_l (m_{l-1} + c)\, m_l \Big)`, predict: t`O\Big( \sum_l m_{l-1} m_l \Big)`, memory: t`O\Big( \sum_l m_{l-1} m_l + B \sum_l m_l \Big)`, say: 'T rounds over n rows. Weights cost units times units, a norm or dropout only costs a few steps for each unit, here c. Batch norm adds four numbers for each unit: two are learned, two are kept for use.' },
  good: [
    'Batch norm makes deep nets easier to train. With 12 layers the bare net got 79 % right at the best of five learning rates, batch norm 97 %.',
    'With a sigmoid in all 12 layers batch norm was the only one of the four ways that learned anything: 62.5 % right, the others 50 %.',
    'Dropout costs one number to choose and one multiplication for each unit, and it needs no second net.',
    'All of them fit into any net of layers, and the way back stays exact.',
  ],
  bad: [
    'Learning and use are two different calculations in batch norm and dropout. Forgetting to switch gives wrong answers without an error message.',
    'Batch norm needs rows that look like those of later use, both in the batch and in the kept numbers.',
    'Dropout hides part of the net in every step. A net that is too small already gets worse by it.',
    'Without overfitting dropout has little to win. With the right classes in Breast cancer 97.4 % of the test rows were right with it and without it, as the median of 100 starts.',
  ],
  mistakes: [
    'Believing the old reason without a test. The paper of 2015 said batch norm helps because inputs of a layer no longer shift. Santurkar and others (2018) added shifts on purpose and it still helped, and they call the link tenuous.',
    'You can repeat that test here with “Shake the signals”. With the strength 0.1 batch norm still got 96 % right as the median of 100 starts, more than the bare net that nobody shakes. At 0.3 it fails, too, with 61 %.',
    'Leaving the net in learning mode when it is used. In the run with batch norm one and the same row got shares that lay 0.3 apart, as the median of 100 starts, only because other rows stood beside it.',
    'Comparing the learning loss of dropout with that of a net without it. One is measured with units switched off, the other is not. Here both are measured in use.',
    'Dropout in front of batch norm. In use the signals have less variance than while learning, and the kept variance does not fit any more (Li and others, 2018).',
    'Expecting weight decay to keep a net with norms simple. Shorter weights give the same answers there, decay only makes the steps turn faster (van Laarhoven, 2017).',
    'Watching the last round only. In the net that overfits, the loss of the rows kept aside had its best value at 0.24 and ended at 0.63 without dropout, as the median of 100 starts.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
angle, y = rng.uniform(0, np.pi, 300), np.arange(300) % 2
X = np.column_stack([np.cos(angle), np.sin(angle)])
X[y == 1] = [1, 0.5] - X[y == 1]                       # the second moon
X += rng.normal(scale=0.1, size=X.shape)
X = (X - X.mean(0)) / X.std(0)

class BatchNorm:
    def __init__(self, units):
        self.stretch, self.shift = np.ones(units), np.zeros(units)
        self.mean, self.var = np.zeros(units), np.ones(units)

    def there(self, a, learning):
        mean, var = self.mean, self.var
        if learning:
            mean, var = a.mean(0), a.var(0)
            self.mean = 0.9 * self.mean + 0.1 * mean   # kept for later use
            self.var = 0.9 * self.var + 0.1 * a.var(0, ddof=1)
        self.s = np.sqrt(var + 1e-5)
        self.hat = (a - mean) / self.s
        return self.stretch * self.hat + self.shift

    def back(self, g, rate=0.0):
        by_a = self.stretch / self.s * (g - g.mean(0) - self.hat * (g * self.hat).mean(0))
        self.stretch = self.stretch - rate * (g * self.hat).sum(0)
        self.shift = self.shift - rate * g.sum(0)
        return by_a

def dropout(h, p, learning):                           # not used below, two lines are all of it
    return h * (rng.random(h.shape) >= p) / (1 - p) if learning else h

# Is the way back right? Nudge one number and look at the loss
norm, a, pull = BatchNorm(3), rng.normal(size=(8, 3)), rng.normal(size=(8, 3))
loss = lambda a: np.sum(pull * norm.there(a, True) ** 2)
loss(a)
slope = norm.back(2 * pull * norm.there(a, True))[2, 1]
nudge = np.zeros((8, 3))
nudge[2, 1] = 1e-5
print('slope', slope.round(6), 'by nudging', ((loss(a + nudge) - loss(a - nudge)) / 2e-5).round(6))

# A net with two hidden layers: weights, batch norm, ReLU
W = [rng.normal(scale=np.sqrt(2 / i), size=(i, o)) for i, o in [(2, 16), (16, 16), (16, 2)]]
b, norms = np.zeros(2), [BatchNorm(16), BatchNorm(16)]

def there(x, learning):
    h = [x]
    for w, norm in zip(W, norms):
        h.append(np.maximum(0, norm.there(h[-1] @ w, learning)))
    return h, h[-1] @ W[-1] + b

for step in range(600):
    rows = rng.choice(300, 32, replace=False)
    h, z = there(X[rows], True)
    P = np.exp(z - z.max(1, keepdims=True))
    P /= P.sum(1, keepdims=True)
    g = (P - np.eye(2)[y[rows]]) / 32
    b = b - 0.1 * g.sum(0)
    for l in (2, 1, 0):
        if l < 2:
            g = norms[l].back(g * (h[l + 1] > 0), rate=0.1)
        W[l], g = W[l] - 0.1 * h[l].T @ g, g @ W[l].T

answer = float((there(X, False)[1].argmax(1) == y).mean())
print('right in use', answer)`,
    library: `import numpy as np
import torch
from torch import nn

rng = np.random.default_rng(0)
angle, y = rng.uniform(0, np.pi, 300), np.arange(300) % 2
X = np.column_stack([np.cos(angle), np.sin(angle)])
X[y == 1] = [1, 0.5] - X[y == 1]
X += rng.normal(scale=0.1, size=X.shape)
X = torch.tensor((X - X.mean(0)) / X.std(0), dtype=torch.float32)
y = torch.tensor(y).long()

torch.manual_seed(0)
net = nn.Sequential(
    nn.Linear(2, 16, bias=False), nn.BatchNorm1d(16), nn.ReLU(),
    nn.Linear(16, 16, bias=False), nn.BatchNorm1d(16), nn.ReLU(),
    nn.Linear(16, 2),                  # nn.LayerNorm(16) and nn.Dropout(0.5) go in the same way
)
walk = torch.optim.SGD(net.parameters(), lr=0.1)

net.train()                            # mean and spread of the batch
for step in range(600):
    rows = torch.randperm(300)[:32]
    walk.zero_grad()
    nn.functional.cross_entropy(net(X[rows]), y[rows]).backward()
    walk.step()

net.eval()                             # kept mean and spread, nothing dropped
with torch.no_grad():
    answer = (net(X).argmax(1) == y).double().mean().item()
print('right in use', answer)`,
    libraryName: 'PyTorch',
    way: 'batch',
    params: { depth: 2, width: 16, act: 'relu', rate: 0.1, size: 32, rounds: 60 },
    same: 'score',
    gives: 'accuracy',
    near: 0.02,
  },
  stage: { sets: ['spirals', 'breast-cancer', 'digits', 'moons', 'circles', 'penguins'], set: 'spirals', way: 'batch', show: [0, 1], views: ['plane', 'series:loss', 'bars:spread', 'bars:slopes', 'series:inside', 'bars:use', 'values'], params: {} },
  large: null,
  related: ['neural-network', 'backpropagation', 'regularisation', 'early-stopping', 'residual-network', 'transformer'],
  sources: [
    { title: 'S. Ioffe, C. Szegedy: Batch normalization, accelerating deep network training by reducing internal covariate shift (2015)', url: 'https://arxiv.org/abs/1502.03167' },
    { title: 'S. Santurkar, D. Tsipras, A. Ilyas, A. Madry: How does batch normalization help optimization? (2018)', url: 'https://arxiv.org/abs/1805.11604' },
    { title: 'J. Ba, J. Kiros, G. Hinton: Layer normalization (2016)', url: 'https://arxiv.org/abs/1607.06450' },
    { title: 'N. Srivastava, G. Hinton, A. Krizhevsky, I. Sutskever, R. Salakhutdinov: Dropout, a simple way to prevent neural networks from overfitting (2014)', url: 'https://jmlr.org/papers/v15/srivastava14a.html' },
    { title: 'X. Li, S. Chen, X. Hu, J. Yang: Understanding the disharmony between dropout and batch normalization by variance shift (2018)', url: 'https://arxiv.org/abs/1801.05134' },
    { title: 'T. van Laarhoven: L2 regularization versus batch and weight normalization (2017)', url: 'https://arxiv.org/abs/1706.05350' },
  ],
};
