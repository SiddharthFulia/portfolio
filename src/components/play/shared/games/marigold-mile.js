// Marigold Mile: a race over the roofs of a town, in three lanes. Jump over what is low,
// slide under what hangs, go around what is high, and jump from roof to roof.
//
// The course comes from the seed, the same for all: rows of things to pass, closer
// together in time towards the end because everybody gets quicker. Gusts of warm air
// hang where it is harder to go, and carry a runner along for a moment.
//
// A mistake costs about half a second, never the race. Runners go through each other.
// Who is close behind somebody in the same lane, or far behind the first, has less wind
// against them and is a little quicker.
//
// What a runner meets depends on the lane they have chosen, not on where the figure is on
// its way there: a press at the last moment still counts.
import { approach, clamp, random, randomInt, shuffle } from '../math.js';
import { DT, ticks } from '../protocol.js';

export const FREE = 0, LOW = 1, HIGH = 2, WALL = 3, GAP = 4;
export const LEFT = 1, RIGHT = 2, JUMP = 4, SLIDE = 8;
const LENGTH = 640;                                 // metres
const SPEED = 8.4, QUICKER = 3, PUSH = 7;           // metres a second: at the start, more at the end; and how fast a runner gets there
const AIR = 0.62, HOP = 1.25;                       // a jump: seconds, metres
const FALL = (8 * HOP) / (AIR * AIR), UP = (FALL * AIR) / 2, DIVE = 13;
const SLIDES = ticks(0.62), EARLY = ticks(0.16);    // a press this long before the landing still counts
const DEEP = [0, 0.5, 0.5, 2.6];                    // of a thing to pass, in metres
const OVER = 0.42;                                  // so high one is over something low
const BRINK = 0.6;                                  // so far beyond the edge of a roof a jump still saves
const GUST = 0.22, BLOWS = ticks(1.2);
const WIND = 0.055, NEAR = 9, FAR = 30;
const LAST_CALL = ticks(15), AFTER = ticks(1.5);    // for the others when the first is in; and after the last one

/* ── the course ───────────────────────────────────────────── */

// What a row can be: [how often at the start, how often at the end, its lanes]. A: LOW or HIGH.
const A = -1;
const KINDS = [
  [5, 1, [WALL, FREE, FREE]], [4, 1, [A, FREE, FREE]], [2, 3, [A, A, FREE]], [2, 4, [WALL, A, FREE]],
  [1, 4, [WALL, WALL, FREE]], [0, 4, [WALL, WALL, A]], [0, 3, [WALL, A, A]], [0, 2, [A, A, A]],
];
const quick = (d) => SPEED + QUICKER * clamp(d / LENGTH, 0, 1);

function lay(seed) {
  const box = { rand: seed }, rows = [], gusts = [];
  let d = 24, easy = 1, toGap = 4;
  while (d < LENGTH - 14) {
    const far = d / LENGTH;
    if (toGap-- === 0) {
      const wide = 2.9 + 0.8 * far + random(box) * 0.4;
      rows.push({ d, end: d + wide, gap: true, lanes: [GAP, GAP, GAP] });
      toGap = 4 + randomInt(box, 3);
    } else {
      const sums = KINDS.map(([a, b]) => a + (b - a) * far);
      let pick = random(box) * sums.reduce((x, y) => x + y), k = 0;
      while ((pick -= sums[k]) > 0 && k < KINDS.length - 1) k++;
      const lanes = shuffle(box, KINDS[k][2].map((v) => (v === A ? (random(box) < 0.5 ? LOW : HIGH) : v)));
      // Whoever just stays where it was easy gets something to do most of the time.
      if (lanes[easy] === FREE && random(box) < 0.7) { const hard = lanes.indexOf(Math.max(...lanes)); [lanes[easy], lanes[hard]] = [lanes[hard], lanes[easy]]; }
      easy = lanes.indexOf(Math.min(...lanes));
      rows.push({ d, end: d + Math.max(...lanes.map((v) => DEEP[v])), gap: false, lanes });
      const act = lanes.findIndex((v) => v === LOW || v === HIGH), wall = lanes.indexOf(WALL);
      if (act >= 0 && lanes.includes(FREE) && random(box) < 0.55) gusts.push({ d: d + 2.2, lane: act });
      else if (wall >= 0 && far > 0.15 && random(box) < 0.25) gusts.push({ d: d - 4.2, lane: wall });
    }
    d = rows.at(-1).end + quick(d) * (1.22 - 0.42 * far + random(box) * 0.22);
  }
  return { rows, gusts, length: LENGTH };
}
const laid = new Map();
/** { rows: [{ d, end, gap, lanes }], gusts: [{ d, lane }], length } in metres from the start. */
export function courseOf(seed) {
  let course = laid.get(seed);
  if (!course) {
    if (laid.size > 63) laid.delete(laid.keys().next().value);
    laid.set(seed, course = lay(seed));
  }
  return course;
}

