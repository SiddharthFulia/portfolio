// Checkers for two, by the rules of the single game: who can jump must jump, all the
// way, and a piece that is crowned stops there. A move is the square a piece stands on
// and every square it lands on: [40, 26, 12]. Side 1 has the red pieces at the bottom.
import { AI_KING, AI_MAN, DRAW_AFTER, HUMAN_KING, HUMAN_MAN, applyMove, countPieces, initialBoard, isKing, legalMoves, pickMoveBefore } from '../engines/checkers.js';
import { THINK_MS, ending, seatOf, sideOf, waits } from '../turns.js';

const RULES = { kingValue: 3, forcedCapture: true, multiJump: true };
const THINKS = [[4, 2], [6, 3], [8, 4]]; // how far, and how much a king is worth
const NAMES = [null, 'human', 'ai'];
const DRAWN = -1;

export const movesOf = (s) => (s.won ? [] : legalMoves(s.board, NAMES[s.side], RULES));

const turn = (s) => (s.won ? -1 : seatOf(s, s.side));
const pieces = (s) => { const n = countPieces(s.board); return (seat) => (sideOf(s, seat) === 1 ? n.hMen + n.hKing : n.aMen + n.aKing); };

// The board seen from the other side of the table, with the colours changed.
const TURNED = { 0: 0, [HUMAN_MAN]: AI_MAN, [HUMAN_KING]: AI_KING, [AI_MAN]: HUMAN_MAN, [AI_KING]: HUMAN_KING };
const turned = (board) => board.map((_, i) => TURNED[board[63 - i]]);

export default {
  id: 'checkers',
  // last: { side, from, path, taken, crowned, king }   calm: moves in a row of kings alone, without a jump
  create: ({ first }) => ({ first, board: Array.from(initialBoard()), side: 1, last: null, calm: 0, won: 0 }),
  turn,
  move(s, seat, m) {
    const no = waits(turn(s), seat);
    if (no) return no;
    if (!Array.isArray(m) || m.length < 2 || m.length > 13) return 'That is not a move.';
    const legal = movesOf(s);
    const move = legal.find((x) => x.from === m[0] && x.path.length === m.length - 1 && x.path.every((v, i) => v === m[i + 1]));
    if (!move) return legal[0].captures.length ? 'Who can jump has to jump, all the way.' : 'That piece can\'t go there.';
    const king = isKing(s.board[move.from]);
    s.board = Array.from(applyMove(s.board, move));
    s.last = { side: s.side, from: move.from, path: move.path, taken: move.captures, crowned: move.becomesKing, king };
    s.calm = king && !move.captures.length ? s.calm + 1 : 0;
    s.side = 3 - s.side;
    if (!movesOf(s).length) s.won = 3 - s.side;
    else if (s.calm >= DRAW_AFTER) s.won = DRAWN;
    return null;
  },
  over(s) {
    if (!s.won) return null;
    const of = pieces(s);
    if (s.won === DRAWN) return ending(-1, 'Forty moves each without a jump and without a step of a plain piece.', of);
    const seat = seatOf(s, s.won);
    return ending(seat, of(1 - seat) ? 'The other side has no move left.' : 'All pieces of the other side are taken.', of);
  },
  view: (s) => s,
  flag: (s, seat) => ending(1 - seat, 'Time ran out.', pieces(s)),
  bot(s, seat, level, ms = THINK_MS) {
    // The search plays the dark pieces, from the top of the board.
    const dark = sideOf(s, seat) === 2, [depth, kingValue] = THINKS[level - 1];
    const move = pickMoveBefore(performance.now() + ms, dark ? s.board : turned(s.board), depth, { ...RULES, kingValue });
    return [move.from, ...move.path].map((i) => (dark ? i : 63 - i));
  },
};
