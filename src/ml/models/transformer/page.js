const t = String.raw;

export default {
  slug: 'transformer',
  title: 'Transformer',
  also: ['GPT', 'Language model with self-attention'],
  family: 'sequences',
  level: 3,
  about: 'Guesses the next letter of a text by looking back at all letters before it, several ways at once.',
  idea: [
    'Cover the end of a line and guess the next letter. After “summe” you would say r, because you look back at the letters before. A transformer learns this game from nothing but text, and whoever can guess the next letter can also write: take the guess, add it, and guess again.',
    'Every letter becomes a vector, and the vector of its place is added. Then all letters look at each other through attention: each one asks a question, finds the earlier letters that fit, and takes something from them. Several heads do this side by side, each with a question of its own. A small net then works on every letter alone.',
    'This one is trained in your browser on the 154 sonnets of Shakespeare, letter by letter. It has about 16,000 numbers. The large models of today are built from the same parts, with billions of numbers and a good part of the public web as text.',
    'To see how good it is, a simple rival stands beside it: a table that counts which letter followed the last few letters. On so little text the table wins. After half a minute the net needs 1.74 for a letter on the last fifth of the sonnets, the counts 1.66. On the shorter piece that the curve shows they reach 1.60, where the table also chose how many letters it looks back. They write more real words too, 93 % against 78 %, as they repeat what they have read. A transformer needs much more text to pull ahead.',
  ],
  phases: [
    { id: 'start', title: 'Random numbers', say: 'Every letter gets a random vector. The text it writes now is noise. The counts are ready at once, since they only have to go through the text one time.', eq: ['in', 'count'] },
    { id: 'look', title: 'Look back', say: 'Each letter compares its query with the keys of the letters before it. What comes later is hidden by the mask, otherwise the answer could be copied. In the pictures of the heads a row is a letter and a column is what it looks at. The strength of the colour is the root of the share, and every row adds up to 1. The row of words shows the last letter, as the mean of the heads in the last block.', eq: ['attend', 'score', 'heads'] },
    { id: 'next', title: 'Guess', say: 'After the last block each vector is turned into one chance for every letter. The bars show the net and, beside it, what the counts say.', eq: ['next', 'block'] },
    { id: 'back', title: 'The error goes back', say: 'Every place of every window is a question with a known answer, so one short piece of text gives many lessons. The slopes run backwards through the softmax, the blocks and the vectors.', eq: ['loss', 'slope'] },
    { id: 'step', title: 'Step', say: 'All numbers move a little. Every few steps the net is asked about a part of the text that it never learns from, and this is the curve to watch.', eq: ['step', 'loss'] },
    { id: 'write', title: 'Write', say: 'It goes on from the beginning of your sentence, one letter after the other, each drawn by its chance. First come the spaces, then the length of words, then whole words.', eq: ['sample'] },
    { id: 'swarm', title: 'Letters as moving points', say: 'A thought experiment. What if the letters did nothing but pull each other, for ever? The equation is solved for the vectors of your sentence. Groups form, and they merge slowly. Choose the picture of the sphere to watch it. What stands in one place there is one group.', eq: ['swarm'] },
    { id: 'done', title: 'Done', say: 'The net is kept. You can let it write, or look at the heads with a sentence of your own.', eq: ['loss', 'count'] },
  ],
  math: [
    { id: 'in', title: 'What goes in', tex: t`x_i = e_{w_i} + p_i \in \mathbb{R}^d, \qquad i = 1, \dots, T`, say: 'Attention alone does not see any order. The second vector tells where a letter stands.', signs: [['w_i', 'letter number i of the window'], ['e_w', 'learned vector of the letter w'], ['p_i', 'learned vector of the place i, or sine waves'], ['T', 'length of the window'], ['d', 'numbers in each vector']] },
    { id: 'attend', title: 'One head with a mask', tex: t`a_{ij} = \frac{e^{s_{ij}}}{\sum_{m \le i} e^{s_{im}}} \ (j \le i), \qquad a_{ij} = 0 \ (j > i)`, say: 'The share with which letter i looks at letter j. A letter may look at itself and at everything before it.', signs: [['a_{ij}', 'share of letter j in the look of letter i'], ['s_{ij}', 'score of this pair']] },
    { id: 'score', title: 'The score of a pair', tex: t`s_{ij} = \frac{(x_i W_Q) \cdot (x_j W_K)}{\sqrt{d / h}}`, say: 'The query of letter i times the key of letter j. The root keeps the scores at the same size, however long the vectors are. In the program query, key and value also get a learned constant each, as in PyTorch.', signs: [['W_Q, W_K', 'learned matrices that make query and key'], ['h', 'number of heads, each has vectors of d/h numbers']] },
    { id: 'heads', title: 'Several heads', tex: t`\operatorname{Attn}(X) = \big[ A_1 X W_V^1 \;\big|\; \dots \;\big|\; A_h X W_V^h \big]\, W_O`, say: 'Each head works with d/h numbers and has its own matrices. What they bring back is put side by side and mixed by one more matrix. On this small text four heads gain very little: 1.75, against 1.76 with a single one, each the mean of several starts.', signs: [['A_1', 'all shares of head 1'], ['W_V^1', 'matrix that makes the values of head 1'], ['W_O', 'the matrix that mixes the heads'], ['X', 'the vectors of all letters, one in each row']] },
    { id: 'block', title: 'A block', tex: t`X' = \operatorname{Norm}(X + \operatorname{Attn}(X)), \qquad X'' = \operatorname{Norm}(X' + \operatorname{Net}(X'))`, say: 'Each part only adds something to what is there. That keeps the way open for the slopes. With the switch “Norm before each part” it is X + Attn(Norm(X)) instead.', signs: [[t`\operatorname{Norm}`, 'brings each vector to mean 0 and variance 1, then a learned scale and shift'], [t`\operatorname{Net}`, 'two layers with 4d units between them, for each letter alone']] },
    { id: 'next', title: 'The guess', tex: t`P(w_{i+1} = c) = \operatorname{softmax}_c \big( x_i W_{\text{out}} + b \big), \quad c = 1, \dots, V`, say: 'One number for each of V letters, made into chances. They hold under the condition that the letters 1 to i are known.', signs: [['V', 'number of different letters and signs'], ['x_i', 'the vector of letter i after the last block'], [t`W_{\text{out}}, b`, 'the last matrix and its constants']] },
    { id: 'loss', title: 'What is made small', tex: t`L = -\frac{1}{B T} \sum_{b=1}^{B} \sum_{i=1}^{T} \log P(w_{i+1} \mid w_1, \dots, w_i)`, say: 'The mean of minus the log of the chance of the true letter. To guess blindly among 38 signs costs log 38 = 3.64.', signs: [['L', 'the loss for each letter'], ['B', 'number of windows in a step']] },
    { id: 'slope', title: 'Where the slopes begin', tex: t`\frac{\partial L}{\partial z_{ic}} = \frac{1}{BT} \big( P_{ic} - y_{ic} \big)`, say: 'The slope by each raw number is what was said minus what was true.', signs: [['z_{ic}', 'the number for letter c at place i, before the softmax'], ['P_{ic}', 'its chance'], ['y_{ic}', '1 for the letter that really came, else 0']] },
    { id: 'step', title: 'The step', tex: t`\theta \leftarrow \theta - \eta_t \Big( \frac{\hat m}{\sqrt{\hat s} + \varepsilon} + \lambda\, \theta \Big)`, say: 'AdamW. The gradient g is first cut to a length of at most 1. The rate climbs for a tenth of the steps and then falls along a cosine. The way “Momentum” goes along g itself.', signs: [[t`\theta`, 'all learned numbers'], [t`\eta_t`, 'learning rate in step t'], [t`\hat m, \hat s`, 'running means of the gradient and of its square'], [t`\lambda`, 'weight decay']] },
    { id: 'sample', title: 'Writing', tex: t`P_\tau(c) = \frac{P(c)^{1/\tau}}{\sum_{c' \in K} P(c')^{1/\tau}}, \qquad c \in K`, say: 'A temperature below 1 makes likely letters more likely. K are the k likeliest letters, all others can not be drawn.', signs: [[t`\tau`, 'temperature'], ['K', 'the k likeliest letters']] },
    { id: 'count', title: 'The rival: counts', tex: t`C_j(c) = \frac{\max(N_j(c) - \delta,\, 0) + \delta\, D_j\, C_{j-1}(c)}{N_j}`, say: 'How often did c follow the last j letters? A part δ of every count is taken away and handed to the answer of j − 1 letters. There, c counts by how many different letters stood before it, not by how often it came. This is the way of Kneser and Ney.', signs: [['N_j', 'how often the last j letters occurred'], ['N_j(c)', 'how often c came after them'], ['D_j', 'how many different letters came after them'], [t`\delta`, 'the part taken away, 0.9 for the sonnets']] },
    { id: 'swarm', title: 'Layers as time', tex: t`\frac{dx_i}{dt} = P_{x_i} \Big( \sum_{j=1}^{T} \frac{e^{\beta x_i \cdot x_j}}{\sum_m e^{\beta x_i \cdot x_m}}\, x_j \Big), \qquad P_x(v) = v - (v \cdot x)\, x`, say: 'Each letter is a point on a sphere and is drawn to the points that lie in its direction. P keeps it on the sphere, as the norm does.', signs: [['x_i', 'the place of letter i'], [t`\beta`, 'how much near points are preferred'], ['t', 'time, in place of the number of the layer']] },
  ],
  derive: [
    { tex: t`P(w_1, \dots, w_n) = \prod_{i} P(w_{i+1} \mid w_1, \dots, w_i) \;\Longrightarrow\; -\frac{1}{n} \log P = \frac{1}{n} \sum_i -\log P(w_{i+1} \mid w_1, \dots, w_i)`, say: 'Why this loss: the chance of a whole text is the product of the chances of its letters. To make the text as likely as possible is the same as to make the mean of the minus logs small.' },
    { tex: t`\ell = -\log P_y = -z_y + \log \sum_c e^{z_c} \;\Longrightarrow\; \frac{\partial \ell}{\partial z_c} = P_c - [c = y]`, say: 'The slope at the top. The log cancels the exponential, so nothing flattens out when the guess is badly wrong.' },
    { tex: t`x'' = x + f(x) \;\Longrightarrow\; \frac{\partial \ell}{\partial x} = \frac{\partial \ell}{\partial x''} \Big( I + \frac{\partial f}{\partial x} \Big)`, say: 'Through a residual sum the slope goes back twice: once unchanged, once through the part f. Therefore the first layers still hear the error. Where a norm follows the sum, as in the first transformer, the slope passes the norm first and then splits in two.' },
    { tex: t`y = \frac{x - \bar x}{s}, \quad s^2 = \frac{1}{d} \sum_l (x_l - \bar x)^2 \;\Longrightarrow\; \frac{\partial y_l}{\partial x_m} = \frac{1}{s} \Big( \delta_{lm} - \frac{1}{d} - \frac{y_l\, y_m}{d} \Big)`, say: 'The norm takes two directions out of the slope: a shift of all numbers, and a common stretch. Neither changes what comes out.' },
    { tex: t`\frac{\partial \ell}{\partial s_{im}} = a_{im}\, g_i \cdot (v_m - c_i) \quad \text{for } m \le i`, say: 'Through the softmax of a head, derived on the page of attention. Hidden letters have a share of 0, so they get no slope: a letter never learns from its future.' },
    { tex: t`\frac{\partial L}{\partial W_Q} = \frac{1}{\sqrt{d/h}}\, X^\top \frac{\partial L}{\partial S}\, K, \quad \frac{\partial L}{\partial W_K} = \frac{1}{\sqrt{d/h}}\, X^\top \Big( \frac{\partial L}{\partial S} \Big)^{\!\top} Q, \quad \frac{\partial L}{\partial W_V} = X^\top A^\top G`, say: 'The matrices of one head, by the rule for products. G holds the slopes by what the head brings back. The slopes of all heads, blocks and windows are added up.' },
    { tex: t`x_i^{(l+1)} = x_i^{(l)} + \Delta t\, F_i(x^{(l)}), \quad \Delta t = \frac{t_{\text{end}}}{N} \to 0 \;\Longrightarrow\; \frac{dx_i}{dt} = F_i(x_1, \dots, x_T)`, say: 'A block adds something to each vector. This is a step of Euler for a differential equation, in which the letters move and push each other. With many blocks that each add little, the steps become a flow.' },
  ],
  flow: {
    tex: t`\frac{dx_i}{dt} = P_{x_i} \Big( \sum_{j=1}^{T} \operatorname{softmax}_j(\beta\, x_i \cdot x_j)\, x_j \Big), \qquad \lVert x_i \rVert = 1`,
    say: 'Read the number of the layer as time, and the letters become particles that attract each other. Geshkovski, Letrouit, Polyanskiy and Rigollet studied this equation in 2023. For this simple form it is proved that from almost every start all particles end in one point. On the way they stand in several groups for a long time. The run solves it with the method of Runge and Kutta for the vectors of your sentence, after the training. Measured with the 28 letters of the sentence that is set at first and β = 10: 22 groups at the time 1, 16 at 8, 7 at 64, 4 at 200. With β = 1 all are one at the time 8. So very deep nets of this kind would forget what the letters were, if nothing else worked against it. Three things are left out. There is no mask, so every letter is pulled by all others, also by later ones. The real blocks have matrices for query, key and value that differ from layer to layer. And the small net moves each letter on its own. With a single block there is also just one step, and no flow. What is true of the real net is the form x + F(x). The training has a flow of its own, dθ/dt = −∇L, which AdamW follows with step lengths it sets for each number.',
    signs: [['x_i', 'the vector of letter i, of length 1'], [t`\beta`, 'the setting “Pull between signs”'], ['P', 'takes away the part that would leave the sphere']],
    view: 'plane',
  },
  ways: {
    adamw: { say: 'Each number gets a step length of its own, by how large its slope usually is. In a transformer the slopes of the letters, the norms and the matrices differ a lot, and this evens them out.', good: 'Gets to about 1.75 for a letter of new text after 3,500 steps, between 1.74 and 1.76 in every start tried.', bad: 'Keeps two more numbers for every number that is learned.' },
    momentum: { say: 'The plain step along the gradient, with a memory of the last ones. The gradient is cut to length 1 as well.', good: 'Half the memory, and one setting less to think about.', bad: 'Much slower here. After the same 3,500 steps it stands at 2.41, no better than a table that knows only the last letter (2.37).' },
  },
  cost: { train: t`O(B\,T\,N\,(d^2 + T\,d))\ \text{a step}`, predict: t`O(T\,N\,(d^2 + T\,d))`, memory: t`O(N d^2 + B\,T\,N\,(d + h\,T))`, say: 'The dense nets cost d² for each letter, the looks T·d. Twice as long a window costs four times as many looks, and twice as wide vectors cost four times the numbers.' },
  good: [
    'Every letter of the window can be reached in one step, and all of them are worked on at the same time, unlike in a recurrent net.',
    'One form for many things: text, code, sound, pieces of pictures. What counts is a lot of data.',
    'It gets better and better with more numbers and more text. A table of counts can\'t use a long past, because long pasts hardly ever come twice.',
  ],
  bad: [
    'With little text it learns by heart. A larger one with 613,000 numbers, trained in PyTorch on the same sonnets, was best after half of its steps with 1.68, and then rose to 1.71 on new text. Counting needs 1.66.',
    'It writes what sounds likely, not what is true. Nothing in the loss asks for truth.',
    'It forgets what has left the window: here everything more than 32 letters ago.',
  ],
  mistakes: [
    'Forgetting the mask. Then the next letter can be read off: here 95 % were right after 1,500 steps, and the net wrote “illlllll” when it had to go on alone.',
    'Leaving out the places. Without them the loss stays at 2.27 instead of 1.75, since the net knows which letters came before, but not in which order.',
    'Trusting a small loss on the text it learned from. Keep back a part, and measure there.',
    'Training on and on. With the simple sentences the loss on new text is lowest after 550 to 700 steps, 1.04 to 1.07 a word, and 1.6 to 1.7 at the end. With 1,200 steps, a window of 16 and a dropout of 0.1 it ends at 0.98, where the counts need 1.10.',
    'Showing a loss without a rival. “1.74” says nothing, until you know that a good table of counts reaches 1.66.',
    'Judging by text that was written at a low temperature. At 0.1 every word is a real one, but ten texts of 400 letters hold only 8 different words: “shall the the the”.',
    'Taking over every rule of the large models. The rate that climbs at the start helps deep nets with the norm after each part. With the single block here it changed nothing: 1.75 with it, 1.74 without.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
names, verbs = ['anna', 'ben', 'carl', 'dora'], ['sees', 'calls', 'likes']
def line():                                        # the last name can only be known by looking back to the first
    a, b = rng.choice(names, 2, replace=False)
    return f'{a} {rng.choice(verbs)} {b} and {b} {rng.choice(verbs)} {a}. '
text = ''.join(line() for _ in range(120))
signs = sorted(set(text))
ids = np.array([signs.index(c) for c in text])
X, y = ids[:-1], ids[1:]                           # a letter, and the one that follows

V, T, d, h, B, steps, rate = len(signs), 32, 32, 4, 12, 600, 0.01
r, hide = d // h, np.triu(np.ones((T, T), bool), 1)
glorot = lambda a, b: rng.uniform(-1, 1, (a, b)) * np.sqrt(6 / (a + b))
w = dict(signs=0.02 * rng.normal(size=(V, d)), places=0.02 * rng.normal(size=(T, d)), Q=glorot(d, d), K=glorot(d, d), V=glorot(d, d), O=glorot(d, d),
         g1=np.ones(d), s1=np.zeros(d), W1=glorot(d, 4 * d), b1=np.zeros(4 * d), W2=glorot(4 * d, d), b2=np.zeros(d), g2=np.ones(d), s2=np.zeros(d),
         out=glorot(d, V), b=np.zeros(V))

def softmax(z):
    e = np.exp(z - z.max(-1, keepdims=True))
    return e / e.sum(-1, keepdims=True)

def norm(x, g, s):                                 # mean 0 and variance 1 for every letter, then scale and shift
    size = np.sqrt(x.var(-1, keepdims=True) + 1e-5)
    z = (x - x.mean(-1, keepdims=True)) / size
    return z * g + s, (z, size)

def norm_back(up, g, kept):
    (z, size), u = kept, up * g
    return (u - u.mean(-1, keepdims=True) - z * (u * z).mean(-1, keepdims=True)) / size

split = lambda x: x.reshape(len(x), -1, h, r).transpose(0, 2, 1, 3)              # windows x heads x letters x numbers
join = lambda x: x.transpose(0, 2, 1, 3).reshape(len(x), -1, d)
both = lambda a, b: a.reshape(-1, a.shape[-1]).T @ b.reshape(-1, b.shape[-1])    # summed over windows and letters

def forward(ids):
    x = w['signs'][ids] + w['places']
    q, k, v = split(x @ w['Q']), split(x @ w['K']), split(x @ w['V'])
    s = q @ k.swapaxes(2, 3) / np.sqrt(r)
    s[..., hide] = -np.inf                         # nobody sees what comes later
    A = softmax(s)
    c = join(A @ v)
    x1, kept1 = norm(x + c @ w['O'], w['g1'], w['s1'])
    u = np.maximum(0, x1 @ w['W1'] + w['b1'])
    x2, kept2 = norm(x1 + u @ w['W2'] + w['b2'], w['g2'], w['s2'])
    return x, q, k, v, A, c, x1, kept1, u, x2, kept2, softmax(x2 @ w['out'] + w['b'])

def slopes(ids, true):
    x, q, k, v, A, c, x1, kept1, u, x2, kept2, P = forward(ids)
    gz = (P - np.eye(V)[true]) / true.size         # what was said minus what was true
    g2 = gz @ w['out'].T
    gx1 = norm_back(g2, w['g2'], kept2)            # goes on unchanged, and through the dense net
    gu = gx1 @ w['W2'].T * (u > 0)
    g1 = gx1 + gu @ w['W1'].T
    gx = norm_back(g1, w['g1'], kept1)             # goes on unchanged, and through the heads
    gc = split(gx @ w['O'].T)
    gA = gc @ v.swapaxes(2, 3)
    gS = A * (gA - (A * gA).sum(-1, keepdims=True)) / np.sqrt(r)
    gq, gk, gv = join(gS @ k), join(gS.swapaxes(2, 3) @ q), join(A.swapaxes(2, 3) @ gc)
    g = dict(Q=both(x, gq), K=both(x, gk), V=both(x, gv), O=both(c, gx), W1=both(x1, gu), b1=gu.sum((0, 1)), W2=both(u, gx1), b2=gx1.sum((0, 1)),
             g1=(g1 * kept1[0]).sum((0, 1)), s1=g1.sum((0, 1)), g2=(g2 * kept2[0]).sum((0, 1)), s2=g2.sum((0, 1)), out=both(x2, gz), b=gz.sum((0, 1)))
    gx = gx + gq @ w['Q'].T + gk @ w['K'].T + gv @ w['V'].T
    g['places'], g['signs'] = gx.sum(0), np.zeros((V, d))
    np.add.at(g['signs'], ids, gx)
    return g

m, s = ({name: np.zeros_like(a) for name, a in w.items()} for _ in range(2))
for t in range(1, steps + 1):
    at = rng.integers(len(X) - T + 1, size=B)[:, None] + np.arange(T)
    g = slopes(X[at], y[at])
    cut = min(1, 1 / np.sqrt(sum((a ** 2).sum() for a in g.values())))
    pace = rate * min(t / (steps / 10), (1 + np.cos(np.pi * t / steps)) / 2)     # up, then down
    for name in w:                                 # AdamW
        m[name] = 0.9 * m[name] + 0.1 * cut * g[name]
        s[name] = 0.999 * s[name] + 0.001 * (cut * g[name]) ** 2
        w[name] -= pace * (m[name] / (1 - 0.9 ** t) / (np.sqrt(s[name] / (1 - 0.999 ** t)) + 1e-8) + 0.01 * w[name])

at = np.arange(0, len(X) - T + 1, T // 2)[:, None] + np.arange(T)
P = forward(X[at])[-1][:, T // 2:]                 # each letter sees at least half a window
answer = float(-np.log(np.take_along_axis(P, y[at][:, T // 2:, None], 2)).mean())
print('loss for a letter:', round(answer, 3))

past = list(ids[:T])
for _ in range(80):                                # write on, at a temperature of 0.5
    p = forward(np.array([past[-T:]]))[-1][0, -1] ** 2
    past.append(rng.choice(V, p=p / p.sum()))
print(''.join(signs[i] for i in past[T:]))`,
    library: `import numpy as np
import torch
from torch import nn
import torch.nn.functional as F

rng = np.random.default_rng(0)
torch.manual_seed(0)
names, verbs = ['anna', 'ben', 'carl', 'dora'], ['sees', 'calls', 'likes']
def line():
    a, b = rng.choice(names, 2, replace=False)
    return f'{a} {rng.choice(verbs)} {b} and {b} {rng.choice(verbs)} {a}. '
text = ''.join(line() for _ in range(120))
signs = sorted(set(text))
ids = torch.tensor([signs.index(c) for c in text])
X, y = ids[:-1], ids[1:]
V, T, d, steps = len(signs), 32, 32, 600

class Transformer(nn.Module):
    def __init__(self):
        super().__init__()
        self.signs, self.places = nn.Embedding(V, d), nn.Embedding(T, d)
        self.block = nn.TransformerEncoderLayer(d, nhead=4, dim_feedforward=4 * d, dropout=0, activation='gelu', batch_first=True)
        self.out = nn.Linear(d, V)
        nn.init.normal_(self.signs.weight, 0, 0.02)
        nn.init.normal_(self.places.weight, 0, 0.02)

    def forward(self, ids):
        n = ids.shape[1]
        mask = nn.Transformer.generate_square_subsequent_mask(n)
        return self.out(self.block(self.signs(ids) + self.places.weight[:n], src_mask=mask))

net = Transformer()
adam = torch.optim.AdamW(net.parameters(), lr=0.01, weight_decay=0.01)
plan = torch.optim.lr_scheduler.OneCycleLR(adam, 0.01, total_steps=steps, pct_start=0.1, cycle_momentum=False)
for t in range(steps):
    at = torch.randint(len(X) - T + 1, (12, 1)) + torch.arange(T)
    loss = F.cross_entropy(net(X[at]).flatten(0, 1), y[at].flatten())
    adam.zero_grad()
    loss.backward()
    nn.utils.clip_grad_norm_(net.parameters(), 1.0)
    adam.step()
    plan.step()

with torch.no_grad():
    at = torch.arange(0, len(X) - T + 1, T // 2)[:, None] + torch.arange(T)
    answer = float(F.cross_entropy(net(X[at])[:, T // 2:].flatten(0, 1), y[at][:, T // 2:].flatten()))
    print('loss for a letter:', round(answer, 3))
    past = ids[:T]
    for _ in range(80):
        p = torch.softmax(net(past[None, -T:])[0, -1] / 0.5, -1)
        past = torch.cat([past, torch.multinomial(p, 1)])
    print(''.join(signs[i] for i in past[T:]))`,
    libraryName: 'PyTorch',
    way: 'adamw',
    params: { width: 32, heads: 4, blocks: 1, length: 32, size: 12, steps: 600 },
    same: 'score',
    gives: 'logLoss',
    near: 0.05,
  },
  stage: { sets: ['sonnets', 'sentences'], set: 'sonnets', way: 'adamw', views: ['tokens:written', 'pictures', 'tokens', 'bars', 'matrix', 'plane', 'values'], names: { values: { loss: 'Loss on its text', exam: 'On new text', counts: 'Counts on it' } } },
  large: { gpu: 'sonnets' },
  related: ['attention', 'word-embeddings', 'markov-chain', 'lstm', 'recurrent-network', 'neural-ode'],
  sources: [
    { title: 'A. Vaswani and others: Attention is all you need (2017)', url: 'https://arxiv.org/abs/1706.03762' },
    { title: 'R. Xiong and others: On layer normalization in the transformer architecture (2020)', url: 'https://arxiv.org/abs/2002.04745' },
    { title: 'NLTK: smoothing of counts for language models, with the way of Kneser and Ney', url: 'https://www.nltk.org/_modules/nltk/lm/smoothing.html' },
    { title: 'B. Geshkovski, C. Letrouit, Y. Polyanskiy, P. Rigollet: A mathematical perspective on transformers (2023)', url: 'https://arxiv.org/abs/2312.10794' },
    { title: 'B. Geshkovski, C. Letrouit, Y. Polyanskiy, P. Rigollet: The emergence of clusters in self-attention dynamics (2023)', url: 'https://arxiv.org/abs/2305.05465' },
  ],
};
