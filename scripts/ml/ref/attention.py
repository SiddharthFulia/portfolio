"""Reference values for one head of attention: whole trainings in PyTorch that begin with the same numbers as the website's head.

Each row is one question with its list: [question, first signs of the items, second signs of the items]. PyTorch builds the head from its own
layers (nn.Embedding, nn.Linear, scaled_dot_product_attention), takes all rows in every step, and works out gradients and Adam by itself.
"""
import _ref
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
ref = _ref.Ref('attention', 'PyTorch')
NUMBERS = 16
TASKS = {'match': (10, 10, 10, 10), 'sort': (NUMBERS + 1, NUMBERS, 0, NUMBERS), 'reverse': (10, 10, 10, 10)}    # questions, first signs, second signs, answers


def questions(task, lists, T, rng):
    rows, answers = [], []
    for _ in range(lists):
        if task == 'match':
            keys, values = rng.permutation(10)[:T], rng.integers(10, size=T)
            for j in rng.permutation(T):
                rows.append([keys[j], *keys, *values]); answers.append(values[j])
        elif task == 'sort':
            items = rng.permutation(NUMBERS)[:T]
            for last, now in zip([NUMBERS, *np.sort(items)], np.sort(items)):
                rows.append([last, *items, *[0] * T]); answers.append(now)
        else:
            items = rng.integers(10, size=T)
            for j in range(T):
                rows.append([j, *items, *range(T)]); answers.append(items[T - 1 - j])
    return np.array(rows, float), np.array(answers, float)


class Head(nn.Module):
    def __init__(self, task, way, d):
        super().__init__()
        asks, first, second, says = TASKS[task]
        self.way, self.d = way, d
        self.first = nn.Embedding(first, d)
        self.second = nn.Embedding(second, d) if second else None
        self.asks = nn.Embedding(asks, d)
        self.Q, self.K, self.V = (nn.Linear(d, d, bias=False) for _ in range(3))
        self.u = nn.Linear(d, 1, bias=False) if way == 'additive' else None
        self.O = nn.Linear(d, says)

    def forward(self, X):
        X = X.long()
        T = (X.shape[1] - 1) // 2
        x = self.first(X[:, 1:T + 1])
        if self.second is not None:
            x = x + self.second(X[:, T + 1:])
        q, k, v = self.Q(self.asks(X[:, :1])), self.K(x), self.V(x)
        if self.way == 'additive':
            A = torch.softmax(self.u(torch.tanh(q + k)).squeeze(-1), -1)
            return self.O((A[:, None] @ v)[:, 0])
        return self.O(F.scaled_dot_product_attention(q, k, v, scale=1.0 if self.way == 'plain' else None)[:, 0])

    def numbers(self):
        """In the order and the shape of the website: a dense matrix is inputs x outputs there."""
        parts = [self.first.weight] + ([self.second.weight] if self.second is not None else []) + [self.asks.weight]
        parts += [m.weight.T for m in (self.Q, self.K, self.V)] + ([self.u.weight.T] if self.u is not None else []) + [self.O.weight.T, self.O.bias]
        return torch.cat([p.detach().reshape(-1) for p in parts])


for task, way, d, T, steps in [('match', 'scaled', 8, 4, 40), ('sort', 'scaled', 6, 5, 40), ('reverse', 'plain', 8, 5, 40), ('match', 'additive', 6, 4, 40), ('sort', 'plain', 16, 4, 25)]:
    torch.manual_seed(7)
    X, y = questions(task, 12, T, np.random.default_rng(3))
    net = Head(task, way, d)
    start, rows, truth = net.numbers().clone(), torch.tensor(X), torch.tensor(y).long()
    walk = torch.optim.Adam(net.parameters(), lr=0.02)
    for _ in range(steps):
        walk.zero_grad()
        F.cross_entropy(net(rows), truth).backward()
        walk.step()
    with torch.no_grad():
        said = net(rows)
    ref.case(f'{task}, {way}, {d} wide, {steps} steps of Adam', X=X, y=y, classes=[str(i) for i in range(TASKS[task][3])], way=way,
             params={'width': d, 'rate': 0.02, 'steps': steps}, data={'start': start, 'world': {'id': task}}, near=1e-9,
             expect={'predict': said.argmax(-1).double(), 'theta': net.numbers()})
ref.write()
