// Thin Floor: up to eight people run on tiles that crack under their feet and fall.
//
// Metres. x goes to the right, z towards the one who looks, y up. A tile that was
// stepped on falls CRACK later. Later in a round the floor falls from the outside in
// by itself, so that every round ends. Whoever falls into the deep is out; the last
// one standing wins the round.
//
// The three floors are worked out once from their name and the number of players and
// never sent. What is sent of a tile is one byte.
import { DT, TPS, ticks } from '../protocol.js';
import { atan2, clamp, cos, length, random, sin, wrap } from '../math.js';

const TAU = 6.283185307179586;
const RUN = 5.4, FEET = 46, AIR = 19;        // highest speed, how quickly it changes on the ground and in the air
const JUMP = 6.7, FALL = 19.5;
const LATE = 14, EARLY = 15;                 // steps after the edge a jump still works, steps it may be pressed too early
const EDGE = 0.17, STEP_UP = 0.3, LOST = 1;            // so far beyond a tile one still stands, so far below one is still pulled up
// A push winds up first, for everybody to see, and lands when the arms go out. So it is
// judged in the server's present and asks nobody how slow their line is: the one who is
// pushed knows of it before it comes, also with a slow line, and the page foresees it.
const REACH = 1.6, SHOVE = 7.4, LIFT = 2.6;
const WIND = ticks(0.28), COOL = ticks(1.1), STUN = ticks(0.42);
const SLOT = 8;                              // tiles change every so many steps
const CRACK = 13, WARNED = 14, BACK = 44;    // in slots: 0.8 s, 0.9 s, 2.75 s
const READY = ticks(2.6), CHEER = ticks(3.2);

export const WHOLE = 0, CRACKING = 1, GONE = 2, RETURNS = 3;
export const MAPS = ['harbour', 'orchard', 'clockwork'];

// ── The floors ───────────────────────────────────────────────────────
// A tile: { x, z, level, half (a square), or r (a round stone), or ring, slot (a part of a ring), falls (step of the round) }

function harbour(seats) {
  // Rafts of nine planks with water between them, and a second, thinner harbour below.
  const tiles = [], size = 1.5, raft = 3 * size + 0.85, wide = seats > 6 ? 4 : 3, deep = seats > 4 ? 4 : 3;
  for (const level of [0, 1]) for (let i = 0; i < wide; i++) for (let k = 0; k < deep; k++) {
    const cx = (i - (wide - 1) / 2) * raft, cz = (k - (deep - 1) / 2) * raft;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      if (level === 1 && (a !== 0 && b !== 0) && (i + k) % 2) continue;
      tiles.push({ x: cx + a * size, z: cz + b * size, level, half: size / 2, raft: i * deep + k });
    }
  }
  return { tiles, levels: [0, -4.6], deep: -9 };
}

function orchard(seats) {
  // Stones in a pond, not quite in rows, with a few left out.
  const tiles = [], box = { rand: 90210 }, rings = seats > 6 ? 6 : seats > 4 ? 5 : seats > 2 ? 5 : 4, far = 2.12;
  for (let q = -rings; q <= rings; q++) for (let p = -rings; p <= rings; p++) {
    if (Math.abs(q + p) > rings) continue;
    const out = Math.max(Math.abs(q), Math.abs(p), Math.abs(q + p)), a = random(box), b = random(box), c = random(box);
    if (out > 1 && c < 0.07) continue;
    tiles.push({ x: (p + q / 2) * far + (a - 0.5) * 0.24, z: q * far * 0.866 + (b - 0.5) * 0.24, level: 0, r: 0.9 + c * 0.12 });
  }
  return { tiles, levels: [0], deep: -4.5, grows: true };
}

