"""GRU against PyTorch: the same first weights, the same passages, and then the same last weights and answers."""
import _ref
import _recurrent

r = _ref.Ref('gru', 'PyTorch')
_recurrent.cases(r, 'gru')
r.write()
