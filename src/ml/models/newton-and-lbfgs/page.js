const t = String.raw;

export default {
  slug: 'newton-and-lbfgs',
  title: 'Newton, Gauss-Newton and L-BFGS',
  also: ['Newton\'s method', 'Gauss-Newton', 'BFGS', 'L-BFGS', 'Second-order methods', 'Quasi-Newton methods'],
  family: 'training',
  level: 3,
  about: 'Steps that know how the ground bends: few rounds, each with more work than one of plain descent.',
  idea: [
    'Plain descent only feels how steep the ground is. Newton\'s method also asks how the ground bends, lays the parabola with this slope and this bend under its feet, and goes straight to its lowest point. If the ground is a parabola, one step is enough.',
    'Far from the goal the parabola can be quite wrong. So a line search checks each step and shortens it until the loss really falls.',
    'The bend is a table with one number for each pair of weights. With a million weights that is a million times a million. Gauss-Newton builds it from first derivatives only, BFGS guesses it from the steps already made, and L-BFGS keeps only the last few steps and no table at all.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'All methods stand at the same place, and the loss there is worked out.', eq: ['model'] },
    { id: 'measure', title: 'Measure slope and bend', say: 'The gradient gives the slope. Newton and Gauss-Newton also fill the table of the bend. BFGS and L-BFGS measure the slope only.', eq: ['model', 'slope', 'gauss'] },
    { id: 'direction', title: 'Find the direction', say: 'Newton solves a system of equations. BFGS multiplies its guessed table with the slope, and L-BFGS runs twice over its remembered steps. Where the ground bends downwards, the way with the line search first adds a number to the diagonal.', eq: ['newton', 'gauss', 'guess', 'loops'] },
    { id: 'search', title: 'Try the length', say: 'The full step is tried first. If the loss doesn\'t fall enough, the step is made shorter.', eq: ['armijo', 'wolfe'], ways: ['damped', 'gauss', 'bfgs', 'lbfgs'] },
    { id: 'step', title: 'Step', say: 'The weights move, and the loss is compared with the one before. Near the goal the number of right digits about doubles in each round of Newton.', eq: ['newton', 'length'] },
    { id: 'learn', title: 'Learn the bend', say: 'How far did we go, and how much did the slope change on the way? This pair says how the ground bends along the step, and the guess is mended with it.', eq: ['bfgs', 'secant'], ways: ['bfgs', 'lbfgs'] },
    { id: 'done', title: 'End', say: 'The slope is zero, the rounds are used up, or a step without a line search has flown away.', eq: ['model'] },
  ],
  math: [
    { id: 'model', title: 'The parabola under your feet', tex: t`L(\theta + p) \approx L(\theta) + \nabla L(\theta)^\top p + \tfrac12\, p^\top H\, p, \qquad H_{ij} = \frac{\partial^2 L}{\partial\theta_i\, \partial\theta_j}`, say: 'Height, slope and bend at one place, and from these a parabola. It is right close by and may be wrong far away.', signs: [['L', 'the loss'], [t`\theta`, 'the weights'], ['p', 'a step'], [t`\nabla L`, 'the gradient, one slope for each weight'], ['H', 'Hessian, the table of second derivatives']] },
    { id: 'slope', title: 'The slope', tex: t`\nabla L(\theta) = \left( \frac{\partial L}{\partial\theta_1}, \dots, \frac{\partial L}{\partial\theta_n} \right)^{\!\top}`, say: 'BFGS and L-BFGS work out nothing else. Everything they know about the bend comes from how this slope changes.', signs: [[t`\nabla L`, 'the gradient at this place'], ['n', 'number of weights']] },
    { id: 'newton', title: 'Newton\'s step', tex: t`H\, p = -\nabla L(\theta), \qquad \theta \leftarrow \theta + t\, p`, say: 'To the lowest point of the parabola. Newton with whole steps always has t = 1. Solving the system takes about n³/3 operations with the method of Cholesky.', signs: [['p', 'the step'], ['t', 'its length, 1 is the whole step'], [t`\theta`, 'the weights'], ['H', 'the Hessian at this place']] },
    { id: 'gauss', title: 'The step of Gauss-Newton', tex: t`L = \tfrac12 \lVert r(\theta) \rVert^2, \quad \nabla L = J^\top r, \quad H \approx J^\top J, \qquad J^\top J\, p = -\nabla L`, say: 'For sums of squared errors a good part of the bend comes for free: it needs only the first derivatives of the errors. This table never bends downwards.', signs: [['r', 'the errors, one for each row'], ['J', 'Jacobian, the derivative of each error by each weight'], [t`\nabla L`, 'the gradient'], ['p', 'the step']] },
    { id: 'armijo', title: 'When the loss falls enough', tex: t`L(\theta + t\, p) \le L(\theta) + 10^{-4}\, t\, \nabla L(\theta)^\top p, \qquad \text{else } t \leftarrow \tfrac12 t`, say: 'The slope promises a fall. One ten thousandth of it has to come true, else the step is halved. Close to the goal the first try, t = 1, nearly always passes.', signs: [['t', 'length of the step'], ['L', 'the loss'], ['p', 'the direction']] },
    { id: 'wolfe', title: 'And when the slope has become flat enough', tex: t`L(\theta + t\, p) \le L(\theta) + 10^{-4}\, t\, \nabla L(\theta)^\top p, \qquad \left| \nabla L(\theta + t\, p)^\top p \right| \le 0.9\, \left| \nabla L(\theta)^\top p \right|`, say: 'BFGS and L-BFGS ask for more: the slope along the step has to shrink too. Only then does the step show a bend that goes upwards, and only then is there something to learn.', signs: [['t', 'length of the step'], ['L', 'the loss'], ['p', 'the direction']] },
    { id: 'length', title: 'The step with its length', tex: t`\theta_{k+1} = \theta_k + t\, p`, say: 'Direction and length are found one after the other.', signs: [[t`\theta`, 'the weights'], ['t', 'the length that was found'], ['p', 'the direction']] },
    { id: 'secant', title: 'What one step tells about the bend', tex: t`s = \theta_{k+1} - \theta_k, \qquad y = \nabla L(\theta_{k+1}) - \nabla L(\theta_k), \qquad M_{k+1}\, y = s`, say: 'This is the secant condition. The Hessian turns a step into the change of the slope, so its inverse turns the change back into the step. The new guess has to do the same for the last pair.', signs: [['s', 'the last step'], ['y', 'how much the slope changed over it'], ['M', 'guess of the inverse of the Hessian']] },
    { id: 'bfgs', title: 'Mending the guess', tex: t`M \leftarrow \left( I - \rho\, s y^\top \right) M \left( I - \rho\, y s^\top \right) + \rho\, s s^\top, \qquad \rho = \frac{1}{y^\top s}`, say: 'Along y the old guess is taken out and the new knowledge put in. At the goal of Rosenbrock\'s valley the guess was (0.513, 1.02; 1.02, 2.05), and the true inverse is (0.5, 1; 1, 2.005).', signs: [['M', 'guess of the inverse Hessian, at first a multiple of I'], ['s', 'the last step'], ['y', 'the change of the slope'], ['I', 'the table that changes nothing, ones on the diagonal']] },
    { id: 'guess', title: 'The direction of BFGS', tex: t`p = -M\, \nabla L(\theta)`, say: 'One multiplication, no system to solve: about n² operations.', signs: [['p', 'the direction'], ['M', 'guess of the inverse Hessian']] },
    { id: 'loops', title: 'The two loops of L-BFGS', tex: t`\begin{aligned} q &= \nabla L; \quad \text{newest to oldest: } \alpha_i = \rho_i\, s_i^\top q, \;\; q \leftarrow q - \alpha_i\, y_i \\ r &= \frac{s_k^\top y_k}{y_k^\top y_k}\, q; \quad \text{oldest to newest: } r \leftarrow r + s_i \left( \alpha_i - \rho_i\, y_i^\top r \right) \\ p &= -r \end{aligned}`, say: 'The same product M∇L, but M is never written down. With m pairs it takes about 4mn multiplications. In our check with 30 weights and 12 pairs the two loops and the whole table gave the same to 2e-16.', signs: [['p', 'the direction'], ['s_i, y_i', 'the remembered pairs, at most m'], [t`\alpha_i`, 'kept from the first loop for the second'], [t`\rho_i`, 'one divided by the product of y and s']] },
  ],
  derive: [
    { tex: t`\frac{\partial}{\partial p} \left( \nabla L^\top p + \tfrac12\, p^\top H p \right) = \nabla L + H p = 0 \;\Longrightarrow\; p = -H^{-1} \nabla L`, say: 'The parabola is lowest where its own slope is zero. That is a system of linear equations for the step.' },
    { tex: t`\nabla L^\top p = -\nabla L^\top H^{-1} \nabla L < 0 \quad\text{if } z^\top H z > 0 \;\; \forall z \ne 0, \qquad \text{else } H \leftarrow H + \tau I`, say: 'This step leads downhill only where the ground bends upwards in every direction. Elsewhere Newton walks to a saddle or to a hilltop. Adding τ to the diagonal lifts all bends until the system is safe; a very large τ gives plain descent.' },
    { tex: t`0 = L'(\theta^*) = L'(\theta) + L''(\theta)\, e + \tfrac12 L'''(\xi)\, e^2, \quad e = \theta^* - \theta \;\Longrightarrow\; e_{\text{new}} = e + \frac{L'(\theta)}{L''(\theta)} = -\frac{L'''(\xi)}{2\, L''(\theta)}\, e^2`, say: 'How good is the step? For one weight, the Taylor series around the present place says: the new error is the square of the old one times a constant. On Rosenbrock\'s valley the last distances were 0.0012, 0.0000027 and 0.00000000014.' },
    { tex: t`\frac{\partial}{\partial\theta}\, \tfrac12 \sum_i r_i^2 = J^\top r, \qquad H = J^\top J + \sum_i r_i\, \nabla^2 r_i`, say: 'For a sum of squares the chain rule gives the slope, and once more the bend. Gauss-Newton leaves the second part out. It is small if the errors are small or nearly linear in the weights, and zero for a linear model.' },
    { tex: t`y = \nabla L(\theta + s) - \nabla L(\theta) = \left( \int_0^1 H(\theta + \tau s)\, d\tau \right) s`, say: 'Now without second derivatives. The change of the slope over a step is the mean Hessian on the way times the step. This is exact for every smooth loss, and it is why M y = s is asked for.' },
    { tex: t`M_{+}\, y = (I - \rho\, s y^\top)\, M\, (y - \rho\, y\, s^\top y) + \rho\, s\, s^\top y = s, \qquad \rho\, s^\top y = 1`, say: 'The update of BFGS fulfils the condition: the bracket on the right becomes zero, and the last part is s. Of all symmetric tables that do so it is the closest one to the old guess, in a measure weighted by the mean Hessian.' },
    { tex: t`z^\top M_{+}\, z = w^\top M\, w + \rho\, (s^\top z)^2 > 0, \quad w = z - \rho\, y\, (s^\top z), \qquad y^\top s \ge (1 - 0.9)\, t\, \lvert \nabla L^\top p \rvert > 0`, say: 'If M bends upwards, the new one does too, as long as ρ is above zero. The Wolfe condition on the slope makes sure of that. So every direction of BFGS leads downhill.' },
    { tex: t`M_{+}\, g = V^\top M\,(V g) + \rho\, s\,(s^\top g), \qquad V g = g - \alpha\, y, \quad \alpha = \rho\, s^\top g`, say: 'To apply the new table to g, only vectors are needed: take α times y away, apply the old table, and repair the result with s. This holds for any vector g, so the same trick works for the old table, and for the one before.' },
    { tex: t`V^\top r + \alpha\, s = r - \rho\, s\,(y^\top r) + \alpha\, s = r + s\,(\alpha - \beta), \qquad \beta = \rho\, y^\top r`, say: 'Unrolled over m pairs, the first part runs from the newest pair back to the oldest, the second part forward again. In the middle stands a first guess, a multiple of I. These are the two loops.' },
  ],
  flow: {
    tex: t`\frac{d\theta}{dt} = -H(\theta)^{-1}\, \nabla L(\theta) \quad\Longrightarrow\quad \frac{d}{dt} \nabla L(\theta(t)) = H\, \frac{d\theta}{dt} = -\nabla L \quad\Longrightarrow\quad \nabla L(\theta(t)) = e^{-t}\, \nabla L(\theta_0)`,
    say: 'Make Newton\'s steps smaller and smaller and you get Newton\'s flow. Along it every part of the slope shrinks by the same factor, e to the power of −t, on any loss and in any direction. In the gradient flow each direction has its own pace, and a flat one takes forever. In the picture the two lines of Newton\'s flow therefore lie on top of each other, and those of the gradient flow don\'t. Newton\'s method is Euler\'s method with the step 1, the line search makes that step shorter. On Rosenbrock\'s valley the equation can be solved by hand: from the usual start a(t) = (1 − 107.8 e⁻ᵗ)/(1 + 88 e⁻ᵗ) and b(t) = a(t)² − 0.44 e⁻ᵗ. Our numerical solution agrees to 1.5e-7. The equation ends where H can\'t be inverted, and it also runs into saddles and hilltops, because the slope is zero there too. Gauss-Newton has a flow of its own: with as many errors as weights the errors themselves shrink like e to the power of −t.',
    signs: [['t', 'time of the flow, a whole Newton step is 1'], [t`\theta_0`, 'the start'], [t`e^{-t}`, 'the part of the first slope that is left'], ['H', 'the Hessian at the present place']],
    view: 'series:left',
  },
  ways: {
    damped: { say: 'Newton\'s direction with a line search, and a lifted diagonal where the ground bends downwards. From the usual start on Rosenbrock\'s valley it arrives in 22 rounds with 30 looks at the loss.', good: 'Few rounds and a safe way down. Close to the goal it doubles the number of right digits in each round.', bad: 'Needs all second derivatives and solves a system in each round, so it is for some thousand weights at most.' },
    newton: { say: 'The pure method, always with the whole step. On Rosenbrock\'s valley it takes 7 rounds and climbs high up the wall on the way: after the first round the loss is 4.73, after the second 1,412.', good: 'One round on every parabola, whatever its stretch.', bad: 'Nothing holds it back. On Yes or no it flies away in 4 rounds, and on the saddle it walks straight to the saddle point and stays there.' },
    gauss: { say: 'The bend from first derivatives, with a line search. 10 rounds on Rosenbrock\'s valley. For models with a log loss the same idea gives the Hessian itself, if the model is linear.', good: 'No second derivatives, and the table never bends downwards. The choice for fitting curves with small errors.', bad: 'Only for losses that are a sum of squares or similar. With large errors the part left out is missed: 18 rounds on the smallest network, where Newton takes 11.' },
    bfgs: { say: 'Starts as plain descent and learns the inverse of the Hessian on the way. 43 rounds and 51 looks at the loss on Rosenbrock\'s valley, where plain descent still stands at 0.8 after 200 rounds.', good: 'Needs only slopes, and still gets faster and faster near the goal.', bad: 'Keeps a full table: for a million weights these are 8,000 gigabytes.' },
    lbfgs: { say: 'Remembers the last m pairs. With 100 weights and 5 pairs it needs 75 rounds until the loss is below 1e-8, BFGS with its full table 66, plain descent 14,244.', good: 'For a million weights and 10 pairs 160 megabytes are enough. This is the usual choice for smooth losses with many weights.', bad: 'Wants the exact slope over all rows. The noise of small batches spoils the pairs.' },
  },
  cost: { train: t`O(n^3)`, predict: 'O(1)', memory: 'O(n^2)', say: 'For one round of Newton with n weights, on top of the derivatives. BFGS needs n² operations and n² numbers, L-BFGS about 4mn operations and 2mn numbers for m pairs. Plain descent needs n.' },
  good: [
    'The scale of the weights does not matter to Newton: the raw regression with its long valley takes one round, and plain descent 6,755.',
    'There is no learning rate to find. The first try is a whole step.',
    'The end is exact. A few more rounds bring all digits that the computer has.',
  ],
  bad: [
    'The table of the bend grows with the square of the number of weights, and solving with it grows with the cube.',
    'They all find the nearest place where the slope is zero. On the rough ground every method with a line search ends in a hollow, and Newton with whole steps on a saddle.',
    'Small batches don\'t suit them: the slope changes from batch to batch even if the place stays the same, and that looks like a bend.',
  ],
  mistakes: [
    'Working out the inverse of H. Solve the system in place of it, that is quicker and more exact.',
    'Leaving out the line search because the method knows the bend. It knows it at one place only.',
    'Feeding L-BFGS with a new random batch in each round. Use all rows, or the same batch for both slopes of a pair.',
    'Stopping when the slope is zero without looking at the loss. Whole Newton steps on the smallest network end on a flat place, 0.066 above the lowest loss.',
    'Counting rounds only. One round of Newton with 100 weights solves 100 equations, one of L-BFGS runs over a few vectors.',
  ],
  code: {
    numpy: `import numpy as np

def loss(w):                           # Rosenbrock's valley
    return (1 - w[0]) ** 2 + 100 * (w[1] - w[0] ** 2) ** 2

def slope(w):
    e = w[1] - w[0] ** 2
    return np.array([-2 * (1 - w[0]) - 400 * w[0] * e, 200 * e])

def bend(w):
    return np.array([[2 - 400 * w[1] + 1200 * w[0] ** 2, -400 * w[0]], [-400 * w[0], 200.0]])

def search(w, p):                      # halve until the loss falls enough
    t, down = 1.0, slope(w) @ p
    while loss(w + t * p) > loss(w) + 1e-4 * t * down and t > 1e-12:
        t /= 2
    return t

def newton(w, rounds=60):
    for k in range(rounds):
        g, H = slope(w), bend(w)
        if np.abs(g).max() < 1e-10:
            return w, k
        low = np.linalg.eigvalsh(H)[0]
        if low <= 0:                   # the ground bends downwards: lift it
            H = H + (1e-3 - low) * np.eye(2)
        p = np.linalg.solve(H, -g)
        w = w + search(w, p) * p
    return w, rounds

def lbfgs(w, rounds=200, memory=5):
    pairs = []
    for k in range(rounds):
        g = slope(w)
        if np.abs(g).max() < 1e-10:
            return w, k
        q, kept = g.copy(), []
        for s, y in reversed(pairs):   # newest to oldest
            a = s @ q / (y @ s)
            q -= a * y
            kept.append(a)
        if pairs:
            s, y = pairs[-1]
            q *= (s @ y) / (y @ y)
        else:
            q /= np.abs(g).sum()
        for (s, y), a in zip(pairs, reversed(kept)):   # oldest to newest
            q += s * (a - y @ q / (y @ s))
        new = w - search(w, -q) * q
        s, y = new - w, slope(new) - g
        if s @ y > 1e-10:
            pairs = (pairs + [(s, y)])[-memory:]
        w = new
    return w, rounds

start = np.array([-1.2, 1.0])
for name, way in [('Newton', newton), ('L-BFGS', lbfgs)]:
    w, rounds = way(start)
    print(name, 'is at', w.round(6), 'after', rounds, 'rounds')

answer = newton(start)[0]`,
    library: `import torch

def loss(w):
    return (1 - w[0]) ** 2 + 100 * (w[1] - w[0] ** 2) ** 2

w = torch.tensor([-1.2, 1.0], dtype=torch.float64, requires_grad=True)
optimiser = torch.optim.LBFGS([w], max_iter=200, history_size=5, line_search_fn='strong_wolfe',
                              tolerance_grad=1e-10, tolerance_change=1e-15)

def closure():
    optimiser.zero_grad()
    value = loss(w)
    value.backward()
    return value

optimiser.step(closure)
print('L-BFGS is at', w.detach().numpy().round(6), 'after', optimiser.state[w]['n_iter'], 'rounds')

answer = w.detach().numpy()`,
    libraryName: 'PyTorch',
    way: 'damped',
    params: { land: 'rosenbrock', rounds: 60 },
    gives: 'theta',
    same: 'exact',
    near: 1e-7,
  },
  stage: {
    sets: [], way: 'damped', views: ['surface', 'flow', 'series:left', 'matrix', 'series:race', 'bars', 'values'], params: {},
    names: { values: { loss: 'Loss', slope: 'Greatest slope' } },
  },
  large: null,
  related: ['gradient-descent', 'adam-family', 'momentum', 'logistic-regression', 'learning-rate-schedules', 'poisson-regression'],
  sources: [
    { title: 'J. Nocedal, S. Wright: Numerical Optimization, second edition (2006)', url: 'https://doi.org/10.1007/978-0-387-40065-5' },
    { title: 'D. Liu, J. Nocedal: On the limited memory BFGS method for large scale optimization (1989)', url: 'https://doi.org/10.1007/BF01589116' },
    { title: 'S. Smale: A convergent process of price adjustment and global Newton methods (1976)', url: 'https://doi.org/10.1016/0304-4068(76)90019-7' },
    { title: 'L. Armijo: Minimization of functions having Lipschitz continuous first partial derivatives (1966)', url: 'https://doi.org/10.2140/pjm.1966.16.1' },
    { title: 'PyTorch: torch.optim.LBFGS', url: 'https://docs.pytorch.org/docs/stable/generated/torch.optim.LBFGS.html' },
    { title: 'SciPy: minimize with BFGS', url: 'https://docs.scipy.org/doc/scipy/reference/optimize.minimize-bfgs.html' },
  ],
};