const HUB = 1.7, WIDE = 1.62, GAP = 0.1;
function clockwork(seats) {
  // Rings around a hub, every one turns the other way.
  const rings = seats > 6 ? 7 : seats > 4 ? 6 : 5, tiles = [{ x: 0, z: 0, level: 0, r: HUB - GAP, ring: -1, slot: 0 }], first = [], many = [], speed = [];
  for (let ring = 0; ring < rings; ring++) {
    const middle = HUB + (ring + 0.5) * WIDE, n = Math.round((TAU * middle) / 1.75);
    first.push(tiles.length);
    many.push(n);
    speed.push(((ring % 2 ? -1 : 1) * (0.75 + 0.08 * ring)) / middle);
    for (let slot = 0; slot < n; slot++) tiles.push({ x: 0, z: 0, level: 0, ring, slot, middle, angle: ((slot + 0.5) / n) * TAU });
  }
  return { tiles, levels: [0], deep: -7, turns: { first, many, speed } };
}

const CELL = 1.5;
const made = {};
/** The floor of a map for so many players. Always the same one. */
export function floorOf(name, seats) {
  const size = seats > 6 ? 8 : seats > 4 ? 6 : seats > 2 ? 4 : 2, key = `${name} ${size}`;
  if (made[key]) return made[key];
  const map = { harbour, orchard, clockwork }[name](size), { tiles } = map;
  const away = (t) => (t.ring >= 0 ? t.middle : length(t.x, t.z));
  const far = Math.max(...tiles.map(away));
  // From the outside in: the first after 24 s, the last after 76 s; the level below later.
  for (const t of tiles) {
    const inner = 1 - away(t) / far;
    t.falls = ticks(map.levels.length > 1 ? (t.level ? 46 + 32 * inner : 22 + 30 * inner) : 24 + 50 * inner);
  }
  map.radius = far;
  if (!map.turns) {
    const cells = {};
    tiles.forEach((t, i) => {
      const r = (t.half ?? t.r) + EDGE;
      for (let a = Math.floor((t.x - r) / CELL); a <= Math.floor((t.x + r) / CELL); a++) for (let b = Math.floor((t.z - r) / CELL); b <= Math.floor((t.z + r) / CELL); b++) (cells[`${t.level},${a},${b}`] ??= []).push(i);
    });
    map.cells = cells;
    map.near = tiles.map((t) => tiles.flatMap((o, k) => (o !== t && o.level === t.level && length(o.x - t.x, o.z - t.z) < 3.3 ? [k] : [])));
  }
  return (made[key] = map);
}

/** How far a ring has turned at this step. */
export const turned = (map, ring, t) => (ring < 0 ? 0 : wrap(map.turns.speed[ring] * t * DT));

/** The middle of a tile now. */
export function middleOf(map, i, t) {
  const tile = map.tiles[i];
  if (!(tile.ring >= 0)) return [tile.x, tile.z];
  const a = tile.angle + turned(map, tile.ring, t);
  return [cos(a) * tile.middle, sin(a) * tile.middle];
}

/** The tile under a place that is still there, or -1. */
function under(s, map, x, z, level) {
  if (map.turns) {
    const r = length(x, z);
    if (r < HUB - GAP + EDGE && s.tile[0] < GONE) return 0;
    const ring = Math.floor((r - HUB) / WIDE);
    let best = -1, least = EDGE;
    for (const k of [ring, ring - 1, ring + 1]) {
      if (k < 0 || k >= map.turns.first.length) continue;
      const beside = Math.abs(r - HUB - (k + 0.5) * WIDE) - (WIDE - GAP) / 2;
      if (beside > least) continue;
      const n = map.turns.many[k], part = (((atan2(z, x) - turned(map, k, s.t)) / TAU) % 1 + 1) % 1, slot = Math.min(n - 1, Math.floor(part * n)), i = map.turns.first[k] + slot;
      if (s.tile[i] < GONE) { best = i; least = beside; continue; }
      // the next one along the ring, if its edge is near enough
      const inside = part * n - slot, long = (TAU * r) / n, other = inside < 0.5 ? (slot + n - 1) % n : (slot + 1) % n;
      if ((inside < 0.5 ? inside : 1 - inside) * long < EDGE && s.tile[map.turns.first[k] + other] < GONE) { best = map.turns.first[k] + other; least = Math.max(beside, 0); }
    }
    return best;
  }
  const list = map.cells[`${level},${Math.floor(x / CELL)},${Math.floor(z / CELL)}`];
  let best = -1, least = EDGE;
  if (list) for (const i of list) {
    if (s.tile[i] >= GONE) continue;
    const t = map.tiles[i], dx = Math.abs(x - t.x), dz = Math.abs(z - t.z);
    const beside = t.half ? Math.max(dx, dz) - t.half : length(dx, dz) - t.r;
    if (beside < least) { best = i; least = beside; }
  }
  return best;
}