/* ── a runner ─────────────────────────────────────────────── */

const newRunner = (seat, seats) => ({
  on: 1, d: 0, v: 0, lane: seats === 1 ? 1 : seat % 3, x: seat % 3, y: 0, vy: 0,
  slide: 0, blown: 0, slow: 0, early: 0, soon: 0, at: 0, met: 0, gust: 0,
  hits: 0, by: 0, gusts: 0, bumps: 0, jumps: 0, time: 0,
});

/** 0 to 1: how much a runner is spared the wind, close behind somebody or far behind the first. */
export function lee(s, seat) {
  const r = s.runners[seat];
  let k = 0;
  for (const o of s.runners) {
    const way = o.d - r.d;
    if (!o.on || way <= 0.3) continue;
    k = Math.max(k, way < NEAR && o.lane === r.lane && !o.time ? 1 : 0, clamp((way - 6) / FAR, 0, 1));
  }
  return k;
}

function hit(s, r, by) {
  r.hits++;
  r.by = by;
  r.blown = 0;
  if (by === GAP) {                                   // an awning between the houses throws them up on the other side
    Object.assign(r, { y: 0, vy: UP, slide: 0, v: r.v * 0.5, slow: s.n + ticks(0.45) });
    return;
  }
  Object.assign(r, { v: r.v * 0.3, slow: s.n + ticks(0.3), slide: 0 });
}

function hands(s, r, press, rows) {
  const row = rows[r.at];
  for (const [button, way] of [[LEFT, -1], [RIGHT, 1]]) {
    if (!(press & button)) continue;
    const to = clamp(r.lane + way, 0, 2);
    if (row && r.d >= row.d && row.lanes[to] === WALL) r.bumps = (r.bumps + 1) & 255;   // there is a wall beside them
    else r.lane = to;
  }
  if (press & (JUMP | SLIDE)) { r.early = press & JUMP ? JUMP : SLIDE; r.soon = s.n + EARLY; }
  if (!r.early) return;
  if (s.n > r.soon) r.early = 0;
  else if (r.early === SLIDE && r.y > 0) { r.vy = Math.min(r.vy, -DIVE); r.soon = s.n + EARLY; }
  else if (r.y <= 0 && s.n >= r.slow) {
    if (r.early === JUMP) { r.vy = UP; r.y = 0.001; r.slide = 0; r.jumps = (r.jumps + 1) & 255; } else r.slide = s.n + SLIDES;
    r.early = 0;
  }
}

