const t = String.raw;

export default {
  slug: 'linear-svm',
  title: 'Linear support vector machine',
  also: ['Linear SVM', 'Maximum margin classifier', 'Support vector classifier'],
  family: 'neighbours',
  level: 2,
  about: 'Draws the straight border that keeps the widest free strip between two classes.',
  idea: [
    'You have rows of two kinds and want a straight border between them. Often many borders would do. A support vector machine takes the one with the most room on both sides, because a new row that differs a little from the known ones should still fall on the right side.',
    'This free strip is called the margin. Real classes overlap, so some rows may lie inside the strip or on the wrong side, but each of them costs something. The setting C says how much.',
    'Most rows lie far outside and have no say at all. Only those on the edge of the strip, inside it or on the wrong side hold the border. They are the support vectors, and they are lit in the picture.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All weights are 0. So every row has the margin 0, lies inside the strip, and costs C.', eq: ['objective'] },
    { id: 'measure', title: 'Measure the margin', say: 'How far is a row on its own side of the border? Below 1 it lies inside the strip or is wrong, and wants to move the border. The dual and Pegasos ask one row or a few, the subgradient asks all.', eq: ['hinge', 'slope'] },
    { id: 'clip', title: 'Best weight for one row', say: 'In the dual each row has a weight α. The best one while all others rest has a formula. It is then cut to the range from 0 to C.', eq: ['clip'], ways: ['dual'] },
    { id: 'round', title: 'Row after row', say: 'The same for all rows in random order. The price comes down from above, the floor comes up from below.', eq: ['gap'], ways: ['dual'] },
    { id: 'free', title: 'Extra turns', say: 'Rows whose α ends strictly between 0 and C stand exactly on the edge of the strip. They are few and decide where it lies, so after each round they alone get more turns.', eq: ['clip', 'gap'], ways: ['dual'] },
    { id: 'step', title: 'Move the border', say: 'The weights shrink a little, which widens the strip, and the rows inside push it back. Steps get shorter as the run goes on.', eq: ['pegasos', 'mean', 'step'], ways: ['pegasos', 'subgradient'] },
    { id: 'check', title: 'Check against the floor', say: 'No weights at all can cost less than the value of the dual. The distance between price and floor therefore says how good the answer is at worst.', eq: ['gap', 'width', 'objective'] },
    { id: 'sure', title: 'Distance to probability', say: 'The machine gives a distance, not a probability. One number a turns distances into probabilities. It is fitted to rows that the border has not seen, or to the rows of the training when there are more than 50 of them for each weight.', eq: ['sure'] },
  ],
  math: [
    { id: 'objective', title: 'What is made small', tex: t`J(w, b) = \tfrac12 \big( \lVert w \rVert^2 + b^2 \big) + C \sum_{i=1}^{n} \max\!\big( 0,\; 1 - s_i (w^\top x_i + b) \big)`, say: 'The first part wants a wide strip, the second part wants the rows outside of it. The fixed number b is counted among the weights here, as LIBLINEAR does it.', signs: [['J', 'the price that is made small'], ['w', 'weights of the columns'], ['b', 'fixed number, it moves the border'], ['C', 'price of a row inside the margin'], ['s_i', 'side of row i: 1 or -1'], ['x_i', 'the columns of row i'], ['n', 'number of rows']] },
    { id: 'hinge', title: 'The margin of a row and its cost', tex: t`m_i = s_i (w^\top x_i + b), \qquad h_i = \max(0,\; 1 - m_i)`, say: 'From 1 upwards a row costs nothing. Below 1 the cost rises in a straight line, like an opening hinge. Below 0 the row is on the wrong side. Some programs square this cost, LinearSVC of scikit-learn for example unless it is told not to. That is another model, without a kink. This page takes the plain one.', signs: [['m_i', 'margin of row i'], ['h_i', 'its hinge loss']] },
    { id: 'width', title: 'The width of the strip', tex: t`\text{width} = \frac{2}{\lVert w \rVert}, \qquad \text{distance of } x = \frac{|w^\top x + b|}{\lVert w \rVert}`, say: 'The strip lies between the lines f = 1 and f = -1. Small weights mean a wide strip. When the columns are brought to one scale, lengths are those of the scaled columns.', signs: [[t`\lVert w \rVert`, 'length of the list of weights']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`\frac{\partial J}{\partial w_j} = w_j - C \!\!\sum_{i:\, m_i < 1}\!\! s_i x_{ij}, \qquad \frac{\partial J}{\partial b} = b - C \!\!\sum_{i:\, m_i < 1}\!\! s_i`, say: 'Only rows with a margin below 1 appear in the sum. Where a margin is exactly 1 the price has a kink and no single slope. Then any value between “the row pushes” and “it does not” is allowed, and this one takes “it does not”. Such a choice is called a subgradient.', signs: [[t`\partial J / \partial w_j`, 'slope of the price for weight j'], [t`\partial J / \partial b`, 'the same for the fixed number'], ['x_{ij}', 'value of column j in row i']] },
    { id: 'step', title: 'A step with all rows', tex: t`w_j \leftarrow w_j - \eta\, \lambda\, \frac{\partial J}{\partial w_j}, \qquad \lambda = \frac{1}{nC}, \qquad \eta = \frac{\eta_0}{1 + \lambda \eta_0 r}`, say: 'In λJ the sum over the rows becomes a mean, so the length of a step does not depend on how many rows there are. In round r the step is shorter than before.', signs: [[t`\eta`, 'step length in this round'], [t`\eta_0`, 'the first step length'], [t`\lambda`, 'one divided by n times C'], ['r', 'number of the round'], ['w_j', 'weight of column j']] },
    { id: 'pegasos', title: 'A Pegasos step', tex: t`\theta \leftarrow \Big( 1 - \frac1t \Big)\, \theta + \frac{nC}{t\, |B|} \!\!\sum_{i \in B,\; m_i < 1}\!\! s_i \binom{x_i}{1}, \qquad \lVert \theta \rVert \le \sqrt{nC}`, say: 'The step has the length 1/(λt), so there is no rate to choose. Afterwards weights that are longer than the best ones can be are cut back to that length.', signs: [[t`\theta`, 'all weights and b in one list'], ['t', 'number of the step'], ['B', 'the rows drawn for this step'], ['n', 'number of rows']] },
    { id: 'mean', title: 'The mean of the steps', tex: t`\bar\theta \leftarrow \bar\theta + \rho\, (\theta - \bar\theta), \qquad \rho = \frac{2}{t + 1}`, say: 'Single steps shake, because each sees only a few rows. In this mean step t counts t times as much as the first one.', signs: [[t`\bar\theta`, 'the mean, it is the answer'], [t`\rho`, 'how much the newest step counts']] },
    { id: 'clip', title: 'The best weight for one row', tex: t`\alpha_i \leftarrow \min\!\Big( C,\; \max\!\Big( 0,\; \alpha_i - \frac{m_i - 1}{\lVert x_i \rVert^2 + 1} \Big) \Big), \qquad \theta = \sum_{i} \alpha_i s_i \binom{x_i}{1}`, say: 'A row with too little margin gets a greater weight, one with more than enough a smaller one. The weights of the columns are always the sum of the rows, each with its α and its side.', signs: [[t`\alpha_i`, 'weight of row i in the dual'], ['m_i', 'margin of row i'], ['C', 'the greatest weight a row may have']] },
    { id: 'gap', title: 'Price and floor', tex: t`J(\theta) \;\ge\; J(\theta^*) \;\ge\; D(\alpha) = \sum_{i} \alpha_i - \tfrac12 \Big\lVert \sum_{i} \alpha_i s_i \binom{x_i}{1} \Big\rVert^2`, say: 'This holds for any weights θ and any α between 0 and C. When both ends meet, the answer is proven to be the best.', signs: [['J', 'price of the weights as they are'], ['D', 'value of the dual, the floor'], [t`\theta^*`, 'the best weights']] },
    { id: 'many', title: 'More than two classes', tex: t`\text{class}(x) = \arg\max_{c}\; (w_c^\top x + b_c)`, say: 'One border for each class separates it from all others together. The class whose border is furthest behind the row wins.', signs: [['w_c, b_c', 'weights of the border of class c']] },
    { id: 'sure', title: 'From distance to probability', tex: t`p(x) = \frac{1}{1 + e^{-a f(x)}}, \qquad p_c(x) = \frac{e^{a f_c(x)}}{\sum_g e^{a f_g(x)}}`, say: 'The left form is for two classes, the right one for more. Because there is only one a, the most probable class is always the one that the border names.', signs: [['a', 'how quickly the machine becomes sure'], ['f(x)', t`the value w·x + b, 0 on the border`]] },
  ],
  derive: [
    { tex: t`\text{distance}(x) = \frac{|w^\top x + b|}{\lVert w \rVert}`, say: 'Walk from x straight towards the border, along w. A walk of length r changes w·x + b by r times the length of w, and on the border this value is 0.' },
    { tex: t`\min_i s_i (w^\top x_i + b) = 1 \;\Longrightarrow\; \text{width} = \frac{2}{\lVert w \rVert}`, say: 'Multiplying w and b by the same positive number does not move the border. So this number can be chosen freely, and it is chosen such that the nearest rows get the value 1. The strip reaches 1 divided by the length of w to each side.' },
    { tex: t`\min_{w, b}\; \tfrac12 \lVert w \rVert^2 \quad \text{with} \quad s_i (w^\top x_i + b) \ge 1`, say: 'The widest strip has the shortest w. Half the square has its lowest point at the same place and a simpler derivative. If the classes overlap, no w fulfils all conditions.' },
    { tex: t`\min_{w, b, \xi}\; \tfrac12 \lVert w \rVert^2 + C \sum_i \xi_i \quad \text{with} \quad s_i (w^\top x_i + b) \ge 1 - \xi_i, \;\; \xi_i \ge 0`, say: 'So each row may miss its margin by ξ and pays C for each unit of it.' },
    { tex: t`\xi_i = \max(0,\, 1 - m_i) \;\Longrightarrow\; J(\theta) = \tfrac12 \lVert \theta \rVert^2 + C \sum_i \max(0,\, 1 - a_i^\top \theta), \qquad a_i = s_i \binom{x_i}{1}, \;\; \theta = \binom{w}{b}`, say: 'For given weights the smallest allowed ξ is the best, and that is the hinge. The conditions are gone. Here b becomes the weight of a column of ones and is paid for like the others. This moves the border a little and makes the dual simpler. The page on kernels keeps b free.' },
    { tex: t`\partial \max(0, 1 - m) = \begin{cases} \{-1\} & m < 1 \\ [-1, 0] & m = 1 \\ \{0\} & m > 1 \end{cases} \;\Longrightarrow\; \partial J(\theta) = \Big\{ \theta - C \sum_i v_i a_i \Big\}, \quad v_i \in \begin{cases} \{1\} & m_i < 1 \\ [0, 1] & m_i = 1 \\ \{0\} & m_i > 1 \end{cases}`, say: 'The hinge has a slope everywhere except at 1. There every line that touches it from below counts as a slope. J is the sum of a bowl and of hinges, so it is convex. It has one valley, and θ lies at its bottom exactly when 0 is one of the slopes.' },
    { tex: t`\theta_{t} = \theta_{t-1} - \frac{1}{\lambda t}\, \lambda \Big( \theta_{t-1} - \frac{nC}{|B|} \sum_{i \in B,\, m_i < 1} a_i \Big), \qquad \lambda = \frac{1}{nC}`, say: 'Pegasos takes λJ, replaces the sum over all rows by n/|B| times the sum over the drawn ones, and steps 1/(λt) against that slope. Sorted by θ this is the formula with the factor 1 - 1/t. The steps with all rows use v from the same formula, without drawing.' },
    { tex: t`L(\theta, \xi, \alpha, \mu) = \tfrac12 \lVert \theta \rVert^2 + C \sum_i \xi_i + \sum_i \alpha_i (1 - \xi_i - a_i^\top \theta) - \sum_i \mu_i \xi_i, \qquad \alpha_i, \mu_i \ge 0`, say: 'The way to the dual: each condition gets a multiplier, α for the margin and μ for ξ not being negative. Where all conditions hold, the added terms are 0 or less, so L is never above the price.' },
    { tex: t`\frac{\partial L}{\partial \theta} = \theta - \sum_i \alpha_i a_i = 0, \qquad \frac{\partial L}{\partial \xi_i} = C - \alpha_i - \mu_i = 0`, say: 'Make L as small as possible in θ and ξ. The first line says that the weights are a sum of rows. The second one gives μ = C - α, and since μ may not be negative, α is at most C.' },
    { tex: t`D(\alpha) = \sum_i \alpha_i - \tfrac12 \Big\lVert \sum_i \alpha_i a_i \Big\rVert^2, \qquad 0 \le \alpha_i \le C`, say: 'Put both in. All terms with ξ cancel, and half the square remains with a minus sign. This is the dual, which is made as large as possible.' },
    { tex: t`J(\theta) \ge D(\alpha) \;\text{ always}, \qquad J(\theta^*) = D(\alpha^*)`, say: 'The first part follows from L never being above the price. For the second part it is enough that J is convex and that some point fulfils all conditions with room to spare. θ = 0 with every ξ = 2 is such a point.' },
    { tex: t`\alpha_i (1 - \xi_i - m_i) = 0, \;\; (C - \alpha_i)\, \xi_i = 0 \;\;\Longrightarrow\;\; \begin{cases} m_i > 1 & \Rightarrow\; \alpha_i = 0 \\ 0 < \alpha_i < C & \Rightarrow\; m_i = 1 \\ m_i < 1 & \Rightarrow\; \alpha_i = C \end{cases}`, say: 'If price and dual are equal, every added term of L must be 0. These are the conditions of Karush, Kuhn and Tucker. Rows outside the strip have no weight, rows inside have the full one, and only on the edge something between is possible.' },
    { tex: t`\frac{\partial D}{\partial \alpha_i} = 1 - a_i^\top \theta = 1 - m_i, \qquad \frac{\partial^2 D}{\partial \alpha_i^2} = -\lVert a_i \rVert^2 = -(\lVert x_i \rVert^2 + 1)`, say: 'Move one α and keep the others. D is then a parabola, and its top lies at α + (1 - m)/(‖x‖² + 1). If that is outside 0 to C, the nearer end is best. No condition ties the α together, because b was counted among the weights.' },
    { tex: t`\tfrac12 \lVert \theta^* \rVert^2 + C \sum_i \xi_i = \sum_i \alpha_i - \tfrac12 \lVert \theta^* \rVert^2 \;\Longrightarrow\; \lVert \theta^* \rVert^2 \le \sum_i \alpha_i \le nC`, say: 'Price equals floor at the answer. So the best weights are never longer than √(nC), and Pegasos may cut anything longer.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} \in -\partial J(\theta) = \Big\{ C \sum_i v_i a_i - \theta \Big\}, \qquad \theta(t) = \theta_A + \big( \theta(t_0) - \theta_A \big)\, e^{-(t - t_0)}, \quad \theta_A = C \!\!\sum_{i:\, m_i < 1}\!\! a_i`,
    say: 'The sign ∈ is needed because J has kinks: where a margin is exactly 1 there is a whole set of slopes, so this is a differential inclusion, not an ordinary equation. It still has exactly one solution for each start, because J is convex, and two solutions come closer at least like the exponential of -t. While no margin crosses 1, the right formula is the solution: θ runs towards one fixed point, the one to which the pushing rows pull. When a row crosses 1, the goal jumps. On a kink the flow can also slide along it, with v somewhere between 0 and 1. It rests where 0 is in the set, and that is the condition of Karush, Kuhn and Tucker with α = C·v. Pegasos is Euler\'s method with the step 1/t, so T steps cover the time 1 + 1/2 + … + 1/T, which is 11.4 for 48,000 steps. Euler steps of one length jump to and fro across a kink. The dashed line in the picture is therefore worked out with implicit steps, each of which is a small support vector machine.',
    signs: [['t', 'time of the flow'], ['v_i', '1 if row i has a margin below 1, 0 if above, between 0 and 1 at exactly 1'], ['a_i', 'row i with a one added, times its side'], [t`\theta_A`, 'the point to which the rows inside the strip pull'], [t`t_0`, 'the last time a row crossed the edge of the strip']],
    view: 'flow',
  },
  ways: {
    dual: { say: 'Every row has a weight α, and one after the other gets its best value. The rows strictly between 0 and C get extra turns. The distance between price and floor tells when to stop.', good: 'On Breast cancer it is proven to be within 0.1 % of the best price after looking at each row 20 times on average.', bad: 'It keeps one number for each row, and a large C needs more: 507 looks at each row on Two moons with C = 100, against 16 with C = 1.' },
    pegasos: { say: 'One row or a few are drawn, the weights shrink, and the drawn rows inside the strip push. The answer is a mean of all steps in which later ones count more.', good: 'It never needs all rows at once. Files that do not fit into memory are therefore always learned this way, with at least 8 rows in a step, whatever is chosen here.', bad: 'It gets close quickly and exact slowly. After 200 rounds on Breast cancer 20 runs ended 2.4 to 2.7 % above the best price. Without the mean it was a matter of luck: 1.2 to 5 %.' },
    subgradient: { say: 'All rows inside the strip push together. Because a step can also make things worse, the best weights so far are kept.', good: 'Each round is a plain sum over the table. On Two moons 200 rounds come within 0.0004 % of the best price.', bad: 'The first step length matters. With 0.1 in place of 1 and no shrinking it is still 1.4 % above the best price there. On Breast cancer, with 30 columns, the usual settings end 3.7 % above it.' },
  },
  cost: { train: t`O(n\,d\,r)`, predict: 'O(d)', memory: t`O(n + d)`, say: 'Each of the r rounds looks at all n rows and d columns. With more than two classes that is done once for each class. With 160,000 rows, 20 columns and much noise the dual took about 3 seconds on a desktop processor. It looked at each row 100 times until the answer was proven to 0.1 %.' },
  good: [
    'Many columns and not too many rows: the strip keeps the border from following chance.',
    'One best answer, and a proof of how near you are.',
    'After the training a row needs one product for each column, nothing else.',
    'Rows far away on their own side do not pull at the border, however far they are.',
  ],
  bad: [
    'A border that should bend. On new rows of Circles it gets 59 % right, on Four corners 56 %, as means over 100 splits.',
    'Probabilities are an addition made afterwards. If they are what you need, logistic regression learns them directly.',
    'With several classes each border is trained alone, and nothing makes their distances comparable.',
  ],
  mistakes: [
    'Training on raw columns. On Wine the run with 200 rounds then gets about a third of new rows right, with scaled columns 98 %.',
    'Reading C the wrong way round. A large C is strict with each row and gives a narrow strip, a small C forgives.',
    'Expecting C to matter more than it does here. On Two moons the strip shrinks from 2.7 to 0.9 between C = 0.01 and C = 100, while the share of right answers on new rows only goes from 86 % to 88 %.',
    'Taking the value f for a probability. At the edge of the strip, where f is 1, it means 82 % on Two moons and something else on other data.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(2)
X = rng.normal(size=(200, 3)) * [1.0, 5.0, 0.2]
y = (X @ [1.5, -0.3, 4.0] + 0.4 + rng.normal(size=200) > 0).astype(int)

C = 1.0
mean, scale = X.mean(axis=0), X.std(axis=0)
side = np.where(y == 1, 1.0, -1.0)
A = side[:, None] * np.column_stack([(X - mean) / scale, np.ones(len(X))])   # the ones stand for b
size = (A ** 2).sum(axis=1)

alpha, theta = np.zeros(len(A)), np.zeros(A.shape[1])
for round in range(3000):
    for i in rng.permutation(len(A)):
        new = min(max(alpha[i] - (A[i] @ theta - 1) / size[i], 0.0), C)
        theta += (new - alpha[i]) * A[i]
        alpha[i] = new
    price = theta @ theta / 2 + C * np.maximum(0, 1 - A @ theta).sum()
    floor = alpha.sum() - theta @ theta / 2
    if price - floor < 1e-11 * price:
        break
print(round + 1, 'rounds, price', price.round(6), 'floor', floor.round(6))
print('support vectors:', (alpha > 0).sum(), 'of', len(X))

answer = theta[:-1] / scale                # the weights for the columns as they came`,
    library: `import numpy as np
from sklearn.preprocessing import StandardScaler
from sklearn.svm import LinearSVC

rng = np.random.default_rng(2)
X = rng.normal(size=(200, 3)) * [1.0, 5.0, 0.2]
y = (X @ [1.5, -0.3, 4.0] + 0.4 + rng.normal(size=200) > 0).astype(int)

scaler = StandardScaler().fit(X)
# without loss='hinge' it takes the squared hinge, which is another model
model = LinearSVC(loss='hinge', C=1.0, tol=1e-10, max_iter=1_000_000, random_state=0)
model.fit(scaler.transform(X), y)
print('b in scaled columns:', model.intercept_.round(4))

answer = model.coef_[0] / scaler.scale_    # the weights for the columns as they came`,
    way: 'dual',
    params: { C: 1, tol: 1e-9, rounds: 2000 },
    same: 'exact',
    near: 1e-6,
    gives: 'w',
  },
  stage: { sets: ['moons', 'penguins', 'breast-cancer', 'xor', 'moons-large'], set: 'moons', way: 'dual', show: [0, 1], views: ['plane', 'surface', 'flow', 'bars:margins', 'bars:weights', 'values'], params: {}, names: { values: { loss: 'Price', floor: 'Floor', gap: 'Gap to the floor', support: 'Support vectors', width: 'Strip width', raw: 'Price, last step' } } },
  large: { server: 'moons-large' },
  related: ['kernel-svm', 'logistic-regression', 'perceptron', 'stochastic-gradient-descent', 'loss-functions'],
  sources: [
    { title: 'C. Cortes, V. Vapnik: Support-vector networks (1995)', url: 'https://doi.org/10.1007/BF00994018' },
    { title: 'S. Shalev-Shwartz, Y. Singer, N. Srebro, A. Cotter: Pegasos: primal estimated sub-gradient solver for SVM (2011)', url: 'https://doi.org/10.1007/s10107-010-0420-4' },
    { title: 'C.-J. Hsieh and others: A dual coordinate descent method for large-scale linear SVM (2008)', url: 'https://www.csie.ntu.edu.tw/~cjlin/papers/cddual.pdf' },
    { title: 'S. Lacoste-Julien, M. Schmidt, F. Bach: A simpler approach to obtaining an O(1/t) convergence rate (2012)', url: 'https://arxiv.org/abs/1212.2002' },
    { title: 'scikit-learn: Support vector machines', url: 'https://scikit-learn.org/stable/modules/svm.html' },
  ],
};
