// Wet Paint: two teams roll their colour over a floor; who has more of it at the end wins.
//
// The floor is a grid, four cells in a byte: bare, team 0, team 1 or wall. Turned by
// half it is the same, so both teams have the same way to everything.
//
// Whoever rolls is quick on their own colour and slow on the other one. The button
// throws the tin: it lands a moment later on a place that was fixed when it was thrown.
// That moment is as long as a slow line needs, so the page of whoever stands there
// already knows, and the push comes for them when it comes on the server.
import { atan2, clamp, cos, length, random, randomInt, sin, wrap } from '../math.js';
import { DT, ticks } from '../protocol.js';

const CELL = 0.5, WALL = 3;
const BODY = 0.42, ROLL = 0.7;              // radii: of a player, of what they paint
const OWN = 6.6, BARE = 5, OTHER = 3.1;     // speeds
const GRIP = 34, SLIDE = 7, TURN = 16;      // how quickly the wish is followed, also after a push
const FILL = 4.2, TRICKLE = 0.16;           // seconds for a full tin on the own colour, and the part of it that comes anywhere
const LEAST = 1 / 3, BIG = 2.6;             // so much has to be in the tin; the radius a full one paints
const WIDER = 1.1, QUICKER = 0.75, LARGER = 0.72;   // what a smaller team gets: wider rollers, quicker tins and larger ones
const FLIGHT = 28, SLIP = 52, SAFE = 150;   // steps

export const SPLASH = 1;                    // the button

const square = (x, y) => x * x + y * y;

/** Cells across and along for so many places. Eight have 36 m: write() has steps for just that much. */
const sizeOf = (seats) => [40 + 4 * seats, 26 + 2 * seats];
/** The radius a tin paints that is so full, thrown by a player of a team that needs so much help. */
const bigOf = (tin, help) => BIG * Math.sqrt(tin * (1 + LARGER * (help - 1)));

const cellAt = (s, i) => (s.cells[i >> 2] >> ((i & 3) * 2)) & 3;
function setCell(s, i, v) { const k = (i & 3) * 2; s.cells[i >> 2] = (s.cells[i >> 2] & ~(3 << k)) | (v << k); }
/** What is at a point of the floor: 0 bare, 1 and 2 the teams, 3 wall or outside. */
function at(s, x, y) {
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  return cx < 0 || cy < 0 || cx >= s.w || cy >= s.h ? WALL : cellAt(s, cy * s.w + cx);
}
function paint(s, i, team) {
  const was = cellAt(s, i);
  if (was === WALL || was === team + 1) return 0;
  if (was) s.have[was - 1]--;
  s.have[team]++;
  setCell(s, i, team + 1);
  return 1;
}
/** Calls back for every cell whose middle is in this circle. */
function around(s, x, y, r, each) {
  const x0 = Math.max(0, Math.floor((x - r) / CELL)), x1 = Math.min(s.w - 1, Math.floor((x + r) / CELL));
  const y0 = Math.max(0, Math.floor((y - r) / CELL)), y1 = Math.min(s.h - 1, Math.floor((y + r) / CELL));
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const mx = (cx + 0.5) * CELL, my = (cy + 0.5) * CELL, d = square(mx - x, my - y);
      if (d <= r * r) each(cy * s.w + cx, mx, my, d);
    }
  }
}

// Low walls, each with its twin on the other side. There is always room for two between them.
const ROOM = 5, START = 9;                  // cells
function build(s, pairs) {
  const apart = (a, b) => a[0] - ROOM >= b[2] || b[0] - ROOM >= a[2] || a[1] - ROOM >= b[3] || b[1] - ROOM >= a[3];
  for (let tries = 0; tries < 200 && s.walls.length < pairs * 2; tries++) {
    const long = 4 + randomInt(s, 7), along = random(s) < 0.5, wide = along ? long : 2, high = along ? 2 : long;
    const x = START + randomInt(s, s.w - 2 * START - wide), y = ROOM + randomInt(s, s.h - 2 * ROOM - high);
    const a = [x, y, x + wide, y + high], b = [s.w - a[2], s.h - a[3], s.w - a[0], s.h - a[1]];
    if (apart(a, b) && s.walls.every((o) => apart(a, o) && apart(b, o))) s.walls.push(a, b);
  }
  for (const [x0, y0, x1, y1] of s.walls) for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { setCell(s, y * s.w + x, WALL); s.free--; }
}

