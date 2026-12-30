// Glass Hockey: two or four round mallets and a puck on a table of air.
//
// The middle of the table is 0,0; x goes across, y along. Team 0 (the even seats)
// guards the goal at -y, team 1 the one at +y. One unit is the width of the table.
// Seen from the own goal the table is the same for both teams, turned by half.
//
// A player sends one thing, the point where the mallet should go. The mallet chases
// it with a highest speed and a highest acceleration, so nobody can throw it further
// than a hand could.
import { DT, ticks } from '../protocol.js';
import { clamp, length, random, randomInt } from '../math.js';

const W = 0.5, L = 0.9;                 // half the width, half the length
const CORNER = 0.17, POST = 0.012;      // round corners, round ends of the goal line
const PUCK = 0.045, MALLET = 0.072;     // radii
const GOAL = [0.165, 0.205];            // half the goal for one, for two on a side

const TOP = 4.4, PUSH = 150, GRASP = 28;  // the mallet: highest speed, acceleration, how directly it follows
const EASY = 1.9, MOST = 3.7;           // the puck: faster than EASY gets harder and harder, faster than MOST is impossible
const DRAG = 0.24, REST = 0.03;         // what the air takes away
const CURVE = 0.028, SPIN = 60, UNWIND = 0.45;
const SLOPE = 5;                        // behind the goal line it goes down

const FAIR = 0.75, EVEN = 2;             // see slowed()

const DROP = ticks(0.7), CHEER = ticks(1.9);
const HOLD = ticks(7);                  // so long may the puck stay on one side
const LONGEST = ticks(360);             // then the better one wins, or the next goal
const SERVE = 0.42, HOME = 0.68;        // where the puck is put down and where the mallets begin, from the middle

const teamOf = (seat) => seat & 1;
const end = (team) => (team ? 1 : -1);

/** Where the mallet of a seat stands in the beginning and when its player does nothing. */
function homeOf(seat, seats) {
  const e = end(teamOf(seat));
  return [seats > 2 ? (seat < 2 ? 0.2 : -0.2) * e : 0, e * HOME];
}
/** The wish of a player as a point of the table. */
function wished(seat, input, seats) {
  if (input.home) return homeOf(seat, seats);
  const e = end(teamOf(seat));
  const x = (input.x / 65535) * 2 * (W - MALLET) - (W - MALLET);
  const y = (input.y / 65535) * (L - 2 * MALLET) - (L - MALLET);
  return e < 0 ? [x, y] : [-x, -y];
}
/** The other way round, for the page and the computer players: numbers from 0 to 65535. */
function wishFor(seat, x, y) {
  const e = -end(teamOf(seat));
  return {
    x: Math.round(clamp((x * e + W - MALLET) / (2 * (W - MALLET)), 0, 1) * 65535),
    y: Math.round(clamp((y * e + L - MALLET) / (L - 2 * MALLET), 0, 1) * 65535),
  };
}

const goalOf = (s) => GOAL[s.m.length > 2 ? 1 : 0];

function putDown(s, side, wait) {
  s.puck = { x: 0, y: side * SERVE, vx: 0, vy: 0, w: 0 };
  s.side = side;
  s.held = 0;
  s.wait = wait;
}

// One contact. n points from the thing to the puck, u is the speed of the thing.
// What slides along turns the puck, and a turning puck leaves at another angle.
function bounce(p, nx, ny, keeps, grip, ux, uy) {
  const rx = p.vx - ux, ry = p.vy - uy, into = rx * nx + ry * ny;
  if (into >= 0) return 0;
  const push = -(into < -0.12 ? 1 + keeps : 1) * into;
  const along = ry * nx - rx * ny - p.w * PUCK;
  const rub = clamp(-along / 3, -grip * push, grip * push);
  p.vx += push * nx - rub * ny;
  p.vy += push * ny + rub * nx;
  p.w = clamp(p.w - (2 * rub) / PUCK, -SPIN, SPIN);
  return -into;
}

const WALL = 0.9, WALL_GRIP = 0.1, HAND = 0.8, HAND_GRIP = 0.16;

function hitWall(p, nx, ny, deep) {
  p.x += nx * deep;
  p.y += ny * deep;
  bounce(p, nx, ny, WALL, WALL_GRIP, 0, 0);
}

