const t = String.raw;

export default {
  slug: 'bandits',
  title: 'Bandits',
  also: ['Multi-armed bandits', 'ε-greedy', 'UCB1', 'Thompson sampling'],
  family: 'reward',
  level: 1,
  about: 'Some machines, and nobody says which one pays best. Every pull is a look around or a use of what is known.',
  idea: [
    'Several machines stand in a row. Each one pays with a chance of its own, and you don\'t know the chances. You have a number of pulls and want as much as possible. Each pull does two things at once: it pays, and it says a little about one machine.',
    'If you always take the best machine so far, bad luck at the start can hide the really best one for ever. If you keep trying all of them, you waste pulls on machines that you know are bad. A rule for this has to do both, and do less and less of the second.',
    'The same question comes up whenever you can only learn by doing: which headline to show, which medicine to give in a study, which setting to try next. What was lost against always taking the best machine is called the regret. A good rule keeps it growing slower and slower.',
  ],
  phases: [
    { id: 'start', title: 'Nothing is known', say: 'No machine has paid yet. The worth of the best one is shown for you, the rule never sees it.', eq: ['regret'] },
    { id: 'choose', title: 'Choose a machine', say: 'The rule looks at what each machine has paid and how often it was pulled, and picks one. Here the three ways differ, everything else is the same.', eq: ['epsilon', 'ucb', 'thompson'] },
    { id: 'pull', title: 'Pull', say: 'The machine pays an amount drawn by chance. Only this one number comes back. What the other machines would have paid stays unknown.', eq: ['pay'] },
    { id: 'learn', title: 'Learn', say: 'The mean of this machine moves towards the payment, by one part in the number of its pulls. The other means stay where they are.', eq: ['mean'] },
    { id: 'many', title: 'Again and again', say: 'The same three steps, faster. Beside the run that you watch many others go on, each with luck of its own. Their mean regret shows what the rule is worth.', eq: ['regret'] },
    { id: 'done', title: 'Done', say: 'All pulls are used. The dashed lines are the other two rules, on the same machines with as many runs.', eq: ['regret'] },
  ],
  math: [
    { id: 'regret', title: 'What is made small', tex: t`R_T = T \mu^* - \mathbb{E} \sum_{t=1}^{T} \mu_{a_t} = \sum_{a} \Delta_a\, \mathbb{E}\, N_a(T), \qquad \Delta_a = \mu^* - \mu_a`, say: 'What the best machine would have paid on average, minus what the chosen ones are worth. Only pulls of worse machines cost something, each one its distance from the best.', signs: [['R_T', 'regret after T pulls'], ['T', 'number of pulls'], [t`\mu_a`, 'worth of one pull of machine a'], [t`\mu^*`, 'worth of the best machine'], [t`\Delta_a`, 'what one pull of machine a costs against the best'], ['N_a', 'how often machine a was pulled']] },
    { id: 'pay', title: 'What a pull pays', tex: t`R \sim \begin{cases} 1 \text{ with chance } \mu_a, \text{ else } 0 & \text{(coins)} \\ \mathcal{N}(\mu_a, \sigma^2) & \text{(amounts)} \end{cases}`, say: 'The first three sets have machines that pay 1 or nothing. The ten machines pay amounts around their mean, with a spread of 1.', signs: [['R', 'the payment'], [t`\sigma`, 'spread of the payments']] },
    { id: 'mean', title: 'The mean, kept up to date', tex: t`\hat\mu_a \leftarrow \hat\mu_a + \frac{1}{N_a} \left( R - \hat\mu_a \right)`, say: 'No list of old payments is needed: the count and the mean are enough.', signs: [[t`\hat\mu_a`, 'mean payment of machine a so far'], ['R', 'the payment that came in'], ['N_a', 'pulls of machine a, this one included']] },
    { id: 'epsilon', title: 'ε-greedy', tex: t`a_t = \begin{cases} \text{any machine} & \text{with chance } \varepsilon \\ \arg\max_a \hat\mu_a & \text{else} \end{cases}`, say: 'A machine without any pull counts as the best one, so each of them is tried early on. When the switch is on, ε stays for 100 pulls and then falls like 100 ε / t.', signs: [[t`\varepsilon`, 'share of random pulls'], [t`\hat\mu_a`, 'mean payment so far']] },
    { id: 'ucb', title: 'Upper confidence bound', tex: t`a_t = \arg\max_a \left( \hat\mu_a + c\, w \sqrt{\frac{\ln t}{N_a}} \right)`, say: 'The mean plus a bonus for not knowing. The bonus falls with each pull of the machine and grows slowly while the others are pulled, so no machine is forgotten for ever.', signs: [['c', 'width of the bound, the root of 2 in the rule UCB1'], ['w', '1 for coins, twice the spread for amounts'], ['t', 'number of this pull'], ['N_a', 'pulls of machine a so far'], [t`\hat\mu_a`, 'its mean payment']] },
    { id: 'thompson', title: 'Thompson sampling', tex: t`\theta_a \sim p(\mu_a \mid \text{payments so far}), \qquad a_t = \arg\max_a \theta_a`, say: 'One guess is drawn from the belief about each machine, and the greatest guess is pulled. So each machine is pulled as often as it seems possible that it is the best.', signs: [[t`\theta_a`, 'the guess drawn for machine a'], ['p', 'the belief: how likely each worth is after the payments']] },
    { id: 'belief', title: 'The belief', tex: t`p = \text{Beta}(1 + S_a,\; 1 + N_a - S_a) \quad\text{or}\quad p = \mathcal{N}\!\left( \frac{S_a}{N_a + \frac{1}{100}},\; \frac{\sigma^2}{N_a + \frac{1}{100}} \right)`, say: 'The first for coins: at the beginning every chance from 0 to 1 is equally likely. The second for amounts of known spread, with a first belief ten times as wide as the payments.', signs: [['S_a', 'sum of the payments of machine a']] },
    { id: 'slope', title: 'The partial derivative', tex: t`L_a(m) = \tfrac12 \sum_{i=1}^{N_a} (R_i - m)^2, \qquad \frac{\partial L_a}{\partial m} = \sum_{i=1}^{N_a} (m - R_i) = 0 \;\Longleftrightarrow\; m = \hat\mu_a`, say: 'The mean is the number with the smallest squared error to all payments of the machine. The machines share nothing, so each has a derivative of its own.', signs: [['m', 'a number that could stand for the machine'], ['R_i', 'payment i of this machine']] },
  ],
  derive: [
    { tex: t`R_T = \sum_{t=1}^{T} \mathbb{E}[\mu^* - \mu_{a_t}] = \sum_{t=1}^{T} \sum_{a} \Delta_a\, P(a_t = a) = \sum_a \Delta_a\, \mathbb{E}\,N_a(T)`, say: 'Sort the lost amounts by machine. The chances that pull t goes to machine a add up to the expected number of its pulls. So a rule is good when it pulls bad machines rarely.' },
    { tex: t`\hat\mu^{(n)} = \frac{1}{n} \sum_{i=1}^{n} R_i = \frac{(n-1)\,\hat\mu^{(n-1)} + R_n}{n} = \hat\mu^{(n-1)} + \frac{1}{n}\left( R_n - \hat\mu^{(n-1)} \right)`, say: 'Take the last payment out of the sum and put the old mean in for the rest. This is the step that the run shows.' },
    { tex: t`\mathbb{E}\,N_a(T) \ge \frac{\varepsilon}{k}\, T \;\Longrightarrow\; R_T \ge \frac{\varepsilon\, T}{k} \sum_a \Delta_a`, say: 'With a fixed ε every one of k machines keeps getting its share of random pulls. So the regret grows at least as fast as a straight line, however long you play. On Five machines with ε = 0.1 that is at least 27 for every 1,000 pulls.' },
    { tex: t`P\left( \mu_a \ge \hat\mu_a + u \right) \le e^{-2 N_a u^2}`, say: 'The inequality of Hoeffding, for payments between 0 and 1: it is unlikely that the mean of many payments lies far below the truth.' },
    { tex: t`e^{-2 N_a u^2} = t^{-4} \;\Longrightarrow\; u = \sqrt{\frac{2 \ln t}{N_a}}`, say: 'Ask that the chance of being wrong falls like 1 over t to the fourth, which is quick enough for the sum over all pulls to stay finite. Solve for u: this is the bonus of UCB1, with c the root of 2.' },
    { tex: t`\mu^* \le \hat\mu_* + u_* \le \hat\mu_a + u_a \le \mu_a + 2 u_a \;\Longrightarrow\; \Delta_a \le 2 u_a \;\Longrightarrow\; N_a \le \frac{8 \ln t}{\Delta_a^2}`, say: 'When all bounds hold, a worse machine a is pulled only if its bound beats that of the best one. Then twice its bonus must cover the distance, and that ends after some pulls.' },
    { tex: t`R_T \le \sum_{a:\, \Delta_a > 0} \frac{8 \ln T}{\Delta_a} + \left( 1 + \frac{\pi^2}{3} \right) \sum_a \Delta_a`, say: 'Put the number of pulls into the first line and add what the rare wrong bounds cost. This is theorem 1 of Auer, Cesa-Bianchi and Fischer: the regret grows like the logarithm of the pulls.' },
    { tex: t`p(\mu \mid R_1, \dots, R_n) \propto \underbrace{1}_{\text{before}} \cdot \prod_{i=1}^{n} \mu^{R_i} (1 - \mu)^{1 - R_i} = \mu^{S} (1 - \mu)^{n - S}`, say: 'The rule of Bayes for a coin. Each payment multiplies the belief by its chance. The result has the shape of a Beta distribution, so two counts hold the whole belief.' },
  ],
  flow: {
    tex: t`\frac{d \hat\mu_a}{ds_a} = \mu_a - \hat\mu_a, \quad s_a = \ln N_a \;\Longrightarrow\; \hat\mu_a(s_a) = \mu_a + e^{-s_a} \left( \hat\mu_a(0) - \mu_a \right)`,
    say: 'On average a payment moves the mean by (μ − mean) / N, and the logarithm of N grows by about 1 / N with each pull. Divide one by the other and let the steps become small: this is the averaged equation of the step. Its solution runs straight to the truth. Every machine has a clock of its own, which only ticks when it is pulled, and the rule decides whose clock ticks. The picture shows the means of the two best machines. The dashed line is the solution when both clocks run alike. The run goes sideways when the best machine is pulled and upright when the second one is, and it shakes, because payments are drawn by chance. For a good rule the clock of the second machine almost stops.',
    signs: [['s_a', 'clock of machine a, the logarithm of its pulls'], [t`\hat\mu_a(0)`, 'its first payment'], [t`\mu_a`, 'its true worth']],
    view: 'flow',
  },
  ways: {
    epsilon: { say: 'Nine pulls of ten go to the best mean so far, one goes anywhere. What is known about the other machines plays no part in where the random pulls go.', good: 'Two lines of code, and hard to break. On Five machines it lost 48 in 1,000 pulls, a rule without random pulls lost 82.', bad: 'The random pulls never end: 293 lost after 10,000 pulls. With falling ε it is 163, but then a run can settle on the wrong machine.' },
    ucb: { say: 'Every machine is judged by the best that it could still be. No chance is used, apart from ties.', good: 'There is a proof that the regret grows like a logarithm, for all payments between 0 and 1.', bad: 'The published width is careful: 82 lost in 1,000 pulls on Five machines. With c = 0.5 it is 20, but for that width the proof is gone.' },
    thompson: { say: 'The rule pulls a machine with the chance that it is the best, as far as the payments can tell.', good: 'Good without any setting: 25 lost in 1,000 pulls on Five machines and 37 in 10,000. There is a proof too that the regret grows like a logarithm.', bad: 'It needs a belief that fits the payments and can be drawn from. Each pull draws a number for every machine, which takes six to ten times as long as the other two here.' },
  },
  cost: { train: t`O(k\,T)`, predict: t`O(k)`, memory: t`O(k)`, say: 'Each pull compares k machines and changes two numbers. The run here does this some hundred times side by side: 1,000 pulls in 300 runs take about 0.05 seconds, with Thompson sampling about 0.4.' },
  good: [
    'Choices that come one after the other, where each answer comes back soon: headlines, offers, settings.',
    'Little is lost on bad choices while you learn. A test with equal shares for all loses 270 in 1,000 pulls on Five machines, these rules 25 to 82.',
    'Two numbers for each machine are all that must be kept.',
  ],
  bad: [
    'Machines that change with time. Old payments then count as much as new ones, and the mean follows too slowly.',
    'Choices that change what comes next. For a walk through a maze you need Q-learning or SARSA.',
    'Machines that are nearly equal: on Four equal, one better Thompson sampling gives the best one only 62 % of 1,000 pulls. Then little is lost either.',
  ],
  mistakes: [
    'Never trying anything after the first pulls. With ε = 0 only 62 % of 1,000 pulls go to the best of the five machines, because in some runs its first payment was 0.',
    'Judging a rule by a single run. One run is mostly luck, so look at the mean over many and at the band around it.',
    'Using the bonus for payments between 0 and 1 on amounts of any size. It must grow with the spread of the payments.',
    'Reading the means as fair estimates. Machines that had bad luck early are not pulled again, so their means stay too low.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
mean = np.array([0.3, 0.55, 0.15, 0.7, 0.45])       # the machines: nobody knows these numbers
runs, pulls = 500, 1000
row = np.arange(runs)

N = np.zeros((runs, len(mean)))                     # pulls of each machine, in each run
S = np.zeros((runs, len(mean)))                     # what it has paid in all
regret = np.zeros(runs)
for _ in range(pulls):
    guess = rng.beta(1 + S, 1 + N - S)              # one draw from each belief
    a = guess.argmax(1)
    pay = rng.random(runs) < mean[a]
    N[row, a] += 1
    S[row, a] += pay
    regret += mean.max() - mean[a]

print('regret after', pulls, 'pulls:', regret.mean().round(1))
print('share of the best machine:', (N[:, mean.argmax()].mean() / pulls).round(3))

answer = regret.mean()`,
    library: `import torch

torch.manual_seed(0)
mean = torch.tensor([0.3, 0.55, 0.15, 0.7, 0.45])
runs, pulls = 500, 1000
row = torch.arange(runs)

won = torch.ones(runs, len(mean))                   # the belief Beta(won, lost) of each machine
lost = torch.ones(runs, len(mean))
regret = torch.zeros(runs)
for _ in range(pulls):
    guess = torch.distributions.Beta(won, lost).sample()
    a = guess.argmax(1)
    pay = torch.bernoulli(mean[a])
    won[row, a] += pay
    lost[row, a] += 1 - pay
    regret += mean.max() - mean[a]

print('regret after', pulls, 'pulls:', round(regret.mean().item(), 1))

answer = regret.mean().item()`,
    libraryName: 'PyTorch',
    way: 'thompson',
    params: { pulls: 1000, runs: 300 },
    gives: 'regret',
    same: 'score',
    near: 2,
  },
  stage: { sets: ['five-coins', 'close-coins', 'headlines', 'ten-bells'], set: 'five-coins', way: 'epsilon', views: ['series:belief', 'bars', 'series', 'flow', 'values'], names: { values: { loss: 'Regret for each pull so far', best: 'Share of runs that pull the best machine' } } },
  large: null,
  related: ['q-learning', 'sarsa', 'policy-gradient', 'bayesian-linear-regression'],
  sources: [
    { title: 'P. Auer, N. Cesa-Bianchi, P. Fischer: Finite-time analysis of the multiarmed bandit problem (2002)', url: 'https://doi.org/10.1023/A:1013689704352' },
    { title: 'S. Agrawal, N. Goyal: Analysis of Thompson sampling for the multi-armed bandit problem (2012)', url: 'https://proceedings.mlr.press/v23/agrawal12.html' },
    { title: 'R. Sutton, A. Barto: Reinforcement learning, an introduction, chapter 2', url: 'https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf' },
    { title: 'V. Borkar, S. Meyn: The O.D.E. method for convergence of stochastic approximation and reinforcement learning (2000)', url: 'https://doi.org/10.1137/S0363012997331639' },
  ],
};
