const t = String.raw;

export default {
  slug: 'gradient-descent',
  title: 'Gradient descent',
  also: ['Steepest descent', 'Batch gradient descent'],
  family: 'training',
  level: 1,
  about: 'Walks downhill on the loss: measure the slope, take a step against it, repeat.',
  idea: [
    'Think of a hill in thick fog. You can\'t see the valley, but your feet feel which way the ground falls. So you take a step that way, feel again, and go on. The ground is the loss of a model, your place is its settings, and the slope is the gradient.',
    'The gradient has one number for each setting. It says how much the loss grows when this setting grows a little. All settings move at the same time, each against its own number, multiplied by the learning rate.',
    'The whole art is the length of the steps. Too short, and the walk takes forever. Too long, and it jumps over the valley and climbs on the other side. Where the border between the two lies can be worked out, and the slider for the rate is marked in parts of it.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'A place is chosen, and the loss there is measured. The bend of the ground near the lowest place says how long the steps may be.', eq: ['limit'] },
    { id: 'slope', title: 'Slope', say: 'The partial derivatives are worked out at this place. Together they point uphill, in the direction where the loss grows fastest.', eq: ['slope'] },
    { id: 'try', title: 'Length', say: 'Before the walk moves, it looks along the line against the slope and decides how far to go.', eq: ['armijo', 'exact'], ways: ['search', 'steepest'] },
    { id: 'step', title: 'Step', say: 'Every setting moves against its own slope. Then the slope is different, and it has to be measured again.', eq: ['step'] },
    { id: 'compare', title: 'Compare', say: 'At the same time the steps and the exact solution of the differential equation stand at different places. Shorter steps stay closer.', eq: ['euler'], ways: ['flow'] },
    { id: 'done', title: 'End', say: 'The slope is zero, the rounds are used up, or the steps were too long and the loss ran away. Then the best place on the way is kept.', eq: ['rate', 'euler', 'limit'] },
  ],
  math: [
    { id: 'slope', title: 'The gradient', tex: t`\begin{gathered} \nabla L(\theta) = \left(\frac{\partial L}{\partial a},\; \frac{\partial L}{\partial b}\right)^{\!\top} \\[4pt] \frac{\partial L}{\partial a} = \lim_{h \to 0} \frac{L(a + h,\, b) - L(a, b)}{h} \end{gathered}`, say: 'One partial derivative for each setting. Two settings fit into a picture, real models have thousands or billions, and nothing in the formulas changes.', signs: [['L', 'the loss, the height of the ground'], [t`\theta = (a, b)^\top`, 'the settings, the place where we stand'], [t`\nabla L`, 'the gradient, it points uphill'], [t`\partial L/\partial a`, 'the slope along a'], [t`\partial L/\partial b`, 'the slope along b']] },
    { id: 'step', title: 'The step', tex: t`\theta_{k+1} = \theta_k - \eta\, \nabla L(\theta_k)`, say: 'The step is long where the ground is steep and short where it is flat. Near the lowest place the steps shrink on their own.', signs: [[t`\eta`, 'learning rate'], ['k', 'number of the round']] },
    { id: 'limit', title: 'When it settles', tex: t`\begin{gathered} 0 < \eta < \frac{2}{\lambda_{\max}} \\[4pt] H = \nabla^2 L(\theta^*), \quad H v_i = \lambda_i v_i \end{gathered}`, say: 'The steepest bend at the lowest place sets the limit. On the long valley with the stretch 25 it is 2/25 = 0.08. At 0.9 of the limit 100 rounds bring the loss from 21.4 to 0.0000011. Exactly at the limit the walk swings from wall to wall and still has 18 after 100 rounds. At 1.05 times the limit the loss is more than 10,000 times as high as at the start after 50 rounds.', signs: [['H', 'Hessian, the matrix of second derivatives: how the ground bends'], [t`\lambda_{\max}`, 'its greatest eigenvalue, the steepest bend'], [t`\theta^*`, 'the lowest place'], ['v_i', 'eigenvector, a direction in which the bend acts alone']] },
    { id: 'rate', title: 'How fast, and the best fixed rate', tex: t`\begin{gathered} \lVert \theta_k - \theta^* \rVert \le \left(\frac{\kappa - 1}{\kappa + 1}\right)^{\!k} \lVert \theta_0 - \theta^* \rVert \\[4pt] \text{on a parabola, for } \eta = \frac{2}{\lambda_{\min} + \lambda_{\max}}, \quad \kappa = \frac{\lambda_{\max}}{\lambda_{\min}} \end{gathered}`, say: 'The condition number κ compares the steepest with the flattest bend. To bring the loss down to a millionth on the long valley, this rate needs 1 round for κ = 1, 35 for κ = 10, 87 for κ = 25 and 346 for κ = 100.', signs: [[t`\kappa`, 'condition number, 1 for a round bowl'], [t`\lambda_{\min}`, 'the flattest bend']] },
    { id: 'armijo', title: 'Try and halve', tex: t`\begin{gathered} L(\theta - t\, g) \le L(\theta) - c\, t\, \lVert g \rVert^2, \quad c = \tfrac1{10} \\[4pt] t \leftarrow \tfrac12 t \text{ until this holds} \end{gathered}`, say: 'The slope promises that a step of length t lowers the loss by t times the squared gradient. A tenth of the promise has to be kept. The next round starts with twice the last length, so the steps can grow again.', signs: [['g', 'the gradient at this place'], ['t', 'length of the step, in the role of the rate'], ['c', 'the part of the promise that must be kept']] },
    { id: 'exact', title: 'The best length', tex: t`\begin{gathered} t^* = \arg\min_{t > 0} L(\theta - t\, g) \\[4pt] \frac{d}{dt} L(\theta - t\, g) = -g^\top \nabla L(\theta - t\, g) = 0 \\[4pt] \text{on a parabola: } t^* = \frac{g^\top g}{g^\top H g} \end{gathered}`, say: 'At the lowest point of the line the new slope stands at a right angle to the old one. So the walk turns by 90 degrees each time and can zigzag.', signs: [[t`t^*`, 'the length with the lowest loss along this line']] },
    { id: 'euler', title: 'Steps beside the flow', tex: t`\begin{gathered} \lVert \theta_k - \theta(k\eta) \rVert = O(\eta), \qquad \theta_k \approx \tilde\theta(k\eta) \\[4pt] \frac{d\tilde\theta}{dt} = -\nabla\!\left(L + \frac{\eta}{4} \lVert \nabla L \rVert^2\right) \end{gathered}`, say: 'Half the step, half the distance from the flow. On the long valley at the time 1 it is 0.0195, 0.0097, 0.0048 and 0.0024 for the rates 0.04, 0.02, 0.01 and 0.005. The second formula is the flow that the steps really follow: as if steep places cost a little extra. The distance from it is only 0.0005 for the rate 0.04, and a quarter of that for half the rate.', signs: [[t`\theta(k\eta)`, 'the flow after the same time'], [t`\tilde\theta`, 'the flow on the corrected loss']] },
  ],
  derive: [
    { tex: t`L(\theta + s) = L(\theta) + \nabla L(\theta)^\top s + O(\lVert s \rVert^2)`, say: 'Close to a place every smooth loss is almost a plane. This is the first part of its Taylor series.' },
    { tex: t`\min_{\lVert s \rVert = r} \nabla L^\top s = -r\, \lVert \nabla L \rVert \quad\text{at}\quad s = -r\, \frac{\nabla L}{\lVert \nabla L \rVert}`, say: 'Which step of length r falls most? The product of two vectors is smallest when they point in opposite directions (Cauchy and Schwarz). So the best direction is against the gradient.' },
    { tex: t`\theta_{k+1} = \theta_k - \eta\, \nabla L(\theta_k)`, say: 'Take the step proportional to the slope. This is the update.' },
    { tex: t`L(\theta_{k+1}) \le L(\theta_k) - \eta \left(1 - \frac{\eta\, \Lambda}{2}\right) \lVert \nabla L(\theta_k) \rVert^2`, say: 'Now with the second part of the series. If the ground nowhere bends more than Λ, the loss falls by at least this much. The bracket is above zero as long as the rate is below 2/Λ.' },
    { tex: t`L(\theta) \approx L(\theta^*) + \tfrac12 (\theta - \theta^*)^\top H (\theta - \theta^*), \qquad \nabla L(\theta) \approx H(\theta - \theta^*)`, say: 'Near the lowest place the slope is zero, so only the bend is left: a bowl. Its partial derivatives are linear in the distance from the goal.' },
    { tex: t`e_{k+1} = e_k - \eta H e_k = (I - \eta H)\, e_k, \qquad e_k = \theta_k - \theta^*`, say: 'Put this slope into the update and take the goal away on both sides. The distance from the goal is multiplied by the same matrix in every round.' },
    { tex: t`v_i^\top e_k = (1 - \eta \lambda_i)^k\; v_i^\top e_0`, say: 'H is symmetric, so its eigenvectors stand at right angles, and along each of them the walk is on its own. One round multiplies the distance by 1 − ηλ.' },
    { tex: t`\lvert 1 - \eta \lambda_i \rvert < 1 \;\;\forall i \quad\Longleftrightarrow\quad 0 < \eta < \frac{2}{\lambda_{\max}}`, say: 'The distance shrinks only if this factor lies between −1 and 1. For ηλ between 1 and 2 it is negative: the walk changes the side in each round, but comes closer.' },
    { tex: t`\min_\eta \max_i \lvert 1 - \eta \lambda_i \rvert: \quad 1 - \eta \lambda_{\min} = -(1 - \eta \lambda_{\max}) \;\Longrightarrow\; \eta = \frac{2}{\lambda_{\min} + \lambda_{\max}}, \quad \text{factor } \frac{\kappa - 1}{\kappa + 1}`, say: 'The flat direction wants long steps, the steep one short steps. The best fixed rate makes both factors equally large.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} = -\nabla L(\theta) \quad\Longrightarrow\quad \frac{dL}{dt} = -\lVert \nabla L \rVert^2 \le 0, \qquad \theta(t) = \theta^* + \sum_i e^{-\lambda_i t}\, v_i v_i^\top (\theta_0 - \theta^*) \;\text{ on a parabola}`,
    say: 'Let the steps become shorter and shorter, and the walk becomes a flow, like a drop of water that creeps downhill without ever gaining speed. Gradient descent is Euler\'s method for this equation, with the rate as the step in time. The flow never goes uphill, whatever the ground looks like, and it can\'t jump over a wall. Steps can. In the flow the distance along a direction shrinks by exp(−ηλ) in the time η, in a step by 1 − ηλ. Both are close when ηλ is small. Above 2 the step grows while the flow still falls: that is where Euler\'s method breaks, not the equation. On the landscape with two valleys, 0.5 of the limit ends in the upper valley, as the flow does. At 0.9 of the limit the first long step crosses the ridge and the walk ends in the lower one. Choose "Beside the flow" to see four lengths of steps next to the exact solution.',
    signs: [['t', 'time, rate times number of rounds'], [t`\theta_0`, 'the start'], [t`v_i, \lambda_i`, 'eigenvectors and eigenvalues of H'], [t`e^{-\lambda_i t}`, 'what is left of the distance along direction i']],
    view: 'flow',
  },
  ways: {
    fixed: { say: 'One rate for the whole walk. To bring the loss of the long valley down to a millionth it needs 81 rounds at 0.9 of the limit.', good: 'One slope for each round and nothing else. This is what large models use, with a plan for the rate.', bad: 'Somebody has to find the rate, and one that is right at the end may be too long at the start.' },
    search: { say: 'Each round starts with twice the last length and halves it until the loss falls enough. The long valley takes 74 rounds, Rosenbrock\'s valley 4,195 in place of 6,153 with the fixed rate.', good: 'No rate to choose, and the loss never grows.', bad: 'The loss has to be measured several times in each round, over all rows.' },
    steepest: { say: 'Each round goes to the lowest point of its line. From the usual start the long valley takes 8 rounds. From the worst start, where both directions have the same share in the slope, it takes 87, no better than the best fixed rate.', good: 'The greatest gain that one step along the slope can give.', bad: 'Greedy: the best single step is often not the best way, and it zigzags in narrow valleys.' },
    flow: { say: 'Four walkers use the same time but cut it into steps of 1, 1/2, 1/4 and 1/8 of the rate. Beside them runs the exact solution. It shows what comes from the ground and what from the length of the steps.', good: 'Shows at once whether a rate is small enough to trust the picture of a flow.', bad: 'For looking only: the short steps cost 2, 4 and 8 times as many slopes.' },
  },
  cost: { train: t`O(ndT)`, predict: 'O(1)', memory: 'O(d)', say: 'Each of the T rounds needs the slope over all n rows and d settings, for a linear model n·d products. Nothing has to be stored but the place and its slope. The number of rounds grows with the condition number κ.' },
  good: [
    'Needs only the slope, so it works for every model that can be differentiated, with two settings or with billions.',
    'On a round bowl the right rate arrives in a single round.',
    'The rule for the rate is known: below 2/λ of the steepest bend it settles.',
  ],
  bad: [
    'Long valleys take long. The regression on raw penguins has κ = 1,534 and needs 4,109 rounds to bring the loss above the lowest to a millionth, the scaled one 31.',
    'It stops wherever the slope is zero. On the rough ground only about 12 of 100 random starts end in the lowest hollow.',
    'A start exactly on the ridge of a saddle stays on it, because there is no slope to the side.',
    'Every round looks at all rows, which is slow for large tables.',
  ],
  mistakes: [
    'Not scaling the columns. With the flipper in millimetres κ is 9.9 million and the rate must stay below 0.00005, in decimetres it is 1,534, and with mean 0 and deviation 1 it is 1.',
    'Taking a slow loss for a finished one. In a long valley the loss falls quickly for a few rounds, then the long way along the floor begins.',
    'Blaming the model when the loss grows. Divide the rate by 3 first.',
    'Thinking that a longer step is always faster. Right at the limit there is no progress at all along the steep direction.',
  ],
  code: {
    numpy: `import numpy as np

def slope(a, b):                       # Rosenbrock: (1 - a)^2 + 100 (b - a^2)^2
    e = b - a * a
    return np.array([-2 * (1 - a) - 400 * a * e, 200 * e])

def bends(a, b):                       # second derivatives
    return np.array([[2 - 400 * b + 1200 * a * a, -400 * a], [-400 * a, 200]])

limit = 2 / np.linalg.eigvalsh(bends(1, 1)).max()
rate = 0.5 * limit
theta = np.array([-1.2, 1.0])
for _ in range(2000):
    theta = theta - rate * slope(*theta)

print('limit for the rate:', limit.round(6))
print('place after 2000 rounds:', theta.round(4))
answer = theta`,
    library: `import torch

def loss(p):
    return (1 - p[0]) ** 2 + 100 * (p[1] - p[0] ** 2) ** 2

goal = torch.ones(2, dtype=torch.float64)
H = torch.autograd.functional.hessian(loss, goal)
rate = float(0.5 * 2 / torch.linalg.eigvalsh(H).max())

theta = torch.tensor([-1.2, 1.0], dtype=torch.float64, requires_grad=True)
optimiser = torch.optim.SGD([theta], lr=rate)
for _ in range(2000):
    optimiser.zero_grad()
    loss(theta).backward()
    optimiser.step()

print('place after 2000 rounds:', theta.detach().numpy().round(4))
answer = theta.detach().numpy()`,
    libraryName: 'PyTorch',
    way: 'fixed',
    params: { ground: 'rosenbrock', rate: 0.5, rounds: 2000 },
    gives: 'theta',
    same: 'exact',
    near: 1e-9,
  },
  stage: {
    sets: [], way: 'fixed', views: ['surface', 'flow', 'series', 'bars', 'values'], params: { ground: 'valley', rate: 0.9 },
    names: { values: { loss: 'Loss', slope: 'Length of the slope', bend: 'Rate × bend, 2 is the limit', length: 'Length found', fromFlow: 'Full steps, distance from the flow', halves: 'Halves', quarters: 'Quarters', eighths: 'Eighths' } },
  },
  large: null,
  related: ['stochastic-gradient-descent', 'momentum', 'newton-and-lbfgs', 'learning-rate-schedules', 'linear-regression'],
  sources: [
    { title: 'L. Armijo: Minimization of functions having Lipschitz continuous first partial derivatives (1966)', url: 'https://doi.org/10.2140/pjm.1966.16.1' },
    { title: 'S. Boyd, L. Vandenberghe: Convex Optimization, chapter 9 (2004)', url: 'https://web.stanford.edu/~boyd/cvxbook/' },
    { title: 'L. Bottou, F. Curtis, J. Nocedal: Optimization methods for large-scale machine learning (2018)', url: 'https://arxiv.org/abs/1606.04838' },
    { title: 'D. Barrett, B. Dherin: Implicit gradient regularization (2021)', url: 'https://arxiv.org/abs/2009.11162' },
    { title: 'PyTorch: torch.optim.SGD', url: 'https://docs.pytorch.org/docs/stable/generated/torch.optim.SGD.html' },
  ],
};
