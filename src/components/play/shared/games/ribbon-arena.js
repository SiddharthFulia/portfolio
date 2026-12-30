// Ribbon Arena: everybody leads a ribbon over a round stage. Lights make it longer
// and count a point each; who runs into somebody else's ribbon bursts into lights.
//
// A ribbon is a ring of points it has passed. Only the newest one changes, so a
// picture costs a few bytes for each player however long the ribbons are.
//
// Slow lines are no disadvantage. Fresh silk, laid in the last REWIND steps, tears
// nobody, because somebody far away can't see it yet; and a light counts for everybody
// who comes to it within that time. Both hold for all alike, so pretending to have a
// slow line brings nothing: this game never asks how late anybody sees it.

import { atan2, clamp, cos, length, random, sin, wrap } from '../math.js';
import { DT, REWIND, ticks } from '../protocol.js';

export const POINTS = 84;          // of one ribbon
export const GAP = 0.7;            // between two of them
const LONGEST = (POINTS - 4) * GAP, START = 7;
const SPEED = 8.4, QUICK = 14, TURN = 4.4, SLOW_TURN = 3.1;
const LEAST_TO_RUSH = 9, RUSH_COST = 3.2;       // of length, a second
const AWAY = ticks(2), CALM = ticks(2);
const PULL = 2.6;                  // lights come from this far
const DROPS = 72, BIG_EVERY = ticks(20);
const BY_NOBODY = 255;

export const RUSH = 1;             // the button
export const radius = (seats) => 15 + seats * 1.7;
/** Half the width of a ribbon of this length. */
export const thick = (len) => 0.42 + 0.42 * clamp((len - START) / 40, 0, 1);
const lightsOf = (seats) => 26 + seats * 9;

const newRibbon = () => ({
  on: 0, x: 0, y: 0, a: 0, len: START, calm: 0, back: 1, rush: 0, wish: 0,
  h: 0, c: 0, way: 0, px: Array(POINTS).fill(0), py: Array(POINTS).fill(0),
  points: 0, falls: 0, by: BY_NOBODY, caught: 0, shed: 0,
});

function put(s, i, kind, x, y) { const l = s.lights; l[i * 3] = kind; l[i * 3 + 1] = x; l[i * 3 + 2] = y; }

function newLight(s, i) {
  const r = Math.sqrt(random(s)) * (s.r - 1.5), a = random(s) * 6.283185;
  put(s, i, random(s) < 0.14 ? 2 : 1, cos(a) * r, sin(a) * r);
}

function drop(s, x, y, kind) {
  const d = length(x, y), k = d > s.r - 0.8 ? (s.r - 0.8) / d : 1;
  put(s, s.many + s.nextDrop, kind, x * k, y * k);
  s.nextDrop = (s.nextDrop + 1) % DROPS;
}

function appear(s, seat) {
  const r = s.ribbons[seat];
  let best = -1, bx = 0, by = 0;
  for (let k = 0; k < 8; k++) {
    const a = random(s) * 6.283185, d = s.r * (0.35 + random(s) * 0.45), x = cos(a) * d, y = sin(a) * d;
    let free = 99;
    for (const o of s.ribbons) {
      if (!o.on) continue;
      free = Math.min(free, length(o.x - x, o.y - y));
      for (let i = 0; i < o.c; i += 3) free = Math.min(free, length(o.px[i] - x, o.py[i] - y) + 2);
    }
    if (free > best) { best = free; bx = x; by = y; }
  }
  Object.assign(r, { on: 1, x: bx, y: by, a: wrap(atan2(-by, -bx) + 0.6), len: START, calm: CALM, back: 0, rush: 0, h: 0, c: 1, way: 0, shed: 0 });
  r.wish = r.a;
  r.px[0] = bx; r.py[0] = by;
}

