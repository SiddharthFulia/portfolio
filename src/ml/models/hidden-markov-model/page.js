const t = String.raw;

export default {
  slug: 'hidden-markov-model',
  title: 'Hidden Markov model',
  also: ['HMM', 'Baum-Welch algorithm', 'Viterbi algorithm'],
  family: 'sequences',
  level: 3,
  about: 'Something changes in secret and leaves traces. From the traces it learns what goes on behind them.',
  idea: [
    'A casino rolls a fair die. Now and then somebody swaps it for a loaded one that shows a six every second time, and later swaps it back. You see only the rolls. Which rolls came from the loaded die?',
    'A single six says little. Five sixes in six rolls say a lot, because the dice are seldom swapped. A hidden Markov model puts both together: one table says how likely each state shows what you see, a second one says how likely the state changes from row to row.',
    'Three questions come up. How likely is each state at each row, given everything seen? Forward and backward. Which one story explains the rows best? Viterbi. Both answers are exact. And where do the two tables come from, when nobody tells you the states? Baum-Welch. It climbs to better and better tables, but not always to the best ones.',
  ],
  phases: [
    { id: 'start', title: 'Guess', say: 'The rows are seen, the states are not. Both tables begin with numbers that are only a guess, or with even chances where the states will be counted.', eq: ['model'] },
    { id: 'tally', title: 'Count', say: 'This time a column says what the state was. Every step from state to state is one stroke in the first table, every sign one stroke in the second.', eq: ['count'], ways: ['count'] },
    { id: 'forward', title: 'Forward', say: 'From left to right: carry the chances one step on with the first table, then weigh them by how well each state explains the sign, and bring the sum back to 1. The sums are kept. Their product is the chance of everything seen.', eq: ['forward'], ways: ['em', 'descent', 'count'] },
    { id: 'backward', title: 'Backward', say: 'From right to left: how well does each state explain all that comes later? Times the forward chance, this gives the chance of each state with past and future known.', eq: ['backward'], ways: ['em', 'descent', 'count'] },
    { id: 'weigh', title: 'Add up', say: 'Each row is shared among the states by these chances. Their sums over all rows are expected counts: how many rows, how many steps, how often each sign.', eq: ['weigh'], ways: ['em', 'descent', 'count'] },
    { id: 'renew', title: 'Renew', say: 'The counts are turned into tables, or into a step of the descent. With the new tables the rows are less surprising, so the passes run again, until nothing moves. A guess without a colour is one the model is not sure of.', eq: ['renew', 'count', 'slope'], ways: ['em', 'hard', 'descent'] },
    { id: 'again', title: 'Restart', say: 'The search climbs to the nearest summit, and there are several. So it begins again with other random tables, and the best end is kept.', eq: ['loss'], ways: ['em', 'hard', 'descent'] },
    { id: 'best', title: 'Best ways', say: 'For every state of a row only the best way that leads into it is kept, with a mark for where it came from. All other ways into the same box can never win any more.', eq: ['viterbi'] },
    { id: 'back', title: 'Way back', say: 'At the last row the best box is known. Follow the marks from there to the first row, and the one best story stands.', eq: ['back'] },
  ],
  math: [
    { id: 'model', title: 'The model', tex: t`\begin{gathered} P(x, z) = \pi_{z_1}\, b_{z_1}(x_1) \prod_{t=2}^{n} a_{z_{t-1} z_t}\, b_{z_t}(x_t) \\[4pt] z_t \in \{1, \dots, K\}, \quad x_t \in \{1, \dots, S\} \end{gathered}`, say: 'The chance of the rows together with one story of states: the first state, then step by step one change and one sign.', signs: [['x_t', 'the sign in row t, which is seen'], ['z_t', 'the state in row t, which is hidden'], ['K', 'number of hidden states'], ['S', 'number of different signs'], ['n', 'number of rows'], [t`\pi_i`, 'chance to begin in state i'], ['a_{ij}', 'chance to go from state i to j'], ['b_i(s)', 'chance that state i shows the sign s']] },
    { id: 'forward', title: 'Forward, scaled', tex: t`\begin{gathered} c_t = \sum_j b_j(x_t) \sum_i \hat\alpha_{t-1}(i)\, a_{ij} \\[4pt] \hat\alpha_t(j) = \frac{1}{c_t}\, b_j(x_t) \sum_{i} \hat\alpha_{t-1}(i)\, a_{ij} \end{gathered}`, say: 'The chance of state j after the rows 1 to t. In row 1 the chance to begin, π, stands in the place of the inner sum. Dividing by c keeps the numbers near 1. Without it they would be too small for a computer after some hundred rows.', signs: [[t`\hat\alpha_t(j)`, 'chance of state j in row t, given the rows up to t'], ['c_t', 'chance of the sign in row t, given the rows before'], ['t', 'the row']] },
    { id: 'backward', title: 'Backward, and both together', tex: t`\begin{gathered} \hat\beta_t(i) = \sum_j a_{ij}\, b_j(x_{t+1})\, \frac{\hat\beta_{t+1}(j)}{c_{t+1}} \\[4pt] \gamma_t(i) = \hat\alpha_t(i)\, \hat\beta_t(i) \end{gathered}`, say: 'The same sums in the other direction, beginning with 1 at the last row. Their product is the chance of state i given all rows.', signs: [[t`\hat\beta_t(i)`, 'how well state i explains what comes after row t'], [t`\gamma_t`, 'chance of a state in row t, given all rows'], ['t', 'the row']] },
    { id: 'weigh', title: 'Expected counts', tex: t`\begin{gathered} \xi_t(i,j) = \hat\alpha_{t-1}(i)\, a_{ij}\, b_j(x_t)\, \frac{\hat\beta_t(j)}{c_t} \\[4pt] n_{ij} = \sum_{t=2}^{n} \xi_t(i,j) \\[4pt] n_i = \sum_{t} \gamma_t(i) \end{gathered}`, say: 'Every step is shared among all pairs of states by its chances, every row among all states.', signs: [[t`\xi_t(i,j)`, 'chance that the step into row t went from i to j'], ['n_{ij}', 'expected steps from i to j'], ['n_i', 'expected rows in state i (for steps: all rows but the last)']] },
    { id: 'renew', title: 'Baum-Welch', tex: t`\begin{gathered} a_{ij} \leftarrow \frac{\sum_{t=2}^{n} \xi_t(i,j)}{\sum_{t=1}^{n-1} \gamma_t(i)} \\[10pt] b_i(s) \leftarrow \frac{\sum_{t:\, x_t = s} \gamma_t(i)}{\sum_{t} \gamma_t(i)} \\[4pt] \pi_i \leftarrow \gamma_1(i) \end{gathered}`, say: 'The counted shares, as if the states were known, only with parts of rows instead of whole ones.', signs: [['a_{ij}', 'chance to go from i to j. The number shown is the chance to stay in state 1'], ['b_i(s)', 'chance that state i shows s']] },
    { id: 'count', title: 'Whole counts', tex: t`a_{ij} = \frac{n_{ij} + \alpha}{\sum_k (n_{ik} + \alpha)} = \frac{n_{ij} + \alpha}{n_i}`, say: 'With one state for every row the same shares come from whole numbers. The start value α counts only where the states are known.', signs: [['a_{ij}', 'chance to go from i to j'], ['n_{ij}', 'steps counted from i to j'], ['n_i', 'all steps out of i, with the start values'], [t`\alpha`, 'the start value, 0 for the hard choice']] },
    { id: 'loss', title: 'What is made small', tex: t`L = -\frac{1}{n} \log_2 P(x) = -\frac{1}{n} \sum_{t=1}^{n} \log_2 c_t`, say: 'The surprise in bits for each row. Plain rolls of a fair die cost 2.585 bits each. A model that sees the loaded stretches pays less, but only if it has learned from enough rolls: after 480 of them it still pays 2.585 on new ones, after 16,000 it pays 2.522.', signs: [['L', 'mean surprise'], ['c_t', 'chance of the sign in row t, given the rows before']] },
    { id: 'slope', title: 'The slope', tex: t`\begin{gathered} a_{ij} = \frac{e^{u_{ij}}}{\sum_k e^{u_{ik}}} \\[10pt] -\frac{1}{n} \frac{\partial \log P}{\partial u_{ij}} = \frac{1}{n} \Big( a_{ij} \sum_{t<n} \gamma_t(i) - \sum_{t} \xi_t(i,j) \Big) \\[4pt] u \leftarrow u - \eta\, \nabla L_e \end{gathered}`, say: 'Expected steps if the table were right, minus those that the rows speak for. The second table has the same form of slope.', signs: [['u_{ij}', 'free number behind the chance a'], ['a_{ij}', 'the chance itself, as a share of its row. The number is that of staying in state 1'], [t`\eta`, 'learning rate'], ['L_e', 'mean surprise in natural logarithms']] },
    { id: 'viterbi', title: 'Viterbi', tex: t`\begin{gathered} \delta_t(j) = \max_i \big( \delta_{t-1}(i) + \log_2 a_{ij} \big) \\[4pt] \qquad {} + \log_2 b_j(x_t) \\[4pt] m_t(j) = \arg\max_i \big( \delta_{t-1}(i) + \log_2 a_{ij} \big) \end{gathered}`, say: 'The forward sum with a maximum in place of the sum, in logarithms. The mark m says where the best way came from.', signs: [[t`\delta_t`, 'logarithm of the best story that ends in a state at row t'], ['m_t(j)', 'the mark: the state before, on the best way into j'], ['t', 'the row']] },
    { id: 'back', title: 'The way back', tex: t`z_n = \arg\max_j \delta_n(j), \qquad z_{t-1} = m_t(z_t)`, say: 'Only the last row is decided by comparing. Everything before it is read off the marks. Two stories can be equally good. Then there is no single best one, and the state with the lower number is taken.', signs: [['z_t', 'the state of row t in the best story'], ['z_n', 'the state of the last row'], ['t', 'the row whose state is read']] },
  ],
  derive: [
    { tex: t`\begin{gathered} \log P(x) = \log \sum_z q(z) \frac{P(x, z)}{q(z)} \\[10pt] \ge\; \sum_z q(z) \log \frac{P(x, z)}{q(z)} = F(q, \theta) \end{gathered}`, say: 'The states are unknown, so the chance of the rows is a sum over all K to the power n stories, and the logarithm of a sum is hard to work with. Bring in any distribution q over the stories. The logarithm bends down, so moving it inside makes the value smaller (Jensen).' },
    { tex: t`\begin{gathered} \log P(x) - F(q, \theta) = \sum_z q(z) \log \frac{q(z)}{P(z \mid x)} \ge 0, \\[4pt] = 0 \iff q(z) = P(z \mid x) \end{gathered}`, say: 'Write P(x, z) as P(z | x) times P(x). The sum of q is 1, so log P(x) comes out of it, and the rest is the gap: the Kullback-Leibler distance from q to the true chances of the stories. It is never negative, which is Jensen once more. First half of a round (expectation): choose q = P(z | x), and the bound touches the curve.' },
    { tex: t`\begin{gathered} F = \sum_i \gamma_1(i) \log \pi_i \\[4pt] {} + \sum_{i,j} \Big( \sum_{t=2}^{n} \xi_t(i,j) \Big) \log a_{ij} \\[4pt] {} + \sum_{i,s} \Big( \sum_{t:\, x_t = s} \gamma_t(i) \Big) \log b_i(s) + \text{const} \end{gathered}`, say: 'Now hold q still. The logarithm of the product is a sum of single steps, and a single step needs only the chance of one state or of one pair. Forward and backward deliver just these, in n K² steps instead of K to the power n. The constant is the entropy of q, in which no table occurs.' },
    { tex: t`\begin{gathered} \frac{\partial}{\partial a_{ij}} \Big[ F - \lambda_i \Big( \sum_j a_{ij} - 1 \Big) \Big] = \frac{\sum_t \xi_t(i,j)}{a_{ij}} - \lambda_i = 0 \\[10pt] \Longrightarrow\; a_{ij} = \frac{\sum_t \xi_t(i,j)}{\sum_{t<n} \gamma_t(i)} \end{gathered}`, say: 'Second half (maximisation): the best table for these counts. With a multiplier for each row, since it must sum to 1, the shares come out. Logarithms bend down, so this is the highest point of F and not the lowest. The same goes for b and for π.' },
    { tex: t`\log P(x; \theta^{\text{new}}) \ge F(q, \theta^{\text{new}}) \ge F(q, \theta) = \log P(x; \theta)`, say: 'So no round can make the rows more surprising. The search ends on a summit or a saddle, which need not be the highest summit.' },
    { tex: t`\begin{gathered} \frac{\partial \log P(x)}{\partial a_{ij}} = \sum_z P(z \mid x) \frac{\partial \log P(x, z)}{\partial a_{ij}} \\[10pt] {} = \frac{1}{a_{ij}} \sum_{t=2}^{n} \xi_t(i,j) \end{gathered}`, say: 'The true slope of the curve itself. It is made of the same expected counts, so gradient descent needs the same two passes and nothing else.' },
    { tex: t`\begin{gathered} \frac{\partial \log P}{\partial u_{ij}} = \sum_k \frac{\partial \log P}{\partial a_{ik}}\, a_{ik} (\mathbb{1}_{k=j} - a_{ij}) \\[4pt] {} = \sum_t \xi_t(i,j) - a_{ij} \sum_{t<n} \gamma_t(i) \end{gathered}`, say: 'Through the softmax: the chain rule leaves counted minus expected.' },
    { tex: t`\begin{gathered} \max_{z_1 \dots z_{t-1}} P(x_1 \dots x_t, z_1 \dots z_{t-1}, z_t = j) \\[4pt] {} = b_j(x_t) \max_i \Big[ a_{ij} \max_{z_1 \dots z_{t-2}} P(x_1 \dots x_{t-1}, \dots, z_{t-1} = i) \Big] \end{gathered}`, say: 'Viterbi\'s step. The last factors don\'t depend on how the story began, so the best beginning can be chosen for each state once and for all. Logarithms turn the product into a sum.' },
  ],
  flow: {
    tex: t`\begin{gathered} \frac{d a_{ij}}{dt} = \frac{\sum_t \xi_t(i,j)}{\sum_{t<n} \gamma_t(i)} - a_{ij} \\[10pt] {} = \frac{a_{ij}}{n_i} \Big( \frac{\partial \log P}{\partial a_{ij}} - \sum_k a_{ik} \frac{\partial \log P}{\partial a_{ik}} \Big) \end{gathered}`,
    say: 'Let the tables move towards the counted shares a little at a time. One Euler step of length 1 along this equation is one round of Baum-Welch. The second line shows what kind of motion it is: a chance grows when its slope lies above the mean slope of its row, and in step with its own size. Biologists know it as the replicator equation. The rows stay sums of 1 by themselves, and no chance can become negative. Along the way log P rises at the speed of the variance of the slopes within each row, divided by nᵢ, so it stands still only where the slopes of all chances above 0 in a row are equal. The arrows show this pull on the chances to stay in the first two states, while everything else holds still, and the line is the way the training took. On long data the arrows come from the first 600 rows.',
    signs: [['n_i', 'expected steps out of state i'], [t`\sum_k a_{ik} \frac{\partial \log P}{\partial a_{ik}}`, 'the mean slope of row i, which is just nᵢ'], ['t', 'inside the sums the row, in da/dt the time of the flow']],
    view: 'flow',
  },
  ways: {
    em: { say: 'Expectation and maximisation in turns. There is no step size, and no round makes the rows more surprising.', good: 'On the dice 990 of 1,000 single starts end at the same place, with a loaded die that shows a six in 52 % of its rolls. The truth is 50 %.', bad: 'The last digits come slowly, and with 3 states only 89 of 1,000 single starts reach the best place, even with 1,000 rounds.' },
    hard: { say: 'Viterbi training: every row belongs wholly to the state of the best story. It is to Baum-Welch what k-means is to a Gaussian mixture. Starts are compared by the cost of their best story.', good: 'It always ends, because there are only finitely many stories, and here after 2 to 11 rounds.', bad: 'It looks for the best single story and not for the best tables. Of 1,000 single starts on the dice only 16 name more rolls rightly than always saying fair (73 %).' },
    descent: { say: 'The passes give the exact slope, and free numbers behind the tables walk down it.', good: 'The same road works when the tables are made by a neural network, where no counting formula exists.', bad: 'A learning rate has to be chosen, and after 200 rounds at rate 5 it was still 0.0003 bits behind Baum-Welch on the dice (mean of 10 seeds).' },
    count: { say: 'With a column that names the states nothing is hidden during the training, and one count is enough.', good: 'On 5,000 days of weather it names 69 % of the days it has not seen rightly. Baum-Welch without the truth reaches 62 to 64 %, and always saying sun 58 %.', bad: 'Somebody has to write the diary first.' },
  },
  cost: { train: t`O(n\,K^2\,r)`, predict: t`O(n\,K^2)`, memory: t`O(n\,K)`, say: 'Each of r rounds goes over n rows twice and looks at every pair of K states. Five starts on the 480 rolls take about a tenth of a second, on 16,000 rolls about two seconds.' },
  good: [
    'Rows in order, where something unseen stays as it is for a while: parts of a gene, sounds of a word, the mood of a market.',
    'Says for each row how sure it is, and gives one connected story as well.',
    'Learns without any labels, and better with them where the states look alike.',
    'Few numbers to learn: for the dice 2 chances of change, 10 of the faces and 1 for the first roll.',
  ],
  bad: [
    'The state remembers nothing but itself. How long a stretch lasts always follows the same falling curve, with short stretches most likely.',
    'Few rows with states that look alike: on 300 days of weather the learned states are not sun, clouds and rain. They name 45 % of the days rightly, always saying sun 67 %.',
    'Random starts believe in long stretches. On a strict a b a b … of 320 rows two states could foretell every sign, yet none of 1,000 random starts got below 0.99 bits for each row.',
    'Every sign depends on its own state only, not on its neighbours.',
  ],
  mistakes: [
    'Trusting the share of right rows. On the 120 held-out rolls the best story says fair every time: 74 % right, just what always saying fair gives. Ask how many loaded rolls it finds: none. With 20,000 rolls it is 61 % of them, and 78 % right against 67 %.',
    'Reading only the story. On the same 120 rolls the chance of each state knows more: of a loaded and a fair roll it ranks the loaded one higher in 89 % of all pairs. A guess for each row alone is right in 79 %.',
    'Multiplying the chances as they are. The 480 rolls together have a chance of about 2 to the power −1203, and the smallest number of a computer is 2 to the power −1074. Scale each row, or take logarithms.',
    'Expecting names. The model finds state 1 and state 2, and which one is the loaded die you see only from the table of signs.',
    'Taking the best story for the best guess of each row. With the true tables and 50,000 rolls the story is right in 79.6 % of the rows, the most likely state of each row in 82.0 %.',
    'Believing the story\'s number of changes. In the same 50,000 rolls it changes the die 849 times, in truth it was swapped 3,347 times. Short stretches are smoothed away.',
    'Adding states because the surprise falls. With 6 states for the dice it falls from 2.506 to 2.439 bits on the known rolls and rises from 2.585 to 2.82 on new ones (means of 8 seeds).',
  ],
  code: {
    numpy: `import numpy as np

# a casino that swaps its die: 0 fair, 1 loaded
rng = np.random.default_rng(6)
change, show = np.array([[0.95, 0.05], [0.1, 0.9]]), np.array([[1 / 6] * 6, [0.1] * 5 + [0.5]])
state, x = 0, []
for _ in range(400):
    x.append(rng.choice(6, p=show[state]))
    state = rng.choice(2, p=change[state])
x = np.array(x)
X, n, K, S = x[:, None], len(x), 2, 6

# first tables: state 1 likes low faces a little, state 2 high ones
pi, A = np.array([0.5, 0.5]), np.array([[0.8, 0.2], [0.2, 0.8]])
B = (np.bincount(x, minlength=S) / n + 0.01 / S) * np.exp(4 * np.outer([-0.5, 0.5], np.linspace(-0.5, 0.5, S)))
B /= B.sum(1, keepdims=True)

for _ in range(50):
    # forward and backward, scaled
    alpha, beta, c = np.zeros((n, K)), np.ones((n, K)), np.zeros(n)
    for t in range(n):
        p = (alpha[t - 1] @ A if t else pi) * B[:, x[t]]
        c[t] = p.sum()
        alpha[t] = p / c[t]
    for t in range(n - 2, -1, -1):
        beta[t] = A @ (B[:, x[t + 1]] * beta[t + 1]) / c[t + 1]
    gamma = alpha * beta
    xi = A * (alpha[:-1].T @ (B[:, x[1:]].T * beta[1:] / c[1:, None]))
    # new tables from the expected counts
    pi, A = gamma[0], xi / xi.sum(1, keepdims=True)
    B = np.array([gamma[x == s].sum(0) for s in range(S)]).T
    B /= B.sum(1, keepdims=True)
print('bits for each roll in the last round:', (-np.log2(c).mean()).round(4))
print(A.round(3))
print(B.round(2))

answer = B`,
    library: `import numpy as np
import torch

rng = np.random.default_rng(6)
change, show = np.array([[0.95, 0.05], [0.1, 0.9]]), np.array([[1 / 6] * 6, [0.1] * 5 + [0.5]])
state, x = 0, []
for _ in range(400):
    x.append(rng.choice(6, p=show[state]))
    state = rng.choice(2, p=change[state])
x = np.array(x)
X, n, K, S = x[:, None], len(x), 2, 6

B = (np.bincount(x, minlength=S) / n + 0.01 / S) * np.exp(4 * np.outer([-0.5, 0.5], np.linspace(-0.5, 0.5, S)))
tables = [torch.tensor(t, dtype=torch.float64).log() for t in ([0.5, 0.5], [[0.8, 0.2], [0.2, 0.8]], B / B.sum(1, keepdims=True))]

def log_chance(pi, A, B):
    f = pi + B[:, x[0]]
    for s in x[1:]:
        f = torch.logsumexp(f[:, None] + A, 0) + B[:, s]
    return torch.logsumexp(f, 0)

for _ in range(50):
    # the slope of log P by the logarithm of a chance is its expected count, so autograd does the backward pass
    tables = [t.requires_grad_() for t in tables]
    counts = torch.autograd.grad(log_chance(*tables), tables)
    tables = [(k / k.sum(-1, keepdim=True)).log() for k in counts]
pi, A, B = (t.exp() for t in tables)
print(A)
print(B)

answer = B.numpy()`,
    libraryName: 'PyTorch',
    way: 'em',
    params: { begin: 'tilted', states: 2, rounds: 50 },
    gives: 'show',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['dice', 'weather', 'random-walk', 'mark'], set: 'dice', way: 'em', views: ['tokens', 'series', 'graph', 'matrix:show', 'matrix:change', 'matrix', 'graph:trellis', 'flow', 'values'], params: { states: 2 }, names: { class: 'State', values: { loss: 'Surprise in bits' } } },
  large: null,
  related: ['markov-chain', 'kalman-filter', 'gaussian-mixture', 'recurrent-network', 'k-means'],
  sources: [
    { title: 'L. R. Rabiner: A tutorial on hidden Markov models and selected applications in speech recognition (1989)', url: 'https://doi.org/10.1109/5.18626' },
    { title: 'L. E. Baum, T. Petrie, G. Soules, N. Weiss: A maximization technique occurring in the statistical analysis of probabilistic functions of Markov chains (1970)', url: 'https://doi.org/10.1214/aoms/1177697196' },
    { title: 'A. J. Viterbi: Error bounds for convolutional codes and an asymptotically optimum decoding algorithm (1967)', url: 'https://doi.org/10.1109/TIT.1967.1054010' },
    { title: 'D. Jurafsky, J. H. Martin: Speech and language processing, appendix A: Hidden Markov models', url: 'https://web.stanford.edu/~jurafsky/slp3/A.pdf' },
    { title: 'Stanford Stats 366: Hidden Markov models, the unfair casino of Durbin and others', url: 'https://web.stanford.edu/class/stats366/hmmR2.html' },
  ],
};
