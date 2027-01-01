const t = String.raw;

export default {
  slug: 'backpropagation',
  title: 'Backpropagation',
  also: ['Backward pass', 'Reverse mode automatic differentiation'],
  family: 'training',
  level: 2,
  about: 'One walk back through a net tells every weight how the error changes when it grows a little.',
  idea: [
    'A net turns inputs into an answer, and a loss says how wrong that answer is. To learn, every weight needs one number: does the loss grow or shrink when I grow a little, and how fast?',
    'You could try it out: nudge one weight, run the whole net again, look at the loss. With a million weights that is a million runs or more. Backpropagation gets all these numbers from a single walk back through the net.',
    'The trick is that every step of the net is small. A sum, a product, a bend: for each of them the slope is known. On the way back each step takes the slope that arrives, multiplies it by its own, and hands the result on to whatever fed it.',
    'The result is exact, no estimate. This page works it out four ways, checks each against nudging, and then uses it to walk downhill.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'The weights and inputs are given. Nothing has been worked out yet.', eq: ['net', 'matrixnet', 'euler'] },
    { id: 'forward', title: 'Forwards', say: 'Every node waits for the nodes that feed it, then works out its own value. The values are kept, because the way back needs them.', eq: ['net', 'answer', 'matrixnet', 'euler'], ways: ['backward', 'matrix', 'layers'] },
    { id: 'carry', title: 'Forwards with slopes', say: 'One weight is chosen and gets the slope 1, all others 0. Each node works out its value and its slope by that weight together. At the end stands one derivative, then the next weight is chosen.', eq: ['dual'], ways: ['forward'] },
    { id: 'backward', title: 'Backwards', say: 'The loss starts with the slope 1. Each node multiplies what it receives by its local slopes and hands the products to its parents. A node with several children adds up what comes from all of them.', eq: ['chain', 'matrixback', 'adjoint'], ways: ['backward', 'matrix', 'layers'] },
    { id: 'check', title: 'Check by nudging', say: 'Each weight is moved up and down by a tiny step while the others stay. The change of the loss, divided by the length of the move, must be the same number.', eq: ['differences'] },
    { id: 'price', title: 'What it costs', say: 'The run counts how many nodes it has visited, and compares the roads to the same gradient.', eq: ['price'], ways: ['backward', 'matrix', 'forward'] },
    { id: 'limit', title: 'More and thinner layers', say: 'The number of layers doubles again and again while each does half as much. The slopes come closer to those of a differential equation that is solved exactly.', eq: ['adjoint', 'euler'], ways: ['layers'] },
    { id: 'step', title: 'Downhill', say: 'This is what the gradient is for: all weights move a little against their slopes, and the loss falls. Then a new gradient is needed.', eq: ['step'] },
    { id: 'done', title: 'Done', say: 'The slopes are as good as zero, or the steps are used up.', eq: ['price', 'adjoint'] },
  ],
  math: [
    { id: 'net', title: 'The small net', tex: t`a_j = w_{1j}\, x_1 + w_{2j}\, x_2 + b_j, \qquad h_j = \varphi(a_j)`, say: 'Each hidden unit adds up its weighted inputs and bends the sum.', signs: [['x_1, x_2', 'the two inputs'], [t`w_{ij}`, 'weight from input i to unit j'], ['b_j', 'fixed number of unit j'], ['a_j', 'its sum'], ['h_j', 'its value after the bend'], [t`\varphi`, 'the bend: tanh, sigmoid or ReLU']] },
    { id: 'answer', title: 'Answer and loss', tex: t`\hat y = \sum_{j=1}^{H} v_j h_j + c, \qquad L = \tfrac12 (\hat y - y)^2`, say: 'The answer adds up the units with weights of their own. The loss is half the squared error.', signs: [[t`\hat y`, 'answer of the net'], ['y', 'right answer'], ['v_j', 'weight of unit j in the answer'], ['c', 'fixed number of the answer'], ['L', 'loss']] },
    { id: 'chain', title: 'The chain rule at a node', tex: t`\bar u = \sum_{v \,:\, u \to v} \bar v\; \frac{\partial v}{\partial u}, \qquad \bar u := \frac{\partial L}{\partial u}, \qquad \bar L = 1`, say: 'The derivative of a node is the sum over all nodes it feeds: their derivative times the slope of that one step.', signs: [[t`\bar u`, 'derivative of the loss by node u'], [t`\bar v`, 'the same for a node that u feeds'], [t`\partial v / \partial u`, 'local slope, known for every kind of step']] },
    { id: 'dual', title: 'Forward mode', tex: t`\dot v = \sum_{u \,:\, u \to v} \frac{\partial v}{\partial u}\; \dot u, \qquad \dot u := \frac{\partial u}{\partial \theta_i}`, say: 'The same local slopes, used in the other direction. The dot always means the derivative by one chosen weight, so one pass gives one derivative of the loss.', signs: [[t`\dot u`, 'derivative of node u by the chosen weight'], [t`\theta_i`, 'the chosen weight']] },
    { id: 'matrixnet', title: 'The net with matrices', tex: t`\underbrace{A}_{m \times H} = \underbrace{X}_{m \times 2} \underbrace{W}_{2 \times H} + \mathbf 1 b^\top, \quad \Phi = \varphi(A), \quad \hat y = \Phi v + c, \quad L = \frac{1}{2m} \lVert \hat y - y \rVert^2`, say: 'All m rows go through at once. Row i of each matrix belongs to example i.', signs: [['X', 'inputs, one row for each example'], ['W', 'weights, one column for each unit'], ['A', 'sums'], [t`\Phi`, 'the sums after the bend'], ['m', 'number of rows']] },
    { id: 'matrixback', title: 'The way back with matrices', tex: t`\delta = \tfrac1m (\hat y - y), \quad \frac{\partial L}{\partial v} = \Phi^\top \delta, \quad \Delta = (\delta v^\top) \odot \varphi'(A), \quad \frac{\partial L}{\partial W} = X^\top \Delta, \quad \frac{\partial L}{\partial b} = \Delta^\top \mathbf 1, \quad \frac{\partial L}{\partial c} = \mathbf 1^\top \delta`, say: 'Each matrix on the way there appears turned on the way back. The product adds up the slopes over the rows by itself.', signs: [[t`\delta`, 'slope of the loss by each answer'], [t`\Delta`, 'slope of the loss by each sum'], [t`\odot`, 'number by number, not a matrix product']] },
    { id: 'differences', title: 'The check', tex: t`\frac{\partial L}{\partial \theta_i} = \frac{L(\theta + \varepsilon e_i) - L(\theta - \varepsilon e_i)}{2 \varepsilon} - \frac{\varepsilon^2}{6} \frac{\partial^3 L}{\partial \theta_i^3} - \dots = \frac{L_+ - L_-}{2\varepsilon} + O(\varepsilon^2)`, say: 'Nudging both ways cancels the error of first order. What remains shrinks with the square of the nudge, until rounding takes over.', signs: [[t`\varepsilon`, 'length of the nudge'], ['e_i', 'a list of zeros with a 1 at place i'], [t`L_+, L_-`, 'loss after the nudge up and down']] },
    { id: 'price', title: 'What each road costs', tex: t`\text{backwards: } 2C, \qquad \text{forwards: } P \cdot C, \qquad \text{nudging: } 2P \cdot C`, say: 'Counted in visits of nodes. The pass back does not get longer for more questions: every weight is fed by the same walk.', signs: [['C', 'nodes that work something out in one pass'], ['P', 'number of weights']] },
    { id: 'step', title: 'The step', tex: t`\theta \leftarrow \theta - \eta\, \nabla_\theta L`, say: 'The gradient is the list of all derivatives. Every weight goes against its own.', signs: [[t`\eta`, 'learning rate'], [t`\nabla_\theta L`, 'the gradient'], [t`\theta`, 'all weights in one list']] },
    { id: 'euler', title: 'Layers that do a little', tex: t`z_{k+1} = z_k + \frac{T}{K}\, f(z_k), \qquad f(z) = \tanh(w z + b), \qquad T = 2`, say: 'A net of K layers that share their weights. Each adds a small change to what it receives.', signs: [['z_k', 'value after k layers'], ['K', 'number of layers'], ['T', 'depth all layers share out among them']] },
    { id: 'adjoint', title: 'The adjoint equation', tex: t`\frac{da}{dt} = -a(t)\, f'(z(t)), \quad a(T) = z(T) - y, \quad \frac{dL}{dw} = \int_0^T a\, \frac{\partial f}{\partial w}\, dt`, say: 'With more and thinner layers the pass back becomes a differential equation that runs from the end to the beginning.', signs: [['a(t)', 'derivative of the loss by the value at depth t'], ['z(t)', 'value at depth t'], ['f', 'what a layer does, with its slope by z written f ′'], ['T', 'depth at the end'], ['y', 'right answer, the loss is half the square of z(T) − y'], ['w', 'weight that all layers share. For b it is the same integral']] },
  ],
  derive: [
    { tex: t`L = L\big(v_1(u), \dots, v_k(u)\big) \;\Longrightarrow\; \frac{\partial L}{\partial u} = \sum_{r=1}^{k} \frac{\partial L}{\partial v_r} \frac{\partial v_r}{\partial u}`, say: 'A node u can reach the loss only through the nodes it feeds. The chain rule for several variables adds up these roads. It is the whole algorithm: go through the nodes from the last to the first, and everything on the right is known already.' },
    { tex: t`\bar L = \frac{\partial L}{\partial L} = 1, \qquad \bar{\hat y} = \frac{\partial}{\partial \hat y} \tfrac12 (\hat y - y)^2 = \hat y - y`, say: 'The walk begins at the loss. The first real slope is the error itself.' },
    { tex: t`\bar v_j = \bar{\hat y}\, h_j, \qquad \bar c = \bar{\hat y}, \qquad \bar h_j = \bar{\hat y}\, v_j`, say: 'The answer is a sum of products. The slope of a product by one factor is the other factor.' },
    { tex: t`\tanh' = \frac{\cosh^2 - \sinh^2}{\cosh^2} = 1 - \tanh^2, \qquad \sigma' = \frac{e^{-a}}{(1 + e^{-a})^2} = \sigma (1 - \sigma), \qquad \mathrm{relu}'(a) = \begin{cases} 1 & a > 0 \\ 0 & a < 0 \end{cases}`, say: 'The slopes of the three bends. The first two can be written with the value that the way there has already stored. ReLU has a corner at 0, where the code takes 0.' },
    { tex: t`\bar a_j = \bar h_j\, \varphi'(a_j), \qquad \bar w_{1j} = \bar a_j\, x_1, \quad \bar w_{2j} = \bar a_j\, x_2, \quad \bar b_j = \bar a_j`, say: 'Through the bend, then into the sum. Each weight gets the slope of its sum times the input it was multiplied by.' },
    { tex: t`\frac{\partial L}{\partial w_{11}} = (\hat y - y) \cdot v_1 \cdot \varphi'(a_1) \cdot x_1 = 1.4 \cdot 0.4 \cdot 0.522 \cdot 0.5 = 0.146`, say: 'One road written out, with the numbers the page starts with. Nudging this weight gives the same.' },
    { tex: t`dL = \delta^\top d\hat y, \quad d\hat y = \Phi\, dv + d\Phi\, v + \mathbf 1\, dc \;\Longrightarrow\; \frac{\partial L}{\partial v} = \Phi^\top \delta, \quad \frac{\partial L}{\partial c} = \mathbf 1^\top \delta, \quad \frac{\partial L}{\partial \Phi} = \delta v^\top`, say: 'The same with matrices. Write the change of the loss, sort it by what has changed, and read off the factor. For a matrix M the derivative is the G in dL = tr(Gᵀ dM).' },
    { tex: t`d\Phi = \varphi'(A) \odot dA, \quad dA = X\, dW + \mathbf 1\, db^\top \;\Longrightarrow\; \Delta = (\delta v^\top) \odot \varphi'(A), \quad \frac{\partial L}{\partial W} = X^\top \Delta, \quad \frac{\partial L}{\partial b} = \Delta^\top \mathbf 1`, say: 'One step further back. The shapes are a good check: each derivative must have the shape of what it belongs to.' },
    { tex: t`\frac{\partial L}{\partial (W, b)} = \underbrace{\frac{\partial L}{\partial \hat y}}_{1 \times 1} \cdot \underbrace{\frac{\partial \hat y}{\partial h}}_{1 \times H} \cdot \underbrace{\frac{\partial h}{\partial a}}_{H \times H} \cdot \underbrace{\frac{\partial a}{\partial (W, b)}}_{H \times 3H}`, say: 'Why the direction matters, shown for the 3H weights before the bend in one list. Multiplied from the left, there is never more than one row to carry. From the right, a whole matrix with one column for each weight goes through every step. There is one loss and there are many weights, so the left wins. With one input and many outputs it would be the other way round.' },
    { tex: t`\frac{L(\theta_i + \varepsilon) - L(\theta_i - \varepsilon)}{2\varepsilon} = L' + \frac{\varepsilon^2}{6} L''' + \dots, \qquad \text{rounding} \approx \frac{10^{-16}\, |L|}{\varepsilon}`, say: 'Taylor\'s series for both nudges: even terms cancel. A long nudge suffers from the third derivative, a short one from rounding. Both are equal near the cube root of the machine precision, around 0.00001.' },
    { tex: t`a_k = a_{k+1} \Big( 1 + \tfrac{T}{K} f'(z_k) \Big) \;\Longrightarrow\; \frac{a_{k+1} - a_k}{T/K} = -a_{k+1}\, f'(z_k) \;\xrightarrow{K \to \infty}\; \frac{da}{dt} = -a\, f'(z)`, say: 'The chain rule through one thin layer. Bring the difference to the left and divide by the thickness: in the limit it is a differential equation. The slope by a shared weight is the sum over all layers, which becomes the integral.' },
  ],
  flow: {
    tex: t`\begin{gathered} \frac{dz}{dt} = \tanh(wz + b), \qquad \frac{da}{dt} = -a\, w \big(1 - \tanh^2(wz + b)\big) \\ \sinh\big(w z(t) + b\big) = \sinh(w z_0 + b)\, e^{wt}, \qquad a(t) \tanh\big(w z(t) + b\big) = \text{the same for all } t \end{gathered}`,
    say: 'In the way Layers without end, each layer is one step of Euler\'s method for the left equation, and the pass back is the same for the middle one, walked from the end to the beginning. This pair can be solved exactly, which the last two formulas do, so the distance is known. With the settings of the start and 8 layers the slopes are 0.224 away, with 16 layers 0.113, with 1024 layers 0.0018. Soon twice the layers mean half the distance. The picture shows value and derivative moving together: where the bend is steep, the derivative changes fast, where it is flat, it stands still.',
    signs: [['z(t)', 'value at depth t'], ['a(t)', 'derivative of the loss by that value'], ['w, b', 'weights shared by all layers'], ['z_0', 'the input']],
    view: 'flow',
  },
  ways: {
    backward: { say: 'The net is a list of nodes. Each knows its parents and its local slopes, nothing more. That is how libraries for automatic differentiation work inside. With two hidden units 6 nodes work something out, so there and back takes 12 visits for 9 slopes.', good: 'All slopes at the price of about two passes, for a net of any form.', bad: 'The values of the way there must be kept until the way back has used them.' },
    matrix: { say: 'The nodes of one layer become one matrix, and all rows go through together. Four steps there and four back give the same numbers that the graph gives row by row.', good: 'Fast on real machines: matrix products use the whole processor or card.', bad: 'Shapes and turned matrices are easy to mix up by hand.' },
    forward: { say: 'Value and slope travel side by side. One pass answers the question for one weight, so 9 weights need 9 passes, 54 visits in place of 12.', good: 'Nothing has to be stored, and with few inputs and many outputs it is the cheaper road.', bad: 'The price grows with the number of weights.' },
    layers: { say: 'One value goes through many thin layers with the same two weights. The pass back turns out to be a differential equation of its own, called the adjoint.', good: 'Shows what depth does to a derivative, and can be compared with an exact solution.', bad: 'A toy with one value. Real nets of this kind need a solver that chooses its steps.' },
  },
  cost: { train: t`O(C)`, predict: t`O(C)`, memory: t`O(C)`, say: 'C is the work of one pass there. Measured with the code of this site on one processor core, 32 rows and a net of 784, 128 and 10 units with 101,770 weights: one pass there takes 2.4 ms, there and back 5 ms. Nudging each weight up and down would take 203,540 passes, about 8 minutes.' },
  good: [
    'Exact up to rounding. In this run it agrees with nudging to 10 digits.',
    'One pass back for all weights, whether there are 9 or a billion.',
    'Works for every chain of steps with known slopes, so a new kind of layer only needs its own small rule.',
  ],
  bad: [
    'The values of the way there have to be kept, or worked out a second time. In training a deep net they often take more memory than the weights.',
    'Slopes are multiplied layer after layer. The sigmoid never has a slope above 0.25, so a deep net of it hands back next to nothing unless its weights are large.',
    'It gives the slope at one place. How far to step, it doesn\'t say.',
  ],
  mistakes: [
    'Forgetting to add up. A value that is used twice gets slopes from both places, and their sum is the right one.',
    'Changing a stored value between the way there and the way back. The slopes then belong to another net.',
    'Not setting the gradients back to zero before the next pass, in libraries that add to them.',
    'Checking with a nudge that is too short. With 1e-13 the check here is off by 0.0013 although the pass is right. Use about 1e-5 and numbers of 64 bits.',
    'Checking ReLU right in its corner. A nudge sees half the slope of each side there. Exclusive or with the first weights of this page does just that.',
  ],
  code: {
    numpy: `import numpy as np

# Two inputs, two hidden units with tanh, one answer
x, y = np.array([0.5, -1.0]), -0.5
W = np.array([[1.1, -0.8], [0.3, -0.1]])   # from input i to unit j
b, v, c = np.array([0.6, 0.8]), np.array([0.4, 0.7]), 0.3

def loss(W, b, v, c):
    return 0.5 * (np.tanh(x @ W + b) @ v + c - y) ** 2

# There: keep every value
a = x @ W + b
h = np.tanh(a)
guess = h @ v + c

# Back: each line is one use of the chain rule
d_guess = guess - y
d_v, d_c, d_h = d_guess * h, d_guess, d_guess * v
d_a = d_h * (1 - h ** 2)
d_W, d_b = np.outer(x, d_a), d_a
print('by the first weight:', d_W[0, 0].round(6))

# Check by nudging
eps, up, down = 1e-5, W.copy(), W.copy()
up[0, 0] += eps
down[0, 0] -= eps
print('by nudging it:      ', ((loss(up, b, v, c) - loss(down, b, v, c)) / (2 * eps)).round(6))

answer = np.concatenate([d_W.ravel(), d_b, d_v, [d_c]])`,
    library: `import torch

x, y = torch.tensor([0.5, -1.0], dtype=torch.float64), -0.5
W = torch.tensor([[1.1, -0.8], [0.3, -0.1]], dtype=torch.float64, requires_grad=True)
b = torch.tensor([0.6, 0.8], dtype=torch.float64, requires_grad=True)
v = torch.tensor([0.4, 0.7], dtype=torch.float64, requires_grad=True)
c = torch.tensor([0.3], dtype=torch.float64, requires_grad=True)

loss = 0.5 * (torch.tanh(x @ W + b) @ v + c - y) ** 2
loss.backward()                            # fills .grad of every weight
print('by the first weight:', W.grad[0, 0].item())

answer = torch.cat([p.grad.reshape(-1) for p in (W, b, v, c)])`,
    libraryName: 'PyTorch',
    way: 'backward',
    params: {},
    gives: 'grad',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: [], way: 'backward', views: ['graph', 'series', 'bars', 'matrix', 'values'], params: {} },
  large: null,
  related: ['neural-network', 'gradient-descent', 'loss-functions', 'batch-norm-and-dropout', 'neural-ode'],
  sources: [
    { title: 'D. Rumelhart, G. Hinton, R. Williams: Learning representations by back-propagating errors (1986)', url: 'https://doi.org/10.1038/323533a0' },
    { title: 'A. Baydin, B. Pearlmutter, A. Radul, J. Siskind: Automatic differentiation in machine learning, a survey (2018)', url: 'https://arxiv.org/abs/1502.05767' },
    { title: 'R. Chen, Y. Rubanova, J. Bettencourt, D. Duvenaud: Neural ordinary differential equations (2018)', url: 'https://arxiv.org/abs/1806.07366' },
  ],
};
