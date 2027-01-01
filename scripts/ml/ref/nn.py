"""Reference values for src/ml/core/nn, made with PyTorch: python scripts/ml/ref/nn.py
Every case draws its numbers in the same order as the case of the same name in scripts/ml/test-nn.mjs, from the same
generator, in the layout of the website (dense weights: inputs x outputs). Kept are the output and the gradient of sum(output * w)."""
import json
import pathlib
import warnings

warnings.filterwarnings('ignore')
import torch
import torch.nn.functional as F
from torch.func import functional_call

torch.set_default_dtype(torch.float64)
torch.set_num_threads(1)
T = torch.tensor


class Draw:
    def __init__(self, seed):
        self.s, self.leaves = seed, []

    def even(self):
        self.s = self.s * 48271 % 2147483647
        return self.s / 2147483647

    def plain(self, *shape, scale=1.0, shift=0.0):
        n = 1
        for q in shape:
            n *= q
        return T([(2 * self.even() - 1) * scale + shift for _ in range(n)]).reshape(shape)

    def __call__(self, *shape, scale=1.0, shift=0.0):
        t = self.plain(*shape, scale=scale, shift=shift).requires_grad_()
        self.leaves.append(t)
        return t


cases, extras = {}, {}


def case(f):
    cases[f.__name__] = f
    return f


def quick(**fs):
    cases.update(fs)


# ---- sums, products, shapes ----
quick(
    add=lambda v: v(3, 4) + v(3, 4),
    add_row=lambda v: v(3, 4) + v(4),
    add_column=lambda v: v(3, 4) + v(3, 1),
    add_channel=lambda v: v(2, 3, 2, 2) + v(3, 1, 1),
    add_one=lambda v: v(3, 4) + v(1),
    add_table=lambda v: v(2, 3, 4) + v(3, 4),
    sub=lambda v: v(3, 4) - v(3, 4),
    sub_column=lambda v: v(3, 4) - v(3, 1),
    mul=lambda v: v(3, 4) * v(3, 4),
    mul_row=lambda v: v(3, 4) * v(4),
    mul_channel=lambda v: v(2, 3, 2, 2) * v(3, 1, 1),
    mul_one=lambda v: v(3, 4) * v(1),
    mul_self=lambda v: (lambda a: a * a)(v(3, 4)),
    div=lambda v: v(3, 4) / v(3, 4, scale=0.5, shift=2),
    div_column=lambda v: v(3, 4) / v(3, 1, scale=0.5, shift=2),
    scale=lambda v: v(3, 4) * 2.5 - 1,
    reshape=lambda v: v(3, 4).reshape(2, 6).tanh(),
    at=lambda v: v(3, 2, 4)[1],
    part=lambda v: v(5, 4)[1:4],
    slice_1=lambda v: v(3, 6, 2)[:, 1:4],
    slice_2=lambda v: v(3, 2, 6)[:, :, 2:5],
    concat_0=lambda v: torch.cat([v(2, 3), v(4, 3)], 0),
    concat_1=lambda v: torch.cat([v(3, 2, 2), v(3, 1, 2), v(3, 3, 2)], 1),
    stack=lambda v: torch.stack([v(3, 2), v(3, 2)]),
    swap_01=lambda v: v(3, 4).transpose(0, 1),
    swap_12=lambda v: v(2, 3, 4).transpose(1, 2),
    swap_02=lambda v: v(2, 3, 4).transpose(0, 2),
    swap_13=lambda v: v(2, 3, 2, 4).transpose(1, 3),
    sum=lambda v: v(3, 4).sum(),
    mean=lambda v: v(3, 4).mean(),
    sum_0=lambda v: v(3, 4, 2).sum(0),
    sum_1=lambda v: v(3, 4, 2).sum(1),
    mean_last=lambda v: v(3, 4, 2).mean(-1),
    matmul=lambda v: v(7, 9) @ v(9, 11),
    matmul_long=lambda v: v(3, 70) @ v(70, 5),
    matmul_narrow=lambda v: v(5, 6) @ v(6, 1),
    matmul_short=lambda v: v(5, 2) @ v(2, 6),
    matmul_many=lambda v: v(2, 3, 4) @ v(4, 5),
    matmul_pairs=lambda v: v(2, 3, 4) @ v(2, 4, 5),
    matmul_turned=lambda v: v(6, 5) @ v(7, 5).T,
    matmul_pairs_turned=lambda v: v(2, 3, 4) @ v(2, 5, 4).transpose(1, 2),
    affine=lambda v: v(5, 6) @ v(6, 4) + v(4),
    affine_deep=lambda v: v(2, 3, 6) @ v(6, 4) + v(4),
    affine_two=lambda v: (lambda x, W, b, h, U: x @ W + h @ U + b)(v(5, 3), v(3, 4), v(4), v(5, 6), v(6, 4)),
)

