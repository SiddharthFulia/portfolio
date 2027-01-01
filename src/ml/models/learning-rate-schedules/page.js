const t = String.raw;

export default {
  slug: 'learning-rate-schedules',
  title: 'Learning rate schedules',
  also: ['Cosine annealing', 'Warm-up', 'One cycle', 'Step decay', 'Learning rate finder'],
  family: 'training',
  level: 2,
  about: 'Plans for the length of the steps: long ones to get there, short ones to come to rest.',
  idea: [
    'With a few rows at a time, each slope is a little wrong. Long steps cross the landscape quickly, but at the goal they keep shaking by the same amount. Short steps shake less and need a long time to arrive. A schedule uses both: first long, then short.',
    'There are several ways to get from long to short: in a few big falls, a little at each step, along half a wave, or only when the loss has stopped getting better. Some plans begin with short steps and grow first, because the ground at the start is often the steepest.',
    'How long is a good first step? A short test finds out: raise the rate at every step, watch the loss, and see where it begins to grow.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All seven plans stand at the same place and will see the same random rows. Only the lengths of their steps differ. The test walks alone.', eq: ['update'] },
    { id: 'up', title: 'The rate goes up', say: 'In a warm-up the first steps are short, where the ground is steep and unknown. In the test the rate keeps growing until the loss shoots up.', eq: ['warmup', 'cycle', 'test'], ways: ['warmup', 'cycle', 'test'] },
    { id: 'hold', title: 'The rate stays', say: 'The walk goes on with the same rate, from the first step to the last or until the next fall.', eq: ['update', 'step', 'plateau'], ways: ['constant', 'step', 'plateau'] },
    { id: 'down', title: 'The rate goes down', say: 'Shorter steps react less to each random slope. Watch the curve of the loss: the shaking becomes smaller with the rate.', eq: ['step', 'exponential', 'cosine', 'warmup', 'cycle', 'plateau'], ways: ['step', 'exponential', 'cosine', 'warmup', 'cycle', 'plateau'] },
    { id: 'read', title: 'Read the curve', say: 'The losses are averaged over neighbours, because each one shakes. Then the lowest place of the curve is looked up.', eq: ['test'], ways: ['test'] },
    { id: 'done', title: 'End', say: 'The steps are used up. The sum of all rates says how far along the gradient flow the plan could go.', eq: ['clock', 'test'] },
  ],
  math: [
    { id: 'update', title: 'The step', tex: t`\theta_{k+1} = \theta_k - \eta_k\, g_k, \qquad g_k = \nabla L(\theta_k) + \xi_k`, say: 'Plain descent, only that the rate has a number k: each step may have its own. The slope g comes from a few rows and is off by chance.', signs: [[t`\eta_k`, 'learning rate of step k'], ['k', 'number of the step, from 0'], ['g_k', 'the slope from the rows of this step'], [t`\xi_k`, 'its error by chance'], [t`\theta`, 'the weights']] },
    { id: 'step', title: 'In steps', tex: t`\eta_k = \eta\, \gamma^{\lfloor k / K \rfloor}`, say: 'After every K steps the rate is multiplied by γ. With 3 falls in 200 steps and γ = 0.3 it goes 0.3, 0.09, 0.027, 0.0081.', signs: [[t`\eta`, 'highest rate'], [t`\eta_k`, 'rate of step k'], [t`\gamma`, 'what a fall leaves'], ['K', 'steps between two falls'], ['k', 'number of the step']] },
    { id: 'exponential', title: 'Exponential', tex: t`\eta_k = \eta\, \gamma^{k}, \qquad \gamma = r^{1/T}`, say: 'The same small fall at each step. After T steps the part r of the highest rate is left.', signs: [[t`\eta`, 'highest rate'], [t`\eta_k`, 'rate of step k'], ['r', 'the part left at the end'], ['T', 'number of steps'], ['k', 'number of the step']] },
    { id: 'cosine', title: 'Cosine', tex: t`\eta_k = \eta_{\text{end}} + \tfrac12 \left( \eta - \eta_{\text{end}} \right) \left( 1 + \cos\frac{\pi k}{T} \right)`, say: 'Half a wave. The rate stays long for a while, falls fastest in the middle and creeps into the end.', signs: [[t`\eta`, 'highest rate'], [t`\eta_{\text{end}}`, 'rate at the end'], [t`\eta_k`, 'rate of step k'], ['T', 'number of steps'], ['k', 'number of the step']] },
    { id: 'warmup', title: 'Warm-up, then cosine', tex: t`\eta_k = \begin{cases} \eta\, \dfrac{k+1}{W+1} & k < W \\[2mm] \eta_{\text{end}} + \tfrac12 (\eta - \eta_{\text{end}}) \left( 1 + \cos\dfrac{\pi (k - W)}{T - W} \right) & k \ge W \end{cases}`, say: 'A straight way up over W steps, then the cosine over the rest. The first step has only a small part of the highest rate.', signs: [['W', 'steps of the warm-up'], [t`\eta`, 'highest rate'], [t`\eta_k`, 'rate of step k'], ['T', 'number of all steps'], ['k', 'number of the step']] },
    { id: 'cycle', title: 'One cycle', tex: t`\frac{\eta}{25} \;\longrightarrow\; \eta \;\longrightarrow\; \frac{\eta}{250\,000}, \qquad \eta_k = b + \tfrac12 (a - b)(1 + \cos \pi x)`, say: 'Two half waves, one up and one down. In each of them a is the rate at its beginning, b the one at its end and x goes from 0 to 1. Momentum does the opposite: it is 0.1 lower where the rate is highest.', signs: [[t`\eta`, 'highest rate'], [t`\eta_k`, 'rate of step k'], ['a, b', 'rates at the beginning and end of a half wave'], ['x', 'how much of this half wave is over'], ['k', 'number of the step']] },
    { id: 'plateau', title: 'On a plateau', tex: t`\eta_{k+1} = \begin{cases} \gamma\, \eta_k & \text{if the loss was not better for more than } P \text{ steps} \\ \eta_k & \text{else} \end{cases}`, say: 'The only plan that looks at the loss. Better means lower by at least a ten thousandth of it. After a fall the counting begins again.', signs: [['P', 'patience'], [t`\gamma`, 'what a fall leaves'], [t`\eta_k`, 'rate of step k'], ['k', 'number of the step']] },
    { id: 'test', title: 'The test', tex: t`\eta_k = \eta_{\text{first}} \left( \frac{\eta_{\text{last}}}{\eta_{\text{first}}} \right)^{k/(T-1)}, \qquad \eta_{\text{max}} = \tfrac13\, \eta_{\text{low}}`, say: 'Every step multiplies the rate by the same number, until the averaged loss is four times its best value and higher than at the start. The lesson advises a third of the rate with the lowest loss. Others take the rate where the loss falls fastest.', signs: [[t`\eta_k`, 'rate of step k'], [t`\eta_{\text{low}}`, 'rate where the averaged loss was lowest'], [t`\eta_{\text{max}}`, 'the advice for the highest rate'], ['k', 'number of the step']] },
    { id: 'clock', title: 'The clock', tex: t`\tau = \sum_{k} \eta_k`, say: 'All rates added up. It is the time on the gradient flow that a plan can use. In 200 steps with the rate 0.3 a constant rate collects 60, the cosine 30.4, one cycle 30.1, falls in steps 21.3 and the exponential plan 13.', signs: [[t`\tau`, 'time of the flow'], [t`\eta_k`, 'rate of step k']] },
    { id: 'floor', title: 'The height of the shaking', tex: t`\mathbb E\left[ L - L^* \right] \to \tfrac12 \sum_i \frac{\eta\, \sigma_i^2}{2 - \eta \lambda_i}`, say: 'With a constant rate the loss does not go to its lowest value but hovers this much above it. For the round bowl with one row at a time the formula gives 0.0635 for the rate 0.3 and 0.0189 for 0.1. Over 400,000 steps we measured 0.0636 and 0.0190.', signs: [[t`\sigma_i^2`, 'variance of the slope by chance, along direction i'], [t`\lambda_i`, 'bend of the ground along direction i'], ['L^*', 'the lowest loss']] },
  ],
  derive: [
    { tex: t`e_{k+1} = (1 - \eta_k \lambda)\, e_k - \eta_k\, \xi_k, \qquad e_k = \theta_k - \theta^*`, say: 'Look at one direction of a parabola with the bend λ. There the slope is λ times the distance from the goal, plus an error by chance.' },
    { tex: t`V_{k+1} = (1 - \eta_k \lambda)^2\, V_k + \eta_k^2\, \sigma^2, \qquad V_k = \mathbb E[e_k^2]`, say: 'Square it and take the mean. The mixed part is zero on average, because the new error knows nothing of the place. One part shrinks the distance, the other adds fresh noise.' },
    { tex: t`V = (1 - \eta\lambda)^2 V + \eta^2 \sigma^2 \;\Longrightarrow\; V = \frac{\eta\, \sigma^2}{\lambda\,(2 - \eta\lambda)}`, say: 'With a constant rate both parts balance at some point. The mean square of the distance that is left is about proportional to the rate. Above the lowest loss this direction stands by λV/2 on average, and that gives the height of the shaking.' },
    { tex: t`\prod_k (1 - \eta_k \lambda) \approx e^{-\lambda \sum_k \eta_k} \to 0 \quad\Longleftrightarrow\quad \sum_k \eta_k = \infty, \qquad \sum_k \eta_k^2 < \infty`, say: 'What must a plan without an end fulfil? The start has to be forgotten, so the rates must add up to infinity. The noise must die out, and it surely does if the squares add up to a finite number. This is the condition of Robbins and Monro.' },
    { tex: t`\frac{\partial V_{k+1}}{\partial \eta_k} = -2\lambda (1 - \eta_k \lambda) V_k + 2 \eta_k \sigma^2 = 0 \;\Longrightarrow\; \eta_k = \frac{\lambda V_k}{\lambda^2 V_k + \sigma^2}`, say: 'Which rate is best for the next step? Far away, where V is large, it is 1/λ, the jump to the bottom. Close to the goal it is small.' },
    { tex: t`\frac{1}{V_{k+1}} = \frac{1}{V_k} + \frac{\lambda^2}{\sigma^2} \;\Longrightarrow\; \eta_k = \frac{1}{\lambda\,(k + 1) + \sigma^2 / (\lambda V_0)}`, say: 'Put it in. Every step adds the same amount to 1/V, so the best plan falls like one over the number of the step. On the round bowl it ends after 200 steps 0.0018 above the lowest loss, as the formula says. The best ready plan, exponential from the rate 0.3, reaches 0.0026.' },
    { tex: t`\lambda \text{ unknown, and different in each direction}`, say: 'Why does nobody use exactly this plan? It needs the bend and the noise, and every direction wants its own. The cosine and the exponential plan go through many rates, so each direction meets one that suits it.' },
    { tex: t`\sum_{k=0}^{T-1} \tfrac12\,\eta \left( 1 + \cos\frac{\pi k}{T} \right) = \tfrac12\, \eta\, (T + 1)`, say: 'The price of a plan is time. The cosines of the first and second half cancel except for the first one, so a cosine plan that ends at zero gets only half as far along the flow as the constant rate.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} = -\eta(t)\, \nabla L(\theta), \quad \tau(t) = \int_0^t \eta(u)\, du \quad\Longrightarrow\quad \frac{d\theta}{d\tau} = \frac{d\theta}{dt} \Big/ \frac{d\tau}{dt} = -\nabla L(\theta)`,
    say: 'A schedule does not change where the flow goes. It only changes the clock. Measured in the time τ, the sum of all rates, every plan follows the same curve, and its area decides how far it gets. The dashed curve in the picture is this flow, and the dot shows where the clock of the chosen plan stands. Real steps leave the curve for two reasons. They are long: with the highest rate 0.3 and 40 steps the cosine plan is up to 0.28 away from the flow on the smallest network. With half the rate and twice the steps it is 0.17, then 0.10 and 0.055. A warm-up stays closer, 0.15 in place of 0.28, because the steep first part is walked in short steps. And they are noisy: with the noise the equation gets a second part, dθ = −∇L dτ + √η σ dW, whose strength is the root of the rate. So lowering the rate is like cooling: the same road, with less and less shaking.',
    signs: [['t', 'number of the step, as a smooth time'], [t`\eta(t)`, 'the plan'], [t`\tau`, 'the clock of the flow, the area under the plan']],
    view: 'flow',
  },
  ways: {
    constant: { say: 'No plan. With one row at a time, 200 steps and the rate 0.3 it ends on average 0.018 above the lowest loss of the smallest network, and after 1,000 steps it is still 0.018.', good: 'Right when the slope has no noise: with all rows it ends at 0.0013 and the cosine at 0.0031. Waiting for a plateau then does the same as no plan.', bad: 'With noise it never comes to rest, however long it runs.' },
    step: { say: 'A few big falls at fixed times. 0.0062 in the same race, and 0.0025 after 1,000 steps.', good: 'Easy to read: in the 10 steps after the first fall the mean height goes from 0.019 to 0.012.', bad: 'Somebody has to choose when and by how much. A fall that comes too early freezes the walk on the way.' },
    exponential: { say: 'The same factor at each step. 0.0076 after 200 steps, and the best of all after 1,000 with 0.0023.', good: 'Goes through all sizes of steps evenly, which helps when the right size is not known.', bad: 'Falls quickly from the beginning and collects the smallest sum of rates. With the highest rate 0.1 it does not arrive: 0.10, where the cosine has 0.0093.' },
    cosine: { say: 'Long for a while, then down in a smooth curve. 0.0056, the best of the seven after 200 steps.', good: 'Nothing to choose but the highest rate and the number of steps. That is why it is used so often.', bad: 'The number of steps must be known beforehand. Stopped halfway, the rate is still at half its height.' },
    warmup: { say: 'First up in a straight line, then the cosine. With the rate 0.3 it gains nothing here: 0.0057. With 1.5, which is too much for the first steps, it ends at 0.017 and the plain cosine at 0.019. With 2.5 the cosine flies away in 51 of 100 runs, with a warm-up in 7.', good: 'Allows a higher rate when the ground at the start is steeper than at the goal. Common for large batches and for transformers.', bad: 'One more number to choose, and the steps of the warm-up are missing later.' },
    cycle: { say: 'One half wave up, one down to almost nothing, and momentum the other way round. 0.0058 without momentum. With the momentum 0.9 and the rate 0.05 it is the best with 0.0060, where the cosine has 0.021.', good: 'Made for short trainings with a high rate and momentum.', bad: 'The whole plan hangs on the highest rate. Run the test first.' },
    plateau: { say: 'Waits until the loss has not become better for a while. 0.0089, and after 1,000 steps the same: by then the rate is almost zero.', good: 'The only plan that reacts to what happens, and it needs no number of steps.', bad: 'Noise looks like a plateau. With little patience the rate falls again and again, long before the goal.' },
    test: { say: 'Not a training but a measurement: the rate grows at each step until the loss shoots up. A cosine plan with a third of the rate where the loss was lowest ended 0.0064 above the lowest loss on average. The best rate by hand gave 0.0054.', good: 'One short run in place of many trainings with guessed rates.', bad: 'Needs the noise of small batches. With all rows the walk has long arrived when the steps become too long, and the advice is too high: 1.92 where only 0.694 is allowed.' },
  },
  cost: { train: t`O(bdT)`, predict: 'O(1)', memory: 'O(d)', say: 'A schedule costs nothing by itself, one formula for each step. The T steps cost what they always cost, a slope over b rows and d weights. Waiting for a plateau also needs the loss over the held-out rows now and then.' },
  good: [
    'The cheapest way to a better end: in the race here with the rate 0.3 every plan at least halves the height of the constant rate above the lowest loss. With 0.1 the constant rate does as well as the best of them.',
    'Works together with every optimiser, with plain descent as well as with Adam.',
    'The first long steps can jump over shallow hollows in which short steps would end.',
  ],
  bad: [
    'Most plans need the number of steps beforehand, and a training that goes on longer needs a new plan.',
    'A plan can\'t repair a wrong highest rate. Too low, and it never arrives: with 0.1 the exponential plan ended about 13 times as high as with 0.3.',
    'What looks like learning after a fall is often only less shaking. Small steps add little new.',
  ],
  mistakes: [
    'Counting epochs where the plan counts steps, or the other way round. Draw the plan before the training.',
    'Letting the rate fall on the loss of each single batch. Use the loss over held-out rows, and enough patience.',
    'Trusting one way to read the test. On most landscapes here a third of the rate with the lowest loss beats the fastest fall, on the smallest network 0.0064 to 0.18. With plain descent on handwritten digits the fastest fall won, 0.14 to 0.22.',
    'Thinking that the first steps hardly matter. On Two valleys with the rate 0.5 and all rows, plans without a warm-up jump over the ridge in the first step and end in the other valley. Here it is the deeper one, elsewhere it may not be.',
    'Calling the scheduler before the optimiser in PyTorch. The first rate of the plan is then skipped.',
  ],
  code: {
    numpy: `import numpy as np

T, top, end = 200, 0.07, 0.01          # steps, highest rate, part left at the end
k = np.arange(T)
wave = lambda a, b, x: b + (a - b) / 2 * (1 + np.cos(np.pi * x))

W = 40                                 # a fifth of the steps goes up
plans = {
    'constant': np.full(T, top),
    'in steps': top * 0.3 ** (k // 50),
    'exponential': top * end ** (k / T),
    'cosine': wave(top, end * top, k / T),
    'warm-up': np.where(k < W, top * (k + 1) / (W + 1), wave(top, end * top, (k - W) / (T - W))),
}

def walk(rates):                       # the long valley: (a^2 + 25 b^2) / 2
    w = np.array([-2.6, 1.2])
    path = [w]
    for rate in rates:
        w = w - rate * np.array([w[0], 25 * w[1]])
        path.append(w)
    return np.array(path)

for name, rates in plans.items():
    a, b = walk(rates)[-1]
    print(f'{name:12} sum of rates {rates.sum():6.2f}   loss {(a * a + 25 * b * b) / 2:.2e}')

answer = walk(plans['warm-up'])`,
    library: `import torch
from torch.optim import lr_scheduler

T, top, end, W = 200, 0.07, 0.01, 40
w = torch.tensor([-2.6, 1.2], dtype=torch.float64, requires_grad=True)
optimiser = torch.optim.SGD([w], lr=top)
up = lr_scheduler.LinearLR(optimiser, start_factor=1 / (W + 1), total_iters=W)
down = lr_scheduler.CosineAnnealingLR(optimiser, T_max=T - W, eta_min=end * top)
plan = lr_scheduler.SequentialLR(optimiser, [up, down], milestones=[W])

path, rates = [w.detach().clone()], []
for _ in range(T):
    rates.append(optimiser.param_groups[0]['lr'])
    optimiser.zero_grad()
    loss = (w[0] ** 2 + 25 * w[1] ** 2) / 2
    loss.backward()
    optimiser.step()
    plan.step()                        # after the optimiser
    path.append(w.detach().clone())

print('sum of rates:', round(sum(rates), 2))
answer = torch.stack(path).numpy()`,
    libraryName: 'PyTorch',
    way: 'warmup',
    params: { land: 'valley', rate: 0.07, rounds: 200, rows: 'all', end: 0.01, warm: 0.2, momentum: 0 },
    gives: 'path',
    same: 'exact',
    near: 1e-9,
  },
  stage: {
    sets: [], way: 'cosine', views: ['surface', 'series:rate', 'series:race', 'flow', 'bars', 'values'], params: {},
    names: { values: { loss: 'Loss', rate: 'Learning rate' } },
  },
  large: null,
  related: ['gradient-descent', 'stochastic-gradient-descent', 'momentum', 'adam-family', 'early-stopping', 'neural-network'],
  sources: [
    { title: 'H. Robbins, S. Monro: A stochastic approximation method (1951)', url: 'https://doi.org/10.1214/aoms/1177729586' },
    { title: 'I. Loshchilov, F. Hutter: SGDR, stochastic gradient descent with warm restarts (2016)', url: 'https://arxiv.org/abs/1608.03983' },
    { title: 'P. Goyal and others: Accurate, large minibatch SGD: training ImageNet in 1 hour (2017)', url: 'https://arxiv.org/abs/1706.02677' },
    { title: 'L. Smith: Cyclical learning rates for training neural networks (2015)', url: 'https://arxiv.org/abs/1506.01186' },
    { title: 'L. Smith, N. Topin: Super-convergence: very fast training of neural networks using large learning rates (2017)', url: 'https://arxiv.org/abs/1708.07120' },
    { title: 'Q. Li, C. Tai, W. E: Stochastic modified equations and adaptive stochastic gradient algorithms (2017)', url: 'https://arxiv.org/abs/1511.06251' },
    { title: 'PyTorch: torch.optim, how to adjust the learning rate', url: 'https://docs.pytorch.org/docs/stable/optim.html' },
  ],
};
