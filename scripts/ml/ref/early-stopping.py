"""Reference values for the lesson on early stopping: PyTorch trains with the same rows and the same patience, SciPy follows the gradient flow, scikit-learn gives ridge."""
import _ref
import numpy as np
import torch
from scipy.linalg import expm
from sklearn.linear_model import Ridge

ref, rng = _ref.Ref('early-stopping', 'PyTorch, SciPy and scikit-learn'), np.random.default_rng(5)
torch.set_num_threads(2)
torch.set_default_dtype(torch.float64)
SHAPES = {'wave': lambda u: np.sin(1.5 * np.pi * (2 * u - 1)), 'step': lambda u: np.tanh(6 * (2 * u - 1)), 'bump': lambda u: 1.6 / (1 + 12 * (2 * u - 1) ** 2) - 0.6}
places = lambda m: (np.arange(m) + 0.5) / m


def waves(u, p):
    j = np.arange(1, p + 1)
    return np.sqrt(2) * np.cos(np.pi * np.outer(u, j)) / j


def rows(shape, n, every, sigma):
    u = places(n)
    return u, SHAPES[shape](u) + sigma * rng.normal(size=n), np.arange(n) % every == 1


def patient(net, step, U, t, H, ht, rounds, patience):
    """Trains round by round, keeps the best weights, stops after `patience` rounds without a new best."""
    mse = torch.nn.functional.mse_loss
    held = lambda: mse(net(H)[:, 0], ht).item()
    copy = lambda: [q.detach().clone() for q in net.parameters()]
    best, at, kept, stopped = held(), 0, copy(), None
    for k in range(1, rounds + 1):
        step.zero_grad()
        (0.5 * mse(net(U)[:, 0], t)).backward()
        step.step()
        now = held()
        if now < best:
            best, at, kept = now, k, copy()
        if k - at >= patience:
            stopped = k
            break
    return best, at, kept, stopped


T = torch.as_tensor
test = np.linspace(0, 1, 23)
for shape, n, every, sigma, p, rate, rounds, patience in [('wave', 60, 3, 0.4, 40, 0.3, 2000, 50), ('bump', 45, 4, 0.6, 20, 1.0, 400, 12), ('step', 90, 3, 0.2, 60, 0.5, 100, 500)]:
    u, y, h = rows(shape, n, every, sigma)
    A = waves(u, p)
    mean, base = A[~h].mean(0), y[~h].mean()
    net = torch.nn.Linear(p, 1, bias=False)
    torch.nn.init.zeros_(net.weight)
    best, at, kept, stopped = patient(net, torch.optim.SGD(net.parameters(), lr=rate), T(A[~h] - mean), T(y[~h] - base), T(A[h] - mean), T(y[h] - base), rounds, patience)
    w = kept[0].numpy()[0]
    expect = {'w': w, 'round': at, 'heldBest': best, 'predict': (waves(test, p) - mean) @ w + base, **({'stopped': stopped} if stopped else {})}
    ref.case(f'descent, {shape}', data={'Y': y}, way='descent', test=test[:, None], expect=expect, near=1e-10,
             params={'shape': shape, 'rows': n, 'every': every, 'noise': sigma, 'waves': p, 'rate': rate, 'rounds': rounds, 'patience': patience, 'beyond': False})
    if n == 60:   # a batch of all rows is the same as descent, only the order of the sum is another
        ref.case('one batch of all rows', data={'Y': y}, way='batch', test=test[:, None], expect=expect, near=1e-9,
                 params={'shape': shape, 'rows': n, 'every': every, 'noise': sigma, 'waves': p, 'rate': rate, 'size': 64, 'rounds': rounds, 'patience': patience, 'beyond': False})

for shape, hidden, speed, rounds, patience in [('wave', 12, 0.02, 300, 50), ('step', 5, 0.05, 200, 20)]:
    u, y, h = rows(shape, 60, 3, 0.4)
    base, scaled = y[~h].mean(), lambda v: 6 * (2 * np.asarray(v)[:, None] - 1)
    net = torch.nn.Sequential(torch.nn.Linear(1, hidden), torch.nn.Tanh(), torch.nn.Linear(hidden, 1))
    with torch.no_grad():
        for q in net.parameters():
            q.copy_(T(rng.normal(scale=0.5, size=tuple(q.shape))))
    flat = lambda parts: np.concatenate([q.detach().numpy().T.ravel() for q in parts])      # the website lays weights down from input to output
    start = flat(net.parameters())
    best, at, kept, stopped = patient(net, torch.optim.Adam(net.parameters(), lr=speed), T(scaled(u[~h])), T(y[~h] - base), T(scaled(u[h])), T(y[h] - base), rounds, patience)
    with torch.no_grad():
        for q, v in zip(net.parameters(), kept):
            q.copy_(v)
        out = net(T(scaled(test)))[:, 0].numpy() + base
    ref.case(f'network, {shape}', data={'Y': y, 'start': start}, way='network', test=test[:, None], near=1e-7,
             expect={'w': flat(kept), 'round': at, 'heldBest': best, 'predict': out, **({'stopped': stopped} if stopped else {})},
             params={'shape': shape, 'noise': 0.4, 'hidden': hidden, 'speed': speed, 'rounds': rounds, 'patience': patience, 'beyond': False})

for shape, n, p, horizon in [('wave', 60, 40, 2000), ('bump', 30, 12, 200)]:
    u, y, h = rows(shape, n, 3, 0.4)
    A, f = waves(u, p), SHAPES[shape]
    mean, base, grid = A[~h].mean(0), y[~h].mean(), places(200)
    Z, t, m = A[~h] - mean, y[~h] - base, int((~h).sum())
    H, c, curve = Z.T @ Z / m, Z.T @ t / m, lambda w, v: (waves(v, p) - mean) @ w + base
    out = {k: [] for k in ('flowHeld', 'ridgeHeld', 'gap', 'flowNew', 'ridgeNew')}
    for time in 10 ** np.linspace(-2, np.log10(horizon), 80):
        # dw/dt = c − Hw as one linear system with a 1 at the end
        M = np.zeros((p + 1, p + 1))
        M[:p, :p], M[:p, p] = -H * time, c * time
        flow = expm(M)[:p, p]
        ridge = Ridge(alpha=m / time, fit_intercept=False, solver='svd').fit(Z, t).coef_
        for name, w in (('flow', flow), ('ridge', ridge)):
            out[f'{name}Held'].append(np.mean((curve(w, u[h]) - y[h]) ** 2))
            out[f'{name}New'].append(np.mean((curve(w, grid) - f(grid)) ** 2) + 0.16)
        out['gap'].append(np.sqrt(np.mean((curve(flow, grid) - curve(ridge, grid)) ** 2)))
    ref.case(f'flow and ridge, {shape}', data={'Y': y}, way='flow', expect=out, near=1e-8, params={'shape': shape, 'rows': n, 'noise': 0.4, 'waves': p, 'horizon': horizon})
ref.write()