const newPlayer = () => ({
  on: 0, team: 0, x: 0, y: 0, vx: 0, vy: 0, a: 0, wx: 0, wy: 0, tin: 0.5, slip: 0, safe: 0,
  painted: 0, fly: 0, fx: 0, fy: 0, fr: 0, pushed: 0,
});

const sizeOfTeam = (s, team) => s.people.reduce((n, p) => n + (p.on && p.team === team ? 1 : 0), 0);

// Beside the others of the team, on the own end of the floor.
function place(s, seat, team, k) {
  const y = (s.h * CELL) * [0.5, 0.25, 0.75, 0.4][k & 3], x = 1.6 + 0.9 * (k & 1), W = s.w * CELL, H = s.h * CELL;
  Object.assign(s.people[seat], { on: 1, team, x: team ? W - x : x, y: team ? H - y : y, a: team ? -Math.PI : 0, vx: 0, vy: 0, wx: 0, wy: 0, slip: 0, safe: SAFE, fly: 0, tin: 0.5 });
}
function deal(s) {
  const here = s.people.flatMap((p, seat) => (p.on ? [seat] : []));
  here.forEach((seat, k) => place(s, seat, k & 1, k >> 1));
}

// How many more the others are, for every player of a team, 1 when they are not more. What it gives
// was measured with computer players of every level, so that both sides win about as often.
function helpOf(s) {
  const a = sizeOfTeam(s, 0), b = sizeOfTeam(s, 1);
  return [clamp(b / a || 1, 1, 3), clamp(a / b || 1, 1, 3)];
}
/** Half the width of what a player of a team paints. */
const rollOf = (help) => ROLL * (1 + WIDER * (help - 1));

// What lies in front of the roller, seen at three points: the parts of it in the own and in the other colour.
function before(s, p, dx, dy, r) {
  let own = 0, other = 0;
  for (let k = -1; k <= 1; k++) {
    const c = at(s, p.x + dx * (r + 0.12) - dy * k * r * 0.6, p.y + dy * (r + 0.12) + dx * k * r * 0.6);
    if (c === p.team + 1) own++; else if (c === 2 - p.team) other++;
  }
  return [own / 3, other / 3];
}

function move(s, p, help) {
  const far = length(p.wx, p.wy) / 127, go = Math.min(1, far), dx = far ? p.wx / 127 / far : 0, dy = far ? p.wy / 127 / far : 0;
  let own = 0, other = 0;
  if (far) [own, other] = before(s, p, dx, dy, rollOf(help));
  const speed = (BARE + own * (OWN - BARE) + other * (OTHER - BARE)) * go;
  const ax = dx * speed - p.vx, ay = dy * speed - p.vy, a = length(ax, ay), most = (p.slip ? SLIDE : GRIP) * DT, k = a > most ? most / a : 1;
  p.vx += ax * k; p.vy += ay * k;
  if (far && !p.slip) p.a = wrap(p.a + clamp(wrap(atan2(dy, dx) - p.a), -TURN * DT, TURN * DT));
  p.x += p.vx * DT; p.y += p.vy * DT;
  if (p.slip) p.slip--;
  if (p.safe) p.safe--;
  p.tin = Math.min(1, p.tin + (TRICKLE + (1 - TRICKLE) * own * go) * (1 + QUICKER * (help - 1)) * DT / FILL);
  walls(s, p);
}