# ---- activations and losses ----
LABELS = T([2, 0, 1, 2, 1])
quick(
    relu=lambda v: v(4, 5, scale=2).relu(),
    leaky_relu=lambda v: F.leaky_relu(v(4, 5, scale=2), 0.1),
    gelu=lambda v: F.gelu(v(4, 5, scale=4)),
    silu=lambda v: F.silu(v(4, 5, scale=4)),
    tanh=lambda v: v(4, 5, scale=2).tanh(),
    sigmoid=lambda v: v(4, 5, scale=3).sigmoid(),
    softplus=lambda v: F.softplus(v(4, 5, scale=5), threshold=1e9),
    exp=lambda v: v(4, 5).exp(),
    log=lambda v: v(4, 5, scale=1, shift=1.5).log(),
    sqrt=lambda v: v(4, 5, scale=1, shift=1.5).sqrt(),
    square=lambda v: v(4, 5) ** 2,
    sin=lambda v: v(4, 5, scale=3).sin(),
    clamp=lambda v: v(4, 5).clamp(-0.4, 0.6),
    min=lambda v: torch.minimum(v(4, 5), v(4, 5)),
    softmax=lambda v: v(4, 5, scale=3).softmax(-1),
    log_softmax=lambda v: v(2, 3, 5, scale=3).log_softmax(-1),
    pick=lambda v: v(5, 3)[torch.arange(5), LABELS],
    mse=lambda v: F.mse_loss(v(4, 5), v(4, 5)),
    huber=lambda v: F.huber_loss(v(4, 5, scale=3), v.plain(4, 5), delta=0.8),
    cross_entropy=lambda v: F.cross_entropy(v(5, 3, scale=3), LABELS),
    cross_entropy_gaps=lambda v: F.cross_entropy(v(5, 3, scale=3), T([2, -100, 1, -100, 1])),
    cross_entropy_weights=lambda v: (F.cross_entropy(v(5, 3, scale=3), LABELS, reduction='none') * T([1, 2, 0.5, 0, -1])).mean(),
    bce=lambda v: F.binary_cross_entropy_with_logits(v(4, 5, scale=4), v.plain(4, 5, scale=0.5, shift=0.5)),
    kl=lambda v: (lambda m, s: torch.distributions.kl_divergence(torch.distributions.Normal(m, (s / 2).exp()), torch.distributions.Normal(0., 1.)).sum(1).mean())(v(4, 3), v(4, 3)),
)

