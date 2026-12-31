// The end of a run, as the scene shows it: the last centimetres until they
// touch, the slow moment, and a camera that goes round until one sees the face.
//
//   const fall = newFall({ hit, side, into }, { … })      the crash event of the rules
//   fall.step(dt, still)   → seconds the fall itself moves on
//   fall.ran               metres they still ran, fall.z where the thing stands
//   fall.touched, fall.real (seconds since then), fall.age (the same in the time of the fall)
//   fall.look(cam, tall, still, body)   turns the camera of the run into that of the fall;
//                          body: where the head is now, the eye follows it
import { slowly } from '../../../components/arcade/runner/hits.js'

const { sin, cos, min, max, abs, exp, PI } = Math
const clamp = (v, a = 0, b = 1) => max(a, min(b, v))
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t) }

// How far the front of the thing is from the middle of the runner when they touch it.
export const GAP = { trip: 0.32, flip: 0.3, splat: 0.3, plow: 0.5, drop: 0.32, side: 0.3 }
// When the body comes down, in the time of the fall.
const LANDS = { trip: 0.37, flip: 0.34, plow: 0.12, drop: 0.27, splat: 0.42, side: 0.33 }
// Where the head and the chest are in the end, seen from the runner's place, and
// from where one sees the face: degrees round them (0 is from behind), how high, how far.
const SEEN = {
  trip: { at: (f) => [0, 0.42, -f.gap - f.size.deep - 1.75], round: 132, up: 1.05, far: 2.8, wide: 11 },
  flip: { at: () => [0, 0.34, 0.35], round: 88, up: 1.95, far: 1.85 },
  splat: { at: () => [0, 0.66, 0.2], round: 82, up: 1.15, far: 2.4, turn: 1.05 },
  plow: { at: (f) => [-f.side * 0.3, 0.6, 0.42], round: 20, up: 1.15, far: 2.5 },
  drop: { at: () => [0, 0.36, 0.55], round: 88, up: 1.95, far: 1.85 },
  side: { at: (f) => [-f.side * 1.15, 0.4, 0], round: 128, up: 1.3, far: 2.4 },
}
// With reduced motion everybody simply sits down in front of it, and the picture changes once.
const CALM = { ...SEEN.splat }, CUT = 0.12
const WALL = 3.3 // the camera stays between the platforms
const LOW = 0.85, HIGH = [0.85, 2.85]

// Outside of newFall: every fall looks for its way, and only what is not made anew gets quick.
const free = (solid, px, py, pz, room) => {
  for (const b of solid) if (!(abs(px - b.x) > 1 + room || py < b.y[0] - room || py > b.y[1] + room || abs(pz - b.z) > b.d + room)) return false
  return true
}
const open = (solid, from, p, focus, lift) => {
  for (let i = 1; i <= 24; i++) {
    const k = i / 24
    if (!free(solid, from.x + (p[0] - from.x) * k, from.y + (p[1] - from.y) * k + lift * sin(k * PI), from.z + (p[2] - from.z) * k, 0.2)) return false
    if (k <= 0.85 && !free(solid, p[0] + (focus[0] - p[0]) * k, p[1] + (focus[1] - p[1]) * k, p[2] + (focus[2] - p[2]) * k, 0)) return false
  }
  return true
}

