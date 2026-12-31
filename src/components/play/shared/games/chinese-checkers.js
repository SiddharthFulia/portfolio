// Chinese Checkers for two to six, by the rules of the single game. Everybody has a point
// of the star and has to fill the one across. A move is the hole a marble lies in and the
// one it goes to: [98, 65]. Side 1 begins, the others follow clockwise.
//
// The engine knows one player, who comes from the lowest point. For everybody else the
// star is turned until that is true; it looks the same after every sixth of a turn.
import { AI, BOARD, HUMAN, goalOf, homeCount, reachableFrom, scoreMove } from '../engines/chinese-checkers.js';
import { random } from '../math.js';
import { isSquare, waits } from '../turns.js';

// Which points are taken, clockwise from the lowest one. The point across is three further.
const POINTS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
const HOLES = BOARD.nodes.length;
/** TURNED[p][i]: where hole i comes to lie when the lowest point is turned to point p. */
export const TURNED = [BOARD.nodes.map((n) => n.i)];
for (let p = 1; p < 6; p++) TURNED.push(TURNED[p - 1].map((i) => { const { x, y, z } = BOARD.nodes[i]; return BOARD.keyToId.get(`${-z},${-x},${-y}`); }));

/** So many moves each, then who is nearest to home has won: nobody can keep a game open for ever. */
export const MOST = 150;

export const pointOf = (s, side) => POINTS[s.seats][side - 1];
export const sideAt = (s, seat) => ((seat - s.first + s.seats) % s.seats) + 1;
const seatAt = (s, side) => (s.first + side - 1) % s.seats;
const turn = (s) => (s.end ? -1 : seatAt(s, s.side));

/** The star as this side sees it, from the lowest point: its own marbles and those of all the others. */
const seen = (s, side) => TURNED[pointOf(s, side)].map((i) => (s.board[i] === side ? HUMAN : s.board[i] ? AI : 0));
/** Where a marble can go, with its way there, as { to, isJump, path }. */
export function waysFrom(s, from) {
  const side = s.board[from], turned = TURNED[pointOf(s, side)];
  return reachableFrom(seen(s, side), turned.indexOf(from)).map((m) => ({ ...m, to: turned[m.to], path: m.path.map((i) => turned[i]) }));
}
const holesOf = (s, side) => s.board.flatMap((v, i) => (v === side ? [i] : []));
export const movesOf = (s) => (s.end ? [] : holesOf(s, s.side).flatMap((from) => waysFrom(s, from).map((m) => [from, m.to])));
const canMove = (s, side) => holesOf(s, side).some((from) => waysFrom(s, from).length);
/** How many of its ten marbles a side has home. */
export const homeOf = (s, side) => homeCount(seen(s, side), HUMAN);
// How many rows its marbles are away from the farthest one of their goal, all together.
const wayLeft = (s, side) => seen(s, side).reduce((sum, v, i) => sum + (v === HUMAN ? BOARD.nodes[i].z + 8 : 0), 0);

const NOTES = { alone: 'Everybody else is out.', most: `${MOST} moves each: who is nearest to home has won.`, stuck: 'Nobody can move any more: who is nearest to home has won.' };

/** The goal of who has won is full, but marbles of others may stand in it. */
function noteOf(s) {
  if (s.end !== 'home') return NOTES[s.end];
  const own = homeOf(s, s.won);
  return own === 10 ? 'All ten marbles are home.' : `The goal is full, and ${own} of the 10 marbles in it are theirs.`;
}

function next(s) {
  const playing = Array.from({ length: s.seats }, (_, i) => i + 1).filter((side) => !s.out.includes(side));
  if (playing.length < 2) s.end = 'alone';
  else if (s.moves >= MOST * playing.length) s.end = 'most';
  else {
    for (let n = 1; n <= s.seats; n++) { const side = ((s.side + n - 1) % s.seats) + 1; if (playing.includes(side) && canMove(s, side)) { s.side = side; return; } }
    s.end = 'stuck';
  }
}

