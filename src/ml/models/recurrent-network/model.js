// A recurrent network with plain cells: h′ = tanh(x·W + h·U + b). The same weights at every step, and the state goes from row to row.
import { say, sayPair } from '../../core/fit.js';
import { recurrent } from '../_recurrent/model.js';

export default recurrent({
  slug: 'recurrent-network',
  cell: 'rnn',
  params: [
    { id: 'stretch', label: 'First loop is a pure turn', sign: 'g', kind: 'number', min: 0, max: 1.5, step: 0.05, def: 0, say: 'Above 0 the first U turns the state and makes it g times as long. 0: small random numbers.' },
  ],
  tell: ({ u, i, x, h, old }) => [
    { phase: 'read', eq: 'state', put: { t: i, 'h_{t-1}': say(old), h_t: say(h) }, say: `Step ${i} reads “${x}”. Unit ${u} ${sayPair(old, h)}.` },
  ],
});
