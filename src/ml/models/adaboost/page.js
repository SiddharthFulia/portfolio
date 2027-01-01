const t = String.raw;

export default {
  slug: 'adaboost',
  title: 'AdaBoost',
  also: ['Adaptive boosting', 'SAMME', 'Boosted stumps'],
  family: 'trees',
  level: 2,
  about: 'Lets many very simple trees vote, and makes each new one look harder at the rows the others got wrong.',
  idea: [
    'Ask one yes or no question, such as: is the flipper longer than 207 mm? That sorts some rows correctly and others not. Now make the wrong rows heavier, and look for the question that is best for the heavier rows.',
    'Do this again and again. In the end all questions vote. A question that was right on most of the weight has a loud voice, one that was hardly better than guessing has a quiet one.',
    'Each voter alone may be poor, as long as it beats guessing. Together they can draw borders that no single question can, such as a closed ring made of straight cuts.',
  ],
  phases: [
    { id: 'start', title: 'All rows weigh the same', say: 'With n rows each one has the weight 1/n. Nobody has voted yet.', eq: ['weights'] },
    { id: 'tree', title: 'The best small tree', say: 'A tree with one question, or a few, is grown on the weighted rows. Its error is the weight of the rows it gets wrong, not their number. Sometimes both sides of a question get the same class. Then the tree is a vote for that class everywhere, which shifts the balance between the classes.', eq: ['error'] },
    { id: 'vote', title: 'How loud it speaks', say: 'The smaller the error, the larger the vote. A tree that only guesses gets 0. In the way with shares every leaf has votes for all classes.', eq: ['alpha', 'shares'] },
    { id: 'weigh', title: 'Wrong rows grow', say: 'The rows this tree got wrong are made heavier, and all weights are brought back to the sum 1. With the learning rate 1 this same tree would now be no better than guessing, so the next one has to be different.', eq: ['weigh', 'loss', 'after'] },
    { id: 'done', title: 'All trees vote', say: 'The class with the largest sum of votes wins. How far it lies ahead of the next class is the margin.', eq: ['vote', 'margin'] },
  ],
  math: [
    { id: 'weights', title: 'The weights at the start', tex: t`w_i = \frac{1}{n}, \qquad \sum_{i=1}^{n} w_i = 1`, say: 'A weight says how much a row counts when the next tree is grown.', signs: [['w_i', 'weight of row i'], ['n', 'number of rows']] },
    { id: 'error', title: 'The error of a tree', tex: t`\varepsilon_m = \sum_{i=1}^{n} w_i\, [h_m(x_i) \ne y_i]`, say: 'The share of the weight that lies on wrong rows. When two columns divide the rows equally well, the first of them is asked, at its lowest cut.', signs: [[t`\varepsilon_m`, 'weighted error of tree m'], ['h_m(x_i)', 'class that tree m gives to row i'], ['y_i', 'true class of row i'], [t`[\cdot]`, '1 when the statement holds, else 0']] },
    { id: 'alpha', title: 'The vote of a tree', tex: t`\alpha_m = \nu \left( \ln \frac{1 - \varepsilon_m}{\varepsilon_m} + \ln(K - 1) \right)`, say: 'It is above 0 as long as the tree is right more often than one time in K. For two classes the second logarithm is 0, and this is the formula of 1997.', signs: [[t`\alpha_m`, 'vote of tree m'], ['K', 'number of classes'], [t`\nu`, 'learning rate, 1 in the classic method']] },
    { id: 'weigh', title: 'The new weights', tex: t`w_i \leftarrow \frac{1}{Z}\, w_i\, e^{\alpha_m [h_m(x_i) \ne y_i]}`, say: 'Wrong rows are multiplied by e to the power of the vote. Dividing by Z makes the sum 1 again, which makes the right rows lighter.', signs: [['Z', 'sum of all weights before they are divided']] },
    { id: 'after', title: 'What the old tree is worth now', tex: t`\frac{\varepsilon\, e^{\alpha}}{\varepsilon\, e^{\alpha} + 1 - \varepsilon} = \frac{K - 1}{K} \quad \text{for } \nu = 1`, say: 'Under the new weights the last tree is wrong exactly as often as a guess. Growing it again would be useless.', signs: [[t`(K-1)/K`, 'error of guessing, one half for two classes']] },
    { id: 'vote', title: 'The decision', tex: t`S_k(x) = \sum_{m=1}^{M} \alpha_m\, [h_m(x) = k], \quad \hat y = \arg\max_{k} S_k(x)`, say: 'Count the votes for every class and take the largest sum.', signs: [['S_k(x)', 'sum of the votes for class k'], ['M', 'number of trees'], [t`\hat y`, 'the class that wins']] },
    { id: 'loss', title: 'The loss behind it', tex: t`J = \frac{1}{n} \sum_{i=1}^{n} e^{-\frac{1}{K} Y_i^\top f(x_i)}, \qquad Y_{ik} = \begin{cases} 1 & k = y_i \\ -\frac{1}{K-1} & \text{else} \end{cases}`, say: 'AdaBoost makes this exponential loss small, tree by tree. For a clearly wrong row it grows without limit, and that explains both the strength of the method and its trouble with wrong labels. With three classes or more it can come close to 0 while some rows are still wrong: their true class is then a close second, and the others lie far behind.', signs: [['J', 'exponential loss'], ['f(x)', 'K scores that add up to 0'], ['Y_i', 'the true class of row i, written as K numbers that add up to 0']] },
    { id: 'shares', title: 'Shares of the classes as votes', tex: t`S_k(x) \mathrel{+}= \nu \Big( \ln p_k(x) - \frac{1}{K} \sum_{l=1}^{K} \ln p_l(x) \Big)`, say: 'In this way a leaf does not name one class. It votes with the logarithm of each share, so a pure leaf speaks loudly and a mixed one quietly. Shares of 0 are lifted to half a row.', signs: [['p_k(x)', 'weighted share of class k in the leaf of x']] },
    { id: 'proba', title: 'From votes to probabilities', tex: t`P(y = k \mid x) = \frac{e^{S_k(x)}}{\sum_{l=1}^{K} e^{S_l(x)}}`, say: 'The scores with the lowest exponential loss carry the probabilities in this form. After many rounds they come out too close to 0 and 1.', signs: [['P', 'probability of class k']] },
    { id: 'margin', title: 'The margin', tex: t`\text{margin}_i = \frac{S_{y_i}(x_i) - \max_{k \ne y_i} S_k(x_i)}{\sum_{m} \alpha_m} \in [-1, 1]`, say: 'Above 0 the row is right, near 1 nearly all votes agree. The margins can go on growing after the last training error is gone. In the way with shares, each α below the line is replaced by the greatest distance that the tree puts between two classes.', signs: [[t`\text{margin}_i`, 'how clearly the vote for row i is won']] },
  ],
  derive: [
    { tex: t`f_m(x) = f_{m-1}(x) + \beta\, g(x), \qquad g_k(x) = \begin{cases} 1 & k = h(x) \\ -\frac{1}{K-1} & \text{else} \end{cases}`, say: 'A new tree h is written in the same code as the classes, and it enters with a factor β. All earlier trees stay as they are.' },
    { tex: t`\frac{1}{K} Y_i^\top g(x_i) = \begin{cases} \frac{1}{K-1} & h(x_i) = y_i \\ -\frac{1}{(K-1)^2} & h(x_i) \ne y_i \end{cases}`, say: 'Multiply the two codes and add up. Only two values can come out: one for right, one for wrong.' },
    { tex: t`J(\beta) = \frac{1}{n} \sum_i \underbrace{e^{-\frac{1}{K} Y_i^\top f_{m-1}(x_i)}}_{\propto\, w_i}\; e^{-\frac{\beta}{K} Y_i^\top g(x_i)} \;\propto\; (1 - \varepsilon)\, e^{-\frac{\beta}{K-1}} + \varepsilon\, e^{\frac{\beta}{(K-1)^2}}`, say: 'A power of a sum is a product of powers. So the past of a row enters only as a factor, and that factor is its weight. What is left depends on the tree only through its weighted error ε, and a smaller ε is always better.' },
    { tex: t`\frac{\partial J}{\partial \beta} \;\propto\; -\frac{1 - \varepsilon}{K-1}\, e^{-\frac{\beta}{K-1}} + \frac{\varepsilon}{(K-1)^2}\, e^{\frac{\beta}{(K-1)^2}} = 0`, say: 'The slope by β. Both terms have a positive second derivative, so there is one lowest point.' },
    { tex: t`e^{\beta \frac{K}{(K-1)^2}} = (K-1)\, \frac{1 - \varepsilon}{\varepsilon} \;\Longrightarrow\; \beta = \frac{(K-1)^2}{K} \Big( \ln \frac{1 - \varepsilon}{\varepsilon} + \ln(K-1) \Big) = \frac{(K-1)^2}{K}\, \alpha`, say: 'Bring the powers to one side, where the exponents add up to K / (K − 1)². Then take the logarithm. The factor in front is the same for all trees and changes no vote, so only α is kept.' },
    { tex: t`w_i \to w_i\, e^{-\frac{K-1}{K} \alpha} \;\text{(right)}, \qquad w_i \to w_i\, e^{\frac{1}{K} \alpha} \;\text{(wrong)}`, say: 'Put β into the factor of each row. Divide both by the first one: right rows keep their weight, wrong rows are multiplied by exp(α). That is the rule of the method.' },
    { tex: t`-\frac{\partial J}{\partial f_k(x_i)} = \frac{1}{nK}\, Y_{ik}\, e^{-\frac{1}{K} Y_i^\top f(x_i)} \;\propto\; w_i\, Y_{ik}`, say: 'Minus the slope of the loss by the scores of a row is its class code times its weight. So the weights are the gradient, and AdaBoost is gradient boosting with the exponential loss and the best possible step length.' },
    { tex: t`K = 2: \quad \frac{J(\alpha)}{J(0)} = (1-\varepsilon)\, e^{-\alpha/2} + \varepsilon\, e^{\alpha/2} = 2 \sqrt{\varepsilon (1 - \varepsilon)} \le e^{-2 (\frac12 - \varepsilon)^2}`, say: 'With the best α each round multiplies the loss by this number. It is below 1 unless the tree guesses. A wrong row has a loss of at least 1, so the share of wrong training rows is never above J, and J shrinks by this factor in every round.' },
    { tex: t`\min_f \sum_k P_k\, e^{-\frac{1}{K} Y^{(k)\top} f} \;\Longrightarrow\; f_k = (K-1) \Big( \ln P_k - \frac{1}{K} \sum_l \ln P_l \Big)`, say: 'With endless data the best scores are the logarithms of the true probabilities around their mean. Solved for P this gives the formula for the probabilities, and it is the reason why shares can vote with their logarithms.' },
  ],
  flow: {
    tex: t`\frac{d\varepsilon}{dt} = \varepsilon (1 - \varepsilon), \qquad \frac{d \ln J}{dt} = \varepsilon(t) - \frac{K-1}{K} \;\Longrightarrow\; \varepsilon(t) = \frac{\varepsilon_0\, e^{t}}{\varepsilon_0\, e^{t} + 1 - \varepsilon_0}`,
    say: 'Let the vote t of a new tree grow slowly from 0. The weights move with it, and the share of the weight that lies on its wrong rows follows the logistic equation, the same that describes growth up to a limit. As long as this share is below that of a guess the loss falls. Exactly where the curve meets the line of guessing the loss is lowest, and the time it takes to get there is the vote α. Gradient flow along this one tree takes the same road, only slower and slower the nearer it comes to that line. Because the end of the road can be worked out, AdaBoost goes there in one jump, where gradient boosting takes a short Euler step. A learning rate below 1 stops before the line is reached. Then a new tree starts from its own error, and the next curve begins.',
    signs: [['t', 'vote of the new tree so far'], [t`\varepsilon(t)`, 'share of the weight on its wrong rows'], [t`\varepsilon_0`, 'its error when it was grown']],
    view: 'flow',
  },
  ways: {
    votes: { say: 'Each tree names one class, and its vote is the same everywhere. This is SAMME, which for two classes is the AdaBoost of 1997.', good: 'Few numbers to keep, and easy to follow: one question and one vote per tree.', bad: 'A tree can be sure on one side and unsure on the other, but it has only one voice for both.' },
    shares: { say: 'Every leaf votes for all classes with the logarithms of its weighted shares. The paper calls it SAMME.R.', good: 'On the spirals 60 stumps were right on 96.4 % of new rows, against 94.4 % with whole votes, as a mean of 100 splits.', bad: 'Pure leaves make it very sure very early, and with three classes it can then get stuck. On the penguins one split in five ended with a whole species under a wrong name. So the mean was 91.6 %, against 96.5 % with whole votes.' },
    draw: { say: 'The weights serve as chances: a sample as large as the table is drawn with them, and a plain tree is grown on it. If it does not beat guessing, the sample is drawn again, ten times at most.', good: 'Works with any model, also with one that cannot take weights. On the penguins it was as good as whole votes: 97.0 % right.', bad: 'The draw adds noise. On the spirals it was right on 92.9 %, the least of the three ways.' },
  },
  cost: { train: t`O(M\, n d\, D)`, predict: 'O(M D)', memory: 'O(nd)', say: 'M trees, each of which looks at n rows in d columns on every one of its D levels. The columns are sorted once at the beginning. With stumps a new row needs only M comparisons.' },
  good: [
    'Turns voters that are hardly better than a guess into a good model. On the set Two rings one question gets 31 % of the training rows wrong, sixty get none wrong.',
    'Nearly nothing to set. The number of trees and their depth are enough.',
    'More trees seldom hurt when the labels are clean. On the spirals ten stumps were right on 77.2 % of new rows, 60 on 94.4 % and 300 on 96.5 %.',
    'The heaviest rows at the end are worth a look: they are the hard ones, or the ones with a wrong label.',
  ],
  bad: [
    'Wrong labels draw more and more weight. With one label in twenty on the moons turned round, these 5 % of the rows carried 37 % of all weight after 60 trees, as a mean of 100 tries.',
    'Its probabilities are far too sure. On the penguins the log loss was 0.34 with 96.5 % right, gradient boosting had 0.11 with 97.1 %.',
    'Stumps add up effects of single columns. On the set Four corners, where only two columns together say something, they were right on 51 % of new rows.',
    'It is made for classes. Numbers need another variant.',
  ],
  mistakes: [
    'Using stumps where columns matter only together. Trees with two questions in a row were right on 99.5 % in the set Four corners.',
    'Using trees that are too strong. A tree without any error gets an endless vote, and the method stops after it. On the moons 60 trees of depth 3 learned 99.9 % of the wrong labels by heart, 60 stumps 7 %.',
    'Leaving out ln(K − 1) with more than two classes. Then a tree that is right in 45 % of the cases counts against itself, although a guess among three is right in only 33 %.',
    'Reading the training error as the end of the learning. The margins still grow when it has reached 0.',
    'Taking the sums of votes as probabilities without checking them on other rows.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.normal(size=(300, 2))
y = np.digitize((X ** 2).sum(axis=1), [0.9, 2.2])      # three rings: classes 0, 1, 2
n, K = len(y), 3

def stump(X, y, w):
    """The question "column j <= t?" whose two halves are purest, counted in weight."""
    best = (np.inf,)
    for j in range(X.shape[1]):
        order = np.argsort(X[:, j], kind='stable')
        x, W = X[order, j], np.eye(K)[y[order]] * w[order, None]
        left = W.cumsum(axis=0)[:-1]
        right = W.sum(axis=0) - left
        L, R = left.sum(axis=1), right.sum(axis=1)
        gini = L - (left ** 2).sum(axis=1) / L + R - (right ** 2).sum(axis=1) / R
        gini[x[1:] == x[:-1]] = np.inf                  # no cut between equal values
        i = gini.argmin()
        if gini[i] < best[0] - 1e-12:
            best = (gini[i], j, (x[i] + x[i + 1]) / 2, left[i].argmax(), right[i].argmax())
    return best[1:]

w = np.full(n, 1 / n)                                   # every row counts the same at first
score = np.zeros((n, K))
for m in range(60):
    j, t, a, b = stump(X, y, w)
    said = np.where(X[:, j] <= t, a, b)
    wrong = said != y
    error = w[wrong].sum() / w.sum()
    if error >= 1 - 1 / K:                              # no better than guessing
        break
    alpha = np.log((1 - error) / error) + np.log(K - 1)
    score[np.arange(n), said] += alpha                  # the vote of this tree
    w = w * np.exp(alpha * wrong)                       # wrong rows count more in the next round
    w /= w.sum()

answer = score.argmax(axis=1)
print('right:', (answer == y).mean())`,
    library: `import numpy as np
from sklearn.ensemble import AdaBoostClassifier
from sklearn.tree import DecisionTreeClassifier

rng = np.random.default_rng(0)
X = rng.normal(size=(300, 2))
y = np.digitize((X ** 2).sum(axis=1), [0.9, 2.2])

model = AdaBoostClassifier(DecisionTreeClassifier(max_depth=1), n_estimators=60, learning_rate=1.0, random_state=0)
model.fit(X, y)

answer = model.predict(X)
print('right:', model.score(X, y))`,
    way: 'votes',
    params: { rounds: 60, depth: 1, rate: 1, hold: 0, best: false },
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['circles', 'moons', 'spirals', 'penguins', 'xor', 'breast-cancer', 'moons-large'], set: 'circles', way: 'votes', views: ['plane:weights', 'plane', 'series', 'tree', 'flow', 'series:margin', 'values'], params: {} },
  large: { server: 'moons-large', gpu: null },
  related: ['gradient-boosting', 'second-order-boosting', 'decision-tree', 'random-forest', 'logistic-regression'],
  sources: [
    { title: 'J. Zhu, H. Zou, S. Rosset, T. Hastie: Multi-class AdaBoost (2009)', url: 'https://hastie.su.domains/Papers/samme.pdf' },
    { title: 'R. Schapire, Y. Freund, P. Bartlett, W. Lee: Boosting the margin (1998)', url: 'https://cseweb.ucsd.edu/~yfreund/papers/BoostingtheMargin.pdf' },
    { title: 'R. Schapire: Explaining AdaBoost', url: 'https://www.schapire.net/papers/explaining-adaboost.pdf' },
    { title: 'Y. Freund, R. Schapire: A decision-theoretic generalization of on-line learning and an application to boosting (1997)', url: 'https://doi.org/10.1006/jcss.1997.1504' },
    { title: 'scikit-learn: AdaBoost', url: 'https://scikit-learn.org/stable/modules/ensemble.html#adaboost' },
  ],
};
