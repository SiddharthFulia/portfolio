// Connect Four for two. A move is a column, 0 to 6.
import { AI, HUMAN, checkWin, emptyBoard, idx, isDraw, nextRow, pickAiMove } from '../engines/connect-four.js';
import { THINK_MS, ending, isSquare, seatOf, sideOf, waits } from '../turns.js';

const DEPTH = [4, 6, 8];
const DRAWN = -1;

const turn = (s) => (s.won ? -1 : seatOf(s, s.side));

export default {
  id: 'connect-four',
  create: ({ first }) => ({ first, board: Array.from(emptyBoard()), side: HUMAN, last: -1, won: 0, line: null }),
  turn,
  move(s, seat, m) {
    const no = waits(turn(s), seat);
    if (no) return no;
    if (!isSquare(m, 7)) return 'There is no such column.';
    const row = nextRow(s.board, m);
    if (row < 0) return 'That column is full.';
    s.last = idx(row, m);
    s.board[s.last] = s.side;
    s.line = checkWin(s.board, s.side);
    s.won = s.line ? s.side : isDraw(s.board) ? DRAWN : 0;
    s.side = 3 - s.side;
    return null;
  },
  over(s) {
    if (!s.won) return null;
    if (s.won === DRAWN) return ending(-1, 'The board is full and nobody has four.');
    const step = Math.abs(s.line[1] - s.line[0]);
    return ending(seatOf(s, s.won), `Four ${step === 1 ? 'side by side' : step === 7 ? 'on top of each other' : 'on a diagonal'}.`);
  },
  view: (s) => s,
  flag: (s, seat) => ending(1 - seat, 'Time ran out.'),
  bot(s, seat, level, ms = THINK_MS) {
    // The search plays the red discs.
    const board = sideOf(s, seat) === AI ? s.board : s.board.map((v) => v && 3 - v);
    return pickAiMove(board, DEPTH[level - 1], undefined, performance.now() + ms).move;
  },
};
