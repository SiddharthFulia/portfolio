const t = String.raw;

export default {
  slug: 'polynomial-regression',
  title: 'Polynomial regression',
  also: ['Polynomial least squares', 'Linear regression on powers'],
  family: 'linear',
  level: 1,
  about: 'Bends the straight line of linear regression into a curve, and shows how far bending helps.',
  idea: [
    'Many things do not follow a straight line: the height of a ball, the fuel a car needs at each speed. Polynomial regression adds new columns made from the old one: its square, its third power, and so on. Then it fits a weighted sum of all of them.',
    'The highest power is called the degree. Degree 1 is a line, degree 2 has one bend, degree 6 can go up and down several times. Every degree more brings the curve nearer to the points it has seen.',
    'That is also the danger. With a small degree the curve is too stiff to follow the points. With a large one it starts to follow their noise, and between the points it swings. Only rows that were held back can tell which degree is right.',
    'There is a second, quieter trap. The powers of a column look so much alike that a computer loses digits while it tells them apart. Chebyshev and Legendre found other polynomials which draw the very same curves without that loss.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'Only the constant term counts, so the curve is flat. In the two exact ways it lies at the mean of the values, in gradient descent at 0.', eq: ['model', 'objective'] },
    { id: 'terms', title: 'Make the terms', say: 'Each column is stretched to the range from −1 to 1, unless the plain powers are chosen. From it the polynomials of all degrees are made, and with several columns their products too. One number says how well they can be told apart.', eq: ['terms', 'bases', 'condition'] },
    { id: 'rows', title: 'Take in the rows', say: 'The rows arrive in parts. QR turns each part into a triangle of fixed size, the other two ways add it to a table of sums. Both hold all that the best weights depend on.', eq: ['qr', 'normal'] },
    { id: 'grow', title: 'One degree after another', say: 'The same triangle contains the best curve of every lower degree. So the curves can be shown from stiff to flexible without a new look at the rows.', eq: ['triangle'], ways: ['qr'] },
    { id: 'solve', title: 'Solve from below', say: 'The table is split into two triangles. In the last row one weight is unknown, in the row above it two, and each is found from those below.', eq: ['back', 'normal'], ways: ['normal'] },
    { id: 'slope', title: 'Measure the slope', say: 'For every term: how does the error change when its weight grows a little?', eq: ['slope'], ways: ['descent'] },
    { id: 'step', title: 'Step downhill', say: 'All weights move against their slopes. Terms that look alike form a long flat valley, and there the steps hardly get on.', eq: ['step'], ways: ['descent'] },
    { id: 'errors', title: 'Leave each row out', say: 'How far off is the curve on a row it has not seen? For least squares this can be worked out for every row without a second fit.', eq: ['left'] },
    { id: 'done', title: 'Arrived', say: 'The weights are kept together with the range of each column. New rows are stretched in the same way before they are put into the curve.', eq: ['model', 'objective'] },
  ],
  math: [
    { id: 'model', title: 'The curve', tex: t`\hat y_i = \sum_{t=0}^{m-1} w_t\, \varphi_t(x_i)`, say: 'A weighted sum again. The curve bends because the terms bend, but each weight enters as in linear regression.', signs: [[t`\hat y_i`, 'prediction for row i'], [t`\varphi_t`, 'term number t, a polynomial of the columns'], ['w_t', 'its weight'], ['m', 'number of terms']] },
    { id: 'terms', title: 'The terms', tex: t`\varphi_t(x) = \prod_{j=1}^{d} p_{a_{tj}}(u_j), \quad \sum_j a_{tj} \le q, \qquad u_j = \frac{2x_j - l_j - h_j}{h_j - l_j}, \qquad m = \binom{d+q}{q}`, say: 'Every product of one-column polynomials whose degrees sum to at most q. With many columns their number explodes: 10 columns and degree 3 make 286 terms.', signs: [['q', 'the degree'], ['p_a', 'polynomial of degree a in one column'], ['a_{tj}', 'degree of column j in term t'], ['l_j, h_j', 'least and greatest value of column j'], ['d', 'number of columns']] },
    { id: 'bases', title: 'Four kinds of terms', tex: t`p_a = x^a \;\text{or}\; u^a, \qquad T_{a+1} = 2u\,T_a - T_{a-1}, \qquad P_{a+1} = \frac{(2a+1)\,u\,P_a - a\,P_{a-1}}{a+1}`, say: 'Powers of the column as it is, powers of the stretched column, Chebyshev\'s polynomials T and Legendre\'s P. Each of the last two needs only the two polynomials before it.', signs: [['T_a', t`Chebyshev polynomial, the same as cos(a · arccos u)`], ['P_a', 'Legendre polynomial']] },
    { id: 'objective', title: 'What is made small', tex: t`J(w) = \frac{1}{n} \sum_{i=1}^{n} \left( \hat y_i - y_i \right)^2 + \lambda \sum_{t \ge 1} w_t^2`, say: 'The mean squared error, and when the switch is on a price for great weights. The constant term is free.', signs: [['y_i', 'true value of row i'], ['n', 'number of rows'], [t`\lambda`, 'ridge strength, 0 when the switch is off']] },
    { id: 'condition', title: 'How many digits are lost', tex: t`\kappa(\Phi) = \frac{s_1(\Phi)}{s_m(\Phi)}, \qquad \kappa(\Phi^\top \Phi) = \kappa(\Phi)^2`, say: 'The condition number of the table of terms. A number with k zeros means that up to k of the 16 digits of a computer number can go. Squaring the table doubles the loss.', signs: [[t`\Phi`, 'the table of terms, n rows and m columns'], ['s_1, s_m', 'its greatest and smallest singular value']] },
    { id: 'qr', title: 'The triangle', tex: t`\begin{pmatrix} \Phi \\ \sqrt{n\lambda}\, D \end{pmatrix} = QR, \qquad R\,w = Q^\top \begin{pmatrix} y \\ 0 \end{pmatrix}`, say: 'Turning the table leaves all lengths as they are, so the error of every curve is still the same. The ridge part is a few more rows.', signs: [['Q', 'columns of length 1 at right angles'], ['R', 'triangle with m rows'], ['m', 'number of terms'], ['n', 'number of rows, here those taken in so far'], ['D', 'ones on the diagonal, 0 for the constant term']] },
    { id: 'triangle', title: 'All lower degrees at once', tex: t`R_{[k]}\, w^{(k)} = (Q^\top y)_{[k]}`, say: 'Cut the triangle after the terms of degree k, and it solves the smaller problem.', signs: [['[k]', 'only the terms up to degree k'], ['w^{(k)}', 'best weights of degree k']] },
    { id: 'normal', title: 'The normal equations', tex: t`\Big( \frac{1}{n} \Phi^\top \Phi + \lambda D \Big)\, w = \frac{1}{n} \Phi^\top y`, say: 'One small square system instead of a long table. It is the quickest exact way when the terms are chosen well.', signs: [[t`\Phi^\top \Phi`, 'sums of products of two terms over all rows'], ['m', 'number of terms, so many rows has the system'], ['n', 'number of rows, here those taken in so far']] },
    { id: 'back', title: 'One weight after another', tex: t`w_k = \frac{1}{L_{kk}} \Big( z_k - \sum_{l > k} L_{lk}\, w_l \Big), \qquad LL^\top = \frac{1}{n}\Phi^\top\Phi + \lambda D, \quad Lz = \frac{1}{n}\Phi^\top y`, say: 'Cholesky\'s method splits the table into a triangle L and its mirror image.', signs: [['L', 'triangle with zeros above the diagonal'], ['z', 'the right side after the first half']] },
    { id: 'slope', title: 'The partial derivatives', tex: t`\frac{\partial J}{\partial w_t} = \frac{2}{n} \sum_{i=1}^{n} (\hat y_i - y_i)\, \varphi_t(x_i) + 2\lambda w_t`, say: 'Mean of error times term, doubled. For the constant term the ridge part is missing.', signs: [[t`\partial J / \partial w_t`, 'how fast the error changes with the weight of term t']] },
    { id: 'step', title: 'The step', tex: t`w \leftarrow w - \frac{\rho}{L}\, \nabla J(w), \qquad L = \lambda_{\max}\Big( \frac{2}{n} \Phi^\top \Phi + 2\lambda D \Big)`, say: 'The step is measured in units of the strongest curvature, so the same setting works for every kind of terms.', signs: [[t`\rho`, 'step length, it must stay below 2'], ['L', 'greatest second derivative in any direction']] },
    { id: 'left', title: 'The error on a row left out', tex: t`e_{(i)} = \frac{e_i}{1 - h_i}, \qquad h_i = \sum_k Q_{ik}^2`, say: 'The number h says how strongly a row pulls the curve to itself. Near 1 the curve goes through the point whatever its value is.', signs: [['e_i', 'error of row i, true value minus curve'], ['e_{(i)}', 'its error when the curve was fitted without it'], ['h_i', 'pull of row i on the curve, between 0 and 1']] },
  ],
  derive: [
    { tex: t`J(w) = \frac{1}{n} (\Phi w - y)^\top (\Phi w - y) + \lambda\, w^\top D w`, say: 'All errors in one list: table times weights minus the true values. The terms are fixed numbers once the degree is chosen, only w is unknown.' },
    { tex: t`\frac{\partial J}{\partial w_t} = \frac{1}{n} \sum_i 2\, (\hat y_i - y_i)\, \frac{\partial \hat y_i}{\partial w_t} + 2 \lambda D_{tt} w_t, \qquad \frac{\partial \hat y_i}{\partial w_t} = \varphi_t(x_i)`, say: 'The chain rule. The inner derivative is the term itself, however much it bends.' },
    { tex: t`\nabla J = \frac{2}{n} \Phi^\top (\Phi w - y) + 2\lambda D w, \qquad H = \nabla^2 J = \frac{2}{n} \Phi^\top \Phi + 2\lambda D`, say: 'The same for all weights together. H does not contain w, so the error is a bowl as in linear regression.' },
    { tex: t`\nabla J = 0 \;\Longleftrightarrow\; \Big( \frac{1}{n} \Phi^\top \Phi + \lambda D \Big) w = \frac{1}{n} \Phi^\top y`, say: 'At the bottom every slope is 0. These are the normal equations.' },
    { tex: t`\Phi = U S V^\top \;\Longrightarrow\; \Phi^\top \Phi = V S^2 V^\top`, say: 'Put in the singular value decomposition. The singular values are squared, and so is the ratio of the greatest to the smallest. This is why the normal equations lose twice as many digits as QR.' },
    { tex: t`\lVert \Phi w - y \rVert^2 = \lVert R w - Q^\top y \rVert^2 + \lVert (I - QQ^\top) y \rVert^2`, say: 'QR works on the table itself. The last part does not depend on w, and the first becomes 0 by solving the triangle from below.' },
    { tex: t`\int_{-1}^{1} P_a P_b\, du = 0, \qquad \int_{-1}^{1} \frac{T_a T_b}{\sqrt{1-u^2}}\, du = 0 \qquad (a \ne b)`, say: 'Legendre\'s and Chebyshev\'s polynomials stand at right angles in this sense. For rows spread over the range the sums in the table are close to such integrals, so it is almost diagonal and its condition number small.' },
    { tex: t`w_{(i)} = w - (\Phi^\top \Phi)^{-1} \varphi_i\, \frac{e_i}{1 - h_i}, \qquad h_i = \varphi_i^\top (\Phi^\top \Phi)^{-1} \varphi_i`, say: 'Take row i out of the sums. By the formula of Sherman and Morrison the inverse changes by one product only, here with λ = 0 and φᵢ for row i of the table.' },
    { tex: t`e_{(i)} = y_i - \varphi_i^\top w_{(i)} = e_i + \frac{h_i\, e_i}{1 - h_i} = \frac{e_i}{1 - h_i}`, say: 'Put the changed weights into the error of row i. With QR the pull h is the squared length of row i of Q.' },
  ],
  flow: {
    tex: t`\frac{dw}{dt} = -\nabla J(w) = -H (w - w^*) \;\Longrightarrow\; w(t) = w^* + \sum_{k} e^{-\lambda_k t}\, v_k v_k^\top (w_0 - w^*)`,
    say: 'With very short steps gradient descent becomes this equation, and it has an exact solution. Along each eigenvector of H the distance to the goal shrinks by itself, quickly for a great eigenvalue and slowly for a small one. The ratio of both is the square of the condition number. On the set Curve with degree 6 it is 7.7 for Chebyshev\'s terms, about 9,100 for powers from −1 to 1 and about 4·10¹³ for powers of the column as it is. So 20 steps bring Chebyshev\'s terms to within 1 % of the smallest error, and 20,000 steps on the plain powers still leave an error of 1.22 where 0.135 is possible. The ridge part adds 2λ to the eigenvalues and lifts the smallest ones most.',
    signs: [['w^*', 'the best weights'], [t`\lambda_k, v_k`, 'eigenvalues and eigenvectors of H'], ['w_0', 'the start'], ['t', 'time of the flow, step length times number of steps']],
    view: 'flow',
  },
  ways: {
    qr: { say: 'The table of terms is turned into a triangle, part by part, and solved. On the set Curve even the plain powers of degree 12 give the right curve to 8·10⁻⁹.', good: 'Loses the fewest digits, and gives the curves of all lower degrees at the same time.', bad: 'The slowest way for many rows: 100,000 rows with 66 terms took 0.8 s here, the normal equations 0.5 s.' },
    normal: { say: 'The table is multiplied by itself first. With Chebyshev\'s terms of degree 15 the curve differs from that of QR by less than 10⁻¹³. With plain powers of the same degree it is up to about 2.5 off and explains 52 % of the training rows in place of 95 %.', good: 'Quick, and it needs only one small table of sums.', bad: 'Plain powers of a high degree ruin it, and nothing warns you.' },
    descent: { say: 'Every round moves all weights against their slopes. It works on the table of sums, so a round costs the same for 100 rows and for a million.', good: 'Shows clearly why the choice of terms matters: the same curves, and a thousand times as many rounds.', bad: 'For a problem of this size the exact ways are better. Plain powers hardly ever arrive.' },
  },
  cost: { train: t`O(nm^2 + m^3)`, predict: 'O(m)', memory: 'O(m^2)', say: 'm is the number of terms. For one column it is the degree plus 1, for d columns it grows like d to the power of the degree. The page stops at 501 terms. With several columns it also lowers the degree until there are three rows for each term.' },
  good: [
    'A smooth curve in one column, when a line is clearly too stiff. On Curve, degree 1 explains 24 % of what the held-out rows differ by and degree 6 explains 92 %, on average over 200 splits.',
    'There is one best curve, and it is found without a starting point or luck.',
    'With degree 2 and several columns it finds which columns act together, through the weights of their products.',
    'The best degree can be read off the errors of left-out rows, which cost almost nothing here.',
  ],
  bad: [
    'Outside the range of the rows the curve shoots away. Never use it to look ahead.',
    'With a high degree one point moves the whole curve, also far away from it. Splines or trees only change nearby.',
    'With many columns there are too many products. Kernel ridge regression gets the same curves without listing them.',
  ],
  mistakes: [
    'Choosing the degree by the error on the rows of the fit. It can only fall: on Curve from 1.64 at degree 1 to 0.096 at degree 30.',
    'Trusting one split. With degree 25 the held-out rows of five splits gave between 93 % and less than nothing.',
    'Fitting plain powers of a column like a year, 1990 to 2026. Bring it to the range from −1 to 1 first.',
    'Solving the normal equations with plain powers. Nothing fails, the curve is just wrong.',
    'Comparing the weights of different degrees. With plain powers they all change when a term is added.',
  ],
  code: {
    numpy: `import numpy as np
from numpy.polynomial import chebyshev

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(120, 1))
y = np.sin(X[:, 0]) + 0.2 * X[:, 0] + rng.normal(scale=0.3, size=120)

def table(x, degree, low, high):
    u = (2 * x - low - high) / (high - low)     # from -1 to 1
    return chebyshev.chebvander(u, degree)

low, high = X.min(), X.max()
for degree in range(1, 11):
    A = table(X[:, 0], degree, low, high)
    Q, R = np.linalg.qr(A)
    error = y - Q @ (Q.T @ y)
    left_out = error / (1 - (Q ** 2).sum(axis=1))   # each row once not seen
    print(degree, 'fit', (error ** 2).mean().round(4), 'left out', (left_out ** 2).mean().round(4))

# the curve of degree 6
A = table(X[:, 0], 6, low, high)
Q, R = np.linalg.qr(A)
w = np.linalg.solve(R, Q.T @ y)
powers = np.vander(X[:, 0], 7)
print('condition numbers:', np.linalg.cond(A).round(1), 'and with plain powers', np.linalg.cond(powers).round())

answer = A @ w`,
    library: `import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import MinMaxScaler, PolynomialFeatures

rng = np.random.default_rng(0)
X = rng.uniform(0, 10, size=(120, 1))
y = np.sin(X[:, 0]) + 0.2 * X[:, 0] + rng.normal(scale=0.3, size=120)

def curve(degree):
    return make_pipeline(MinMaxScaler((-1, 1)), PolynomialFeatures(degree, include_bias=False), LinearRegression())

for degree in range(1, 11):
    score = cross_val_score(curve(degree), X, y, cv=10).mean()
    print(degree, 'explained on rows not seen', score.round(3))

answer = curve(6).fit(X, y).predict(X)`,
    way: 'qr', params: { degree: 6, basis: 'chebyshev' }, same: 'exact', near: 1e-9,
  },
  stage: { sets: ['curve', 'line', 'auto-mpg', 'concrete'], set: 'curve', way: 'qr', show: [0, 1], views: ['plane', 'series', 'bars:condition', 'series:terms', 'bars:weights', 'matrix', 'values'], params: { degree: 6 } },
  large: { server: 'line-large', gpu: null },
  related: ['linear-regression', 'ridge-regression', 'kernel-ridge', 'cross-validation', 'regression-tree'],
  sources: [
    { title: 'P. Brubeck, Y. Nakatsukasa, L. Trefethen: Vandermonde with Arnoldi (2019)', url: 'https://arxiv.org/abs/1911.09988' },
    { title: 'scikit-learn: Polynomial regression, extending linear models with basis functions', url: 'https://scikit-learn.org/stable/modules/linear_model.html#polynomial-regression-extending-linear-models-with-basis-functions' },
    { title: 'numpy: chebfit, a least squares fit of Chebyshev polynomials', url: 'https://numpy.org/doc/stable/reference/generated/numpy.polynomial.chebyshev.chebfit.html' },
    { title: 'D. Allen: The relationship between variable selection and data augmentation and a method for prediction (1974), with the left-out rows', url: 'https://doi.org/10.1080/00401706.1974.10489157' },
  ],
};
