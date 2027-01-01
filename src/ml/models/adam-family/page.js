const t = String.raw;

export default {
  slug: 'adam-family',
  title: 'AdaGrad, RMSProp, Adam, AdamW',
  also: ['Adam', 'AdamW', 'RMSProp', 'AdaGrad', 'Adaptive learning rates'],
  family: 'training',
  level: 2,
  about: 'Four ways to give every weight a step length of its own, from the slopes it has seen so far.',
  idea: [
    'Plain gradient descent has one learning rate for all weights. If the loss is steep along one weight and flat along another, that rate is too long for the first or too short for the second. These four methods give each weight its own rate.',
    'They remember how large the slopes of each weight have been, and divide by it. A weight with slopes around 30 and one with slopes around 3 then move by about the same amount. What is left of the slope is its direction.',
    'AdaGrad adds up all squares since the start. RMSProp forgets old ones. Adam also averages the slopes themselves, which calms noisy rows. AdamW takes the pull towards zero, the weight decay, out of that division.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All methods stand at the same place. Their memories are zero.', eq: ['goal'] },
    { id: 'slope', title: 'Measure the slope', say: 'One partial derivative for each weight, over all rows or over a few of them. On the long valley the first slopes are −2.6 and 30.', eq: ['goal'] },
    { id: 'memory', title: 'Remember its size', say: 'The square of each slope goes into the memory of its weight. Adam and AdamW keep an average of the slopes as well.', eq: ['adagrad', 'rmsprop', 'first'] },
    { id: 'correct', title: 'Correct the averages', say: 'An average that begins at zero is too small at first. Dividing by 1 − βᵏ takes that out. After many steps this number is 1 and nothing is corrected any more.', eq: ['correct'], ways: ['adam', 'adamw'] },
    { id: 'step', title: 'Step', say: 'Each weight moves by the learning rate times its slope, divided by the root of its remembered squares. The bars show the rate that each weight has at this moment.', eq: ['step', 'decoupled', 'rmsprop', 'adagrad'] },
    { id: 'done', title: 'End', say: 'The steps are used up. The loss at the last place is compared with the lowest one.', eq: ['goal'] },
  ],
  math: [
    { id: 'goal', title: 'The slope', tex: t`g = \nabla L(\theta) = \left( \partial L/\partial\theta_1,\; \partial L/\partial\theta_2 \right)^{\!\top}`, say: 'All methods get the same slope, from all rows or from a few. They differ only in what they do with it. Every formula below is meant for each weight on its own.', signs: [['L', 'the loss'], [t`\theta`, 'the weights'], [t`\partial L/\partial\theta_1`, 'slope along the first weight'], [t`\partial L/\partial\theta_2`, 'slope along the second weight'], ['g', 'the slope of this step']] },
    { id: 'adagrad', title: 'AdaGrad', tex: t`s \leftarrow s + g^2, \qquad \theta \leftarrow \theta - \frac{\eta}{\sqrt{s} + \varepsilon}\, g`, say: 'The sum only grows, so the steps only get shorter: on the long valley the first five are 0.1, 0.069, 0.056, 0.048 and 0.043 long along the floor. No plan for the rate is needed, but the walk may slow down long before the goal.', signs: [['s', 'memory of the squares'], [t`\eta`, 'learning rate'], [t`\varepsilon`, 'a tiny number, so that nothing is divided by zero'], [t`\theta`, 'the weights']] },
    { id: 'rmsprop', title: 'RMSProp', tex: t`s \leftarrow \rho\, s + (1 - \rho)\, g^2, \qquad \theta \leftarrow \theta - \frac{\eta}{\sqrt{s} + \varepsilon}\, g`, say: 'An average in place of the sum: old squares fade, and the steps don\'t die out. The average begins at zero and is not corrected, so the first step has the length η/√(1 − ρ), for ρ = 0.99 ten times the rate.', signs: [[t`\rho`, 'memory: 0.99 looks back over about 100 steps'], ['s', 'average of the squares'], [t`\eta`, 'learning rate'], [t`\theta`, 'the weights']] },
    { id: 'first', title: 'The two averages of Adam', tex: t`m \leftarrow \beta_1 m + (1 - \beta_1)\, g, \qquad s \leftarrow \beta_2 s + (1 - \beta_2)\, g^2`, say: 'm is the average slope, s the average square. Slopes that keep changing their sign cancel out in m, but not in s.', signs: [['m', 'average of the slopes'], ['s', 'average of the squares'], [t`\beta_1`, 'memory of m, mostly 0.9'], [t`\beta_2`, 'memory of s, mostly 0.999']] },
    { id: 'correct', title: 'The correction', tex: t`\hat m = \frac{m}{1-\beta_1^k}, \qquad \hat s = \frac{s}{1-\beta_2^k}`, say: 'After the first step m is a tenth of the slope and s a thousandth of its square. Divided by 0.1 and 0.001 both are right at once.', signs: [['k', 'number of the step'], [t`1-\beta_1^k`, 'how full the first average is'], [t`1-\beta_2^k`, 'how full the second average is'], [t`\hat m, \hat s`, 'the corrected averages']] },
    { id: 'step', title: 'The step of Adam', tex: t`\theta \leftarrow \theta - \eta\, \frac{\hat m}{\sqrt{\hat s} + \varepsilon}`, say: 'In the first step the fraction is g divided by its own size, so each weight moves by η, whether its slope is 30 or 0.003. Later the fraction is near 1 where the slopes agree and near 0 where they only shake.', signs: [[t`\eta`, 'learning rate, about the longest step of one weight'], [t`\theta`, 'the weights'], [t`\varepsilon`, 'a tiny number, here 1e-8']] },
    { id: 'decoupled', title: 'The step of AdamW', tex: t`\theta \leftarrow (1 - \eta\lambda)\,\theta - \eta\, \frac{\hat m}{\sqrt{\hat s} + \varepsilon}`, say: 'The weight decay shrinks every weight by the same part and never enters m or s. In the other three it is added to the slope, g + λθ, and is divided like the slope.', signs: [[t`\lambda`, 'weight decay'], [t`\eta`, 'learning rate'], [t`\theta`, 'the weights']] },
  ],
  derive: [
    { tex: t`\min_{d_1, d_2, \dots > 0} \; \sum_i \frac{s_i}{d_i} + c \sum_i d_i, \qquad s_i = \sum_k g_{k,i}^2 \quad\Longrightarrow\quad \frac{\partial}{\partial d_i} = -\frac{s_i}{d_i^2} + c = 0 \;\Longrightarrow\; d_i \propto \sqrt{s_i}`, say: 'Why divide by a root of squares? If weight i is stepped with the rate η/d, the bound that can be proved for the loss of AdaGrad above the best one has two parts: one grows with the squared slopes divided by d, the other with d itself. The best d is the root of the sum of the squares.' },
    { tex: t`g_{k,i} \to c_i\, g_{k,i} \quad\Longrightarrow\quad \frac{c_i\, \hat m_i}{\sqrt{c_i^2\, \hat s_i}} = \frac{\hat m_i}{\sqrt{\hat s_i}}`, say: 'If all slopes of one weight are c times as large, c cancels (apart from ε). So the walls of the long valley may be 25 or 1,000 times as steep as its floor: Adam takes the same path, in our run equal to 4e-10.' },
    { tex: t`m_k = (1 - \beta_1) \sum_{i=1}^{k} \beta_1^{\,k-i} g_i`, say: 'Now the correction. Put the rule for m into itself step after step, beginning with m = 0. Each older slope has one more factor β₁.' },
    { tex: t`(1 - \beta_1) \sum_{i=1}^{k} \beta_1^{\,k-i} = 1 - \beta_1^k`, say: 'The weights of an average should add up to 1. Here they are a geometric series and add up to less, in the first step only to 0.1.' },
    { tex: t`\mathbb E[m_k] = \mathbb E[g]\,(1 - \beta_1^k) \;\Longrightarrow\; \mathbb E[\hat m_k] = \mathbb E[g], \qquad \mathbb E[\hat s_k] = \mathbb E[g^2]`, say: 'If the slopes come from the same distribution for a while, m is too small by exactly this factor, and dividing repairs it. The same works for the squares with β₂.' },
    { tex: t`\frac{m_1}{\sqrt{s_1}} = \frac{(1 - \beta_1)\, g}{\sqrt{(1 - \beta_2)\, g^2}} = \frac{0.1}{\sqrt{0.001}}\, \operatorname{sign}(g) = 3.16\, \operatorname{sign}(g)`, say: 'Without the correction the two errors don\'t cancel, because s fills up more slowly than m. The first step is 3.16 times too long, and in our run the fifth goes 5.2 times the rate along the floor. Switch it off and watch the walk overshoot.' },
    { tex: t`g + \lambda\theta = \nabla\!\left( L + \tfrac{\lambda}{2} \lVert\theta\rVert^2 \right), \qquad \theta - \eta\,(g + \lambda\theta) = (1 - \eta\lambda)\,\theta - \eta\, g`, say: 'Two ideas with one name. L2 adds a penalty to the loss, weight decay shrinks the weights. For plain descent both are the same step, as this line shows.' },
    { tex: t`\theta - \eta\, \frac{g + \lambda\theta}{\sqrt{\hat s}} = \theta - \eta\, \frac{g}{\sqrt{\hat s}} - \frac{\eta\lambda}{\sqrt{\hat s}}\, \theta \;\;\ne\;\; (1 - \eta\lambda)\,\theta - \eta\, \frac{g}{\sqrt{\hat s}}`, say: 'With the division they part (written here without the average m). Inside the slope, a weight with large slopes is pulled less. AdamW pulls all weights by the same part.' },
    { tex: t`\text{L2: } \nabla L(\theta) = -\lambda\,\theta, \qquad \text{AdamW: } \hat m = -\lambda \sqrt{\hat s}\;\theta`, say: 'Where does each come to rest? Set the step to zero. With L2 inside it is the lowest place of the loss with penalty, as for plain descent. AdamW rests where the pull balances the slope measured by its usual size: a strong pull where the slopes are noisy, hardly any where they are calm.' },
  ],
  flow: {
    tex: t`\frac{dm}{dt} = \frac{\nabla L(\theta) - m}{\tau_1}, \quad \frac{ds}{dt} = \frac{\nabla L(\theta)^2 - s}{\tau_2}, \quad \frac{d\theta}{dt} = -\frac{m / (1 - e^{-t/\tau_1})}{\sqrt{s / (1 - e^{-t/\tau_2})} + \varepsilon} \;(-\,\lambda\theta \text{ for AdamW})`,
    say: 'A descent with two memories: m and s follow the slope and its square with a delay, and the weights flow along their ratio. Cut the time into pieces of the length η and take an Euler step in each, first for m and s, then for the weights: these are the steps of Adam, with the memories τ₁ = η/(1 − β₁) and τ₂ = η/(1 − β₂), and with βᵏ in place of the exponentials. With the rate 0.1 these are 1 and 100. We checked it: on the long valley the 150 steps are never more than 0.0314 away from the solution of the equation, and 0.0157, 0.0079 and 0.0039 when the rate is halved again and again while the memories keep their length in time. RMSProp is the same without m and without the corrections. For AdaGrad the time of a step is η², and the equation is dθ/dt = −∇L/√s with ds/dt = ∇L², where s stands for η² times the sum of the squares. Both begin with s = 0, where their speed has no limit, so their steps come closer more slowly, about like the root of one piece of time. The dashed curve in the picture is the solution.',
    signs: [['t', 'time: rate times number of steps'], [t`\tau_1, \tau_2`, 'how long the two memories last'], ['m, s', 'the averages of the slope and of its square'], [t`\lambda`, 'weight decay']],
    view: 'flow',
  },
  ways: {
    adam: { say: 'Both averages, both corrected. To bring the loss of the long valley below a millionth it takes 152 steps at the rate 0.1, and 154 when the walls are 1,000 times as steep as the floor. Plain descent at half its limit needs 185 and 7,513.', good: 'Works with its usual settings on very different problems, and the rate has a clear meaning: about the longest step of one weight.', bad: 'Keeps two more numbers for each weight, and with a fixed rate it never comes fully to rest.' },
    adamw: { say: 'Adam with the decay apart from the slope. Without decay it is the same as Adam, so set the decay above 0 to see a difference: on the landscape Yes or no with decay 0.1, Adam stays 0.041 above the lowest loss after 150 steps, AdamW 0.0048. Adam has arrived where the loss with its penalty is lowest.', good: 'Rate and decay can be chosen apart from each other. A common choice for training transformers.', bad: 'What it makes small is no longer a loss with a penalty that could be written down beforehand.' },
    rmsprop: { say: 'One average and no correction. Its first step along each weight is 10 times the rate, which helps here: 20 steps to a millionth on the long valley.', good: 'One memory less than Adam, and quick where a long first step does no harm.', bad: 'On the same valley the loss is 4e-77 after 150 steps and 0.3 after 800. The large squares are forgotten, and the own rates grow until the steps are too long.' },
    adagrad: { say: 'The sum of all squares. The steps shrink like one over the root of their number, and the walk comes to rest on its own: 1,318 steps to a millionth on the long valley, whatever its stretch.', good: 'Good for weights that get a slope only now and then, like rare words: their rate stays long.', bad: 'With the rate 0.1 the loss is still above a millionth after 20,000 steps on Rosenbrock\'s valley and on the raw regression.' },
  },
  cost: { train: t`O(ndT)`, predict: 'O(1)', memory: 'O(d)', say: 'The slope costs what it always costs, n·d products for a linear model. The methods add a few operations for each weight. AdaGrad and RMSProp keep one more number for each weight, Adam and AdamW two.' },
  good: [
    'Weights whose slopes differ a thousandfold can share one rate, if they have about as far to go. The stretch of the long valley changes nothing about the path of Adam.',
    'The rate can be read as a length: with 0.1, no weight moved by more than 0.1 in the first step of Adam.',
    'The step is small where the slopes disagree, because the average of the slopes cancels while the average of the squares does not.',
  ],
  bad: [
    'They only stretch along the axes. In the raw regression the valley runs diagonally, and Adam needs 3,152 steps to come within a millionth of the lowest loss, RMSProp and AdaGrad more than 20,000.',
    'With a fixed rate they keep moving. With one row at a time, the scaled regression stays on average 0.019 above the lowest loss with the rate 0.1, 0.0018 with 0.01 and 0.00018 with 0.001.',
    'There are simple convex problems on which Adam does not arrive at the best place, because it forgets rare large slopes.',
    'On the rough ground all of them end in the hollow beside the start with the rate 0.1, as plain descent does.',
  ],
  mistakes: [
    'Taking the rate of plain descent. Adam usually wants 0.001 or less for networks. 0.1 is right for the small landscapes here, where the goal is 2 or 3 units away.',
    'Leaving columns unscaled because each weight has its own rate. A column a hundred times as small needs a weight a hundred times as large, and that is a longer way: 5,311 steps in place of 150 on the scaled regression.',
    'Setting weight decay in Adam and expecting AdamW. Inside the slope it is L2, and it is divided by the size of the slopes.',
    'Keeping the rate fixed to the end. Let it fall with a schedule, or the weights shake around the goal.',
    'Forgetting the two averages when a training run is saved and continued. They then begin at zero again.',
    'Reading the own rates as importance. They only say how large the slopes of a weight have been.',
  ],
  code: {
    numpy: `import numpy as np

def slope(w):                          # the long valley: (a^2 + 25 b^2) / 2
    return np.array([w[0], 25 * w[1]])

def walk(way, steps=150, rate=0.1, beta1=0.9, beta2=0.999, rho=0.99, decay=0.0):
    w = np.array([-2.6, 1.2])
    m, s, path = np.zeros(2), np.zeros(2), [w.copy()]
    for k in range(1, steps + 1):
        g = slope(w)
        if way == 'adamw':
            w = w * (1 - rate * decay)      # apart from the slope
        else:
            g = g + decay * w               # inside the slope
        if way == 'adagrad':
            s = s + g * g
            w = w - rate * g / (np.sqrt(s) + 1e-10)
        elif way == 'rmsprop':
            s = rho * s + (1 - rho) * g * g
            w = w - rate * g / (np.sqrt(s) + 1e-8)
        else:
            m = beta1 * m + (1 - beta1) * g
            s = beta2 * s + (1 - beta2) * g * g
            m_hat = m / (1 - beta1 ** k)
            s_hat = s / (1 - beta2 ** k)
            w = w - rate * m_hat / (np.sqrt(s_hat) + 1e-8)
        path.append(w.copy())
    return np.array(path)

for way in ['adagrad', 'rmsprop', 'adam', 'adamw']:
    a, b = walk(way)[-1]
    print(f'{way:8} loss after 150 steps: {(a * a + 25 * b * b) / 2:.2e}')

answer = walk('adam')`,
    library: `import torch

def walk(make, steps=150):
    w = torch.tensor([-2.6, 1.2], dtype=torch.float64, requires_grad=True)
    optimiser, path = make([w]), [w.detach().clone()]
    for _ in range(steps):
        optimiser.zero_grad()
        loss = (w[0] ** 2 + 25 * w[1] ** 2) / 2
        loss.backward()
        optimiser.step()
        path.append(w.detach().clone())
    return torch.stack(path).numpy()

ways = {
    'adagrad': lambda p: torch.optim.Adagrad(p, lr=0.1),
    'rmsprop': lambda p: torch.optim.RMSprop(p, lr=0.1, alpha=0.99),
    'adam': lambda p: torch.optim.Adam(p, lr=0.1),
    'adamw': lambda p: torch.optim.AdamW(p, lr=0.1, weight_decay=0.0),
}
for name, make in ways.items():
    a, b = walk(make)[-1]
    print(f'{name:8} loss after 150 steps: {(a * a + 25 * b * b) / 2:.2e}')

answer = walk(ways['adam'])`,
    libraryName: 'PyTorch',
    way: 'adam',
    params: { land: 'valley', stretch: 25, rate: 0.1, rounds: 150 },
    gives: 'path',
    same: 'exact',
    near: 1e-9,
  },
  stage: {
    sets: [], way: 'adam', views: ['surface', 'flow', 'bars', 'series:race', 'values'], params: {},
    names: { values: { loss: 'Loss', slope: 'Length of the slope', moved: 'Length of the step' } },
  },
  large: null,
  related: ['gradient-descent', 'momentum', 'stochastic-gradient-descent', 'learning-rate-schedules', 'newton-and-lbfgs', 'regularisation'],
  sources: [
    { title: 'J. Duchi, E. Hazan, Y. Singer: Adaptive subgradient methods for online learning and stochastic optimization (2011)', url: 'https://jmlr.org/papers/v12/duchi11a.html' },
    { title: 'G. Hinton: Neural networks for machine learning, lecture 6, with RMSProp (2012)', url: 'https://www.cs.toronto.edu/~tijmen/csc321/slides/lecture_slides_lec6.pdf' },
    { title: 'D. Kingma, J. Ba: Adam, a method for stochastic optimization (2014)', url: 'https://arxiv.org/abs/1412.6980' },
    { title: 'I. Loshchilov, F. Hutter: Decoupled weight decay regularization (2017)', url: 'https://arxiv.org/abs/1711.05101' },
    { title: 'S. Reddi, S. Kale, S. Kumar: On the convergence of Adam and beyond (2018)', url: 'https://arxiv.org/abs/1904.09237' },
    { title: 'A. Belotto da Silva, M. Gazeau: A general system of differential equations to model first order adaptive algorithms (2018)', url: 'https://arxiv.org/abs/1810.13108' },
    { title: 'A. Barakat, P. Bianchi: Convergence and dynamical behavior of the Adam algorithm for non-convex stochastic optimization (2018)', url: 'https://arxiv.org/abs/1810.02263' },
    { title: 'PyTorch: torch.optim.AdamW', url: 'https://docs.pytorch.org/docs/stable/generated/torch.optim.AdamW.html' },
  ],
};
