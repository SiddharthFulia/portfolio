const t = String.raw;

export default {
  slug: 'kernel-ridge',
  title: 'Kernel ridge regression',
  also: ['KRR', 'Regularised least squares with a kernel'],
  family: 'neighbours',
  level: 2,
  about: 'Puts a soft bump on every row and adds the bumps up, so a curve of any shape can be drawn.',
  idea: [
    'Think of a sheet of rubber over the data. On every row stands a small bump that can be pulled up or pushed down. The sheet is the sum of all bumps, and its height is the prediction.',
    'The kernel gives the shape of a bump: how much row A says about a place at some distance from it. Near rows say much, far rows nothing. One weight for each row says how far its bump is pulled.',
    'With enough bumps the sheet could go through every point, and the noise too. So a large function has a price, as in ridge regression. That price is the one thing that keeps the curve calm.',
  ],
  phases: [
    { id: 'start', title: 'Start with the mean', say: 'The columns are brought to one scale and the mean of the values is taken away. Without bumps the answer is that mean everywhere.', eq: ['model', 'kernel'] },
    { id: 'enter', title: 'Rows enter one by one', say: 'Each new row is compared with the rows before it. What they already explain is taken away, the rest stands on the diagonal of a triangle. With the triangle so far, the best curve for the rows so far is known.', eq: ['pivot'], ways: ['solve'] },
    { id: 'descend', title: 'Steps among functions', say: 'Each round looks at what every row still misses and moves its weight by a part of that. The whole curve moves downhill at once.', eq: ['step'], ways: ['descent'] },
    { id: 'pick', title: 'Choose the centres', say: 'The row that the centres so far explain worst becomes the next centre. So they spread over the data by themselves.', eq: ['left'], ways: ['centres'] },
    { id: 'gather', title: 'All rows pass by once', say: 'Every row adds its products to a small table, whose size depends on the centres and not on the rows. From it the best weights follow at any time.', eq: ['few'], ways: ['centres'] },
    { id: 'done', title: 'Ready', say: 'Kept are the rows that carry a bump, their weights, the mean and the shape of the kernel.', eq: ['solution', 'objective', 'few'] },
  ],
  math: [
    { id: 'model', title: 'The answer is a sum of bumps', tex: t`f(x) = \bar y + \sum_{i=1}^{n} \alpha_i\, k(x_i, x)`, say: 'One bump for each row, each with its own weight. The sum is a curve, a surface, or the same in more columns.', signs: [['f(x)', 'the prediction at x'], [t`\bar y`, 'mean of the values'], [t`\alpha_i`, 'weight of the bump on row i'], ['k(x_i, x)', 'how alike row i and x are'], ['n', 'number of rows']] },
    { id: 'kernel', title: 'Five kernels', tex: t`\begin{aligned} r &= \frac{\lVert x - x' \rVert}{\ell \sqrt d} \\ k_{\text{bell}} &= e^{-r^2 / 2} \\ k_{5/2} &= \big( 1 + \sqrt 5\, r + \tfrac{5}{3} r^2 \big)\, e^{-\sqrt 5\, r} \\ k_{3/2} &= \big( 1 + \sqrt 3\, r \big)\, e^{-\sqrt 3\, r} \\ k_{1/2} &= e^{-r} \\ k_{\text{poly}} &= \big( 1 + x^\top x' / d \big)^p \end{aligned}`, say: 'Each of them makes a table of likenesses without negative eigenvalues, and that is all a kernel needs. The bell can be differentiated without end. The tip of Matérn 1/2 cannot be differentiated at all, so its curves have corners on the rows.', signs: [['r', 'distance, measured in lengths'], [t`\ell`, 'length of the kernel, in deviations of a column'], ['d', 'number of columns'], ['p', 'degree of the polynomial']] },
    { id: 'objective', title: 'What is made small', tex: t`\begin{aligned} \frac{J}{n} &= \frac{1}{2n} \sum_{i=1}^{n} \big( f(x_i) - y_i \big)^2 + \frac{\lambda}{2n}\, \lVert f \rVert_k^2 \\ \lVert f \rVert_k^2 &= \alpha^\top K \alpha \end{aligned}`, say: 'The errors, and the price for a large function. The size of a function is measured with the kernel itself: wild curves are large, calm ones small.', signs: [['J / n', 'the error that is made small, for one row'], ['y_i', 'true value of row i'], [t`\lambda`, 'price for a large function'], ['K', t`the table of all likenesses, entry i j is k between row i and row j`]] },
    { id: 'solution', title: 'The best weights', tex: t`(K + \lambda I)\, \alpha = y - \bar y, \qquad \alpha \in \mathbb R^n`, say: 'One system of linear equations with as many unknowns as rows. Lambda on the diagonal makes sure that it has exactly one solution.', signs: [[t`\lambda`, 'price for a large function'], ['I', 'table with ones on the diagonal'], ['n', 'number of rows']] },
    { id: 'pivot', title: 'One more row in the triangle', tex: t`\begin{aligned} L L^\top &= K + \lambda I \\ L_{ii}^2 &= k(x_i, x_i) + \lambda - \sum_{j < i} L_{ij}^2 \end{aligned}`, say: 'The sum is what the earlier rows already say about row i. If little is left, the row brings nothing new.', signs: [['L_{ii}', 'entry of the triangle on the diagonal'], ['L_{ij}', 'what row i has in common with row j after all earlier ones'], ['i', 'number of the row that enters']] },
    { id: 'step', title: 'One step among functions', tex: t`\alpha_i \leftarrow \alpha_i + \eta\, \big( y_i - f(x_i) - \lambda\, \alpha_i \big)`, say: 'The slope is taken by the function itself and not by its weights. What is left of it for weight i is short: what row i still misses, minus λ times the weight.', signs: [[t`\alpha_i`, 'weight of the bump on row i'], ['y_i - f(x_i)', 'what row i still misses'], [t`\eta`, 'length of the step: the setting Step divided by the greatest eigenvalue of K plus λ']] },
    { id: 'left', title: 'What the centres leave out', tex: t`\begin{aligned} r_i &= k(x_i, x_i) - k_C(x_i)^\top K_{CC}^{-1}\, k_C(x_i) \\ c_{\text{next}} &= \operatorname*{arg\,max}_i\, r_i \end{aligned}`, say: 'This is the squared distance from bump i to the nearest function that can be made of the centres so far. Another centre can only make it smaller, and it is never negative.', signs: [['r_i', 'what is still missing of row i, between 0 and 1 for the bell'], ['C', 'the centres so far'], ['c', 'number of centres so far']] },
    { id: 'few', title: 'The best weights for a few centres', tex: t`\big( K_{Cn} K_{nC} + \lambda K_{CC} \big)\, \alpha = K_{Cn}\, (y - \bar y), \quad \alpha \in \mathbb R^m`, say: 'The same error, but only m bumps may be used. The table on the left is a sum over rows, so each row is looked at once and then forgotten.', signs: [['m', 'number of centres'], ['n', 'rows that have passed by'], ['K_{Cn}', 'likenesses between centres and rows']] },
  ],
  derive: [
    { tex: t`J(f) = \frac{1}{2} \sum_{i=1}^{n} \big( f(x_i) - y_i \big)^2 + \frac{\lambda}{2}\, \lVert f \rVert_k^2`, say: 'Take the mean out of y first, so y stands for the rest. We look for the best among all functions that can be built from bumps, also from endlessly many and also on places without a row.' },
    { tex: t`f(x) = \langle f,\, k(x, \cdot) \rangle_k`, say: 'In this space of functions the value at a place x is a product with the bump on x. That is the key property of a kernel.' },
    { tex: t`f = \sum_i \alpha_i\, k(x_i, \cdot) + g, \qquad \langle g,\, k(x_i, \cdot) \rangle_k = 0 \;\Longrightarrow\; f(x_i) \text{ does not depend on } g, \quad \lVert f \rVert_k^2 \ge \Big\lVert \sum_i \alpha_i k(x_i, \cdot) \Big\rVert_k^2`, say: 'Split any function into bumps on the rows and a rest g at right angles to them. The rest changes no prediction on the rows and only makes the function larger. So the best function has no rest: n weights are enough.' },
    { tex: t`J(\alpha) = \frac{1}{2} \lVert K \alpha - y \rVert^2 + \frac{\lambda}{2}\, \alpha^\top K \alpha`, say: 'Put the sum of bumps in. All sums of products turn into the table K.' },
    { tex: t`\nabla_\alpha J = K (K \alpha - y) + \lambda K \alpha = K \big( (K + \lambda I)\, \alpha - y \big)`, say: 'The partial derivatives by all weights in one line.' },
    { tex: t`(K + \lambda I)\, \alpha = y`, say: 'The slope is zero when the bracket is zero. K has no negative eigenvalues, so with λ above 0 the table can always be solved.' },
    { tex: t`\lim_{\varepsilon \to 0} \frac{J(f + \varepsilon h) - J(f)}{\varepsilon} = \Big\langle h,\; \sum_i \big( f(x_i) - y_i \big)\, k(x_i, \cdot) + \lambda f \Big\rangle_k \;\Longrightarrow\; \nabla_{\!f}\, J = \sum_i \big( f(x_i) - y_i \big)\, k(x_i, \cdot) + \lambda f`, say: 'The derivative by the function itself. Move f a little in the direction of any h and see how J changes. The slope of J is again a function: bumps, as high as the errors.' },
    { tex: t`f \leftarrow f - \eta\, \nabla_{\!f}\, J \;\Longleftrightarrow\; \alpha \leftarrow \alpha - \eta\, \big( (K + \lambda I)\, \alpha - y \big)`, say: 'A step against this slope. Compared with the slope by the weights one factor K is gone. So the steps do not suffer from tiny eigenvalues twice.' },
    { tex: t`K = U S U^\top: \qquad K \alpha = \sum_{j} \frac{s_j}{s_j + \lambda}\, u_j\, u_j^\top y`, say: 'In the directions of the eigenvectors the whole method is one line: each part of y is kept in the share s / (s + λ). Strong, smooth directions pass, weak and wild ones are held back.' },
  ],
  flow: {
    tex: t`\begin{aligned} \frac{d\alpha}{dt} &= y - (K + \lambda I)\, \alpha \\ \Rightarrow\; \alpha(t) &= \sum_{j=1}^{n} \frac{1 - e^{-(s_j + \lambda)\, t}}{s_j + \lambda}\; u_j\, u_j^\top y \end{aligned}`,
    say: 'With smaller and smaller steps the descent among functions becomes this equation, and it can be solved exactly, each eigenvector for itself. The steps of the page are Euler\'s method for it: they arrive if η is below 2 / (s + λ) for the greatest eigenvalue s, which is where the setting Step has the value 2. Strong directions settle first. In the run on the set Curve the first eigenvalue of the bell is 36.4, the fifth 5.4 and the tenth 0.05. So to stop early works like a greater λ: what belongs to weak directions has not come in yet. After 20 rounds the held-out rows are already explained to 92 %, after 300 to 93.3 %, the same as with the exact answer. In the picture the dashed line is the flow. The gold line is the run above: the steps stay close to the flow, while solving jumps from one answer to the next.',
    signs: [[t`s_j, u_j`, 'eigenvalue and eigenvector number j of the table K'], ['t', 'time of the flow, step times rounds'], [t`\lambda`, 'price for a large function'], ['y', 'values without their mean']],
    view: 'flow',
  },
  ways: {
    solve: { say: 'The table of all likenesses plus λ on the diagonal is turned into a triangle. Two walks through the triangle give the weights.', good: 'The exact answer, with no step to choose and no rounds to wait for.', bad: 'The table has n × n numbers. Above 2,000 rows this page draws 2,000 of them by chance and learns from those.' },
    descent: { say: 'All weights start at 0. Each round every weight moves by a part of what its row still misses.', good: 'Can stop early, and shows how a curve grows from smooth to fine.', bad: 'Needs the whole table as well, and weak directions take very many rounds.' },
    centres: { say: 'Bumps stand only on a few rows, chosen so that they explain the others best. All rows are still used to find their weights.', good: 'On the set Curve 8 centres are as good as all 96 rows: both explain 92 % of new rows. To learn from 80,000 rows with 10 columns and 100 centres took about 2 seconds.', bad: 'Too few centres miss whole parts: with 3 centres only 55 % are explained.' },
  },
  cost: { train: t`O(n^2 d + n^3)`, predict: 'O(nd)', memory: 'O(n^2)', say: 'Twice as many rows mean four times the memory and eight times the work. With m centres it is n·m² steps and m² numbers. A prediction looks at every row that carries a bump.' },
  good: [
    'Draws curves of any shape, and the best one is found exactly and every time.',
    'Only two settings matter, length and λ, and both can be found by trying on held-out rows.',
    'On the set Curve it explains 92 % of the variation in new rows, a straight line 22 %, as means over 20 splits.',
    'Works wherever a likeness can be given, also for texts or molecules, if the table has no negative eigenvalues.',
  ],
  bad: [
    'Every row stays in the model. Large tables need few centres or another method.',
    'Far from the rows all bumps are 0 and the answer falls back to the mean. Only the polynomial goes on, and often too far.',
    'Where a straight line is the truth it is the longer way. On the set Ten columns, large, 100 centres explain 77 % with the length 0.5 and 91 % with 1. Linear regression explains 94 %.',
    'It gives one number and no range around it. A Gaussian process gives the same curve with a band.',
  ],
  mistakes: [
    'A length that is too short. With 0.02 on the set Curve the own rows are explained to 96 %, new ones to 63 %: every row has its own little bump.',
    'A length that is too long. With 3 the curve is almost stiff and explains 41 %.',
    'Leaving out the scaling of columns. The distance then belongs to the column with the greatest numbers.',
    'Comparing λ between programs without reading what they make small. Some take the sum of the errors, some the mean, and then λ differs by the factor n.',
    'Choosing length and λ by the error on the own rows. That error is smallest for the wildest curve.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(120, 1))
y = np.sin(X[:, 0]) + 0.3 * X[:, 0] + rng.normal(scale=0.3, size=120)

length, lam = 0.5, 0.3
Z = (X - X.mean(axis=0)) / X.std(axis=0)

def bell(A, B):
    squared = ((A[:, None, :] - B[None, :, :]) ** 2).sum(axis=2)
    return np.exp(-squared / (2 * length ** 2 * A.shape[1]))

# Exact: one system of equations
K = bell(Z, Z)
alpha = np.linalg.solve(K + lam * np.eye(len(y)), y - y.mean())

# The same by steps among functions
walk = np.zeros(len(y))
step = 1 / (np.linalg.eigvalsh(K)[-1] + lam)
for _ in range(3000):
    walk += step * (y - y.mean() - K @ walk - lam * walk)
print('greatest difference of the two curves:', np.abs(K @ (walk - alpha)).max())

answer = y.mean() + K @ alpha`,
    library: `import numpy as np
from sklearn.kernel_ridge import KernelRidge
from sklearn.preprocessing import StandardScaler

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(120, 1))
y = np.sin(X[:, 0]) + 0.3 * X[:, 0] + rng.normal(scale=0.3, size=120)

length, lam = 0.5, 0.3
Z = StandardScaler().fit_transform(X)
gamma = 1 / (2 * length ** 2 * X.shape[1])

# KernelRidge has no fixed number of its own, so the mean is taken out first
model = KernelRidge(alpha=lam, kernel='rbf', gamma=gamma).fit(Z, y - y.mean())
print('first weights:', model.dual_coef_[:3].round(4))

answer = y.mean() + model.predict(Z)`,
    way: 'solve',
    params: { kernel: 'rbf', length: 0.5, lambda: 0.3 },
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: ['curve', 'series', 'line-outliers', 'concrete', 'auto-mpg', 'swiss-roll'], set: 'curve', way: 'solve', show: [0, 1], views: ['plane', 'matrix', 'bars', 'series:share', 'surface', 'flow', 'values'], params: {} },
  large: { server: 'line-large' },
  related: ['gaussian-process', 'ridge-regression', 'kernel-svm', 'polynomial-regression', 'k-nearest-neighbours', 'kernel-pca'],
  sources: [
    { title: 'scikit-learn: Kernel ridge regression', url: 'https://scikit-learn.org/stable/modules/kernel_ridge.html' },
    { title: 'Y. Yao, L. Rosasco, A. Caponnetto: On early stopping in gradient descent learning (2007)', url: 'https://doi.org/10.1007/s00365-006-0663-2' },
    { title: 'C. Williams, M. Seeger: Using the Nyström method to speed up kernel machines (2000)', url: 'https://papers.nips.cc/paper/2000/hash/19de10adbaa1b2ee13f77f679fa1483a-Abstract.html' },
    { title: 'S. Fine, K. Scheinberg: Efficient SVM training using low-rank kernel representations (2001)', url: 'https://www.jmlr.org/papers/v2/fine01a.html' },
    { title: 'C. Rasmussen, C. Williams: Gaussian processes for machine learning, chapter 6 (2006)', url: 'https://gaussianprocess.org/gpml/chapters/' },
  ],
};