function run(s, seat, input, { rows, gusts }) {
  const r = s.runners[seat];
  if (r.time) { r.v = approach(r.v, 0, 9 * DT); r.d += r.v * DT; r.y = Math.max(0, r.y + r.vy * DT); r.vy -= FALL * DT; r.x = approach(r.x, r.lane, 7 * DT); return; }
  if (input) hands(s, r, input.hit, rows);
  const most = quick(r.d) * (1 + (s.n < r.blown ? GUST : 0) + WIND * lee(s, seat));
  if (s.n >= r.slow) r.v = approach(r.v, most, (r.v > most ? 4 : PUSH) * DT);
  r.d += r.v * DT;
  r.x = approach(r.x, r.lane, 7 * DT);
  if (r.y > 0 || r.vy > 0) {
    r.y += r.vy * DT;
    r.vy -= FALL * DT;
    if (r.y <= 0) { r.y = 0; r.vy = 0; }
  }

  const air = gusts[r.gust];
  if (air && r.d >= air.d) {
    r.gust++;
    if (air.lane === r.lane) { r.blown = s.n + BLOWS; r.gusts++; }
  }
  const row = rows[r.at];
  if (!row || r.d < row.d) return;
  if (r.d >= row.end) { r.at++; r.met = 0; return; }
  if (!input || r.met) return;                        // when the page guesses, the others get past everything
  const what = row.lanes[r.lane], way = r.d - row.d;
  const bad = what === GAP ? r.y <= 0 && way > BRINK && r.d < row.end - 0.3
    : way < DEEP[what] && (what === WALL || (what === LOW ? r.y < OVER : r.y > 0 || s.n >= r.slide));
  if (!bad) return;
  r.met = 1;                                          // one mistake for a row
  hit(s, r, what);
  if (what === WALL) r.lane = [1, 0, 2].filter((l) => row.lanes[l] !== WALL).sort((a, b) => Math.abs(a - r.lane) - Math.abs(b - r.lane))[0];
}

/* ── the computer players ─────────────────────────────────── */

// How many rows ahead they look, how often they miss something, how much they like gusts,
// and how evenly they press at the right moment.
const LEVELS = [null,
  { ahead: 1, miss: 0.28, likes: 0, uneven: 0.12 },
  { ahead: 2, miss: 0.15, likes: 0.1, uneven: 0.07 },
  { ahead: 3, miss: 0.07, likes: 1, uneven: 0.03 },
];
/** What the best way from this lane through the next rows costs, and the lane it begins with. */
function way({ rows, gusts }, at, lane, k, deep) {
  const row = rows[at];
  if (!row || deep === 0) return { cost: 0, lane };
  let best = null;
  for (let to = 0; to < 3; to++) {
    const what = row.lanes[to];
    if (what === WALL) continue;
    let cost = 0.12 * Math.abs(to - lane) + (what === FREE ? 0 : 0.2);
    for (const g of gusts) if (g.lane === to && g.d > row.d && g.d < row.d + 5) cost -= 0.7 * k.likes;
    cost += way({ rows, gusts }, at + 1, to, k, deep - 1).cost;
    if (!best || cost < best.cost) best = { cost, lane: to };
  }
  return best;
}

