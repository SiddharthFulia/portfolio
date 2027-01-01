// Long short-term memory: a cell that is only multiplied by a gate and added to, and a state that shows a part of it.
import { say, sayPair } from '../../core/fit.js';
import { recurrent } from '../_recurrent/model.js';
import { percent } from '../_recurrent/net.js';

export default recurrent({
  slug: 'lstm',
  cell: 'lstm',
  params: [
    { id: 'remember', label: 'First bias of the forget gate', sign: 'b_f', kind: 'number', min: -3, max: 5, step: 0.1, def: 1, say: 'At 1 the cell starts by keeping about 73% of itself in each step.' },
  ],
  tell({ u, i, x, h, c, oldC, gate }) {
    const f = gate('forget'), admit = gate('input'), made = gate('new'), out = gate('output');
    return [
      { phase: 'forget', eq: 'forget', put: { f_t: say(f) }, say: `Step ${i} reads “${x}”. The forget gate of unit ${u} is ${say(f)}: ${percent(f)} of the cell stays.` },
      { phase: 'write', eq: 'cell', put: { f_t: say(f), 'c_{t-1}': say(oldC), i_t: say(admit), '\\tilde c_t': say(made), c_t: say(c) }, say: `The input gate is ${say(admit)}, the new value ${say(made)}. The cell of unit ${u} ${sayPair(oldC, c)}.` },
      { phase: 'output', eq: 'output', put: { o_t: say(out), c_t: say(c), h_t: say(h) }, say: `Step ${i}, “${x}”, unit ${u}: the cell holds ${say(c)}, the output gate is ${say(out)}, so the state shows ${say(h)}.` },
    ];
  },
});
