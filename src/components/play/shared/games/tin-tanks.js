// Tin Tanks: small tanks in a yard of walls. A shell comes back from a wall twice, also to
// whoever fired it. The first hit knocks the lid off a tank, the second one ends it. The last
// one standing has the round.
//
// The yard is made of squares, a row of them is one number with a bit for each: rooms of two by
// two, and a wall between two rooms or none. Turned by half it is the same, every room has two ways
// out, and nobody begins in somebody's sight. After a while its fence moves in, and walls sink into
// the ground before the fence reaches them, so it pushes a tank but never crushes one.
//
// A shell flies by itself, so a page knows at every moment where the server has it: what one
// dodges is what is there, however slow the line is. The own shell is there from the press on,
// at the place and in the step it has on the server.
// A view shows the other tanks ahead as well, where its own guess has them, and hides the
// corrections: whoever aims at where they were a moment ago loses two duels of three on a slow line.
import { approach, atan2, clamp, cos, length, random, randomInt, shuffle, sin, wrap } from '../math.js';
import { DT, ticks } from '../protocol.js';

const TANK = 0.4, SHELL = 0.09, MUZZLE = 0.66;
const SPEED = 3.2, PULL = 24, TURN = 8, TOWER = 10;    // of a tank: a second
const SHOT = 4.4, SHOTS = 3, HOPS = 2, RELOAD = 38, KEPT = 24;   // KEPT: a press that came too early counts for so long
const SAFE = ticks(1), READY = ticks(2.2), CHEER = ticks(2.2);
const FULL = ticks(8), CLOSED = ticks(22), LONGEST = ticks(36), LAST = 3.4;   // the yard: whole, as small as it gets, the end of a round

const WALLS = [0.28, 0.52];                 // so many of the places between two rooms are closed, if they can be: at least and at most

export const FIRE = 1;                      // the button

/** Squares across and along for so many tanks. */
const sizeOf = (many) => (many < 3 ? [14, 11] : many < 5 ? [17, 14] : [20, 14]);
const startsOf = (W, H) => [[1, 1], [W - 1, H - 1], [W - 1, 1], [1, H - 1], [W / 2, 1], [W / 2, H - 1]];
/** How far the fence has moved in, across and along. */
function fence(s) {
  const k = clamp((s.k - s.go - FULL) / (CLOSED - FULL), 0, 1);
  return [k * (s.W - LAST) / 2, k * (s.H - LAST) / 2];
}

/** The distance of two things, squared. */
const apartBy = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
const has = (s, x, y) => x >= 0 && y >= 0 && x < s.W && y < s.H && (s.rows[y] >> x) & 1;
/** Whether a wall stands here now. Close to the fence they have sunk. */
function solid(s, x, y, f) {
  const cx = Math.floor(x), cy = Math.floor(y);
  if (!has(s, cx, cy)) return false;
  return !(s.k - s.go > FULL) || Math.min(cx, s.W - 1 - cx) - f[0] > 1 && Math.min(cy, s.H - 1 - cy) - f[1] > 1;
}

