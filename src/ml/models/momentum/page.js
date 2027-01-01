const t = String.raw;

export default {
  slug: 'momentum',
  title: 'Momentum',
  also: ['Heavy ball', 'Nesterov acceleration'],
  family: 'training',
  level: 2,
  about: 'Gradient descent that keeps a part of its speed, like a ball that rolls instead of a walker who stops.',
  idea: [
    'Plain gradient descent forgets everything after each step. In a long valley that is a pity: for a hundred steps the slope along the floor says the same thing, and each time the walk makes the same tiny step.',
    'Momentum gives the walk a speed. Each step keeps a part of the old speed and adds the new slope. Small pushes in the same direction add up, and pushes from wall to wall cancel each other out.',
    'It behaves like a ball with friction. Too much friction and it creeps, too little and it rolls past the goal and comes back, again and again. For each bend of the ground there is one exact value in between where it settles fastest, and it can be worked out.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'The speed is zero. Rate, momentum and the bends of the ground already decide whether the ball will swing or creep.', eq: ['oscillator', 'tuned'] },
    { id: 'ahead', title: 'Look ahead', say: 'First the walk goes on with a part of its old speed. Only there it measures the slope, so it notices earlier that the ground begins to rise.', eq: ['ahead', 'growing'], ways: ['nesterov', 'growing', 'restart'] },
    { id: 'slope', title: 'Slope', say: 'The partial derivatives at this place say how the ground pulls.', eq: ['slope'] },
    { id: 'speed', title: 'Speed', say: 'A part of the old speed is kept, the rest is lost to friction. The slope is added.', eq: ['velocity'] },
    { id: 'step', title: 'Step', say: 'The place moves against the speed, not against the slope. So it can go uphill for a while.', eq: ['step', 'oscillator', 'bound'] },
    { id: 'restart', title: 'Restart', say: 'The last step went against the slope, which means that the ball has rolled past the lowest point of its way. Its speed is set to zero, and the momentum begins again at 0.', eq: ['restart'], ways: ['restart'] },
    { id: 'done', title: 'End', say: 'Place and slope have come to rest, or the steps are used up. Plain descent with the same number of steps is shown beside it.', eq: ['oscillator', 'bound', 'tuned', 'step'] },
  ],
  math: [
    { id: 'slope', title: 'The slope', tex: t`\nabla L(\theta) = \left(\frac{\partial L}{\partial a},\; \frac{\partial L}{\partial b}\right)^{\!\top}`, say: 'The same partial derivatives as in plain descent. One slope for each step, so a step costs no more than before.', signs: [['L', 'the loss'], [t`\theta = (a, b)^\top`, 'the place'], [t`\nabla L(\theta)`, 'the slope at the place where it is measured']] },
    { id: 'velocity', title: 'The speed', tex: t`\begin{aligned} v_{k+1} &= \beta\, v_k + \nabla L(\theta_k) \\ &= \sum_{j=0}^{k} \beta^{\,j}\, \nabla L(\theta_{k-j}) \end{aligned}`, say: 'Written out it is a sum over all slopes so far, where older ones count less. If the slope stays the same, the speed grows up to 1/(1 − β) times the slope: 10 times for β = 0.9.', signs: [['v', 'speed, in units of the slope'], [t`\beta`, 'momentum, the part of the speed that is kept']] },
    { id: 'step', title: 'The step', tex: t`\begin{aligned} \theta_{k+1} &= \theta_k - \eta\, v_{k+1} \\ &= \theta_k + \beta\,(\theta_k - \theta_{k-1}) - \eta\, \nabla L(\theta_k) \end{aligned}`, say: 'Both forms are the same walk. On a parabola the heavy ball settles for rates below 2(1 + β)/λ of the steepest bend, which is more than the 2/λ of plain descent.', signs: [[t`\eta`, 'learning rate'], [t`\theta_k - \theta_{k-1}`, 'the last step']] },
    { id: 'ahead', title: 'Nesterov: look ahead', tex: t`\begin{aligned} y_k &= x_k + \beta\,(x_k - x_{k-1}) \\ x_{k+1} &= y_k - \eta\, \nabla L(y_k) \end{aligned}`, say: 'The slope is taken at y, the place the walk would reach without it. The safe rate is smaller here, below 2/λ times (1 + β)/(1 + 2β): for β = 0.9 that is 0.68 of the limit of plain descent, for the heavy ball 1.9. Both were found again by trying rates on the long valley.', signs: [['y_k', 'the place looked at'], ['x_k', 'the place after the slope was followed']] },
    { id: 'growing', title: 'Nesterov: growing momentum', tex: t`\beta_k = \frac{k - 1}{k + 2} = 1 - \frac{3}{k + 2}`, say: 'Nobody has to choose β. It is 0 for the first two steps, 0.25 for the third, 0.75 for the eleventh, and comes closer and closer to 1.', signs: [['k', 'number of steps taken so far']] },
    { id: 'oscillator', title: 'The ball with friction', tex: t`\begin{gathered} M\, \theta'' + C\, \theta' + \nabla L(\theta) = 0 \\[4pt] M = \frac{1 + \beta}{2}, \quad C = \frac{1 - \beta}{\sqrt{\eta}}, \quad t = k \sqrt{\eta} \end{gathered}`, say: 'Mass times acceleration plus friction times speed plus the pull of the ground. This is a spring with a damper, as in the wheel of a car. The momentum sets the friction: β near 1 means almost none.', signs: [['M', 'mass'], ['C', 'friction'], [t`\theta', \theta''`, 'speed and acceleration'], ['t', 'time, the root of the rate for each step']] },
    { id: 'critical', title: 'Critical friction', tex: t`C^2 = 4 M \lambda, \qquad \text{for the steps exactly: } \beta = \left(1 - \sqrt{\eta\lambda}\right)^2`, say: 'With less friction the ball swings, with more it creeps, at this value it arrives without swinging. For ηλ = 0.04 it is β = 0.64. To bring a distance down to a thousandth took 170 steps for β = 0, 41 for 0.64, 130 for 0.9 and 268 for 0.95.', signs: [[t`\lambda`, 'bend of the ground along one direction, an eigenvalue of the Hessian']] },
    { id: 'tuned', title: 'The best pair for a valley', tex: t`\begin{gathered} \eta = \frac{4}{\left(\sqrt{\lambda_{\max}} + \sqrt{\lambda_{\min}}\right)^2} \\[4pt] \sqrt\beta = \frac{\sqrt\kappa - 1}{\sqrt\kappa + 1} \end{gathered}`, say: 'The distance shrinks by about √β in each step, where plain descent at its best has (κ − 1)/(κ + 1). Only the root of the condition number is left. For κ = 100 the factors are 0.82 and 0.98.', signs: [[t`\kappa = \lambda_{\max} / \lambda_{\min}`, 'condition number, how long the valley is']] },
    { id: 'bound', title: 'The proved limit of the loss', tex: t`\begin{gathered} L(x_k) - L(\theta^*) \le \frac{2\, \lVert \theta_0 - \theta^* \rVert^2}{\eta\, (k + 1)^2} \\[4pt] \text{for convex } L \text{ and } \eta \le \frac{1}{\lambda_{\max}} \end{gathered}`, say: 'For plain descent the same kind of proof gives only 1/k. On the five convex landscapes of this page the loss stayed below a third of this limit at every step. Where the ground bends downwards it promises nothing. In the picture on a scale of powers it is the dashed line.', signs: [[t`\theta^*`, 'the lowest place'], [t`\theta_0`, 'the start']] },
    { id: 'restart', title: 'When to start again', tex: t`\nabla L(y_k)^\top (x_{k+1} - x_k) > 0 \;\Longrightarrow\; k \leftarrow 0`, say: 'The slope points uphill. If the last move has the same direction as the slope, the ball is climbing, and the speed does harm.', signs: [['k', 'counter in the formula of the growing momentum']] },
  ],
  derive: [
    { tex: t`\theta_{k+1} - \theta_k = \beta\, (\theta_k - \theta_{k-1}) - \eta\, \nabla L(\theta_k)`, say: 'Start from the steps of the heavy ball, with the speed replaced by the last move.' },
    { tex: t`\theta_{k \pm 1} = \theta \pm \delta\, \theta' + \tfrac{\delta^2}{2}\, \theta'' + O(\delta^3), \qquad \delta = \sqrt\eta`, say: 'Think of the places as points of a smooth curve, a short time δ apart, and write both neighbours as Taylor series.' },
    { tex: t`\delta \theta' + \tfrac{\delta^2}{2} \theta'' = \beta \left(\delta \theta' - \tfrac{\delta^2}{2} \theta''\right) - \eta\, \nabla L \;\Longrightarrow\; \tfrac{1 + \beta}{2}\, \theta'' + \tfrac{1 - \beta}{\sqrt\eta}\, \theta' + \nabla L = 0`, say: 'Put both in, collect the terms and divide by η = δ². Mass and friction can be read off.' },
    { tex: t`\frac{d}{dt}\left(L + \tfrac{M}{2} \lVert \theta' \rVert^2\right) = \theta'^{\top} (\nabla L + M \theta'') = -C\, \lVert \theta' \rVert^2 \le 0`, say: 'Height plus energy of motion can only fall, and only friction takes it away. So the ball must come to rest, although the loss itself may rise for a while.' },
    { tex: t`M q'' + C q' + \lambda q = 0, \quad q = e^{rt} \;\Longrightarrow\; r = \frac{-C \pm \sqrt{C^2 - 4 M \lambda}}{2M}`, say: 'On a parabola each eigenvector of the Hessian is a spring of its own, and an exponential solves it. Under the root stands the whole story: negative means swinging.' },
    { tex: t`z^2 - (1 + \beta - \eta\lambda)\, z + \beta = 0, \qquad (1 + \beta - \eta\lambda)^2 = 4\beta \iff \beta = (1 - \sqrt{\eta\lambda})^2`, say: 'The same for the steps themselves, where z is the factor of one step. Both factors are equal exactly here. With more momentum they become complex with the length √β, and the walk swings.' },
    { tex: t`1 - \sqrt{\eta \lambda_{\min}} = \sqrt{\eta \lambda_{\max}} - 1 = \sqrt\beta \;\Longrightarrow\; \sqrt\eta = \frac{2}{\sqrt{\lambda_{\min}} + \sqrt{\lambda_{\max}}}`, say: 'The best pair makes the flattest and the steepest direction critical at the same time. All others swing and shrink by √β too.' },
    { tex: t`x_{k+1} = (1 - \eta\lambda)\left[x_k + \beta\,(x_k - x_{k-1})\right] = x_k + \beta (1 - \eta\lambda) (x_k - x_{k-1}) - \eta\lambda\, x_k`, say: 'Nesterov\'s look ahead along one direction. It is a heavy ball whose momentum is β(1 − ηλ): less in steep directions, where swinging hurts, and nearly β in flat ones.' },
    { tex: t`\frac{1 - \beta_k}{\sqrt\eta} = \frac{3}{(k + 2) \sqrt\eta} \;\to\; \frac3t, \qquad \frac{1 + \beta_k}{2} \to 1 \;\Longrightarrow\; \theta'' + \frac3t\, \theta' + \nabla L = 0`, say: 'With growing momentum the friction is large at the beginning and dies like 3/t. This is Nesterov\'s own equation, found by Su, Boyd and Candès.' },
    { tex: t`E(t) = t^2 \left(L(\theta) - L(\theta^*)\right) + 2\, \bigl\lVert \theta + \tfrac t2 \theta' - \theta^* \bigr\rVert^2, \qquad \tfrac32 \theta' + \tfrac t2 \theta'' = -\tfrac t2 \nabla L`, say: 'To find the speed of this ball, look at an energy made for it. The second formula is the equation multiplied by t/2.' },
    { tex: t`E' = 2t (L - L^*) + t^2\, \nabla L^\top \theta' - 2t\, \nabla L^\top\! \left(\theta + \tfrac t2 \theta' - \theta^*\right) = 2t \left[L - L^* - \nabla L^\top (\theta - \theta^*)\right] \le 0`, say: 'The terms with the speed cancel. The bracket is never positive, because a convex loss lies above each of its tangents.' },
    { tex: t`t^2 (L - L^*) \le E(t) \le E(0) = 2 \lVert \theta_0 - \theta^* \rVert^2 \;\Longrightarrow\; L(\theta(t)) - L^* \le \frac{2 \lVert \theta_0 - \theta^* \rVert^2}{t^2}`, say: 'So the loss falls at least like 1/t². With t = k√η this is the limit for the steps, up to a shift by one.' },
  ],
  flow: {
    tex: t`\underbrace{M \theta'' + C \theta' + \nabla L = 0}_{\text{fixed momentum}} \qquad \underbrace{\theta'' + \tfrac3t\, \theta' + \nabla L = 0}_{\text{growing momentum}}, \quad \theta(t) - \theta^* = \frac{2 J_1(\sqrt\lambda\, t)}{\sqrt\lambda\, t}\, (\theta_0 - \theta^*) \;\text{ on a parabola}`,
    say: 'Without memory the equation has only a speed. With memory it has an acceleration, and the walk becomes a damped oscillator. The picture shows it in the plane of place and speed: a swinging ball draws a spiral, a creeping one a plain arc. The steps come close to it if the friction C is held while the rate gets smaller, so β has to move towards 1. On the long valley with C = 1.12 the greatest distance was 0.044, 0.021 and 0.010 for 0.1, 0.05 and 0.025 of the limit: it halves with the rate. This needs the speed −√η ∇L/2 at the start, which is what the first step does. With the mass 1 and a start at rest, as it is often written, it is 0.29, 0.20 and 0.14 and falls only with the root of the rate. If β is held instead, the friction grows without end, and plain descent is left, 1/(1 − β) times as fast. For the growing momentum the solution is a Bessel function, and its loss goes up and down in waves. There the distance falls from 0.39 to 0.20 when the rate is quartered. Looking ahead adds friction where the ground bends much, which this page includes in its equation for the fixed momentum.',
    signs: [['J_1', 'Bessel function of the first kind, a wave that becomes lower'], [t`\tfrac3t`, 'friction that dies out'], ['M, C', 'mass and friction from β and the rate'], ['t', 'time, the number of steps times the root of the rate']],
    view: 'flow',
  },
  ways: {
    heavy: { say: 'Polyak\'s method of 1964, and what libraries mean by momentum. With β = 0.9 and the rate 1/λ, the regression on raw penguins needs 702 steps to a millionth of the loss, plain descent at its best 5,300.', good: 'One number more to keep for each setting, and no extra slope.', bad: 'Too much momentum swings: with β = 0.9 the valley with κ = 10 takes 129 steps where plain descent takes 35.' },
    nesterov: { say: 'The slope is measured after the move. On the valley with κ = 25, momentum 0.9 and the rate 1/λ, this takes 83 steps in place of 132 for the heavy ball.', good: 'Swings less in steep directions, with the same work.', bad: 'The safe rate is smaller than that of the heavy ball.' },
    growing: { say: 'No momentum to choose. It is made for losses whose flattest bend is not known. κ = 100 takes 216 steps in place of 346 for plain descent.', good: 'The limit 1/k² is proved for every convex loss, if the rate is at most 1/λ of the steepest bend.', bad: 'Near the goal the momentum is too large, and the loss goes up and down in waves.' },
    restart: { say: 'The growing momentum with one line more: when the ball climbs, stop it. κ = 100 takes 38 steps in place of 216, and Rosenbrock\'s bent valley 127 in place of 1,965.', good: 'The quickest of the five on most landscapes of this page, and it needs no guess for the flattest bend.', bad: 'With slopes from small batches the test for climbing is unreliable, because noise can trigger it.' },
    tuned: { say: 'Rate and momentum from the formula of the best pair. κ = 100 takes 58 steps in place of 346, and κ = 1,000 takes 204 in place of 3,454.', good: 'Shows what momentum can do at most on a parabola.', bad: 'Needs both bends, which nobody knows for a real model. Away from a parabola it can fail: on Rosenbrock\'s valley the steps grow without end.' },
  },
  cost: { train: t`O(ndT)`, predict: 'O(1)', memory: 'O(d)', say: 'Each step needs one slope, like plain descent, and one more list of d numbers for the speed. The gain is in the number of steps T: with the best momentum it grows with the root of the condition number in place of the number itself.' },
  good: [
    'Long valleys become short: with the right momentum the steps grow with √κ and not with κ.',
    'It costs nothing but a second list of numbers.',
    'The ball can roll over a small ridge. On the landscape with two valleys β = 0.5 ends in the lower one, plain descent with the same rate in the upper one.',
  ],
  bad: [
    'The loss does not fall in every step. With the best pair on the long valley it first rises from 21 to 69.',
    'One more setting, and the right value depends on the rate and on the ground.',
    'On round ground it does harm: on the log loss with κ = 2.9 plain descent takes 7 steps, β = 0.9 takes 136.',
  ],
  mistakes: [
    'Raising the momentum and keeping the rate. The walk then moves about 1/(1 − β) times as far for the same slope, so going from 0.9 to 0.99 makes it ten times as fast.',
    'Stopping as soon as the loss rises. With momentum that is normal for a while.',
    'Mixing up the two ways to write it. Some texts put the rate inside the speed, others multiply the slope by 1 − β. The same β then needs another rate.',
    'Expecting that the ball always finds the better valley. At β = 0.9 it rolled over the ridge and back again.',
  ],
  code: {
    numpy: `import numpy as np

bends = np.array([1.0, 25.0])                  # the long valley: (a^2 + 25 b^2) / 2
rate, momentum = 0.3 * 2 / bends.max(), 0.8

theta, speed = np.array([-2.6, 1.2]), np.zeros(2)
plain = theta.copy()
for _ in range(100):
    speed = momentum * speed + bends * theta   # the slope is bends * theta
    theta = theta - rate * speed
    plain = plain - rate * bends * plain

def loss(p):
    return (bends * p * p).sum() / 2

print('loss with momentum:', loss(theta))
print('loss without:      ', loss(plain))
answer = theta`,
    library: `import torch

bends = torch.tensor([1.0, 25.0], dtype=torch.float64)
theta = torch.tensor([-2.6, 1.2], dtype=torch.float64, requires_grad=True)
optimiser = torch.optim.SGD([theta], lr=0.3 * 2 / 25, momentum=0.8)      # nesterov=True looks ahead
for _ in range(100):
    optimiser.zero_grad()
    loss = (bends * theta ** 2).sum() / 2
    loss.backward()
    optimiser.step()

print('loss with momentum:', float((bends * theta.detach() ** 2).sum() / 2))
answer = theta.detach().numpy()`,
    libraryName: 'PyTorch',
    way: 'heavy',
    params: { ground: 'valley', stretch: 25, rate: 0.3, momentum: 0.8, rounds: 100 },
    gives: 'theta',
    same: 'exact',
    near: 1e-10,
  },
  stage: {
    sets: [], way: 'heavy', views: ['surface', 'flow', 'series', 'series:loss', 'bars', 'values'], params: { ground: 'valley', rate: 0.3, momentum: 0.8 },
    names: { values: { loss: 'Loss', plain: 'Loss of plain descent', energy: 'Height plus energy of motion' } },
  },
  large: null,
  related: ['gradient-descent', 'adam-family', 'stochastic-gradient-descent', 'newton-and-lbfgs', 'learning-rate-schedules'],
  sources: [
    { title: 'B. Polyak: Some methods of speeding up the convergence of iteration methods (1964)', url: 'https://doi.org/10.1016/0041-5553(64)90137-5' },
    { title: 'W. Su, S. Boyd, E. Candès: A differential equation for modeling Nesterov\'s accelerated gradient method (2016)', url: 'https://arxiv.org/abs/1503.01243' },
    { title: 'B. O\'Donoghue, E. Candès: Adaptive restart for accelerated gradient schemes (2015)', url: 'https://arxiv.org/abs/1204.3982' },
    { title: 'B. Shi, S. Du, M. Jordan, W. Su: Understanding the acceleration phenomenon via high-resolution differential equations (2021)', url: 'https://arxiv.org/abs/1810.08907' },
    { title: 'G. Goh: Why momentum really works (2017)', url: 'https://distill.pub/2017/momentum/' },
    { title: 'PyTorch: torch.optim.SGD', url: 'https://docs.pytorch.org/docs/stable/generated/torch.optim.SGD.html' },
  ],
};
