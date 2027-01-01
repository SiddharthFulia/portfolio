"""Reference values for AdaGrad, RMSProp, Adam and AdamW: every single place on the way, from torch.optim with 64 bits."""
import _ref
import torch
import _ground

ref = _ref.Ref('adam-family', 'PyTorch')
MAKE = {
    'adagrad': lambda p, rate, decay, **_: torch.optim.Adagrad(p, lr=rate, weight_decay=decay, eps=1e-10),
    'rmsprop': lambda p, rate, decay, rho, **_: torch.optim.RMSprop(p, lr=rate, alpha=rho, weight_decay=decay, eps=1e-8),
    'adam': lambda p, rate, decay, beta1, beta2, **_: torch.optim.Adam(p, lr=rate, betas=(beta1, beta2), weight_decay=decay, eps=1e-8),
    'adamw': lambda p, rate, decay, beta1, beta2, **_: torch.optim.AdamW(p, lr=rate, betas=(beta1, beta2), weight_decay=decay, eps=1e-8),
}


def case(land, way, rounds=100, stretch=25, **more):
    s = dict(rate=0.1, decay=0, beta1=0.9, beta2=0.999, rho=0.99) | more
    path = _ground.walk(land, lambda p: MAKE[way](p, **s), rounds, stretch if land == 'valley' else None)
    ref.case(f'{way} on {land}, {rounds} steps' + ''.join(f', {k} {v}' for k, v in more.items()), way=way, params={'land': land, 'rounds': rounds, 'stretch': stretch, 'rows': 'all', 'correct': True, **s},
             expect={'path': path, 'theta': path[-2:]}, near=1e-12)


for way in MAKE:
    case('valley', way)
    case('rosenbrock', way, decay=0.1)
    case('network', way, rate=0.03, decay=0.02)
case('valley', 'adam', stretch=400)
case('regression-raw', 'adam', rate=0.5)
case('logistic', 'adamw', decay=0.3)
case('rosenbrock', 'adam', beta1=0.0, beta2=0.9)
case('rough', 'adamw', beta1=0.5, beta2=0.99, decay=0.05)
case('saddle', 'rmsprop', rho=0.9, rate=0.01)
ref.write()