function places(s) {
  const score = (side) => (s.out.includes(side) ? -1e6 + s.out.indexOf(side) : side === s.won ? 1e6 : homeOf(s, side) * 1000 - wayLeft(s, side));
  const list = Array.from({ length: s.seats }, (_, seat) => ({ seat, of: score(sideAt(s, seat)) }));
  return list.map(({ seat, of }) => ({ seat, place: 1 + list.filter((x) => x.of > of).length, score: s.out.includes(sideAt(s, seat)) ? 0 : homeOf(s, sideAt(s, seat)) }));
}

// How much luck is in the computer's choice, and what the best move after this one counts.
const THINKS = [{ luck: 60, any: 10, ahead: 0 }, { luck: 7, ahead: 0 }, { luck: 1, ahead: 0.4 }];

/** The move with the most points by the engine's own measure. */
function choose(board, { luck, any, ahead }, rand) {
  const all = (b) => b.flatMap((v, from) => (v === HUMAN ? reachableFrom(b, from).map((m) => ({ from, to: m.to, score: scoreMove(b, from, m, HUMAN, true) })) : [])).sort((x, y) => y.score - x.score);
  const list = all(board).slice(0, any);
  if (ahead) for (const m of list.slice(0, 30)) { const b = [...board]; b[m.from] = 0; b[m.to] = HUMAN; m.score += ahead * (all(b)[0]?.score ?? 0); }
  for (const m of list) m.score += random(rand) * luck;
  return list.reduce((best, m) => (m.score > best.score ? m : best));
}

export default {
  id: 'chinese-checkers',
  // last: { side, path }   out: sides that play no more, in the order they left   moves: of all together   won: the side   end: why it is over
  create({ first, seed, seats = 2 }) {
    const s = { first: first % seats, seats, lot: seed % 1e6, board: Array(HOLES).fill(0), side: 1, last: null, out: [], moves: 0, won: 0, end: '' };
    POINTS[seats].forEach((p, n) => { for (const i of BOARD.bottomTriangle) s.board[TURNED[p][i]] = n + 1; });
    return s;
  },
  turn,
  move(s, seat, m) {
    const no = waits(turn(s), seat);
    if (no) return no;
    if (!Array.isArray(m) || m.length !== 2 || !m.every((i) => isSquare(i, HOLES)) || s.board[m[0]] !== s.side) return 'That is not one of your marbles.';
    const way = waysFrom(s, m[0]).find((x) => x.to === m[1]);
    if (!way) return 'That marble can\'t go there.';
    s.board[m[0]] = 0;
    s.board[m[1]] = s.side;
    s.last = { side: s.side, path: way.path };
    s.moves++;
    // Home: the point across is full, and more than half of it with own marbles.
    const goal = goalOf(HUMAN).map((i) => TURNED[pointOf(s, s.side)][i]);
    if (goal.every((i) => s.board[i]) && homeOf(s, s.side) > 5) { s.won = s.side; s.end = 'home'; } else next(s);
    return null;
  },
  over: (s) => (s.end ? { places: places(s), note: noteOf(s) } : null),
  // Not the number the computer player takes its chance from: with it somebody could work out its next moves.
  view({ lot, ...seen }) { return seen; },
  /** This seat plays no more and takes its marbles along; the others go on. */
  out(s, seat) {
    const side = sideAt(s, seat);
    if (s.end || s.out.includes(side)) return;
    s.out.push(side);
    s.board = s.board.map((v) => (v === side ? 0 : v));
    if (s.last?.side === side) s.last = null;
    if (s.side === side || s.out.length === s.seats - 1) next(s);
  },
  flag: (s, seat) => { const t = structuredClone(s); t.out.push(sideAt(t, seat)); return { places: places(t), note: 'Time ran out.' }; },
  bot(s, seat, level) {
    const side = sideAt(s, seat), turned = TURNED[pointOf(s, side)];
    const { from, to } = choose(seen(s, side), THINKS[level - 1], { rand: s.moves * 7919 + s.lot });
    return [turned[from], turned[to]];
  },
};