function walls(s, p) {
  const W = s.w * CELL - BODY, H = s.h * CELL - BODY;
  if (p.x < BODY) { p.x = BODY; p.vx = Math.max(0, p.vx); } else if (p.x > W) { p.x = W; p.vx = Math.min(0, p.vx); }
  if (p.y < BODY) { p.y = BODY; p.vy = Math.max(0, p.vy); } else if (p.y > H) { p.y = H; p.vy = Math.min(0, p.vy); }
  for (const w of s.walls) {
    const x0 = w[0] * CELL, y0 = w[1] * CELL, x1 = w[2] * CELL, y1 = w[3] * CELL;
    let nx = p.x - clamp(p.x, x0, x1), ny = p.y - clamp(p.y, y0, y1), d = length(nx, ny), deep = BODY - d;
    if (deep <= 0) continue;
    if (d < 1e-6) {                          // the middle is inside: out by the shortest way
      const ways = [p.x - x0, x1 - p.x, p.y - y0, y1 - p.y], least = Math.min(...ways), k = ways.indexOf(least);
      nx = [-1, 1, 0, 0][k]; ny = [0, 0, -1, 1][k]; d = 1; deep = least + BODY;
    }
    nx /= d; ny /= d;
    p.x += nx * deep; p.y += ny * deep;
    const into = p.vx * nx + p.vy * ny;
    if (into < 0) { p.vx -= into * nx; p.vy -= into * ny; }
  }
}

// A cell under two rollers belongs to the nearer one.
function roll(s, p, r) {
  const near = s.people.filter((o) => o.on && o.team !== p.team && square(o.x - p.x, o.y - p.y) < 4 * r * r);
  around(s, p.x, p.y, r, (i, x, y, d) => {
    if (!near.some((o) => square(o.x - x, o.y - y) <= d)) p.painted += paint(s, i, p.team);
  });
}

function throwTin(s, p, help) {
  p.fr = bigOf(p.tin, help);
  const far = 1.1 + p.fr * 0.75;
  p.fx = clamp(p.x + cos(p.a) * far, BODY, s.w * CELL - BODY);
  p.fy = clamp(p.y + sin(p.a) * far, BODY, s.h * CELL - BODY);
  p.fly = FLIGHT;
  p.tin = 0;
}

function land(s, p) {
  around(s, p.fx, p.fy, p.fr, (i) => { p.painted += paint(s, i, p.team); });
  for (const o of s.people) {
    if (!o.on || o.team === p.team || o.safe) continue;
    let dx = o.x - p.fx, dy = o.y - p.fy;
    const d = length(dx, dy);
    if (d > p.fr + BODY) continue;
    if (d < 1e-6) { dx = cos(p.a); dy = sin(p.a); } else { dx /= d; dy /= d; }
    const push = Math.min(9.2, 4 + 2 * p.fr);
    o.vx = dx * push; o.vy = dy * push;
    o.slip = SLIP; o.safe = SAFE; o.pushed = (o.pushed + 1) & 255;
  }
}

// The computer players: thoughts between two decisions, how far they look, how much they
// misjudge, how fast they dare to go, how full the tin is before they throw it and how
// much a throw has to be worth.
const LEVELS = [null,
  { think: 9, look: 3, wrong: 3.2, go: 0.8, from: 0.95, worth: 0.45 },
  { think: 7, look: 4, wrong: 2.4, go: 0.87, from: 0.85, worth: 0.6 },
  { think: 3, look: 6, wrong: 1, go: 0.97, from: 0.6, worth: 0.9 },
];
const DIRS = 16;

