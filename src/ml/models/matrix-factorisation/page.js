const t = String.raw;

export default {
  slug: 'matrix-factorisation',
  title: 'Matrix factorisation',
  also: ['Collaborative filtering', 'Latent factor model'],
  family: 'reduction',
  level: 2,
  about: 'Fills the holes in a table of ratings by giving every person and every film a few hidden numbers.',
  idea: [
    'Sixty people gave stars to some of forty films. Most of the table is empty. What would Yara give a film that she has not seen? Nobody tells the model what the films are about. It has only the stars.',
    'It gives each person a short list of numbers, the tastes, and each film a list of the same length. Where both lists point the same way, the person likes the film. Multiply and add, and you have a guess for every pair, also for the empty places.',
    'The lists begin as small random numbers. They are moved until the guesses match the known stars. What the numbers mean nobody decides. Here one direction turns out to be chases and the other love stories, because that is what splits the ratings.',
    'Two more numbers help: some people give more stars than others, and some films please nearly everybody. So each person and each film has a level of its own besides the tastes.',
  ],
  phases: [
    { id: 'start', title: 'A table full of holes', say: 'The known stars on one side, the guesses of the model on the other. With lists near zero every guess is just the mean of all stars.', eq: ['model', 'goal'] },
    { id: 'error', title: 'Look at one rating', say: 'Draw one known rating and compare it with the guess. The difference is the error of this pair.', eq: ['error'], ways: ['sgd'] },
    { id: 'nudge', title: 'Move two lists a little', say: 'The person moves towards the film where the stars were too low a guess, and away from it where they were too high. The film does the same with the person. Nobody else moves.', eq: ['nudge'], ways: ['sgd'] },
    { id: 'people', title: 'Solve all people', say: 'While the films stand still, the best list of a person is the answer of a small linear system made from her own ratings. All people are solved at once.', eq: ['people'], ways: ['als'] },
    { id: 'films', title: 'Solve all films', say: 'Now the people stand still and each film gets its best list, from the stars it was given.', eq: ['films'], ways: ['als'] },
    { id: 'downhill', title: 'Let all pull together', say: 'Every known rating pulls at its two lists, and all lists move at the same time along the sum of the pulls. If a step would raise the error it is taken back and halved.', eq: ['downhill'], ways: ['flow'] },
    { id: 'turn', title: 'Turn the directions', say: 'The axes of taste can be turned without changing a single guess. They are turned so that the first holds the most, and the table is sorted by it. Now the pattern can be seen.', eq: ['turn'] },
  ],
  math: [
    { id: 'model', title: 'The guess', tex: t`\hat r_{ui} = \mu + b_u + c_i + \sum_{f=1}^{k} p_{uf}\, q_{if}`, say: 'The mean, plus the two levels, plus taste times taste. A guess outside of the stars is brought back to the nearest one.', signs: [[t`\hat r_{ui}`, 'guess for person u and film i'], [t`\mu`, 'mean of all known ratings'], ['b_u', 'level of person u'], ['c_i', 'level of film i'], ['p_{uf}', 'how much person u cares for taste f'], ['q_{if}', 'how much film i has of taste f'], ['k', 'number of tastes']] },
    { id: 'goal', title: 'What is made small', tex: t`\begin{gathered} J = \frac{1}{n} \sum_{(u,i) \text{ known}} \tfrac{1}{2} \Big[ (r_{ui} - \hat r_{ui})^2 \\[4pt] {} + \lambda \big( b_u^2 + c_i^2 + \lVert p_u \rVert^2 + \lVert q_i \rVert^2 \big) \Big] \end{gathered}`, say: 'Only known pairs count, an empty place is not a zero. The second part pulls every list towards the middle, once for each of its ratings.', signs: [['r_{ui}', 'the stars that person u gave film i'], [t`\lambda`, 'strength of the pull to the middle'], ['n', 'number of known ratings'], ['p_u, q_i', 'the two lists']] },
    { id: 'error', title: 'The error of one pair', tex: t`e_{ui} = r_{ui} - \hat r_{ui}`, say: 'Positive: the guess was too low.', signs: [['e_{ui}', 'error of this pair'], ['r_{ui}', 'the true stars'], [t`\hat r_{ui}`, 'the guess']] },
    { id: 'nudge', title: 'Stochastic gradient descent', tex: t`\begin{gathered} p_u \leftarrow p_u + \eta\, (e_{ui}\, q_i - \lambda\, p_u) \\[4pt] q_i \leftarrow q_i + \eta\, (e_{ui}\, p_u - \lambda\, q_i) \end{gathered}`, say: 'The slope of a single term of the sum. The levels move in the same way, with 1 in the place of the other list.', signs: [[t`\eta`, 'learning rate'], ['e_{ui}', 'error of this pair'], ['p_u', 'tastes of the person. The number shown is the first one'], ['q_i', 'tastes of the film'], [t`\lambda`, 'pull towards zero']] },
    { id: 'people', title: 'Alternating least squares, people', tex: t`\begin{gathered} A_u = \sum_{i \in R_u} z_i z_i^\top + \lambda\, n_u I, \quad z_i = \begin{pmatrix} q_i \\ 1 \end{pmatrix} \\[4pt] \begin{pmatrix} p_u \\ b_u \end{pmatrix} = A_u^{-1} \sum_{i \in R_u} z_i\, (r_{ui} - \mu - c_i) \end{gathered}`, say: 'A ridge regression for each person: her ratings are the answers, the lists of the films she rated are the columns.', signs: [['p_u', 'tastes of person u'], ['b_u', 'her level'], ['n_u', 'number of her ratings'], ['R_u', 'the films she rated'], ['A_u', 'the small matrix of her films'], ['z_i', 'list of film i with a 1 at the end']] },
    { id: 'films', title: 'Alternating least squares, films', tex: t`\begin{gathered} B_i = \sum_{u \in R_i} y_u y_u^\top + \lambda\, n_i I, \quad y_u = \begin{pmatrix} p_u \\ 1 \end{pmatrix} \\[4pt] \begin{pmatrix} q_i \\ c_i \end{pmatrix} = B_i^{-1} \sum_{u \in R_i} y_u\, (r_{ui} - \mu - b_u) \end{gathered}`, say: 'The same with the parts exchanged. All systems of one side are independent, so they can be solved on many machines at once.', signs: [['q_i', 'tastes of film i'], ['c_i', 'its level'], ['n_i', 'number of its ratings'], ['R_i', 'the people who rated it'], ['B_i', 'the small matrix of its people'], ['y_u', 'list of person u with a 1 at the end']] },
    { id: 'downhill', title: 'One step for all', tex: t`\begin{gathered} P \leftarrow P + \eta\, (E Q - \lambda N P) \\[4pt] Q \leftarrow Q + \eta\, (E^\top P - \lambda M Q) \\[4pt] t = \textstyle\sum \eta \end{gathered}`, say: 'The errors of all known pairs in one table E, with 0 where nothing is known. This is an Euler step along the differential equation below.', signs: [[t`\eta`, 'length of this step'], ['t', 'time of the flow so far'], ['E', 'table of the errors'], ['N, M', 'number of ratings of each person and of each film, on a diagonal']] },
    { id: 'turn', title: 'Any turn gives the same guesses', tex: t`\begin{gathered} (P V^\top)(Q V^\top)^\top = P V^\top V Q^\top = P Q^\top \\[4pt] P Q^\top = s_1 u_1 v_1^\top + s_2 u_2 v_2^\top + \dots \end{gathered}`, say: 'So a single taste number means nothing by itself. The strengths s, the singular values of the product, don\'t depend on the turn.', signs: [['V', 'a turn or a mirror: V transposed times V is the unit matrix'], ['s_1', 'strength of the strongest taste'], ['s_2', 'strength of the second one'], ['u_1, v_1', 'the first taste of all people and of all films, each of length 1']] },
    { id: 'you', title: 'A new person', tex: t`\begin{gathered} A = \sum_{i \in R} z_i z_i^\top + \lambda\, \lvert R \rvert\, I \\[4pt] \begin{pmatrix} p_{\text{you}} \\ b_{\text{you}} \end{pmatrix} = A^{-1} \sum_{i \in R} z_i\, (r_i - \mu - c_i) \end{gathered}`, say: 'Your own stars need no new training. The films stay where they are, and one small system gives your list. Without any rating it is zero, and you get what most people like.', signs: [['R', 'the films you rated'], ['r_i', 'your stars for film i'], ['z_i', 'list of that film with a 1 at the end']] },
  ],
  derive: [
    { tex: t`\begin{gathered} J_{ui} = \tfrac{1}{2} \big( r_{ui} - \mu - b_u - c_i - p_u^\top q_i \big)^2 \\[4pt] {} + \tfrac{\lambda}{2} \big( b_u^2 + c_i^2 + \lVert p_u \rVert^2 + \lVert q_i \rVert^2 \big) \end{gathered}`, say: 'Take one term of the sum, the part of one known pair.' },
    { tex: t`\begin{gathered} \frac{\partial J_{ui}}{\partial p_{uf}} = -e_{ui}\, q_{if} + \lambda\, p_{uf}, \\[10pt] \frac{\partial J_{ui}}{\partial q_{if}} = -e_{ui}\, p_{uf} + \lambda\, q_{if} \end{gathered}`, say: 'Chain rule: the half cancels the 2 of the square, and the inside has the derivative minus q or minus p. One step against this slope is the rule of stochastic gradient descent.' },
    { tex: t`\frac{\partial J_{ui}}{\partial b_u} = -e_{ui} + \lambda\, b_u, \qquad \frac{\partial J_{ui}}{\partial c_i} = -e_{ui} + \lambda\, c_i`, say: 'The levels are like a taste whose partner is always 1.' },
    { tex: t`\begin{gathered} n \frac{\partial J}{\partial x_u} = \sum_{i \in R_u} \big( z_i^\top x_u - (r_{ui} - \mu - c_i) \big) z_i + \lambda\, n_u x_u, \\[4pt] x_u = \begin{pmatrix} p_u \\ b_u \end{pmatrix} \end{gathered}`, say: 'Both lists unknown at once make a product of unknowns, and J can have several valleys. With the films held still it is a plain square in the list of each person, and the people don\'t touch each other.' },
    { tex: t`\begin{gathered} \frac{\partial J}{\partial x_u} = 0 \\[4pt] \Longrightarrow\; \Big( \sum_{i \in R_u} z_i z_i^\top + \lambda\, n_u I \Big) x_u = \sum_{i \in R_u} (r_{ui} - \mu - c_i)\, z_i \end{gathered}`, say: 'Set the slope to zero. The matrix is positive definite for λ above 0, so there is exactly one answer, even for a person with a single rating.' },
    { tex: t`J(x^{(m+1)}, y^{(m+1)}) \le J(x^{(m+1)}, y^{(m)}) \le J(x^{(m)}, y^{(m)})`, say: 'Each half finds the lowest point of its side, so J can only fall. Without a learning rate, and without the risk of a step that is too long.' },
    { tex: t`\min_{P Q^\top = A} \; \tfrac{1}{2} \big( \lVert P \rVert^2 + \lVert Q \rVert^2 \big) = \sum_f s_f(A)`, say: 'What the pull to the middle really does, for a complete table: the sum of squares at its best is the sum of the singular values. Like in the lasso weak ones become exactly zero. That is why many tastes do no harm when λ is large enough.' },
    { tex: t`\begin{gathered} P = U \operatorname{diag}(p), \quad Q = V \operatorname{diag}(q), \quad A = U \operatorname{diag}(\sigma)\, V^\top \\[4pt] \frac{dp}{dt} = (\sigma - pq)\, q, \qquad \frac{dq}{dt} = (\sigma - pq)\, p \end{gathered}`, say: 'Now let time run, for a complete table without the pull. If the lists begin along the directions U and V of the table itself, they stay there, and each taste has its own two small equations.' },
    { tex: t`\frac{d(pq)}{dt} = (\sigma - pq)(p^2 + q^2), \qquad \frac{d(p^2 - q^2)}{dt} = 0`, say: 'Product rule. The difference of the squares never changes. With p = q at the start, p² + q² is 2pq, and for s = pq this is ds/dt = 2s(σ − s), the equation of the S-curve below.' },
  ],
  flow: {
    tex: t`\begin{gathered} \frac{dP}{dt} = E Q - \lambda N P, \quad \frac{dQ}{dt} = E^\top P - \lambda M Q \\[6pt] \text{no pull, no holes:}\quad \frac{ds}{dt} = 2 s\, (\sigma - s) \\[6pt] s(t) = \frac{\sigma}{1 + (\sigma / s_0 - 1)\, e^{-2 \sigma t}} \end{gathered}`,
    say: 'All lists flow downhill together, at the speed of the slope of the summed error. For a complete table without the pull the equation is solved, if the start is balanced and already points along the directions of the table: each singular value s of the product grows from its small start s₀ to the value σ of the table along an S-shaped curve. At first nearly nothing happens, then it rises at once, and a strong taste comes long before a weak one. A random start has to turn first, so it follows the curve only roughly. Watch the strengths in the picture: even with holes one taste rises after the other. Stopping early therefore means fewer tastes. Without the pull the difference PᵀP − QᵀQ never changes, so two sides that begin small stay almost equally long. The arrows show one person while all films stand still. Then the equation is linear, she runs to her rest point like an exponential, and alternating least squares jumps there at once.',
    signs: [['E', 'errors of the known pairs, 0 elsewhere'], ['s', 'a singular value of P times Q transposed'], [t`\sigma`, 'the same singular value of the table itself'], ['s_0', 'its value at the start'], ['N, M', 'numbers of ratings on a diagonal']],
    view: 'flow',
  },
  ways: {
    sgd: { say: 'One known rating after the other, in a new random order each round. Simon Funk made it famous with the Netflix prize in 2006.', good: 'Each step is tiny and needs only one rating, so new ratings can be learned as they come in.', bad: 'The learning rate decides. After 30 rounds its typical error on new pairs was 0.89 stars, where alternating least squares had 0.43 (means of 12 seeds). It needed 100 rounds to come close, with 0.45.' },
    als: { say: 'Films still, people solved. People still, films solved. Each half is an exact answer.', good: 'No learning rate, and after 30 rounds it is at the end. The systems of one side can be shared among many machines.', bad: 'Its long jumps can end in a side valley. With only 400 ratings 589 of 1,000 random starts reached the deepest one. Going slowly is no cure: the full descent got there 618 times.' },
    flow: { say: 'The slope of the whole sum decides each step, and the step length looks after itself.', good: 'The error falls in every round, and the path follows the differential equation closely.', bad: 'Every step has to go over all ratings, and the plateau at the start takes a while.' },
  },
  cost: { train: t`O(r\,n\,k)`, predict: t`O(k)`, memory: t`O(n + (U + I)\,k)`, say: 'r rounds over n ratings. Alternating least squares needs n k² plus (U + I) k³ for each round, with U people and I films. 200,000 ratings with 3 tastes and 30 rounds took at most two seconds where this was measured, whichever way.' },
  good: [
    'Tables with many holes where rows and columns hang together: films, books, songs, products.',
    'It needs no description of the things, only who liked what.',
    'A new person is placed at once by a small system of k + 1 equations.',
    'The lists are useful by themselves: films with similar lists please the same people.',
  ],
  bad: [
    'A new film without ratings has no list, and a new person only gets what everybody likes.',
    'Ratings are not missing by chance: people rate what they chose to see. So the guesses for the rest tend to be too friendly.',
    'The tastes have no names, and they can be turned in any direction.',
  ],
  mistakes: [
    'Filling the empty places with zeros. Then the model learns that nobody likes what nobody has seen.',
    'Starting with zeros. Both slopes are products with the other list, so the tastes never move and only the levels learn. Small random numbers are needed.',
    'Taking many tastes with hardly any pull. With 5 tastes and λ = 0.001 the error is 0.10 stars on the known pairs and 0.94 on new ones. With 2 tastes and λ = 0.05 it is 0.27 and 0.43 (means of 12 seeds).',
    'Trusting a single start when ratings are few. With 400 instead of 900 ratings, 2 tastes and λ = 0.05 only about 59 of 100 random starts reached the deepest valley. Try another seed and compare the error.',
    'Leaving out the levels. Without them the error on new pairs grows from 0.43 to 0.63 stars, because the tastes have to do their work too.',
    'Being pleased too early. Saying the mean every time is 1.17 stars off here, the two levels alone 1.15. A model has to be compared with those.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(5)
U, I, k, lam = 40, 25, 2, 0.05
table = 3 + rng.normal(size=(U, k)) @ rng.normal(size=(I, k)).T + rng.normal(0, 0.2, (U, I))
known = rng.random((U, I)) < 0.5                  # half of the table is empty
u, i = np.nonzero(known)
X, y = np.column_stack([u, i]), table[u, i]

mu = y.mean()
R = np.zeros((U, I))
R[u, i] = y - mu
Q, c = 0.1 * rng.normal(size=(I, k)), np.zeros(I)

def solve(R, known, Q, c):
    # one small system for each row, the other side stands still
    Z, out = np.column_stack([Q, np.ones(len(Q))]), []
    for r, has in zip(R, known):
        A = Z[has].T @ Z[has] + lam * has.sum() * np.eye(k + 1)
        out.append(np.linalg.solve(A, Z[has].T @ (r[has] - c[has])))
    out = np.array(out)
    return out[:, :k], out[:, k]

for _ in range(500):
    P, b = solve(R, known, Q, c)
    Q, c = solve(R.T, known.T, P, b)

guess = np.clip(mu + b[:, None] + c + P @ Q.T, y.min(), y.max())
print('typical error, known pairs:', np.sqrt(np.mean((guess - table)[known] ** 2)).round(3))
print('typical error, empty places:', np.sqrt(np.mean((guess - table)[~known] ** 2)).round(3))

answer = guess[u, i]`,
    library: `import numpy as np
import torch

rng = np.random.default_rng(5)
U, I, k, lam = 40, 25, 2, 0.05
table = 3 + rng.normal(size=(U, k)) @ rng.normal(size=(I, k)).T + rng.normal(0, 0.2, (U, I))
known = rng.random((U, I)) < 0.5
u, i = np.nonzero(known)
X, y = np.column_stack([u, i]), table[u, i]

r, mu = torch.tensor(y), y.mean()
torch.manual_seed(0)
P, Q = (torch.nn.Parameter(0.1 * torch.randn(n, k, dtype=torch.float64)) for n in (U, I))
b, c = (torch.nn.Parameter(torch.zeros(n, dtype=torch.float64)) for n in (U, I))
search = torch.optim.LBFGS([P, Q, b, c], max_iter=5000, max_eval=10000, tolerance_grad=1e-10, tolerance_change=1e-15, line_search_fn='strong_wolfe')

def guess():
    return mu + b[u] + c[i] + (P[u] * Q[i]).sum(1)

def closure():
    search.zero_grad()
    size = b[u] ** 2 + c[i] ** 2 + (P[u] ** 2).sum(1) + (Q[i] ** 2).sum(1)
    loss = ((r - guess()) ** 2 + lam * size).sum() / 2
    loss.backward()
    return loss

search.step(closure)
answer = guess().detach().numpy().clip(y.min(), y.max())
print('typical error, known pairs:', np.sqrt(np.mean((answer - y) ** 2)).round(3))`,
    libraryName: 'PyTorch',
    way: 'als',
    params: { tastes: 2, lambda: 0.05, rounds: 1000 },
    same: 'exact',
    near: 1e-5,
  },
  stage: { sets: ['ratings'], set: 'ratings', way: 'als', views: ['matrix', 'matrix:known', 'plane', 'bars', 'series', 'flow', 'values'], params: { tastes: 2, lambda: 0.05, person: 59 }, names: { class: 'Kind', classes: ['Person', 'Film'], values: { loss: 'Error with the pull', error: 'Typical error in stars' } } },
  large: null,
  related: ['pca', 'word-embeddings', 'autoencoder', 'stochastic-gradient-descent', 'regularisation', 'ridge-regression'],
  sources: [
    { title: 'Y. Koren, R. Bell, C. Volinsky: Matrix factorization techniques for recommender systems (2009)', url: 'https://doi.org/10.1109/MC.2009.263' },
    { title: 'S. Funk: Netflix update, try this at home (2006)', url: 'https://sifter.org/~simon/journal/20061211.html' },
    { title: 'Y. Zhou and others: Large-scale parallel collaborative filtering for the Netflix prize (2008)', url: 'https://doi.org/10.1007/978-3-540-68880-8_32' },
    { title: 'A. Saxe, J. McClelland, S. Ganguli: Exact solutions to the nonlinear dynamics of learning in deep linear neural networks (2013)', url: 'https://arxiv.org/abs/1312.6120' },
  ],
};