// ── The yard ─────────────────────────────────────────────────────────
const fill = (s, x, y) => { s.rows[y] |= 1 << x; s.rows[s.H - 1 - y] |= 1 << (s.W - 1 - x); };
/** A wall between two rooms, upright or lying, with the corners it ends in: nobody slips through there. */
function put(s, x, y, upright) {
  for (let i = -1; i < 3; i++) {
    const X = upright ? x : x + i, Y = upright ? y + i : y;
    if (X >= 0 && Y >= 0 && X < s.W && Y < s.H) fill(s, X, Y);
  }
}
/** Calls look(x, y) along both edges of the way a shell takes from one place to the other, until it says true. */
function along(x0, y0, x1, y1, look) {
  const d = length(x1 - x0, y1 - y0), n = Math.ceil(d / 0.12), nx = (y1 - y0) / (d || 1) * SHELL, ny = -(x1 - x0) / (d || 1) * SHELL;
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    if (look(x + nx, y + ny) || look(x - nx, y - ny)) return true;
  }
  return false;
}
/** Whether somebody could shoot from one place straight at the other. */
const sees = (s, x0, y0, x1, y1, f) => !along(x0, y0, x1, y1, (x, y) => solid(s, x, y, f));
/** Steps from a square to every other one, 255 where a tank can't get. */
function ways(s, x, y, f) {
  const { W, H } = s, far = new Uint8Array(W * H).fill(255), next = [y * W + x];
  far[next[0]] = 0;
  for (let i = 0; i < next.length; i++) {
    const c = next[i], cx = c % W, cy = (c - cx) / W;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy, n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || far[n] !== 255 || solid(s, nx + 0.5, ny + 0.5, f)) continue;
      far[n] = Math.min(254, far[c] + 1);
      next.push(n);
    }
  }
  return far;
}
/** Every room has two ways out, and one gets from everywhere to everywhere. */
function roomy(s) {
  const across = (s.W + 1) / 3, all = (across * (s.H + 1)) / 3, met = new Uint8Array(all), next = [0];
  met[0] = 1;
  for (let i = 0; i < next.length; i++) {
    const c = next[i] % across, x = c * 3, y = ((next[i] - c) / across) * 3;
    let out = 0;
    for (const [dx, dy, to] of [[2, 0, 1], [-1, 0, -1], [0, 2, across], [0, -1, -across]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= s.W || Y >= s.H || has(s, X, Y)) continue;
      out++;
      if (!met[next[i] + to]) { met[next[i] + to] = 1; next.push(next[i] + to); }
    }
    if (out < 2) return false;
  }
  return next.length === all;
}
/** The squares a shell crosses on its way from one place straight to the other, a number for each row. */
function lineOf(s, a, b) {
  const line = Array(s.H).fill(0);
  along(...a, ...b, (x, y) => { if (x >= 0 && y >= 0 && x < s.W && y < s.H) line[Math.floor(y)] |= 1 << x; });
  return line;
}
/** Puts up one wall after the other where it leaves the yard roomy: first between two starts that see each other, then anywhere. */
function layOut(s, starts) {
  const { W, H } = s, places = [], lines = starts.flatMap((a, i) => starts.slice(0, i).map((b) => lineOf(s, a, b)));
  const inSight = () => { let n = 0; for (const line of lines) { let y = 0; while (y < H && !(line[y] & s.rows[y])) y++; n += y === H; } return n; };
  for (let x = 2; x * 2 < W; x += 3) for (let y = 0; y < H; y += 3) places.push([x, y, true]);
  for (let y = 2; y * 2 < H; y += 3) for (let x = 0; x < W; x += 3) places.push([x, y, false]);
  const middle = ([x]) => x === W / 2 - 1, edge = ([x, y, upright]) => (upright ? y === 0 || y === H - 2 : x === 0 || x === W - 2), any = () => true;
  // With six the two in the middle of the long sides sometimes still see each other at the end. Then
  // once more from the start, with the wall between them first: that was right in every one of a hundred
  // thousand yards. There is no third try, because all other rooms wait while a yard is made.
  for (const order of [[edge, any], [middle, edge, any]]) {
    s.rows = Array(H).fill(0);
    let seen = inSight(), left = Math.round(places.length * (WALLS[0] + (WALLS[1] - WALLS[0]) * random(s)));
    const build = (place, useful) => {
      const before = s.rows.slice();
      put(s, ...place);
      const now = seen && inSight();
      if ((now < seen || !useful) && roomy(s)) { seen = now; left--; } else s.rows = before;
    };
    shuffle(s, places);
    for (const fits of order) for (const p of places) if (seen && fits(p) && !has(s, p[0], p[1])) build(p, true);
    for (const p of places) if (left > 0 && !has(s, p[0], p[1])) build(p, false);
    if (!seen) break;
  }
  // Where four rooms meet and no wall ends there is sometimes a pillar.
  for (let y = 2; y * 2 < H; y += 3) for (let x = 2; x < W; x += 3) if (random(s) < 0.35) fill(s, x, y);
}