# ---- pictures ----
quick(
    conv=lambda v: F.conv2d(v(2, 2, 5, 6), v(3, 2, 3, 3), v(3), padding=1),
    conv_stride=lambda v: F.conv2d(v(2, 2, 7, 6), v(3, 2, 3, 2), stride=2, padding=1),
    conv_point=lambda v: F.conv2d(v(2, 3, 3, 3), v(4, 3, 1, 1), v(4)),
    conv_big=lambda v: F.conv2d(v(1, 1, 4, 4), v(2, 1, 5, 5), v(2), stride=3, padding=4),
    max_pool=lambda v: F.max_pool2d(v(2, 2, 4, 6), 2),
    max_pool_step=lambda v: F.max_pool2d(v(2, 2, 5, 5), 3, 1),
    max_pool_line=lambda v: F.max_pool2d(v(2, 2, 1, 6), (1, 2), (1, 2)),
    avg_pool=lambda v: F.avg_pool2d(v(2, 2, 4, 6), 2),
    avg_pool_step=lambda v: F.avg_pool2d(v(2, 2, 5, 5), 3, 2),
    upsample=lambda v: F.interpolate(v(2, 2, 2, 3), scale_factor=2, mode='nearest'),
)


# ---- norms ----
def batch(v, name, *shape):
    x, scale, shift = v(*shape), v(3), v(3)
    mean, var = torch.zeros(3), torch.ones(3)
    first = F.batch_norm(x, mean, var, scale, shift, training=True)
    extras[name] = torch.cat([mean, var])
    return first


quick(
    batch_norm=lambda v: batch(v, 'batch_norm', 6, 3),
    batch_norm_pictures=lambda v: batch(v, 'batch_norm_pictures', 3, 3, 2, 4),
    batch_norm_fixed=lambda v: F.batch_norm(v(6, 3), T([.1, -.2, .3]), T([.5, 1, 2]), v(3), v(3), training=False),
    layer_norm=lambda v: (lambda x, s, b: F.layer_norm(x, (5,), s, b))(v(2, 3, 5), v(5), v(5)),
)


@case
def dropout(v):
    x = v(4, 5)
    mask = T([0. if v.even() < 0.3 else 1 / 0.7 for _ in range(20)]).reshape(4, 5)
    return x * mask


# ---- words, time, attention ----
quick(embed=lambda v: F.embedding(T([[1, 4, 1], [0, 2, 4]]), v(6, 3)))


def recurrent(kind, pieces):
    def run(v):
        W, U, b = v(4, pieces * 5), v(5, pieces * 5), v(pieces * 5)
        bh = v(15) if kind == 'GRU' else torch.zeros(pieces * 5)
        xs = v.plain(6, 3, 4)
        net = getattr(torch.nn, kind)(4, 5)
        return functional_call(net, {'weight_ih_l0': W.T, 'weight_hh_l0': U.T, 'bias_ih_l0': b, 'bias_hh_l0': bh}, (xs,))[0]
    return run


quick(rnn=recurrent('RNN', 1), gru=recurrent('GRU', 3), lstm=recurrent('LSTM', 4))


def four(v, d):
    return [(v(d, d), v(d)) for _ in range(4)]


def heads(parts, d, h, q, kv, **how):
    (Q, q0), (K, k0), (V, v0), (O, o0) = parts
    net = torch.nn.MultiheadAttention(d, h, batch_first=True)
    weights = {'in_proj_weight': torch.cat([Q.T, K.T, V.T]), 'in_proj_bias': torch.cat([q0, k0, v0]), 'out_proj.weight': O.T, 'out_proj.bias': o0}
    return functional_call(net, weights, (q, kv, kv), {'need_weights': False, **how})[0]


LATER = torch.triu(torch.ones(4, 4, dtype=torch.bool), 1)
MASK = T([[1, 0, 1, 1], [1, 1, 0, 0], [0, 1, 1, 0], [1, 1, 1, 1]])
SEEN = T([[1, 1, 1, 0], [1, 1, 0, 0]])
quick(
    attention=lambda v: heads(four(v, 6), 6, 1, *[v(2, 4, 6)] * 2),
    attention_heads=lambda v: heads(four(v, 6), 6, 3, *[v(2, 4, 6)] * 2),
    attention_causal=lambda v: heads(four(v, 6), 6, 2, *[v(2, 4, 6)] * 2, attn_mask=LATER),
    attention_mask=lambda v: heads(four(v, 6), 6, 2, *[v(2, 4, 6)] * 2, attn_mask=MASK == 0),
    attention_seen=lambda v: heads(four(v, 6), 6, 2, *[v(2, 4, 6)] * 2, key_padding_mask=SEEN == 0),
    attention_across=lambda v: heads(four(v, 6), 6, 2, v(2, 4, 6), v(2, 5, 6)),
)