function burst(s, seat, by) {
  const r = s.ribbons[seat], many = Math.min(r.c, Math.ceil(r.len / GAP));
  for (let k = 0; k < many; k += 2) {
    const i = (r.h - k + POINTS) % POINTS;
    drop(s, r.px[i] + random(s) - 0.5, r.py[i] + random(s) - 0.5, k % 4 ? 1 : 2);
  }
  Object.assign(r, { on: 0, back: AWAY, by, falls: (r.falls + 1) & 255, rush: 0 });
  if (by !== BY_NOBODY) { s.ribbons[by].points += 10; s.ribbons[by].caught = (s.ribbons[by].caught + 1) & 255; }
}

function move(s, r, wish, rush) {
  r.rush = rush && r.len > LEAST_TO_RUSH ? 1 : 0;
  const turn = (r.rush ? SLOW_TURN : TURN) * DT;
  r.a = wrap(r.a + clamp(wrap(wish - r.a), -turn, turn));
  const v = (r.rush ? QUICK : SPEED) * DT;
  r.x += cos(r.a) * v;
  r.y += sin(r.a) * v;
  // The rim turns the ribbon along itself.
  const d = length(r.x, r.y), edge = s.r - 0.7;
  if (d > edge) {
    r.x *= edge / d; r.y *= edge / d;
    const out = atan2(r.y, r.x), side = wrap(r.a - out);
    if (side > -1.5708 && side < 1.5708) r.a = wrap(out + (side >= 0 ? 1.62 : -1.62));
  }
  r.way += v;
  if (r.way >= GAP) {
    r.way -= GAP;
    r.h = (r.h + 1) % POINTS;
    r.px[r.h] = r.x; r.py[r.h] = r.y;
    if (r.c < POINTS) r.c++;
  }
}

function gets(r, kind) {
  const worth = kind === 3 ? 12 : kind;
  r.points = Math.min(9999, r.points + worth);
  r.len = Math.min(LONGEST, r.len + worth * 0.42);
}

function eat(s, seat) {
  const r = s.ribbons[seat], l = s.lights, reach = PULL * PULL;
  for (const t of s.taken) {
    if (t.by & (1 << seat) || (t.x - r.x) ** 2 + (t.y - r.y) ** 2 > reach) continue;
    t.by |= 1 << seat;
    gets(r, t.kind);
  }
  for (let i = 0; i < l.length; i += 3) {
    if (!l[i]) continue;
    const dx = l[i + 1] - r.x, dy = l[i + 2] - r.y;
    if (dx * dx + dy * dy > reach) continue;
    gets(r, l[i]);
    s.taken.push({ n: s.n, by: 1 << seat, kind: l[i], x: l[i + 1], y: l[i + 2] });
    l[i] = 0;
  }
}

/** How much of a ribbon behind its head is fresh. */
export const fresh = (rush) => REWIND * DT * (rush ? QUICK : SPEED);

// Whose ribbon the head of this seat touches.
function touches(s, seat) {
  const me = s.ribbons[seat], mine = thick(me.len) * 0.62;
  for (let j = 0; j < s.ribbons.length; j++) {
    const o = s.ribbons[j];
    if (j === seat || !o.on || o.calm) continue;
    const reach = mine + thick(o.len), reach2 = reach * reach;
    for (let k = Math.ceil(fresh(o.rush) / GAP), last = Math.min(o.c, Math.floor(o.len / GAP) + 1); k < last; k++) {
      const i = (o.h - k + POINTS) % POINTS, dx = o.px[i] - me.x, dy = o.py[i] - me.y;
      if (dx * dx + dy * dy < reach2) return j;
      // The next points can't be nearer than their way along the ribbon.
      const far = Math.sqrt(dx * dx + dy * dy) - reach;
      if (far > GAP * 2) k += Math.floor(far / GAP) - 1;
    }
  }
  return -1;
}