export default {
  id: 'wet-paint',
  look: { CELL, BODY, ROLL, LEAST, FLIGHT, SLIP, OWN, BARE, OTHER },
  sizeOf, bigOf, helpOf, rollOf, at, cellAt,

  create({ options, seats, seed }) {
    const [w, h] = sizeOf(seats);
    const s = { n: 0, end: ticks(options.seconds), rand: seed | 0, w, h, free: w * h, have: [0, 0], cells: Array(w * h / 4).fill(0), walls: [], people: Array.from({ length: seats }, newPlayer) };
    build(s, 1 + ((seats + 1) >> 1));
    for (const p of s.people) p.on = 1;
    deal(s);
    return s;
  },
  // Before the start the teams are dealt again, so that free chairs take nobody's partner away.
  // Later whoever comes helps the smaller team, or the one that is behind.
  join(s, seat) {
    const a = sizeOfTeam(s, 0), b = sizeOfTeam(s, 1), team = a === b ? (s.have[0] > s.have[1] ? 1 : 0) : a > b ? 1 : 0;
    s.people[seat] = newPlayer();
    place(s, seat, team, Math.min(a, b));
  },
  leave(s, seat) { Object.assign(s.people[seat], { on: 0, fly: 0 }); if (!s.n) deal(s); },

  step(s, inputs) {
    s.n++;
    const { people } = s, help = helpOf(s);
    for (let i = 0; i < people.length; i++) {
      const p = people[i], input = inputs[i];
      if (!p.on) continue;
      if (input) { p.wx = input.x; p.wy = input.y; }
      move(s, p, help[p.team]);
      if (input && input.hit & SPLASH && p.tin >= LEAST && !p.fly) throwTin(s, p, help[p.team]);
    }
    // A page that guesses paints for itself only: where the others go is not known yet.
    for (let i = 0; i < people.length; i++) if (people[i].on && inputs[i]) roll(s, people[i], rollOf(help[people[i].team]));
    for (const p of people) if (p.fly && --p.fly === 0) land(s, p);
  },

  over(s) {
    const here = [sizeOfTeam(s, 0), sizeOfTeam(s, 1)], [a, b] = s.have;
    const gone = !here[0] || !here[1];
    if (s.n < s.end && !gone) return null;
    const won = gone ? (here[0] ? 0 : 1) : a === b ? -1 : a > b ? 0 : 1;
    const places = s.people.map((p, seat) => ({ seat, place: won < 0 || (p.team === won && (p.on || !gone)) ? 1 : 2, score: p.painted }));
    const share = (n) => Math.round((n / s.free) * 100);
    return { places: places.sort((p, q) => p.place - q.place || q.score - p.score), note: gone ? 'The other side left' : `${share(Math.max(a, b))} % to ${share(Math.min(a, b))} %` };
  },

  write(s, w) {
    w.u16(s.n).u16(s.end).u8(s.people.length).u8(s.walls.length).u16(s.free).u16(s.have[0]).u16(s.have[1]);
    for (const p of s.people) {
      w.u8(p.on | (p.team << 1)).fix(p.x, 900).fix(p.y, 900).fix(p.vx, 2000).fix(p.vy, 2000).turn(p.a).i8(p.wx).i8(p.wy);
      w.u16(Math.round(p.tin * 65535)).u8(p.slip).u8(p.safe).u16(p.painted).u8(p.pushed).u8(p.fly).fix(p.fx, 900).fix(p.fy, 900).u8(Math.round(p.fr * 50));
    }
    for (let k = 0; k < s.walls.length; k += 2) for (const v of s.walls[k]) w.u8(v);
    w.put(s.cells);
  },
  read(r) {
    const n = r.u16(), end = r.u16(), seats = r.u8(), many = r.u8(), free = r.u16(), have = [r.u16(), r.u16()], [w, h] = sizeOf(seats);
    const people = Array.from({ length: seats }, () => {
      const f = r.u8();
      const p = { on: f & 1, team: f >> 1, x: r.fix(900), y: r.fix(900), vx: r.fix(2000), vy: r.fix(2000), a: wrap(r.turn()), wx: r.i8(), wy: r.i8(), tin: r.u16() / 65535, slip: r.u8(), safe: r.u8(), painted: r.u16() };
      return Object.assign(p, { pushed: r.u8(), fly: r.u8(), fx: r.fix(900), fy: r.fix(900), fr: r.u8() / 50 });
    });
    const walls = [];
    for (let k = 0; k < many; k += 2) { const [x0, y0, x1, y1] = [r.u8(), r.u8(), r.u8(), r.u8()]; walls.push([x0, y0, x1, y1], [w - x1, h - y1, w - x0, h - y0]); }
    return { n, end, rand: 0, w, h, free, have, cells: Array.from(r.take(w * h / 4)), walls, people };
  },

  // The arrows or a thumb give a direction and how fast, the mouse a point to go to: for the rules it is the same.
  input: {
    neutral: { x: 0, y: 0, b: 0 },
    write: (i, w) => w.i8(i.x).i8(i.y).u8(i.b),
    read: (r) => ({ x: Math.max(-127, r.i8()), y: Math.max(-127, r.i8()), b: r.u8() & SPLASH }),
  },

  soft: (s, seat) => (seat < 0 ? [] : [s.people[seat].x, s.people[seat].y]),
  softMost: 3,

  bot(s, seat, mind) {
    const me = s.people[seat], k = LEVELS[mind.level];
    if (!me.on) return { x: 0, y: 0, b: 0 };
    const worth = (c) => (c === WALL || c === me.team + 1 ? 0 : c ? 1.7 : 1);
    mind.wait = (mind.wait ?? 0) - 1;
    if (mind.wait <= 0) {
      mind.wait = k.think + randomInt(mind, k.think);
      mind.a = wayOf(s, me, mind, k, worth);
    }
    let b = 0;
    if (me.tin >= k.from && !mind.held && !me.fly) {
      const r = bigOf(me.tin, helpOf(s)[me.team]), far = 1.1 + r * 0.75, x = me.x + cos(me.a) * far, y = me.y + sin(me.a) * far;
      let gain = 0;
      for (let i = 0; i < 8; i++) gain += worth(at(s, x + cos(i * 0.7854) * r * 0.7, y + sin(i * 0.7854) * r * 0.7)) / 8;
      if (mind.level > 1) for (const o of s.people) if (o.on && o.team !== me.team && !o.safe && length(o.x - x, o.y - y) < r) gain += 0.35;
      if (gain > k.worth) b = SPLASH;
    }
    mind.held = b;
    return { x: Math.round(cos(mind.a) * 127 * k.go), y: Math.round(sin(mind.a) * 127 * k.go), b };
  },
};