// ── A round ──────────────────────────────────────────────────────────
const slotOf = (t) => Math.floor(t / SLOT);
const stands = (p) => p.on && p.in && !p.place;
const standing = (s) => s.people.reduce((n, p) => n + (stands(p) ? 1 : 0), 0);

function begin(s) {
  const map = floorOf(s.map, s.people.length), n = s.people.length;
  s.round++;
  s.go = s.t + (s.round > 1 ? READY : 4);                                  // before the first round the room counts down
  s.end = 0;
  s.won = -1;
  s.tile = map.tiles.map(() => WHOLE);
  s.when = map.tiles.map(() => 0);
  s.grown = map.grows ? map.tiles.map(() => 0) : [];
  s.people.forEach((p, i) => {
    // All at the same distance from the middle, in another place every round.
    const a = ((i + s.round * 0.37) / n) * TAU, r = map.radius * 0.55;
    let best = 0, least = Infinity;
    map.tiles.forEach((t, k) => {
      if (t.level) return;
      const [x, z] = middleOf(map, k, s.go), d = length(x - cos(a) * r, z - sin(a) * r);
      if (d < least && !s.people.some((o, j) => j < i && o.start === k)) { least = d; best = k; }
    });
    const [x, z] = middleOf(map, best, s.t);
    Object.assign(p, { x, y: 0, z, vx: 0, vy: 0, vz: 0, a: atan2(-x, -z), ground: 1, late: 0, early: 0, cool: 0, stun: 0, in: p.on, by: -1, place: 0, start: best });
  });
}

function finish(s) {
  const left = s.people.findIndex(stands);
  s.won = left;
  s.end = s.t + CHEER;
  if (left < 0) return;
  const p = s.people[left];
  p.wins++;
  p.place = 1;
  p.points += s.people.length - 1;
  save(s, p);
}
/** The last two often lose their floor together. The one who won gets a tile back and is thrown up on it. */
function save(s, p) {
  if (p.ground) { p.vx = p.vz = 0; return; }                   // also when a push still carries them towards the edge
  const map = floorOf(s.map, s.people.length), found = map.levels.findIndex((h) => p.y > h - 1.4), level = found < 0 ? map.levels.length - 1 : found, h = map.levels[level];
  const up = Math.max(0.3, h + 1.1 - p.y), long = Math.sqrt((2 * up) / FALL) + Math.sqrt((2 * (p.y + up - h)) / FALL);
  let best = 0, least = Infinity, to = [0, 0];
  map.tiles.forEach((t, i) => {
    if (t.level !== level) return;
    const at = middleOf(map, i, s.t + Math.round(long * TPS)), d = length(at[0] - p.x, at[1] - p.z);
    if (d < least) { least = d; best = i; to = at; }
  });
  s.tile[best] = WHOLE;
  s.when[best] = 0;
  Object.assign(p, { vx: (to[0] - p.x) / long, vy: Math.sqrt(2 * FALL * up), vz: (to[1] - p.z) / long, ground: 0, late: 0, early: 0, cool: 0, stun: Math.min(255, Math.round(long * TPS)) });
}
/** Nobody can catch up with the first any more, or all rounds were played. */
function decided(s) {
  const wins = s.people.filter((p) => p.on).map((p) => p.wins).sort((a, b) => b - a), left = s.rounds - s.round;
  return left <= 0 || wins.length < 2 || wins[0] > wins[1] + left;
}