function walls(p, goal) {
  const sx = p.x < 0 ? -1 : 1, sy = p.y < 0 ? -1 : 1, ax = p.x * sx, ay = p.y * sy;
  if (ay > L + POST) {                                  // in the slot of the goal
    if (ax > goal - PUCK) hitWall(p, -sx, 0, ax - goal + PUCK);
    return;
  }
  if (ax < goal + POST) {                               // in front of the opening: only its round ends are there
    const dx = ax - goal - POST, dy = ay - L - POST, d = length(dx, dy);
    if (d < PUCK + POST) hitWall(p, (dx / d) * sx, (dy / d) * sy, PUCK + POST - d);
    return;
  }
  const cx = ax - W + CORNER, cy = ay - L + CORNER;
  if (cx > 0 && cy > 0) {
    const d = length(cx, cy);
    if (d > CORNER - PUCK) hitWall(p, (-cx / d) * sx, (-cy / d) * sy, d - CORNER + PUCK);
    return;
  }
  if (ax > W - PUCK) hitWall(p, -sx, 0, ax - W + PUCK);
  if (ay > L - PUCK) hitWall(p, 0, -sy, ay - L + PUCK);
}

// A mallet stays on its half, also in the round corners.
function keepIn(m, e) {
  const x = clamp(m.x, MALLET - W, W - MALLET), y = clamp(m.y * e, MALLET, L - MALLET) * e;
  if (x !== m.x) { m.x = x; m.vx = 0; }
  if (y !== m.y) { m.y = y; m.vy = 0; }
  const sx = m.x < 0 ? -1 : 1, cx = m.x * sx - W + CORNER, cy = m.y * e - L + CORNER;
  if (cx <= 0 || cy <= 0) return;
  const d = length(cx, cy), r = CORNER - MALLET;
  if (d <= r) return;
  const nx = (cx / d) * sx, ny = (cy / d) * e, out = m.vx * nx + m.vy * ny;
  m.x -= nx * (d - r);
  m.y -= ny * (d - r);
  if (out > 0) { m.vx -= out * nx; m.vy -= out * ny; }
}

function chase(m) {
  const dx = m.tx - m.x, dy = m.ty - m.y, d = length(dx, dy);
  const quick = Math.min(TOP * m.top, d * GRASP), k = d > 1e-9 ? quick / d : 0;
  let ax = dx * k - m.vx, ay = dy * k - m.vy;
  const a = length(ax, ay), most = PUSH * DT;
  if (a > most) { ax *= most / a; ay *= most / a; }
  m.vx += ax;
  m.vy += ay;
}

// Two of one team give way to each other, softly.
function mates(s) {
  for (let i = 0; i + 2 < s.m.length; i++) {
    const a = s.m[i], b = s.m[i + 2];
    if (!a.on || !b.on) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = length(dx, dy), deep = 2 * MALLET - d;
    if (deep <= 0) continue;
    const nx = d > 1e-9 ? dx / d : 1, ny = d > 1e-9 ? dy / d : 0, by = deep * 0.2;
    a.x -= nx * by; a.y -= ny * by;
    b.x += nx * by; b.y += ny * by;
    keepIn(a, end(teamOf(i)));
    keepIn(b, end(teamOf(i)));
  }
}

function mallets(s, hard) {
  const p = s.puck;
  for (let i = 0; i < s.m.length; i++) {
    const m = s.m[i];
    if (!m.on) continue;
    let dx = p.x - m.x, dy = p.y - m.y, d = length(dx, dy);
    const deep = PUCK + MALLET - d;
    if (deep <= 0) continue;
    if (d < 1e-9) { dx = 0; dy = -end(teamOf(i)); d = 1; }
    const nx = dx / d, ny = dy / d;
    if (hard) {                                          // the puck is against a wall: the mallet has to stop
      const into = m.vx * nx + m.vy * ny;
      m.x -= nx * deep;
      m.y -= ny * deep;
      if (into > 0) { m.vx -= into * nx; m.vy -= into * ny; }
      continue;
    }
    p.x += nx * deep;
    p.y += ny * deep;
    if (bounce(p, nx, ny, HAND, HAND_GRIP, m.vx, m.vy) > 0.12) { s.by = i; s.hits = (s.hits + 1) & 31; }
  }
}

