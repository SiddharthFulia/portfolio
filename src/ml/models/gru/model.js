// A gated recurrent unit: two gates between 0 and 1 decide how much of the old state is seen and how much of it stays.
import { say } from '../../core/fit.js';
import { recurrent } from '../_recurrent/model.js';
import { percent } from '../_recurrent/net.js';

export default recurrent({
  slug: 'gru',
  cell: 'gru',
  params: [
    { id: 'remember', label: 'First bias of the update gate', sign: 'b_u', kind: 'number', min: -3, max: 5, step: 0.1, def: 0, say: 'Above 0 the cell starts by keeping more of its state, and the gradient reaches further back.' },
  ],
  tell({ u, i, x, h, old, gate }) {
    const r = gate('reset'), keep = gate('update'), made = gate('new');
    return [
      { phase: 'reset', eq: 'reset', put: { r_t: say(r) }, say: `Step ${i} reads “${x}”. The reset gate of unit ${u} is ${say(r)}: so much of the old state ${say(old)} is seen.` },
      { phase: 'update', eq: 'update', put: { u_t: say(keep) }, say: `The update gate of unit ${u} is ${say(keep)}: ${percent(keep)} of the old state will stay.` },
      { phase: 'mix', eq: 'mix', put: { u_t: say(keep), 'h_{t-1}': say(old), '\\tilde h_t': say(made), h_t: say(h) }, say: `Step ${i}, “${x}”, unit ${u}: ${say(keep)} of the old ${say(old)} and ${say(1 - keep)} of the new ${say(made)} give ${say(h)}.` },
    ];
  },
});
