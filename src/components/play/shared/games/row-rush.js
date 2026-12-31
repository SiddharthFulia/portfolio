// Row Rush: everybody has a well of their own, nine wide. Falling pieces make full rows;
// two rows or more at once go to somebody else as rubble. The last one standing wins.
//
// The pieces are the same for all: nine shapes, and each comes once before one comes again.
// Rubble rises under what somebody has built, at least WARN after it was sent, when their
// piece lies down without making a row. Rows they make take rubble away first. It goes
// around: everybody sees whom they send to, after that it is the next one's turn.
//
// Who is out has their place. A moment later they get a clean well and play on for
// practice: what they do there changes nothing for the others.
//
// Whatever happens later is kept as the step at which it happens, not as a count that runs
// down: so a picture has few new bytes, and the page works out the own well exactly. Keys
// that are held repeat here, not in the browser.
import { clamp, random, randomInt, shuffle } from '../math.js';
import { ticks } from '../protocol.js';

const W = 9, H = 18, TOP = 3, ROWS = H + TOP;      // TOP: rows above the rim, where the pieces come in
const CELLS = W * ROWS, NONE = 15, RUBBLE = 10, GROUND = 16, NEVER = 65535;
// The shapes as they come in. The first two have three cells.
const SHAPES = ['###', '##|#.', '####', '##|##', '#..|###', '..#|###', '.#.|###', '.##|##.', '##.|.##'];
const PIECES = SHAPES.length;

/** TURNS[kind][turn]: the cells [x, y] of a piece in its square box. */
const TURNS = SHAPES.map((shape) => {
  const rows = shape.split('|'), size = Math.max(rows.length, rows[0].length), sink = Math.floor((size - rows.length) / 2);
  let cells = rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[x, y + sink]] : [])));
  return [0, 1, 2, 3].map((k) => { if (k) cells = cells.map(([x, y]) => [size - 1 - y, x]); return cells; });
});
/** The place in the box that a finger holds. */
const MIDDLE = TURNS.map((turns) => turns.map((cells) => { const xs = cells.map(([x]) => x); return Math.floor((Math.min(...xs) + Math.max(...xs) + 1) / 2); }));
const START = SHAPES.map((shape, kind) => [Math.floor((W - shape.split('|')[0].length) / 2), TOP - 1 - Math.max(...TURNS[kind][0].map(([, y]) => y))]);
// Where a piece goes when it does not fit after a turn.
const KICKS = [[0, 0], [1, 0], [-1, 0], [0, -1], [1, -1], [-1, -1], [2, 0], [-2, 0]];

export const LEFT = 1, RIGHT = 2, DOWN = 4, DROP = 8, TURN = 16, BACK = 32;
const FIRST = ticks(0.17), AGAIN = ticks(0.042);   // a held key: until it repeats, and between two repeats
const FINGER = ticks(0.016);                       // a finger pulls the piece one place in this time
const SOFT = ticks(0.035);                         // a row, while DOWN is held
const REST = ticks(0.45), MOVES = 14;              // so long a piece lies until it stays; so many moves begin that anew
const PAUSE = ticks(0.09);                         // from one piece to the next
const KNOWN = 4;                                   // so many next pieces are in the picture; people are shown fewer
const WARN = ticks(1.1), AT_ONCE = 5;              // rubble: how long before, how many rows at most in one go
const SENDS = [0, 0, 1, 2, 4];                     // rows at once: rubble for the next one
const SWEEP = ticks(2.5);                          // from being out to a clean well

// Time for a row of falling. A step quicker every 20 s, and once more for everybody who is
// out. From RISE on the ground itself comes up, for all at once, more and more often; that
// begins SOONER for everybody who is out.
const PACE = [0.8, 0.68, 0.57, 0.47, 0.38, 0.3, 0.235, 0.18, 0.14, 0.11, 0.085, 0.065, 0.05].map(ticks);
const STEP = ticks(20), RISE = ticks(170), RISES = [6, 5, 4, 3, 2.5, 2, 1.5, 1.2, 1].map(ticks), SOONER = ticks(20);