function newRound(s) {
  s.k = 0;
  s.go = s.round++ ? READY : 4;             // the room has just counted down for the first one
  s.end = 0;
  s.won = -1;
  s.many = s.tanks.filter((t) => t.on).length;
  if (s.round === 1) s.goal = s.many > 4 ? 3 : s.asked;   // five rounds are long when six share them
  [s.W, s.H] = sizeOf(s.many);
  const starts = shuffle(s, startsOf(s.W, s.H).slice(0, s.many));
  layOut(s, starts);
  let next = 0;
  s.tanks.forEach((t) => {
    const [x, y] = t.on ? starts[next++] : [0, 0], a = atan2(s.H / 2 - y, s.W / 2 - x);
    Object.assign(t, { in: t.on, x, y, h: a, v: 0, a, wx: 0, wy: 0, wa: a, wait: 0, want: 0, lid: 1, safe: 0, by: 255 });
  });
  for (const b of s.shells) b.on = 0;
}

// ── Tanks ────────────────────────────────────────────────────────────
function drive(s, t, f) {
  const far = Math.min(1, length(t.wx, t.wy) / 127);
  let go = 0;
  if (far > 0.08) {
    // It drives backwards when that is nearer, as one would.
    const to = atan2(t.wy, t.wx), off = wrap(to - t.h), back = off > 1.75 || off < -1.75, turn = back ? wrap(off + Math.PI) : off;
    t.h = wrap(t.h + clamp(turn, -TURN * DT, TURN * DT));
    const straight = Math.max(0, cos(turn));
    go = (back ? -1 : 1) * SPEED * far * straight * straight;
  }
  t.v = approach(t.v, go, PULL * DT);
  t.x += cos(t.h) * t.v * DT;
  t.y += sin(t.h) * t.v * DT;
  t.a = wrap(t.a + clamp(wrap(t.wa - t.a), -TOWER * DT, TOWER * DT));
  if (t.wait) t.wait--;
  if (t.want) t.want--;
  if (t.safe) t.safe--;
  keepOut(s, t, f);
}
function keepOut(s, t, f) {
  t.x = clamp(t.x, f[0] + TANK, s.W - f[0] - TANK);
  t.y = clamp(t.y, f[1] + TANK, s.H - f[1] - TANK);
  for (let cy = Math.floor(t.y - TANK); cy <= Math.floor(t.y + TANK); cy++) {
    for (let cx = Math.floor(t.x - TANK); cx <= Math.floor(t.x + TANK); cx++) {
      if (!solid(s, cx + 0.5, cy + 0.5, f)) continue;
      const dx = t.x - clamp(t.x, cx, cx + 1), dy = t.y - clamp(t.y, cy, cy + 1), d = length(dx, dy);
      if (d >= TANK || d < 1e-6) continue;
      t.x += (dx / d) * (TANK - d);
      t.y += (dy / d) * (TANK - d);
    }
  }
}
// Two tanks give way to each other, each by a part, so that nobody can be nailed to a wall.
function apart(s, f) {
  for (let i = 0; i < s.tanks.length; i++) {
    for (let j = 0; j < i; j++) {
      const a = s.tanks[i], b = s.tanks[j];
      if (!a.in || !b.in) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = length(dx, dy), deep = 2 * TANK - d;
      if (deep <= 0 || d < 1e-6) continue;
      const k = (deep / d) * 0.15;
      a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k;
      keepOut(s, a, f); keepOut(s, b, f);
    }
  }
}

