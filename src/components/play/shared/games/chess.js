// Chess for two. chess.js knows all rules; this file keeps the game as plain data.
// A move is from, to and what a pawn becomes: 'e2e4', 'e7e8q'. Who begins has White.
import { Chess } from 'chess.js';
import { nameOf, pickMove, replay } from '../engines/chess.js';
import { THINK_MS, ending, seatOf, waits } from '../turns.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/;
const LEVELS = [{ depth: 1, slack: 90 }, { depth: 2, slack: 30 }, { depth: 8, slack: 6 }];
const NOTES = {
  mate: 'Checkmate.',
  stalemate: 'Stalemate: no move is left, and the king is not in check.',
  material: 'Not enough pieces are left to checkmate.',
  repetition: 'The same position came up three times.',
  fifty: 'Fifty moves each without a capture or a pawn move.',
};

/** The game as chess.js sees it. A position can only come back after the last capture or pawn move, so that is where it starts. */
export function chessOf(s) {
  const chess = new Chess(s.base);
  for (const m of s.since) replay(chess, m);
  return chess;
}

const side = (s) => (s.fen.split(' ')[1] === 'w' ? 1 : 2);
const turn = (s) => (s.end ? -1 : seatOf(s, side(s)));

const endOf = (chess) => (chess.isCheckmate() ? 'mate' : chess.isStalemate() ? 'stalemate' : chess.isInsufficientMaterial() ? 'material'
  : chess.isThreefoldRepetition() ? 'repetition' : chess.isDrawByFiftyMoves() ? 'fifty' : '');

/** Whether `color` could still mate if the other side helped: what decides when the other side's time is up. */
export function canMate(fen, color) {
  const placed = fen.split(' ')[0], own = {}, others = {}, bishops = new Set();
  let square = 0;
  for (const c of placed) {
    if (c === '/') { square++; continue; } // eight squares and one: the colours change from row to row
    if (c >= '1' && c <= '8') { square += Number(c); continue; }
    const type = c.toLowerCase(), box = (c < 'a') === (color === 'w') ? own : others;
    box[type] = (box[type] ?? 0) + 1;
    if (type === 'b') bishops.add(square % 2);
    square++;
  }
  const { n = 0, b = 0 } = own;
  if (own.p || own.r || own.q || n + b > 2 || (n && b)) return true;
  if (!n && !b) return false;
  // A single knight needs a piece of the other side that blocks its own king, and a queen never has to.
  if (n) return n > 1 || Boolean(others.p || others.r || others.b || others.n);
  // Bishops of one colour of squares need a pawn, a knight or a bishop on the other colour.
  return bishops.size > 1 || Boolean(others.p || others.n);
}

export default {
  id: 'chess',
  // base: the position after the last capture or pawn move, since: the moves after it   sans: all moves as people write them
  create: ({ first, seed = 1 }) => ({ first, seed, base: START, since: [], fen: START, sans: [], last: '', check: false, end: '' }),
  turn,
  move(s, seat, m) {
    const no = waits(turn(s), seat);
    if (no) return no;
    if (typeof m !== 'string' || !MOVE.test(m)) return 'That is not a move.';
    const chess = chessOf(s);
    let made;
    try { made = chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); } catch { return 'That move is not possible.'; }
    if ((made.promotion ?? '') !== m.slice(4)) return 'That move is not possible.';
    s.fen = chess.fen();
    if (s.fen.split(' ')[4] === '0') { s.base = s.fen; s.since = []; } else s.since.push(m);
    s.sans.push(made.san);
    s.last = m;
    s.check = chess.inCheck();
    s.end = endOf(chess);
    return null;
  },
  over: (s) => (s.end ? ending(s.end === 'mate' ? seatOf(s, 3 - side(s)) : -1, NOTES[s.end]) : null),
  // Not the number the computer player takes its chance from: with it somebody could work out its next moves.
  view({ seed, ...seen }) { return seen; },
  flag(s, seat) {
    const other = 1 - seat;
    return canMate(s.fen, other === s.first ? 'w' : 'b') ? ending(other, 'Time ran out.') : ending(-1, 'Time ran out, but the other side has too few pieces to checkmate.');
  },
  bot(s, seat, level, ms = THINK_MS) {
    const box = { rand: s.seed + s.sans.length * 7919 };
    return nameOf(pickMove(chessOf(s), { ...LEVELS[level - 1], until: performance.now() + ms, box }));
  },
};
