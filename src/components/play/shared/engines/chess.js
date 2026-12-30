// A small chess player for a friendly game in a room, and a quick way to play known
// moves again. The rules come from chess.js: this file only decides which of its moves
// is good. It looks at every move, then every answer, deeper each round until its time
// is up, and follows captures to their end so that it doesn't stop in the middle of an
// exchange.
//
// Both use the inner moves of chess.js (_moves, _makeMove, _undoMove, _board), because
// the open ones write down every move in words first and are thirty times slower.
// tests/rooms/tables-chess.test.mjs fails if a new version renames them.
import { random } from '../math.js';

/** 'e2e4' of an inner move. */
export const nameOf = ({ from, to, promotion = '' }) => square(from) + square(to) + promotion;
const square = (i) => 'abcdefgh'[i & 15] + (8 - (i >> 4));

/** Plays a move that is known to be allowed, without its notation. */
export function replay(chess, name) {
  chess._makeMove(chess._moves({ legal: false, square: name.slice(0, 2) }).find((m) => nameOf(m) === name));
  chess._incPositionCount();
}

const WORTH = { p: 100, n: 310, b: 325, r: 500, q: 950, k: 0 };
const MATE = 100000;
const OUT_OF_TIME = new Error('out of time');

// What a piece is worth where it stands, for White; rank 0 is the eighth.
const PLACE = {};
for (const type of 'pnbrqk') {
  PLACE[type] = Array.from({ length: 128 }, (_, i) => {
    const rank = i >> 4, file = i & 15;
    if (file > 7) return 0;
    const middle = 3.5 - Math.max(Math.abs(file - 3.5), Math.abs(rank - 3.5)); // 0 at the edge, 3 in the middle
    const far = 7 - rank;
    if (type === 'p') return (far - 1) * (far - 1) * 3 + (file > 1 && file < 6 ? far * 5 : 0) - (far === 1 && (file === 3 || file === 4) ? 12 : 0);
    if (type === 'n') return middle * 14 - (far === 0 ? 14 : 0);
    if (type === 'b') return middle * 8 - (far === 0 ? 12 : 0);
    if (type === 'r') return far === 6 ? 18 : file === 3 || file === 4 ? 8 : 0;
    if (type === 'q') return middle * 3;
    return far === 0 && (file < 3 || file > 5) ? 28 : -far * 14 - middle * 6;
  });
}
const KING_LATE = Array.from({ length: 128 }, (_, i) => (3.5 - Math.max(Math.abs((i & 15) - 3.5), Math.abs((i >> 4) - 3.5))) * 14);

// For the side to move.
function worthOf(chess) {
  const board = chess._board;
  let sum = 0, heavy = 0, white = 0, black = 0;
  for (let i = 0; i < 120; i++) {
    if (i & 0x88) { i += 7; continue; }
    const piece = board[i];
    if (!piece) continue;
    const { type, color } = piece;
    if (type === 'k') { if (color === 'w') white = i; else black = i; continue; }
    if (type !== 'p') heavy += WORTH[type];
    if (color === 'w') sum += WORTH[type] + PLACE[type][i]; else sum -= WORTH[type] + PLACE[type][i ^ 0x70];
  }
  const kings = heavy > 2600 ? PLACE.k : KING_LATE;
  sum += kings[white] - kings[black ^ 0x70];
  return chess._turn === 'w' ? sum : -sum;
}

// Captures first, the best trades before the others. Every capture counts more than 0.
const gain = (m) => (m.captured ? WORTH[m.captured] * 10 - WORTH[m.piece] : 0) + (m.promotion ? WORTH[m.promotion] : 0);
const byGain = (moves) => moves.sort((a, b) => gain(b) - gain(a));

function search(chess, depth, alpha, beta, ply, until) {
  if (performance.now() > until) throw OUT_OF_TIME;
  const us = chess._turn, checked = chess._isKingAttacked(us);
  const quiet = depth <= 0 && !checked;
  if (quiet) {
    const stand = worthOf(chess);
    if (stand >= beta || depth < -6) return stand;
    if (stand > alpha) alpha = stand;
  }
  let some = false;
  for (const m of byGain(chess._moves({ legal: false }))) {
    if (quiet && !m.captured && !m.promotion) break; // sorted: only quiet ones follow
    chess._makeMove(m);
    if (chess._isKingAttacked(us)) { chess._undoMove(); continue; }
    some = true;
    let score;
    try { score = -search(chess, depth - 1, -beta, -alpha, ply + 1, until); } finally { chess._undoMove(); }
    if (score > alpha) alpha = score;
    if (alpha >= beta) return alpha;
  }
  if (!some && !quiet) return checked ? ply - MATE : 0;
  return alpha;
}

/**
 * A move for the side to move, as an inner move of chess.js. `depth` at most, until `until` (performance.now()).
 * It takes one of the moves that are at most `slack` worse than the best (100 is a pawn); `box` is a row of math.js.
 */
export function pickMove(chess, { depth, slack, until, box }) {
  let moves = byGain(chess._moves()), pick = moves[0];
  try {
    for (let d = 1; d <= depth; d++) {
      const scores = new Map();
      let top = -Infinity;
      for (const m of moves) {
        const floor = top - slack;
        chess._makeMove(m);
        try {
          // A position that was there before is as good as a draw.
          const drawn = chess._halfMoves >= 100 || chess.isInsufficientMaterial() || chess._getPositionCount(chess._hash) > 0;
          const score = drawn ? 0 : -search(chess, d - 1, -Infinity, -floor, 1, until);
          scores.set(m, score > floor ? score : -Infinity); // up to the floor the search only says "not better"
          top = Math.max(top, score);
        } finally { chess._undoMove(); }
      }
      const good = moves.filter((m) => scores.get(m) >= top - slack);
      pick = good[Math.floor(random(box) * good.length)];
      moves = moves.sort((a, b) => scores.get(b) - scores.get(a));
      if (Math.abs(top) > MATE - 100) break;
    }
  } catch (e) {
    if (e !== OUT_OF_TIME) throw e;
  }
  return pick;
}
