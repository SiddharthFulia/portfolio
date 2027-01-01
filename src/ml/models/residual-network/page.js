const t = String.raw;

export default {
  slug: 'residual-network',
  title: 'Residual network',
  also: ['ResNet', 'Skip connections', 'Shortcuts'],
  family: 'neural',
  level: 3,
  about: 'Each block adds a small change to its input instead of replacing it, so very deep nets are easier to train.',
  idea: [
    'More layers should never hurt: the extra ones could pass everything on unchanged. In practice a plain deep net often trains worse than a shallow one, because its layers find it hard to learn to do nothing.',
    'A residual block turns this around. It takes its input, works out a change, and adds the change to the input. Doing nothing is now easy, the change only has to be zero. The net learns what to alter, not what to keep.',
    'The sum also helps on the way back. The gradient goes through the block and, on a second road, straight past it. So even the first block hears clearly what the loss wants. This page trains the same net with and without the sums, from the same first weights and with the same batches.',
    'Seen from the side, a row takes one small step after the other through space. That is how a computer follows a differential equation, and the last section shows that this is no mere picture.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Two nets begin with exactly the same random weights. The only difference is that one adds the input of each block and the other does not.', eq: ['block', 'plain'] },
    { id: 'forward', title: 'Through the blocks', say: 'Every line is one row. Each dot on it is the state after one more block. The arrows show where the block at work would push a row from any place. The space has more than two directions, so you see the two in which the rows differ most.', eq: ['block', 'plain'] },
    { id: 'decide', title: 'Decide', say: 'The last state goes into one dense layer, which gives a share to each class. It can only draw straight borders, so the blocks must have pulled the classes apart before.', eq: ['loss'] },
    { id: 'back', title: 'Gradient on its way back', say: 'The curve shows how long the gradient still is when it arrives at each block. One unit down means ten times shorter. Without the sums it often fades towards the first block, and with them it does not.', eq: ['arrive', 'fade'] },
    { id: 'step', title: 'Step', say: 'After each batch both nets move their weights by the same rule and the same rate.', eq: ['adam', 'momentum', 'batch'] },
    { id: 'solve', title: 'Compare with the equation', say: 'The weights stay, but each block is cut into 16 short steps. If the rows end at the same place, the net really follows its differential equation. With long blocks it does not.', eq: ['euler'] },
    { id: 'done', title: 'Trained', say: 'Compare the two loss curves, then change the number of blocks and train again. The gap grows with the depth.', eq: ['loss'] },
  ],
  math: [
    { id: 'block', title: 'A block with the sum', tex: t`\begin{aligned} h^{l} &= h^{l-1} + \tau\, f_l(h^{l-1}), \qquad h^{0} = x W^{\text{in}} + b^{\text{in}} \\ f_l(h) &= \varphi(h\, W^{l} + b^{l}) \end{aligned}`, say: 'The state keeps its size from the first block to the last, or the sum would make no sense. Nets for pictures put two convolutions and batch norm in the place of f.', signs: [['l', 'number of the block'], ['h^{l}', 'state of a row after block l, m numbers'], [t`\tau`, 'length of a block, 1 in the usual net'], [t`W^{l} \in \mathbb R^{m \times m}`, 'weights of block l'], ['b^{l}', 'its m fixed numbers'], [t`\varphi`, 'the bend, tanh or ReLU']] },
    { id: 'plain', title: 'The same block without the sum', tex: t`h^{l} = \varphi(h^{l-1} W^{l} + b^{l})`, say: 'The old state is gone after each block. Whatever a later block needs has to be carried through every bend on the way.', signs: [['l', 'number of the block'], ['h^{l}', 'state after block l']] },
    { id: 'loss', title: 'Shares and loss', tex: t`o = h^{L} W^{\text{out}} + b^{\text{out}}, \qquad p_c = \frac{e^{o_c}}{\sum_k e^{o_k}}, \qquad \mathcal L = -\log p_y`, say: 'The mean over a batch is what falls during the training.', signs: [['h^{L}', 'state after the last block'], ['p_y', 'share of the true class'], [t`\mathcal L`, 'loss of one row, and for many rows their mean']] },
    { id: 'arrive', title: 'The gradient with the sums', tex: t`\delta_l := \frac{\partial \mathcal L}{\partial h^{l}}, \qquad \delta_{l-1} = \underbrace{\delta_l}_{\text{straight past}} + \underbrace{\tau \left( \delta_l \odot \varphi'(z^{l}) \right) {W^{l}}^{\top}}_{\text{through the block}}`, say: 'Two roads lead back. The first one has no factor at all, so nothing on it can shrink the gradient.', signs: [['l', 'number of the block'], [t`\delta_l`, 'gradient at the state after block l, its length is drawn'], ['z^{l}', t`the sum in front of the bend, $h^{l-1} W^{l} + b^{l}$`], [t`\odot`, 'multiply number by number']] },
    { id: 'fade', title: 'The gradient without them', tex: t`\delta_{l-1} = \left( \delta_l \odot \varphi'(z^{l}) \right) {W^{l}}^{\top}`, say: 'One road, and it is multiplied at every block. Where tanh is almost flat the slope is close to 0, and a few such blocks in a row let hardly anything through.', signs: [['l', 'number of the block'], [t`\delta_l`, 'gradient at the state after block l'], [t`\varphi'`, t`slope of the bend, $1 - \tanh^2$ for tanh, never above 1`]] },
    { id: 'euler', title: 'The equation behind it', tex: t`\frac{dh}{dt} = f(h, t) \qquad\Longleftarrow\qquad \frac{h(t + \tau) - h(t)}{\tau} = f(h(t), t)`, say: 'The right side is a residual block, solved for the change. The left side is what remains when the blocks become shorter and more numerous. Here f keeps the weights of block l while the time runs through that block.', signs: [['t', 'time, it runs from 0 to τL'], [t`\tau`, 'length of a step'], ['f(h,t)', 'speed of a state: the bend of a dense layer whose weights change with time']] },
    { id: 'adam', title: 'The step of Adam', tex: t`\theta \leftarrow \theta - \eta_t\, \frac{\hat m}{\sqrt{\hat s} + \varepsilon}`, say: 'Mean slope divided by its usual size. This makes up for a small gradient as long as its direction is right, so Adam hides part of the trouble of a plain deep net.', signs: [[t`\eta`, 'learning rate, falls along a cosine'], [t`\hat m, \hat s`, 'running means of the slope and of its square'], [t`\theta`, 'all weights in one list']] },
    { id: 'momentum', title: 'The step with momentum', tex: t`v \leftarrow 0.9\, v + g_t, \qquad \theta \leftarrow \theta - \eta_t\, v`, say: 'Slopes that keep their direction add up to ten times their length.', signs: [['v', 'faded sum of all slopes so far'], [t`\eta`, 'learning rate'], ['g_t', 'mean slope of batch t']] },
    { id: 'batch', title: 'The step with a few rows', tex: t`\theta \leftarrow \theta - \eta_t\, g_t, \qquad g_t = \frac{1}{|B_t|} \sum_{i \in B_t} \nabla \mathcal L_i(\theta)`, say: 'The plain rule. A weight with a tiny slope hardly moves, so a faded gradient means a block that does not learn.', signs: [[t`\eta`, 'learning rate'], ['B_t', 'rows of batch t']] },
  ],
  derive: [
    { tex: t`h^{l} = h^{l-1} + \tau\, \varphi(z^{l}), \qquad z^{l} = h^{l-1} W^{l} + b^{l}`, say: 'One row, written as a line of m numbers. We look for the gradient at every state.' },
    { tex: t`\frac{\partial h^{l}_j}{\partial h^{l-1}_i} = [\,i = j\,] + \tau\, w^{l}_{ij}\, \varphi'(z^{l}_j)`, say: 'The sum has two parts, so its slope has two parts. The first is 1 when i and j are the same unit. It comes from the input that was added.' },
    { tex: t`\delta_{l-1,\,i} = \sum_{j=1}^{m} \delta_{l,\,j}\, \frac{\partial h^{l}_j}{\partial h^{l-1}_i} = \delta_{l,\,i} + \tau \sum_{j=1}^{m} \delta_{l,\,j}\, \varphi'(z^{l}_j)\, w^{l}_{ij}`, say: 'The chain rule over all units j of the later state. In matrices this is the formula with the two roads.' },
    { tex: t`\frac{\partial \mathcal L}{\partial W^{l}} = \tau\, {h^{l-1}}^{\top} \left( \delta_l \odot \varphi'(z^{l}) \right), \qquad \frac{\partial \mathcal L}{\partial b^{l}} = \tau\, \delta_l \odot \varphi'(z^{l})`, say: 'The weights of a block only touch the loss through its own change. What they can learn depends on the gradient that arrives there.' },
    { tex: t`J_l := \operatorname{diag}(\varphi'(z^{l}))\, {W^{l}}^{\top}, \qquad \delta_0 = \delta_L\, J_L J_{L-1} \cdots J_1, \qquad \lVert \delta_0 \rVert \le \lVert \delta_L \rVert \prod_{l=1}^{L} \lVert J_l \rVert`, say: 'Without the sums the gradient is a product of L matrices. If each makes it only half as long, 20 blocks leave less than a millionth.' },
    { tex: t`\delta_0 = \delta_L\, (I + \tau J_L) \cdots (I + \tau J_1) = \delta_L \Big( I + \tau \sum_{l} J_l + \tau^2 \sum_{k < l} J_l J_k + \cdots \Big)`, say: 'With the sums it is a product of matrices close to I. Multiply out: one term for every way to go through some blocks and past the others, $2^L$ in all. The first term is the gradient of the last state, untouched.' },
    { tex: t`\prod_{l=1}^{L} \left( 1 - \tau \lVert J_l \rVert \right) \le \frac{\lVert \delta_0 \rVert}{\lVert \delta_L \rVert} \le \prod_{l=1}^{L} \left( 1 + \tau \lVert J_l \rVert \right) \le e^{\,\tau L \max_l \lVert J_l \rVert}`, say: 'Some of the gradient always arrives while every $\\tau \\lVert J_l \\rVert$ stays below 1, and it can still grow. With $\\tau = T / L$ neither limit runs away when blocks are added.' },
    { tex: t`h(t + \tau) = h(t) + \tau\, \frac{dh}{dt}(t) + \frac{\tau^2}{2}\, \frac{d^2 h}{dt^2}(s), \qquad t \le s \le t + \tau`, say: 'Now the equation. Taylor: for a smooth way the next state is the old one, plus speed times time, plus a rest with the square of the step. Each unit has its own moment s. ReLU has a bend, so there the rest is only small where no unit crosses it.' },
    { tex: t`h(t + \tau) \approx h(t) + \tau\, f(h(t), t) \;\;\text{ with error } O(\tau^2), \qquad \frac{T}{\tau} \text{ steps} \;\Longrightarrow\; \text{error } O(\tau) \text{ at the end}`, say: 'Leave the rest out, and Euler\'s method stands there, which is the residual block letter by letter. Half the step gives about half the error at the end.' },
    { tex: t`\frac{\delta(t) - \delta(t - \tau)}{\tau} = -\,\delta(t)\, J(t) \;\;\longrightarrow\;\; \frac{d\delta}{dt} = -\,\delta\, \frac{\partial f}{\partial h}`, say: 'The way back becomes an equation too, solved from the end to the start. It is called the adjoint equation. Backpropagation through residual blocks is an Euler method for it.' },
  ],
  flow: {
    tex: t`\frac{dh}{dt} = \varphi\big( h\, W(t) + b(t) \big), \quad h(0) = x W^{\text{in}} + b^{\text{in}} \qquad\longrightarrow\qquad h^{l} = h^{l-1} + \tau\, \varphi\big( h^{l-1} W^{l} + b^{l} \big)`,
    say: 'The network is a flow, and a residual block is one Euler step of it. The forward pass asks where each row is at time τL. How good is the method? For a net with blocks of length 0.25, the end states were on average 0.588 away from a very fine solution. With every block cut into 2, 4, 8 and 16 parts the distance was 0.366, 0.175, 0.095 and 0.050, so it halves with the step, as the theory says. And is the usual net, with τ = 1, a solution of the equation? No. After training on Spirals, the fine solution gave another class for 18 % of the rows on average over 30 starts. With τ = 0.5 it was 3 %, with τ = 0.1 only 0.1 %. The equation describes nets with many short blocks. A net with long ones learns weights that only work together with its own long steps.',
    signs: [['h(t)', 'state of a row at time t'], ['W(t), b(t)', 'weights at time t, constant within a block'], [t`\tau`, 'length of a block']],
  },
  ways: {
    adam: { say: 'Every weight gets a step length that fits its own slopes, in both nets.', good: 'The same rate fits plain and residual nets: 99.7 % of the held-out rows of Spirals on average over 40 starts, and never below 96 %.', bad: 'It moves weights with tiny slopes as far as all others, so a plain net seems healthier than its gradients are.' },
    momentum: { say: 'Keeps nine tenths of each step. Like a heavy ball, it follows the long valleys and damps the trembling across them.', good: 'Most starts end at 100 % with a single number to choose.', bad: 'A few starts get stuck. The worst of 40 stayed at 73 %, and the mean is 98.4 %.' },
    batch: { say: 'A rough slope from 16 rows and one step against it, with no memory.', good: 'With the sums it needs nothing more: 99.8 % on average over 40 starts and never below 98 %, which shows that the gradient arrives.', bad: 'It takes a rate ten times as large as Adam, and a wrong one is not forgiven.' },
  },
  cost: { train: t`O(T\, n\, L\, m^2)`, predict: t`O(L\, m^2)`, memory: t`O(L\, m^2 + |B|\, L\, m)`, say: 'The sums have no weights and cost one addition for each unit. The states after all blocks stay in memory until the way back. Solving the adjoint equation instead would save them, at the price of more work.' },
  good: [
    'Depth stops hurting. On Spirals 20 blocks reached 99.5 % of the held-out rows with the sums and 59 % without, on average over 60 starts each. Without them single starts ended anywhere from 47 % to 74 %.',
    'The gradient reaches the first block. In 30 trained nets of 20 blocks without sums it was between 140 and two million times shorter there than at the last one. With sums it was 6 to 36 times longer.',
    'Not one extra weight is needed for it.',
    'The idea fits nearly everywhere. Transformers add the input of each of their parts in the same way.',
  ],
  bad: [
    'All states must have the same size. Where a net changes its width, the input needs a matrix of its own before it can be added.',
    'The states can grow from block to block. Real nets hold them down with batch norm or layer norm.',
    'For shallow nets it changes little: on the digits 4 blocks got 96 % with the sums and 95.2 % without, on average over 12 starts.',
    'More blocks are not more skill. With the sums 4, 8, 12 and 20 blocks all averaged between 99 % and 100 % on Spirals.',
  ],
  mistakes: [
    'Bending after the sum. Then the straight road goes through a bend at every block, and it is no longer straight.',
    'Deep ReLU nets with full steps and no norm. ReLU only ever adds, so the states run away: with 20 blocks 30 starts averaged 93 %, and the worst fell to 62 %. With steps of 0.25 all 30 reached 99 % or more.',
    'Calling every residual net a differential equation. Check it: cut the blocks into shorter steps and see whether the answers stay.',
    'Watching only the slopes of the weights. Such a slope is a signal times a gradient. In a plain net signals shrink on the way forward and gradients on the way back, so the product looks even in all layers.',
    'Comparing a deep residual net with a plain one from other first weights. Chance alone moves a plain net of 4 blocks between 57 % and 100 %. A deep plain net can even end elsewhere in another browser, because tanh differs there in its last digit.',
    'Making blocks very short without adding more. The whole way is τ times L, and with a short way the rows can not be pulled apart.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
n, m, L, tau = 300, 8, 12, 1.0                         # rows, units, blocks, length of a block
y = np.arange(n) % 2
turn = 0.5 + 8 * np.sqrt(rng.uniform(size=n))          # two spirals
X = np.column_stack([turn * np.cos(turn + np.pi * y), turn * np.sin(turn + np.pi * y)])
X += rng.normal(scale=0.25, size=X.shape)
Z, Y = (X - X.mean(0)) / X.std(0), np.eye(2)[y]

sizes = [(2, m)] + [(m, m)] * L + [(m, 2)]
W = [rng.uniform(-1, 1, s) * np.sqrt(6 / sum(s)) for s in sizes]
b = [np.zeros(s[1]) for s in sizes]

def forward(sums=True):
    H, G = [Z @ W[0] + b[0]], []
    for l in range(1, L + 1):
        G.append(np.tanh(H[-1] @ W[l] + b[l]))
        H.append(H[-1] + tau * G[-1] if sums else G[-1])
    out = H[-1] @ W[-1] + b[-1]
    P = np.exp(out - out.max(1, keepdims=True))
    return H, G, P / P.sum(1, keepdims=True)

def backward(H, G, P, sums=True):
    D = (P - Y) / n
    dW, db, E = [H[-1].T @ D], [D.sum(0)], [D @ W[-1].T]   # E: the gradient at each state
    for l in range(L, 0, -1):
        D = E[0] * (1 - G[l - 1] ** 2) * (tau if sums else 1)
        dW.insert(0, H[l - 1].T @ D)
        db.insert(0, D.sum(0))
        E.insert(0, D @ W[l].T + (E[0] if sums else 0))    # with sums a second road leads straight back
    return [Z.T @ E[0], *dW], [E[0].sum(0), *db], E

for sums in (True, False):
    E = backward(*forward(sums), sums)[2]
    print('with sums   ' if sums else 'without sums', *[f'{np.linalg.norm(e):.3f}' for e in E])

theta = W + b                                          # the same arrays, changed in place by Adam
mean, square = [0 * p for p in theta], [0 * p for p in theta]
for step in range(1, 301):
    dW, db, _ = backward(*forward())
    for p, g, a, s in zip(theta, dW + db, mean, square):
        a += 0.1 * (g - a)
        s += 0.001 * (g * g - s)
        p -= 0.01 * a / (1 - 0.9 ** step) / (np.sqrt(s / (1 - 0.999 ** step)) + 1e-8)

P = forward()[2]
answer = float((P.argmax(1) == y).mean())
print('loss', -np.log(P[np.arange(n), y]).mean(), 'right', answer)`,
    library: `import numpy as np
import torch

rng = np.random.default_rng(0)
n, y = 300, np.arange(300) % 2
turn = 0.5 + 8 * np.sqrt(rng.uniform(size=n))
X = np.column_stack([turn * np.cos(turn + np.pi * y), turn * np.sin(turn + np.pi * y)])
X += rng.normal(scale=0.25, size=X.shape)

Z = torch.tensor((X - X.mean(0)) / X.std(0), dtype=torch.float32)
truth = torch.tensor(y).long()

class Block(torch.nn.Module):
    def __init__(self, m, tau=1.0):
        super().__init__()
        self.inside, self.tau = torch.nn.Linear(m, m), tau

    def forward(self, h):
        return h + self.tau * torch.tanh(self.inside(h))   # without "h +" it is a plain deep net

torch.manual_seed(0)
net = torch.nn.Sequential(torch.nn.Linear(2, 8), *[Block(8) for _ in range(12)], torch.nn.Linear(8, 2))
walk = torch.optim.Adam(net.parameters(), lr=0.01)

for step in range(300):
    walk.zero_grad()
    loss = torch.nn.functional.cross_entropy(net(Z), truth)
    loss.backward()
    walk.step()

answer = (net(Z).argmax(1) == truth).double().mean().item()
print('loss', loss.item(), 'right', answer)`,
    libraryName: 'PyTorch',
    way: 'adam',
    params: { depth: 12, width: 8, sums: true, hop: 1, act: 'tanh', pace: 0.01, rounds: 300, size: 300, fall: false },
    same: 'score',
    gives: 'accuracy',
    near: 0.01,
  },
  stage: { sets: ['spirals', 'moons', 'circles', 'xor', 'penguins', 'digits'], set: 'spirals', way: 'adam', show: [0, 1], params: {}, views: ['flow', 'series:arrive', 'plane', 'series:both', 'values'], names: { values: { right: 'Right', twin: 'The other net' } } },
  large: { server: 'moons-large', gpu: 'fashion-mnist' },
  related: ['neural-network', 'neural-ode', 'convolutional-network', 'batch-norm-and-dropout', 'backpropagation', 'transformer'],
  sources: [
    { title: 'K. He, X. Zhang, S. Ren, J. Sun: Deep residual learning for image recognition (2015)', url: 'https://arxiv.org/abs/1512.03385' },
    { title: 'K. He, X. Zhang, S. Ren, J. Sun: Identity mappings in deep residual networks (2016)', url: 'https://arxiv.org/abs/1603.05027' },
    { title: 'A. Veit, M. Wilber, S. Belongie: Residual networks behave like ensembles of relatively shallow networks (2016)', url: 'https://arxiv.org/abs/1605.06431' },
    { title: 'R. Chen, Y. Rubanova, J. Bettencourt, D. Duvenaud: Neural ordinary differential equations (2018)', url: 'https://arxiv.org/abs/1806.07366' },
    { title: 'E. Haber, L. Ruthotto: Stable architectures for deep neural networks (2017)', url: 'https://arxiv.org/abs/1705.03341' },
  ],
};