// ── Shells ───────────────────────────────────────────────────────────
function fire(s, seat, f) {
  const t = s.tanks[seat], c = cos(t.a), d = sin(t.a);
  for (let k = seat * SHOTS; k < (seat + 1) * SHOTS; k++) {
    const b = s.shells[k];
    if (b.on) continue;
    // Close to a wall the barrel ends at the wall.
    let far = MUZZLE;
    while (far > 0.1 && (solid(s, t.x + c * far, t.y + d * far, f) || outside(s, t.x + c * far, t.y + d * far, f))) far -= 0.08;
    Object.assign(b, { on: 1, free: 0, hops: HOPS, x: t.x + c * far, y: t.y + d * far, vx: c * SHOT, vy: d * SHOT });
    t.wait = RELOAD;
    t.want = 0;
    t.shots = (t.shots + 1) & 255;
    return;
  }
}
const outside = (s, x, y, f) => x < f[0] + SHELL || y < f[1] + SHELL || x > s.W - f[0] - SHELL || y > s.H - f[1] - SHELL;
/** Moves a shell by so many seconds. True when it met a wall. */
function fly(s, b, dt, f) {
  let met = false;
  const x = b.x + b.vx * dt, sx = b.vx < 0 ? -SHELL : SHELL;
  if (solid(s, x + sx, b.y, f) || x + sx < f[0] || x + sx > s.W - f[0]) { b.vx = -b.vx; met = true; b.x = clamp(b.x, f[0] + SHELL, s.W - f[0] - SHELL); } else b.x = x;
  const y = b.y + b.vy * dt, sy = b.vy < 0 ? -SHELL : SHELL;
  if (solid(s, b.x, y + sy, f) || y + sy < f[1] || y + sy > s.H - f[1]) { b.vy = -b.vy; met = true; b.y = clamp(b.y, f[1] + SHELL, s.H - f[1] - SHELL); } else b.y = y;
  return met;
}
function shells(s, f, guess) {
  const { shells: list, tanks } = s;
  for (let k = 0; k < list.length; k++) {
    const b = list[k], owner = Math.floor(k / SHOTS);
    if (!b.on) continue;
    if (fly(s, b, DT, f)) { b.free = 1; if (b.hops-- === 0) { b.on = 0; b.hops = 0; continue; } }
    const reach = (TANK + SHELL) * (TANK + SHELL);
    for (let i = 0; i < tanks.length && b.on; i++) {
      const t = tanks[i], d = apartBy(t, b);
      if (i === owner && !b.free) { if (d > reach * 1.3) b.free = 1; continue; }
      if (!t.in || d > reach) continue;
      b.on = 0;
      // Who is out, the server says. On a page the shell ends here, and a moment later it is known.
      if (guess || s.end || t.safe) continue;
      if (t.lid) { t.lid = 0; t.safe = SAFE; continue; }
      t.in = 0;
      t.by = owner;
      if (i !== owner) tanks[owner].hits = Math.min(255, tanks[owner].hits + 1);
    }
    for (let j = 0; j < k && b.on; j++) {
      const o = list[j];
      if (o.on && apartBy(o, b) < 4 * SHELL * SHELL * 1.6) b.on = o.on = 0;
    }
  }
}

// ── The computer players ─────────────────────────────────────────────
// eyes: how much of what comes they notice, wrong: how far beside they aim, lead: how well they
// aim ahead, calm: thoughts before they fire at somebody they have just seen, banks: rays they
// try for a shot over the walls in one thought.
const LEVELS = [null,
  { eyes: 0.22, wrong: 0.38, lead: 0, calm: 18, banks: 0, go: 0.62 },
  { eyes: 0.4, wrong: 0.22, lead: 0.25, calm: 12, banks: 1, go: 0.8 },
  { eyes: 0.65, wrong: 0.13, lead: 0.6, calm: 8, banks: 3, go: 0.92 },
];