function tilesFall(s, map) {
  const now = slotOf(s.t), into = s.t - s.go;
  for (let i = 0; i < s.tile.length; i++) {
    const kind = s.tile[i];
    if (kind === WHOLE) {
      if (into > map.tiles[i].falls - WARNED * SLOT) { s.tile[i] = CRACKING; s.when[i] = now + WARNED; }
    } else if (kind !== GONE && s.when[i] <= now) {
      if (kind === RETURNS) { s.tile[i] = WHOLE; s.grown[i] = 1; continue; }
      const back = map.grows && !s.grown[i] && into < map.tiles[i].falls - ticks(4);
      s.tile[i] = back ? RETURNS : GONE;
      s.when[i] = back ? now + BACK : 0;
    }
  }
}

function push(s, me, seat) {
  const ax = sin(me.a), az = cos(me.a);
  s.people.forEach((p, i) => {
    if (i === seat || !p.on || !p.in) return;
    const dx = p.x - me.x, dz = p.z - me.z, d = length(dx, dz);
    if (d > REACH || Math.abs(p.y - me.y) > 1.1 || (d > 0.35 && dx * ax + dz * az < d * 0.45)) return;
    p.vx = ax * SHOVE;
    p.vz = az * SHOVE;
    p.vy = Math.max(p.vy, LIFT);
    p.ground = 0;
    p.late = 0;
    p.stun = STUN;
    p.by = seat;
  });
}

function live(s, map, p, seat, input) {
  if (p.cool) p.cool--;
  if (p.stun) p.stun--;
  if (p.early) p.early--;
  const free = !p.stun;
  let x = 0, z = 0;
  if (input) {
    p.wx = input.x; p.wy = input.y;
    if (input.hit & 1) p.early = EARLY;
    if (input.hit & 2 && !p.cool && free) p.cool = COOL;
  }
  if (free && p.cool === COOL - WIND) push(s, p, seat);
  const most = p.cool > COOL - WIND ? RUN * 0.6 : RUN;
  if (free) {
    x = p.wx / 127; z = -p.wy / 127;
    const n = length(x, z);
    if (n > 1) { x /= n; z /= n; }
    if (n > 0.15) {
      const to = wrap(atan2(x, z) - p.a), turn = 14 * DT;
      p.a = wrap(p.a + clamp(to, -turn, turn));
    }
  }
  // Speed is counted beside the ground one stands on, a turning ring carries.
  const change = (p.ground ? (free ? FEET : FEET * 0.25) : (free ? AIR : 0)) * DT;
  let dx = x * most - p.vx, dz = z * most - p.vz;
  const d = length(dx, dz);
  if (d > change) { dx *= change / d; dz *= change / d; }
  p.vx += dx;
  p.vz += dz;

  const carry = p.ground && map.turns ? ringSpeed(s, map, p) : 0;
  if (p.early && free && (p.ground || p.late)) {
    p.vy = JUMP;
    leave(p, carry);
    p.late = p.early = 0;
  } else if (p.ground && carry) {
    const a = carry * DT, k = cos(a), q = sin(a), px = p.x;
    p.x = px * k - p.z * q;
    p.z = px * q + p.z * k;
    p.a = wrap(p.a - a);
  }
  if (p.late) p.late--;
  if (!p.ground) p.vy -= FALL * DT;
  const before = p.y;
  p.x += p.vx * DT;
  p.z += p.vz * DT;
  p.y += p.vy * DT;

  let floor = -1;
  if (p.vy <= 0) for (let level = 0; level < map.levels.length; level++) {
    const h = map.levels[level];
    if (p.y > h + 1e-9 || before < h - STEP_UP) continue;
    floor = under(s, map, p.x, p.z, level);
    if (floor < 0) continue;
    if (!p.ground && map.turns) { const w = ringOf(map, floor); p.vx += w * p.z; p.vz -= w * p.x; }
    p.y = h;
    p.vy = 0;
    p.ground = 1;
    if (s.tile[floor] === WHOLE && s.t > s.go && !s.end) { s.tile[floor] = CRACKING; s.when[floor] = slotOf(s.t) + CRACK; }
    break;
  }
  if (floor < 0 && p.ground) { leave(p, carry); p.late = LATE; }
  // Lost as soon as no tile can catch them any more; they fall on until they are out of sight.
  if (p.y < map.levels.at(-1) - LOST) lose(s, p);
  if (p.y < map.deep) p.in = 0;
}
const ringOf = (map, i) => (map.tiles[i].ring >= 0 ? map.turns.speed[map.tiles[i].ring] : 0);
function ringSpeed(s, map, p) { const i = under(s, map, p.x, p.z, 0); return i < 0 ? 0 : ringOf(map, i); }
/** Into the air, with the speed of the ground one stood on. */
function leave(p, w) { p.ground = 0; p.vx -= w * p.z; p.vz += w * p.x; }

