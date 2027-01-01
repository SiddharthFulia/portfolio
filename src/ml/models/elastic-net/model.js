// Elastic net: least squares with both penalties, a part of Σ|w_j| and a part of Σ w_j². The first picks columns, the second lets columns that say the same share a weight.
// Four ways: one weight after the other, proximal steps, the same with a jump ahead, and the whole path from a strong penalty to a weak one.
import { load, predict, save } from '../_shrink/shrink.js';
import { costOf, gradsOf, netStream, trainNet } from '../_shrink/net.js';

export default {
  slug: 'elastic-net',
  task: 'regression',
  needs: { y: 'number', rows: [2, 1000000], features: [1, 500] },
  params: [
    { id: 'strength', label: 'Strength of the penalty', sign: '\\lambda', kind: 'number', min: 0.0001, max: 1, step: 0.0001, def: 0.1, log: true, say: 'How much a weight costs. At 0.0001 it is almost least squares.' },
    { id: 'mix', label: 'Mix of the two penalties', sign: '\\alpha', kind: 'number', min: 0, max: 1, step: 0.01, def: 0.5, say: '1 is the lasso, 0 is ridge. Between them it does some of both.' },
    { id: 'rounds', label: 'Most rounds', sign: 'T', kind: 'whole', min: 1, max: 5000, step: 1, def: 2000, ways: ['coordinate', 'ista', 'fista'], say: 'The run ends earlier when nothing moves any more.' },
    { id: 'length', label: 'Step length', sign: 'r', kind: 'number', min: 0.05, max: 2.5, step: 0.05, def: 1, ways: ['ista', 'fista'], say: 'In units of the longest step that is always safe. Far above 1 the steps overshoot.' },
    { id: 'values', label: 'Values of λ', sign: 'K', kind: 'whole', min: 5, max: 200, step: 5, def: 60, ways: ['path'], say: 'How many penalties are tried on the way down.' },
    { id: 'scale', label: 'Bring columns to one scale', kind: 'switch', def: true, say: 'Without it a column in small units pays more penalty for the same effect.' },
  ],
  ways: [
    { id: 'coordinate', label: 'Coordinate descent', say: 'One weight after the other goes to its best value.' },
    { id: 'ista', label: 'Proximal steps', say: 'All weights step downhill, then both penalties pull them towards 0.' },
    { id: 'fista', label: 'With a jump ahead', say: 'The same steps from a point ahead of the last move.' },
    { id: 'path', label: 'The whole path', say: 'λ falls from where nothing is left, and each answer starts the next.' },
  ],
  where: ['browser', 'server'],
  cost: costOf,
  grads: gradsOf(null),
  * train(input) { return yield* trainNet(input, input.params.mix); },
  predict, save, load,
  stream: netStream((params) => params.mix),
};