/** Bag by bag from the seed, the same for everybody however far they are. A page has no seed: NONE. */
function pieceAt(s, n) {
  if (s.seed === null) return NONE;
  const box = { rand: Math.imul(s.seed ^ Math.imul(Math.floor(n / PIECES) + 1, 0x9e3779b1), 0x85ebca6b) };
  return shuffle(box, SHAPES.map((_, i) => i))[n % PIECES];
}
const newWell = (s, aim) => ({
  on: 1, place: 0, aim, n: 0, next: Array.from({ length: KNOWN }, (_, i) => pieceAt(s, i)),
  kind: NONE, turn: 0, x: 0, y: 0, moves: 0, early: 0, dir: 0,
  fall: 0, rest: 0, come: 1, again: 0, sweep: 0,
  rows: 0, sent: 0, got: 0, streak: 0, last: 0, lastAt: 0, due: [], cells: Array(CELLS).fill(0),
});

const isIn = (w) => w.on && !w.place;
const left = (s) => s.wells.reduce((n, w) => n + (isIn(w) ? 1 : 0), 0);
const levelOf = (s, w) => (w.place ? 2 : Math.min(PACE.length - 1, Math.floor(s.n / STEP) + s.wells.reduce((n, o) => n + (o.place ? 1 : 0), 0)));

function fits(w, turn, x, y) {
  for (const [cx, cy] of TURNS[w.kind][turn]) {
    const px = x + cx, py = y + cy;
    if (px < 0 || px >= W || py >= ROWS || (py >= 0 && w.cells[py * W + px])) return false;
  }
  return true;
}
const free = (w, dx, dy) => fits(w, w.turn, w.x + dx, w.y + dy);
/** How far the piece would fall. */
function depth(w) { let d = 0; while (free(w, 0, d + 1)) d++; return d; }

/** Whom this seat sends to after `from`. Itself when nobody else is in. */
function nextAim(s, seat, from) {
  for (let k = 1; k <= s.wells.length; k++) {
    const i = (from + k) % s.wells.length;
    if (i !== seat && isIn(s.wells[i])) return i;
  }
  return seat;
}
// Rubble on its way: [rows, the step from which on it may come, where its hole is]. A row
// of the ground has GROUND added to its hole: nobody can take it away.
function owe(s, w, rows, hole) {
  const same = w.due.find((d) => d[2] === hole);
  if (w.due.length < 8) w.due.push([rows, s.n + WARN, hole]); else (same ?? w.due[7])[0] += rows;
}
function send(s, seat, rows) {
  const w = s.wells[seat], to = s.wells[w.aim];
  if (w.place || !isIn(to) || w.aim === seat) return;
  w.sent += rows;
  if (s.seed !== null) owe(s, to, rows, randomInt(s, W));     // the page hears about others from the server
  w.aim = nextAim(s, seat, w.aim);
}

// It is full up to the rim. Only the server says that somebody is out.
const full = (w) => { w.kind = NONE; w.come = NEVER; };

function begin(s, w) {
  if (w.sweep) { w.sweep = 0; w.cells.fill(0); }
  w.kind = w.next.shift();
  w.n++;
  w.next.push(pieceAt(s, w.n + KNOWN - 1));
  [w.x, w.y] = START[w.kind];
  Object.assign(w, { turn: 0, moves: 0, rest: 0, fall: s.n + PACE[levelOf(s, w)] });
  if (!free(w, 0, 0)) return full(w);
  if (w.early & (TURN | BACK)) rotate(s, w, w.early & TURN ? 1 : 3);
  if (w.early & (LEFT | RIGHT)) shift(s, w, w.early & RIGHT ? 1 : -1);
  w.early = 0;
}

// After a move or a turn a piece that lies there stays a little longer, MOVES times.
function touch(s, w) {
  const lies = !free(w, 0, 1);
  if (lies || w.moves) w.moves++;
  if (!lies) w.rest = 0; else if (w.moves <= MOVES || !w.rest) w.rest = s.n + (w.moves <= MOVES ? REST : 1);
}
function shift(s, w, dx) {
  if (!free(w, dx, 0)) return false;
  w.x += dx;
  touch(s, w);
  return true;
}
function rotate(s, w, by) {
  const turn = (w.turn + by) & 3;
  for (const [dx, dy] of KICKS) {
    if ((dy && w.moves > MOVES) || !fits(w, turn, w.x + dx, w.y + dy)) continue;
    w.x += dx; w.y += dy; w.turn = turn;
    return touch(s, w);
  }
}

