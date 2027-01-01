"""Reference values for the transformer: whole trainings in PyTorch that begin with the same numbers as the website's net and see the same windows.

PyTorch uses its own nn.TransformerEncoderLayer with a mask, its own gradients and its own AdamW and SGD. The first numbers and the places of the
windows are drawn here and handed to the website's model as `start` and `places`.
"""
import _ref
import math
import numpy as np
import torch
from torch import nn
import torch.nn.functional as F
import sets

torch.set_default_dtype(torch.float64)
torch.set_num_threads(2)
ref = _ref.Ref('transformer', 'PyTorch')


def waves(T, d):
    place, j = torch.arange(T)[:, None].double(), torch.arange(d).double()
    angle = place / 10000 ** ((j - j % 2) / d)
    return torch.where(j % 2 == 0, angle.sin(), angle.cos())


class Net(nn.Module):
    def __init__(self, V, d, heads, blocks, T, places, before):
        super().__init__()
        self.signs = nn.Embedding(V, d)
        self.spots = nn.Embedding(T, d) if places == 'learned' else None
        self.waves = 0.05 * waves(T, d) if places == 'waves' else None
        self.blocks = nn.ModuleList(nn.TransformerEncoderLayer(d, heads, 4 * d, dropout=0.0, activation='gelu', batch_first=True, norm_first=before) for _ in range(blocks))
        self.norm = nn.LayerNorm(d) if before else None
        self.out = nn.Linear(d, V)
        for name, p in self.named_parameters():
            if 'bias' in name or 'norm' in name:
                continue
            nn.init.normal_(p, 0, 0.02) if name.startswith(('signs', 'spots')) else nn.init.xavier_uniform_(p)

    def forward(self, ids):
        T = ids.shape[1]
        x = self.signs(ids)
        if self.spots is not None:
            x = x + self.spots(torch.arange(T))
        if self.waves is not None:
            x = x + self.waves[:T]
        mask = torch.full((T, T), -math.inf).triu(1)
        for block in self.blocks:
            x = block(x, src_mask=mask)
        return self.out(x if self.norm is None else self.norm(x))

    def numbers(self):
        """In the order and the shape of the website: a dense matrix is inputs x outputs there."""
        parts = [self.signs.weight] + ([self.spots.weight] if self.spots is not None else [])
        for b in self.blocks:
            a = b.self_attn
            for W, bias in zip(a.in_proj_weight.chunk(3), a.in_proj_bias.chunk(3)):
                parts += [W.T, bias]
            parts += [a.out_proj.weight.T, a.out_proj.bias, b.linear1.weight.T, b.linear1.bias, b.linear2.weight.T, b.linear2.bias]
            parts += [b.norm1.weight, b.norm1.bias, b.norm2.weight, b.norm2.bias]
        parts += ([self.norm.weight, self.norm.bias] if self.norm is not None else []) + [self.out.weight.T, self.out.bias]
        return torch.cat([p.detach().reshape(-1) for p in parts])


def read(net, ids, T):
    """Windows that overlap by half; every row is answered by the first window that reaches it with enough of what came before."""
    n, half, out, a, done = len(ids), T // 2, [], 0, 0
    while done < n:
        a = min(a, n - T)
        p = torch.softmax(net(ids[a:a + T][None])[0], -1)
        out.append(p[done - a:])
        done, a = a + T, a + half
    return torch.cat(out)


def short(t):
    return np.round(t.numpy(), 12)


text = sets.load('sonnets')
letters = text['X'][:150, 0].astype(int)
known = sorted(set(letters))
ids = torch.tensor([known.index(c) for c in letters[:140]])
names = [text['classes'][c] for c in known]
X, y = ids[:-1].double(), ids[1:].double()
for name, way, plan, steps, size, shape in [
    ('two blocks, norms before, learned places, AdamW with warm-up', 'adamw', 'warmup', 30, 4, dict(d=8, heads=2, blocks=2, T=12, places='learned', before=True)),
    ('one block, norms after, learned places, AdamW with the cosine', 'adamw', 'cosine', 30, 6, dict(d=12, heads=3, blocks=1, T=16, places='learned', before=False)),
    ('two blocks, norms after, sine waves, momentum', 'momentum', 'constant', 25, 4, dict(d=8, heads=1, blocks=2, T=8, places='waves', before=False)),
]:
    torch.manual_seed(5)
    net = Net(len(names), **shape)
    T, start, rate, decay = shape['T'], net.numbers(), 0.01 if way == 'adamw' else 0.1, 0.05
    places = np.random.default_rng(2).integers(len(X) - T + 1, size=(steps, size))
    walk = torch.optim.AdamW(net.parameters(), lr=rate, weight_decay=decay) if way == 'adamw' else torch.optim.SGD(net.parameters(), lr=rate, momentum=0.9, weight_decay=decay)
    for k in range(steps):
        up = max(1, steps / 10)
        now = {'constant': rate, 'cosine': rate / 2 * (1 + math.cos(math.pi * k / steps)),
               'warmup': rate * (k + 1) / (up + 1) if k < up else rate / 2 * (1 + math.cos(math.pi * (k - up) / max(1, steps - up)))}[plan]
        for group in walk.param_groups:
            group['lr'] = now
        rows = torch.tensor(places[k])[:, None] + torch.arange(T)
        walk.zero_grad()
        F.cross_entropy(net(ids[rows]).reshape(-1, len(names)), ids[rows + 1].reshape(-1)).backward()
        long = math.sqrt(sum(float((p.grad ** 2).sum()) for p in net.parameters()))
        for p in net.parameters():
            p.grad *= min(1, 1 / long)
        walk.step()
    with torch.no_grad():
        P = read(net, ids[:50], T)
    ref.case(name, X=X, y=y, test=X[:50], classes=names, columns=[{'name': 'letter', 'kind': 'class', 'classes': names}], way=way, near=1e-9,
             params={'width': shape['d'], 'heads': shape['heads'], 'blocks': shape['blocks'], 'length': T, 'size': size, 'steps': steps, 'rate': 0.01, 'pace': 0.1, 'plan': plan,
                     'places': shape['places'], 'before': shape['before'], 'drop': 0, 'decay': decay},
             data={'start': short(start), 'places': places.reshape(-1)}, expect={'predict': P.argmax(-1).double(), 'proba': short(P), 'theta': short(net.numbers())})
ref.write()