export default {
  id: 'ribbon-arena',

  create({ options, seats, seed }) {
    const many = lightsOf(seats);
    const s = { n: 0, end: ticks(options.minutes * 60), r: radius(seats), rand: seed | 0, many, nextDrop: 0, taken: [], ribbons: Array.from({ length: seats }, newRibbon), lights: Array((many + DROPS) * 3).fill(0) };
    for (let i = 0; i < many; i++) newLight(s, i);
    for (let i = 0; i < seats; i++) appear(s, i);
    return s;
  },

  join(s, seat) { s.ribbons[seat] = { ...newRibbon(), falls: s.ribbons[seat].falls }; },
  leave(s, seat) { if (s.ribbons[seat].on) burst(s, seat, BY_NOBODY); s.ribbons[seat].back = 0; },

  step(s, inputs) {
    s.n++;
    const guess = inputs.includes(null);     // the page's own prediction: the server says who bursts and who eats
    for (let i = 0; i < s.ribbons.length; i++) {
      const r = s.ribbons[i], input = inputs[i];
      if (!r.on) {
        // `back` 0: nobody sits here.
        if (!guess && r.back && --r.back === 0) appear(s, i);
        continue;
      }
      if (r.calm && !guess) r.calm--;            // a picture only says that it is, not for how long
      if (input) r.wish = input.a;
      move(s, r, r.wish, input ? input.b & RUSH : r.rush);
      if (guess) continue;
      eat(s, i);
      if (r.rush) {
        r.len -= RUSH_COST * DT;
        r.shed += RUSH_COST * DT;
        if (r.shed >= 0.84) {
          r.shed -= 0.84;
          const tail = (r.h - Math.min(r.c - 1, Math.floor(r.len / GAP)) + POINTS) % POINTS;
          drop(s, r.px[tail], r.py[tail], 1);
        }
      }
    }
    if (guess) return;
    while (s.taken.length && s.taken[0].n <= s.n - REWIND) s.taken.shift();
    for (let i = 0; i < s.ribbons.length; i++) {
      // Half of the ribbons in one step, the other half in the next.
      if (!s.ribbons[i].on || s.ribbons[i].calm || (i + s.n) & 1) continue;
      const by = touches(s, i);
      if (by >= 0) burst(s, i, by);
    }
    if (s.n % 24 === 0) for (let i = 0; i < s.many; i++) if (!s.lights[i * 3]) { newLight(s, i); break; }
    if (s.n % BIG_EVERY === 0) drop(s, (random(s) - 0.5) * s.r, (random(s) - 0.5) * s.r, 3);
  },

  over(s) {
    if (s.n < s.end) return null;
    const order = s.ribbons.map((r, seat) => ({ seat, score: r.points })).sort((a, b) => b.score - a.score);
    const places = order.map((p) => ({ ...p, place: 1 + order.filter((o) => o.score > p.score).length }));
    return { places, note: '' };
  },

  write(s, w) {
    w.u16(s.n & 0xffff).u16(s.end & 0xffff).u8(s.ribbons.length).u8(s.lights.length / 3);
    for (const r of s.ribbons) {
      w.u8(r.on | (r.calm ? 2 : 0) | (r.rush ? 4 : 0) | (r.on || r.back ? 8 : 0)).fix(r.x, 900).fix(r.y, 900).turn(r.a).turn(r.wish).u16(Math.round(r.len * 100)).u16(r.points);
      w.u8(r.falls).u8(r.by).u8(r.caught).u8(r.h).u8(r.c).u8(Math.round(r.way * 200));
      for (let i = 0; i < POINTS; i++) w.fix(r.px[i], 900).fix(r.py[i], 900);
    }
    const l = s.lights;
    for (let i = 0; i < l.length; i += 3) w.u8(l[i]).u8(Math.round((l[i + 1] / s.r) * 127 + 128)).u8(Math.round((l[i + 2] / s.r) * 127 + 128));
  },

  read(r) {
    const s = { n: r.u16(), end: r.u16() }, seats = r.u8(), lights = r.u8();
    s.r = radius(seats);
    s.ribbons = Array.from({ length: seats }, () => {
      const f = r.u8();
      const b = { on: f & 1, calm: f & 2 ? 2 : 0, rush: f & 4 ? 1 : 0, back: f & 8 ? 1 : 0, x: r.fix(900), y: r.fix(900), a: wrap(r.turn()), wish: wrap(r.turn()), len: r.u16() / 100, points: r.u16() };
      Object.assign(b, { falls: r.u8(), by: r.u8(), caught: r.u8(), h: r.u8(), c: r.u8(), way: r.u8() / 200, px: [], py: [] });
      for (let i = 0; i < POINTS; i++) { b.px.push(r.fix(900)); b.py.push(r.fix(900)); }
      return b;
    });
    s.lights = [];
    for (let i = 0; i < lights; i++) s.lights.push(r.u8(), ((r.u8() - 128) / 127) * s.r, ((r.u8() - 128) / 127) * s.r);
    return s;
  },

  input: {
    neutral: { a: 0, b: 0 },
    write: (i, w) => w.turn(i.a).u8(i.b),
    read: (r) => ({ a: wrap(r.turn()), b: r.u8() & RUSH }),
  },

  // The head and its direction are what the own player looks at.
  soft: (s, seat) => { const r = s.ribbons[seat]; return [r.x, r.y]; },
  softMost: 3,

  /** Goes for lights, looks ahead for ribbons, and sees less the lower its level is. */
  bot(s, seat, mind) {
    const me = s.ribbons[seat];
    if (!me.on) return { a: me.a, b: 0 };
    mind.wait = (mind.wait ?? 0) - 1;
    const look = [5, 7.5, 10][mind.level - 1];
    if (mind.wait <= 0) {
      mind.wait = [9, 6, 4][mind.level - 1];
      let best = -1e9, bx = 0, by = 0;
      const l = s.lights;
      for (let i = 0; i < l.length; i += 3) {
        if (!l[i]) continue;
        const dx = l[i + 1] - me.x, dy = l[i + 2] - me.y, d = length(dx, dy);
        const off = Math.abs(wrap(atan2(dy, dx) - me.a));
        const good = (l[i] === 3 ? 12 : l[i]) * 3 - d - off * 3 + random(mind) * [7, 4, 2][mind.level - 1];
        if (good > best) { best = good; bx = l[i + 1]; by = l[i + 2]; }
      }
      mind.a = best > -1e9 ? atan2(by - me.y, bx - me.x) : me.a;
      mind.rush = mind.level > 1 && me.len > 18 && random(mind) < 0.06 * mind.level ? RUSH : 0;
    }
    // The direction nearest to the wish that is free.
    let a = mind.a, most = -1;
    for (const turn of [0, 0.5, -0.5, 1, -1, 1.7, -1.7, 2.5, -2.5]) {
      const dir = mind.a + turn, free = freeWay(s, seat, dir, look);
      if (free >= look) { a = dir; break; }
      if (free > most) { most = free; a = dir; }
    }
    return { a: wrap(a), b: mind.rush };
  },
};

function freeWay(s, seat, dir, look) {
  const me = s.ribbons[seat], cx = cos(dir), cy = sin(dir);
  let free = look;
  if (length(me.x + cx * look, me.y + cy * look) > s.r) free = look * 0.7;
  for (let j = 0; j < s.ribbons.length; j++) {
    const o = s.ribbons[j];
    if (j === seat || !o.on) continue;
    for (let k = -1, last = Math.min(o.c, Math.floor(o.len / GAP) + 1); k < last; k += 2) {
      const i = (o.h - k + POINTS) % POINTS;
      const dx = (k < 0 ? o.x + cos(o.a) * 1.5 : o.px[i]) - me.x, dy = (k < 0 ? o.y + sin(o.a) * 1.5 : o.py[i]) - me.y;
      const along = dx * cx + dy * cy;
      if (along < 0 || along > free) continue;
      if (Math.abs(dx * cy - dy * cx) < 1.6) free = along;
    }
  }
  return free;
}
