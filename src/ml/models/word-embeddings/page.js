const t = String.raw;

export default {
  slug: 'word-embeddings',
  title: 'Word embeddings',
  also: ['word2vec', 'Skip-gram', 'GloVe'],
  family: 'sequences',
  level: 2,
  about: 'Gives every word a list of numbers, so that words used in the same places get similar lists.',
  idea: [
    'A computer does not know that a cat is more like a dog than like a train. But a text shows it: cat and dog stand beside the same words, such as eats, sleeps and garden. Train stands beside others.',
    'So every word gets a vector, a list of numbers. The vectors are moved until they can say which words stand close to each other in the text. Words with the same company end up at nearly the same place, and nobody had to explain a single word.',
    'The text here is small and invented: 2,400 simple sentences with 179 different words, written by a program from patterns. That is why it learns in about a second, and why the results are cleaner than in real text. Change to the sonnets to see how hard 17,600 words of real poetry are.',
  ],
  phases: [
    { id: 'start', title: 'Random places', say: 'Every word begins near the middle with small random numbers. The text is cut into sentences, and each word meets the words within its window.', eq: ['objective', 'glove', 'pmi'] },
    { id: 'window', title: 'A true pair, and wrong ones', say: 'One word of the text and one neighbour make a true pair. A few words drawn by chance from the whole text make wrong pairs, which should get a low score.', eq: ['objective'], ways: ['skipgram'] },
    { id: 'pull', title: 'Pull and push', say: 'The vector of the word moves towards the vector of its neighbour and away from the drawn words. Each neighbour vector moves too. Then comes the next pair.', eq: ['update', 'optimum'], ways: ['skipgram'] },
    { id: 'fit', title: 'Fit the counts', say: 'Each pair that occurs in the text pulls its two vectors until their product, with one constant for each word, is the log of the count.', eq: ['glove'], ways: ['glove'] },
    { id: 'weigh', title: 'Weigh against chance', say: 'A word such as “the” stands beside everything. So each count is divided by what chance alone would give, and the log is taken. Pairs below chance become 0.', eq: ['pmi'], ways: ['matrix'] },
    { id: 'turn', title: 'Find the longest axes', say: 'The matrix is multiplied again and again to a few directions, which are kept at right angles. They turn towards the axes along which the matrix is longest.', eq: ['turn', 'split'], ways: ['matrix'] },
    { id: 'done', title: 'Done', say: 'Each word has its vector. Near means a small angle between two vectors, measured by the cosine.', eq: ['cosine', 'optimum'] },
  ],
  math: [
    { id: 'objective', title: 'What skip-gram makes small', tex: t`L = -\sum_{(w,c)} \Big[ \log \sigma(u_w \cdot v_c) + \sum_{r=1}^{k} \log \sigma(-u_w \cdot v_{c_r}) \Big], \qquad \sigma(x) = \frac{1}{1 + e^{-x}}`, say: 'For every true pair the product should be large, for the k drawn words it should be small.', signs: [['w', 'the word in the middle'], ['c', 'a word in its window'], ['u_w', 'vector of the word, this is the one that is kept'], ['v_c', 'vector of the word as a neighbour'], ['k', 'number of wrong pairs for each true one'], ['c_r', t`a word drawn by chance, its chance grows with its count to the power 3/4`]] },
    { id: 'update', title: 'One step', tex: t`u_w \leftarrow u_w - \eta \sum (p - y)\, v_c, \qquad v_c \leftarrow v_c - \eta\, (p - y)\, u_w`, say: 'Each vector moves along the other one, by as much as the guess was wrong. The sum runs over the true neighbour and the drawn words.', signs: [['p', 'the guess, σ(u·v)'], ['y', '1 for a true pair, 0 for a drawn one'], [t`\eta`, 'learning rate, it falls to 2 % of its start']] },
    { id: 'pmi', title: 'PMI: more often than by chance', tex: t`\operatorname{PMI}(w, c) = \log \frac{p(w, c)}{p(w)\, q(c)} = \log \frac{N_{wc}}{N_w\, q(c)}`, say: 'Zero if the two words meet as often as chance would have it, log 10 if ten times as often. A pair that never occurs would be minus infinity, so only the positive part is used.', signs: [['N_{wc}', 'how often c stood in the window of w'], ['N_w', 'number of all pairs of the word w'], ['q(c)', 'share of the word c, taken to the power 3/4 and brought back to the sum 1']] },
    { id: 'optimum', title: 'Where skip-gram ends', tex: t`u_w \cdot v_c = \operatorname{PMI}(w, c) - \log k`, say: 'With enough numbers in each vector, the best products are the PMI values, all lowered by the same amount. Levy and Goldberg found this in 2014. So both ways look for the same thing.', signs: [['k', 'number of wrong pairs for each true one, log k is their price']] },
    { id: 'split', title: 'The matrix taken apart', tex: t`M \approx E\, \Lambda\, E^\top, \qquad U = E\, |\Lambda|^{1/2}`, say: 'M holds the positive PMI of every pair, as the mean of both directions. Only the d axes with the greatest size are kept. No other matrix of rank d has a smaller squared distance to M.', signs: [['E', 'the d axes, one in each column'], [t`\Lambda`, 'how long the matrix is along each axis'], ['d', 'numbers for each word']] },
    { id: 'turn', title: 'How the axes are found', tex: t`Y = M Q, \qquad Q \leftarrow \operatorname{orth}(Y)`, say: 'Each product makes the parts along the long axes grow faster than the others. orth puts the columns at right angles again. M has mostly empty places, so a product is quick.', signs: [['Q', 'd + 10 directions, one in each column']] },
    { id: 'glove', title: 'What GloVe makes small', tex: t`J = \sum_{N_{wc} > 0} f(N_{wc}) \big( u_w \cdot v_c + b_w + b_c' - \log N_{wc} \big)^2, \qquad f(N) = \min\!\Big(1, \big(\tfrac{N}{20}\big)^{3/4}\Big)`, say: 'The constants take up how frequent a word is, so the vectors only have to hold the rest. Rare pairs count less, because their counts are mostly chance.', signs: [["b_w, b_c'", 'one constant for each word and for each neighbour'], ['f', 'weight of a pair, full from 20 meetings on']] },
    { id: 'cosine', title: 'Near', tex: t`\cos(a, b) = \frac{u_a \cdot u_b}{\lVert u_a \rVert\, \lVert u_b \rVert}`, say: 'The cosine of the angle: 1 for the same direction, 0 for a right angle. How long the two vectors are plays no part.', signs: [['a, b', 'two words']] },
  ],
  derive: [
    { tex: t`\sigma'(x) = \sigma(x)(1 - \sigma(x)), \qquad \frac{d}{dx} \log \sigma(x) = 1 - \sigma(x), \qquad \frac{d}{dx} \log \sigma(-x) = -\sigma(x)`, say: 'First the slopes. Everything follows from the derivative of the S-curve.' },
    { tex: t`\ell = -y \log \sigma(x) - (1 - y) \log \sigma(-x) \;\Longrightarrow\; \frac{\partial \ell}{\partial x} = \sigma(x) - y`, say: 'For one pair with the product x. The true pair has y = 1, a drawn one y = 0.' },
    { tex: t`x = u_w \cdot v_c \;\Longrightarrow\; \frac{\partial \ell}{\partial u_w} = (\sigma(x) - y)\, v_c, \qquad \frac{\partial \ell}{\partial v_c} = (\sigma(x) - y)\, u_w`, say: 'The chain rule, since the product is linear in each of the two vectors.' },
    { tex: t`L = -\sum_{w,c} \Big[ p(w,c) \log \sigma(x_{wc}) + k\, p(w)\, q(c) \log \sigma(-x_{wc}) \Big]`, say: 'Now the goal. Sum over all pairs of words instead of over the text: a true pair comes with the share p(w, c), a drawn one k times with the share p(w) q(c).' },
    { tex: t`\frac{\partial L}{\partial x_{wc}} = -p(w,c)\,(1 - \sigma(x_{wc})) + k\, p(w)\, q(c)\, \sigma(x_{wc}) = 0`, say: 'If the vectors are long enough, every product can be chosen for itself. So set each slope to zero.' },
    { tex: t`\sigma(x_{wc}) = \frac{p(w,c)}{p(w,c) + k\, p(w)\, q(c)} \;\Longrightarrow\; e^{x_{wc}} = \frac{p(w,c)}{k\, p(w)\, q(c)}`, say: 'Solve for σ, then use σ/(1 − σ) = eˣ.' },
    { tex: t`x_{wc} = \log \frac{p(w,c)}{p(w)\, q(c)} - \log k = \operatorname{PMI}(w,c) - \log k`, say: 'This is the statement above. The second derivative is (p(w,c) + k p(w) q(c)) σ(1 − σ), which is positive, so it is the lowest point. For a pair that never meets, p(w,c) is 0 and the best product would be minus infinity. Training then pushes the two apart as long as it runs.' },
    { tex: t`\min_{U, V} \lVert M - U V^\top \rVert_F^2 \;\Longrightarrow\; U V^\top = E_d\, \Lambda_d\, E_d^\top`, say: 'With d numbers for a word, fewer than there are words, the table of products has at most the rank d and can\'t hold everything. For squared distances the best choice is known: keep the d longest axes (Eckart and Young, 1936). Skip-gram makes another compromise, in which frequent pairs weigh more.' },
  ],
  flow: {
    tex: t`\frac{dU}{dt} = -G\, V, \qquad \frac{dV}{dt} = -G^\top U, \qquad G = \frac{\partial L}{\partial (U V^\top)}, \qquad \frac{d}{dt} \big( U^\top U - V^\top V \big) = 0`,
    say: 'With very small steps, learning becomes a flow in which each table is driven by the other one. Work out the derivative of UᵀU: it is −VᵀGᵀU − UᵀGV. That of VᵀV is the same. So the difference of the two never changes, whatever the text says: lengths can only grow on both sides at once. Du, Hu and Lee proved this balance for many kinds of nets in 2018. Measured here with 8 numbers for a word, from time 0 to 300: UᵀU grew from a size of 48 to 173, while the difference of 14.4 moved by 0.025 with steps of 0.25, and by 0.11 with steps of 1. The picture shows the first equation for the one word that you watch: the arrows are −∂L/∂u with all neighbours held still, and the line is the way that its vector really took.',
    signs: [['U, V', 'the vectors of all words, and of all neighbours, one in each row'], ['G', 'slope of the loss by every product'], ['t', 'time of the flow']],
    view: 'flow',
  },
  ways: {
    skipgram: { say: 'Walks through the text, pair after pair. It never builds the big matrix, so it also works with a text of many billion words.', good: 'For 96 % of the words the nearest word is one of the same kind, such as another animal. Mean of 20 starts.', bad: 'Needs many rounds over a small text, and each start ends a little differently.' },
    glove: { say: 'Counts first, then fits the logs of the counts. It only looks at pairs that occur and never hears which words do not meet.', good: 'The quickest here: 20 rounds over the 2,658 different pairs took 0.03 s.', bad: 'On this small text only 69 % have a neighbour of their own kind, and after 100 rounds about 50 %, although the counts are fitted better. It was made for texts of billions of words.' },
    matrix: { say: 'Counts, weighs against chance, and takes the matrix apart. There is one answer, and the start does not matter.', good: '94 % have a neighbour of their own kind, and it solves most of the word sums: 71 % exactly, 88 % with the right kind of person.', bad: 'The matrix has a row and a column for each word. With a million words it gets hard to handle. It also has to fit all the empty places: on the sonnets, where most pairs occur once, its products hardly follow the PMI of the pairs that occur, with a correlation of 0.05.' },
  },
  cost: { train: t`O(T\,m\,k\,d)\ \text{a round}`, predict: t`O(W\,d)`, memory: t`O(W\,d)`, say: 'A text of T words with a window of m gives up to 2mT pairs, each with k drawn words and d numbers. To find the neighbours of a word it is compared with all W words.' },
  good: [
    'Needs no labels, only text.',
    'A model for spam or for reviews starts with some knowledge of every word, also of words that are rare in its own examples.',
    'Works for anything that comes in lists: songs in playlists, goods in a basket.',
  ],
  bad: [
    'Opposites look alike, because they stand in the same places. Here hot and cold have a cosine of 0.99, big and small 0.98.',
    'One vector for a word with two meanings. The bank with the money and the bank of the river share one place between both.',
    'The order of the words is lost. “The dog hunts the wolf” and “the wolf hunts the dog” give the same pairs when the window is wide.',
    'It knows words, no facts. Paris and Madrid are near each other because sentences about capitals look alike.',
  ],
  mistakes: [
    'Believing that king − man + woman = queen proves understanding. It works here because the sentences were built in pairs of he and she. And the three given words are left out of the search: with the matrix one of them would win 88 % of the sums.',
    'Taking a text that is too small. On the sonnets with 864 words the nearest to summer is reasons with skip-gram, dead with the matrix, and with GloVe cold, hour or born, another word for each start. That is chance more than meaning.',
    'Choosing the window without a thought. With 2 places 96 % of the nearest words were of the same kind, with 10 places 77 %. Wide windows find the same topic, narrow ones the same role in a sentence.',
    'Two numbers for a word, because they can be drawn. Then only 26 % have a neighbour of their own kind. Learn with more, and project for the picture.',
    'Forgetting that the vectors learn the prejudices of the text too. Bolukbasi and others found jobs sorted by sex in vectors made from news.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
people, animals = ['king', 'queen', 'man', 'woman'], ['dog', 'cat', 'horse', 'bird']
def sentence():
    who, pet = rng.choice(people), rng.choice(animals)
    return [f'the {who} {rng.choice(["loves", "feeds"])} the {pet}', f'the {pet} {rng.choice(["sleeps", "runs"])} in the garden',
            f'the {who} {rng.choice(["drinks", "buys"])} {rng.choice(["tea", "coffee", "milk"])} in the kitchen'][rng.integers(3)]
words = ' '.join(sentence() for _ in range(300)).split()
known = sorted(set(words))
X = np.array([known.index(w) for w in words])

window, d, k, rate, rounds = 2, 16, 5, 0.05, 20
V = len(known)
share = np.bincount(X) ** 0.75
share /= share.sum()                                     # how often a word is drawn as a wrong neighbour
pairs = [(X[i], X[j]) for i in range(len(X)) for j in range(max(0, i - window), min(len(X), i + window + 1)) if i != j]
U, C = (rng.random((V, d)) - 0.5) / d, np.zeros((V, d))  # words, and words as neighbours

for r in range(rounds):
    order, drawn = rng.permutation(len(pairs)), rng.choice(V, size=(len(pairs), k), p=share)
    for n, o in enumerate(order):
        w, c = pairs[o]
        near = np.concatenate([[c], drawn[n][drawn[n] != c]])
        y = np.zeros(len(near)); y[0] = 1                # the first is true, the others are wrong
        p = 1 / (1 + np.exp(-C[near] @ U[w]))
        step = rate * max(0.02, 1 - (r + n / len(pairs)) / rounds) * (y - p)
        move = step @ C[near]
        np.add.at(C, near, np.outer(step, U[w]))
        U[w] += move

# Levy and Goldberg: u.v should follow PMI, how much more often than by chance two words meet
N = np.zeros((V, V))
np.add.at(N, tuple(np.array(pairs).T), 1)
w, c = N.nonzero()
pmi = np.log(N[w, c] / (N.sum(1)[w] * share[c]))
answer = float(np.corrcoef((U @ C.T)[w, c], pmi)[0, 1])

unit = U / np.linalg.norm(U, axis=1, keepdims=True)
for word in ('dog', 'king', 'tea'):
    print(word, [known[i] for i in np.argsort(-unit @ unit[known.index(word)])[1:4]])
print('correlation with PMI:', round(answer, 3))`,
    library: `import numpy as np
import torch
from torch import nn
import torch.nn.functional as F

rng = np.random.default_rng(0)
torch.manual_seed(0)
people, animals = ['king', 'queen', 'man', 'woman'], ['dog', 'cat', 'horse', 'bird']
def sentence():
    who, pet = rng.choice(people), rng.choice(animals)
    return [f'the {who} {rng.choice(["loves", "feeds"])} the {pet}', f'the {pet} {rng.choice(["sleeps", "runs"])} in the garden',
            f'the {who} {rng.choice(["drinks", "buys"])} {rng.choice(["tea", "coffee", "milk"])} in the kitchen'][rng.integers(3)]
words = ' '.join(sentence() for _ in range(300)).split()
known = sorted(set(words))
X = np.array([known.index(w) for w in words])

window, d, k, V = 2, 16, 5, len(known)
share = torch.bincount(torch.tensor(X)).double() ** 0.75
share /= share.sum()
pairs = torch.tensor([(X[i], X[j]) for i in range(len(X)) for j in range(max(0, i - window), min(len(X), i + window + 1)) if i != j])

U, C = nn.Embedding(V, d), nn.Embedding(V, d)
adam = torch.optim.Adam([*U.parameters(), *C.parameters()], lr=0.01)
for r in range(20):
    for batch in pairs[torch.randperm(len(pairs))].split(128):
        u = U(batch[:, 0])
        drawn = torch.multinomial(share, k * len(batch), replacement=True).view(-1, k)
        true = (u * C(batch[:, 1])).sum(-1)
        wrong = (C(drawn) @ u[:, :, None])[:, :, 0]
        loss = -(F.logsigmoid(true) + F.logsigmoid(-wrong).sum(-1)).mean()
        adam.zero_grad()
        loss.backward()
        adam.step()

N = torch.zeros(V, V).index_put_(tuple(pairs.T), torch.ones(len(pairs)), accumulate=True).double()
w, c = N.nonzero(as_tuple=True)
pmi = torch.log(N[w, c] / (N.sum(1)[w] * share[c]))
products = (U.weight @ C.weight.T).detach().double()[w, c]
answer = float(torch.corrcoef(torch.stack([products, pmi]))[0, 1])
print('correlation with PMI:', round(answer, 3))`,
    libraryName: 'PyTorch',
    way: 'skipgram',
    params: { width: 16, window: 2, least: 1, negative: 5, rate: 0.05, rounds: 20 },
    same: 'score',
    gives: 'fit',
    near: 0.05,
  },
  stage: { sets: ['sentences', 'sonnets'], set: 'sentences', way: 'skipgram', views: ['plane', 'bars', 'tokens', 'flow', 'matrix', 'matrix:said', 'values'], names: { classes: ['another word', 'the word you watch', 'near it'], values: { loss: 'Loss', fit: 'Correlation with PMI' } } },
  large: null,
  related: ['matrix-factorisation', 'attention', 'transformer', 'text-naive-bayes', 'pca', 't-sne'],
  sources: [
    { title: 'T. Mikolov and others: Distributed representations of words and phrases and their compositionality (2013)', url: 'https://arxiv.org/abs/1310.4546' },
    { title: 'J. Pennington, R. Socher, C. Manning: GloVe, global vectors for word representation (2014)', url: 'https://aclanthology.org/D14-1162/' },
    { title: 'O. Levy, Y. Goldberg: Neural word embedding as implicit matrix factorization (2014)', url: 'https://papers.nips.cc/paper_files/paper/2014/hash/b78666971ceae55a8e87efb7cbfd9ad4-Abstract.html' },
    { title: 'S. Du, W. Hu, J. Lee: Algorithmic regularization in learning deep homogeneous models, layers are automatically balanced (2018)', url: 'https://arxiv.org/abs/1806.00900' },
    { title: 'T. Bolukbasi and others: Man is to computer programmer as woman is to homemaker? Debiasing word embeddings (2016)', url: 'https://arxiv.org/abs/1607.06520' },
  ],
};