function lay(s, seat) {
  const w = s.wells[seat], { cells } = w;
  let over = true, rows = 0;
  for (const [cx, cy] of TURNS[w.kind][w.turn]) {
    const y = w.y + cy;
    if (y >= TOP) over = false;
    if (y >= 0) cells[y * W + w.x + cx] = w.kind + 1;
  }
  w.kind = NONE;
  w.come = s.n + PAUSE;
  for (let y = Math.max(0, w.y); y < Math.min(ROWS, w.y + 4); y++) {
    let x = 0;
    while (x < W && cells[y * W + x]) x++;
    if (x < W) continue;
    cells.copyWithin(W, 0, y * W);
    cells.fill(0, 0, W);
    rows++;
  }
  if (rows) {
    w.rows += rows; w.last = rows; w.lastAt = s.n;
    w.streak = Math.min(255, w.streak + 1);
    let gives = SENDS[rows] + (w.streak > 2 ? 1 : 0);            // the third piece in a row that makes rows gives one more
    for (let i = 0; i < rows; i++) {
      const k = w.due.findIndex((d) => d[2] < GROUND);
      if (k < 0) break;
      gives--;
      if (--w.due[k][0] === 0) w.due.splice(k, 1);
    }
    if (gives > 0) send(s, seat, gives);
    return;
  }
  w.streak = 0;
  if (over) return full(w);
  let most = AT_ONCE;
  while (most && w.due.length && w.due[0][1] <= s.n) {
    const d = w.due[0], n = Math.min(most, d[0]);
    cells.copyWithin(0, n * W);
    for (let i = CELLS - n * W; i < CELLS; i++) cells[i] = i % W === d[2] % GROUND ? 0 : RUBBLE;
    w.got = (w.got + n) & 255;
    most -= n;
    if ((d[0] -= n) === 0) w.due.shift();
  }
}

function play(s, seat, { b, hit, col }) {
  const w = s.wells[seat], sides = hit & (LEFT | RIGHT);
  if (sides) { w.dir = hit & RIGHT ? 1 : -1; w.again = s.n + FIRST; }
  else if (!(b & (w.dir > 0 ? RIGHT : LEFT))) w.dir = b & LEFT ? -1 : b & RIGHT ? 1 : 0;     // of two keys the later one counts
  if (w.kind === NONE) {
    w.early |= hit & (LEFT | RIGHT | TURN | BACK);               // pressed a moment too early
    if (s.n >= w.come && w.next[0] !== NONE) begin(s, w);
    return;
  }
  if (hit & TURN) rotate(s, w, 1);
  if (hit & BACK) rotate(s, w, 3);
  if (sides) shift(s, w, w.dir);
  else if (w.dir) { if (s.n >= w.again) { shift(s, w, w.dir); w.again = s.n + AGAIN; } }
  else if (col && s.n >= w.again) {
    const way = clamp(col - 1, 0, W - 1) - w.x - MIDDLE[w.kind][w.turn];
    if (way && shift(s, w, way > 0 ? 1 : -1)) w.again = s.n + FINGER;
  }
  if (hit & DROP) { w.y += depth(w); return lay(s, seat); }

  const time = b & DOWN ? Math.min(SOFT, PACE[levelOf(s, w)]) : PACE[levelOf(s, w)];
  w.fall = Math.min(w.fall, s.n + time);
  const lies = !free(w, 0, 1);
  if (!lies && s.n >= w.fall) { w.y++; w.fall = s.n + time; w.rest = 0; }
  if (lies && !w.rest) w.rest = s.n + (w.moves > MOVES ? 1 : REST);
  if (lies && s.n >= w.rest) lay(s, seat);
}

/* ── the computer players ─────────────────────────────────── */

// How many thoughts (16 a second) before they begin and between two presses, how far off
// their judgement is, and how much they wait for more rows at once.
const LEVELS = [null,
  { before: 18, between: 8, wrong: 4, greed: 0 },
  { before: 14, between: 6, wrong: 2, greed: 0.2 },
  { before: 8, between: 4, wrong: 1, greed: 0.5 },
];
const ALL = (1 << W) - 1;
// The pieces as rows of bits, without the empty edges of their boxes.
const BITS = TURNS.map((turns) => turns.map((cells) => {
  const x0 = Math.min(...cells.map(([x]) => x)), x1 = Math.max(...cells.map(([x]) => x)), y0 = Math.min(...cells.map(([, y]) => y)), y1 = Math.max(...cells.map(([, y]) => y));
  const rows = Array(y1 - y0 + 1).fill(0);
  for (const [x, y] of cells) rows[y - y0] |= 1 << (x - x0);
  return { x0, wide: x1 - x0 + 1, rows };
}));
const bitsOf = (cells) => Array.from({ length: ROWS }, (_, y) => { let row = 0; for (let x = 0; x < W; x++) if (cells[y * W + x]) row |= 1 << x; return row; });