function lose(s, p) {
  if (p.place) return;
  p.place = s.end ? s.people.length : standing(s);
  if (!s.end) p.points += s.people.length - p.place;
}

// ── Computer players ─────────────────────────────────────────────────
// late: thoughts before they choose the next tile; spare: seconds they leave before
// they have to, and how unsure that is (a good player leaves late, but never too late);
// aim: how crooked they run; pushes: how often they try; plan: how much they think of
// the way after the next tile; sees: how many tiles they follow to know a dead end; blunder: how often they take a tile that is falling.
const LEVELS = [null,
  { late: 3, spare: 0.16, unsure: 0.42, aim: 0.30, pushes: 0.05, plan: 0.2, sees: 0, blunder: 0.08 },
  { late: 2, spare: 0.12, unsure: 0.20, aim: 0.14, pushes: 0.15, plan: 0.6, sees: 7, blunder: 0.03 },
  { late: 1, spare: 0.07, unsure: 0.06, aim: 0.05, pushes: 0.30, plan: 1, sees: 26, blunder: 0.004 },
];
const steer = (x, z, b) => { const n = Math.max(1, length(x, z)); return { x: Math.round((x / n) * 127), y: Math.round((-z / n) * 127), b }; };

function around(s, map, i) {
  if (map.near) return map.near[i];
  const t = map.tiles[i], { first, many } = map.turns, list = [];
  const [x, z] = middleOf(map, i, s.t), a = atan2(z, x);
  for (let ring = t.ring - 1; ring <= t.ring + 1; ring++) {
    if (ring >= first.length || ring < -1) continue;
    if (ring < 0) { if (i) list.push(0); continue; }
    if (t.ring < 0) { for (let k = 0; k < many[0]; k++) list.push(first[0] + k); continue; }
    const at = Math.floor(((((a - turned(map, ring, s.t)) / TAU) % 1) + 1) % 1 * many[ring]);
    for (let k = -2; k <= 2; k++) { const o = first[ring] + ((at + k + many[ring]) % many[ring]); if (o !== i) list.push(o); }
  }
  return list;
}

/** How many whole tiles one can get to from here, counted up to `most`. */
function reach(s, map, from, most) {
  const list = [from], seen = new Set(list);
  for (let n = 0; n < list.length && list.length <= most; n++) for (const i of around(s, map, list[n])) if (s.tile[i] === WHOLE && !seen.has(i)) { seen.add(i); list.push(i); }
  return Math.min(most, list.length - 1);
}