function glide(p) {
  const v = length(p.vx, p.vy);
  if (v > 0) {
    const slower = Math.min(MOST, Math.max(0, v - (v * DRAG + REST) * DT)) / v;
    const turn = p.w * CURVE * DT, k = slower / Math.sqrt(1 + turn * turn);
    const x = p.vx;
    p.vx = (x - p.vy * turn) * k;
    p.vy = (p.vy + x * turn) * k;
  }
  p.w -= p.w * UNWIND * DT;
}

// What a hit gives above EASY counts less and less.
function soften(p) {
  const v = length(p.vx, p.vy);
  if (v <= EASY) return;
  const q = (v - EASY) / (MOST - EASY), k = (EASY + (MOST - EASY) * (q / (1 + q))) / v;
  p.vx *= k;
  p.vy *= k;
}

// Somebody with a slow line hears of a shot later and has less time to answer it. So
// the puck flies towards them a little slower: by most of the time they are behind the
// other side, spread over the way from one goalkeeper to the other.
function listenToLines(s, inputs) {
  for (const team of [0, 1]) {
    let seen = -1;
    for (let i = team; i < s.m.length; i += 2) if (inputs[i] && s.m[i].on) seen = Math.max(seen, inputs[i].seen || 0);
    if (seen >= 0) s.late[team] += Math.sign(seen - s.late[team]);
  }
}
function slowed(s) {
  const p = s.puck, to = p.vy < 0 ? 0 : 1, late = (s.late[to] - s.late[1 - to]) * FAIR - EVEN;
  return late > 0 ? 1 / (1 + late * DT * length(p.vx, p.vy) * 0.85) : 1;
}

function goalAt(s, side) {                               // the puck fell in at this end
  const team = side < 0 ? 1 : 0;
  s.score[team]++;
  s.wait = CHEER;
  s.side = side;
}

// The computer players: how many thoughts ago is what they see, how far they aim
// wrong, how quick their hand is when it goes somewhere and when it strikes, how
// fast a puck may be for them to dare a strike, how often they play over the wall.
const LEVELS = [null,
  { late: 6, wrong: 0.1, hand: 0.3, strike: 0.42, dares: 0.7, wall: 0 },
  { late: 4, wrong: 0.05, hand: 0.48, strike: 0.66, dares: 1.2, wall: 0.25 },
  { late: 3, wrong: 0.022, hand: 0.75, strike: 0.95, dares: 1.7, wall: 0.4 },
];
const fold = (x) => {                                    // an x beyond a side wall comes back from it
  const most = W - PUCK;
  for (let i = 0; i < 3 && Math.abs(x) > most; i++) x = (x < 0 ? -2 : 2) * most - x;
  return x;
};