/** The well after a piece fell in at column x, and how many rows that made; null when there is no room. */
function dropped(well, { rows }, x) {
  let y = 0;
  const hits = (at) => { for (let i = 0; i < rows.length; i++) if (at + i >= ROWS || well[at + i] & (rows[i] << x)) return true; return false; };
  if (hits(0)) return null;
  while (!hits(y + 1)) y++;
  const out = well.slice();
  let made = 0;
  for (let i = 0; i < rows.length; i++) {
    out[y + i] |= rows[i] << x;
    if (out[y + i] === ALL) { out.splice(y + i, 1); out.unshift(0); made++; }
  }
  return [out, made];
}
/** How good a well is to go on with: low, even, without holes. */
function worth(well) {
  let covered = 0, holes = 0, high = 0, uneven = 0, before = -1;
  const tops = Array(W).fill(0);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < W; x++) {
      const bit = 1 << x;
      if (well[y] & bit) { if (!(covered & bit)) { covered |= bit; tops[x] = ROWS - y; } } else if (covered & bit) holes++;
    }
  }
  for (const t of tops) { high += t; if (before >= 0) uneven += Math.abs(t - before); before = t; }
  const top = Math.max(...tops);
  return -0.51 * high - 0.9 * holes - 0.24 * uneven - (top > 12 ? (top - 12) * 1.5 : 0);
}
const gain = (made, k, well) => (made > 1 ? 0.8 + made * made * 0.9 * (0.4 + k.greed) : made ? (well[ROWS - 9] ? 1.2 : 0.8 - k.greed) : 0);

function plan({ cells, kind, x: here }, mind) {
  const k = LEVELS[mind.level], well = bitsOf(cells);
  let best = { turn: 0, x: here, good: -Infinity };
  for (let turn = 0; turn < 4; turn++) {
    const bits = BITS[kind][turn];
    if (BITS[kind].findIndex((o) => o.wide === bits.wide && o.rows.join() === bits.rows.join()) < turn) continue;
    for (let x = 0; x + bits.wide <= W; x++) {
      const d = dropped(well, bits, x);
      if (!d) continue;
      const good = worth(d[0]) + gain(d[1], k, d[0]) + (random(mind) - 0.5) * 2 * k.wrong;
      if (good > best.good) best = { turn, x: x - bits.x0, good };
    }
  }
  return best;
}

