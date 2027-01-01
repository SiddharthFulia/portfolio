const t = String.raw;

export default {
  slug: 'attention',
  title: 'Attention',
  also: ['Scaled dot-product attention', 'Query, key and value'],
  family: 'sequences',
  level: 2,
  about: 'A question looks at all items of a list, decides which ones matter, and mixes what they hold.',
  idea: [
    'Think of a list of items, and a question about them: what number stands beside the letter c? To answer it you look along the list, find the c, and read what is written there. Attention is this look, made of numbers that can be learned.',
    'Every question becomes a vector, the query. Every item gives two vectors: a key, by which it is found, and a value, which it hands over. Query and key are multiplied to a score. Scores become shares that add up to 1, and the answer is the mixture of the values with these shares.',
    'Nobody tells the head which item is the right one. It only hears whether its answer was wrong, and this error flows back through the shares until questions and keys fit together. The three tasks here are small enough that you can watch this happen.',
    'One such look is called a head. A transformer uses many of them, side by side and one after the other.',
  ],
  phases: [
    { id: 'start', title: 'Random numbers', say: 'Queries, keys and values are random, so each question looks a little at everything. The bars show how far q · k spreads for vectors of four lengths, before and after the division.', eq: ['spread', 'vectors'] },
    { id: 'score', title: 'Compare', say: 'The query of each question meets the key of each item. In the picture a row is a question and a column is an item, and a warm field is a high score.', eq: ['score', 'additive'] },
    { id: 'share', title: 'Share out', say: 'Softmax makes the scores positive and lets each row add up to 1. High scores take most of it.', eq: ['softmax'] },
    { id: 'mix', title: 'Mix the values', say: 'Every item hands over its value, as much of it as its share allows. A last matrix reads an answer from the mixture.', eq: ['mix', 'loss'] },
    { id: 'back', title: 'The error goes back', say: 'Each score learns whether more or less of its item would have helped. The slopes of a row always add up to 0, since the shares can only move from one item to another.', eq: ['back', 'inputs'] },
    { id: 'step', title: 'Step', say: 'All matrices take a small step against their slope, then new lists come. The links in the picture become fewer and thicker.', eq: ['step', 'loss'] },
    { id: 'done', title: 'Done', say: 'The head has met lists it never learned from. The number beside each answer is how sure it was.', eq: ['loss'] },
  ],
  math: [
    { id: 'vectors', title: 'Three vectors', tex: t`Q = X_q W_Q, \qquad K = X W_K, \qquad V = X W_V`, say: 'Every row of X describes an item, every row of X with the small q a question. Three learned matrices turn them into queries, keys and values.', signs: [['X', 'the items, one in each row'], ['X_q', 'the questions, one in each row'], [t`W_Q, W_K, W_V`, 'learned matrices with d rows and d columns'], ['d', 'how long a query is']] },
    { id: 'score', title: 'The score', tex: t`s_{ij} = \frac{q_i \cdot k_j}{\sqrt{d}} = \frac{1}{\sqrt{d}} \sum_{l=1}^{d} q_{il}\, k_{jl}, \qquad S = \frac{Q K^\top}{\sqrt{d}}`, say: 'Large when query and key point the same way. The way “Plain product” leaves the root out.', signs: [['q_i', 'query of question i'], ['k_j', 'key of item j'], ['s_{ij}', 'score of item j for question i'], ['i', 'number of the question'], ['j', 'number of the item']] },
    { id: 'additive', title: 'The score of a small net', tex: t`s_{ij} = u^\top \tanh(W_Q^\top x_i + W_K^\top x_j)`, say: 'The older form adds query and key and sends them through a bend. It has to be worked out for each pair, so it does not become one product of matrices.', signs: [['u', 'a learned vector with d numbers'], ['x_i, x_j', 'the vectors of question i and item j']] },
    { id: 'softmax', title: 'The shares', tex: t`a_{ij} = \frac{e^{s_{ij}}}{\sum_{m=1}^{T} e^{s_{im}}}, \qquad \sum_{j} a_{ij} = 1`, say: 'One more point of score multiplies the share against the others by e, about 2.72.', signs: [['a_{ij}', 'how much question i looks at item j'], ['T', 'number of items']] },
    { id: 'mix', title: 'The answer', tex: t`c_i = \sum_{j=1}^{T} a_{ij} v_j, \qquad C = \operatorname{softmax}\!\Big( \frac{Q K^\top}{\sqrt{d}} \Big) V`, say: 'A mean of the values, weighted by the shares. Then z = C·O + b gives one number for each possible answer.', signs: [['v_j', 'value of item j'], ['c_i', 'what question i takes home'], ['O, b', 'the last matrix and its constants']] },
    { id: 'loss', title: 'What is made small', tex: t`L = -\frac{1}{n} \sum_{i=1}^{n} \log p_i(y_i), \qquad p_i = \operatorname{softmax}(z_i)`, say: 'The mean of minus the log of the chance that the true answer got. A guess among ten numbers costs log 10 = 2.3.', signs: [['L', 'the loss'], ['y_i', 'the true answer to question i'], ['n', 'number of questions in a step']] },
    { id: 'spread', title: 'How far a product spreads', tex: t`\operatorname{Var}(q \cdot k) = d, \qquad \operatorname{Var}\!\Big( \frac{q \cdot k}{\sqrt{d}} \Big) = 1`, say: 'For numbers that are independent, with mean 0 and variance 1. Measured on 120,000 random pairs: variance 3.97 for d = 4, 15.9 for 16, 63.7 for 64, 256 for 256.', signs: [[t`\operatorname{Var}`, 'variance, the mean squared distance from the mean']] },
    { id: 'back', title: 'Back through the softmax', tex: t`\frac{\partial a_{ij}}{\partial s_{im}} = a_{ij} (\delta_{jm} - a_{im}), \qquad \frac{\partial L}{\partial s_{im}} = a_{im}\, g_i \cdot (v_m - c_i)`, say: 'An item that is looked at gains when its value would have helped more than the mixture did. An item with a share near 0 learns next to nothing.', signs: [['g_i', t`the slope of the loss by the mixture of question i`], [t`\delta_{jm}`, '1 if j and m are the same item, else 0']] },
    { id: 'inputs', title: 'On to queries, keys and values', tex: t`\frac{\partial L}{\partial Q} = \frac{1}{\sqrt{d}} \frac{\partial L}{\partial S} K, \qquad \frac{\partial L}{\partial K} = \frac{1}{\sqrt{d}} \Big( \frac{\partial L}{\partial S} \Big)^{\!\top} Q, \qquad \frac{\partial L}{\partial V} = A^\top G`, say: 'Queries are pulled towards the keys that should have got more, keys towards the queries that should have found them.', signs: [['A', 'the matrix of all shares'], ['G', 'all slopes by the mixtures, one row for each question']] },
    { id: 'step', title: 'The step', tex: t`\theta \leftarrow \theta - \eta\, \frac{\hat m}{\sqrt{\hat s} + \varepsilon}`, say: 'Adam: each number moves against the running mean of its slope, measured by how large that slope usually is.', signs: [[t`\theta`, 'all learned numbers'], [t`\eta`, 'learning rate'], [t`\hat m, \hat s`, 'running means of the slope and of its square'], [t`\varepsilon`, '0.00000001, so that nothing is divided by 0']] },
  ],
  derive: [
    { tex: t`q \cdot k = \sum_{l=1}^{d} q_l k_l, \qquad E[q_l k_l] = E[q_l]\, E[k_l] = 0`, say: 'First the root of d. Let all numbers in q and k be independent, with mean 0 and variance 1, as good first numbers are. The mean of a product of independent numbers is the product of the means.' },
    { tex: t`\operatorname{Var}(q_l k_l) = E[q_l^2 k_l^2] - 0 = E[q_l^2]\, E[k_l^2] = 1`, say: 'The variance of each of the d terms is 1.' },
    { tex: t`\operatorname{Var}(q \cdot k) = \sum_{l=1}^{d} \operatorname{Var}(q_l k_l) = d \;\Longrightarrow\; \operatorname{Var}\!\Big(\frac{q \cdot k}{\sqrt{d}}\Big) = \frac{d}{(\sqrt{d})^2} = 1`, say: 'Variances of independent terms add up. A number divided by c has a variance divided by c squared, so the root of d brings it back to 1, whatever the width.' },
    { tex: t`\frac{\partial a_j}{\partial s_m} = \frac{\delta_{jm} e^{s_j} \sum_r e^{s_r} - e^{s_j} e^{s_m}}{\big(\sum_r e^{s_r}\big)^2} = a_j (\delta_{jm} - a_m)`, say: 'Now one row of the softmax, by the quotient rule. The sum in the denominator contains every score, so each share depends on all of them.' },
    { tex: t`c = \sum_j a_j v_j, \quad g = \frac{\partial L}{\partial c} \;\Longrightarrow\; \frac{\partial L}{\partial a_j} = g \cdot v_j`, say: 'The mixture is linear in the shares. How much a share matters is how well its value fits the direction in which the loss grows.' },
    { tex: t`\frac{\partial L}{\partial s_m} = \sum_j (g \cdot v_j)\, a_j (\delta_{jm} - a_m) = a_m \Big( g \cdot v_m - \sum_j a_j\, g \cdot v_j \Big) = a_m\, g \cdot (v_m - c)`, say: 'The chain rule over all shares. Only the distance between the own value and the mixture is left.' },
    { tex: t`\sum_m \frac{\partial L}{\partial s_m} = g \cdot \Big( \sum_m a_m v_m - c \sum_m a_m \Big) = g \cdot (c - c) = 0`, say: 'So each row of slopes adds up to 0. To raise all scores by the same amount changes nothing.' },
    { tex: t`\Big| \frac{\partial L}{\partial s_m} \Big| \le a_m (1 - a_m) \max_{j} \big| g \cdot (v_m - v_j) \big|`, say: 'Since v minus c is itself a mixture of the differences to the other values with the weight 1 − a. If one share is near 1, all factors a(1 − a) are near 0 and the scores stop learning, even when the answer is wrong. With six items and d = 64 the mean of a(1 − a) was 0.026 for plain products and 0.118 after the division. That is why one divides.' },
    { tex: t`\frac{\partial L}{\partial q} = \frac{1}{\sqrt{d}} \sum_m \frac{\partial L}{\partial s_m} k_m, \qquad \frac{\partial L}{\partial W_Q} = X_q^\top \frac{\partial L}{\partial Q}`, say: 'The score is linear in q and in k, so the rest is the rule for products of matrices. The same step gives the slopes of the other two matrices.' },
  ],
  flow: {
    tex: t`\frac{dq}{dt} = \sum_{j=1}^{T} \operatorname{softmax}_j(\beta\, K q)\, k_j - q = -\nabla E(q), \qquad E(q) = \frac{1}{2} \lVert q \rVert^2 - \frac{1}{\beta} \log \sum_{j=1}^{T} e^{\beta\, k_j \cdot q}`,
    say: 'Let a query move instead of answering at once. It flows downhill in the energy E, towards the keys it already likes, and the paths in the picture are this equation solved for the trained keys. Ramsauer and others showed in 2020 that attention is one step down in this energy. Euler with a step of 1 gives q + (mixture − q) = mixture, which is softmax times the keys, the same formula as above with the keys as values. With a large β each key has a valley of its own, as long as its product with itself is greater than with any other key. A short key in front of a long one has none. With a small β there is a single valley near the mean of the keys, and all questions end at the same place. In the head β is 1 divided by the root of d, or 1 without the division. The learning has a flow too, dθ/dt = −∇L, and Adam walks along it with step lengths of its own.',
    signs: [[t`\beta`, 'how sharp the choice is'], ['E', 'the energy, lowest where the query rests'], ['t', 'time of the flow']],
    view: 'flow',
  },
  ways: {
    scaled: { say: 'The product of query and key, divided by the root of d. All scores of all questions come from one product of matrices, and the spread does not depend on the width.', good: 'Sort a list: 97 % right after 200 steps with d = 16, the mean of 20 starts. The worst of them had 84 %.', bad: 'The division assumes numbers with variance 1. Training can still make them larger.' },
    plain: { say: 'The same product without the division. For small d there is little difference. For larger d the softmax begins almost as a hard choice, often the wrong one, and then hardly moves.', good: 'One operation less, and with d = 4 it learns about as well.', bad: 'Sort a list: 73 % with d = 16. With d = 64 at the rate 0.005 it got 55 %, where the scaled product has 96 %. Means of 20 starts.' },
    additive: { say: 'Query and key are added, bent by tanh and weighed by a vector u. This is the form of 2014, made for translation. The bend keeps each of the d terms below one number of u, and the first numbers of u are smaller the more of them there are. So the scores start small at any width, and nothing has to be divided.', good: 'Sort a list: 99.7 % with d = 16, and as much with d = 64 at the rate 0.005, both over 20 starts.', bad: 'Each pair of question and item needs its own d values of tanh. Here it took about twice as long.' },
  },
  cost: { train: t`O(B\,T\,(d^2 + T\,d))\ \text{a step}`, predict: t`O(d^2 + T\,d)\ \text{a question}`, memory: t`O(B\,T\,(T + d))`, say: 'Each of T questions meets each of T items. Twice as long a list costs four times as many scores, and this square is the price of attention in long texts.' },
  good: [
    'Any item can be reached in one look, however far away it stands.',
    'All questions are answered at the same time, by products of matrices.',
    'The length of the list is free. A head that learned to find keys among 6 items found them among 10 as well, 100 % of them.',
    'The shares can be seen, which helps to find mistakes.',
  ],
  bad: [
    'It does not see any order. If the items are shuffled the mixture is the same, so places have to be written into the vectors, as the task “Copy backwards” does.',
    'Time and memory grow with the square of the length.',
    'One head gives one mixture. What needs two looks, one after the other, needs two layers.',
  ],
  mistakes: [
    'Forgetting the root of d, or dividing by d itself. Then the shares start too sharp or too flat.',
    'Taking the softmax over the questions instead of the items. Each row of the matrix of shares has to add up to 1, not each column.',
    'Reading the shares as an explanation of the answer. Jain and Wallace found in 2019 that quite different shares can lead to the same answer.',
    'Letting a model of language see the letters that come later. They have to be masked: their scores are set to minus infinity before the softmax.',
    'Too few numbers in a query. With d = 2 only 22 % of the values were found, with d = 4 on average 83 % in 20 runs, with d = 8 all of them.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(1)
d, T, B, rate = 16, 6, 16, 0.02                    # numbers in a query, items in a list, lists in a step

def lists(m):
    # every item is a key (one of ten letters) with a value (a digit)
    keys = np.array([rng.permutation(10)[:T] for _ in range(m)])
    return keys, rng.integers(10, size=(m, T))

def softmax(z):
    e = np.exp(z - z.max(-1, keepdims=True))
    return e / e.sum(-1, keepdims=True)

w = {name: rng.normal(size=(10, d)) for name in ('key', 'value', 'ask')}
w |= {name: rng.normal(size=(d, d)) / np.sqrt(d) for name in 'QKV'}
w |= {'O': rng.normal(size=(d, 10)) / np.sqrt(d), 'b': np.zeros(10)}

def forward(keys, values):
    x, a = w['key'][keys] + w['value'][values], w['ask'][keys]      # the items, and one question for each key
    q, k, v = a @ w['Q'], x @ w['K'], x @ w['V']
    A = softmax(q @ k.swapaxes(1, 2) / np.sqrt(d))                  # lists x questions x items
    c = A @ v
    return x, a, q, k, v, A, c, softmax(c @ w['O'] + w['b'])

def slopes(keys, values):
    x, a, q, k, v, A, c, p = forward(keys, values)
    gz = (p - np.eye(10)[values]) / values.size                     # the true answer is the value of the same item
    gc = gz @ w['O'].T
    gA = gc @ v.swapaxes(1, 2)
    gS = A * (gA - (A * gA).sum(-1, keepdims=True)) / np.sqrt(d)    # back through the softmax
    gq, gk, gv = gS @ k, gS.swapaxes(1, 2) @ q, A.swapaxes(1, 2) @ gc
    both = lambda a, b: np.einsum('mti,mtj->ij', a, b)
    g = {'Q': both(a, gq), 'K': both(x, gk), 'V': both(x, gv), 'O': both(c, gz), 'b': gz.sum((0, 1))}
    gx = gk @ w['K'].T + gv @ w['V'].T
    for name, ids, grad in (('key', keys, gx), ('value', values, gx), ('ask', keys, gq @ w['Q'].T)):
        g[name] = np.zeros((10, d))
        np.add.at(g[name], ids, grad)
    return g

m, s = ({name: np.zeros_like(x) for name, x in w.items()} for _ in range(2))
for step in range(1, 201):
    g = slopes(*lists(B))
    for name in w:                                                   # Adam
        m[name] = 0.9 * m[name] + 0.1 * g[name]
        s[name] = 0.999 * s[name] + 0.001 * g[name] ** 2
        w[name] -= rate * m[name] / (1 - 0.9 ** step) / (np.sqrt(s[name] / (1 - 0.999 ** step)) + 1e-8)

keys, values = lists(500)
*_, A, c, p = forward(keys, values)
print('first list:', keys[0], values[0])
print(A[0].round(2))
answer = float((p.argmax(-1) == values).mean())
print('right on new lists:', answer)`,
    library: `import torch
from torch import nn
import torch.nn.functional as F

torch.manual_seed(1)
d, T, B = 16, 6, 16

def lists(m):
    keys = torch.stack([torch.randperm(10)[:T] for _ in range(m)])
    return keys, torch.randint(10, (m, T))

class Head(nn.Module):
    def __init__(self):
        super().__init__()
        self.key, self.value, self.ask = (nn.Embedding(10, d) for _ in range(3))
        self.Q, self.K, self.V = (nn.Linear(d, d, bias=False) for _ in range(3))
        self.O = nn.Linear(d, 10)

    def forward(self, keys, values):
        x = self.key(keys) + self.value(values)
        return self.O(F.scaled_dot_product_attention(self.Q(self.ask(keys)), self.K(x), self.V(x)))

head = Head()
adam = torch.optim.Adam(head.parameters(), lr=0.02)
for step in range(200):
    keys, values = lists(B)
    adam.zero_grad()
    F.cross_entropy(head(keys, values).reshape(-1, 10), values.reshape(-1)).backward()
    adam.step()

keys, values = lists(500)
answer = float((head(keys, values).argmax(-1) == values).double().mean())
print('right on new lists:', answer)`,
    libraryName: 'PyTorch',
    way: 'scaled',
    params: { width: 16, length: 6, steps: 200, lists: 16, rate: 0.02 },
    same: 'score',
    gives: 'right',
    near: 0.01,
  },
  stage: { sets: ['match', 'sort', 'reverse'], set: 'match', way: 'scaled', views: ['tokens', 'matrix', 'flow', 'bars', 'values'], names: { values: { loss: 'Mean loss on new lists', right: 'Right answers' } } },
  large: null,
  related: ['transformer', 'word-embeddings', 'recurrent-network', 'lstm', 'softmax-regression', 'kernel-ridge'],
  sources: [
    { title: 'D. Bahdanau, K. Cho, Y. Bengio: Neural machine translation by jointly learning to align and translate (2014)', url: 'https://arxiv.org/abs/1409.0473' },
    { title: 'A. Vaswani and others: Attention is all you need (2017)', url: 'https://arxiv.org/abs/1706.03762' },
    { title: 'H. Ramsauer and others: Hopfield networks is all you need (2020)', url: 'https://arxiv.org/abs/2008.02217' },
    { title: 'S. Jain, B. Wallace: Attention is not explanation (2019)', url: 'https://arxiv.org/abs/1902.10186' },
    { title: 'PyTorch: scaled_dot_product_attention', url: 'https://docs.pytorch.org/docs/stable/generated/torch.nn.functional.scaled_dot_product_attention.html' },
  ],
};
