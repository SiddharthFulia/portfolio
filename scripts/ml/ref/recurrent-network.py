"""A recurrent net with plain cells against PyTorch: the same first weights, the same passages, and then the same last weights and answers."""
import _ref
import _recurrent

r = _ref.Ref('recurrent-network', 'PyTorch')
_recurrent.cases(r, 'rnn')
r.write()
