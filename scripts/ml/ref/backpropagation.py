"""Reference values for backpropagation: gradients by PyTorch's autograd in 64 bits, steps by torch.optim.SGD, and the differential
equation and its adjoint by scipy's DOP853 with very small errors."""
import _ref
import numpy as np
import torch
from scipy.integrate import solve_ivp

ref = _ref.Ref('backpropagation', 'PyTorch and scipy')
torch.set_default_dtype(torch.float64)
W = [[1.1, -0.8, 0.9, 1.2], [0.3, -0.1, 0.6, 0.9]]
B, V, C = [0.6, 0.8, -0.7, -0.6], [0.4, 0.7, -0.8, -1.1], 0.3
XOR, RIGHT = [[0, 0], [0, 1], [1, 0], [1, 1]], [0, 1, 1, 0]
bends = {'tanh': torch.tanh, 'sigmoid': torch.sigmoid, 'relu': torch.relu}


def net(X, y, H, act, rate, rounds):
    X, y = torch.tensor(X, dtype=torch.float64), torch.tensor(y, dtype=torch.float64)
    parts = [torch.tensor([r[:H] for r in W]), torch.tensor(B[:H]), torch.tensor(V[:H]), torch.tensor([C])]
    for p in parts:
        p.requires_grad_(True)
    w, b, v, c = parts
    loss = lambda: ((bends[act](X @ w + b) @ v + c - y) ** 2).mean() / 2
    flat = lambda list_: torch.cat([p.reshape(-1) for p in list_]).detach().clone()
    first = loss()
    first.backward()
    grad = flat([p.grad for p in parts])
    go = torch.optim.SGD(parts, lr=rate)
    for _ in range(rounds):
        go.zero_grad()
        loss().backward()
        go.step()
    return {'loss': first, 'grad': grad, 'numeric': grad, 'theta': flat(parts), 'last': loss()}


near = {'loss': 1e-13, 'grad': 1e-13, 'numeric': 1e-8, 'theta': 1e-9, 'last': 1e-9}
for act in bends:
    for H in (1, 2, 4):
        for way in ('backward', 'forward'):
            ref.case(f'{act}, {H} hidden, one row, {way}', way=way, params={'act': act, 'hidden': H, 'x1': 0.5, 'x2': -1, 'y': -0.5, 'rate': 0.1, 'rounds': 20}, expect=net([[0.5, -1]], [-0.5], H, act, 0.1, 20), near=near)
        expect = net(XOR, RIGHT, H, act, 0.5, 300)
        if act == 'relu':
            del expect['numeric']                         # a sum is exactly 0 for one row: the corner of ReLU has no slope to compare
        ref.case(f'{act}, {H} hidden, exclusive or', way='matrix', params={'act': act, 'hidden': H, 'rate': 0.5, 'rounds': 300}, expect=expect, near=near)

# K layers that share their weights, by autograd; and the equation itself with its adjoint, solved with very small errors
T = 2
for z0, y, K in ((0.5, -0.5, 8), (-1.2, 1, 1), (2, 0.3, 64)):
    t = torch.tensor([1.2, 0.3, z0], requires_grad=True)
    z = t[2]
    for _ in range(K):
        z = z + T / K * torch.tanh(t[0] * z + t[1])
    loss = (z - y) ** 2 / 2
    loss.backward()
    w, b = 1.2, 0.3
    there = solve_ivp(lambda s, z: np.tanh(w * z + b), (0, T), [z0], method='DOP853', rtol=1e-13, atol=1e-14)
    z1 = there.y[0, -1]

    def adjoint(s, u):
        slope = 1 - np.tanh(w * u[0] + b) ** 2
        return [np.tanh(w * u[0] + b), -u[1] * w * slope, -u[1] * slope * u[0], -u[1] * slope]
    home = solve_ivp(adjoint, (T, 0), [z1, z1 - y, 0, 0], method='DOP853', rtol=1e-13, atol=1e-14).y[:, -1]
    ref.case(f'{K} layers from {z0}', way='layers', params={'layers': K, 'x1': z0, 'y': y, 'rounds': 0}, expect={'loss': loss, 'grad': t.grad, 'numeric': t.grad, 'exact': [home[2], home[3], home[1]]},
             near={'loss': 1e-13, 'grad': 1e-13, 'numeric': 1e-8, 'exact': 1e-10})
ref.write()