// The direction in which there is most to paint. When there is nothing near, a place that is worth the way.
function wayOf(s, me, mind, k, worth) {
  let best = -1e9, way = me.a, most = 0;
  const from = random(mind) * 0.39;
  for (let i = 0; i < DIRS; i++) {
    const a = from + (i / DIRS) * 6.283185, cx = cos(a), cy = sin(a);
    let good = 0;
    for (let d = 1; d <= k.look; d += 0.7) {
      const x = me.x + cx * d, y = me.y + cy * d;
      if (at(s, x, y) === WALL) { good -= 1.2 / d; break; }
      let here = worth(at(s, x, y)) + (worth(at(s, x - cy * 0.5, y + cx * 0.5)) + worth(at(s, x + cy * 0.5, y - cx * 0.5))) / 2;
      for (const o of s.people) if (o !== me && o.on && o.team === me.team && square(o.x - x, o.y - y) < 4) here *= 0.4;
      good += here / (1 + d * 0.25);
    }
    most = Math.max(most, good);
    good += cos(a - me.a) * 0.7 + random(mind) * k.wrong;
    if (good > best) { best = good; way = a; }
  }
  if (most > 1.4) return way;
  best = -1e9;
  for (let i = 0; i < 14; i++) {
    const x = random(mind) * s.w * CELL, y = random(mind) * s.h * CELL, d = length(x - me.x, y - me.y);
    const good = worth(at(s, x, y)) * 6 - d + random(mind) * k.wrong;
    if (good > best) { best = good; way = atan2(y - me.y, x - me.x); }
  }
  return way;
}
