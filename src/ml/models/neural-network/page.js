const t = String.raw;

export default {
  slug: 'neural-network',
  title: 'Neural network',
  also: ['Multilayer perceptron', 'MLP', 'Feedforward network'],
  family: 'neural',
  level: 2,
  about: 'Layers of small units bend the data step by step, until a straight cut is enough to tell the classes apart.',
  idea: [
    'One unit does very little: it multiplies every number of a row by a weight, adds the products, and bends the sum with a fixed curve. A layer is many such units side by side, all looking at the same row.',
    'The next layer does not see the row itself, it sees what the units before it made of it. So each layer works with new columns that the net invented. The last layer draws straight borders in those columns, and in the original picture they look curved.',
    'At the start all weights are random and the answers are wrong. Each round asks for every single weight: would the error grow or shrink if it were a little larger? Backpropagation answers this for all weights together, in one walk from the last layer to the first. Then every weight moves a little, as a rule in the better direction.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'The weights are small random numbers. How small depends on the number of units, so that the signals neither die out nor explode on their way through the layers.', eq: ['layer', 'init'] },
    { id: 'forward', title: 'Forward', say: 'A row goes in on the left. Before that every column is brought to mean 0 and spread 1, so all weights and slopes belong to these scaled columns. Each layer multiplies, adds and bends. On the right come out the shares of the classes, or one number.', eq: ['layer', 'act'] },
    { id: 'loss', title: 'Measure the error', say: 'The answer is compared with the truth. One number says how bad it is, and this number shall fall.', eq: ['cross', 'square'] },
    { id: 'backward', title: 'Backward', say: 'The error of the last layer is known. Each layer hands its error back through the same weights it used on the way forward, and on the way the slope for every weight falls out.', eq: ['delta', 'slope'] },
    { id: 'step', title: 'Step', say: 'All weights move against their slope at the same time. How far, and whether earlier steps count too, is what the four ways differ in.', eq: ['step', 'batch', 'momentum', 'adam'] },
    { id: 'done', title: 'Trained', say: 'The rounds are used up. The weights stay as they are, and a new row only needs the walk forward.', eq: ['layer'] },
  ],
  math: [
    { id: 'layer', title: 'One layer', tex: t`Z^{l} = A^{l-1} W^{l} + \mathbf 1\, b^{l}, \qquad A^{l} = \varphi(Z^{l}), \qquad A^{0} = X`, say: 'All rows of a batch go through together, one row of the matrix for each. So W stands on the right and has one row for each input and one column for each unit. PyTorch and many books keep the same numbers turned over, one row for each unit, and write W a + b. The last layer leaves out the bend.', signs: [[t`A^{l} \in \mathbb R^{m \times n_l}`, 'what layer l gives: m rows, one column for each of its units'], [t`W^{l} \in \mathbb R^{n_{l-1} \times n_l}`, 'weights, one column for each unit'], [t`b^{l} \in \mathbb R^{1 \times n_l}`, 'one fixed number for each unit'], [t`\mathbf 1`, 'a column of m ones, it gives b to every row'], [t`\varphi`, 'the bend, used on every number alone'], ['z_1', 'in the run: the sum of unit 1 for the row on its way'], ['a_1', 'in the run: the same number after the bend'], ['X', 'the rows, each column brought to mean 0 and spread 1']] },
    { id: 'act', title: 'The bend and its slope', tex: t`\begin{array}{ll} \tanh(z) = \frac{e^{z} - e^{-z}}{e^{z} + e^{-z}} & \varphi'(z) = 1 - \tanh^2(z) \\ \mathrm{ReLU}(z) = \max(0, z) & \varphi'(z) = [\,z > 0\,] \\ \mathrm{GELU}(z) = z\,\Phi(z) & \varphi'(z) = \Phi(z) + z\,\phi(z) \\ \sigma(z) = \frac{1}{1 + e^{-z}} & \varphi'(z) = \sigma(z)\,(1 - \sigma(z)) \end{array}`, say: 'Without the bend two layers would be one: the product of two matrices is again a matrix. The slope decides how much error passes back. For the sigmoid it is never more than a quarter.', signs: [[t`\Phi, \phi`, 'bell curve: the share below z, and its height at z'], [t`[\,z > 0\,]`, '1 if z is above 0, otherwise 0']] },
    { id: 'cross', title: 'The error for classes', tex: t`p_{ic} = \frac{e^{z_{ic}}}{\sum_{k} e^{z_{ik}}}, \qquad \mathcal L = -\frac{1}{m} \sum_{i=1}^{m} \log p_{i,\,y_i}`, say: 'Softmax turns the last layer into shares that add up to 1. The cost of a row is small when the true class got a large share, and grows without limit when that share goes to 0.', signs: [[t`z_{ic}`, 'what the last layer gives row i for class c'], [t`p_{ic}`, 'share of class c for row i'], [t`y_i`, 'true class of row i'], [t`\mathcal L`, 'mean loss, the number that shall fall']] },
    { id: 'square', title: 'The error for numbers', tex: t`\mathcal L = \frac{1}{2m} \sum_{i=1}^{m} (z_i - t_i)^2, \qquad t_i = \frac{y_i - \bar y}{s_y}, \qquad \hat y_i = \bar y + s_y z_i`, say: 'The target is brought to mean 0 and spread 1 as well. The net learns on this scale, and its answers are turned back in the end.', signs: [['t_i', 'target of row i on the scale of the net'], [t`\bar y, s_y`, 'mean and spread of the target'], [t`\hat y_i`, 'prediction in the old units']] },
    { id: 'delta', title: 'The error goes back', tex: t`\Delta^{L} = \frac{1}{m}(P - Y), \qquad \Delta^{l} = \left( \Delta^{l+1}\, {W^{l+1}}^{\top} \right) \odot \varphi'(Z^{l})`, say: 'The error of a layer is the error of the layer after it, sent back through the weights and damped by the slope of the bend. For numbers put z in place of P and t in place of Y.', signs: [[t`\Delta^{l} = \partial \mathcal L / \partial Z^{l}`, 'error of layer l: m rows, one column for each of its units'], [t`\delta`, 'in the run: the number of the last layer for the true class, for one row alone, so m = 1'], ['P, Y', 'the shares, and a table with a 1 at each true class'], [t`\odot`, 'multiply number by number'], ['L', 'number of the last layer']] },
    { id: 'slope', title: 'The slope of every weight', tex: t`\frac{\partial \mathcal L}{\partial W^{l}} = {A^{l-1}}^{\top} \Delta^{l}, \qquad \frac{\partial \mathcal L}{\partial b^{l}} = \mathbf 1^{\top} \Delta^{l}`, say: 'What went into the weight times the error that came out of it, added up over the rows. If nothing went in, the weight is not to blame, and its slope is 0.', signs: [[t`\partial \mathcal L / \partial W^{l}`, 'a table as large as the weights themselves']] },
    { id: 'step', title: 'The step', tex: t`\theta \leftarrow \theta - \eta \left( \nabla \mathcal L(\theta) + \lambda \theta \right)`, say: 'All weights and fixed numbers stand in one long list. The term with λ pulls them towards 0.', signs: [[t`\theta`, 'all weights and fixed numbers'], [t`\eta`, 'learning rate'], [t`\lambda`, 'weight decay, 0 switches it off']] },
    { id: 'batch', title: 'The step with a few rows', tex: t`g_t = \frac{1}{|B_t|} \sum_{i \in B_t} \nabla \ell_i(\theta) + \lambda\theta, \qquad \theta \leftarrow \theta - \eta_t\, g_t, \qquad \eta_t = \frac{\eta}{2} \left( 1 + \cos \frac{\pi (t - 1)}{N} \right)`, say: 'A batch gives the right slope on average and a little noise on top. The falling rate lets this noise die away towards the end.', signs: [['t', 'number of the step, from 1 to N'], ['B_t', 'rows of batch t, new ones from a shuffled list'], [t`\ell_i`, 'loss of row i alone'], ['N', 'number of all steps'], [t`\eta_t`, 'learning rate at step t. It stays at η when the switch for the falling rate is off']] },
    { id: 'momentum', title: 'The step with momentum', tex: t`v \leftarrow \beta v + g_t, \qquad \theta \leftarrow \theta - \eta_t\, v`, say: 'Slopes that keep their direction add up, slopes that change sign cancel. On an even slope with β = 0.9 the steps grow to ten times their length.', signs: [['v', 'velocity, the faded sum of all slopes so far'], [t`\beta`, 'how much of it stays in each step']] },
    { id: 'adam', title: 'The step of Adam', tex: t`\begin{aligned} m &\leftarrow \beta_1 m + (1 - \beta_1)\, g_t, & s &\leftarrow \beta_2 s + (1 - \beta_2)\, g_t^2 \\ \hat m &= \frac{m}{1 - \beta_1^t}, & \hat s &= \frac{s}{1 - \beta_2^t}, \qquad \theta \leftarrow \theta - \eta_t\, \frac{\hat m}{\sqrt{\hat s} + \varepsilon} \end{aligned}`, say: 'The mean slope is divided by its usual size, for every weight alone. So each weight moves about as far as the learning rate says, no matter how steep its direction is.', signs: [['m', 'running mean of the slopes'], ['s', 'running mean of their squares'], ['t', 'number of the step, from 1'], [t`\beta_1, \beta_2`, '0.9 and 0.999'], [t`\varepsilon`, '0.00000001, against a division by 0']] },
    { id: 'init', title: 'The first weights', tex: t`w \sim \mathcal U(-r, r), \quad r = \sqrt{\frac{6}{n_{l-1} + n_l}} \;\text{(Xavier)}, \qquad w \sim \mathcal N\!\left(0, \frac{2}{n_{l-1}}\right) \;\text{(He)}`, say: 'The sums in front of the bend should be about as strong in every layer, and so should the errors on the way back. The first asks for the variance 1 through the units before, the second for 1 through the units after, and Xavier takes a middle. It stands here for tanh, sigmoid and the last layer. ReLU and GELU pass on about half of the signal, so He doubles the variance. The sigmoid is too flat for any of this: its errors still fade. The fixed numbers start at 0.', signs: [[t`\mathcal U(-r, r)`, 'evenly spread from −r to r, the variance is r²/3'], [t`\mathcal N(0, v)`, 'bell curve around 0 with the variance v'], [t`n_{l-1}, n_l`, 'units before and after these weights']] },
  ],
  derive: [
    { tex: t`\mathcal L = \frac{1}{m} \sum_{i=1}^{m} \ell\!\left( z_i^{L} \right), \qquad z_{ik}^{l} = \sum_{j=1}^{n_{l-1}} a_{ij}^{l-1} w_{jk}^{l} + b_k^{l}, \qquad a_{ik}^{l} = \varphi(z_{ik}^{l})`, say: 'The whole net, written for single numbers: row i, unit j of the layer before, unit k of this layer.' },
    { tex: t`\delta_{ik}^{l} := \frac{\partial \mathcal L}{\partial z_{ik}^{l}}`, say: 'Give a name to the slope of the loss for the sum in front of the bend. Everything else follows from it.' },
    { tex: t`\frac{\partial \mathcal L}{\partial w_{jk}^{l}} = \sum_{i=1}^{m} \frac{\partial \mathcal L}{\partial z_{ik}^{l}}\, \frac{\partial z_{ik}^{l}}{\partial w_{jk}^{l}} = \sum_{i=1}^{m} \delta_{ik}^{l}\, a_{ij}^{l-1}, \qquad \frac{\partial \mathcal L}{\partial b_k^{l}} = \sum_{i=1}^{m} \delta_{ik}^{l}`, say: 'The chain rule. The weight from j to k touches the loss only through the sum of unit k, once in each row, and there it is multiplied by what unit j gave.' },
    { tex: t`\underbrace{\frac{\partial \mathcal L}{\partial W^{l}}}_{n_{l-1} \times n_l} = \underbrace{{A^{l-1}}^{\top}}_{n_{l-1} \times m}\; \underbrace{\Delta^{l}}_{m \times n_l}, \qquad \underbrace{\frac{\partial \mathcal L}{\partial b^{l}}}_{1 \times n_l} = \underbrace{\mathbf 1^{\top}}_{1 \times m}\; \underbrace{\Delta^{l}}_{m \times n_l}`, say: 'The same for all weights of the layer in one product. The sum over the rows is the inner side of the product, and the shape is that of W.' },
    { tex: t`\frac{\partial p_{c}}{\partial z_k} = p_c \left( [c = k] - p_k \right)`, say: 'Now the last layer, for one row. This is the quotient rule on softmax: a share grows with its own z and shrinks with every other.' },
    { tex: t`\frac{\partial \ell}{\partial z_k} = -\frac{1}{p_y}\, \frac{\partial p_y}{\partial z_k} = -\left( [y = k] - p_k \right) = p_k - [y = k]`, say: 'The logarithm brings a division by the share, and the share cancels. What is left is share minus truth.' },
    { tex: t`\ell = \tfrac12 (z - t)^2 \;\Longrightarrow\; \frac{\partial \ell}{\partial z} = z - t`, say: 'For numbers it is prediction minus truth. Both losses give the same simple form, one good reason to pair them with these last layers.' },
    { tex: t`\Delta^{L} = \frac{1}{m} (P - Y) \quad\text{or}\quad \Delta^{L} = \frac{1}{m} (z - t)`, say: 'All rows together. The division by m comes from the mean.' },
    { tex: t`\delta_{ik}^{l} = \sum_{q=1}^{n_{l+1}} \frac{\partial \mathcal L}{\partial z_{iq}^{l+1}}\, \frac{\partial z_{iq}^{l+1}}{\partial a_{ik}^{l}}\, \frac{\partial a_{ik}^{l}}{\partial z_{ik}^{l}} = \sum_{q=1}^{n_{l+1}} \delta_{iq}^{l+1}\, w_{kq}^{l+1}\, \varphi'(z_{ik}^{l})`, say: 'A hidden unit reaches the loss through every unit q of the next layer. The chain rule adds up all these roads.' },
    { tex: t`\underbrace{\Delta^{l}}_{m \times n_l} = \Big( \underbrace{\Delta^{l+1}}_{m \times n_{l+1}}\; \underbrace{{W^{l+1}}^{\top}}_{n_{l+1} \times n_l} \Big) \odot \underbrace{\varphi'(Z^{l})}_{m \times n_l}`, say: 'In matrices: back through the transposed weights, then times the slope of the bend. Start at the last layer, repeat until the first. That is backpropagation.' },
    { tex: t`\Delta^{1} = \Big( \cdots \big( \Delta^{L} {W^{L}}^{\top} \odot \varphi'(Z^{L-1}) \big) {W^{L-1}}^{\top} \cdots \Big) \odot \varphi'(Z^{1}), \qquad \lVert \Delta^{1} \rVert \le \lVert \Delta^{L} \rVert \prod_{l=2}^{L} \lVert W^{l} \rVert\, \max |\varphi'|`, say: 'Written out, the first layer gets a product of many factors, and the right side is its upper limit. The length of W is the most by which it can stretch a row. If the factors are below 1 the gradient fades with every layer, if they are above 1 it may explode. The slope of the sigmoid alone brings at most one quarter for each layer.' },
    { tex: t`\operatorname{Var}(z_k^{l}) = \sum_{j=1}^{n_{l-1}} \operatorname{Var}(a_j^{l-1} w_{jk}^{l}) = n_{l-1} \operatorname{Var}(w^{l})\, \mathbb E\big[(a^{l-1})^2\big] \approx n_{l-1} \operatorname{Var}(w^{l}) \operatorname{Var}(z^{l-1}) \;\Longrightarrow\; \operatorname{Var}(w^{l}) = \frac{1}{n_{l-1}}`, say: 'Now the first weights. They are drawn apart from each other around 0, so the variances add up. Around 0 the tanh is nearly the line a = z. Then the sums are as strong as those of the layer before when the factor in front is 1.' },
    { tex: t`\operatorname{Var}(\delta_k^{l-1}) \approx n_l \operatorname{Var}(w^{l}) \operatorname{Var}(\delta^{l}) \;\Longrightarrow\; \operatorname{Var}(w^{l}) = \frac{1}{n_l}, \qquad \text{between both: } \frac{2}{n_{l-1} + n_l} = \frac{r^2}{3} \;\Longrightarrow\; r = \sqrt{\frac{6}{n_{l-1} + n_l}}`, say: 'The same sum on the way back runs over the units after the weight, so it asks for another number. Xavier puts the mean of both counts below the line. Numbers spread evenly from −r to r have the variance r²/3, which gives r.' },
    { tex: t`\varphi = \mathrm{ReLU}: \quad \mathbb E\big[(a^{l-1})^2\big] = \tfrac12 \operatorname{Var}(z^{l-1}) \;\Longrightarrow\; \operatorname{Var}(w^{l}) = \frac{2}{n_{l-1}}`, say: 'The sums lie evenly around 0, and ReLU sets the lower half to 0. Half of the square is lost, so the variance has to be twice as large. That is the start of He. For GELU the share that stays is 0.42 instead of a half, when the sums have the spread 1.' },
    { tex: t`\text{forward: } A^{l-1} W^{l} \qquad \text{backward: } \Delta^{l} {W^{l}}^{\top}, \;\; {A^{l-1}}^{\top} \Delta^{l} \qquad\Rightarrow\qquad \text{at most } 3\, m \sum_{l} n_{l-1} n_l \text{ products}`, say: 'One product of matrices on the way there, two of the same size on the way back. So the slopes of all weights cost about twice as much as the answer itself. Trying each weight alone would cost one whole forward pass for every weight.' },
    { tex: t`v_t = \sum_{r=1}^{t} \beta^{\,t-r} g_r, \qquad g_r = g \;\Longrightarrow\; v_t = \frac{1 - \beta^{t}}{1 - \beta}\, g \;\to\; \frac{g}{1 - \beta}`, say: 'Momentum, unrolled. Old slopes fade by β with each step. While the slope g stays the same, this is a geometric series.' },
    { tex: t`\mathbb E[m_t] = (1 - \beta_1) \sum_{r=1}^{t} \beta_1^{\,t-r}\, \mathbb E[g_r] = (1 - \beta_1^{t})\, \mathbb E[g]`, say: 'Adam starts its means at 0, so they are too small in the first steps, by exactly this factor when the slopes do not change. Dividing by it puts them right. The squares work the same way.' },
  ],
  flow: {
    tex: t`\begin{aligned} \frac{d\theta}{dt} &= -\nabla \mathcal L(\theta) \;\Longrightarrow\; \frac{d\mathcal L}{dt} = -\lVert \nabla \mathcal L \rVert^2 \le 0 \\ \frac{d^2\theta}{dt^2} + c\, \frac{d\theta}{dt} &= -\nabla \mathcal L(\theta) \\ \frac{du}{dt} &= 2u\,(s - u) \;\Longrightarrow\; u(t) = \frac{s}{1 + (s/u_0 - 1)\, e^{-2st}} \end{aligned}`,
    say: 'With shorter and shorter steps the training becomes a flow. The weights run downhill, and the loss falls as fast as the squared length of the gradient, so it can never rise. Gradient descent is Euler\'s method for this first equation, with steps of length η. Momentum is the second one: a ball with mass that rolls through friction. Its steps have the length √η, so the same number of steps gets further. For a net with bends nobody knows a general formula for the solution. It can be solved for a toy net with one weight a, then one weight b, no bend, equal weights at the start, and the loss ½(s − ab)²: the product u = ab follows the third equation. It hardly moves for a long time, then rises quickly, then settles at the goal s. From 0.01 to half of s = 1 the formula gives the time 2.298, and steps of 0.01 need 2.31. For s = 3 it takes only 0.95, so here a strong pattern is learned before a weak one. Real nets often look alike: the loss lies flat for a while and then drops.',
    signs: [['t', 'time of the flow: the number of steps times η, in the second equation times the square root of η'], ['c', 'friction: 1 minus β, divided by the square root of η'], ['u', 'product of the two weights of the toy net'], ['s', 'the value that u should have'], ['u_0', 'its value at the start']],
  },
  ways: {
    adam: { say: 'Each weight has its own step length, worked out from the slopes it has seen. That makes the learning rate easy to choose.', good: 'Works with the same rate on very different data and nets.', bad: 'Keeps two more numbers for every weight, and the noise of small batches weighs more in flat directions.' },
    momentum: { say: 'Small batches as before, but every step takes 0.9 of the last one along. The path becomes smoother and much longer.', good: 'Gets through long flat valleys. In 1,000 runs on Spirals 68 of 100 got 97 % or more of the held-out rows right. Plain small batches never got that far.', bad: 'It rolls past the goal and swings back. About a quarter of the runs on Spirals got stuck at 75 % or less. With a rate that is too long it swings up instead.' },
    batch: { say: 'The rows are shuffled in every round and cut into batches. Each batch gives a rough slope and one step.', good: 'Many steps for one look at the rows, and the noise can shake the weights out of flat spots.', bad: 'The path trembles. The rate has to fall towards the end, or the trembling stays.' },
    descent: { say: 'Every step looks at all rows and follows the exact slope. This is the way that the formulas describe most directly.', good: 'A smooth path, the same again from the same start, and while the rate is small enough the loss falls in every step. Only weight decay can push it up a little.', bad: 'One round is one step. On Moons, 150 rounds at the rate 0.1 get 89 % of the held-out rows right, where small batches get 99 %, on average over 100 runs.' },
  },
  cost: { train: t`O(T\, n \sum_l n_{l-1} n_l)`, predict: t`O(\sum_l n_{l-1} n_l)`, memory: t`O(\sum_l n_{l-1} n_l + |B| \sum_l n_l)`, say: 'T rounds over n rows, and for each row about three products for every weight. Between forward and backward the net has to keep what every unit gave, for all rows of the batch. An answer is one walk forward.' },
  good: [
    'It invents its own columns. Circles cannot be cut by a straight line, but with only three hidden units 9 of 10 runs, out of 1,000, got 98 % or more of the held-out rows right.',
    'The same recipe works for classes and for numbers, only the last layer and the loss change.',
    'It learns row by row, so the table may be larger than the memory.',
    'The slopes come out exactly and cheaply, however the layers are put together.',
  ],
  bad: [
    'Another start gives another net. On Spirals with two layers of 12 units, 1,000 starts with Adam gave between 58 % and 100 % on the same held-out rows, and half of them 81 % or less.',
    'The weights cannot be read. No single one of them says why a row got its class.',
    'It has many settings, and a bad learning rate alone can ruin the result.',
    'It is sure of itself where it knows nothing. Trained on Moons and asked at a distance of 20, far from every row, it gave one class more than 99 % in 98 of 100 directions.',
  ],
  mistakes: [
    'Columns on very different scales. The largest one then drives all units. Here every column is brought to mean 0 and spread 1 first.',
    'Starting all weights at 0. All units of a layer then get the same slope and stay copies of each other. With tanh, ReLU and GELU the weights do not move at all.',
    'A sigmoid in every layer of a deep net. With four hidden layers of 32 units on Moons the first weights began with a slope about 240 times shorter than the last ones, in the middle of 1,000 starts. With tanh both were about equal.',
    'Too few layers for the task. On Spirals one layer of 12 units gets 73 % of the held-out rows right, two layers 86 %, three layers 96 %, on average over 300 runs.',
    'Blaming the way when the rate is wrong. Gradient descent on Moons climbs from 89 % to more than 99 % when its rate goes from 0.1 to 1, on average over 100 runs.',
    'Stopping by the loss of the training rows. It can keep falling while the net already learns the noise. Only held-out rows show when to stop.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
angle, y = rng.uniform(0, np.pi, 300), np.arange(300) % 2
X = np.column_stack([np.cos(angle), np.sin(angle)])
X[y == 1] = [1, 0.5] - X[y == 1]                       # the second moon
X += rng.normal(scale=0.1, size=X.shape)
Z, Y = (X - X.mean(0)) / X.std(0), np.eye(2)[y]

sizes = [2, 12, 12, 2]                                 # W: one row for each input, one column for each unit
W = [rng.normal(scale=np.sqrt(2 / (i + o)), size=(i, o)) for i, o in zip(sizes, sizes[1:])]
b = [np.zeros(o) for o in sizes[1:]]

def forward(Z):
    A = [Z]
    for l in range(len(W)):
        S = A[-1] @ W[l] + b[l]
        A.append(np.tanh(S) if l < len(W) - 1 else S)
    P = np.exp(A[-1] - A[-1].max(1, keepdims=True))
    return A, P / P.sum(1, keepdims=True)

def backward(A, P):
    D, slopes = (P - Y) / len(Y), []                   # the error of the last layer
    for l in reversed(range(len(W))):
        slopes.insert(0, (A[l].T @ D, D.sum(0)))
        if l > 0:
            D = (D @ W[l].T) * (1 - A[l] ** 2)         # back through weights and tanh
    return slopes

# Is the slope of one weight right? Move it a little and look at the loss
loss = lambda: -np.log(forward(Z)[1][np.arange(300), y]).mean()
slope = backward(*forward(Z))[0][0][1, 3]
W[0][1, 3] += 1e-5; up = loss()
W[0][1, 3] -= 2e-5; down = loss()
W[0][1, 3] += 1e-5
print('slope', slope, 'by trying', (up - down) / 2e-5)

for step in range(500):
    for l, (dW, db) in enumerate(backward(*forward(Z))):
        W[l] -= 1.0 * dW
        b[l] -= 1.0 * db

answer = float((forward(Z)[1].argmax(1) == y).mean())
print('loss', loss(), 'right', answer)`,
    library: `import numpy as np
import torch

rng = np.random.default_rng(0)
angle, y = rng.uniform(0, np.pi, 300), np.arange(300) % 2
X = np.column_stack([np.cos(angle), np.sin(angle)])
X[y == 1] = [1, 0.5] - X[y == 1]
X += rng.normal(scale=0.1, size=X.shape)

Z = torch.tensor((X - X.mean(0)) / X.std(0), dtype=torch.float32)
truth = torch.tensor(y).long()

torch.manual_seed(0)                                   # PyTorch has a start of its own, not Xavier
net = torch.nn.Sequential(
    torch.nn.Linear(2, 12), torch.nn.Tanh(),           # its weight is 12 x 2, the W of the formulas turned over
    torch.nn.Linear(12, 12), torch.nn.Tanh(),
    torch.nn.Linear(12, 2),
)
loss_of = torch.nn.CrossEntropyLoss()                  # softmax is inside
walk = torch.optim.SGD(net.parameters(), lr=1.0)

for step in range(500):
    walk.zero_grad()
    loss = loss_of(net(Z), truth)
    loss.backward()
    walk.step()

answer = (net(Z).argmax(1) == truth).double().mean().item()
print('loss', loss.item(), 'right', answer)`,
    libraryName: 'PyTorch',
    way: 'descent',
    params: { depth: 2, width: 12, act: 'tanh', rate: 1, rounds: 500 },
    same: 'score',
    gives: 'accuracy',
    near: 0.01,
  },
  stage: { sets: ['moons', 'circles', 'xor', 'spirals', 'curve', 'penguins', 'digits'], set: 'moons', way: 'adam', show: [0, 1], views: ['plane', 'net', 'bars:slopes', 'values'], params: {} },
  large: { server: 'moons-large', gpu: 'fashion-mnist' },
  related: ['logistic-regression', 'backpropagation', 'convolutional-network', 'adam-family', 'loss-functions', 'batch-norm-and-dropout'],
  sources: [
    { title: 'D. Rumelhart, G. Hinton, R. Williams: Learning representations by back-propagating errors (1986)', url: 'https://doi.org/10.1038/323533a0' },
    { title: 'X. Glorot, Y. Bengio: Understanding the difficulty of training deep feedforward neural networks (2010)', url: 'https://proceedings.mlr.press/v9/glorot10a.html' },
    { title: 'K. He and others: Delving deep into rectifiers (2015)', url: 'https://arxiv.org/abs/1502.01852' },
    { title: 'D. Kingma, J. Ba: Adam, a method for stochastic optimization (2014)', url: 'https://arxiv.org/abs/1412.6980' },
    { title: 'A. Saxe, J. McClelland, S. Ganguli: Exact solutions to the nonlinear dynamics of learning in deep linear neural networks (2013)', url: 'https://arxiv.org/abs/1312.6120' },
  ],
};
