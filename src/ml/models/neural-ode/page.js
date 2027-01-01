const t = String.raw;

export default {
  slug: 'neural-ode',
  title: 'Neural ODE',
  also: ['Neural ordinary differential equation', 'Continuous-depth network'],
  family: 'time',
  level: 3,
  about: 'A small net learns how fast things change, and a solver follows these speeds through time.',
  idea: [
    'Most models answer with the next value. This one answers with a speed: it looks at the state of a system, for example the place of a ball, and says how fast every number of it changes right now. Such a rule is a differential equation, and here a small neural net is its right side.',
    'To get from now to later somebody has to walk along these speeds. That is the work of a solver: it asks the net where to go, makes a small step, asks again. In the picture the speeds are arrows, and a walk is a line that follows them.',
    'Nobody tells the net the true speeds. It only sees measured points, a little wrong and some time apart. The solver starts at one of them, walks past the next ones, and misses. The miss is carried back through the walk to the weights of the net, and they move so that the next walk misses less.',
    'The sets of this page come from known laws: a spiral, a pendulum with friction, and animals that hunt and are hunted. So the learned arrows can be held against the true ones.',
  ],
  phases: [
    { id: 'start', title: 'Start', say: 'The weights are random, so the arrows point anywhere. All states are brought to mean 0 and spread 1, and time is counted in a unit in which a state moves by about one spread.', eq: ['field', 'scale'] },
    { id: 'solve', title: 'Walk', say: 'From measured points the solver follows the arrows past the next few measured points. How often it asks the net on the way depends on the solver.', eq: ['solution', 'euler', 'midpoint', 'rk4', 'adaptive'] },
    { id: 'compare', title: 'Compare', say: 'At every measured time the place of the walk is held against the measured point. The mean squared distance is the number that shall fall.', eq: ['objective'] },
    { id: 'back', title: 'Back', say: 'The distance at each point becomes a slope, and the slopes are carried to the start of the walk. Either through every step that the solver made, or by solving a second differential equation backwards in time.', eq: ['through', 'adjoint'] },
    { id: 'check', title: 'Check the slope', say: 'One weight is moved a tiny bit up and down, and the walks are made again. The change of the loss is compared with both slopes that were worked out.', eq: ['check'] },
    { id: 'step', title: 'Step', say: 'All weights move a little against their slope. The rate falls along a cosine, so that the last steps are small ones.', eq: ['step'] },
    { id: 'ahead', title: 'Look ahead', say: 'The walk goes on past the last measured point of the last path. There are no data any more, only the learned arrows.', eq: ['solution'] },
    { id: 'done', title: 'Trained', say: 'The rounds are used up. The net can be asked for the speed at any place, and a walk can start anywhere and stop at any time, also between two measured points.', eq: ['objective', 'field'] },
  ],
  math: [
    { id: 'field', title: 'The model is a differential equation', tex: t`\begin{aligned} \frac{dz}{dt} &= f(z;\, \theta) \\ f(z;\theta) &= \tanh\!\big( \tanh( z\,W^{1} + b^{1} )\, W^{2} + b^{2} \big)\, W^{3} + b^{3} \end{aligned}`, say: 'The net takes a state and gives its speed. Written here with two hidden layers. The bend must be smooth, because solvers and both ways to the gradient need slopes of f.', signs: [['z', 'state: all numbers that describe the system now, as a row'], ['f', 'the net, it answers with the speed of every state'], [t`\theta`, 'all weights W and b. W has one row for each input, PyTorch stores it turned over'], ['t', 'time']] },
    { id: 'scale', title: 'Scales', tex: t`z = \frac{x - \bar x}{s}, \qquad \tau = c\,t, \qquad c = \frac{\mathrm{rms}(\Delta z)}{\mathrm{rms}(\Delta t)}`, say: 'The net works best with numbers around 1, on the way in and on the way out. So the states are scaled like the columns of a table, and the clock runs at the usual speed of the data.', signs: [['x', 'state as it was measured'], [t`\bar x, s`, 'mean and spread of each state'], [t`\tau`, 'time as the net counts it'], ['c', 'how many spreads a state moves in one unit of time'], [t`\Delta z, \Delta t`, 'steps from one measured point to the next']] },
    { id: 'solution', title: 'The way is an integral', tex: t`z(T) = z(0) + \int_{0}^{T} f\big(z(t);\, \theta\big)\, dt`, say: 'The state later is the state now plus all the small changes in between. With a net inside nobody can write this integral down, so it is added up in steps.', signs: [['z(0)', 'the state where the walk begins'], ['T', 'how long the walk takes']] },
    { id: 'euler', title: 'Euler: one question', tex: t`z_{n+1} = z_n + h\, f(z_n)`, say: 'Ask once and go straight on. Half the step leaves half the error at the end of the walk.', signs: [['h', 'length of a step in time'], ['z_n', 'state after n steps']] },
    { id: 'midpoint', title: 'Midpoint: two questions', tex: t`\begin{aligned} k_1 &= f(z_n), \qquad k_2 = f\!\left( z_n + \tfrac{h}{2} k_1 \right) \\ z_{n+1} &= z_n + h\, k_2 \end{aligned}`, say: 'The first answer is only used to look into the middle of the step. The speed there is a far better mean speed for the whole step. Half the step leaves a quarter of the error.', signs: [['k_1, k_2', 'answers of the net'], ['h', 'length of a step in time']] },
    { id: 'rk4', title: 'Runge-Kutta 4: four questions', tex: t`\begin{aligned} k_1 &= f(z_n), \qquad k_2 = f\!\left( z_n + \tfrac{h}{2} k_1 \right) \\ k_3 &= f\!\left( z_n + \tfrac{h}{2} k_2 \right), \qquad k_4 = f(z_n + h k_3) \\ z_{n+1} &= z_n + \tfrac{h}{6} \left( k_1 + 2 k_2 + 2 k_3 + k_4 \right) \end{aligned}`, say: 'One question at the start, two in the middle, one at the end, mixed so that the errors of the first four orders cancel. Half the step leaves a sixteenth of the error.', signs: [[t`k_1, \ldots, k_4`, 'answers of the net'], ['h', 'length of a step in time']] },
    { id: 'adaptive', title: 'Dormand-Prince: steps that choose themselves', tex: t`\begin{aligned} z_{n+1} &= z_n + h \sum_{u=1}^{7} b_u k_u \\ e &= \Big\lVert h \sum_{u=1}^{7} (b_u - \hat b_u)\, k_u \Big\rVert, \qquad \text{taken if } e \le \epsilon \\ h_{\text{new}} &= h \cdot \min\!\Big( 5,\; \max\!\big( 0.2,\; 0.9\, (\epsilon / e)^{1/5} \big) \Big) \end{aligned}`, say: 'The same answers are mixed twice, to order 5 and to order 4. The distance of both mixtures is a guess of the error. If it is too large the step is made again, shorter. The seventh answer is the first one of the next step, so a step costs six questions.', signs: [['k_u', 'answer number u'], [t`b_u, \hat b_u`, 'weights of the two mixtures, from the table of Dormand and Prince'], ['e', 'error that the solver expects, the root of the mean square over all numbers'], [t`\epsilon`, 'error that is allowed'], ['h', 'length of a step in time']] },
    { id: 'objective', title: 'The loss', tex: t`\mathcal L(\theta) = \frac{1}{B\,W\,S} \sum_{i=1}^{B} \sum_{p=1}^{W} \big\lVert z_i(t_p) - x_{i,p} \big\rVert^2`, say: 'B walks, each compared with the W measured points after its start. Short walks instead of whole paths: a long walk with bad arrows leaves the data and learns little from them.', signs: [[t`\mathcal L`, 'mean squared distance, in squared spreads'], ['z_i(t_p)', 'where walk i is at the time of point p'], ['x_{i,p}', 'what was measured there, scaled'], ['B', 'walks in one step of the weights'], ['W', 'points in a walk'], ['S', 'numbers in a state']] },
    { id: 'through', title: 'Back through the solver', tex: t`\begin{aligned} \bar k_u &= h\, b_u\, \bar z_{n+1} + h \sum_{w > u} a_{wu}\, J_w^{\top} \bar k_w, \qquad J_u = \frac{\partial f}{\partial z}\Big|_{\text{question } u} \\ \bar z_n &= \bar z_{n+1} + \sum_{u} J_u^{\top} \bar k_u, \qquad \frac{\partial \mathcal L}{\partial \theta} \mathrel{+}= \sum_{u} \Big( \frac{\partial f}{\partial \theta} \Big)^{\!\top} \bar k_u \end{aligned}`, say: 'A step of the solver is only sums and questions to the net, so backpropagation goes through it. This is the exact slope of what the computer did. All answers of the net must be kept for it.', signs: [[t`\bar z_n`, 'slope of the loss for the state after n steps'], [t`\bar k_u`, 'slope of the loss for answer u'], ['a_{wu}', 'share of answer u in the place of question w'], ['b_u', 'share of answer u in the step'], ['a', 'slope for the first number of the first start']] },
    { id: 'adjoint', title: 'The adjoint equation', tex: t`\begin{aligned} \frac{da}{dt} &= -\Big( \frac{\partial f}{\partial z} \Big)^{\!\top} a, \qquad a(t_p^-) = a(t_p^+) + \frac{\partial \mathcal L}{\partial z(t_p)} \\ \frac{\partial \mathcal L}{\partial \theta} &= \int_{0}^{T} \Big( \frac{\partial f}{\partial \theta} \Big)^{\!\top} a\; dt \end{aligned}`, say: 'The slope of the loss obeys a differential equation of its own. It is solved from the end to the start, together with z, and jumps at every measured point. Nothing of the walk has to be kept but the states at these points.', signs: [['a(t)', 'slope of the loss for the state at time t'], ['a', 'its first number at the start'], [t`t_p^-, t_p^+`, 'just before and just after measured point p'], [t`\partial f / \partial z`, 'how the speeds change with the state, an S × S table']] },
    { id: 'check', title: 'Is the slope right?', tex: t`\frac{\partial \mathcal L}{\partial w} \approx \frac{\mathcal L(w + \varepsilon) - \mathcal L(w - \varepsilon)}{2 \varepsilon}`, say: 'A test without any calculus. The slope through the solver agrees to all digits shown. The adjoint slope belongs to the exact equation and not to the steps of the solver, so it is a little off when the steps are rough.', signs: [['w', 'one weight, here the one with the steepest slope'], [t`\varepsilon`, 'a tiny change'], ['dL/dw', 'slope by trying'], ['apart', 'distance of both slopes over all weights, as a share of their length']] },
    { id: 'step', title: 'The step', tex: t`\theta \leftarrow \theta - \eta_r\, \frac{\hat m}{\sqrt{\hat s} + \varepsilon}, \qquad \eta_r = \frac{\eta}{2} \Big( 1 + \cos \frac{\pi r}{R} \Big)`, say: 'Adam: a running mean of the slopes, divided by their usual size.', signs: [[t`\eta`, 'learning rate of this round'], [t`\hat m, \hat s`, 'running means of the slope and of its square'], ['r, R', 'rounds done before, and all rounds']] },
  ],
  derive: [
    { tex: t`z_{n+1} = z_n + h \sum_u b_u k_u, \qquad k_u = f(y_u; \theta), \qquad y_u = z_n + h \sum_{w < u} a_{uw}\, k_w`, say: 'First way: through the solver. All solvers of this page have this form, only the tables a and b differ. y is the place where a question is asked.' },
    { tex: t`\bar k_u := \frac{\partial \mathcal L}{\partial k_u}, \qquad \frac{\partial \mathcal L}{\partial y_u} = J_u^{\top} \bar k_u, \qquad \frac{\partial \mathcal L}{\partial \theta} = \sum_{\text{questions}} \Big( \frac{\partial f}{\partial \theta} \Big|_{y_u} \Big)^{\!\top} \bar k_u`, say: 'Give a name to the slope for an answer. Backpropagation through the net turns it into the slope for the place of the question and, on the way, into the slopes for the weights.' },
    { tex: t`\bar k_u = \underbrace{h\, b_u\, \bar z_{n+1}}_{\text{in the step}} + \underbrace{h \sum_{w > u} a_{wu}\, J_w^{\top} \bar k_w}_{\text{in later questions}}, \qquad \bar z_n = \bar z_{n+1} + \sum_u J_u^{\top} \bar k_u`, say: 'The chain rule adds up all roads. An answer reaches the loss through the step itself and through every later question of the same step. The old state is part of the new one and of every question. At a measured point the slope of the distance is added.' },
    { tex: t`a(t) := \frac{\partial \mathcal L}{\partial z(t)}, \qquad z(t + \varepsilon) = z(t) + \varepsilon f(z(t)) + O(\varepsilon^2)`, say: 'Second way: no steps at all. Look at the exact path. How much does the loss change if the state at time t is moved a little?' },
    { tex: t`a(t)^{\top} = a(t + \varepsilon)^{\top}\, \frac{\partial z(t + \varepsilon)}{\partial z(t)} = a(t + \varepsilon)^{\top} \Big( I + \varepsilon\, \frac{\partial f}{\partial z} \Big) + O(\varepsilon^2)`, say: 'The chain rule over a tiny piece of time: a push now is a slightly changed push a moment later.' },
    { tex: t`\frac{da^{\top}}{dt} = \lim_{\varepsilon \to 0} \frac{a(t + \varepsilon)^{\top} - a(t)^{\top}}{\varepsilon} = \lim_{\varepsilon \to 0} \Big( {-a(t + \varepsilon)^{\top}}\, \frac{\partial f}{\partial z} + O(\varepsilon) \Big) = -a(t)^{\top}\, \frac{\partial f}{\partial z}`, say: 'Subtract, divide by the piece of time, and let it shrink. What is left is a differential equation for a. At the end of the walk a is known, so it is solved backwards.' },
    { tex: t`\mathcal L = \sum_p \ell_p\big(z(t_p)\big) + \int_0^T a^{\top} \big( f(z; \theta) - \dot z \big)\, dt`, say: 'Now the weights. The bracket is 0 on the path, so anything may be multiplied to it without changing the loss.' },
    { tex: t`-\!\int a^{\top} \delta \dot z\, dt = -\big[ a^{\top} \delta z \big] + \int \dot a^{\top} \delta z\, dt`, say: 'Change the weights a little, and the path changes by δz. Integration by parts moves the dot from δz to a, on each piece between two measured points.' },
    { tex: t`\delta \mathcal L = \int_0^T \underbrace{\Big( \dot a^{\top} + a^{\top} \frac{\partial f}{\partial z} \Big)}_{=\,0} \delta z\, dt + \sum_p \underbrace{\Big( \frac{\partial \ell_p}{\partial z} + a(t_p^+) - a(t_p^-) \Big)^{\!\top}}_{=\,0} \delta z(t_p) + \int_0^T a^{\top} \frac{\partial f}{\partial \theta}\, \delta\theta\; dt`, say: 'We are free to choose a. With the adjoint equation and its jumps every term with the unknown δz is gone. Only the last integral stays, and it is the slope for the weights.' },
    { tex: t`\frac{d}{d\tau} \begin{pmatrix} z \\ a \\ g \end{pmatrix} = \begin{pmatrix} -f \\ (\partial f / \partial z)^{\top} a \\ (\partial f / \partial \theta)^{\top} a \end{pmatrix}, \qquad \tau = T - t, \quad g(0) = 0, \quad \frac{\partial \mathcal L}{\partial \theta} = g(T)`, say: 'For the computer: run the clock backwards and solve all three together with the same solver. Here z is set to the kept state at every measured point, so that errors of the way back cannot grow over the whole walk.' },
    { tex: t`z(t+h) - \big( z + h f(z) \big) = \frac{h^2}{2}\, \frac{\partial f}{\partial z} f + O(h^3)`, say: 'How wrong is a step? Taylor against Euler leaves a term with h squared. A walk of length T has T/h steps, so the whole error shrinks like h. The midpoint loses one more order, Runge-Kutta 4 three more.' },
    { tex: t`f = A z: \qquad z + h\, g(z) = e^{hA} z \;\Longrightarrow\; g(z) = \frac{e^{hA} - I}{h}\, z = \Big( A + \frac{h}{2} A^2 + \cdots \Big) z`, say: 'What does a net learn that is trained with Euler? Not f, but the field g whose Euler steps land on the data. For the spiral and its gap of 0.203 between two points this formula puts g at 12.2 % away from the truth. Without noise the trained field was 12.6 % off, mean of 20 starts.' },
    { tex: t`\begin{gathered} \text{midpoint: } \; I + hG + \tfrac12 (hG)^2 = e^{hA} \;\Longrightarrow\; G = A + \frac{h^2}{6} A^3 + \cdots \\ \text{Runge-Kutta 4: } \; G = A + \frac{h^4}{120} A^5 + \cdots \end{gathered}`, say: 'The same question for the better solvers, with g(z) = Gz. On the spiral the midpoint rule moves the field by 1.0 %, Runge-Kutta 4 by 0.003 %. Yet the trained fields were 4.0 % and 3.9 % off, as means of 20 starts. So the solver is no longer what limits them. The rest comes from the net and the noisy points: without noise it was 2.9 % and 2.6 %. That is why Runge-Kutta 4 and the steps that choose themselves win nothing here.' },
  ],
  flow: {
    tex: t`\begin{aligned} \frac{dx}{dt} &= -0.15\,x - 1.2\,y, \qquad \frac{dy}{dt} = 1.2\,x - 0.15\,y \\ \Longrightarrow\quad \begin{pmatrix} x(t) \\ y(t) \end{pmatrix} &= e^{-0.15\,t} \begin{pmatrix} \cos 1.2t & -\sin 1.2t \\ \sin 1.2t & \cos 1.2t \end{pmatrix} \begin{pmatrix} x(0) \\ y(0) \end{pmatrix} \end{aligned}`,
    say: 'Here the differential equation is not a picture of the training, it is the model itself. For the spiral set the true one can be solved with pen and paper: a turn that shrinks. This shows what a solver does to it. After 12 units of time the true length is 0.165 of the first one. Runge-Kutta 4 with one step between two points is off by 0.00008 then, the midpoint by 0.024. Euler ends at the length 0.985, as if there were no friction: every step leaves the circle a little to the outside, and that eats up the shrinking. A residual network, where each layer adds something to what came in, is an Euler walk with steps of length 1. Let the layers become many and thin, and a Neural ODE is what you get.',
    signs: [['x, y', 'the two states of the spiral'], ['0.15', 'how fast it shrinks'], ['1.2', 'how fast it turns'], ['x(0), y(0)', 'where it starts']],
  },
  ways: {
    rk4: { say: 'The usual choice when the points lie at even distances. One step between two points is enough for all sets of this page.', good: 'The learned field is as near to the true one as the net and the noisy points allow: 3.9 % off on the spiral, 7.8 % on the pendulum, 4.9 % on predator and prey, as means of 20 starts.', bad: 'Four questions for every step, and nothing warns you when the steps are too long.' },
    midpoint: { say: 'One look into the middle of each step. Half the work of Runge-Kutta 4.', good: 'Here hardly worse than four questions: the field of the spiral is 4.0 % off, from 3.1 to 4.9 in 20 starts, that of predator and prey 5.2 %.', bad: 'With wide gaps between the points it falls behind quickly, because its error shrinks only with the square of the step.' },
    euler: { say: 'The simplest solver. The walk is a chain of straight lines along the arrows.', good: 'Takes about a third of the time of Runge-Kutta 4, and its walks hit the points just as well.', bad: 'The arrows are wrong all the same, 13.6 % on the spiral, from 12.8 to 14.1 in 20 starts. The net learned them for these steps. Four steps in each gap bring it down to 5.5 %.' },
    adaptive: { say: 'The method of Dormand and Prince, as in most libraries. It measures its own error in every step and chooses the next length by it.', good: 'You say how much error is allowed, not how long a step is. It slows down where the path bends and hurries where it is straight.', bad: 'The points of these sets lie close together, so one step in each gap always sufficed until the allowed error went below 0.000001. That is six questions where Runge-Kutta 4 asks four.' },
  },
  cost: { train: t`O(R\, B\, W\, m K\, |\theta|)`, predict: t`O(n\, m K\, |\theta|)`, memory: t`\begin{aligned} \text{solver: } & O(B\, W\, m K \cdot \text{units}) \\ \text{adjoint: } & O(B\, (W S + K \cdot \text{units})) \end{aligned}`, say: 'R rounds with B walks over W points, m steps between two points, K questions in a step. Back through the solver every answer is kept. With Runge-Kutta 4, 24 walks and 6 points that is 165 kB, with eight steps in each gap 1,299 kB. The adjoint equation holds 41 kB in both cases, but took about one and a half times as long.' },
  good: [
    'Time may be uneven. Each gap has its own length, and a walk can stop at any moment between two rows.',
    'What it learns is a law, not a table of next values. The arrows can be looked at, and held against what is known.',
    'Few weights. 354 numbers describe the whole field here, and longer paths need no more.',
    'With the adjoint equation the memory does not grow with the number of steps.',
  ],
  bad: [
    'It knows the field only where paths went. Within 0.2 spreads of a row that it learned from, the arrows of the pendulum were 6 % off, at a distance of 1 to 2 spreads 38 %, as means of 20 starts.',
    'Every answer is a walk of many small steps, each with a question to the net. A model that gives the next value asks once.',
    'Two paths can never cross, because one state has one speed. If something that was not measured also matters, more states have to be added.',
    'Chance from outside does not fit in. The same start always gives the same path.',
  ],
  mistakes: [
    'Using another solver later than in the training. The net fits the steps it was trained with. Train again with half the steps: if the arrows change, the steps were too long.',
    'Walks that are too short when the data are noisy. With noise 0.2 on the spiral and one point in each walk the field was 57 % off, with six points 15 %, as means of 20 starts.',
    'Walks that are too long. With 40 points the same 500 rounds took seven times as long and left 12 % error in place of 3.9 %, as medians of 20 starts. The worst start left 56 %.',
    'Leaving time in its raw unit. If a state needs a thousand units to move, the speeds are tiny numbers and the net learns them slowly.',
    'Trusting the adjoint slope blindly. With rough steps it is not the slope of the loss that you compute. With one Euler step in each gap it was 6 to 8 % away at the start and 15 to 18 % after half of the rounds, as medians of 20 starts.',
    'Reading the walk far beyond the data as knowledge. Small errors of the field add up along the way.',
  ],
  code: {
    numpy: `import numpy as np

rng = np.random.default_rng(1)
t = np.linspace(0, 5, 31)
def spiral(x, y):                                      # the true path from (x, y), measured with a little noise
    c, s, r = np.cos(1.2 * t), np.sin(1.2 * t), np.exp(-0.15 * t)
    return np.column_stack([t, r * (c * x - s * y), r * (s * x + c * y)]) + rng.normal(scale=[0, 0.01, 0.01], size=(31, 3))
X = np.vstack([spiral(2, 0), spiral(-1, 1)])           # columns: time and two states

Z = (X[:, 1:] - X[:, 1:].mean(0)) / X[:, 1:].std(0)
steps = np.vstack([np.diff(Z[:31], axis=0), np.diff(Z[31:], axis=0)])
pace = np.sqrt((steps ** 2).mean()) / (t[1] - t[0])
h, W = (t[1] - t[0]) * pace, 6                         # step of the solver, points in a walk
first = np.array([i for i in range(62) if i % 31 + W < 31])

theta = [rng.normal(scale=0.3, size=s) for s in ((2, 16), 16, (16, 2), 2)]

def f(z):                                              # the net: speed of every state
    a = np.tanh(z @ theta[0] + theta[1])
    return a @ theta[2] + theta[3], (z, a)

def back(kept, g, slopes):                             # slope for the answer -> slopes for weights and place
    z, a = kept
    d = (g @ theta[2].T) * (1 - a ** 2)
    for s, v in zip(slopes, (z.T @ d, d.sum(0), a.T @ g, g.sum(0))):
        s += v
    return d @ theta[0].T

def step(z):                                           # Runge-Kutta 4
    k1, q1 = f(z)
    k2, q2 = f(z + h / 2 * k1)
    k3, q3 = f(z + h / 2 * k2)
    k4, q4 = f(z + h * k3)
    return z + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4), (q1, q2, q3, q4)

def loss_and_slopes():
    z, walk, miss = Z[first], [], []
    for p in range(1, W + 1):
        z, kept = step(z)
        walk.append(kept)
        miss.append(z - Z[first + p])
    slopes, a, n = [np.zeros_like(v) for v in theta], 0, W * miss[0].size
    for (q1, q2, q3, q4), m in zip(walk[::-1], miss[::-1]):
        a = a + 2 * m / n                              # the jump at a measured point
        s4 = back(q4, h / 6 * a, slopes)
        s3 = back(q3, h / 3 * a + h * s4, slopes)
        s2 = back(q2, h / 3 * a + h / 2 * s3, slopes)
        s1 = back(q1, h / 6 * a + h / 2 * s2, slopes)
        a = a + s1 + s2 + s3 + s4
    return sum((m ** 2).sum() for m in miss) / n, slopes

slope = loss_and_slopes()[1][0][1, 3]                  # is it right? Move one weight and look at the loss
theta[0][1, 3] += 1e-5; up = loss_and_slopes()[0]
theta[0][1, 3] -= 2e-5; down = loss_and_slopes()[0]
theta[0][1, 3] += 1e-5
print('slope', slope, 'by trying', (up - down) / 2e-5)

m, s = [np.zeros_like(v) for v in theta], [np.zeros_like(v) for v in theta]
for r in range(1000):                                  # Adam
    loss, slopes = loss_and_slopes()
    rate = 0.03 / 2 * (1 + np.cos(np.pi * r / 1000))
    for i, g in enumerate(slopes):
        m[i] += 0.1 * (g - m[i])
        s[i] += 0.001 * (g * g - s[i])
        theta[i] -= rate * (m[i] / (1 - 0.9 ** (r + 1))) / (np.sqrt(s[i] / (1 - 0.999 ** (r + 1))) + 1e-8)

path = [Z[[0, 31]]]                                    # both whole paths, from their first points
for _ in range(30):
    path.append(step(path[-1])[0])
answer = np.stack(path)[:, :, 0].T.ravel() * X[:, 1].std() + X[:, 1].mean()
print('loss', loss, 'farthest from the data', np.abs(answer - X[:, 1]).max())`,
    library: `import numpy as np
import torch

rng = np.random.default_rng(1)
t = np.linspace(0, 5, 31)
def spiral(x, y):
    c, s, r = np.cos(1.2 * t), np.sin(1.2 * t), np.exp(-0.15 * t)
    return np.column_stack([t, r * (c * x - s * y), r * (s * x + c * y)]) + rng.normal(scale=[0, 0.01, 0.01], size=(31, 3))
X = np.vstack([spiral(2, 0), spiral(-1, 1)])

Z = torch.tensor((X[:, 1:] - X[:, 1:].mean(0)) / X[:, 1:].std(0), dtype=torch.float32)
pace = torch.cat([Z[:31].diff(dim=0), Z[31:].diff(dim=0)]).square().mean().sqrt().item() / (t[1] - t[0])
h, W = float((t[1] - t[0]) * pace), 6
first = torch.tensor([i for i in range(62) if i % 31 + W < 31])
goal = torch.stack([Z[first + p] for p in range(1, W + 1)])

torch.manual_seed(0)
f = torch.nn.Sequential(torch.nn.Linear(2, 16), torch.nn.Tanh(), torch.nn.Linear(16, 2))

def walk(z, points):                                   # the package torchdiffeq has this ready: odeint(f, z, times, method='rk4')
    out = []
    for _ in range(points):
        k1 = f(z)
        k2 = f(z + h / 2 * k1)
        k3 = f(z + h / 2 * k2)
        k4 = f(z + h * k3)
        z = z + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        out.append(z)
    return torch.stack(out)

adam = torch.optim.Adam(f.parameters(), lr=0.03)
fall = torch.optim.lr_scheduler.CosineAnnealingLR(adam, 1000)
for r in range(1000):
    adam.zero_grad()
    loss = ((walk(Z[first], W) - goal) ** 2).mean()
    loss.backward()                                    # back through the solver
    adam.step()
    fall.step()

with torch.no_grad():
    path = torch.cat([Z[None, [0, 31]], walk(Z[[0, 31]], 30)])
answer = path[:, :, 0].T.reshape(-1).numpy() * X[:, 1].std() + X[:, 1].mean()
print('loss', loss.item(), 'farthest from the data', np.abs(answer - X[:, 1]).max())`,
    libraryName: 'PyTorch',
    way: 'rk4',
    params: { gradient: 'solver', steps: 1, window: 6, batch: 64, width: 16, depth: 1, rounds: 1000, rate: 0.03 },
    near: 0.02,
  },
  stage: { sets: ['spiral-path', 'pendulum', 'predator-prey'], set: 'spiral-path', way: 'rk4', show: [1, 2], views: ['flow', 'flow:truth', 'plane', 'series', 'bars:memory', 'values'], params: {} },
  large: null,
  related: ['physics-informed-network', 'recurrent-network', 'residual-network', 'kalman-filter', 'backpropagation', 'gradient-descent'],
  sources: [
    { title: 'R. T. Q. Chen, Y. Rubanova, J. Bettencourt, D. Duvenaud: Neural ordinary differential equations (2018)', url: 'https://arxiv.org/abs/1806.07366' },
    { title: 'K. Ott, P. Katiyar, P. Hennig, M. Tiemann: ResNet after all? Neural ODEs and their numerical solution (2020)', url: 'https://arxiv.org/abs/2007.15386' },
    { title: 'A. Gholami, K. Keutzer, G. Biros: ANODE, unconditionally accurate memory-efficient gradients for neural ODEs (2019)', url: 'https://arxiv.org/abs/1902.10298' },
    { title: 'E. Dupont, A. Doucet, Y. W. Teh: Augmented neural ODEs (2019)', url: 'https://arxiv.org/abs/1904.01681' },
    { title: 'P. Kidger: On neural differential equations (2022)', url: 'https://arxiv.org/abs/2202.02435' },
    { title: 'J. R. Dormand, P. J. Prince: A family of embedded Runge-Kutta formulae (1980)', url: 'https://doi.org/10.1016/0771-050X(80)90013-3' },
    { title: 'torchdiffeq: differential equation solvers for PyTorch, with the adjoint method', url: 'https://github.com/rtqichen/torchdiffeq' },
  ],
};
