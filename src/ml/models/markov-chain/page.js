const t = String.raw;

export default {
  slug: 'markov-chain',
  title: 'Markov chain',
  also: ['N-gram model'],
  family: 'sequences',
  level: 1,
  about: 'Guesses the next letter or word from the last few, by counting what followed them so far.',
  idea: [
    'Read a text letter by letter and keep a list: after “th” came an e so many times, an a so many times. Divide each number by the sum of its line, and you have the chances for the next letter. That list is the whole model.',
    'To write, begin somewhere, draw the next letter by its chance, step on and draw again. With a memory of one letter the result is noise that looks a little like English. With three or four, words appear.',
    'The chain forgets everything that lies further back than its memory. That is its one assumption. It makes the sums simple: the whole future depends on where you stand now, and on nothing else.',
    'Andrey Markov tried it in 1913 by hand, on 20,000 letters of Pushkin\'s Eugene Onegin. About 43 % were vowels, but after a vowel the next letter was one in only 13 % of cases. Choose “a vowel, a consonant or a gap” as the step for a similar count on Shakespeare: there too another vowel follows after 13 % of the vowels, with the gaps between words as a third kind.',
  ],
  phases: [
    { id: 'start', title: 'Before reading', say: 'Nothing is known, so every sign is as likely as every other. The surprise in bits says how many yes or no questions it takes to name the next one.', eq: ['rule', 'bits'] },
    { id: 'read', title: 'Read and count', say: 'The window moves over the text. The last signs are the context, and the sign after them gets one more stroke in the line of that context. The curve shows how surprising each new piece was before it was counted. All orders mixed are used for that in every way, because plain counting would have no number for a sign it has not seen.', eq: ['count'] },
    { id: 'share', title: 'Counts become chances', say: 'Each line is divided by its sum. What was seen often gets a large chance, and how the rest is treated makes the difference between the ways.', eq: ['share', 'smooth', 'mix', 'softmax'] },
    { id: 'descend', title: 'Go down the slope', say: 'All chances of a line begin alike. Each round moves the numbers behind them by the gap between what the text did and what the chain expects. They end at the same shares that counting gives at once.', eq: ['descend'], ways: ['descent'] },
    { id: 'time', title: 'Let time run', say: 'Everybody begins at one sign and walks on by chance. The curves show which share of them is where. In a text the start can\'t be told any more after a few signs, and the shares stand still. A chain that seldom changes its sign needs much longer. The memory is one sign here, whatever the setting says.', eq: ['forward', 'steady'] },
    { id: 'walk', title: 'Write', say: 'One walk through the chain. The bars are the chances for the next sign, one is drawn, and the walk goes on from there. The temperature makes the usual more or less likely. A brighter piece was more likely, and a finished word becomes one piece.', eq: ['warm'] },
  ],
  math: [
    { id: 'rule', title: 'The Markov property', tex: t`\begin{gathered} P(x_{t+1} \mid x_t, x_{t-1}, \dots, x_1) \\[4pt] {} = P(x_{t+1} \mid x_t, \dots, x_{t-m+1}) \\[4pt] x_t \in \{1, \dots, S\} \end{gathered}`, say: 'The chance of the next sign depends on the last m signs, and on nothing before them. With S signs there are up to S to the power m contexts.', signs: [['x_t', 'the sign at place t'], ['m', 'the memory, also called the order of the chain'], ['S', 'number of different signs']] },
    { id: 'count', title: 'Counting', tex: t`\begin{gathered} n_{ab} = \#\{\, t : a \text{ ends at } t,\; x_{t+1} = b \,\} \\[4pt] n_a = \sum_b n_{ab} \end{gathered}`, say: 'How often the sign b followed the context a. The text is joined to a ring, its end to its beginning, so that every context has a sign after it.', signs: [['a', 'the context: the last m signs'], ['b', 'the sign that follows'], ['n_{ab}', 'how often b followed a'], ['n_a', 'how often the context a was seen']] },
    { id: 'share', title: 'The chances', tex: t`P_{ab} = \frac{n_{ab}}{n_a}`, say: 'The share of b among all followers of a. No other table with this memory makes the text it was counted from more likely.', signs: [['P_{ab}', 'chance to go from a to b'], ['n_{ab}', 'how often b came after a'], ['n_a', 'how often a was seen']] },
    { id: 'smooth', title: 'With a start value', tex: t`P_{ab} = \frac{n_{ab} + \alpha}{n_a + \alpha S}`, say: 'Every pair counts as seen α times before the reading begins. This is the mean of the chances under a Dirichlet prior.', signs: [[t`\alpha`, 'the start value of every pair'], ['P_{ab}', 'chance of b after a, never 0'], ['n_{ab}', 'counted pairs'], ['n_a', 'counted contexts']] },
    { id: 'mix', title: 'All orders mixed', tex: t`P_j(b) = \frac{n_{ab} + K_a\, P_{j-1}(b)}{n_a + K_a}, \qquad P_{-1}(b) = \frac{1}{S}`, say: 'The chance with j signs of memory leans on the one with j − 1. A context with many different followers is likely to get yet another one, so K decides how much goes to the shorter memory. It is called Witten-Bell smoothing, in their paper it is method C.', signs: [['P_j', 'chance with the last j signs as the context a'], ['K_a', 'number of different signs that followed a'], ['n_{ab}', 'how often this pair was seen'], ['n_a', 'how often this context was seen']] },
    { id: 'softmax', title: 'Chances out of free numbers', tex: t`P_{ab} = \frac{e^{z_{ab}}}{\sum_{c} e^{z_{ac}}}`, say: 'Any numbers z give chances that are positive and sum to 1, so a descent can move them freely. Only pairs that occur get a number.', signs: [['z_{ab}', 'free number of the pair a, b'], ['P_{ab}', 'chance of b after a']] },
    { id: 'descend', title: 'One step down', tex: t`\begin{gathered} \frac{\partial \ell_a}{\partial z_{ab}} = p_b - f_b \\[4pt] z_{ab} \leftarrow z_{ab} + \eta\,(f_b - p_b) \end{gathered}`, say: 'The slope is what the chain expects minus what the text did. At the end both are equal.', signs: [[t`\ell_a`, 'mean surprise after the context a, in natural logarithms'], ['f_b', 'share of b in the text, after a'], ['p_b', 'chance of b in the chain, after a'], [t`\eta`, 'learning rate']] },
    { id: 'bits', title: 'Surprise', tex: t`H = -\frac{1}{N} \sum_{t=1}^{N} \log_2 P(x_{t+1} \mid x_t, \dots, x_{t-m+1})`, say: 'A sign with chance one half costs 1 bit, one with chance 1/8 costs 3. The mean says how well the chain foresees a text. Two to the power H is called perplexity.', signs: [['H', 'mean surprise in bits for each sign'], ['N', 'number of signs']] },
    { id: 'forward', title: 'Kolmogorov\'s forward equation', tex: t`\begin{gathered} \frac{d p_b}{dt} = \sum_{a} p_a(t)\, P_{ab} - p_b(t) \\[10pt] \frac{dp}{dt} = p\,Q, \quad Q = P - I \end{gathered}`, say: 'What flows into b minus what leaves it. The steps come at random times, one in each unit of time on average.', signs: [['p_b', 'share of the walkers that are at b'], ['t', 'time, one unit is one sign on average'], ['Q', 'the rates: the rows sum to 0'], ['I', 'the unit matrix']] },
    { id: 'steady', title: 'The steady state', tex: t`\begin{gathered} \pi = \pi P, \quad \sum_b \pi_b = 1 \\[4pt] d(t) = \tfrac{1}{2} \sum_b \lvert p_b(t) - \pi_b \rvert \end{gathered}`, say: 'Shares that the next step doesn\'t change. A chain with finitely many signs always has such shares. They are the only ones if every sign can be reached from every other, and here the ring sees to that: reading on, you pass every sign. A chain with two islands has a steady state for each island, and where it ends depends on where it began. For counted chances the steady shares are just how often each sign occurs in the text.', signs: [[t`\pi_b`, 'share at b once everything has come to rest'], ['d', 'share of the walkers that are still in the wrong place']] },
    { id: 'warm', title: 'Temperature', tex: t`q_b = \frac{p_b^{1/T}}{\sum_c p_c^{1/T}}`, say: 'At T = 1 the chances stay as they are. Near 0 the most likely sign always wins, above 1 all become more alike.', signs: [['T', 'temperature'], ['p_b', 'chance in the chain'], ['q_b', 'chance with which the sign is drawn'], ['p', 'chance of the drawn sign in the chain'], ['q', 'chance with which it was drawn']] },
  ],
  derive: [
    { tex: t`\begin{gathered} P(x_1, \dots, x_N) = P(x_1, \dots, x_m) \prod_{t=m}^{N-1} P_{a_t\, x_{t+1}} \\[4pt] \log P = \text{const} + \sum_{a} \sum_{b} n_{ab} \log P_{ab} \end{gathered}`, say: 'The chance of the whole text is a product of single steps. Take the logarithm and collect equal factors: each pair appears as often as it was counted. So the counts hold all that the text says about the table. Here a is the context that ends at place t. The ring adds m more pairs, those over the joint.' },
    { tex: t`\mathcal{L} = \sum_{a,b} n_{ab} \log P_{ab} - \sum_a \lambda_a \Big( \sum_b P_{ab} - 1 \Big)`, say: 'The chances of each line must sum to 1. One multiplier for every line takes care of that (Lagrange).' },
    { tex: t`\begin{gathered} \frac{\partial \mathcal{L}}{\partial P_{ab}} = \frac{n_{ab}}{P_{ab}} - \lambda_a = 0 \\[10pt] \Longrightarrow\; P_{ab} = \frac{n_{ab}}{\lambda_a}, \qquad \lambda_a = \sum_b n_{ab} = n_a \end{gathered}`, say: 'Set the partial derivative to zero. The sum over b gives the multiplier, and what is left is the share. A pair that never occurred has no term in the sum above: every bit of chance for it would be missing elsewhere in its line, so it gets 0, which is its share too.' },
    { tex: t`\frac{\partial^2 \mathcal{L}}{\partial P_{ab}^2} = -\frac{n_{ab}}{P_{ab}^2} < 0 \quad (n_{ab} > 0)`, say: 'In every pair that occurs the curve bends down, and the mixed second derivatives are zero. So this is the highest point and the only one.' },
    { tex: t`\begin{gathered} \ell_a(z) = -\sum_b f_b \log p_b, \quad p_b = \frac{e^{z_b}}{\sum_c e^{z_c}} \\[10pt] \Longrightarrow\; \frac{\partial \ell_a}{\partial z_b} = -f_b + p_b \sum_c f_c = p_b - f_b \end{gathered}`, say: 'The same goal for the descent. The derivative of log p is 1 for the own number and minus p for all, and the shares f sum to 1. The slope is zero only at p = f, the counted shares.' },
    { tex: t`\begin{gathered} \max_{q} \; \sum_b q_b \log p_b - T \sum_b q_b \log q_b \\[4pt] \Longrightarrow\; \log p_b - T (\log q_b + 1) - \lambda = 0 \\[4pt] \Longrightarrow\; q_b \propto p_b^{1/T} \end{gathered}`, say: 'Where temperature comes from: stay with the likely signs, but keep T times as much variety (entropy). The same Lagrange step gives the power 1/T.' },
    { tex: t`\begin{gathered} p_b(t + h) = (1 - h)\, p_b(t) + h \sum_a p_a(t) P_{ab} + O(h^2) \\[4pt] \Longrightarrow\; \frac{dp_b}{dt} = \sum_a p_a P_{ab} - p_b \end{gathered}`, say: 'Now let the steps come at random moments, one per unit of time on average. In a short time h a walker steps with chance h and stays with chance 1 − h. Divide by h and let h go to zero: the forward equation.' },
  ],
  flow: {
    tex: t`\begin{gathered} \frac{dp}{dt} = p\,Q \\[10pt] \Longrightarrow\; p(t) = p(0)\, e^{tQ} = \sum_{k=0}^{\infty} \frac{t^k e^{-t}}{k!}\; p(0)\, P^k \end{gathered}`,
    say: 'This is an exact description of the chain in continuous time and not a picture of its training. The matrix exponential says it in words: after the time t a walker has made k steps with the Poisson chance of k, and each step multiplies by P. The curves come from a Runge-Kutta solver. An eigenvalue κ of P becomes κ − 1 in Q. Every sign can be reached from every other one, so only one of them is 0, the steady state. All others have a real part below 0 and die away exponentially. That holds even for a chain that goes in a circle like abab: in whole steps it swings for ever (κ = −1), at random times it comes to rest (κ − 1 = −2). For Shakespeare\'s letters the slowest part fades like e to the power −0.83 t, so after 10 units only 0.09 % of the walkers that began at q are not where they should be. The training has an equation too, dz/dt = f − p for every line, and the way with gradient descent follows it in steps of size η.',
    signs: [['p(t)', 'the shares at time t, a row of numbers'], ['Q', 'the rates, P minus the unit matrix'], ['P^k', 'the table for k steps at once'], ['e^{tQ}', 'matrix exponential']],
    view: 'series',
  },
  ways: {
    count: { say: 'The plain shares. One pass over the text, and the best possible fit to it.', good: 'The 75,186 letters of the training part are counted in less than a tenth of a second with a memory of 3.', bad: 'What was never seen has chance 0. In new sonnets that is 9 % of the letters with a memory of 3 and 45 % with a memory of 5.' },
    mix: { say: 'Every order is counted at the same time. A long context that was seen rarely listens more to the shorter one below it.', good: 'The best on new text at every memory above 1: 2.52 bits for each letter with a memory of 3, and with 5 it loses only a little.', bad: 'To get one chance all shorter contexts are looked up too, and a saved model holds all orders.' },
    smooth: { say: 'A start value α for every pair. Simple, and the same answer as a Bayesian one with a Dirichlet prior.', good: 'Nothing is impossible. With a memory of 1 there is hardly a difference to plain counting, 3.42 bits on new text.', bad: 'The start values drown rare contexts: with a memory of 5 a new letter costs 3.61 bits, against 2.71 with mixed orders.' },
    descent: { say: 'The road that neural language models take, on a problem where the answer is known. It shows that the descent ends at the counted shares.', good: 'You see each chance walk to its place, and the same slope p − f drives the last layer of a transformer.', bad: 'Much slower than counting for the same table, and contexts with many followers are not quite there after 100 rounds at rate 1: up to 2.6 % of the chance is still in another place.' },
  },
  cost: { train: t`O(N\,m)`, predict: t`O(m + S)`, memory: t`O(\min(N\,m,\; S^{m+1}))`, say: 'One pass over N signs, and at each one the counts of m + 1 contexts go up by one. Only contexts that occur are kept: with a memory of 3 the sonnets have 18,497 runs of letters in the tree, with 5 there are 87,979.' },
  good: [
    'Short rules of what follows what: letters, notes, clicks on pages, the states of a machine.',
    'Learns in one pass, and new text can be added at any time without beginning again.',
    'Everything can be read off the table, and questions about the far future have exact answers.',
    'A yardstick: a larger language model has to beat it by a good margin to be worth its price.',
  ],
  bad: [
    'Anything further back than the memory: a bracket that has to be closed, or who “she” was.',
    'Every sign more of memory multiplies the contexts. Most of them are then seen once or never.',
    'It knows no likeness: what it learns after “king” says nothing about “queen”.',
  ],
  mistakes: [
    'Judging the chain by the text it was counted from. With a memory of 5 and mixed orders a letter costs 1.14 bits there and 2.71 in new sonnets.',
    'Taking the longest memory. On new text mixed orders are best at 3 letters. With words and a memory of 4 the chain mostly recites whole lines of the sonnets.',
    'Leaving chances at 0. A single pair that was never seen makes a whole new text impossible, and its surprise has no end.',
    'Choosing α by habit. With a memory of 3 a new letter costs 2.66 bits at α = 0.1, but 3.07 at the often used α = 1.',
    'Multiplying from the wrong side. Here the rows of P sum to 1 and p is a row, so the next shares are p P and not P p.',
  ],
  code: {
    numpy: `import numpy as np

text = "the quick brown fox jumps over the lazy dog while the other dog sleeps in the sun "
signs, x = np.unique(list(text), return_inverse=True)
S = len(signs)
X = x[:, None]

# count which sign follows which, the end is joined to the beginning
n = np.zeros((S, S))
np.add.at(n, (x, np.roll(x, -1)), 1)
P = n / n.sum(1, keepdims=True)

# the steady state: follow dp/dt = p Q until nothing moves
Q, p, h = P - np.eye(S), np.eye(S)[0], 0.5
for _ in range(2000):
    p = p + h * p @ Q
print({str(s): round(float(v), 3) for s, v in zip(signs, p) if v > 0.07})

# and a walk
rng = np.random.default_rng(1)
at, out = 0, []
for _ in range(60):
    at = rng.choice(S, p=P[at])
    out.append(signs[at])
print(''.join(out))

answer = p`,
    library: `import numpy as np
from scipy.linalg import expm
from scipy.sparse import coo_matrix

text = "the quick brown fox jumps over the lazy dog while the other dog sleeps in the sun "
signs, x = np.unique(list(text), return_inverse=True)
S = len(signs)
X = x[:, None]

# a sparse table adds up equal pairs by itself
n = coo_matrix((np.ones(len(x)), (x, np.roll(x, -1))), shape=(S, S)).toarray()
P = n / n.sum(1, keepdims=True)

# the exact solution of dp/dt = p Q is p(0) times a matrix exponential
Q = P - np.eye(S)
p = expm(1000 * Q)[0]
print({str(s): round(float(v), 3) for s, v in zip(signs, p) if v > 0.07})

answer = p`,
    libraryName: 'SciPy',
    way: 'count',
    params: { order: 1 },
    gives: 'steady',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['sonnets', 'weather', 'dice'], set: 'sonnets', way: 'count', views: ['tokens', 'graph', 'bars', 'matrix', 'series', 'values'], params: { order: 3, unit: 'sign', temperature: 1 }, names: { class: 'Next sign', values: { loss: 'Surprise in bits', 'from rest': 'Distance from rest' } } },
  large: null,
  related: ['hidden-markov-model', 'word-embeddings', 'attention', 'transformer', 'text-naive-bayes'],
  sources: [
    { title: 'A. A. Markov: An example of statistical investigation of the text Eugene Onegin concerning the connection of samples in chains (1913, in English 2006)', url: 'https://doi.org/10.1017/S0269889706001074' },
    { title: 'O. Schwartz: Andrey Markov and Claude Shannon counted letters to build the first language-generation models (2019)', url: 'https://spectrum.ieee.org/andrey-markov-and-claude-shannon-built-the-first-language-generation-models' },
    { title: 'C. E. Shannon: A mathematical theory of communication (1948)', url: 'https://doi.org/10.1002/j.1538-7305.1948.tb01338.x' },
    { title: 'J. R. Norris: Markov chains, chapter 2 on rates and the forward equation (1997)', url: 'https://www.statslab.cam.ac.uk/~james/Markov/' },
    { title: 'I. H. Witten, T. C. Bell: The zero-frequency problem (1991)', url: 'https://doi.org/10.1109/18.87000' },
    { title: 'S. F. Chen, J. Goodman: An empirical study of smoothing techniques for language modeling (1999), section 2.5 on Witten-Bell smoothing', url: 'https://doi.org/10.1006/csla.1999.0128' },
    { title: 'D. Jurafsky, J. H. Martin: Speech and language processing, chapter 3: N-gram language models', url: 'https://web.stanford.edu/~jurafsky/slp3/3.pdf' },
  ],
};