// Where a shell fired like this goes: 1 it reaches the target, -1 it comes back first, 0 neither.
function trial(s, me, a, to, f) {
  const b = { x: me.x + cos(a) * MUZZLE, y: me.y + sin(a) * MUZZLE, vx: cos(a) * SHOT, vy: sin(a) * SHOT };
  if (solid(s, b.x, b.y, f)) return -1;
  for (let hops = 0, i = 0; i < 110; i++) {
    if (fly(s, b, 0.03, f) && ++hops > HOPS) return 0;
    if (apartBy(b, to) < 0.2) return 1;
    if (hops && apartBy(b, me) < 0.45) return -1;
  }
  return 0;
}
// Where the shells will be that it has noticed, every twentieth of a second for the next one.
function coming(s, seat, mind, k, f) {
  const me = s.tanks[seat], out = [];
  s.shells.forEach((b, i) => {
    if (!b.on) { delete mind.seen[i]; return; }
    if (Math.floor(i / SHOTS) === seat && !b.free) return;
    mind.seen[i] ??= random(mind) < k.eyes;
    if (!mind.seen[i] || apartBy(b, me) > 42) return;
    const c = { ...b }, way = [];
    for (let n = 0, hops = b.hops; n < 20; n++) { if (fly(s, c, 0.05, f) && hops-- === 0) break; way.push({ x: c.x, y: c.y }); }
    out.push(way);
  });
  return out;
}
// How near they come when it drives off in this direction now; a tank has to turn first.
function risk(s, me, x, y, ways, f) {
  let off = Math.abs(wrap(atan2(y, x) - me.h)), least = 9;
  if (off > 1.75) off = Math.PI - off;
  const waits = off / TURN + 0.06;
  for (const way of ways) {
    for (let n = 0; n < way.length; n++) {
      const far = SPEED * Math.max(0, (n + 1) * 0.05 - waits), at = { x: me.x + x * far, y: me.y + y * far };
      if (far && (solid(s, at.x + x * TANK, at.y + y * TANK, f) || outside(s, at.x + x * TANK, at.y + y * TANK, f))) { at.x = me.x; at.y = me.y; }
      least = Math.min(least, apartBy(at, way[n]));
    }
  }
  return least;
}

function think(s, seat, mind) {
  const me = s.tanks[seat], k = LEVELS[mind.level], f = fence(s), out = { x: 0, y: 0, a: me.a, b: 0 };
  mind.seen ??= {};
  if (!me.in || s.end) return out;
  // The next one to go for: the nearest by the way there.
  if (!(mind.plan-- > 0)) {
    mind.plan = 7;
    mind.far = Array.from(ways(s, Math.floor(me.x), Math.floor(me.y), f));
    let best = 1e9;
    mind.to = -1;
    s.tanks.forEach((t, i) => { if (!t.in || i === seat) return; const d = mind.far[Math.floor(t.y) * s.W + Math.floor(t.x)] + (i === mind.to ? -2 : 0); if (d < best) { best = d; mind.to = i; } });
    if (random(mind) < 0.3) mind.side = random(mind) < 0.5 ? -1 : 1;
    mind.off = (random(mind) + random(mind) - 1) * 2 * k.wrong;
  }
  const to = s.tanks[mind.to];
  if (!to?.in) { mind.plan = 0; return out; }
  const dx = to.x - me.x, dy = to.y - me.y, d = length(dx, dy), clear = sees(s, me.x, me.y, to.x, to.y, f);
  mind.clear = clear ? (mind.clear || 0) + 1 : 0;

  // The tower: at where the other one will be, or over a wall.
  let aim = null;
  if (clear) {
    const t = (d / SHOT) * k.lead;
    aim = atan2(dy + sin(to.h) * to.v * t, dx + cos(to.h) * to.v * t);
    mind.bank = null;
  } else {
    for (let i = 0; i < k.banks && !mind.bank; i++) { const a = random(mind) * 6.283185 - 3.141593; if (trial(s, me, a, to, f) === 1) mind.bank = { a, left: 10 }; }
    if (mind.bank && --mind.bank.left > 0) aim = mind.bank.a; else mind.bank = null;
  }
  out.a = wrap(aim === null ? atan2(dy, dx) : aim + mind.off);
  if (aim !== null && !me.wait && !mind.held && Math.abs(wrap(me.a - out.a)) < 0.06 && (mind.bank || mind.clear > k.calm) && random(mind) < 0.6) {
    if (mind.level === 1 || trial(s, me, me.a, to, f) >= 0) out.b = FIRE;
  }
  mind.held = out.b;

  // The way: round the other one when they are in sight, else towards them.
  let gx = 0, gy = 0;
  if (clear && d < 7) {
    const near = d < 3.2 ? -1 : d > 5 ? 0.8 : 0, side = mind.side || 1;
    gx = (dx / d) * near - (dy / d) * side; gy = (dy / d) * near + (dx / d) * side;
    if (solid(s, me.x + gx * 0.9, me.y + gy * 0.9, f) || outside(s, me.x + gx * 0.9, me.y + gy * 0.9, f)) mind.side = -side;
  } else {
    // Back from the target along the shortest way to the first square of it.
    let c = Math.floor(to.y) * s.W + Math.floor(to.x);
    for (let i = mind.far[c]; i > 1 && i < 255; i--) c = [c + 1, c - 1, c + s.W, c - s.W].find((n) => mind.far[n] === i - 1 && Math.abs((n % s.W) - (c % s.W)) < 2) ?? c;
    const x = (c % s.W) + 0.5 - me.x, y = Math.floor(c / s.W) + 0.5 - me.y, far = length(x, y) || 1;
    gx = x / far; gy = y / far;
  }
  const g = length(gx, gy) || 1;
  gx /= g; gy /= g;
  // But not into a shell: then the direction in which they stay farthest away.
  const shots = coming(s, seat, mind, k, f);
  if (shots.length && risk(s, me, gx, gy, shots, f) < 0.55) {
    let best = -1;
    for (let i = 0; i < 12; i++) {
      const x = cos(i * 0.5236), y = sin(i * 0.5236), far = Math.min(1.2, risk(s, me, x, y, shots, f)) + (x * gx + y * gy) * 0.05;
      if (far > best) { best = far; out.x = x; out.y = y; }
    }
    gx = out.x; gy = out.y;
  }
  out.x = Math.round(gx * 127 * k.go);
  out.y = Math.round(gy * 127 * k.go);
  return out;
}