export default {
  id: 'row-rush',
  look: { W, H, TOP, ROWS, KNOWN, WARN, REST, RISE, STEP, SWEEP, RUBBLE, GROUND, NONE },
  TURNS, MIDDLE, START, depth,
  /** 0 to 12: how quick it is for this seat at the moment. */
  level: (s, seat) => levelOf(s, s.wells[seat]),

  create({ seats, seed }) {
    const s = { n: 0, seed: seed | 0, rand: seed | 0, ground: 0, rise: RISE, wells: [] };
    for (let i = 0; i < seats; i++) s.wells.push(newWell(s, (i + 1) % seats));
    return s;
  },
  join() {},
  leave(s, seat) {
    const w = s.wells[seat];
    if (isIn(w)) Object.assign(w, { place: left(s), made: w.rows });
    w.on = 0;
    s.wells.forEach((o, i) => { if (o.aim === seat) o.aim = nextAim(s, i, seat); });
  },

  step(s, inputs) {
    s.n++;
    const guess = s.seed === null;
    if (!guess && s.n >= s.rise) {
      const hole = GROUND + randomInt(s, W);
      for (const w of s.wells) if (isIn(w)) owe(s, w, 1, hole);
      s.rise = s.n + RISES[Math.min(s.ground++, RISES.length - 1)];
    }
    for (let i = 0; i < s.wells.length; i++) if (s.wells[i].on && inputs[i]) play(s, i, inputs[i]);
    if (guess) return;
    const out = s.wells.filter((w) => w.on && w.come === NEVER);
    if (!out.length) return;
    const place = left(s) - out.filter(isIn).length + 1;
    if (!s.ground) s.rise = Math.max(s.n + WARN, s.rise - SOONER * out.filter(isIn).length);
    // `made`: what it had when it went out. Rows of the practice after that don't count.
    for (const w of out) Object.assign(w, { made: w.place ? w.made : w.rows, place: w.place || place, come: s.n + SWEEP, sweep: 1, streak: 0, due: [] });
    s.wells.forEach((w, i) => { if (!isIn(s.wells[w.aim])) w.aim = nextAim(s, i, w.aim); });
  },

  /** Out of the match: they look on, or practise. */
  isOut: (s, seat) => s.wells[seat].place > 0,
  over(s) {
    if (left(s) > 1) return null;
    const time = `${Math.floor(s.n / 7680)}:${String(Math.floor(s.n / 128) % 60).padStart(2, '0')}`;
    return { places: s.wells.map((w, seat) => ({ seat, place: w.place || 1, score: w.made ?? w.rows })), note: `Last one standing after ${time}` };
  },

  bot(s, seat, mind) {
    const k = LEVELS[mind.level], w = s.wells[seat], still = { b: 0, col: 0 };
    if (w.kind === NONE) return still;
    if (mind.n !== w.n) Object.assign(mind, { n: w.n, wait: k.before, way: null });
    if (mind.wait-- > 0) return still;
    mind.way ??= plan(w, mind);
    mind.wait = k.between - 1;
    const by = (mind.way.turn - w.turn) & 3, col = mind.way.x + MIDDLE[w.kind][mind.way.turn] + 1;
    if (by) return { b: by === 3 ? BACK : TURN, col: 0 };
    if (w.x !== mind.way.x && !mind.pulled) { mind.pulled = true; mind.wait = 0; return { b: 0, col }; }
    mind.pulled = false;
    return { b: DROP, col };
  },

  write(s, w) {
    w.u16(s.n).u16(s.rise).u8(s.wells.length);
    for (const o of s.wells) {
      w.u8(o.on | (o.sweep << 1) | ((o.dir + 1) << 2) | (o.place << 4)).u8(o.aim).u16(o.n);
      for (let i = 0; i < KNOWN; i += 2) w.u8(o.next[i] | (o.next[i + 1] << 4));
      w.u8(o.kind | (o.turn << 4)).i8(o.x).i8(o.y).u8(Math.min(255, o.moves)).u8(o.early).u16(o.fall).u16(o.rest).u16(o.come).u16(o.again);
      w.u16(o.rows).u16(o.sent).u8(o.got).u8(o.streak).u8(o.last).u16(o.lastAt).u8(o.due.length);
      for (let i = 0; i < 8; i++) { const [rows, at, hole] = o.due[i] ?? [0, 0, 0]; w.u8(rows).u16(at).u8(hole); }
      for (let i = 0; i < CELLS; i += 2) w.u8(o.cells[i] | ((o.cells[i + 1] ?? 0) << 4));
    }
  },
  read(r) {
    const s = { n: r.u16(), seed: null, rand: 0, ground: 0, rise: r.u16(), wells: [] };
    for (let k = r.u8(); k > 0; k--) {
      const f = r.u8(), o = { on: f & 1, sweep: (f >> 1) & 1, dir: ((f >> 2) & 3) - 1, place: f >> 4, aim: r.u8(), n: r.u16(), next: [] };
      for (let i = 0; i < KNOWN; i += 2) { const b = r.u8(); o.next.push(b & 15, b >> 4); }
      const p = r.u8();
      Object.assign(o, { kind: p & 15, turn: p >> 4, x: r.i8(), y: r.i8(), moves: r.u8(), early: r.u8(), fall: r.u16(), rest: r.u16(), come: r.u16(), again: r.u16() });
      Object.assign(o, { rows: r.u16(), sent: r.u16(), got: r.u8(), streak: r.u8(), last: r.u8(), lastAt: r.u16(), due: [], cells: [] });
      const many = r.u8();
      for (let i = 0; i < 8; i++) { const d = [r.u8(), r.u16(), r.u8()]; if (i < many) o.due.push(d); }
      for (let i = 0; i < CELLS; i += 2) { const b = r.u8(); o.cells.push(b & 15); if (i + 1 < CELLS) o.cells.push(b >> 4); }
      s.wells.push(o);
    }
    return s;
  },

  input: {
    // `col`: the column a finger is over, counted from 1; 0 without a finger.
    neutral: { b: 0, col: 0 },
    write: (i, w) => w.u8(i.b).u8(i.col),
    read: (r) => ({ b: r.u8() & 63, col: Math.min(W, r.u8()) }),
  },
};
