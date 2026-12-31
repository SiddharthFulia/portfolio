// Reversi for two. A move is a square, 0 to 63, a1 first. Who has no move is passed
// over without a word from the page.
import { BLACK, EMPTY, WHITE, applyMove, countDiscs, legalMoves, makeBoard, opp, pickAiMove } from '../engines/reversi.js';
import { THINK_MS, ending, isSquare, seatOf, sideOf, waits } from '../turns.js';

// How far, and what the search minds. In a third of a second the weights of the single
// game's Hard lose to those of its Medium, so level 3 looks further with the same ones.
const THINKS = [
  [2, { endgameEmpties: 6, posWeightMul: 0.5, mobilityMul: 0.5 }],
  [4, { endgameEmpties: 8, posWeightMul: 1, mobilityMul: 1 }],
  [9, { endgameEmpties: 12, posWeightMul: 1, mobilityMul: 1 }],
];

const turn = (s) => (s.over ? -1 : seatOf(s, s.side));
const stones = (s) => { const { black, white } = countDiscs(s.board); return (seat) => (sideOf(s, seat) === BLACK ? black : white); };

export default {
  id: 'reversi',
  // last: { side, i, flips }   passed: the side that had to be passed over after it, or 0   laid: stones out of either bowl
  create: ({ first }) => ({ first, board: Array.from(makeBoard()), side: BLACK, last: null, passed: 0, laid: [0, 0], over: false }),
  turn,
  move(s, seat, m) {
    const no = waits(turn(s), seat);
    if (no) return no;
    const move = isSquare(m, 64) && legalMoves(s.board, s.side).find((x) => x.i === m);
    if (!move) return 'A stone there turns nothing over.';
    const { side } = s, other = opp(side);
    s.board = Array.from(applyMove(s.board, move, side));
    s.last = { side, i: m, flips: move.flips };
    s.laid[side - 1]++;
    s.passed = 0;
    if (legalMoves(s.board, other).length) s.side = other;
    else if (legalMoves(s.board, side).length) s.passed = other;
    else s.over = true;
    return null;
  },
  over(s) {
    if (!s.over) return null;
    const of = stones(s), a = of(0), b = of(1);
    const note = a === b ? 'As many stones on both sides.' : s.board.includes(EMPTY) ? 'Nobody could move any more.' : `${Math.max(a, b)} stones to ${Math.min(a, b)}.`;
    return ending(a === b ? -1 : a > b ? 0 : 1, note, of);
  },
  view: (s) => s,
  flag: (s, seat) => ending(1 - seat, 'Time ran out.', stones(s)),
  bot(s, seat, level, ms = THINK_MS) {
    // The search plays the white stones and stops by itself when its time is up.
    const board = sideOf(s, seat) === WHITE ? s.board : s.board.map((v) => v && 3 - v);
    return pickAiMove(board, ...THINKS[level - 1], undefined, ms).i;
  },
};
