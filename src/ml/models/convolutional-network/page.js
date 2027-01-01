const t = String.raw;

export default {
  slug: 'convolutional-network',
  title: 'Convolutional network',
  also: ['CNN', 'ConvNet'],
  family: 'neural',
  level: 2,
  about: 'Small filters walk over a picture and look for the same pattern at every place. Here it learns to read digits.',
  idea: [
    'A picture is a table of numbers, one for each pixel. A plain net gives every pixel a weight of its own, so a stroke that it learned on the left means nothing to it on the right.',
    'A filter is a small square of weights, here 3 × 3. It is laid on one corner of the picture, multiplies the nine pixels below it by its weights, and adds the products up. Then it moves one pixel on and does the same with the same weights. The sums form a new picture, the map of this filter. It is bright where the filter found its pattern.',
    'Pooling keeps one number of four neighbours, so the map becomes smaller and a stroke may lie a little off. A second layer of filters walks over the maps and looks for patterns of patterns. At the end one dense layer turns what was found into shares of the classes.',
    'Nobody draws the filters. They start as random numbers, and the slopes of the loss shape them like all other weights.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'The filters are random, and the net can only guess. One tenth of the training rows is put aside: the net never learns from them, they test it after every round.', eq: ['conv'] },
    { id: 'walk', title: 'The filter walks', say: 'The lit pixels are multiplied by the weights of the filter, and the sum goes into one cell of its map. At the rim the filter hangs over the edge, and the missing pixels count as 0. The large matrix shows the same walk as one product: each place is a row, and every row holds the same nine numbers.', eq: ['conv', 'matrix'] },
    { id: 'pool', title: 'Bend and pool', say: 'ReLU sets all sums below 0 to 0. Then each square of 2 × 2 cells becomes one cell. The second layer does the same with the smaller maps and twice as many filters.', eq: ['pool', 'mean', 'deep'] },
    { id: 'decide', title: 'Decide', say: 'All cells that are left go into one dense layer, which gives a share to every digit. The loss is large when the true digit got a small share.', eq: ['loss'] },
    { id: 'back', title: 'Backward', say: 'The loss sends an error to every cell of every map. A filter weight was used at all places, so its slope is the sum over all places.', eq: ['slope', 'input'] },
    { id: 'step', title: 'Step', say: 'After each batch all weights move against their slope. The picture shows the net after whole rounds, with the filters as they are then.', eq: ['adam', 'momentum', 'batch'] },
    { id: 'done', title: 'Trained', say: 'Look at the filters: some became edges, light on one side and dark on the other. The last picture shows which pixels decided, and which rows are still read wrong.', eq: ['loss', 'why'] },
  ],
  math: [
    { id: 'conv', title: 'One cell of a map', tex: t`z_{k,r,c} = b_k + \sum_{u=0}^{K-1} \sum_{v=0}^{K-1} w_{k,u,v}\; x_{r+u-P,\; c+v-P}`, say: 'The same weights for every place r, c. Books call this a cross-correlation, because a true convolution turns the filter upside down first. Since the weights are learned, both can express the same maps.', signs: [['k', 'number of the filter'], ['r', 'row of the cell'], ['c', 'column of the cell'], ['z', 'the sum, one cell of map k'], [t`w_{k,u,v}`, 'weights of filter k, K × K of them'], ['b_k', 'one fixed number for each filter'], ['x', 'the picture, 0 outside its rim'], ['P', t`width of the rim, $(K-1)/2$: the map is as large as the picture`]] },
    { id: 'matrix', title: 'The same as one matrix', tex: t`\underbrace{z_k}_{HW \times 1} = \underbrace{C(w_k)}_{HW \times HW}\; \underbrace{x}_{HW \times 1} + b_k \mathbf 1, \qquad C(w)_{(r,c),(i,j)} = \begin{cases} w_{\,i-r+P,\; j-c+P} & \text{if the filter reaches } (i,j) \\ 0 & \text{otherwise} \end{cases}`, say: 'Write the picture as one long column. Then a convolution is a dense layer in which most weights are 0 and the rest are shared. For 8 × 8 pixels the matrix has 4,096 cells. Only 484 of them are in use, and they hold 9 different numbers.', signs: [[t`H, W`, 'height and width of the picture'], [t`C(w_k)`, 'the matrix built from the few weights of filter k'], ['(i,j)', 'a pixel']] },
    { id: 'pool', title: 'Bend, then keep the greatest', tex: t`a_{k,r,c} = \max(0,\, z_{k,r,c}), \qquad m_{k,i,j} = \max_{0 \le s,t \le 1} a_{k,\; 2i+s,\; 2j+t}`, say: 'The pool asks whether the pattern was there at all, and forgets where exactly in the 2 × 2 cells. It has no weights.', signs: [['z', 'sum of the filter'], ['a', 'the same after the bend'], ['m', 'map after pooling, half as high and half as wide']] },
    { id: 'mean', title: 'Bend, then take the mean', tex: t`a_{k,r,c} = \max(0,\, z_{k,r,c}), \qquad m_{k,i,j} = \frac14 \sum_{s=0}^{1} \sum_{t=0}^{1} a_{k,\; 2i+s,\; 2j+t}`, say: 'The mean keeps how much of the pattern was there. A single strong answer gets weaker, because its neighbours count as much.', signs: [['z', 'sum of the filter'], ['a', 'the same after the bend'], ['m', 'map after pooling']] },
    { id: 'deep', title: 'The second layer', tex: t`z'_{k,r,c} = b'_k + \sum_{q=1}^{F} \sum_{u,v} w'_{k,q,u,v}\; m_{q,\; r+u-P,\; c+v-P}`, say: 'Now the input is a stack of F maps, and each filter has one square of weights for each of them. After the first pooling one cell stands for 2 × 2 pixels, so these filters see a larger part of the picture.', signs: [['q', 'number of the map that goes in'], ['F', 'filters of the first layer'], [t`w'_{k,q,u,v}`, t`weights of the second layer, $2F \times F \times K \times K$`]] },
    { id: 'loss', title: 'Shares and loss', tex: t`p_j = \frac{e^{o_j}}{\sum_l e^{o_l}}, \qquad \mathcal L = -\log p_y`, say: 'The dense layer gives one number for each class, softmax makes shares of them. For a batch the mean over its rows is taken.', signs: [['o_j', 'output for class j'], ['p_j', 'its share'], ['p_y', 'share of the true class'], [t`\mathcal L`, 'loss of one row, and for many rows their mean']] },
    { id: 'slope', title: 'The slope of a shared weight', tex: t`g_{k,u,v} = \frac{\partial \mathcal L}{\partial w_{k,u,v}} = \sum_{r} \sum_{c} \delta_{k,r,c}\; x_{r+u-P,\; c+v-P}, \qquad \frac{\partial \mathcal L}{\partial b_k} = \sum_{r,c} \delta_{k,r,c}`, say: 'Error times input, added up over every place where the weight was used. It is again a walk over the picture, this time with the map of errors.', signs: [['g', 'slope of one weight'], ['k', 'number of the filter'], [t`\delta_{k,r,c} = \partial \mathcal L / \partial z_{k,r,c}`, 'error of one cell of map k']] },
    { id: 'input', title: 'The error for the layer before', tex: t`\frac{\partial \mathcal L}{\partial x_{i,j}} = \sum_{k} \sum_{u,v} w_{k,u,v}\; \delta_{k,\; i-u+P,\; j-v+P}, \qquad \frac{\partial \mathcal L}{\partial x} = \sum_k C(w_k)^{\top} \delta_k`, say: 'Backward the filter walks turned by 180 degrees over the errors. This is the transposed matrix, without ever writing it down.', signs: [['x', 'what went into the layer: pixels, or cells of the maps before'], [t`C(w_k)^{\top}`, 'the large matrix with rows and columns swapped']] },
    { id: 'why', title: 'Which pixels decided', tex: t`D_{i,j} = \frac{\partial\, (o_{\text{first}} - o_{\text{second}})}{\partial x_{i,j}}`, say: 'The weights stand still, and the slope goes one step further back, to the picture itself. Where D is above 0, a little more ink makes the lead of the winning digit larger. Where it is below 0, it helps the runner-up. Look at the strong pixels: on blank paper the four cells of a pool are often equal, and then one of them gets the whole slope by chance.', signs: [['D', 'as large as the picture, one slope for each pixel'], [t`o_{\text{first}}`, 'greatest output'], [t`o_{\text{second}}`, 'the next one']] },
    { id: 'batch', title: 'The step with a few rows', tex: t`\theta \leftarrow \theta - \eta_t\, g_t, \qquad \eta_t = \frac{\eta}{2} \left( 1 + \cos \frac{\pi t}{N} \right)`, say: 'The batch gives a rough slope for all weights. The rate falls along a cosine until it is almost 0 at the last step N.', signs: [[t`\theta`, 'all filters, fixed numbers and dense weights in one list'], [t`\eta`, 'learning rate'], ['g_t', 'mean slope over the rows of batch t']] },
    { id: 'momentum', title: 'The step with momentum', tex: t`v \leftarrow 0.9\, v + g_t, \qquad \theta \leftarrow \theta - \eta_t\, v`, say: 'What many batches agree on adds up in v, what differs from batch to batch cancels.', signs: [['v', 'velocity, as long as the list of weights'], [t`\eta`, 'learning rate']] },
    { id: 'adam', title: 'The step of Adam', tex: t`\theta \leftarrow \theta - \eta_t\, \frac{\hat m}{\sqrt{\hat s} + \varepsilon}, \qquad m \leftarrow 0.9\, m + 0.1\, g_t, \quad s \leftarrow 0.999\, s + 0.001\, g_t^2`, say: 'Mean slope divided by its usual size. A weight of the first layer collects its slope from 64 places, a dense weight from one. The division brings both to steps of similar length.', signs: [[t`\eta`, 'learning rate'], [t`\hat m, \hat s`, t`m and s divided by $1 - 0.9^t$ and $1 - 0.999^t$, because both start at 0`]] },
  ],
  derive: [
    { tex: t`z_{(r,c)} = b + \sum_{i=1}^{H} \sum_{j=1}^{W} A_{(r,c),(i,j)}\; x_{i,j}`, say: 'Start with a dense layer that turns a picture into a map of the same size. Each cell has its own weight for each pixel: $(HW)^2$ weights.' },
    { tex: t`A_{(r,c),(i,j)} = 0 \;\text{ unless }\; 0 \le i - r + P < K \;\text{ and }\; 0 \le j - c + P < K`, say: 'First demand: a cell looks only at the K × K pixels around its own place. Neighbours belong together, far pixels do not.' },
    { tex: t`A_{(r+s,\,c+t),(i+s,\,j+t)} = A_{(r,c),(i,j)} \;\;\Longrightarrow\;\; A_{(r,c),(i,j)} = w_{\,i-r+P,\; j-c+P}`, say: 'Second demand: a pattern means the same wherever it stands. Then a weight may depend only on the distance between pixel and cell.' },
    { tex: t`u = i - r + P, \quad v = j - c + P \;\;\Longrightarrow\;\; z_{r,c} = b + \sum_{u=0}^{K-1} \sum_{v=0}^{K-1} w_{u,v}\; x_{r+u-P,\; c+v-P}`, say: 'Count by the place inside the filter and not by the pixel. That is the convolution. Two demands turned $(HW)^2$ weights into $K^2$.' },
    { tex: t`x'_{i,j} = x_{i-s,\,j-t} \;\;\Longrightarrow\;\; z'_{r,c} = b + \sum_{u,v} w_{u,v}\, x_{r-s+u-P,\; c-t+v-P} = z_{r-s,\;c-t}`, say: 'Move the picture, and the map moves with it. This holds away from the rim. The pooling and the dense layer after it only hold it roughly.' },
    { tex: t`\delta_{k,r,c} := \frac{\partial \mathcal L}{\partial z_{k,r,c}}, \qquad \frac{\partial z_{k,r,c}}{\partial w_{k',u,v}} = [k = k']\; x_{r+u-P,\; c+v-P}, \qquad \frac{\partial z_{k,r,c}}{\partial b_{k'}} = [k = k']`, say: 'Now backward. The sum is linear in the weights, so its slope by a weight is the pixel that this weight was multiplied by.' },
    { tex: t`\frac{\partial \mathcal L}{\partial w_{k,u,v}} = \sum_{r=1}^{H} \sum_{c=1}^{W} \frac{\partial \mathcal L}{\partial z_{k,r,c}}\; \frac{\partial z_{k,r,c}}{\partial w_{k,u,v}} = \sum_{r,c} \delta_{k,r,c}\; x_{r+u-P,\; c+v-P}`, say: 'The chain rule adds up every road from the weight to the loss. A shared weight has one road for each place, and that is the only difference to a dense layer.' },
    { tex: t`C(w) = \sum_{u,v} w_{u,v}\, S_{u,v} \;\;\Longrightarrow\;\; \frac{\partial \mathcal L}{\partial w_{u,v}} = \Big\langle \underbrace{\delta\, x^{\top}}_{\partial \mathcal L / \partial A},\; S_{u,v} \Big\rangle = \delta^{\top} S_{u,v}\, x`, say: 'The same with matrices. $S_{u,v}$ has a 1 wherever weight u, v stands and 0 elsewhere. The dense layer would get the slope $\\delta x^{\\top}$, and sharing adds up its cells that hold the same weight.' },
    { tex: t`\frac{\partial z_{k,r,c}}{\partial x_{i,j}} = w_{k,\; i-r+P,\; j-c+P}, \qquad u = i - r + P \;\Leftrightarrow\; r = i - u + P`, say: 'For the layer before, ask which cells pixel i, j went into, and with which weight. Solve the index for the cell.' },
    { tex: t`\frac{\partial \mathcal L}{\partial x_{i,j}} = \sum_{k} \sum_{r,c} \delta_{k,r,c}\; w_{k,\; i-r+P,\; j-c+P} = \sum_k \sum_{u,v} w_{k,u,v}\; \delta_{k,\; i-u+P,\; j-v+P}`, say: 'The signs in front of u and v are now minus: the filter runs backward in both directions. In code it is turned around, and then the same forward function is used.' },
    { tex: t`\frac{\partial \mathcal L}{\partial z_{k,r,c}} = [\,z_{k,r,c} > 0\,]\; \frac{\partial \mathcal L}{\partial a_{k,r,c}}, \qquad \frac{\partial \mathcal L}{\partial a_{k,\,2i+s,\,2j+t}} = \begin{cases} [(s,t) = \operatorname{argmax}]\; \dfrac{\partial \mathcal L}{\partial m_{k,i,j}} & \text{greatest} \\[2ex] \dfrac14\, \dfrac{\partial \mathcal L}{\partial m_{k,i,j}} & \text{mean} \end{cases}`, say: 'Bend and pool have no weights, they only pass the error on. ReLU lets it through where the sum was above 0. The greatest cell takes the whole error and its three neighbours none, the mean gives each a quarter.' },
    { tex: t`\frac{\partial \mathcal L}{\partial o_j} = p_j - [\,j = y\,]`, say: 'The walk back begins here, at the last layer: share minus truth, as for every net with softmax.' },
    { tex: t`\underbrace{F (K^2 + 1)}_{80} + \underbrace{2F\, (F K^2 + 1)}_{1168} + \underbrace{\left( 2F \cdot \tfrac H4 \cdot \tfrac W4 + 1 \right) \cdot 10}_{650} = 1898`, say: 'All weights of the net on this page, with F = 8 filters of 3 × 3. One dense layer from the picture to a single map of the same size would already need 4,096.' },
  ],
  flow: {
    tex: t`\begin{aligned} \frac{d\theta}{dt} &= -\nabla \mathcal L(\theta) \quad\longrightarrow\quad \theta_{n+1} = \theta_n - \eta\, \nabla \mathcal L(\theta_n) \\[1ex] \frac{\partial x}{\partial t} &= \frac{\partial^2 x}{\partial i^2} + \frac{\partial^2 x}{\partial j^2} \quad\longrightarrow\quad x_{n+1} = \begin{bmatrix} 0 & \tau & 0 \\ \tau & 1 - 4\tau & \tau \\ 0 & \tau & 0 \end{bmatrix} * x_n \end{aligned}`,
    say: 'Two equations live here. The first is the training: gradient descent on all rows is a chain of Euler steps along the flow that runs straight downhill, with the learning rate as the length of a step. On 500 digits, 10 steps of 0.2 and 40 steps of 0.05 cover the same time. Over four starts the first end 0.21 to 1.36 away from the weights that 160 very small steps reach, the second only 0.02 to 0.11. The second is the filter itself. Take this fixed 3 × 3 filter and use it again and again: each pass is one Euler step of the heat equation, and the ink spreads like warmth in a plate. On a digit, 10 passes with τ = 0.1 differ by at most 0.015 from the exact solution at time 1, and 20 passes with τ = 0.05 by 0.007. Above τ = 0.25 the steps are too long. With 0.3 the numbers grow beyond 100,000 within 60 passes. A learned filter has no such equation behind it, it takes whatever shape lowers the loss.',
    signs: [['t', 'time of the flow: learning rate times steps, or τ times passes'], [t`\tau`, 'length of one step of the heat equation'], ['*', 'the filter walks over the picture'], [t`\theta`, 'all weights of the net']],
  },
  ways: {
    adam: { say: 'Running means of the slope and of its square give every weight a step of its own length.', good: 'Little to tune: with the rate 0.005 it read 97.1 % of the held-out digits on average over ten starts.', bad: 'It is slower at first. In runs of only three rounds it got 87.6 %, momentum 93.1 %.' },
    momentum: { say: 'The step keeps nine tenths of the one before. Seen as an equation, it is a ball with mass that rolls down the loss and is slowed by friction.', good: 'The quickest of the three here, and the same score in the end: 97.2 % of the held-out digits after 15 rounds.', bad: 'Long steps need the falling rate. At 0.1 it reached 97.5 % with it, the mean of 30 starts, and 93.4 % with a rate that stays the same. The worst of these had 82 %.' },
    batch: { say: 'Each batch of 32 rows gives one rough slope and one step straight against it.', good: 'The plainest rule with no memory at all, and it still reaches 96.7 %.', bad: 'It needs a much larger rate, 0.2 here, and has to be tuned again for every new net.' },
  },
  cost: { train: t`O(T\, n\, HW K^2 F^2)`, predict: t`O(HW K^2 F^2)`, memory: t`O(K^2 F^2 + |B|\, HW F)`, say: 'The weights are few, the work is not: each of them is used at every place. The maps of all rows in a batch are kept until the walk back, and for large pictures they need far more memory than the filters.' },
  good: [
    'Few weights for much picture. The eight filters of the first layer have 80 numbers, however large the picture is.',
    'What it learns at one place it knows at all places. With every digit moved one column to the right it still read 63 %, a dense net with as many weights only 44 %. Both are means of 30 starts.',
    'It can say where it looked. The slope by the pixels costs one walk back.',
    'More filters help for long: 1 filter reads 63 % of the held-out digits, 2 read 85 %, 4 read 93 %, 8 read 97 %, and 16 read 98 %.',
  ],
  bad: [
    'It trusts that neighbours belong together. With the 64 columns in a shuffled order it falls from 97 % to 95 %, and the dense net with 96 % is ahead.',
    'Moving is not free. The digits of the training set all stand in the middle, and one column to the side costs it about a third of its right answers.',
    'It knows nothing about turning or size. A digit drawn much smaller is a new pattern for it.',
    'Many products for each weight, so it wants a graphics card as soon as the pictures are larger than these.',
  ],
  mistakes: [
    'Feeding a drawing as it is. Small digits in a corner of the pad were read no better than by chance, 10 %. Cut out, enlarged and centred like the training set, 88 % to 92 % were right.',
    'Mixing up the order of height, width and maps. The numbers fit into the layer and the net learns badly, without any error message.',
    'Forgetting the rim. Without it every layer cuts the edge off, and after a few layers nothing of a small picture is left.',
    'Pooling too early. Each pooling halves the map, and 8 × 8 pixels allow it three times at most.',
    'Judging by the rows it learned. Here they end at 99 % and the held-out ones at 96.9 %, on average over 30 starts.',
    'Calling the map of deciding pixels a proof. It shows the slope at this one picture only. Among the strong pixels a little more ink did what the map says in 97 % of the cases.',
    'Reading the faint pixels of that map. About a quarter of all pixels, nearly all on blank paper, lie where two cells of a pool are equal and the slope jumps. With the mean as pool there are no such jumps.',
  ],
  code: {
    numpy: `import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

rng = np.random.default_rng(0)
n, y = 300, np.arange(300) % 3                         # bars that lie, stand or lean
X = rng.uniform(0, 0.5, (n, 64))
pictures = X.reshape(n, 8, 8)                          # the same numbers, seen as pictures
for i in range(n):
    r, c = rng.integers(0, 5, 2)                       # at a random place
    for s in range(4):
        pictures[i, r + (y[i] > 0) * s, c + (y[i] != 1) * s] = 1

def windows(x):                                        # rows, maps, 8, 8, and the 3 x 3 cells seen from there
    return sliding_window_view(np.pad(x, ((0, 0), (0, 0), (1, 1), (1, 1))), (3, 3), (2, 3))

def conv(x, w, b):
    return np.einsum('nqrcuv,kquv->nkrc', windows(x), w, optimize=True) + b[:, None, None]

def conv_back(x, w, d):                                # d: the error of each sum
    dw = np.einsum('nqrcuv,nkrc->kquv', windows(x), d, optimize=True)
    dx = np.einsum('nkrcuv,kquv->nqrc', windows(d), w[:, :, ::-1, ::-1], optimize=True)
    return dw, d.sum((0, 2, 3)), dx

def pool(z):                                           # ReLU, then the greatest of 2 x 2 cells
    a = np.maximum(0, z)
    n, k, h, w = a.shape
    return a, a.reshape(n, k, h // 2, 2, w // 2, 2).max((3, 5))

def pool_back(z, a, m, d):                             # the error goes to the cell that was the greatest
    wide = lambda v: v.repeat(2, 2).repeat(2, 3)
    return wide(d) * (a == wide(m)) * (z > 0)

shapes = [(4, 1, 3, 3), (4,), (8, 4, 3, 3), (8,), (32, 3), (3,)]
ways_in = [9, 1, 36, 1, 32, 1]
parts = [rng.normal(scale=np.sqrt(2 / k), size=s) if len(s) > 1 else np.zeros(s) for s, k in zip(shapes, ways_in)]

def forward():
    w1, b1, w2, b2, w3, b3 = parts
    x = pictures[:, None]                              # one map goes in
    z1 = conv(x, w1, b1); a1, m1 = pool(z1)
    z2 = conv(m1, w2, b2); a2, m2 = pool(z2)
    out = m2.reshape(n, -1) @ w3 + b3
    P = np.exp(out - out.max(1, keepdims=True))
    return x, z1, a1, m1, z2, a2, m2, P / P.sum(1, keepdims=True)

def backward(x, z1, a1, m1, z2, a2, m2, P):
    d = (P - np.eye(3)[y]) / n
    dw3, db3 = m2.reshape(n, -1).T @ d, d.sum(0)
    d2 = pool_back(z2, a2, m2, (d @ parts[4].T).reshape(m2.shape))
    dw2, db2, d1 = conv_back(m1, parts[2], d2)
    dw1, db1, _ = conv_back(x, parts[0], pool_back(z1, a1, m1, d1))
    return dw1, db1, dw2, db2, dw3, db3

# Is the slope of one filter weight right? Move it a little and look at the loss
loss = lambda: -np.log(forward()[-1][np.arange(n), y]).mean()
slope = backward(*forward())[0][1, 0, 2, 0]
parts[0][1, 0, 2, 0] += 1e-5; up = loss()
parts[0][1, 0, 2, 0] -= 2e-5; down = loss()
parts[0][1, 0, 2, 0] += 1e-5
print('slope', slope, 'by trying', (up - down) / 2e-5)

for step in range(200):
    for p, g in zip(parts, backward(*forward())):
        p -= 0.3 * g

answer = float((forward()[-1].argmax(1) == y).mean())
print('loss', loss(), 'right', answer)`,
    library: `import numpy as np
import torch

rng = np.random.default_rng(0)
n, y = 300, np.arange(300) % 3                         # bars that lie, stand or lean
X = rng.uniform(0, 0.5, (n, 64))
pictures = X.reshape(n, 8, 8)                          # the same numbers, seen as pictures
for i in range(n):
    r, c = rng.integers(0, 5, 2)
    for s in range(4):
        pictures[i, r + (y[i] > 0) * s, c + (y[i] != 1) * s] = 1

x = torch.tensor(pictures[:, None], dtype=torch.float32)   # rows, 1 map, 8, 8
truth = torch.tensor(y).long()

torch.manual_seed(0)
net = torch.nn.Sequential(
    torch.nn.Conv2d(1, 4, 3, padding=1), torch.nn.ReLU(), torch.nn.MaxPool2d(2),
    torch.nn.Conv2d(4, 8, 3, padding=1), torch.nn.ReLU(), torch.nn.MaxPool2d(2),
    torch.nn.Flatten(), torch.nn.Linear(32, 3),
)
loss_of = torch.nn.CrossEntropyLoss()                  # softmax is inside
walk = torch.optim.SGD(net.parameters(), lr=0.3)

for step in range(200):
    walk.zero_grad()
    loss = loss_of(net(x), truth)
    loss.backward()
    walk.step()

answer = (net(x).argmax(1) == truth).double().mean().item()
print('loss', loss.item(), 'right', answer)`,
    libraryName: 'PyTorch',
    way: 'batch',
    params: { filters: 4, window: '3', pool: 'max', rate: 0.3, rounds: 200, size: 300, fall: false, aside: 0 },
    same: 'score',
    gives: 'accuracy',
    near: 0.01,
  },
  stage: { sets: ['digits'], set: 'digits', way: 'adam', show: [0, 1], params: {}, views: ['matrix:picture', 'matrix:map', 'pictures:filters', 'pictures:maps', 'bars', 'matrix:why', 'matrix:shared', 'pictures:wrong', 'values'], names: { class: 'Digit', values: { right: 'Right answers' } } },
  large: { gpu: 'fashion-mnist' },
  related: ['neural-network', 'residual-network', 'autoencoder', 'backpropagation', 'batch-norm-and-dropout'],
  sources: [
    { title: 'Y. LeCun, L. Bottou, Y. Bengio, P. Haffner: Gradient-based learning applied to document recognition (1998)', url: 'https://doi.org/10.1109/5.726791' },
    { title: 'V. Dumoulin, F. Visin: A guide to convolution arithmetic for deep learning (2016)', url: 'https://arxiv.org/abs/1603.07285' },
    { title: 'K. Simonyan, A. Vedaldi, A. Zisserman: Deep inside convolutional networks, visualising image classification models and saliency maps (2013)', url: 'https://arxiv.org/abs/1312.6034' },
    { title: 'PyTorch: Conv2d', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.Conv2d.html' },
    { title: 'E. Alpaydin, C. Kaynak: Optical recognition of handwritten digits, UCI machine learning repository', url: 'https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits' },
  ],
};
