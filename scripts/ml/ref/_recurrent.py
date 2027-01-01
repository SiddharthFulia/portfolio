"""The same training as src/ml/models/_recurrent, written with PyTorch: passages of some steps, the state handed on, the gradient cut between them."""
import numpy as np
import torch
from torch import nn

torch.set_default_dtype(torch.float64)
CELLS = {'rnn': nn.RNN, 'gru': nn.GRU, 'lstm': nn.LSTM}


def flat(cell, core, out):
    """All weights in the order of model.js. PyTorch has two biases for each gate; where model.js has one it is their sum."""
    bih, bhh = core.bias_ih_l0, core.bias_hh_l0
    parts = [core.weight_ih_l0.T, core.weight_hh_l0.T] + ([bih, bhh] if cell == 'gru' else [bih]) + [out.weight.T, out.bias]
    return np.concatenate([p.detach().numpy().reshape(-1) for p in parts])


def train(cell, x, target, units, back, size, steps, way, rate, clip=None, classes=0, seed=0):
    """x: n × inputs, target: class numbers, or numbers with mean 0 and deviation 1. Gives the first weights, the last ones and a function that reads rows."""
    torch.manual_seed(seed)
    x = torch.tensor(np.asarray(x, float))
    t = torch.tensor(np.asarray(target), dtype=torch.long if classes else torch.float64)
    core, out = CELLS[cell](x.shape[1], units), nn.Linear(units, classes or 1)
    learn = [*core.parameters(), *out.parameters()]
    if cell != 'gru':                                    # one bias instead of two
        core.bias_hh_l0.data.zero_()
        core.bias_hh_l0.requires_grad_(False)
        learn = [p for p in learn if p.requires_grad]
    begin = flat(cell, core, out)
    n = len(x)
    T = min(back, n)
    B = max(1, min(size, n // T))
    S = n // B
    xs, ts = x[:B * S].reshape(B, S, -1).transpose(0, 1), t[:B * S].reshape(B, S).T
    opt = (torch.optim.Adam if way == 'adam' else torch.optim.SGD)(learn, lr=rate)
    at, state, lengths = 0, None, []
    for _ in range(steps):
        if at >= S:
            at, state = 0, None
        h, state = core(xs[at:at + T], state)
        z = out(h)
        loss = nn.functional.cross_entropy(z.reshape(-1, classes), ts[at:at + T].reshape(-1)) if classes else 0.5 * ((z[..., 0] - ts[at:at + T]) ** 2).mean()
        opt.zero_grad()
        loss.backward()
        length = float(torch.sqrt(sum((p.grad ** 2).sum() for p in learn)))
        lengths.append(length)
        if clip and length > clip:
            for p in learn:
                p.grad *= clip / length
        opt.step()
        state = tuple(s.detach() for s in state) if cell == 'lstm' else state.detach()
        at += T

    def read(rows):
        with torch.no_grad():
            return out(core(torch.tensor(np.asarray(rows, float))[:, None, :])[0])[:, 0].numpy()
    return begin, flat(cell, core, out), read, lengths


def cases(r, cell):
    """Three ways, classes and numbers, one sign for each row and several columns. r: the Ref of this model."""
    rng = np.random.default_rng(7)
    hands = dict(remember=0.0) if cell != 'rnn' else {}

    def soft(z):
        e = np.exp(z - z.max(1, keepdims=True))
        return e / e.sum(1, keepdims=True)

    # one sign for each step: what came three steps before?
    n, signs = 131, rng.integers(0, 4, 131)
    y = np.array([signs[i - 3] % 3 if i > 2 else 0 for i in range(n)])
    begin, end, read, lengths = train(cell, np.eye(4)[signs], y, 6, 12, 3, 60, 'adam', 0.02, 0.4, classes=3)
    assert min(lengths) < 0.4 < max(lengths), 'the limit must cut some gradients and leave others'
    p = soft(read(np.eye(4)[signs]))
    r.case('signs, Adam with a limit', X=signs, y=y, classes=['one', 'two', 'three'], columns=[{'name': 'sign', 'kind': 'class', 'classes': ['p', 'q', 'r', 's']}],
           params=dict(units=6, back=12, size=3, steps=60, pace=0.02, clip=0.4, **hands), way='adam', expect={'theta': end, 'proba': p, 'predict': p.argmax(1)}, near=1e-8, data={'begin': begin})

    # two numbers for each step, a number as the answer
    n = 120
    X = np.column_stack([rng.normal(3, 2, n), rng.normal(-1, 0.5, n)])
    y = np.array([0.8 * X[i, 0] - 2 * X[max(0, i - 2), 1] for i in range(n)]) + 5
    Z, mean, scale = (X - X.mean(0)) / X.std(0), y.mean(), y.std()
    middle = None
    for way in ('free', 'clipped'):                      # the limit is the middle one of the lengths without a limit
        clip = middle
        begin, end, read, lengths = train(cell, Z, (y - mean) / scale, 5, 10, 4, 50, way, 0.1, clip, seed=3)
        middle = float(np.round(np.median(lengths), 2))
        assert clip is None or min(lengths) < clip < max(lengths), 'the limit must cut some gradients and leave others'
        r.case(f'two columns, {"a limit" if clip else "no limit"}', X=X, y=y, params=dict(units=5, back=10, size=4, steps=50, rate=0.1, clip=clip or 1.0, **hands), way=way,
               expect={'theta': end, 'predict': mean + scale * read(Z)[:, 0]}, near=1e-8, data={'begin': begin})

    # a clock: it learns from the last change to the next one, and goes on alone after the last row
    n, ahead = 90, 8
    clock = np.arange(n + ahead) * 0.5 + 2
    y = np.sin(0.4 * np.arange(n)) * 3 + 0.1 * np.arange(n)
    change = np.diff(y)
    mean, scale = change.mean(), change.std()
    c = np.concatenate([[0.0], (change - mean) / scale])
    x = np.concatenate([[0.0], [0.0], c[1:-1]])
    begin, end, read, _ = train(cell, x[:, None], c, 6, 20, 2, 80, 'adam', 0.02, 1.0, seed=5)
    said, feed = [y.mean()], [0.0]
    series = list(y)
    inputs = []
    for i in range(1, n + ahead):
        last, old = series[i - 1], (series[i - 2] if i > 1 else series[i - 1] - mean)
        inputs.append((last - old - mean) / scale)
        value = last + mean + scale * read(np.array(inputs)[:, None])[-1, 0]
        said.append(value)
        if i >= n:
            series.append(value)
    r.case('a clock, and steps after the last row', X=clock[:n], y=y, test=clock, params=dict(units=6, back=20, size=2, steps=80, pace=0.02, clip=1.0, **hands), way='adam',
           expect={'theta': end, 'predict': said}, near=1e-7, data={'begin': begin})
