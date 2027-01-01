const t = String.raw;

export default {
  slug: 'physics-informed-network',
  title: 'Physics-informed network',
  also: ['PINN', 'Physics-informed neural network'],
  family: 'time',
  level: 3,
  about: 'A small net learns to solve a differential equation. Its loss is the equation itself, not a list of answers.',
  idea: [
    'Heat in a rod, a swing that comes to rest, a wave that gets steep: for all of them the law is known. It says how the value at one place and time must fit to the values right next to it. Such a law is a differential equation, and a function that obeys it everywhere is its solution.',
    'Here a neural net plays the part of that function. Give it a place and a time, and it answers with a value. At first the answer is nonsense. But a net is a formula, so its slopes can be worked out exactly, and they can be put into the law. What is left over is called the residual. A true solution leaves 0.',
    'So no examples with right answers are needed. The net is asked at some hundred points, the residuals are squared and added up, and a second part of the loss watches over the start and the two ends. The weights move until little is left over.',
    'It also works the other way round. If a number in the law is unknown, say how well the rod conducts heat, and a few values were measured, then this number is learned together with the weights.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'The weights are random. Place and time go into the net as numbers from −1 to 1, one value comes out.', eq: ['heat', 'swing', 'burgers', 'net'] },
    { id: 'points', title: 'Points', say: 'Points are chosen inside the region, at time 0 and on both ends. Nobody computed a value there, only the law and the conditions are known.', eq: ['sampling'] },
    { id: 'residual', title: 'Residual', say: 'The value and its slopes are carried through the net together. Put into the equation they show how much it is violated at this point.', eq: ['residual', 'taylor'] },
    { id: 'parts', title: 'Parts of the loss', say: 'The mean squared residual, the miss at the start and the miss on the border become one number. If conditions are built in only the first is left.', eq: ['objective', 'hard', 'unknown'] },
    { id: 'step', title: 'Adam', say: 'The first rounds use Adam, and in the way "Adam alone" all of them. It is not exact, but it finds the valley from any start.', eq: ['step'] },
    { id: 'polish', title: 'L-BFGS', say: 'The valley of this loss is long and narrow. L-BFGS remembers how the slope changed in its last 30 steps, learns the bends from that, and walks along the bottom.', eq: ['lbfgs'], ways: ['lbfgs', 'hard', 'find'] },
    { id: 'compare', title: 'Compare', say: 'The same problem goes to a plain solver on a grid, just fine enough to be as exact as the net. Then the products of both are counted.', eq: ['plain'] },
    { id: 'done', title: 'Trained', say: 'The net is now a formula for the whole region. It can be asked at any place and time, also between its points.', eq: ['net'] },
  ],
  math: [
    { id: 'heat', title: 'Heat in a rod', tex: t`\frac{\partial u}{\partial t} = c\, \frac{\partial^2 u}{\partial x^2}, \qquad u(x, 0) = \sin \pi x + \tfrac12 \sin 3\pi x, \qquad u(0, t) = u(1, t) = 0`, say: 'Where the curve is bent downwards it cools, where it is bent upwards it warms. Both ends are held at 0.', signs: [['u', 'temperature'], ['x, t', 'place and time'], ['c', 'how well the rod conducts heat']] },
    { id: 'swing', title: 'A swing with friction', tex: t`u_{tt} + c\, u_t + \omega^2 u = 0, \qquad u(0) = 1, \quad u_t(0) = 0`, say: 'The pull back grows with the distance from the middle, the friction with the speed. It is let go at 1 and at rest.', signs: [['u', 'where the swing is'], ['u_t, u_{tt}', 'its speed, and how fast the speed changes'], ['c', 'friction'], [t`\omega`, 'how fast it goes back and forth']] },
    { id: 'burgers', title: 'The equation of Burgers', tex: t`u_t + u\, u_x = c\, u_{xx}, \qquad u(x, 0) = -\sin \pi x, \qquad u(-1, t) = u(1, t) = 0`, say: 'Every part of the wave moves as fast as it is high, so the high parts run into the low ones and a steep front forms. Friction keeps it from breaking.', signs: [['u', 'height of the wave, and its speed'], ['u_x, u_{xx}', 'first and second slope along the place'], ['c', 'viscosity, the friction inside the fluid']] },
    { id: 'net', title: 'The net is the solution', tex: t`u(x, t;\, \theta) = \tanh\!\big( \tanh( [x, t]\, W^{1} + b^{1} )\, W^{2} + b^{2} \big)\, W^{3} + b^{3}`, say: 'Written with two hidden layers. The bend has to be smooth: with max(0, s) the second slope would be 0 everywhere and the heat equation could not be learned.', signs: [['x, t', 'place and time, moved to the range from −1 to 1'], [t`\theta`, 'all weights W and b. W has one row for each input, PyTorch stores it turned over'], ['P', 'how many weights there are']] },
    { id: 'residual', title: 'The residual', tex: t`\begin{aligned} \text{heat:}\quad r &= u_t - c\, u_{xx} \\ \text{swing:}\quad r &= \tfrac{1}{\omega^2} \big( u_{tt} + c\, u_t \big) + u \\ \text{Burgers:}\quad r &= u_t + u\, u_x - c\, u_{xx} \end{aligned}`, say: 'The equation with everything on one side. The true solution gives 0 at every place and time. That of the swing is divided by the square of its speed, so that a fast swing does not count more than a slow one.', signs: [['r', 'residual: what is left over'], ['u', 'answer of the net'], ['u_x, u_{xx}', 'its first and second slope by place'], ['u_t, u_{tt}', 'its first and second slope by time'], ['c', 'coefficient of the equation'], [t`\omega`, 'speed of the swing']] },
    { id: 'taylor', title: 'Slopes through a layer', tex: t`\begin{aligned} s &= zW + b, & v &= \tanh s \\ s_x &= z_x W, & v_x &= v'\, s_x, && v' = 1 - v^2 \\ s_{xx} &= z_{xx} W, & v_{xx} &= v'\, s_{xx} + v''\, s_x^2, && v'' = -2 v\, v' \end{aligned}`, say: 'How the slopes of the net are found. Each layer hands on four numbers in place of one: the value, its slope and bend along x, and its slope along t, which goes like the first slope. At the end stand u and all slopes, exact and not by differences. For the swing time takes the place of x.', signs: [['z', 'what comes into a layer'], ['s', 'sums of a layer before the bend'], ['v', 'what leaves the layer'], ['z_x, z_{xx}', 'first and second slope of z along x, the same for s and v']] },
    { id: 'sampling', title: 'Where the equation is asked', tex: t`\begin{aligned} & \begin{pmatrix} x_i \\ t_i \end{pmatrix} = \left( \tfrac12 + i \begin{pmatrix} 0.75488 \\ 0.56984 \end{pmatrix} \right) \bmod 1 \\[4pt] & i = 1, \ldots, n, \qquad p_i \propto 1 + \frac{|r_i|}{\operatorname{mean} |r|} \end{aligned}`, say: 'This row of points leaves no large holes and has no lines. With the choice "More where it is wrong" eight times as many points are looked at, and each is taken with a chance that grows with its residual.', signs: [['n', 'points inside'], ['x_i, t_i', 'point i, as shares of the region'], ['p_i', 'chance to be taken'], ['r_i', 'residual at point i']] },
    { id: 'objective', title: 'The loss', tex: t`\begin{aligned} \mathcal L(\theta) = {} & \frac{1}{n} \sum_{i=1}^{n} r(x_i, t_i)^2 + \frac{\lambda_b}{n_b} \sum_{k=1}^{n_b} u(x_k, t_k)^2 \\ & + \frac{\lambda_0}{n_0} \sum_{j=1}^{n_0} \big( u(x_j, 0) - u_0(x_j) \big)^2 \end{aligned}`, say: 'The law inside, 0 on both ends, and the known values at time 0. Without the last two sums u = 0 would be perfect. The swing has no ends, and its start also asks for speed 0.', signs: [[t`\mathcal L`, 'loss'], ['r', 'residual of the equation'], ['u_0', 'what is known at time 0'], [t`\lambda_0, \lambda_b`, 'weights of the start and the border'], ['n, n_0, n_b', 'numbers of points']] },
    { id: 'hard', title: 'Conditions built in', tex: t`\begin{aligned} u &= u_0(x) + 4\,t\,x(1 - x)\, N(x, t; \theta) && \text{heat} \\ u &= u_0(x) + t\,(1 - x^2)\, N(x, t; \theta) && \text{Burgers} \\ u &= 1 + \frac{t^2}{1 + t^2}\, N(t; \theta) && \text{swing} \end{aligned}`, say: 'The factor in front of the net is 0 at the start and on the border, so these conditions hold for any weights. The loss is the mean squared residual alone.', signs: [['N', 'the net'], ['u_0', 'what is known at time 0'], ['r', 'residual at the first point']] },
    { id: 'unknown', title: 'The coefficient is learned too', tex: t`\begin{aligned} \mathcal L(\theta, c) &= \frac{1}{n} \sum_i r_i^2 + \cdots + \frac{\lambda_0}{m} \sum_{q=1}^{m} \big( u(x_q, t_q) - y_q \big)^2 \\ \frac{\partial \mathcal L}{\partial c} &= -\frac{2}{n} \sum_i r_i\, u_{xx}(x_i, t_i) \end{aligned}`, say: 'One more unknown next to the weights, and one more part that pulls the net to the measured values. The slope for c is written for heat and Burgers.', signs: [[t`\mathcal L`, 'loss'], ['c', 'coefficient, now unknown'], ['y_q', 'value measured at place x and time t'], ['m', 'how many were measured'], ['r_i', 'residual at point i, with this c']] },
    { id: 'step', title: 'A step of Adam', tex: t`\theta \leftarrow \theta - \eta\, \frac{\hat m}{\sqrt{\hat s} + \varepsilon}`, say: 'A running mean of the slopes, divided by their usual size. The rate stays the same while L-BFGS comes after it, and falls along a cosine if Adam does all the work.', signs: [[t`\eta`, 'learning rate'], [t`\hat m, \hat s`, 'running means of the slope and of its square'], [t`\varepsilon`, 'a tiny number against division by 0']] },
    { id: 'lbfgs', title: 'A step of L-BFGS', tex: t`\begin{aligned} d &= -H_k\, \nabla \mathcal L, \quad \theta \leftarrow \theta + \alpha d, \quad p = \Delta \theta, \quad q = \Delta \nabla \mathcal L \\ H_{k+1} &= \Big( I - \frac{p\, q^{\top}}{q^{\top} p} \Big) H_k \Big( I - \frac{q\, p^{\top}}{q^{\top} p} \Big) + \frac{p\, p^{\top}}{q^{\top} p} \end{aligned}`, say: 'H stands for the inverse of the table of second slopes. It is never written down: the last 30 pairs of step and change of slope are enough to multiply with it. Along the direction d a length is searched that lowers the loss.', signs: [[t`\mathcal L`, 'loss after the step'], ['d', 'direction'], [t`\alpha`, 'length found by the search'], ['p, q', 'last step, and how much the slope changed in it']] },
    { id: 'plain', title: 'The plain solver', tex: t`\begin{aligned} & \frac{du_i}{dt} = c\, \frac{u_{i+1} - 2 u_i + u_{i-1}}{\Delta x^2} - u_i\, \frac{u_{i+1} - u_{i-1}}{2 \Delta x} \\[4pt] & \Delta x = \frac{\text{length}}{M}, \qquad \Delta t \approx 2.5\, \frac{\Delta x^2}{4 c} \end{aligned}`, say: 'Cut the place into pieces, replace slopes by differences of neighbours, and go through time with Runge-Kutta 4. The middle term belongs to Burgers only. For an unknown c it is run again and again with other values until the measurements fit best.', signs: [['M', 'pieces of the place, for the swing steps in time'], ['u_i', 'value at the edge of piece i'], [t`\Delta x, \Delta t`, 'length of a piece and of a time step'], ['c', 'coefficient, in the search the best one found']] },
  ],
  derive: [
    { tex: t`z(x + \varepsilon) = z + \varepsilon\, z_x + \tfrac{\varepsilon^2}{2}\, z_{xx} + O(\varepsilon^3)`, say: 'First the slopes. Follow a tiny push of x through the net. Everything inside is described by three numbers: value, slope, bend. So it is enough to know what a layer does to these three.' },
    { tex: t`s(x + \varepsilon) = z(x + \varepsilon)\, W + b = \underbrace{zW + b}_{s} + \varepsilon\, \underbrace{z_x W}_{s_x} + \tfrac{\varepsilon^2}{2}\, \underbrace{z_{xx} W}_{s_{xx}} + \cdots`, say: 'The sums of a layer are linear, so each of the three goes through alone. The fixed number b does not change with x and appears only in the value.' },
    { tex: t`\begin{aligned} \tanh\!\big( s + \varepsilon s_x + \tfrac{\varepsilon^2}{2} s_{xx} \big) &= \tanh s + \tanh'(s) \big( \varepsilon s_x + \tfrac{\varepsilon^2}{2} s_{xx} \big) + \tfrac12 \tanh''(s)\, \varepsilon^2 s_x^2 + \cdots \\ \Longrightarrow\quad v_x &= \tanh'(s)\, s_x, \qquad v_{xx} = \tanh'(s)\, s_{xx} + \tanh''(s)\, s_x^2 \end{aligned}`, say: 'Taylor once more, for the bend. Collect what stands with ε and with half of ε squared. This is the whole rule for first and second slopes.' },
    { tex: t`v = \tanh s: \qquad v' = 1 - v^2, \qquad v'' = -2 v\, v', \qquad v''' = -2 v'^2 - 2 v\, v'' = v'\, (6 v^2 - 2)`, say: 'All slopes of tanh follow from its value. The third one is needed in a moment, on the way back.' },
    { tex: t`\frac{\partial \mathcal L}{\partial u_t} = \frac{2 r}{n}, \qquad \frac{\partial \mathcal L}{\partial u_{xx}} = -\frac{2 c\, r}{n}, \qquad \frac{\partial \mathcal L}{\partial c} = -\frac{2}{n} \sum_i r_i\, u_{xx,i}`, say: 'Now the gradient for the weights. It begins at the residual, here at that of heat. The last one is the slope for an unknown coefficient.' },
    { tex: t`\begin{aligned} \bar s &= \bar v\, v' + \bar v_x\, v''\, s_x + \bar v_t\, v''\, s_t + \bar v_{xx} \big( v''\, s_{xx} + v'''\, s_x^2 \big) \\ \bar s_x &= \bar v_x\, v' + 2\, \bar v_{xx}\, v''\, s_x, \qquad \bar s_{xx} = \bar v_{xx}\, v', \qquad \bar s_t = \bar v_t\, v' \end{aligned}`, say: 'Back through the bend. A bar means: slope of the loss for this number. Every formula of the way forward is differentiated by each number in it. The value s sits inside v\', so it gets a share of all four.' },
    { tex: t`\frac{\partial \mathcal L}{\partial W} = z^{\top} \bar s + z_x^{\top} \bar s_x + z_{xx}^{\top} \bar s_{xx} + z_t^{\top} \bar s_t, \qquad \frac{\partial \mathcal L}{\partial b} = \sum \bar s, \qquad \bar z_{\bullet} = \bar s_{\bullet}\, W^{\top}`, say: 'Back through the sums. The same weights were used four times, so four parts are added. Libraries get the same numbers by deriving the gradient once more. Against the double backward pass of PyTorch the trained weights of this page differ by 0.00000007 at most.' },
    { tex: t`u = X(x)\, T(t): \quad \frac{T'}{c\,T} = \frac{X''}{X} = -k^2 \;\Longrightarrow\; u = e^{-c k^2 t} \sin kx, \qquad k = \pi, 2\pi, 3\pi, \ldots`, say: 'How do we know the truth? For the rod, try a product of a function of place and one of time. Both sides depend on different things, so both are constant. The ends at 0 leave only whole half waves. The short wave, k = 3π, fades nine times as fast.' },
    { tex: t`u = -2c\, \frac{\varphi_x}{\varphi}, \qquad \varphi_t = c\, \varphi_{xx} \;\Longrightarrow\; u_t + u\, u_x = c\, u_{xx}`, say: 'Burgers turns into the heat equation with this trick of Hopf and Cole. Heat on an endless rod is an average with a bell curve, and that gives the formula with the two integrals further down.' },
    { tex: t`e = u_{\text{net}} - u, \qquad e_t = c\, e_{xx} + r \;\Longrightarrow\; \max |e| \le \max_{\text{start, border}} |e| + T \max |r|`, say: 'Does a small residual mean a small error? For heat, yes. The error obeys the heat equation with r as a heater, and a rod cannot get hotter than its warmest start or end plus what the heater brings in.' },
    { tex: t`u \equiv 0 \;\Longrightarrow\; r \equiv 0, \qquad \mathcal L = \lambda_0\, \big( u(0) - 1 \big)^2`, say: 'And why can it still get stuck? A swing at rest obeys the law perfectly. A net that starts at 1 and soon falls to 0 is wrong only during the fall, so its loss is small. With 800 rounds of Adam alone the loss of the swing was 0.15, but the curve was 118 % off, as means of 100 starts. A flat line at 0 is 100 % off.' },
  ],
  flow: {
    tex: t`\begin{aligned} \text{heat:}\quad u &= e^{-c \pi^2 t} \sin \pi x + \tfrac12\, e^{-9 c \pi^2 t} \sin 3 \pi x \\ \text{swing:}\quad u &= e^{-c t / 2} \Big( \cos \mu t + \frac{c}{2 \mu} \sin \mu t \Big), \qquad \mu = \sqrt{\omega^2 - c^2 / 4} \\ \text{Burgers:}\quad u &= -\,\frac{\int \sin \pi(x - y)\; g(x - y)\; e^{-y^2 / 4ct}\, dy}{\int g(x - y)\; e^{-y^2 / 4ct}\, dy}, \qquad g(y) = e^{-\cos(\pi y) / 2 \pi c} \end{aligned}`,
    say: 'The differential equation is the model here, and the training only looks for a net that obeys it. All three examples can be solved with pen and paper, which is why this page can say how far the net is off. These formulas are never shown to the net. Most equations in practice have no such formula, and then one compares with a fine grid.',
    signs: [['u', 'the solution'], ['c', 'coefficient of the equation'], [t`\mu`, 'speed of the swing with friction'], [t`\omega`, 'its speed without friction'], ['y', 'place under the integral, which runs over all numbers']],
  },
  ways: {
    lbfgs: { say: 'The usual recipe for these nets. 200 rounds of Adam, then 600 of L-BFGS.', good: 'Far closer than Adam in the same number of rounds. As means of 100 starts it was 0.33 % off for heat, 0.55 % for Burgers and 3.7 % for the swing, where Adam alone had 8.4 %, 10 % and 118 %.', bad: 'The first weights decide much: the swing ended between 0.02 % and 14 % off. And L-BFGS needs the same points in every round. With new ones it has to forget what it learned.' },
    adam: { say: 'The optimiser that is used for almost all other nets. Its rate falls to 0 along a cosine.', good: 'It does not mind new points in each round, so it suits large problems where only some points fit into a step.', bad: 'Slow in the long narrow valley of this loss. 4,000 rounds brought heat to 0.71 %, and the swing was still 45 % off, as means of 20 starts.' },
    hard: { say: 'The idea of Lagaris, Likas and Fotiadis from 1997, older than the name of these nets. No weights of parts have to be chosen.', good: 'Best for the swing and for heat. As means of 100 starts the swing was 0.03 % off, where weighted parts left 3.7 %, and heat 0.17 %, where they left 0.33 %.', bad: 'Somebody has to find a formula that is 0 on the border. For a rod that is easy, for the shape of a wing it is not. Burgers gained next to nothing, 0.52 % against 0.55 %.' },
    find: { say: '30 values are measured, each a little wrong. The first guess is three times the truth.', good: 'Nothing else has to change. The coefficient came out 1.6 % off for heat and for the swing and 3.2 % for Burgers, as means of 100 starts. The worst was 12 % off.', bad: 'With five measured values for heat 12 of 100 runs were lost. In the others the coefficient was 3.3 % off as the median, where 30 values gave 1.3 %.' },
  },
  cost: { train: t`O\big(R\, (4n + n_0 + n_b)\, P\big)`, predict: t`O(P)`, memory: t`O\big((4n + n_0 + n_b) \cdot \text{units}\big)`, say: 'R rounds, and at each of n points four numbers go through P weights and back. One run with 800 rounds takes about 750 million products, near one second. The plain solver is as exact for heat with 34 thousand products in 0.07 milliseconds, and for Burgers with 144 thousand in 0.17. So the net took 17,000 and 6,400 times as long.' },
  good: [
    'It needs no grid. Points may lie anywhere, which helps with odd shapes and with many dimensions, where a grid has too many cells.',
    'A law and a few measurements go into the same loss. Nothing new has to be built when a coefficient is unknown.',
    'The answer is one smooth formula with 337 numbers. It gives a value and exact slopes at any place and time.',
    'The residual can be computed without knowing the truth, so you can always see where the net is wrong about the law.',
  ],
  bad: [
    'For one known equation in one or two dimensions a plain solver wins by far. To be as exact as the net it needed 22,000 times fewer products for heat, 5,200 times fewer for Burgers and 1.4 million times fewer for the swing, as medians of 20 starts.',
    'Every new start, border or coefficient means a new training. A plain solver is run again in less than a millisecond.',
    'Fast back and forth is hard. At speed 1 the swing was 0.01 % off, at speed 4 it was 47 %, at speed 8 75 %, as means of 100 starts. Five times the rounds and twice the units left 54 %, where a plain solver gets below 1 % with 96 steps.',
    'Steep fronts are hard too. With a fifth of the viscosity the error for Burgers rose from 0.55 % to 24 %, as means of 100 starts. The plain solver took a finer grid and stayed below 1 %.',
  ],
  mistakes: [
    'Judging by the loss alone. With 20 points Burgers had a smaller loss than with 200, and was 31 % off. Ask for the residual at points that were not in the training.',
    'Choosing the weights of the parts once for all. For heat 10 was best: it left 0.33 %, 0.1 left 1.5 %, and 1,000 left 2.7 %. The swing wanted 0.1, which left 0.03 % where 10 left 3.7 %.',
    'Stopping after Adam because the loss looks flat. It is flat across the valley, not along it.',
    'Taking ReLU as the bend. Its second slope is 0, and the net cannot see an equation with second slopes.',
    'Trusting points that follow the residual in every case. With the steep wave they cut the error from 24 % to 14 %, with the usual one they raised it from 0.55 % to 1.4 %.',
    'Comparing with a weak opponent. Count the work of a good plain solver at the same error, not at a much finer grid than needed.',
  ],
  code: {
    numpy: `import numpy as np

c, rng = 0.1, np.random.default_rng(0)                 # heat in a rod: u_t = c u_xx, both ends at 0
start = lambda x: np.sin(np.pi * x) + 0.5 * np.sin(3 * np.pi * x)
inside = np.mod(0.5 + np.arange(1, 201)[:, None] * [0.7548776662, 0.5698402910], 1)
line = np.linspace(0, 1, 40)
known = np.vstack([np.column_stack([line, 0 * line]), np.column_stack([np.arange(40) % 2, line])])
value = np.concatenate([start(line), 0 * line])        # what is known at time 0 and at both ends

shapes = [(2, 16), (16,), (16, 16), (16,), (16, 1), (1,)]
cuts = np.cumsum([np.prod(s) for s in shapes])[:-1]
parts = lambda theta: [v.reshape(s) for v, s in zip(np.split(theta, cuts), shapes)]

def net(theta, P, deep):
    """u at the points P = (x, t), and with deep also u_x, u_xx and u_t, all carried forward layer by layer."""
    W = parts(theta)
    a = [2 * P - 1] + ([np.tile([2., 0.], (len(P), 1)), 0 * P, np.tile([0., 2.], (len(P), 1))] if deep else [])
    kept = []
    for l in range(0, 6, 2):
        s = [v @ W[l] for v in a]
        s[0] = s[0] + W[l + 1]
        kept.append((a, s))
        if l == 4:
            return s, kept
        v = np.tanh(s[0]); d = 1 - v ** 2
        a = [v] + ([d * s[1], d * (s[2] - 2 * v * s[1] ** 2), d * s[3]] if deep else [])

def back(theta, kept, g):
    """From the slopes for u, u_x, u_xx and u_t to the slopes for all weights."""
    W, out = parts(theta), []
    for l in (4, 2, 0):
        a, s = kept[l // 2]
        if l < 4:
            v = np.tanh(s[0]); d1 = 1 - v ** 2; d2 = -2 * v * d1; d3 = d1 * (6 * v ** 2 - 2)
            h = [g[0] * d1]
            if len(g) > 1:
                h[0] = h[0] + g[1] * d2 * s[1] + g[2] * (d2 * s[2] + d3 * s[1] ** 2) + g[3] * d2 * s[3]
                h += [g[1] * d1 + 2 * g[2] * d2 * s[1], g[2] * d1, g[3] * d1]
            g = h
        out = [sum(p.T @ q for p, q in zip(a, g)).ravel(), g[0].sum(0)] + out
        g = [q @ W[l].T for q in g]
    return np.concatenate(out)

def loss(theta):
    (u, ux, uxx, ut), kept = net(theta, inside, True)
    r = ut - c * uxx                                   # what is left of the equation
    slope = back(theta, kept, [0 * r, 0 * r, -2 * c * r / len(r), 2 * r / len(r)])
    (u,), kept = net(theta, known, False)
    miss = u - value[:, None]
    return (r ** 2).mean() + 20 * (miss ** 2).mean(), slope + back(theta, kept, [40 * miss / len(miss)])

theta = np.concatenate([(rng.normal(scale=np.sqrt(2 / sum(s)), size=s) if len(s) > 1 else np.zeros(s)).ravel() for s in shapes])
up, down = loss(theta + 1e-5 * np.eye(len(theta))[5])[0], loss(theta - 1e-5 * np.eye(len(theta))[5])[0]
print('slope', loss(theta)[1][5], 'by trying', (up - down) / 2e-5)

m = s = 0
for r in range(1, 301):                                # Adam finds the valley
    g = loss(theta)[1]
    m, s = 0.9 * m + 0.1 * g, 0.999 * s + 0.001 * g * g
    theta = theta - 0.01 * (m / (1 - 0.9 ** r)) / (np.sqrt(s / (1 - 0.999 ** r)) + 1e-8)

now, g = loss(theta)
pairs = []
for r in range(800):                                   # L-BFGS walks along it
    d, kept = -g, []
    for p, q in pairs[::-1]:
        kept.append(p @ d / (p @ q)); d = d - kept[-1] * q
    if pairs:
        d = d * (pairs[-1][0] @ pairs[-1][1]) / (pairs[-1][1] @ pairs[-1][1])
    for (p, q), a in zip(pairs, kept[::-1]):
        d = d + (a - q @ d / (p @ q)) * p
    step = 1.0
    while (new := loss(theta + step * d))[0] > now + 1e-4 * step * (d @ g) and step > 1e-9:
        step /= 2
    p, q = step * d, new[1] - g
    if p @ q > 1e-14:
        pairs = (pairs + [(p, q)])[-30:]
    theta, (now, g) = theta + p, new

X = np.stack(np.meshgrid(np.linspace(0, 1, 11), np.linspace(0, 1, 11)), -1).reshape(-1, 2)      # places and times to ask for
answer = net(theta, X, False)[0][0][:, 0]
exact = sum(k * np.exp(-c * (n * np.pi) ** 2 * X[:, 1]) * np.sin(n * np.pi * X[:, 0]) for k, n in ((1, 1), (0.5, 3)))
print('loss', now, 'greatest distance from the true solution', np.abs(answer - exact).max())`,
    library: `import numpy as np
import torch

torch.manual_seed(0)
c = 0.1                                                # heat in a rod: u_t = c u_xx, both ends at 0
start = lambda x: torch.sin(torch.pi * x) + 0.5 * torch.sin(3 * torch.pi * x)
inside = torch.remainder(0.5 + torch.arange(1, 201)[:, None] * torch.tensor([0.7548776662, 0.5698402910]), 1).requires_grad_()
line = torch.linspace(0, 1, 40)
known = torch.cat([torch.stack([line, 0 * line], 1), torch.stack([torch.arange(40) % 2, line], 1)])
value = torch.cat([start(line), 0 * line])             # what is known at time 0 and at both ends

net = torch.nn.Sequential(
    torch.nn.Linear(2, 16), torch.nn.Tanh(),
    torch.nn.Linear(16, 16), torch.nn.Tanh(),
    torch.nn.Linear(16, 1),
)
u = lambda P: net(2 * P - 1)[:, 0]
slopes = lambda v: torch.autograd.grad(v.sum(), inside, create_graph=True)[0]      # can be derived once more

def loss():
    first = slopes(u(inside))                          # u_x and u_t at every point
    second = slopes(first[:, 0])[:, 0]                 # u_xx
    equation = first[:, 1] - c * second
    return (equation ** 2).mean() + 20 * ((u(known) - value) ** 2).mean()

adam = torch.optim.Adam(net.parameters(), lr=0.01)
for r in range(300):
    adam.zero_grad()
    loss().backward()
    adam.step()

search = torch.optim.LBFGS(net.parameters(), max_iter=800, history_size=30, tolerance_change=0, line_search_fn='strong_wolfe')
def again():
    search.zero_grad()
    now = loss()
    now.backward()
    return now
search.step(again)

X = np.stack(np.meshgrid(np.linspace(0, 1, 11), np.linspace(0, 1, 11)), -1).reshape(-1, 2)      # places and times to ask for
with torch.no_grad():
    answer = u(torch.tensor(X, dtype=torch.float32)).numpy()
exact = sum(k * np.exp(-c * (n * np.pi) ** 2 * X[:, 1]) * np.sin(n * np.pi * X[:, 0]) for k, n in ((1, 1), (0.5, 3)))
print('loss', loss().item(), 'greatest distance from the true solution', np.abs(answer - exact).max())`,
    libraryName: 'PyTorch',
    way: 'lbfgs',
    params: { c: 1, points: 200, sampling: 'even', edge: 40, start: 10, border: 10, width: 16, depth: 2, rounds: 1100, rate: 0.01 },
    near: 0.02,
  },
  stage: { sets: ['heat', 'swing', 'burgers'], set: 'heat', way: 'lbfgs', views: ['plane', 'plane:wrong', 'series', 'bars:parts', 'values'], params: {}, names: { classes: ['asked inside', 'start and border', 'measured'], values: { loss: 'Loss', off: 'Distance from the true solution', c: 'Coefficient' } } },
  large: null,
  related: ['neural-ode', 'neural-network', 'newton-and-lbfgs', 'adam-family', 'backpropagation', 'loss-functions'],
  sources: [
    { title: 'M. Raissi, P. Perdikaris, G. E. Karniadakis: Physics informed deep learning, part I (2017)', url: 'https://arxiv.org/abs/1711.10561' },
    { title: 'I. E. Lagaris, A. Likas, D. I. Fotiadis: Artificial neural networks for solving ordinary and partial differential equations (1997)', url: 'https://arxiv.org/abs/physics/9705023' },
    { title: 'A. S. Krishnapriyan and others: Characterizing possible failure modes in physics-informed neural networks (2021)', url: 'https://arxiv.org/abs/2109.01050' },
    { title: 'C. Wu and others: A comprehensive study of non-adaptive and residual-based adaptive sampling for physics-informed neural networks (2022)', url: 'https://arxiv.org/abs/2207.10289' },
    { title: 'T. G. Grossmann and others: Can physics-informed neural networks beat the finite element method? (2023)', url: 'https://arxiv.org/abs/2302.04107' },
    { title: 'N. McGreivy, A. Hakim: Weak baselines and reporting biases lead to overoptimism in machine learning for fluid-related partial differential equations (2024)', url: 'https://arxiv.org/abs/2407.07218' },
    { title: 'N. Rahaman and others: On the spectral bias of neural networks (2018)', url: 'https://arxiv.org/abs/1806.08734' },
    { title: "Burgers' equation, with the solution of Cole and Hopf", url: 'https://en.wikipedia.org/wiki/Burgers%27_equation' },
  ],
};