export default function newFall({ hit, side, into }, { M, lane, x, high, sink, speed, shown, size, kind, where, others }) {
  const gap = GAP[hit], front = into.z * M - size.front
  // Beside the thing they come level with it; else they stop in front of it.
  const to = hit === 'side' ? clamp(-into.z * M, -0.3, 0.3) : -(gap + size.front)
  let since = 0, seen = null, eye = null, last = 0
  const f = {
    hit, side, into, kind, where, size, gap, x, high, lane, speed,
    ran: 0, z: shown, real: 0, age: 0, touched: false, landed: false,
    lands: LANDS[hit],
    /** The side from which one will look: the camera has to know before the figure falls. */
    aim(from, tall, still) { seen = choose(from, tall, still); if (hit !== 'side') f.side = seen.s },
    /** What the figure has to know about the thing. */
    facts: () => ({ side: f.side, top: size.top, under: size.under, wall: hit === 'side' ? gap : -gap, deep: size.deep, high: f.high, speed }),
    step(dt, still) {
      since += dt
      last = dt
      if (!f.touched) {
        const k = wait > 0 ? clamp(since / wait) : 1
        f.ran = min(runs, speed * since)
        f.z = runs > 0 && hit !== 'side' ? -into.z * M + f.ran : shown + (to - shown) * k
        f.high = max(0, high - sink * min(since, wait))
        if (hit === 'side') f.x = x + (sideX - x) * k
        if (since < wait) return dt
        f.touched = true
        f.z = to
        return 0
      }
      f.real += dt
      const on = dt * slowly(f.real, still)
      f.age += on
      return on
    },
    /** How far they have turned towards the camera, sitting there. */
    turned: (still) => (seen ? -seen.s * seen.turn * (still ? Number(f.real > CUT) : smooth((f.age - f.lands) / 0.3)) : 0),
    look(cam, tall, still, body) {
      const k = still ? (f.real > CUT ? 1 : 0) : smooth((f.real - 0.03) / 0.62), { p, lift } = seen
      const kick = still ? 0 : exp(-f.real * 13)
      // the head goes about; the eye takes it easier, less so where there is little room beside it
      eye ??= [...body]
      for (let i = 0; i < 3; i++) eye[i] += (body[i] - eye[i]) * (still ? 1 : 1 - exp((tall ? -36 : -22) * last))
      cam.x += (p[0] - cam.x) * k + kick * sin(f.real * 70) * 0.07
      cam.y += (p[1] - cam.y) * k + (still ? 0 : lift * sin(k * PI)) - kick * cos(f.real * 60) * 0.13
      cam.z += (p[2] - cam.z) * k - kick * 0.4
      const t = still ? k : smooth(f.real / 0.45)
      cam.tx += (eye[0] - cam.tx) * t
      cam.ty += (eye[1] - (tall ? 0.3 : 0.06) - cam.ty) * t
      cam.tz += (eye[2] - cam.tz) * t
      cam.fov += ((tall ? 56 : 48) - cam.fov) * k + (tall && !still ? (SEEN[hit].wide ?? 0) * sin(k * PI) : 0)
      return k
    },
    get focus() { return seen.focus },
  }
  const runs = max(0, hit === 'side' ? into.z * M - 0.3 : front - gap), sideX = lane - side * (size.half + gap)
  const wait = hit === 'side' ? clamp(max(runs / speed, abs(sideX - x) / 12), 0, 0.1) : min(0.1, runs / speed)

  // Nothing may stand where the camera goes, or between it and the face.
  const solid = [...others.map((o) => ({ x: o.x, z: o.z, y: o.low ? [0, LOW] : HIGH, d: 0.8 })), { x: lane, z: to, y: kind ? HIGH : [0, LOW], d: 0.6 }]
  const choose = (from, tall, still) => {
    const how = still ? CALM : SEEN[hit], at = how.at(f), focus = [f.x + at[0], at[1], at[2]], far = how.far * (tall ? 1.3 : 1)
    const near = f.x > 0.5 ? -1 : f.x < -0.5 ? 1 : side // the side with more room
    const sides = hit === 'side' ? [side, side] : [near, -near]
    let best = null
    for (const [round, more] of [[how.round, 0], [how.round * 0.75, 0.35], [how.round * 0.45, 0.8]]) for (const s of sides) for (const lift of [0, 1.1]) {
      const a = (round * PI) / 180
      const p = [clamp(focus[0] + s * sin(a) * far, -WALL, WALL), how.up + more, focus[2] + cos(a) * far]
      const ok = open(solid, from, p, focus, lift)
      best ??= { p, focus, s, lift: 1.6, turn: how.turn ?? 0 }
      if (ok) return { p, focus, s, lift, turn: how.turn ?? 0 }
    }
    return best
  }

  return f
}
