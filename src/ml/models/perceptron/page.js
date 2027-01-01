const t = String.raw;

export default {
  slug: 'perceptron',
  title: 'Perceptron',
  also: ['Rosenblatt\'s rule', 'Averaged perceptron', 'Pocket algorithm'],
  family: 'linear',
  level: 1,
  about: 'Learns a straight border from its mistakes, one row at a time. An early ancestor of today\'s neural networks.',
  idea: [
    'You show the model one row after the other and ask for its class. If the answer is right, nothing happens. If it is wrong, the row itself is added to the weights, or taken away from them, so that the next answer for such a row comes out better.',
    'That is the whole method. There is no slope to compute, no learning rate to choose, and never more than one row in memory. Frank Rosenblatt described it in 1958.',
    'When a straight border between the classes exists, the rule finds one after a limited number of mistakes, and the proof fits into a few lines. When none exists, every round has at least one more mistake, and the border jumps about for ever. Then it is better to take the mean of all weights on the way, or to keep the best ones in a pocket.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All weights are 0. Every score is 0 too, and a score of 0 counts as a wrong answer.', eq: ['score'] },
    { id: 'ask', title: 'Ask for one row', say: 'The next row comes, each class adds up its score, and the strongest one is the answer. If it is the true class, the row is done.', eq: ['score'] },
    { id: 'move', title: 'Learn from a mistake', say: 'The row is added to the weights of its true class and taken from those of the class that wrongly won. Its own score gets better by this, those of other rows may get worse.', eq: ['rule'] },
    { id: 'round', title: 'End of a round', say: 'All rows were seen once. A round without a single mistake means that the border separates all rows, and the run ends.', eq: ['rule'], ways: ['classic', 'pocket'] },
    { id: 'mean', title: 'Take the mean', say: 'Each row has had its turn. The mean of the weights after every single row is compared with the weights of this moment. Weights that survived for long count for more in it.', eq: ['mean'], ways: ['averaged'] },
    { id: 'pocket', title: 'Into the pocket', say: 'A long run of right answers is a hint at good weights. They are tried on all rows, and if they beat the ones in the pocket, they take their place.', eq: ['pocket'], ways: ['pocket'] },
    { id: 'bound', title: 'Compare with the proof', say: 'The widest gap between the classes is worked out on its own. It tells how many mistakes were possible at most.', eq: ['bound', 'length'] },
    { id: 'done', title: 'Arrived', say: 'The weights of the chosen way are kept. The answer for a new row is the class with the greatest score.', eq: ['score'] },
  ],
  math: [
    { id: 'score', title: 'The score and the answer', tex: t`z_{ik} = b_k + \sum_{j=1}^{d} w_{kj}\, x_{ij}, \qquad \hat y_i = \arg\max_k z_{ik}`, say: 'With two classes one score z is enough: above 0 it is the second class, below 0 the first.', signs: [['z_{ik}', 'score of class k for row i'], ['w_{kj}', 'weight of column j for class k'], ['b_k', 'fixed number of class k'], [t`\hat y_i`, 'the answer'], ['x_{ij}', 'value of column j in row i, brought to one scale'], ['d', 'number of columns']] },
    { id: 'rule', title: 'The rule', tex: t`\text{if } \hat y_i \ne y_i: \qquad w_{y_i} \leftarrow w_{y_i} + \tilde x_i, \qquad w_{\hat y_i} \leftarrow w_{\hat y_i} - \tilde x_i`, say: 'Only two rows of weights change. A learning rate would stretch all weights by the same factor and change no answer, because the walk begins at 0.', signs: [[t`\tilde x_i`, 'row i with a 1 at the end, which moves the fixed number'], ['y_i', 'true class of row i'], ['w_k', 'weights of class k with its fixed number']] },
    { id: 'objective', title: 'The loss behind it', tex: t`J(w) = \frac{1}{n} \sum_{i=1}^{n} \max\big( 0,\; -s_i\, w^\top \tilde x_i \big), \qquad s_i = \pm 1`, say: 'Written for two classes. Right rows cost nothing, a wrong row costs as much as it is off.', signs: [['J', 'mean distance of the wrong rows from the right side, in units of the score'], ['s_i', '1 for the second class, −1 for the first'], ['n', 'number of rows']] },
    { id: 'slope', title: 'Its partial derivatives', tex: t`\frac{\partial J}{\partial w_j} = -\frac{1}{n} \sum_{i\,:\, s_i w^\top \tilde x_i < 0} s_i\, \tilde x_{ij}`, say: 'Only wrong rows speak. The rule takes one term of this sum at a time, with the step length 1 and without the n.', signs: [[t`\partial J / \partial w_j`, 'how fast the loss changes with weight j']] },
    { id: 'mean', title: 'The averaged perceptron', tex: t`\bar w = \frac{1}{T} \sum_{t=1}^{T} w^{(t)} = w^{(T)} - \frac{1}{T} \sum_{t=1}^{T} (t-1)\, \Delta^{(t)}`, say: 'The second form needs work only at a mistake: each change is also added to a second list, multiplied by the number of rows seen before.', signs: [['w^{(t)}', 'weights after t rows'], [t`\Delta^{(t)}`, 'change at row t, 0 if the answer was right'], ['T', 'rows seen in all rounds']] },
    { id: 'pocket', title: 'The pocket', tex: t`\text{if } r > r_{\max} \text{ and } A(w) > A(w_p): \qquad w_p \leftarrow w`, say: 'Asking all rows is expensive, so it is done only after a run of right answers that is longer than all runs before, and at the end of each round.', signs: [['r', 'right answers in a row with the present weights'], [t`r_{\max}`, 'longest such run so far'], ['A(w)', 'number of rows that w gets right'], ['w_p', 'weights in the pocket']] },
    { id: 'length', title: 'The length of the weights', tex: t`\gamma M \;\le\; \lVert w \rVert \;\le\; R \sqrt{M}`, say: 'Two lines in the picture. The lower one is straight, the upper one flattens. Where they cross, the mistakes must have ended. With more than two classes √2 R stands in the place of R. When the classes overlap, there is no lower one and no end.', signs: [['M', 'number of mistakes so far'], ['R', 'length of the longest row'], [t`\gamma`, 'widest gap: how far the nearest row can be kept from the border']] },
    { id: 'bound', title: 'The bound on the mistakes', tex: t`M \le \frac{R^2}{\gamma^2}, \qquad R = \max_i \lVert \tilde x_i \rVert, \quad \gamma = \max_{\lVert u \rVert = 1} \min_i\, s_i\, u^\top \tilde x_i`, say: 'Neither the number of rows nor the number of columns occurs in it, only how wide the gap is compared with the size of the rows. Novikoff proved it in 1962. It holds when a border with a gap above 0 exists, and with more than two classes 2R² stands in the place of R².', signs: [['u', 'weights of length 1, the best ones are never needed for learning']] },
  ],
  derive: [
    { tex: t`s_i\, w^\top \tilde x_i < 0: \quad \frac{\partial}{\partial w_j} \big( -s_i\, w^\top \tilde x_i \big) = -s_i\, \tilde x_{ij}`, say: 'Start with the loss of one wrong row. It is linear in the weights, so the derivative is the row itself with a sign.' },
    { tex: t`w \leftarrow w - \eta \cdot (-s_i\, \tilde x_i) = w + \eta\, s_i\, \tilde x_i`, say: 'One step downhill for this row alone. With η = 1 that is the rule.' },
    { tex: t`\eta = c: \quad w^{(t)} = c \cdot w^{(t)}_{\eta = 1}, \qquad \operatorname{sign}(c\, z) = \operatorname{sign}(z)`, say: 'From 0 every weight is a sum of such steps. Another learning rate c above 0 stretches them all and changes no answer.' },
    { tex: t`u^\top w^{+} = u^\top w + s_i\, u^\top \tilde x_i \;\ge\; u^\top w + \gamma \;\Longrightarrow\; u^\top w \ge \gamma M`, say: 'Now the proof. Suppose some u of length 1 keeps every row at least γ on its right side. Each mistake brings w further in the direction of u, by γ or more.' },
    { tex: t`\lVert w^{+} \rVert^2 = \lVert w \rVert^2 + 2\, s_i\, w^\top \tilde x_i + \lVert \tilde x_i \rVert^2 \;\le\; \lVert w \rVert^2 + R^2 \;\Longrightarrow\; \lVert w \rVert^2 \le R^2 M`, say: 'The middle part is never above 0, because the rule acts only on wrong rows. So the squared length grows by at most R² each time.' },
    { tex: t`\gamma M \le u^\top w \le \lVert w \rVert \le R \sqrt{M} \;\Longrightarrow\; M \le \frac{R^2}{\gamma^2}`, say: 'A vector is at least as long as its shadow in any direction. Divide by the root of M and square.' },
    { tex: t`w^\top \phi(i, c) = z_{i, y_i} - z_{i, c}, \qquad \lVert \phi(i, c) \rVert^2 = 2\, \lVert \tilde x_i \rVert^2`, say: 'With more classes put all weights into one long list. φ has the row at the place of the true class and minus the row at the place of c. The same three lines hold, with 2 times the squared length.' },
    { tex: t`\frac{1}{T} \sum_{t=1}^{T} w^{(t)} = \frac{1}{T} \sum_{t=1}^{T} (T - t + 1)\, \Delta^{(t)} = w^{(T)} - \frac{1}{T} \sum_{t=1}^{T} (t - 1)\, \Delta^{(t)}`, say: 'The mean: the change made at row t is part of all later weights, so it is counted T − t + 1 times.' },
  ],
  flow: {
    tex: t`\frac{dw}{dt} = \frac{1}{n} \sum_{i\,:\, s_i w^\top \tilde x_i < 0} s_i\, \tilde x_i, \qquad \frac{d}{dt} \lVert w \rVert^2 = -2 J(w) \le 0`,
    say: 'Let all wrong rows pull at the same time and make the steps very short. The right side stays constant until a row changes sides, so the path is made of straight pieces. Where a row would be pushed back and forth, the path slides along its border. The second formula shows how much the real steps differ from this flow: in the flow the weights can only get shorter, while each step of the rule may add up to R² to their squared length. At 0 the flow rests at once, because there J is 0. So the dashed line begins at the weights after the first mistake. If the classes can be separated, the loss is 0 after a limited time, though some rows may then lie exactly on the border. When every border leaves some row on the wrong side, the flow ends at 0, where no row is told apart. The picture follows it with up to 900 very short steps.',
    signs: [['t', 'time of the flow'], [t`\lVert w \rVert`, 'length of the weights'], ['J', 'the loss above']],
    view: 'flow',
  },
  ways: {
    classic: { say: 'Keeps only the weights of this moment. When the classes overlap, the result depends on which rows came last: on Two moons 300 splits gave between 48 and 95 % right on held-out rows, 83 % on average.', good: 'The least work and memory, and it can go on learning with every new row.', bad: 'Without a clean border between the classes it never settles.' },
    averaged: { say: 'The same walk, but the answer is the mean of all weights on the way. The jumps of single rows cancel out: the same 300 splits lay between 80 and 98 %, 88 % on average.', good: 'Steady answers for twice the work at each mistake, and it also works for rows in an endless stream.', bad: 'The poor weights from the beginning count as well, so it needs a few rounds to forget them.' },
    pocket: { say: 'The same walk again, with the best weights set aside. On Two moons it got 89 % of the training rows right on average, the classic way 83 %.', good: 'Goes straight for the number of right rows, and its result never gets worse on the rows of the training.', bad: 'Must ask all rows now and then, so they have to be at hand. In pieces of a file it can go only by the length of the runs.' },
  },
  cost: { train: 'O(TnKd)', predict: 'O(Kd)', memory: 'O(Kd)', say: 'T rounds over n rows with K classes and d columns. Nothing grows with the number of rows, except the rows themselves.' },
  good: [
    'Very quick: five rounds over 80,000 rows with ten classes take less than a second here, and get 97 to 98 % of the held-out rows right.',
    'It learns from one row at a time, and only from those it gets wrong.',
    'The bound on the mistakes needs no assumption about where the rows come from, only the gap.',
  ],
  bad: [
    'It draws only straight borders. On the set Four corners none of the three ways got more than 74 % of the training rows right, in 300 splits.',
    'It stops at the first border that works, and that one may pass very close to a row. A support vector machine looks for the widest gap.',
    'It gives an answer but no probability. The score only tells the side.',
  ],
  mistakes: [
    'Judging it by its last weights when the classes overlap. Take the mean or the pocket.',
    'Showing rows sorted by class. On Two moons, sorted and not mixed, the classic way ended with 61 % right on average, mixed with 84 %.',
    'Searching for the best learning rate. From a start at 0 a rate that stays the same changes no answer.',
    'Taking the bound for a forecast. On Three blobs it allows 468 mistakes, and there were 11.',
    'Columns of very different size. The greatest one sets R and makes the gap look tiny.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(3)
y = rng.integers(0, 2, size=300)
X = rng.normal(size=(300, 2)) + np.where(y[:, None] == 1, 1.5, -1.5)

Z = (X - X.mean(axis=0)) / X.std(axis=0)
A = np.column_stack([Z, np.ones(len(Z))])       # the 1 moves the fixed number
s = np.where(y == 1, 1, -1)

w, later, seen, mistakes = np.zeros(3), np.zeros(3), 0, 0
for _ in range(20):
    for row, side in zip(A, s):
        if side * (w @ row) <= 0:               # wrong, or undecided
            w += side * row
            later += seen * side * row          # for the mean of all weights
            mistakes += 1
        seen += 1
mean = w - later / seen

print('mistakes:', mistakes)
print('right with the last weights:', ((A @ w > 0) == y).mean().round(3))
print('right with their mean:', ((A @ mean > 0) == y).mean().round(3))

answer = (A @ w > 0).astype(int)`,
    library: `import numpy as np
from sklearn.linear_model import Perceptron, SGDClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(3)
y = rng.integers(0, 2, size=300)
X = rng.normal(size=(300, 2)) + np.where(y[:, None] == 1, 1.5, -1.5)

plain = make_pipeline(StandardScaler(), Perceptron(max_iter=20, tol=None, shuffle=False))
mean = make_pipeline(StandardScaler(), SGDClassifier(loss='perceptron', learning_rate='constant', eta0=1.0, penalty=None,
                                                     average=True, max_iter=20, tol=None, shuffle=False))
print('right with the last weights:', round(plain.fit(X, y).score(X, y), 3))
print('right with their mean:', round(mean.fit(X, y).score(X, y), 3))

answer = plain.predict(X)`,
    way: 'classic', params: { rounds: 20, shuffle: false }, same: 'exact', near: 1e-9,
  },
  stage: { sets: ['blobs', 'moons', 'penguins', 'blobs-stretched', 'breast-cancer', 'xor'], set: 'blobs', way: 'classic', show: [0, 1], views: ['plane', 'series:right', 'series:length', 'matrix', 'surface', 'flow', 'values'], params: {} },
  large: { server: 'mixture-large', gpu: null },
  related: ['logistic-regression', 'linear-svm', 'softmax-regression', 'stochastic-gradient-descent', 'neural-network'],
  sources: [
    { title: 'F. Rosenblatt: The perceptron, a probabilistic model for information storage and organization in the brain (1958)', url: 'https://doi.org/10.1037/h0042519' },
    { title: 'Y. Freund, R. Schapire: Large margin classification using the perceptron algorithm (1999)', url: 'https://doi.org/10.1023/A:1007662407062' },
    { title: 'S. Gallant: Perceptron-based learning algorithms (1990), with the pocket', url: 'https://doi.org/10.1109/72.80230' },
    { title: 'M. Mohri, A. Rostamizadeh: Perceptron mistake bounds (2013), with the theorem of Novikoff', url: 'https://arxiv.org/abs/1305.0208' },
    { title: 'scikit-learn: Perceptron', url: 'https://scikit-learn.org/stable/modules/linear_model.html#perceptron' },
  ],
};