def block(before):
    def run(v):
        p = four(v, 6)
        (W1, b1), (W2, b2) = (v(6, 8), v(8)), (v(8, 6), v(6))
        s1, m1, s2, m2 = v(6), v(6), v(6), v(6)
        x = v(2, 4, 6)
        net = torch.nn.TransformerEncoderLayer(6, 2, 8, 0.0, 'gelu', batch_first=True, norm_first=before)
        weights = {
            'self_attn.in_proj_weight': torch.cat([q[0].T for q in p[:3]]), 'self_attn.in_proj_bias': torch.cat([q[1] for q in p[:3]]),
            'self_attn.out_proj.weight': p[3][0].T, 'self_attn.out_proj.bias': p[3][1],
            'linear1.weight': W1.T, 'linear1.bias': b1, 'linear2.weight': W2.T, 'linear2.bias': b2,
            'norm1.weight': s1, 'norm1.bias': m1, 'norm2.weight': s2, 'norm2.bias': m2}
        return functional_call(net, weights, (x,), {'src_mask': LATER})
    return run


quick(transformer_before=block(True), transformer_after=block(False))


# ---- whole trainings: 25 steps, the parameters at the end ----
def train(leaves, loss, opt):
    first = None
    for _ in range(25):
        opt.zero_grad()
        now = loss()
        first = first if first is not None else now.item()
        now.backward()
        opt.step()
    return {'out': [first, loss().item()], 'grad': torch.cat([p.detach().reshape(-1) for p in leaves]).tolist()}


def train_mlp(v):
    W1, b1, W2, b2 = v(4, 6), v(6), v(6, 3), v(3)
    x = v.plain(5, 4)
    return train(v.leaves, lambda: F.cross_entropy((x @ W1 + b1).tanh() @ W2 + b2, LABELS), torch.optim.Adam(v.leaves, lr=0.05))


def train_conv(v):
    W, b, s, m, D, d = v(4, 1, 3, 3), v(4), v(4), v(4), v(16, 3), v(3)
    x = v.plain(5, 1, 4, 4)
    mean, var = torch.zeros(4), torch.ones(4)
    net = lambda: F.max_pool2d(F.batch_norm(F.conv2d(x, W, b, padding=1), mean, var, s, m, training=True).relu(), 2).reshape(5, 16) @ D + d
    return train(v.leaves, lambda: F.cross_entropy(net(), LABELS), torch.optim.SGD(v.leaves, lr=0.05, momentum=0.9))


def short(x):
    return [float(f'{q:.12g}') for q in x]


result = {}
for i, (name, f) in enumerate(cases.items()):
    v = Draw(1000 + i)
    out = f(v)
    if out.dim() == 0:
        total = out
    else:
        total = (out * v.plain(*out.shape)).sum()
    grads = torch.autograd.grad(total, v.leaves)
    result[name] = {'seed': 1000 + i, 'out': short(out.detach().reshape(-1).tolist()), 'grad': short(torch.cat([g.reshape(-1) for g in grads]).tolist())}
    if name in extras:
        result[name]['extra'] = short(extras[name].tolist())
for i, f in enumerate([train_mlp, train_conv]):
    r = f(Draw(5000 + i))
    result[f.__name__] = {'seed': 5000 + i, 'out': short(r['out']), 'grad': short(r['grad'])}

here = pathlib.Path(__file__).with_suffix('.json')
here.write_text('{\n' + ',\n'.join(f'{json.dumps(k)}:{json.dumps(q, separators=(",", ":"))}' for k, q in result.items()) + '\n}\n', encoding='utf-8', newline='\n')
print(len(result), 'cases,', here.stat().st_size, 'bytes')
