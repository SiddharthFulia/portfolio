"""Reference values for learning rate schedules: every rate and every place of torch.optim.SGD under torch.optim.lr_scheduler."""
import _ref
import math

import torch
from torch.optim import lr_scheduler as plans

import _ground

ref = _ref.Ref('learning-rate-schedules', 'PyTorch')


def scheduler(way, o, T, rate, end=0.01, drops=3, factor=0.3, warm=0.2, patience=15, momentum=0.0, low=1e-4, high=30.0):
    up = max(1, min(T - 1, round(warm * T)))
    if way == 'step':
        return plans.StepLR(o, step_size=math.ceil(T / (drops + 1)), gamma=factor)
    if way == 'exponential':
        return plans.ExponentialLR(o, gamma=end ** (1 / T))
    if way == 'cosine':
        return plans.CosineAnnealingLR(o, T_max=T, eta_min=end * rate)
    if way == 'warmup':
        return plans.SequentialLR(o, [plans.LinearLR(o, start_factor=1 / (up + 1), total_iters=up), plans.CosineAnnealingLR(o, T_max=T - up, eta_min=end * rate)], milestones=[up])
    if way == 'cycle':
        return plans.OneCycleLR(o, max_lr=rate, total_steps=T, pct_start=warm, cycle_momentum=momentum > 0, max_momentum=momentum, base_momentum=max(0.0, momentum - 0.1))
    if way == 'plateau':
        return plans.ReduceLROnPlateau(o, factor=factor, patience=patience, eps=0)
    if way == 'test':
        return plans.LambdaLR(o, lambda k: (high / low) ** (k / (T - 1)))
    return plans.ConstantLR(o, factor=1.0)


def case(land, way, T=100, rate=0.3, **more):
    loss, start = _ground.LANDS[land]
    w = torch.tensor([float(v) for v in start], requires_grad=True)
    o = torch.optim.SGD([w], lr=more.get('low', 1e-4) if way == 'test' else rate, momentum=more.get('momentum', 0.0))
    s = scheduler(way, o, T, rate, **more)
    path, rates = [*w.tolist()], []
    for _ in range(T):
        rates.append(o.param_groups[0]['lr'])
        o.zero_grad()
        loss(w).backward()
        o.step()
        if way == 'plateau':
            s.step(loss(w).item())
        else:
            s.step()
        path += w.tolist()
    ref.case(f'{way} on {land}, {T} steps' + ''.join(f', {k} {v}' for k, v in more.items()), way=way, params={'land': land, 'rounds': T, 'rate': rate, 'rows': 'all', **more},
             expect={'rates': rates, 'path': path, 'theta': path[-2:]}, near=1e-12)


for way in ('constant', 'step', 'exponential', 'cosine', 'warmup', 'cycle', 'plateau'):
    case('network', way)
    case('regression', way, rate=0.1, momentum=0.9)
case('valley', 'cosine', rate=0.07, end=0.1)
case('rosenbrock', 'warmup', rate=0.0012, T=200, warm=0.5)
case('logistic', 'step', rate=5, drops=7, factor=0.5)
case('rough', 'cycle', rate=0.4, warm=0.3, momentum=0.5)
case('logistic', 'plateau', rate=8, patience=2, factor=0.7)
case('bowl', 'test', T=60, high=1.0)
ref.write()
