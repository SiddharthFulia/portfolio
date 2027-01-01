"""LSTM against PyTorch: the same first weights, the same passages, and then the same last weights and answers."""
import _ref
import _recurrent

r = _ref.Ref('lstm', 'PyTorch')
_recurrent.cases(r, 'lstm')
r.write()