// Everything here is seen from the own goal: it is at -L, the other one at +L.
function think(s, seat, mind) {
  const k = LEVELS[mind.level], f = -end(teamOf(seat)), p = s.puck, m = s.m[seat], mx = m.x * f, my = m.y * f;
  mind.eyes ??= [];
  mind.eyes.push([p.x * f, p.y * f, p.vx * f, p.vy * f]);
  if (mind.eyes.length > k.late) mind.eyes.shift();
  const [x0, y0, vx, vy] = mind.eyes[0], ago = (mind.eyes.length - 1) / 16, fast = length(vx, vy);
  const straight = x0 + vx * ago, x = mind.level > 1 ? fold(straight) : clamp(straight, PUCK - W, W - PUCK), y = clamp(y0 + vy * ago, -L, L);
  // Somebody struck: a new guess, with a new mistake.
  const was = mind.way || [0, 0];
  if (vx * was[0] + vy * was[1] < 0.9 * fast * length(was[0], was[1]) || !mind.way) {
    mind.off = (random(mind) + random(mind) - 1) * 2 * k.wrong;
    mind.aim = null;
  }
  mind.way = [vx, vy];
  mind.sway = (mind.sway || 0) * 0.94 + (random(mind) - 0.5) * 0.02;

  let keeper = false;
  for (let i = teamOf(seat); i < s.m.length; i += 2) {
    const other = s.m[i];
    if (i !== seat && other.on && length(other.x * f - x, other.y * f - y) + (i < seat ? 0 : 0.001) < length(mx - x, my - y)) keeper = true;
  }
  const line = keeper ? -0.77 : -0.68, side = s.m.length > 2 ? homeOf(seat, s.m.length)[0] * f * 0.6 : 0;
  if (s.wait) return [side + mind.sway * 2, line, k.hand];

  const near = y < 0.02 && y > -L;
  if (near && !keeper && fast < k.dares) {
    if (!mind.aim) {
      const tx = (random(mind) - 0.5) * 1.3 * goalOf(s) + mind.off * 2;
      mind.aim = random(mind) < k.wall ? (random(mind) < 0.5 ? -2 : 2) * (W - PUCK) - tx : tx;
    }
    const px = clamp(x + vx * 0.1, PUCK - W, W - PUCK), py = clamp(y + vy * 0.1, PUCK - L, 0.04);
    const d = length(mind.aim - px, L - py), ax = (mind.aim - px) / d, ay = (L - py) / d;
    const along = (mx - px) * ax + (my - py) * ay, beside = (mx - px) * ay - (my - py) * ax;
    if (along < -0.07 && Math.abs(beside) < 0.045 + k.wrong * 0.4) return [px + ax * 0.3, py + ay * 0.3, k.strike];
    const round = along > -0.06 && Math.abs(beside) < 0.15 ? (beside < 0 ? -0.17 : 0.17) : 0;
    return [px - ax * 0.2 + ay * round, Math.max(py - ay * 0.2 - ax * round, MALLET - L), k.hand * 1.3];
  }
  if (vy < -0.2 && y > line) {
    const t = (line - y) / vy, there = x + vx * t;
    const guess = (mind.level > 1 ? fold(there) : clamp(there, -0.3, 0.3)) + mind.off * Math.min(1.5, 0.5 + t);
    return [clamp(guess, -0.27, 0.27), line, k.hand * 1.2];
  }
  if (near) return [clamp(x + mind.off, -0.27, 0.27), line, k.hand * 1.2];
  return [x * 0.35 + side + mind.sway * 3, line + mind.sway, k.hand * 0.7];
}

const both = (s) => [0, 1].map((team) => s.m.some((m, i) => m.on && teamOf(i) === team));

