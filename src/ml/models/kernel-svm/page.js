const t = String.raw;

export default {
  slug: 'kernel-svm',
  title: 'Support vector machine with kernels',
  also: ['Kernel SVM', 'SVC', 'RBF SVM', 'Support vector machine'],
  family: 'neighbours',
  level: 3,
  about: 'Finds the widest free strip between two classes, also along a border that bends.',
  idea: [
    'Some classes cannot be separated by a straight line: a ring around a disc, two moons that reach into each other. This model compares a new row with known ones and asks to which side the similar ones belong.',
    'How alike two rows are is said by a function, the kernel. Some training rows get a weight, and a new row is judged by the weighted sum of its likeness to them. The border bends wherever these rows make it bend.',
    'Behind this stands the same rule as in the straight case: as much free room as possible on both sides. Only rows near the border get a weight. They are the support vectors, all others can be thrown away after the training.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Every row has the weight 0. The kernel is fixed, and the picture shows how alike some of the rows are.', eq: ['rbf', 'poly', 'tanh', 'product', 'dual'] },
    { id: 'pick', title: 'Choose two rows', say: 'Two weights move at a time, because one alone would break the balance between the classes. One row that should push more and one that should push less are chosen.', eq: ['second', 'pick'] },
    { id: 'clip', title: 'Step and box', say: 'Along the line that keeps the balance, the gain is a parabola with one top. If the top lies outside the box from 0 to C, the step ends at its edge.', eq: ['clip'] },
    { id: 'check', title: 'Check every row', say: 'The run ends when no pair is off any more. Then the conditions of the best answer are checked row by row: weight 0 needs a margin of 1 or more, a weight of C one of 1 or less, and anything between exactly 1.', eq: ['kkt'] },
    { id: 'sure', title: 'Ready to judge', say: 'Only the support vectors are kept. With more than two classes there is a border for each pair of them, and they vote. One number fitted on held-back thirds of the rows turns distances into probabilities.', eq: ['sure', 'vote'] },
  ],
  math: [
    { id: 'model', title: 'How a row is judged', tex: t`f(x) = \sum_{i:\, \alpha_i > 0} \alpha_i s_i\, K(x_i, x) + b, \qquad \text{class} = \operatorname{sign} f(x)`, say: 'Each support vector votes for its side, louder the more x is like it.', signs: [['f(x)', 'distance to the border in units of the margin'], [t`\alpha_i`, 'weight of row i, from 0 to C'], ['s_i', 'side of row i: 1 or -1'], ['K(x_i, x)', 'the kernel: how alike the two rows are'], ['b', 'fixed number']] },
    { id: 'dual', title: 'What is made large', tex: t`W(\alpha) = \sum_{i=1}^{n} \alpha_i - \tfrac12 \sum_{i=1}^{n} \sum_{j=1}^{n} \alpha_i \alpha_j s_i s_j K_{ij}, \qquad 0 \le \alpha_i \le C, \quad \sum_{i=1}^{n} \alpha_i s_i = 0`, say: 'Every row wants a large weight. The double sum holds it back when rows of the same class that are alike all have one. The last condition is the balance: both sides carry the same total weight.', signs: [['W', 'the dual, its greatest value is the lowest price'], ['K_{ij}', 'kernel between row i and row j'], ['C', 'the greatest weight a row may have'], ['n', 'number of rows']] },
    { id: 'rbf', title: 'Bell kernel', tex: t`K(x, z) = \exp\!\big( -\gamma\, \lVert x - z \rVert^2 \big)`, say: 'It is 1 for equal rows and falls to 0 with their distance. The setting 1 for gamma means: 1 divided by the number of columns times the variance of all values.', signs: [[t`\gamma`, 'how quickly the likeness ends']] },
    { id: 'poly', title: 'Polynomial kernel', tex: t`K(x, z) = \big( \gamma\, x^\top z + r \big)^p`, say: 'The same as a plain product after new columns were added to the table: all products of up to p columns. With r = 0 only the products of exactly p columns are there.', signs: [[t`\gamma`, 'scale of the product'], ['r', 'the added number'], ['p', 'the degree']] },
    { id: 'tanh', title: 'Sigmoid kernel', tex: t`K(x, z) = \tanh\!\big( \gamma\, x^\top z + r \big)`, say: 'Taken from neural networks. It is in general not the product of two vectors, so W can have several tops.', signs: [[t`\gamma`, 'scale of the product'], ['r', 'the added number, best at 0 or below']] },
    { id: 'product', title: 'Linear kernel', tex: t`K(x, z) = x^\top z = \sum_{j=1}^{d} x_j z_j`, say: 'The plain product. The border is straight.', signs: [['d', 'number of columns']] },
    { id: 'pick', title: 'The pair that is off most', tex: t`F_t = s_t - \sum_{q} \alpha_q s_q K_{qt}, \qquad F_i = \max_{t \in \text{up}} F_t, \quad F_j = \min_{t \in \text{down}} F_t`, say: 'F is what is missing to the side s at each row, before b is added. The rows i and j are those where F is greatest and smallest. “Up” are the rows whose weight can move so that f grows, “down” those where it can make f smaller.', signs: [['F_i', 'what is missing at the first row'], ['F_j', 'what is missing at the second row'], [t`\text{up}`, 's = 1 with α below C, or s = -1 with α above 0'], [t`\text{down}`, 's = 1 with α above 0, or s = -1 with α below C']] },
    { id: 'second', title: 'The partner with the greatest gain', tex: t`j = \arg\max_{t \in \text{down},\; F_t < F_i} \frac{(F_i - F_t)^2}{K_{ii} + K_{tt} - 2 K_{it}}`, say: 'The first row is the one of the formula before. The second is the one with which W would grow most, if there were no box.', signs: [['i', 'number of the first row'], ['j', 'number of the second row']] },
    { id: 'clip', title: 'The step and the box', tex: t`\delta = \min\!\Big( \frac{F_i - F_j}{\eta},\; \text{room}_i,\; \text{room}_j \Big), \qquad \eta = K_{ii} + K_{jj} - 2 K_{ij}, \qquad \alpha_i \mathrel{+}= s_i \delta, \quad \alpha_j \mathrel{-}= s_j \delta`, say: 'The first value leads to the top of the parabola. Room is how far each weight can go until it reaches 0 or C.', signs: [['F_i - F_j', 'how far the pair is off'], [t`\eta`, 'squared distance of the two rows in the space of the kernel'], [t`\delta`, 'the step that is taken']] },
    { id: 'kkt', title: 'The conditions at the end', tex: t`\alpha_i = 0 \Rightarrow s_i f(x_i) \ge 1, \qquad 0 < \alpha_i < C \Rightarrow s_i f(x_i) = 1, \qquad \alpha_i = C \Rightarrow s_i f(x_i) \le 1, \qquad b = \operatorname{mean}_{0 < \alpha_i < C} F_i`, say: 'In the picture Weight and margin they are a staircase, and every row has to end on it. If no row lies strictly between 0 and C, b is the middle of the range that the conditions leave.', signs: [['b', 'fixed number of this border'], ['C', 'edge of the box'], ['s_i f(x_i)', 'margin of row i']] },
    { id: 'vote', title: 'More than two classes', tex: t`\text{class}(x) = \arg\max_c \Big( \#\{ \text{pairs won by } c \} + \frac{S_c}{3 (|S_c| + 1)} \Big), \qquad \tfrac{k (k - 1)}{2} \text{ pairs}`, say: 'One border for each pair of classes, made from the rows of these two only. The small second part decides when votes are equal. In scikit-learn that is break_ties=True.', signs: [['k', 'number of classes'], ['S_c', 'sum of the distances in favour of class c']] },
    { id: 'sure', title: 'From distance to probability', tex: t`p(x) = \frac{1}{1 + e^{-a f(x)}}`, say: 'For this the rows are cut into thirds, and each third is measured by borders made from the other two. With more classes the same a turns the votes into shares.', signs: [['a', 'how quickly the machine becomes sure']] },
  ],
  derive: [
    { tex: t`\min_{w, b, \xi}\; \tfrac12 \lVert w \rVert^2 + C \sum_i \xi_i \quad \text{with} \quad s_i \big( w^\top \varphi(x_i) + b \big) \ge 1 - \xi_i, \;\; \xi_i \ge 0`, say: 'The widest strip with a price on every row that misses it, as on the page of the linear machine. New is φ: it carries each row into a space with more columns, where a straight border can do what a bent one does here. And b costs nothing.' },
    { tex: t`L = \tfrac12 \lVert w \rVert^2 + C \sum_i \xi_i + \sum_i \alpha_i \big( 1 - \xi_i - s_i (w^\top \varphi(x_i) + b) \big) - \sum_i \mu_i \xi_i, \qquad \alpha_i, \mu_i \ge 0`, say: 'Lagrange: one multiplier for each condition. Where the conditions hold, L is at most the price, whatever α and μ are.' },
    { tex: t`\frac{\partial L}{\partial w} = w - \sum_i \alpha_i s_i \varphi(x_i) = 0, \qquad \frac{\partial L}{\partial b} = -\sum_i \alpha_i s_i = 0, \qquad \frac{\partial L}{\partial \xi_i} = C - \alpha_i - \mu_i = 0`, say: 'The lowest point of L in w, b and ξ. The middle one is the balance. It is there because b is free. If the sum were not 0, L could be made as small as one likes by moving b.' },
    { tex: t`W(\alpha) = \sum_i \alpha_i - \tfrac12 \sum_i \sum_j \alpha_i \alpha_j s_i s_j\, \varphi(x_i)^\top \varphi(x_j), \qquad 0 \le \alpha_i \le C, \;\; \sum_i \alpha_i s_i = 0`, say: 'Put the three results into L. Everything with ξ, μ and b cancels. Since μ = C - α may not be negative, α is at most C.' },
    { tex: t`\varphi(x)^\top \varphi(z) = K(x, z), \qquad f(x) = w^\top \varphi(x) + b = \sum_i \alpha_i s_i K(x_i, x) + b`, say: 'The rows occur only in products of two. So φ is never needed, only the number K. For the bell kernel the space has infinitely many columns, and still each product costs no more than a distance.' },
    { tex: t`\max_\alpha W(\alpha) = \min_{w, b, \xi} \Big( \tfrac12 \lVert w \rVert^2 + C \sum_i \xi_i \Big)`, say: 'The problem is convex and some point fulfils all conditions with room to spare (w = 0, b = 0, every ξ = 2). Then the dual reaches the price, with no gap left. This needs K to be a true product, which tanh in general is not.' },
    { tex: t`\alpha_i \big( 1 - \xi_i - s_i f(x_i) \big) = 0, \qquad (C - \alpha_i)\, \xi_i = 0`, say: 'Without a gap every added term of L is 0. From this the three conditions follow: α below C means ξ = 0 and so a margin of at least 1, and α above 0 means the margin is exactly 1 - ξ.' },
    { tex: t`\alpha_i \to \alpha_i + s_i \delta, \quad \alpha_j \to \alpha_j - s_j \delta: \qquad \sum_t \alpha_t s_t \to \sum_t \alpha_t s_t + s_i^2 \delta - s_j^2 \delta = \sum_t \alpha_t s_t`, say: 'One weight alone cannot change without breaking the balance. Two can, along this line. That is the smallest possible problem, and it can be solved by a formula.' },
    { tex: t`\frac{\partial W}{\partial \alpha_i} = 1 - s_i \sum_q \alpha_q s_q K_{qi} = s_i F_i, \qquad F_i = s_i - \sum_q \alpha_q s_q K_{qi}`, say: 'The slope of W in each weight. The last step uses that s times s is 1.' },
    { tex: t`W(\delta) = W(0) + (F_i - F_j)\, \delta - \tfrac12 \eta\, \delta^2, \qquad \eta = K_{ii} + K_{jj} - 2 K_{ij} = \lVert \varphi(x_i) - \varphi(x_j) \rVert^2`, say: 'W along the line. Its slope at the start is the slope of both weights together, and the bend is a squared distance, so it is not negative.' },
    { tex: t`\frac{dW}{d\delta} = 0 \;\Longrightarrow\; \delta = \frac{F_i - F_j}{\eta}, \qquad W(\delta) - W(0) = \frac{(F_i - F_j)^2}{2 \eta}`, say: 'The top of the parabola and the gain there. If the box ends earlier, its edge is the best point, because W still grows until there. The gain is what the choice of the partner looks at.' },
    { tex: t`s_i f(x_i) = 1 - s_i (F_i - b) \;\Longrightarrow\; \Big( \text{all conditions hold} \;\Longleftrightarrow\; \max_{t \in \text{up}} F_t \;\le\; b \;\le\; \min_{t \in \text{down}} F_t \Big)`, say: 'Write the margin with F. A row in “up” then needs F at most b, a row in “down” at least b. So some b fits exactly when no pair is off, and the distance of the two ends tells when to stop.' },
  ],
  flow: {
    tex: t`\frac{d\delta}{dt} = \tfrac12 \big( (F_i - F_j) - \eta\, \delta \big) \;\Longrightarrow\; \delta(t) = \frac{F_i - F_j}{\eta} \big( 1 - e^{-\eta t / 2} \big), \qquad \frac{d\alpha}{dt} = \Pi_{T(\alpha)} \big( \mathbf 1 - Q \alpha \big)`,
    say: 'Left: two weights that flow uphill on W while all others rest. The arrows in the picture show it. They all run along the line that keeps the balance. Without the box the solution comes close to its goal like an exponential and never quite arrives. Sequential minimal optimisation does not follow this way step by step. It jumps to the end of it, or to the point where it hits the box. Right: the same for all weights at once. The slope of W is cut down to the directions T(α) that stay inside the box and keep the balance. Because these directions change suddenly at an edge, the right side jumps there, and this is a projected differential equation, not a smooth one. It rests exactly where the conditions of Karush, Kuhn and Tucker hold. The page of the linear machine shows the other side: there the weights w go down on the price, and the kinks of the hinge make a differential inclusion. Here the weights α go up on W.',
    signs: [['t', 'time of the flow'], [t`\delta`, 'how far the two weights have moved along their line'], [t`\eta`, 'how strongly W bends along it'], ['Q', 'the kernel between all pairs of rows, each entry times the two sides of its rows'], [t`\Pi_{T(\alpha)}`, 'the nearest direction that is allowed at this point'], [t`\mathbf 1`, 'a list of ones']],
    view: 'flow',
  },
  ways: {
    second: { say: 'The first row is the one that is off most. Its partner is the one with which W grows most, which also counts how far apart the two rows are.', good: 'Fewest steps: 54 on Two moons, 152 on Breast cancer.', bad: 'Every step looks at all rows once more to find the partner.' },
    first: { say: 'The two rows that break the conditions most in opposite directions.', good: 'The choice is one look at F, so a step costs less. On 8,000 made rows with much noise 7,217 steps took 2.6 seconds, the 5,584 of the second order 2.8.', bad: 'It does not ask how far the step will lead, so it misses pairs that would bring more: 835 steps on Two spirals against 270.' },
    random: { say: 'Any row that is off, and any partner that fits to it.', good: 'Shows that the order does not matter for the answer: the same 48 of 240 support vectors on Two moons.', bad: 'It takes 1,483 steps there, and 3,481 on Breast cancer.' },
  },
  cost: { train: t`O(n^2 d)\text{ to }O(n^3 d)`, predict: t`O(m\, d)`, memory: t`O(n^2)`, say: 'The kernel between all pairs of rows is needed again and again. Here up to 80 MB of it are kept and the rest is worked out anew. 20,000 rows with 20 columns took about 14 seconds on a desktop processor. A new row is compared with all m support vectors.' },
  good: [
    'Borders that bend, without saying in advance how. On Circles it gets 100 % of new rows right, a straight border 59 %.',
    'Small and middle-sized tables with many columns: 98 % on Digits with 64 columns.',
    'With the bell, the line and polynomials with r of 0 or more there is one lowest price, and every way of choosing the pairs leads to it.',
    'Any measure of likeness that is a true product will do, also between texts or graphs.',
  ],
  bad: [
    'Hundreds of thousands of rows. For its own solver scikit-learn says that the time grows between the square and the cube of their number.',
    'Gamma and C have to be tried out together, and each pair of values is a new training.',
    'Nobody can read the border from the weights. They belong to rows, not to columns.',
    'Much noise: every row inside the strip stays a support vector, so the model grows with the table.',
  ],
  mistakes: [
    'Gamma too large. On Wine the setting 10 makes all 142 rows support vectors. It gets 100 % of them right and 75 % of new ones. With the setting 1 it is 98 %.',
    'Gamma too small. The bell is then so wide that the border is nearly straight: 66 % on Two spirals with 0.01, the same as a line, and 100 % with 10.',
    'Columns on different scales. On Wine without scaling 67 % of new rows are right, with it 98 %. One column with large numbers then decides every distance.',
    'Trusting the sigmoid kernel blindly. On Circles with r = 1 it gets about 1 % of new rows right. With r = -1 nearly all are right, but two ways of choosing pairs can stop at two different borders, and both fulfil all conditions.',
    'Choosing C and gamma by the rows of the training. They nearly always like the largest values best.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(3)
X = rng.normal(size=(160, 2)) * [1.0, 4.0]
y = ((X[:, 0] ** 2 + (X[:, 1] / 4) ** 2 + 0.3 * rng.normal(size=160)) > 1.2).astype(int)

C = 2.0
Z = (X - X.mean(axis=0)) / X.std(axis=0)
gamma = 1 / (Z.shape[1] * Z.var())
K = np.exp(-gamma * ((Z[:, None] - Z[None]) ** 2).sum(axis=2))
s = np.where(y == 1, 1.0, -1.0)
alpha, F = np.zeros(len(Z)), s.copy()
for step in range(100000):
    up = np.where(s > 0, alpha < C, alpha > 0)
    down = np.where(s > 0, alpha > 0, alpha < C)
    i = np.argmax(np.where(up, F, -np.inf))
    if F[i] - F[down].min() < 1e-9:
        break
    bend = np.maximum(K[i, i] + np.diag(K) - 2 * K[i], 1e-12)
    gain = np.where(down & (F < F[i]), (F[i] - F) ** 2 / bend, -np.inf)
    j = np.argmax(gain)
    room_i = C - alpha[i] if s[i] > 0 else alpha[i]
    room_j = alpha[j] if s[j] > 0 else C - alpha[j]
    delta = min((F[i] - F[j]) / bend[j], room_i, room_j)
    alpha[i] = np.clip(alpha[i] + s[i] * delta, 0, C)
    alpha[j] = np.clip(alpha[j] - s[j] * delta, 0, C)
    F -= delta * (K[i] - K[j])
free = (alpha > 0) & (alpha < C)
b = F[free].mean()
print(step, 'steps, b =', b.round(6), 'right:', np.mean((s * (s - F + b)) > 0))

answer = (alpha * s)[alpha > 0]            # weight times side of each support vector, in the order of the rows`,
    library: `import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

rng = np.random.default_rng(3)
X = rng.normal(size=(160, 2)) * [1.0, 4.0]
y = ((X[:, 0] ** 2 + (X[:, 1] / 4) ** 2 + 0.3 * rng.normal(size=160)) > 1.2).astype(int)

Z = StandardScaler().fit_transform(X)
model = SVC(kernel='rbf', C=2.0, gamma='scale', tol=1e-9).fit(Z, y)
print('b =', model.intercept_.round(6), 'right:', model.score(Z, y))

rows = np.argsort(model.support_)          # scikit-learn lists the support vectors class by class
answer = model.dual_coef_[0][rows]`,
    way: 'second',
    params: { C: 2, tol: 1e-9 },
    same: 'exact',
    near: 1e-6,
    gives: 'pairs.0.coef',
  },
  stage: { sets: ['moons', 'circles', 'spirals', 'xor', 'penguins', 'breast-cancer'], set: 'moons', way: 'second', show: [0, 1], views: ['plane', 'plane:box', 'plane:kkt', 'flow', 'matrix', 'values'], params: {}, names: { values: { loss: 'Price', floor: 'Dual', support: 'Support vectors', off: 'Worst pair, off' } } },
  large: { server: 'moons-large' },
  related: ['linear-svm', 'kernel-ridge', 'gaussian-process', 'k-nearest-neighbours', 'kernel-pca'],
  sources: [
    { title: 'C. Cortes, V. Vapnik: Support-vector networks (1995)', url: 'https://doi.org/10.1007/BF00994018' },
    { title: 'C.-C. Chang, C.-J. Lin: LIBSVM, a library for support vector machines (2011)', url: 'https://www.csie.ntu.edu.tw/~cjlin/papers/libsvm.pdf' },
    { title: 'R.-E. Fan, P.-H. Chen, C.-J. Lin: Working set selection using second order information (2005)', url: 'https://www.jmlr.org/papers/v6/fan05a.html' },
    { title: 'H.-T. Lin, C.-J. Lin: A study on sigmoid kernels for SVM and the training of non-PSD kernels by SMO-type methods (2003)', url: 'https://www.csie.ntu.edu.tw/~cjlin/papers/tanh.pdf' },
    { title: 'scikit-learn: Support vector machines', url: 'https://scikit-learn.org/stable/modules/svm.html' },
  ],
};
