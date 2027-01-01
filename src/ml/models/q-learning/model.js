// Q-learning: a table says what each move in each cell is worth, and every step moves one entry towards reward + best value of the next cell.
// Four ways: one step back, traces that carry news back along the way, two tables that check each other, and old moves learned again.
import { GRIDS } from '../_worlds/worlds.js';
import { costTable, loadTable, predictMove, saveTable, scoreTable, tableScores, trainTable } from '../_worlds/tabular.js';

// settings that suit a world better than the usual ones
const ADVICE = { ice: { discount: 0.99, episodes: 5000 }, 'ice-large': { discount: 0.99, episodes: 10000 } };

export default {
  slug: 'q-learning',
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
    { id: 'lambda', label: 'Length of the traces', sign: '\\lambda', kind: 'number', min: 0, max: 1, step: 0.05, def: 0.8, ways: ['traces'], say: 'At 0 only the last move learns, at 1 the whole way since the last random move.' },
    { id: 'replays', label: 'Old moves per step', kind: 'whole', min: 1, max: 30, step: 1, def: 10, ways: ['replay'], say: 'How many moves of the past are learned again after each new one.' },
  ],
  ways: [
    { id: 'one', label: 'One step', say: 'Each move changes one entry of the table.' },
    { id: 'traces', label: 'Traces', say: 'Each error also goes to the moves that led here, until a random move cuts the trace.' },
    { id: 'double', label: 'Two tables', say: 'One table picks the best next move, the other says what it is worth.' },
    { id: 'replay', label: 'Replay', say: 'The walker keeps its moves and learns old ones again after every step.' },
  ],
  where: ['browser'],
  cost: (job) => costTable(GRIDS, job),
  grads: 'none: the table moves towards a target that is not held still, no loss function has this step as its gradient',
  * train(input) { return yield* trainTable(input, { rule: 'best', worlds: GRIDS, other: 'SARSA' }); },
  predict: predictMove,
  score: (state) => scoreTable(state),
  scoreNames: tableScores,
  save: saveTable,
  load: loadTable,
};
