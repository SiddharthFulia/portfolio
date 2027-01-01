const t = String.raw;

export default {
  slug: 'cross-validation',
  title: 'Cross-validation',
  also: ['k-fold', 'Leave one out', 'Nested cross-validation'],
  family: 'training',
  level: 2,
  about: 'Holds out every row once to guess the error on new rows, and shows when that guess goes wrong.',
  idea: [
    'A model is always judged too kindly on the rows it learned from. Holding some rows back helps, but they are then missing for learning, and a small held-out part makes a shaky judge.',
    'Cross-validation cuts the rows into k folds and trains k times. Each time another fold is held out and the model is measured on it. In the end every row has been used for learning and every row has judged, but never both in the same round.',
    'The rows here are made by the page, so the true error is known. Each way first shows the rounds one by one. Then it repeats everything on new rows and shows how far the estimate lies from the truth on average, and how much it swings.',
  ],
  phases: [
    { id: 'split', title: 'Cut into folds', say: 'Every row gets the number of the fold that will hold it out. The table shows one line for each round: learned from, held out, or not used at all.', eq: ['folds', 'rare', 'nested'] },
    { id: 'pick', title: 'Choose', say: 'Something is chosen with the help of the rows: one of 55 models, or the best-looking columns. What counts is which rows take part in the choice.', eq: ['least', 'leak'], ways: ['nested', 'leak'] },
    { id: 'fold', title: 'Learn and judge', say: 'The model learns from all folds but one and is measured on the one it has not seen. The ringed points are held out in this round.', eq: ['folds', 'shortcut', 'rare', 'forward', 'nested'] },
    { id: 'mean', title: 'The estimate', say: 'The errors of all rounds are put together. The true error stands beside it, which real work never gets to see.', eq: ['folds', 'forward', 'nested'] },
    { id: 'repeat', title: 'Do it all again', say: 'New rows from the same source, new folds, the same procedure. With a rare class the rows stay and only the cut is new. The bars show the mean of the estimates and one deviation to each side.', eq: ['spread'] },
    { id: 'done', title: 'What it was worth', say: 'Mean and swing against the truth. The folds were only there to judge: the model that is used afterwards learns from all rows.', eq: ['folds', 'rare', 'forward', 'nested', 'leak'] },
  ],
  math: [
    { id: 'folds', title: 'The estimate from k folds', tex: t`E_{\text{cv}} = \frac{1}{n} \sum_{j=1}^{k} \sum_{i \in F_j} \Big( \hat f^{(-j)}(x_i) - y_i \Big)^2`, say: 'Each row is judged by the one model that has not learned from it. Where classes are predicted, a wrong answer counts 1 and a right one 0 in place of the square.', signs: [[t`E_{\text{cv}}`, 'the cross-validated error'], ['F_j', 'the rows of fold j'], [t`\hat f^{(-j)}`, 'the model trained without fold j'], ['n', 'number of rows'], ['k', 'number of folds'], ['j', 'the round']] },
    { id: 'spread', title: 'Mean and swing over new rows', tex: t`\bar E = \frac{1}{M} \sum_{m=1}^{M} E_m, \qquad S = \sqrt{ \frac{1}{M} \sum_{m=1}^{M} \big( E_m - \bar E \big)^2 }`, say: 'The mean shows whether the method is right on average, the swing how far a single answer can be off.', signs: [['E_m', 'the estimate from set m'], [t`\bar E`, 'mean of the estimates'], ['S', 'their standard deviation'], ['M', 'how often it was repeated']] },
    { id: 'shortcut', title: 'The shortcut for one row at a time', tex: t`y_i - \hat y_i^{(-i)} = \frac{e_i}{1 - h_{ii}}, \qquad h_{ii} = a_i^\top \big( A^\top A + \alpha D \big)^{-1} a_i`, say: 'For least squares and ridge, one training with all rows gives the error of all n rounds. A row that pulls the curve strongly towards itself has a large h, and its error grows most when it is left out.', signs: [['e_i', 'error at row i with all rows in the training'], ['h_{ii}', 'how much row i decides its own prediction, from 0 to 1'], ['a_i', 'row i of the table A'], [t`\alpha`, 'strength of the ridge penalty'], ['i', 'the row that is left out']] },
    { id: 'rare', title: 'A fold without a rare row', tex: t`P(\text{none}) = \binom{n - r}{m} \Big/ \binom{n}{m}`, say: 'The number of ways to fill a fold from the common rows, among all ways to fill it. Stratified folds deal out each class on its own, so this can\'t happen while there are at least as many rare rows as folds.', signs: [['n', 'number of rows'], ['r', 'rows of the rare class'], ['m', 'rows in the fold']] },
    { id: 'forward', title: 'Folds that only look back', tex: t`E_{\text{fw}} = \frac{1}{k} \sum_{j=1}^{k} \frac{1}{h} \sum_{t = t_j + 1}^{t_j + h} \Big( \hat y_t^{(1 \dots t_j)} - y_t \Big)^2`, say: 'In round j the model learns from the values up to the time t with index j and is measured on the next h. Nothing from the future is ever used.', signs: [['t_j', 'last moment the model learns from in round j'], ['h', 'how many values are guessed in a round'], ['k', 'number of rounds'], ['j', 'the round']] },
    { id: 'least', title: 'Choosing by the lowest score', tex: t`c^* = \arg\min_{c \le m} E_{\text{cv}}(c), \qquad \mathbb E\Big[ \min_c E_{\text{cv}}(c) \Big] \le \min_c\, \mathbb E\big[ E_{\text{cv}}(c) \big]`, say: 'The lowest of many shaky numbers is low partly because of luck. As a way to choose it is fine, as a statement about the error it is too good.', signs: [['m', 'number of models to choose from'], ['c^*', 'number of the chosen model'], [t`\mathbb E`, 'mean over endless new data']] },
    { id: 'nested', title: 'Nested folds', tex: t`E_{\text{nest}} = \frac{1}{n} \sum_{j=1}^{k} \sum_{i \in F_j} \Big( \hat f^{(-j)}_{c_j}(x_i) - y_i \Big)^2, \qquad c_j = \arg\min_{c \le m} E_{\text{cv}}^{(-j)}(c)`, say: 'In each outer round the choice is made anew, by inner folds over the other rows only. What gets judged is the whole procedure, the choosing included.', signs: [['c_j', 'the model chosen without fold j'], ['k', 'number of outer folds'], ['m', 'number of models to choose from'], ['j', 'the outer round']] },
    { id: 'leak', title: 'How well pure chance can fit', tex: t`r_{\max} \approx \sqrt{ \frac{2 \ln d}{n} }`, say: 'A rough size for the best correlation with the class among d columns that have nothing to do with it. With 1,000 columns and 50 rows that is about 0.5.', signs: [[t`r_{\max}`, 'correlation of the best column with the class'], ['d', 'number of columns'], ['n', 'rows used for the choice']] },
  ],
  derive: [
    { tex: t`\theta^{(-i)} = \arg\min_\theta \sum_{l \ne i} (a_l^\top \theta - y_l)^2 + \alpha\, \theta^\top D\, \theta`, say: 'The shortcut, step by step. This is the fit without row i, and its prediction there is the product of row i of A with these weights. D is the identity with a 0 for the fixed number.' },
    { tex: t`y_i \;\to\; \tilde y_i = a_i^\top \theta^{(-i)}`, say: 'Now put row i back, but with a made-up value: exactly what that fit predicts. The new term is then 0 at these weights and never negative elsewhere, so they stay the best.' },
    { tex: t`\nabla = 0: \quad \theta = (A^\top A + \alpha D)^{-1} A^\top y \;\Longrightarrow\; \hat y_i = \sum_l h_{il}\, y_l`, say: 'A fit with all rows is a fixed weighted sum of the values y. The weights h depend on the columns alone, so they are the same for the made-up value.' },
    { tex: t`\tilde y_i = \sum_{l \ne i} h_{il}\, y_l + h_{ii}\, \tilde y_i = \hat y_i - h_{ii}\, y_i + h_{ii}\, \tilde y_i`, say: 'Write the same prediction in two ways: only the entry of row i has changed.' },
    { tex: t`(1 - h_{ii})\,(y_i - \tilde y_i) = y_i - \hat y_i \;\Longrightarrow\; y_i - \tilde y_i = \frac{e_i}{1 - h_{ii}}`, say: 'Bring the two together and divide. In the run the n trainings and the shortcut agree to the last digits.' },
    { tex: t`E(m) \approx \sigma^2 \Big( 1 + \frac{p + 1}{m} \Big) \;\Longrightarrow\; \mathbb E[E_{\text{cv}}] - E(n) \approx \frac{\sigma^2 (p + 1)}{n (k - 1)}`, say: 'Why few folds are too strict: each model learns from only m = n(1 − 1/k) rows. For least squares with p + 1 weights the surplus is largest for 2 folds and fades as k grows. With places x drawn by chance it is larger than this, and the order stays the same.' },
    { tex: t`\operatorname{Var}\Big( \frac1k \sum_j E_j \Big) = \frac{s^2}{k} + \Big( 1 - \frac1k \Big) \rho`, say: 's² is the variance of one fold, ρ the covariance of two. The folds share most of their training rows, so ρ is not 0, and it can\'t be seen in a single cross-validation. Bengio and Grandvalet proved that no unbiased estimate of this variance works for all data.' },
    { tex: t`r_j \approx \mathcal N\big( 0, \tfrac1n \big), \quad \max_{j \le d} |r_j| \approx \frac{\sqrt{2 \ln d}}{\sqrt n}`, say: 'The leak: the correlation of a chance column with the classes is about normal with deviation 1/√n. The largest of d such numbers grows slowly with d, but it grows without end.' },
  ],
  flow: {
    say: 'There is no differential equation in cross-validation. It is counting and averaging around a model, and nothing in it changes step by step. The model inside may well follow one: early stopping, for example, is a flow along time, and cross-validation is a common way to choose its moment.',
  },
  ways: {
    kfold: { say: 'The usual way. Over 2,400 sets of 50 rows the true error is 0.198. Two folds say 0.251, five say 0.210, ten say 0.202.', good: 'Few trainings, and a fair estimate for most work with 5 or 10 folds.', bad: 'A single answer is shaky: with five folds it swings by about ±0.065 around its mean.' },
    stratified: { say: 'Five rare rows among 50. A plain fold of ten has none of them with probability 31 %, and then it says nothing about them. Over 40 data sets, the cut alone moved the plain estimate by ±13 %, the stratified one by ±6 %.', good: 'Takes away the luck of the cut, at no cost.', bad: 'The luck of the rows stays. With five rare rows even the best cut can be far from the truth.' },
    loo: { say: 'As many rounds as rows. For least squares and ridge the shortcut makes them free, for other models it is the dearest way.', good: 'Nearly all rows are used in each round, so it is right on average: 0.199 here, where the truth is 0.198.', bad: 'For most models it takes n trainings. It is often said to swing more than ten folds. That is true where one row can turn the model over: a majority vote on 50 coin tosses swings by ±0.18 against ±0.11. A steady model like this one has ±0.05 either way.' },
    time: { say: 'A series whose neighbours are alike. Random folds say 0.87, folds that only look back say 13.6. The error on the values that really came next was 12.3.', good: 'Asks the question that will be asked in use: what comes next?', bad: 'Early rounds have little to learn from, and the single estimate swings a lot.' },
    nested: { say: 'Eleven degrees times five penalties make 55 models. The best of their scores is 0.18 on average, the chosen model really has 0.21. The nested estimate is 0.24, a little strict, since it learns from fewer rows.', good: 'The only fair number when a choice was made on the same rows.', bad: 'With five outer and five inner folds it is 25 times the work for each candidate. And it judges the procedure, it names no single model.' },
    leak: { say: '1,000 columns of pure chance and classes like the toss of a coin. With 20 columns chosen before the cut, 7 % of the held-out answers are wrong. Chosen inside each round, it is about 52 %, no better than guessing.', good: 'A cheap test for your own work: shuffle the classes, run everything again, and the score has to fall to chance.', bad: 'Nothing warns you. The folds are clean, the code runs, and the score is false.' },
  },
  cost: { train: 'O(kT)', predict: t`\text{the model alone}`, memory: 'O(n)', say: 'T is the cost of one training. Ten folds cost ten trainings, nested folds k times the inner folds times the number of candidates. All rounds can run side by side. For linear models the shortcut needs one training in all.' },
  good: [
    'Every row learns and every row judges, which matters most when there are few rows.',
    'It works with any model, and with any measure that can be taken on the rows held out.',
    'The folds also show how much the result depends on the rows that happened to be there.',
  ],
  bad: [
    'It costs as many trainings as there are folds. For large networks one held-out part has to do.',
    'The estimate is for models made from fewer rows than the final one, so it is a bit strict. With 200 rows in place of 50 the two nearly agree.',
    'It believes that new rows come from the same source as the old ones. Where the world changes, it can\'t know.',
  ],
  mistakes: [
    'Choosing columns, scaling or filling gaps with all rows before the cut. Everything that learns from rows belongs inside the round.',
    'Random folds for rows in time, or for several rows of the same person or machine. Near twins then sit on both sides.',
    'Reporting the best score out of many candidates as the error to expect.',
    'Taking the spread between folds as an error bar. The folds share rows, so it is mostly too small: twice that spread missed the true error in 16 of 100 sets, not in 5.',
    'Keeping one of the k models for use. They were made to judge: train once more on all rows.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(0)
n, d, alpha = 60, 3, 1.0
X = rng.normal(size=(n, d))
y = 1 + X @ np.array([2.0, -1.0, 0.5]) + rng.normal(size=n)

A = np.column_stack([np.ones(n), X])
D = np.diag([0.0] + [alpha] * d)               # the fixed number stays free
fit = lambda A, y: np.linalg.solve(A.T @ A + D, A.T @ y)

# The long way: n trainings, each without one row
left_out = np.empty(n)
for i in range(n):
    rest = np.arange(n) != i
    left_out[i] = y[i] - A[i] @ fit(A[rest], y[rest])

# The shortcut: one training, every error divided by 1 - h
error = y - A @ fit(A, y)
h = np.einsum('ij,ji->i', A, np.linalg.solve(A.T @ A + D, A.T))
short = error / (1 - h)
print('greatest difference:', np.abs(left_out - short).max())
print('error on rows learned from:', np.mean(error ** 2).round(3))
print('cross-validated error:     ', np.mean(short ** 2).round(3))

answer = short`,
    library: `import numpy as np
from sklearn.linear_model import Ridge
from sklearn.model_selection import LeaveOneOut, cross_val_predict

rng = np.random.default_rng(0)
n, d, alpha = 60, 3, 1.0
X = rng.normal(size=(n, d))
y = 1 + X @ np.array([2.0, -1.0, 0.5]) + rng.normal(size=n)

guess = cross_val_predict(Ridge(alpha=alpha), X, y, cv=LeaveOneOut())
print('cross-validated error:', np.mean((y - guess) ** 2).round(3))

answer = y - guess`,
    way: 'loo',
    gives: 'errors',
    same: 'exact',
    near: 1e-9,
  },
  stage: { sets: [], way: 'kfold', views: ['plane', 'matrix', 'bars:folds', 'bars:again', 'values'], params: {}, names: { classes: ['class 0', 'class 1'], values: { loss: 'Error on rows learned from', held: 'Held-out error', truth: 'True error', plain: 'Plain folds', random: 'Random folds', best: 'Best score', leak: 'With the leak' } } },
  large: null,
  related: ['regularisation', 'early-stopping', 'ridge-regression', 'k-nearest-neighbours', 'linear-discriminant-analysis', 'exponential-smoothing'],
  sources: [
    { title: 'S. Arlot, A. Celisse: A survey of cross-validation procedures for model selection (2009)', url: 'https://arxiv.org/abs/0907.4728' },
    { title: 'Y. Bengio, Y. Grandvalet: No unbiased estimator of the variance of k-fold cross-validation (2004)', url: 'https://www.jmlr.org/papers/v5/grandvalet04a.html' },
    { title: 'G. Cawley, N. Talbot: On over-fitting in model selection and subsequent selection bias in performance evaluation (2010)', url: 'https://www.jmlr.org/papers/v11/cawley10a.html' },
    { title: 'C. Ambroise, G. McLachlan: Selection bias in gene extraction on the basis of microarray gene-expression data (2002)', url: 'https://doi.org/10.1073/pnas.102102699' },
    { title: 'scikit-learn: Cross-validation, evaluating estimator performance', url: 'https://scikit-learn.org/stable/modules/cross_validation.html' },
    { title: 'scikit-learn: Common pitfalls, data leakage', url: 'https://scikit-learn.org/stable/common_pitfalls.html#data-leakage' },
    { title: 'Forecasting: Principles and Practice, time series cross-validation', url: 'https://otexts.com/fpp3/tscv.html' },
  ],
};
