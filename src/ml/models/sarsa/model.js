// SARSA: like Q-learning, but the target uses the move that is really made next, random ones included. So the table learns what
// the walker's own behaviour is worth. Four ways: one step, the mean over all next moves, n rewards before the value, and traces.
import { GRIDS } from '../_worlds/worlds.js';
import { costTable, loadTable, predictMove, saveTable, scoreTable, tableScores, trainTable } from '../_worlds/tabular.js';

// settings that suit a world better than the usual ones
const ADVICE = { ice: { discount: 0.99, episodes: 5000 }, 'ice-large': { discount: 0.99, episodes: 10000 } };

export default {
  slug: 'sarsa',
  task: 'control',
  needs: null,
  worlds: GRIDS.map((w) => (ADVICE[w.id] ? { ...w, params: ADVICE[w.id] } : w)),
  params: [
    { id: 'episodes', label: 'Episodes', sign: 'K', kind: 'whole', min: 10, max: 20000, step: 10, def: 500, log: true, say: 'How many times the walker sets out from the start.' },
    { id: 'rate', label: 'Learning rate', sign: '\\alpha', kind: 'number', min: 0.01, max: 1, step: 0.01, def: 0.5, say: 'How far an entry moves towards its target.' },
    { id: 'fall', label: 'Let the rate fall', kind: 'switch', def: true, say: 'Full for the first hundred updates of an entry, then it falls like 1 over their number.' },
    { id: 'explore', label: 'Random moves', sign: '\\varepsilon', kind: 'number', min: 0, max: 1, step: 0.01, def: 0.1, say: 'The chance that the walker tries any move instead of the best one it knows.' },
    { id: 'calm', label: 'Try less and less', kind: 'switch', def: false, say: 'The chance of a random move falls in a straight line to 0 in the last episode.' },
    { id: 'discount', label: 'Discount', sign: '\\gamma', kind: 'number', min: 0, max: 1, step: 0.01, def: 1, say: 'What a reward one move later is worth. At 1 waiting costs nothing.' },
    { id: 'steps', label: 'Rewards before the value', sign: 'n', kind: 'whole', min: 1, max: 20, step: 1, def: 4, ways: ['steps'], say: 'How many real rewards the target adds up before it trusts the table.' },
    { id: 'lambda', label: 'Length of the traces', sign: '\\lambda', kind: 'number', min: 0, max: 1, step: 0.05, def: 0.8, ways: ['traces'], say: 'At 0 only the last move learns, at 1 the whole way since the start.' },
  ],
  ways: [
    { id: 'one', label: 'One step', say: 'The target uses the next move as it was drawn.' },
    { id: 'expected', label: 'Expected', say: 'The target uses the mean over all next moves, weighted by their chances.' },
    { id: 'steps', label: 'n steps', say: 'The target adds up several real rewards first.' },
    { id: 'traces', label: 'Traces', say: 'Each error goes back along the way, weaker with every move.' },
  ],
  where: ['browser'],
  cost: (job) => costTable(GRIDS, job),
  grads: 'none: the table moves towards a target that is not held still, no loss function has this step as its gradient',
  * train(input) { return yield* trainTable(input, { rule: 'next', worlds: GRIDS, other: 'Q-learning' }); },
  predict: predictMove,
  score: (state) => scoreTable(state),
  scoreNames: tableScores,
  save: saveTable,
  load: loadTable,
};
