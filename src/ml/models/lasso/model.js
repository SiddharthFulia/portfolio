// Lasso: least squares with a penalty on the size of every weight, Σ|w_j|. The corner of |w| at 0 makes weights exactly 0, so the model picks its columns.
// Four ways: one weight after the other, proximal steps, the same with a jump ahead, and the whole path from a strong penalty to a weak one.
import { load, predict, save } from '../_shrink/shrink.js';
import { costOf, gradsOf, netStream, trainNet } from '../_shrink/net.js';

export default {
  slug: 'lasso',
  task: 'regression',
  needs: { y: 'number', rows: [2, 1000000], features: [1, 500] },
  params: [
    { id: 'strength', label: 'Strength of the penalty', sign: '\\lambda', kind: 'number', min: 0.0001, max: 1, step: 0.0001, def: 0.05, log: true, say: 'At 0.0001 it is almost least squares. At 1 no scaled column can keep a weight.' },
    { id: 'rounds', label: 'Most rounds', sign: 'T', kind: 'whole', min: 1, max: 5000, step: 1, def: 2000, ways: ['coordinate', 'ista', 'fista'], say: 'The run ends earlier when nothing moves any more.' },
    { id: 'length', label: 'Step length', sign: 'r', kind: 'number', min: 0.05, max: 2.5, step: 0.05, def: 1, ways: ['ista', 'fista'], say: 'In units of the longest step that is always safe. Far above 1 the steps overshoot.' },
    { id: 'values', label: 'Values of λ', sign: 'K', kind: 'whole', min: 5, max: 200, step: 5, def: 60, ways: ['path'], say: 'How many penalties are tried on the way down.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Without it a column in small units pays more penalty for the same effect.' },
  ],
  ways: [
    { id: 'coordinate', label: 'Coordinate descent', say: 'One weight after the other goes to its best value.' },
    { id: 'ista', label: 'Proximal steps (ISTA)', say: 'All weights step downhill, then the penalty pulls them towards 0.' },
    { id: 'fista', label: 'With a jump ahead (FISTA)', say: 'The same steps from a point ahead of the last move.' },
    { id: 'path', label: 'The whole path', say: 'λ falls from where nothing is left, and each answer starts the next.' },
  ],
  where: ['browser', 'server'],
  cost: costOf,
  grads: gradsOf(1),
  * train(input) { return yield* trainNet(input, 1); },
  predict, save, load,
  stream: netStream(() => 1),
};