function think(s, seat, mind) {
  const k = LEVELS[mind.level], me = s.people[seat], map = floorOf(s.map, s.people.length);
  if (!stands(me) || s.t < s.go - 40) { mind.goal = -1; return { x: 0, y: 0, b: 0 }; }
  if (s.end) return { x: 0, y: 0, b: random(mind) < 0.12 ? 1 : 0 };         // the winner hops about
  const level = map.levels.length > 1 && me.y < map.levels[0] - 0.4 ? 1 : 0;
  const here = under(s, map, me.x, me.z, level), left = here < 0 ? 0 : s.tile[here] === CRACKING ? (s.when[here] * SLOT - s.t) * DT : 9;

  // In the air: towards the tile chosen before, or the nearest one that is there.
  if (!me.ground) {
    const holds = (i) => (s.tile[i] === WHOLE ? 0 : s.tile[i] === CRACKING && (s.when[i] * SLOT - s.t) * DT > 0.35 + 0.15 * mind.level ? 1.2 : 9);
    let to = mind.goal >= 0 && s.tile[mind.goal] < GONE && map.tiles[mind.goal].level === level ? mind.goal : -1;
    if (to < 0 || (mind.level > 1 && holds(to) > 0)) {
      let least = Infinity;
      map.tiles.forEach((t, i) => {
        if (s.tile[i] >= GONE || t.level < level) return;
        const [x, z] = middleOf(map, i, s.t), d = length(x - me.x - me.vx * 0.15, z - me.z - me.vz * 0.15) + holds(i);
        if (d < least) { least = d; to = i; }
      });
      mind.goal = to;
    }
    if (to < 0) return { x: 0, y: 0, b: 0 };
    const [x, z] = middleOf(map, to, s.t), early = mind.level > 1 && here < 0 && me.late ? 1 : 0;
    return steer((x - me.x) * 2 - me.vx * 0.12, (z - me.z) * 2 - me.vz * 0.12, early);
  }

  // Somebody is near and looks away or stands at an edge: push them.
  if (!me.cool && random(mind) < k.pushes) {
    const other = s.people.findIndex((p, i) => i !== seat && p.on && p.in && Math.abs(p.y - me.y) < 0.8 && length(p.x + p.vx * 0.28 - me.x, p.z + p.vz * 0.28 - me.z) < REACH * 0.85);
    if (other >= 0) { const p = s.people[other]; mind.hunt = 5; return steer(p.x - me.x, p.z - me.z, 2); }
  }
  if (mind.hunt > 0 && --mind.hunt && left > 0.35) { const p = s.people.find((o, i) => i !== seat && o.in && length(o.x - me.x, o.z - me.z) < 2.2); if (p) return steer((p.x - me.x) * 0.5, (p.z - me.z) * 0.5, 0); }

  if (here < 0) return { x: 0, y: 0, b: 1 };
  if (mind.on !== here) { mind.on = here; mind.goal = -1; mind.wait = k.spare + (random(mind) - 0.4) * k.unsure; mind.slow = k.late; }
  if (mind.goal >= 0 && s.tile[mind.goal] !== WHOLE) mind.goal = -1;
  if (mind.goal < 0) {
    if (mind.slow-- > 0 && (left > 0.5 || mind.level < 2)) return { x: 0, y: 0, b: 0 };
    let best = -1, most = -Infinity;
    const [mx, mz] = [me.x, me.z];
    for (const i of around(s, map, here)) {
      const whole = s.tile[i] === WHOLE;
      if (!whole && random(mind) > k.blunder) continue;
      const [x, z] = middleOf(map, i, s.t), d = length(x - mx, z - mz), next = around(s, map, i);
      let free = 0;
      for (const j of next) if (s.tile[j] === WHOLE) free++;
      // Use up the edges first: a tile with few ways on, but never a dead end.
      const way = free < 2 ? free * 2 - 5 : 4 - Math.min(9, free) * 0.45;
      let good = way * k.plan * 1.6 - d * 1.3 + random(mind) * (1 - k.plan) * 7;
      if (k.sees) good += (reach(s, map, i, k.sees) / k.sees) * 9;
      if (map.tiles[i].falls - (s.t - s.go) < ticks(3)) good -= 6;
      for (let j = 0; j < s.people.length; j++) { const p = s.people[j]; if (j !== seat && p.on && p.in && length(p.x - x, p.z - z) < 1.5) good -= 1.6; }
      if (good > most) { most = good; best = i; }
    }
    if (best < 0 && mind.level > 1) {                    // nothing near: the nearest one a long jump may still reach
      let least = 4.9;
      map.tiles.forEach((t, i) => { if (s.tile[i] !== WHOLE || t.level !== level) return; const [x, z] = middleOf(map, i, s.t + 40), d = length(x - mx, z - mz); if (d < least) { least = d; best = i; } });
    }
    mind.goal = best;
    mind.bend = (random(mind) - 0.5) * 2 * k.aim;
  }
  if (mind.goal < 0) return left < 0.2 ? steer(-me.x, -me.z, 1) : steer(-me.x * 0.05, -me.z * 0.05, 0);
  // Stay as long as it holds, then go.
  const [x, z] = middleOf(map, mind.goal, s.t + 20), dx = x - me.x, dz = z - me.z, d = length(dx, dz), c = cos(mind.bend || 0), q = sin(mind.bend || 0);
  const [hx, hz] = middleOf(map, here, s.t), leap = d > 3.1, size = leap ? -0.45 : 0.42, need = leap ? 0.34 : 0.2;
  if (left > need + mind.wait) return steer((hx + (dx / d) * size * k.plan - me.x) * 1.6, (hz + (dz / d) * size * k.plan - me.z) * 1.6, 0);
  // A gap on the way needs a jump, from near the edge.
  const nose = under(s, map, me.x + (dx / d) * (leap ? 0.3 : 0.55), me.z + (dz / d) * (leap ? 0.3 : 0.55), level), gap = nose < 0 || (s.tile[nose] === CRACKING && nose !== here && nose !== mind.goal && (s.when[nose] * SLOT - s.t) * DT < 0.12);
  return steer((dx * c - dz * q) / d, (dx * q + dz * c) / d, gap && d > 0.9 && random(mind) > k.blunder ? 1 : 0);
}

