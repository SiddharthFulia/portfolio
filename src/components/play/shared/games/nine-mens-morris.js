// Nine Men's Morris for two, by the rules of the single game. A move is [to] for a
// stone that is laid, [from, to] for one that goes on, and [point] for the one a mill
// takes: after a mill the same side is on turn once more. Points as in the engine.
import { AI, DRAW_AFTER, HUMAN, LATE, MILLS_AT_NODE, applyAction, applyRemoval, checkTerminal, initialState, isMillFormed, legalActions, pickAiMove, removableNodes } from '../engines/nine-mens-morris.js';
import { THINK_MS, ending, isSquare, seatOf, sideOf, waits } from '../turns.js';

const RULES = { flyingEnabled: true, millRepeat: true };
const DEEPEST = [2, 4, 7], WORTH = [0.6, 1, 1.6]; // how far, and what a mill counts
const CROSSINGS = [9, 11, 13, 15];                // the four points with the most ways
const NOTES = { shut: 'The other side can\'t move any more.', few: 'The other side has two stones left.', drawn: 'Fifty moves each without a mill.' };

const nameOf = (side) => (side === HUMAN ? 'human' : 'ai');
const turn = (s) => (s.end ? -1 : seatOf(s, s.turn));
/** The stones of a side, on the board or still beside it. */
export const stonesOf = (s, side) => s.onBoard[nameOf(side)] + 9 - s.placed[nameOf(side)];
const stones = (s) => (seat) => stonesOf(s, sideOf(s, seat));

/** What the side on turn can do, as moves. */
export function movesOf(s) {
  if (s.end) return [];
  if (s.mustRemove) return removableNodes(s.board, s.mustRemove).map((i) => [i]);
  return legalActions(s, s.turn).map((a) => (a.type === 'place' ? [a.to] : [a.from, a.to]));
}

export default {
  id: 'nine-mens-morris',
  // The state of the engine, and: does, what has just happened { type, node, from, side, mill }   last: the same without the stones taken
  // idle: moves in a row without a mill   won: the side, or 0   end: why it is over
  create: ({ first, seed }) => ({ ...initialState(RULES), board: Array(24).fill(0), first, lot: seed % 4, does: null, last: null, idle: 0, won: 0, end: '' }),
  turn,
  move(s, seat, m) {
    const no = waits(turn(s), seat);
    if (no) return no;
    const legal = Array.isArray(m) && m.length < 3 && m.every((i) => isSquare(i, 24)) && movesOf(s).some((x) => x.length === m.length && x.every((v, i) => v === m[i]));
    if (!legal) return s.mustRemove ? 'That stone is safe in a mill.' : 'A stone can\'t go there.';
    const side = s.turn, node = m.at(-1);
    if (s.mustRemove) {
      Object.assign(s, applyRemoval(s, node, side));
      s.does = { type: 'remove', node, from: null, side, mill: [] };
    } else {
      const type = m.length === 1 ? 'place' : 'move';
      Object.assign(s, applyAction(s, type === 'place' ? { type, to: node } : { type, from: m[0], to: node }, side));
      const mill = s.mustRemove ? MILLS_AT_NODE[node].filter((i) => isMillFormed(s.board, i, side)) : [];
      s.does = s.last = { type, node, from: type === 'place' ? null : m[0], side, mill };
      s.idle = type === 'move' && !mill.length ? s.idle + 1 : 0;
    }
    s.board = Array.from(s.board);
    const lost = s.mustRemove ? null : checkTerminal(s);
    if (lost) { s.won = lost === 'human' ? HUMAN : AI; s.end = stonesOf(s, 3 - s.won) < 3 ? 'few' : 'shut'; } else if (s.idle >= DRAW_AFTER) s.end = 'drawn';
    return null;
  },
  over: (s) => (s.end ? ending(s.won ? seatOf(s, s.won) : -1, NOTES[s.end], stones(s)) : null),
  // Not the number the computer player takes its chance from: with it somebody could work out its next moves.
  view({ lot, ...seen }) { return seen; },
  flag: (s, seat) => ending(1 - seat, 'Time ran out.', stones(s)),
  bot(s, seat, level, ms = THINK_MS) {
    if (!s.last) return [CROSSINGS[s.lot]];
    // One step further as long as there is time.
    const until = performance.now() + ms, state = { ...s, winner: null, millWeight: WORTH[level - 1] };
    let act;
    try { for (let depth = 1; depth <= DEEPEST[level - 1]; depth++) act = pickAiMove(state, depth, undefined, depth > 1 ? until : Infinity); } catch (err) { if (err !== LATE) throw err; }
    return act.type === 'remove' ? [act.node] : act.type === 'place' ? [act.to] : [act.from, act.to];
  },
};