export default {
  id: 'marigold-mile',
  look: { LENGTH, SPEED, QUICKER, AIR, HOP, SLIDES, BLOWS, DEEP, LAST_CALL, FALL },
  courseOf, lee,

  create({ seats, seed }) {
    return { n: 0, seed: seed >>> 0, end: 0, runners: Array.from({ length: seats }, (_, seat) => newRunner(seat, seats)) };
  },
  join() {},
  leave(s, seat) { s.runners[seat].on = 0; },

  step(s, inputs) {
    s.n++;
    const course = courseOf(s.seed);
    for (let i = 0; i < s.runners.length; i++) {
      const r = s.runners[i], before = r.d;
      if (!r.on) continue;
      run(s, i, inputs[i], course);
      if (r.time || r.d < LENGTH) continue;
      r.time = Math.round(((s.n - (r.d - LENGTH) / (r.d - before)) * 1000) * DT);     // to the thousandth of a second
      if (!s.end) s.end = s.n + LAST_CALL;
    }
    if (s.end && s.runners.every((r) => !r.on || r.time)) s.end = Math.min(s.end, s.n + AFTER);
  },

  over(s) {
    if (s.runners.some((r) => r.on) && (!s.end || s.n < s.end)) return null;
    const before = (a, b) => (a.on !== b.on ? a.on > b.on : a.time && b.time ? a.time < b.time : a.time || b.time ? a.time > 0 : a.d > b.d);
    const said = (r) => (r.time ? `${(r.time / 1000).toFixed(2)} s` : `${Math.floor(r.d)} m`);
    const places = s.runners.map((r, seat) => ({ seat, place: 1 + s.runners.filter((o) => before(o, r)).length, score: Math.min(LENGTH, Math.floor(r.d)), text: said(r) }));
    const { seat } = places.find((p) => p.place === 1);
    return { places, note: s.runners[seat].time ? `{${seat}} was in after ${said(s.runners[seat])}` : '' };
  },

  soft: (s, seat) => [s.runners[seat].d, s.runners[seat].x, s.runners[seat].y],
  softMost: 3,

  bot(s, seat, mind) {
    const k = LEVELS[mind.level], r = s.runners[seat], course = courseOf(s.seed), row = course.rows[r.at];
    if (mind.down) { mind.down = 0; return { b: 0 }; }       // let go before the next press
    if (!row || r.time || !r.on) return { b: 0 };
    if (mind.at !== r.at) Object.assign(mind, { at: r.at, done: 0, miss: random(mind) < k.miss, off: (random(mind) - 0.5) * 2 * k.uneven, lane: way(course, r.at, r.lane, k, k.ahead).lane });
    const press = (b) => { mind.down = 1; return { b }; };
    if (mind.miss) return { b: 0 };
    const time = (row.d - r.d) / Math.max(4, r.v);
    if (r.lane !== mind.lane && time < 0.75 + mind.off) return press(mind.lane > r.lane ? RIGHT : LEFT);
    if (r.lane !== mind.lane || mind.done) return { b: 0 };
    const what = row.lanes[r.lane], when = what === GAP ? 0.13 : what === LOW ? 0.31 : what === HIGH ? 0.3 : -9;
    if (time > when + mind.off || r.y > 0) return { b: 0 };
    mind.done = 1;
    return press(what === HIGH ? SLIDE : JUMP);
  },

  write(s, w) {
    w.u16(s.n).u32(s.seed).u16(s.end).u8(s.runners.length);
    for (const r of s.runners) {
      w.u8(r.on | (r.lane << 1) | (r.met << 3) | (r.early << 4)).u8(r.by).u32(Math.round(r.d * 1000)).fix(r.v, 1000).u8(Math.round(r.x * 100)).fix(r.y, 1000).fix(r.vy, 1000);
      w.u16(r.slide).u16(r.blown).u16(r.slow).u16(r.soon).u8(r.at).u8(r.gust).u8(r.hits).u8(r.gusts).u8(r.bumps).u8(r.jumps).u32(r.time);
    }
  },
  read(r) {
    const s = { n: r.u16(), seed: r.u32(), end: r.u16(), runners: [] };
    for (let k = r.u8(); k > 0; k--) {
      const f = r.u8();
      s.runners.push({
        on: f & 1, lane: (f >> 1) & 3, met: (f >> 3) & 1, early: f >> 4, by: r.u8(), d: r.u32() / 1000, v: r.fix(1000), x: r.u8() / 100, y: r.fix(1000), vy: r.fix(1000),
        slide: r.u16(), blown: r.u16(), slow: r.u16(), soon: r.u16(), at: r.u8(), gust: r.u8(), hits: r.u8(), gusts: r.u8(), bumps: r.u8(), jumps: r.u8(), time: r.u32(),
      });
    }
    return s;
  },

  input: {
    neutral: { b: 0 },
    write: (i, w) => w.u8(i.b),
    read: (r) => ({ b: r.u8() & 15 }),
  },
};