export default {
  id: 'thin-floor',
  look: { RUN, JUMP, FALL, REACH, WIND, COOL, STUN, SLOT, CRACK, WARNED, BACK, READY, CHEER, HUB, WIDE, GAP },
  floorOf, middleOf, turned, under,

  create({ options, seats, seed }) {
    const s = { t: 0, rand: seed | 0, map: options.map, rounds: options.rounds, round: 0, go: 0, end: 0, won: -1, done: 0, tile: [], when: [], grown: [], people: [] };
    for (let i = 0; i < seats; i++) s.people.push({ on: 1, in: 1, wins: 0, points: 0, wx: 0, wy: 0, start: -1 });
    begin(s);
    return s;
  },
  join(s, seat) { s.people[seat].on = 1; },
  leave(s, seat) { const p = s.people[seat]; if (p.in) lose(s, p); p.in = p.on = 0; },

  step(s, inputs) {
    s.t++;
    const map = floorOf(s.map, s.people.length);
    const waits = s.t <= s.go;
    s.people.forEach((p, i) => {
      if (!p.on || !p.in) return;
      if (waits) {                                      // they stand still, on a ring too
        const [x, z] = middleOf(map, p.start, s.t);
        p.x = x; p.z = z;
        if (map.turns) p.a = atan2(-x, -z);
        const input = inputs[i];
        if (input) { p.wx = input.x; p.wy = input.y; if (input.hit & 1) p.early = EARLY; }
        return;
      }
      live(s, map, p, i, inputs[i]);
    });
    if (waits) return;
    if (!s.end) {
      if (s.t % SLOT === 0) tilesFall(s, map);
      if (standing(s) <= 1) finish(s);
    } else if (s.t >= s.end && !s.done) {
      if (decided(s)) s.done = 1; else begin(s);
    }
  },

  over(s) {
    const here = s.people.filter((p) => p.on);
    if (!s.done && here.length > 1) return null;
    const better = (a, b) => b.on - a.on || b.wins - a.wins || b.points - a.points, order = s.people.map((p, seat) => ({ p, seat })).sort((a, b) => better(a.p, b.p) || a.seat - b.seat);
    const places = order.map(({ p, seat }) => ({ seat, place: 1 + order.filter((o) => better(o.p, p) < 0).length, score: p.wins }));
    const n = s.people[order[0].seat].wins;
    return { places, note: here.length < 2 ? 'The others left' : `${n} of ${s.round} ${s.round === 1 ? 'round' : 'rounds'} won` };
  },

  write(s, w) {
    w.u8(MAPS.indexOf(s.map) | (s.people.length << 3)).u8(s.rounds | (s.round << 4)).u8((s.won + 1) | (s.done << 4));
    w.u32(s.t).u32(s.go).u32(s.end);
    for (const p of s.people) {
      w.u8(p.on | (p.in << 1) | (p.ground << 2) | ((p.by + 1) << 3)).u8(p.late | (p.early << 4)).u8(p.cool).u8(p.stun);
      w.fix(p.x, 1500).fix(p.y, 2000).fix(p.z, 1500).fix(p.vx, 1500).fix(p.vy, 1500).fix(p.vz, 1500).turn(p.a).i8(p.wx).i8(p.wy);
      w.u8(p.wins | (p.place << 4)).u8(p.points).u16(p.start);
    }
    for (let i = 0; i < s.tile.length; i++) {
      const kind = s.tile[i];
      w.u8(kind === WHOLE ? 0 : kind === GONE ? 1 : kind === CRACKING ? 2 + (s.when[i] % 126) : 128 + (s.when[i] % 128));
    }
    for (let i = 0; i < s.grown.length; i += 8) { let bits = 0; for (let k = 0; k < 8; k++) if (s.grown[i + k]) bits |= 1 << k; w.u8(bits); }
  },
  read(r) {
    const a = r.u8(), b = r.u8(), c = r.u8(), n = a >> 3, map = MAPS[a & 7], floor = floorOf(map, n);
    const s = { t: r.u32(), rand: 0, map, rounds: b & 15, round: b >> 4, go: r.u32(), end: r.u32(), won: (c & 15) - 1, done: c >> 4, tile: [], when: [], grown: [], people: [] };
    for (let i = 0; i < n; i++) {
      const f = r.u8(), g = r.u8(), p = { on: f & 1, in: (f >> 1) & 1, ground: (f >> 2) & 1, by: (f >> 3) - 1, late: g & 15, early: g >> 4, cool: r.u8(), stun: r.u8() };
      Object.assign(p, { x: r.fix(1500), y: r.fix(2000), z: r.fix(1500), vx: r.fix(1500), vy: r.fix(1500), vz: r.fix(1500), a: r.turn(), wx: r.i8(), wy: r.i8() });
      const h = r.u8();
      Object.assign(p, { wins: h & 15, place: h >> 4, points: r.u8(), start: r.u16() });
      s.people.push(p);
    }
    // The byte of a tile knows its slot only by what is left after a division; it is the next one that fits.
    const now = slotOf(s.t), next = (left, by) => now + ((((left - now) % by) + by) % by);
    for (let i = 0; i < floor.tiles.length; i++) {
      const v = r.u8();
      s.tile.push(v === 0 ? WHOLE : v === 1 ? GONE : v < 128 ? CRACKING : RETURNS);
      s.when.push(v < 2 ? 0 : v < 128 ? next(v - 2, 126) : next(v - 128, 128));
    }
    if (floor.grows) for (let i = 0; i < floor.tiles.length; i += 8) { const bits = r.u8(); for (let k = 0; k < 8 && i + k < floor.tiles.length; k++) s.grown.push((bits >> k) & 1); }
    return s;
  },

  // The own figure: what a correction moves is not a jump on the page.
  soft: (s, seat) => (seat < 0 || !s.people[seat].in ? [] : [s.people[seat].x, s.people[seat].y, s.people[seat].z]),
  softMost: 1.6,

  input: {
    neutral: { x: 0, y: 0, b: 0 },                       // b: 1 jump, 2 push
    write: (input, w) => w.i8(input.x).i8(input.y).u8(input.b),
    read(r) {
      if (r.left !== 3) return null;
      const x = r.i8(), y = r.i8(), b = r.u8();
      return b > 3 || x < -127 || y < -127 ? null : { x, y, b };
    },
  },

  bot: think,
};