const standing = (s) => s.tanks.filter((t) => t.in).length;

export default {
  id: 'tin-tanks',
  look: { TANK, SHELL, MUZZLE, SHOTS, HOPS, SHOT, RELOAD, SAFE, READY, CHEER, FULL, CLOSED, LONGEST },
  sizeOf, fence, solid,
  yard: { ways, sees, startsOf },

  create({ options, seats, seed }) {
    const s = { rand: seed | 0, asked: options.wins, goal: 0, round: 0, k: 0, go: 0, end: 0, won: -1, many: seats, W: 0, H: 0, rows: [], tanks: [], shells: [] };
    for (let i = 0; i < seats; i++) s.tanks.push({ on: 1, wins: 0, hits: 0, shots: 0 });
    for (let i = 0; i < seats * SHOTS; i++) s.shells.push({ on: 0, free: 0, hops: 0, x: 0, y: 0, vx: 0, vy: 0 });
    newRound(s);
    return s;
  },
  // Whoever comes plays from the next round on. Before the start the yard is made for those who are there.
  join(s, seat) { Object.assign(s.tanks[seat], { on: 1, wins: 0, hits: 0 }); },
  leave(s, seat) {
    Object.assign(s.tanks[seat], { on: 0, in: 0 });
    if (s.round === 1 && !s.k) { s.round = 0; newRound(s); }
  },

  step(s, inputs) {
    const guess = inputs.includes(null);
    if (s.end && !guess && --s.end === 0) return newRound(s);
    if (!s.end) s.k++;
    move(s, inputs, s.k > s.go, guess);
    if (guess || s.end || s.k <= s.go) return;
    const left = standing(s);
    if (left > 1 && s.k - s.go < LONGEST) return;
    s.won = left === 1 ? s.tanks.findIndex((t) => t.in) : -1;
    if (s.won >= 0) s.tanks[s.won].wins++;
    s.end = CHEER;
  },

  // When nobody gets there, because rounds end without a winner, the best one has it.
  over(s) {
    const here = s.tanks.filter((t) => t.on).length, most = Math.max(...s.tanks.map((t) => t.wins));
    if (here > 1 && (s.end !== 1 || (most < s.goal && s.round < s.goal * 6))) return null;
    const worth = (t) => (t.on ? 1000 : 0) * (here < 2 ? 1 : 0) + t.wins;
    const places = s.tanks.map((t, seat) => ({ seat, score: t.wins, place: 1 + s.tanks.filter((o) => worth(o) > worth(t)).length }));
    return { places: places.sort((a, b) => a.place - b.place), note: here > 1 ? `${s.round} rounds` : 'The others left' };
  },

  write(s, w) {
    w.u8(s.tanks.length | (s.many << 4)).u8(s.goal).u8(s.round).u16(s.k).u16(s.go).u16(s.end).i8(s.won);
    for (const r of s.rows) w.u16(r & 0xffff).u8(r >> 16);
    for (const t of s.tanks) {
      w.u8(t.on | (t.in << 1) | (t.lid << 2)).fix(t.x, 1300).fix(t.y, 1300).turn(t.h).fix(t.v, 9000).turn(t.a).i8(t.wx).i8(t.wy).turn(t.wa);
      w.u8(t.wait).u8(t.want).u8(t.safe).u8(t.by).u8(t.wins).u8(t.hits).u8(t.shots);
    }
    for (const b of s.shells) w.u8(b.on | (b.free << 1) | (b.hops << 2)).fix(b.x, 1300).fix(b.y, 1300).fix(b.vx, 6000).fix(b.vy, 6000);
  },
  read(r) {
    const first = r.u8(), seats = first & 15, many = first >> 4, [W, H] = sizeOf(many);
    const s = { rand: 0, goal: r.u8(), round: r.u8(), k: r.u16(), go: r.u16(), end: r.u16(), won: r.i8(), many, W, H, rows: [], tanks: [], shells: [] };
    for (let i = 0; i < H; i++) s.rows.push(r.u16() | (r.u8() << 16));
    for (let i = 0; i < seats; i++) {
      const f = r.u8(), t = { on: f & 1, in: (f >> 1) & 1, lid: f >> 2, x: r.fix(1300), y: r.fix(1300), h: wrap(r.turn()), v: r.fix(9000), a: wrap(r.turn()), wx: r.i8(), wy: r.i8(), wa: wrap(r.turn()) };
      s.tanks.push(Object.assign(t, { wait: r.u8(), want: r.u8(), safe: r.u8(), by: r.u8(), wins: r.u8(), hits: r.u8(), shots: r.u8() }));
    }
    for (let i = 0; i < seats * SHOTS; i++) { const f = r.u8(); s.shells.push({ on: f & 1, free: (f >> 1) & 1, hops: f >> 2, x: r.fix(1300), y: r.fix(1300), vx: r.fix(6000), vy: r.fix(6000) }); }
    return s;
  },

  // A direction to drive, from keys or the left thumb; a direction for the tower, from the mouse, the
  // right thumb, or keys that turn it on the page; the button.
  input: {
    neutral: { x: 0, y: 0, a: 0, b: 0 },
    write: (i, w) => w.i8(i.x).i8(i.y).turn(i.a).u8(i.b),
    read: (r) => ({ x: Math.max(-127, r.i8()), y: Math.max(-127, r.i8()), a: wrap(r.turn()), b: r.u8() & FIRE }),
  },

  soft: (s, seat) => (seat < 0 ? [] : [s.tanks[seat].x, s.tanks[seat].y]),
  softMost: 2,
  bot: think,
};

function move(s, inputs, may, guess) {
  const f = fence(s);
  s.tanks.forEach((t, i) => {
    const input = inputs[i];
    if (!t.in) return;
    if (input) { t.wx = input.x; t.wy = input.y; t.wa = input.a; }
    if (!may) { t.a = wrap(t.a + clamp(wrap(t.wa - t.a), -TOWER * DT, TOWER * DT)); return; }
    if (input && input.hit & FIRE) t.want = KEPT;
    drive(s, t, f);
  });
  if (!may) return;
  apart(s, f);
  s.tanks.forEach((t, i) => { if (t.in && t.want && !t.wait) fire(s, i, f); });
  shells(s, f, guess);
}