export default {
  id: 'glass-hockey',
  look: { W, L, CORNER, POST, PUCK, MALLET, GOAL, DROP, CHEER, HOLD, MOST, SERVE },
  teamOf, wishFor, goalOf,

  create({ options, seats, seed }) {
    const s = { t: 0, rand: seed | 0, goals: options.goals, score: [0, 0], wait: 0, side: 1, held: 0, by: -1, hits: 0, late: [0, 0], puck: null, m: [] };
    for (let i = 0; i < seats; i++) {
      const [x, y] = homeOf(i, seats);
      s.m.push({ x, y, vx: 0, vy: 0, tx: x, ty: y, top: 1, on: true });
    }
    putDown(s, randomInt(s, 2) ? 1 : -1, DROP);
    return s;
  },
  join(s, seat) { s.m[seat].on = true; },
  leave(s, seat) { s.m[seat].on = false; },

  step(s, inputs) {
    s.t++;
    const { m, puck: p } = s;
    for (let i = 0; i < m.length; i++) {
      const input = inputs[i];
      if (input) { [m[i].tx, m[i].ty] = wished(i, input, m.length); m[i].top = input.top ?? 1; }
      chase(m[i]);
    }
    if (s.t % 16 === 0) listenToLines(s, inputs);
    const waits = s.wait > 0;
    if (waits) {
      s.wait--;
      if (s.wait === DROP) putDown(s, s.side, DROP);
    }
    // In small parts, so that nothing passes through anything at any speed.
    let fastest = length(p.vx, p.vy);
    for (const k of m) fastest = Math.max(fastest, length(k.vx, k.vy) + length(p.vx, p.vy));
    const parts = 1 + Math.floor((fastest * DT) / 0.016), h = DT / parts, goal = goalOf(s), slow = slowed(s);
    for (let part = 0; part < parts; part++) {
      for (let i = 0; i < m.length; i++) {
        m[i].x += m[i].vx * h;
        m[i].y += m[i].vy * h;
        keepIn(m[i], end(teamOf(i)));
      }
      if (waits) continue;
      p.x += p.vx * h * slow;
      p.y += p.vy * h * slow;
      const before = s.hits;
      mallets(s, false);
      if (s.hits !== before) soften(p);
      walls(p, goal);
      mallets(s, true);
    }
    if (m.length > 2) mates(s);
    if (waits) return;
    glide(p);
    const side = p.y < 0 ? -1 : 1, far = p.y * side;
    if (far > L) p.vy += side * SLOPE * DT;
    if (far > L + PUCK + POST) return goalAt(s, side);
    if (side !== s.side) { s.side = side; s.held = 0; }
    else if (++s.held > HOLD) putDown(s, -side, DROP);
  },

  bot(s, seat, mind) {
    const [x, y, top] = think(s, seat, mind), f = -end(teamOf(seat));
    return { ...wishFor(seat, x * f, y * f), home: 0, top: Math.round(Math.min(1, top) * 200) / 200 };
  },

  over(s) {
    const here = both(s), [a, b] = s.score;
    let won = -1;
    if (!here[0] || !here[1]) won = here[1] ? 1 : 0;
    else if (a >= s.goals || b >= s.goals || (s.t > LONGEST && a !== b)) won = a > b ? 0 : 1;
    if (won < 0) return null;
    return {
      places: s.m.map((m, seat) => ({ seat, place: teamOf(seat) === won ? 1 : 2, score: s.score[teamOf(seat)] })),
      note: here[0] && here[1] ? `${Math.max(a, b)} to ${Math.min(a, b)}` : 'The other side left',
    };
  },

  write(s, w) {
    const p = s.puck;
    w.u8(s.m.length | (s.goals << 4)).u8(s.score[0] | (s.score[1] << 4)).u8(s.wait).u8(s.hits | ((s.by + 1) << 5));
    w.u16(Math.min(65535, s.t)).u8(s.held >> 2).u8((s.side > 0 ? 1 : 0) | s.m.reduce((bits, m, i) => bits | (m.on ? 2 << i : 0), 0));
    w.fix(p.x, 30000).fix(p.y, 30000).fix(p.vx, 8000).fix(p.vy, 8000).fix(p.w, 500).u8(s.late[0]).u8(s.late[1]);
    for (const m of s.m) w.fix(m.x, 30000).fix(m.y, 30000).fix(m.vx, 7000).fix(m.vy, 7000).fix(m.tx, 30000).fix(m.ty, 30000).u8(m.top * 200);
  },
  read(r) {
    const a = r.u8(), b = r.u8(), wait = r.u8(), c = r.u8(), t = r.u16(), held = r.u8() << 2, d = r.u8();
    const s = { t, rand: 0, goals: a >> 4, score: [b & 15, b >> 4], wait, side: d & 1 ? 1 : -1, held, by: (c >> 5) - 1, hits: c & 31, late: null, puck: null, m: [] };
    s.puck = { x: r.fix(30000), y: r.fix(30000), vx: r.fix(8000), vy: r.fix(8000), w: r.fix(500) };
    s.late = [r.u8(), r.u8()];
    for (let i = 0; i < (a & 15); i++) {
      s.m.push({ x: r.fix(30000), y: r.fix(30000), vx: r.fix(7000), vy: r.fix(7000), tx: r.fix(30000), ty: r.fix(30000), top: r.u8() / 200, on: !!(d & (2 << i)) });
    }
    return s;
  },

  // What the page keeps free of jumps: the own mallet. The puck has its own way there.
  soft: (s, seat) => (seat < 0 ? [] : [s.m[seat].x, s.m[seat].y]),
  softMost: 0.4,

  input: {
    neutral: { x: 0, y: 0, home: 1 },
    write(input, w) { if (input.home) w.u8(0); else w.u16(input.x).u16(input.y); },
    read(r) {
      if (r.left === 4) return { x: r.u16(), y: r.u16(), home: 0 };
      return r.left === 1 && r.u8() === 0 ? { x: 0, y: 0, home: 1 } : null;
    },
  },
};
