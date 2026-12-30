// What a crash does to a figure (hits.js says which is which). Every move fills a
// pose (rig.js) for one moment, `age` seconds after the touch, and lets the body
// sink a little too deep: contact.js puts it on the floor, whatever they carry.
// The first 0.03 s are the touch itself: the games show them in slow motion.
import { clamp, ease, key, lerp, run } from './moves'
import { lands } from './hits'
import { blend, clear, differ, newPose } from './rig'

const { cos, sin, PI, min, max, exp, abs } = Math
const arc = (t, a, b) => sin(clamp((t - a) / (b - a)) * PI)
const hold = (r, x, y, z, k = 1) => { r.hold = k; r.hx = x; r.hy = y; r.hz = z }
const long = (J) => (J.thigh + J.shin) / 0.56

// ── the face ────────────────────────────────────────────────────────
/** Eyes and teeth pressed together, then a look like after a merry-go-round. */
function hurts(p, t, awake = 0.2) {
  const f = p.face, wake = ease((t - awake) / 0.16)
  f.squeeze = 1 - ease((t - awake) / 0.07)
  f.teeth = 1 - ease((t - awake - 0.05) / 0.1)
  f.lid = lerp(0, 0.62 + 0.1 * sin(t * 5), wake)
  f.lift = lerp(-0.5, 0.35, wake)
  f.frown = lerp(0.55, -0.6, wake)
  f.gx = 0.75 * sin(t * 6.4) * wake; f.gy = 0.45 * cos(t * 6.4) * wake
  f.cross = 0.3 * wake
  f.howl = (0.46 + 0.1 * sin(t * 4)) * ease((t - awake - 0.12) / 0.1)
  f.open = 0.1
  f.smile = lerp(-0.5, -0.45, wake)
  f.skew = 0.5 * wake
}
/** The head goes round by itself. */
const sways = (b, t, from, much = 1) => {
  const k = ease((t - from) / 0.25) * much
  b.headYaw += 0.3 * k * sin(t * 6.4)
  b.headPitch += 0.14 * k * cos(t * 6.4)
  b.headRoll += 0.17 * k * sin(t * 6.4 + 0.9)
}
const frightened = (f, k = 1, t = 0) => Object.assign(f, { lid: 1.3, lift: 1, frown: -0.7, howl: 0.9 * k + 0.06 * sin(t * 30), open: 0, smile: -0.3, gx: 0, gy: 0 })

// ── sitting on the floor, dazed: where several of them end ──────────
function sits(p, t, { J }, from, hands = 1) {
  const b = p.body, up = J.hips[1], l0 = long(J), k = ease((t - from) / 0.16), down = ease((t - from - 0.06) / 0.14)
  b.hy = lerp(b.hy, 0.07 - up + 0.05 * arc(t, from + 0.16, from + 0.32), k)
  b.hipPitch = lerp(b.hipPitch, -0.42, k)
  b.pitch = lerp(b.pitch, key(t, [from, 0, from + 0.14, 0.28, from + 0.32, -0.3, from + 0.6, -0.16]), k)
  b.headPitch = lerp(b.headPitch, key(t, [from, 0.1, from + 0.16, 0.6, from + 0.36, -0.1, from + 0.6, 0.12]), k)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i]
    l.x = lerp(l.x, o * 0.17, k); l.z = lerp(l.z, (-0.47 + 0.05 * i) * l0, k)
    l.y = lerp(l.y, 0.02 + 0.24 * arc(t, from + 0.08, from + 0.36 + 0.05 * i), k)
    l.pitch = lerp(l.pitch, -0.75, k); l.yaw = lerp(l.yaw, -o * 0.4, k); l.splay = lerp(l.splay, 0.3, k); l.toe = 0
    r.swing = lerp(r.swing, -0.7, k); r.out = lerp(r.out, 0.5, k); r.elbow = lerp(r.elbow, 0.35, k); r.curl = 0.15; r.shrug = 0.5 * k
    if (hands) {
      const was = r.hold, g = was > 0 ? down : 1 // a hand that is somewhere goes on from there
      r.bend = -0.9 * down
      hold(r, lerp(r.hx, o * 0.29, g), lerp(r.hy, 0.06, g), lerp(r.hz, b.hz + 0.2, g), max(was, down))
    }
  }
}

// ── over something low ──────────────────────────────────────────────
export function trip(p, { age: t, J, hit }) {
  const { wall, deep, top, side } = hit
  const b = p.body, up = J.hips[1], leg = J.thigh + J.shin, f = side > 0 ? 1 : 0
  hit.ramp = 0.34 * ease((t - 0.05) / 0.09)
  const end = wall - deep - 0.2 - leg, off = 0.035, down = lands('trip'), fly = clamp((t - off) / (down - off)), slid = 1 - exp(-max(0, t - down) * 7)
  b.z = t < off ? -0.07 * (t / off) : lerp(-0.07, end, fly) - 0.42 * slid
  const high = max(0.1, top + 0.32 - up), drop = clamp((t - 0.18) / (down - 0.18))
  b.hy = t < 0.18 ? key(t, [0, -0.06, off, 0, 0.18, high]) : t < down ? lerp(high, 0.02 - up, drop * drop) : key(t, [down, 0.02 - up, down + 0.08, 0.13 - up, down + 0.17, 0.02 - up])
  b.hipPitch = key(t, [0, 0.3, off, 0.6, 0.16, 1.35, down, 1.62, down + 0.2, 1.5])
  b.pitch = key(t, [0, 0.45, off, 0.85, 0.16, 1.4, down, 1.42, down + 0.07, 1.62, down + 0.23, 1.45, 1.04, 1.02])
  b.headPitch = key(t, [0, 0.15, off, 0.55, 0.16, 0.95, down, 0.9, down + 0.06, 1.5, down + 0.2, 1.35, down + 0.34, 1.45, 1.08, 0.42])
  b.roll = 0.1 * (f ? 1 : -1) * arc(t, 0, 0.3)
  const look = ease((t - 0.85) / 0.25)
  b.headYaw = look * 0.5 * (f ? 1 : -1)
  sways(b, t, 0.8, 0.8)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i], free = ease((t - (i === f ? 0.06 : 0.01)) / 0.11)
    l.x = o * lerp(0.06, 0.1, free)
    // one foot hangs on the edge, the other is thrown up behind
    l.z = lerp(i === f ? wall + 0.05 - b.z : 0.3, leg * (i === f ? 0.99 : 0.93), free)
    l.y = lerp(i === f ? min(top - 0.12, 0.3) : 0.16, key(t, [0.05, 0.4, 0.18, max(0.55, top + 0.24) + 0.12 * (i === f ? 0 : 1), down, 0.4, down + 0.1, 0.42 - 0.14 * i, down + 0.29 + 0.06 * i, 0.03]), free)
    l.pitch = lerp(i === f ? 0.75 : 1.2, 1.5, free); l.toe = lerp(0.3, 0, free); l.yaw = -o * 0.1; l.splay = 0.05
    r.swing = key(t, [0, 0.9 + 0.5 * i, off, 1.9, 0.14, 2.75, down, 2.35]); r.out = key(t, [0, 0.7, 0.14, 0.4, down, 0.25]); r.elbow = key(t, [0, 0.7, 0.14, 0.12, down, 0.5]); r.curl = 0.05; r.shrug = 0.5
    const plant = ease((t - down + 0.05) / 0.06), prop = ease((t - 0.8) / 0.2)
    if (plant > 0) { hold(r, o * lerp(0.23, 0.16, prop), 0.045, -(J.torso + lerp(0.3, 0.13, prop)), plant); r.bend = 0; r.out = lerp(r.out, 0.9, plant) }
  }
  hurts(p, t, 0.68)
  if (t < down) frightenedThen(p.face, t, down - 0.05)
}
// in the air one still sees it coming
const frightenedThen = (f, t, at) => { if (t > 0.05 && t < at) { Object.assign(f, { squeeze: 0, teeth: 0, gx: 0, gy: 0.3, cross: 0, skew: 0 }); frightened(f, 1, t) } }

// ── under something high ────────────────────────────────────────────
export function flip(p, { age: t, J, hit: { wall, under } }) {
  const b = p.body, up = J.hips[1], leg = J.thigh + J.shin, down = lands('flip'), roof = under - 0.1
  b.hz = key(t, [0, wall + 0.12, 0.05, wall - 0.02, 0.18, wall + 0.02, down, wall + 0.12, 0.5, wall + 0.2])
  b.hy = key(t, [0, -0.04, 0.05, 0, 0.17, min(0, roof - up - 0.02), down, 0.02 - up, down + 0.09, 0.14 - up, down + 0.18, 0.02 - up])
  b.hipPitch = key(t, [0, -0.2, 0.05, -0.55, 0.17, -1.45, down, -1.5, 0.7, -1.42])
  b.pitch = key(t, [0, -0.12, 0.05, -0.3, 0.17, -1.05, down, -1.52, 0.6, -1.5])
  b.headPitch = key(t, [0, -0.35, 0.05, -0.75, 0.17, -1, down - 0.04, -0.95, down + 0.05, -1.75, 0.52, -1.35, 0.7, -1.5])
  b.headYaw = 0.35 * ease((t - 0.6) / 0.3)
  sways(b, t, 0.6, 0.8)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i], late = 0.03 * i
    l.x = o * key(t, [0, 0.07, 0.2, 0.12, 0.6, 0.17])
    l.z = b.hz - leg * key(t - late, [0, 0.35, 0.05, 0.75, 0.15, 0.97, 0.3, 0.8, 0.45, 0.62, 0.62, 0.85])
    l.y = key(t - late, [0, 0.03, 0.05, 0.22, 0.16, roof - 0.14, 0.27, min(roof - 0.14, 0.72), 0.42, 0.62, 0.64, 0.03])
    l.pitch = key(t - late, [0, -0.1, 0.06, -0.7, 0.18, -1.35, 0.45, -1.1, 0.64, -1.25]); l.yaw = -o * key(t, [0, 0, 0.6, 0.45]); l.splay = 0.15; l.toe = 0
    r.swing = key(t, [0, 1.35, 0.06, 1.9, 0.2, 1.5, down, 0.5, 0.6, 0.35]); r.out = key(t, [0, 0.75, 0.2, 1, down, 1.25]); r.elbow = key(t, [0, 0.6, 0.12, 0.2, 0.6, 0.35]); r.curl = 0.1; r.shrug = 0.4; r.twist = -0.3 * ease((t - down) / 0.1)
  }
  hurts(p, t, 0.62)
}

// ── flat against a wall ─────────────────────────────────────────────
export function splat(p, c) {
  const { age: t, J, hit: { wall, high, side } } = c, b = p.body, l0 = long(J), sh = J.sh[0][1]
  const stuck = 0.12, floor = lands('splat', { high }), fall = clamp((t - stuck) / (floor - stuck))
  b.y = high * (1 - fall * fall * (0.6 + 0.4 * fall))
  b.press = key(t, [0, 0.25, 0.02, 0.5, 0.06, 0.4, 0.1, 0.46, stuck + 0.05, 0.3, floor, 0.12, floor + 0.1, 0])
  const off = ease((t - floor + 0.02) / 0.2)
  b.z = lerp(wall + 0.14, wall + 0.5, off)
  b.hy = -0.03 - 0.12 * ease((t - stuck) / 0.2)
  b.hipPitch = key(t, [0, -0.1, 0.03, 0.02, floor, -0.12]); b.pitch = key(t, [0, 0.12, 0.03, 0, floor, -0.05])
  b.headPitch = key(t, [0, 0.1, 0.02, -0.12, floor, -0.2]); b.headYaw = 1.05 * side * ease(t / 0.03) * (1 - off); b.headRoll = -0.2 * side * (1 - off)
  b.roll = 0.09 * side * sin(max(0, t - stuck) * 14) * (1 - off)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i]
    l.x = o * lerp(0.2, 0.26, ease(t / 0.04)); l.y = 0.1 + 0.07 * i; l.z = 0.02; l.pitch = 0.35; l.yaw = -o * 0.95; l.splay = 0.9; l.toe = 0
    r.out = 1.5; r.swing = 1.2; r.elbow = 0.6; r.curl = 0; r.shrug = 0.6; r.bend = 0.2
    hold(r, o * lerp(0.4, 0.33, fall), sh + lerp(0.27, 0.4, fall) - 0.05 * i, (wall - b.z) / (1 - b.press) + 0.03, 1 - off)
  }
  if (off > 0) { const y = b.hy; sits(p, t, c, floor); if (t < floor) b.hy = y }
  for (const l of p.leg) l.z = max(l.z, (wall - b.z) + 0.16 * l0)
  hurts(p, t, floor + 0.12)
  if (t > stuck && t < floor) { const f = p.face; f.teeth = 1; f.skew = 0.4 * side }
  sways(b, t, floor + 0.25)
}

// ── feet first ──────────────────────────────────────────────────────
export function plow(p, c) {
  const { age: t, J, hit: { wall, side } } = c, b = p.body, up = J.hips[1], l0 = long(J), back = 0.11
  const turned = 1 - (1 - clamp((t - back) / 0.8)) ** 1.9, loose = ease((t - back) / 0.12)
  b.spin = -side * (PI * 3 - 0.4) * turned
  b.x = -side * 0.3 * turned; b.z = 0.42 * turned
  b.hy = 0.06 - up + 0.12 * arc(t, back, back + 0.26)
  b.hz = lerp(key(t, [0, 0.02, 0.05, wall + 0.34, back, wall + 0.3]), 0.02, loose)
  b.hipPitch = key(t, [0, -0.7, 0.05, -0.1, back, 0.05, 0.3, -0.5]); b.pitch = key(t, [0, -0.7, 0.05, 0.5, back, 0.6, 0.3, -0.35, 0.6, 0.1])
  b.headPitch = key(t, [0, -0.3, 0.05, 0.55, back, 0.65, 0.32, -0.45, 0.6, 0.2]); b.roll = side * 0.35 * arc(t, back, 0.7)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i]
    // both soles on it, the knees at the chin, then the legs fly apart
    l.x = o * lerp(0.1, 0.24, loose); l.y = lerp(0.2 + 0.05 * i, 0.2 + 0.1 * sin(t * 13 + i * 2), loose); l.z = lerp(wall + 0.02, -0.5 * l0, loose)
    l.pitch = lerp(-1.25, -0.7, loose); l.splay = lerp(0.45, 0.2, loose); l.yaw = -o * 0.2; l.toe = 0
    r.swing = key(t, [0, 0.2, 0.05, 1.7, back, 1.5, 0.28, 0.9]); r.out = key(t, [0, 0.8, 0.06, 0.45, 0.28, 1.35]); r.elbow = key(t, [0, 0.4, 0.06, 0.2, 0.28, 0.25]); r.curl = 0.05; r.shrug = 0.5; r.hold = 0
  }
  if (t > 0.52) sits(p, t, c, 0.52)
  hurts(p, t, 0.62)
  sways(b, t, 0.7)
}

// ── stopped in the air ──────────────────────────────────────────────
export function drop(p, { age: t, J, hit: { wall, high, top, side } }) {
  const b = p.body, up = J.hips[1], leg = J.thigh + J.shin, l0 = long(J), hang = 0.13, floor = lands('drop', { high }), over = floor + 0.14
  const fall = clamp((t - hang) / (floor - hang))
  b.y = key(t, [0, high, 0.05, high + 0.03, hang, high + 0.05]) * (1 - fall * fall)
  b.z = key(t, [0, 0, 0.04, -0.03, hang, 0.2, over, 0.2, over + 0.25, 0.14])
  const sat = ease((t - floor + 0.13) / 0.14)
  b.hy = lerp(key(t, [0, -0.05, 0.04, 0.02, hang, 0.02]), 0.05 - up + 0.1 * arc(t, floor, over), sat)
  b.hipPitch = key(t, [0, 0.35, 0.04, 0.7, hang, 0.1, floor, -0.25, over, -0.6, over + 0.2, -1.55]); b.pitch = key(t, [0, 0.4, 0.04, 0.95, hang, -0.05, floor, 0.35, over, -0.5, over + 0.18, -1.5])
  b.headPitch = key(t, [0, 0.2, 0.04, 0.45, hang, -0.1, floor + 0.03, 0.75, over, -0.2, over + 0.16, -0.95, over + 0.21, -1.6, over + 0.4, -1.4])
  b.headYaw = -0.3 * side * ease((t - over - 0.3) / 0.3)
  const ends = min(top + 0.05, leg * 0.88), z1 = ends > top ? wall - 0.14 : wall + 0.09 // heels on it, or against it
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i], g = t - 0.03 * i
    l.x = o * key(t, [0, 0.07, hang, 0.24, floor, 0.17, over + 0.3, 0.12])
    l.y = key(g, [0, 0.1, 0.04, 0.22, hang, 0.1, floor, 0.16, over, 0.42, over + 0.17, leg + 0.24, over + 0.34, ends])
    l.z = key(g, [0, wall + 0.12, 0.04, 0.12, hang, 0.0, floor, -0.36 * l0, over, -0.45 * l0, over + 0.17, -0.02, over + 0.34, z1 - 0.14])
    l.pitch = key(g, [0, 0.1, 0.04, 1, hang, 0.35, floor, -0.5, over + 0.17, -1.4, over + 0.36, -1.15]); l.yaw = -o * 0.25; l.splay = key(t, [0, 0, hang, 0.5, floor, 0.2]); l.toe = 0
    r.swing = key(t, [0, 0.6, 0.04, 1.6, hang, 1.5, floor, 1.9, over, 0.5, over + 0.2, 0.7]); r.out = key(t, [0, 0.6, hang, 1.25, floor, 1.1, over + 0.2, 1.3]); r.elbow = key(t, [0, 0.5, hang, 0.25, floor, 0.4, over + 0.3, 0.6]); r.curl = 0.05; r.shrug = 0.5; r.bend = 0
  }
  hurts(p, t, over + 0.28)
  frightenedThen(p.face, t, floor)
  sways(b, t, over + 0.3, 0.8)
}

// ── into the side of something ──────────────────────────────────────
export function side(p, { age: t, J, hit: { side: s } }) {
  const b = p.body, up = J.hips[1], leg = J.thigh + J.shin, down = lands('side'), slid = 1 - exp(-max(0, t - down) * 7)
  const f = s > 0 ? 1 : 0 // the arm and the leg that have hit it; the others come to lie below
  b.x = -s * (0.02 + 0.68 * clamp((t - 0.045) / (down - 0.045)) + 0.28 * slid)
  b.hy = key(t, [0, -0.05, 0.04, -0.02, 0.15, 0.13, down, 0.02 - up, down + 0.08, 0.12 - up, down + 0.17, 0.02 - up])
  b.hipRoll = s * key(t, [0, -0.12, 0.04, -0.05, 0.2, 0.75, down, 1.4, 0.6, 1.3]); b.roll = s * key(t, [0, -0.22, 0.04, -0.3, 0.12, 0.35, down, 1.3, down + 0.08, 1.45, 0.62, 1.15, 0.9, 0.72])
  b.headRoll = s * key(t, [0, -0.2, 0.03, -0.6, 0.12, 0.1, 0.24, 0.75, down + 0.07, 1.6, 0.6, 1, 0.95, 0.35])
  b.hipPitch = key(t, [0, 0.1, 0.2, 0.15, 0.6, 0.3]); b.pitch = key(t, [0, 0.12, 0.2, 0.05, 0.6, 0.15]); b.headPitch = key(t, [0, 0.1, 0.5, 0.2, 0.9, 0.05])
  b.yaw = -s * 0.25 * arc(t, 0, 0.3)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i], far = i === f
    // the feet stay behind and are swept off the ground
    l.x = far ? s * key(t, [0, 0.12, 0.05, 0.16, 0.2, 0.5, down, 0.55, 0.45, 0.62, 0.66, 0.42]) : s * key(t, [0, -0.06, 0.05, -0.02, 0.2, 0.36, down, 0.45, 0.5, 0.5])
    l.y = far ? key(t, [0, 0.05, 0.05, 0.12, 0.2, 0.42, down, 0.55, 0.46, 0.62, 0.7, 0.16]) : key(t, [0, 0.0, 0.05, 0.03, 0.2, 0.26, down, 0.2, 0.5, 0.05])
    l.z = far ? key(t, [0, -0.12, 0.2, -0.1, 0.7, -0.3]) : key(t, [0, 0.14, 0.2, 0.06, 0.7, 0.02])
    l.x = max(-leg, min(leg, l.x)); l.pitch = key(t, [0, 0.2, 0.2, 0.5, 0.7, 0.3]); l.yaw = -o * 0.2 - s * 0.5 * ease((t - 0.1) / 0.2); l.splay = far ? 0.3 : 0; l.toe = 0
    if (far) { // pressed against it, then thrown up
      r.swing = key(t, [0, 0.4, 0.04, 0.7, 0.2, 1.2, down, 1.6, 0.7, 0.5]); r.out = key(t, [0, 0.15, 0.04, 0.1, 0.16, 1.3, down, 1.6, 0.7, 0.4]); r.elbow = key(t, [0, 1.7, 0.04, 2, 0.2, 0.5, 0.7, 1.2])
    } else {
      r.swing = key(t, [0, 0.3, 0.2, 0.5]); r.out = key(t, [0, 0.5, 0.14, 1.4, down, 1.2]); r.elbow = key(t, [0, 0.8, 0.2, 0.4])
      const plant = ease((t - down + 0.06) / 0.07), prop = ease((t - 0.62) / 0.25)
      if (plant > 0) hold(r, -s * lerp(0.62, 0.42, prop), 0.05, -0.16, plant)
    }
    r.curl = 0.1; r.shrug = 0.4
  }
  hurts(p, t, 0.55)
  sways(b, t, 0.6)
}

// ── hurt, but still running ─────────────────────────────────────────
export function stub(p, c) {
  const { age: t, J, hit: { side } } = c, b = p.body, f = side > 0 ? 1 : 0, o = side, l0 = long(J), on = ease(t / 0.05), out = ease((t - 0.7) / 0.2), k = on * (1 - out)
  run(p, { ...c, speed: c.speed * 0.8 })
  const T = 0.25, h = (t / T) % 1, u = clamp((h - 0.28) / 0.72), air = sin(u * PI) // hops on the other foot
  const hop = p.leg[1 - f], sore = p.leg[f], hy = 0.17 * air
  b.hy = lerp(b.hy, hy - 0.06 - 0.05 * (1 - air), k)
  b.pitch = lerp(b.pitch, key(t, [0, 0.75, 0.1, 0.85, 0.25, 0.42]), k); b.hipPitch = lerp(b.hipPitch, 0.25, k); b.roll = lerp(b.roll, -o * 0.2, k); b.hipRoll = lerp(b.hipRoll, o * 0.12, k)
  b.headPitch = lerp(b.headPitch, key(t, [0, 0.1, 0.12, -0.1, 0.35, 0.3]), k); b.headRoll = o * 0.18 * k * sin(t * 25); b.hipYaw *= 1 - k; b.yaw *= 1 - k
  const to = (l, x, y, z, pitch, splay) => { l.x = lerp(l.x, x, k); l.y = lerp(l.y, y, k); l.z = lerp(l.z, z, k); l.pitch = lerp(l.pitch, pitch, k); l.toe *= 1 - k; l.splay = lerp(l.splay, splay, k) }
  to(hop, -o * 0.02, max(0, hy - 0.02), (h < 0.28 ? lerp(-0.16, 0.13, h / 0.28) : lerp(0.13, -0.16, ease(u))) * l0, 0.3 * air, 0)
  const y = J.hips[1] + b.hy - 0.12 // the sore one is held in both hands
  const first = 1 - ease((t - 0.03) / 0.1)
  to(sore, o * 0.05, lerp(y - 0.02, 0.05, first), lerp(-0.27, -0.36, first), lerp(-0.25, -0.1, first), 0.35)
  for (let i = 0; i < 2; i++) { const r = p.arm[i], g = k * ease((t - 0.08) / 0.1) * (1 - ease((t - 0.6) / 0.15)); r.out = lerp(r.out, 0.7, k); r.swing = lerp(r.swing, 1.1, k); r.elbow = lerp(r.elbow, 0.7, k); r.curl = lerp(r.curl, 0.6, k); hold(r, o * 0.05 + (i ? 0.075 : -0.075), y + 0.03, -0.29, g) }
  hurts(p, min(t, 0.1), 0.2)
  Object.assign(p.face, { squeeze: k, teeth: k, lid: 1 - k, frown: 0.5 * k - 0.4 * out, smile: -0.35, open: 0.1, lift: -0.3 * k })
}
export function smack(p, c) {
  const { age: t, J } = c, b = p.body, k = 1 - ease((t - 0.62) / 0.26)
  run(p, { ...c, speed: c.speed * 0.75 })
  const whip = key(t, [0, 0.5, 0.05, 1, 0.16, 0.8, 0.34, 0]), rub = ease((t - 0.26) / 0.12) * (1 - ease((t - 0.62) / 0.2))
  b.pitch = lerp(b.pitch, lerp(0.12, -0.72, whip), k); b.hipPitch = lerp(b.hipPitch, lerp(0.05, -0.42, whip), k); b.hy -= 0.07 * whip; b.hz = -0.12 * whip
  b.headPitch = lerp(b.headPitch, lerp(0.35, -0.95, whip), k); b.headYaw = 0.4 * rub * sin(t * 24); b.roll += 0.12 * sin(t * 12) * k
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i]
    l.z -= 0.2 * whip; l.y += 0.05 * whip * (i ? 1 : 0.4); l.x += o * 0.04 * k
    r.swing = lerp(r.swing, lerp(1.2, 1.9 + 0.3 * o, whip), k); r.out = lerp(r.out, lerp(0.8, 1.2, whip), k); r.elbow = lerp(r.elbow, lerp(1.6, 0.35, whip), k); r.curl = lerp(r.curl, 0.05, k)
    hold(r, o * 0.075, J.skull[1] + b.hy - 0.03 + 0.02 * sin(t * 24), -J.big * 0.24 + b.hz - 0.05, rub)
  }
  const hurt = k * (1 - 0 * rub)
  Object.assign(p.face, { squeeze: hurt, teeth: hurt * (1 - rub), lid: 1 - hurt, frown: 0.5 * hurt, smile: -0.3, open: 0.12, lift: -0.3 * hurt })
}

// ── down ────────────────────────────────────────────────────────────
function rows(p, t, J, k = 1) {
  const b = p.body, l0 = long(J)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, a = t * 21 + i * PI, l = p.leg[i], r = p.arm[i]
    l.x = o * 0.1; l.z = lerp(l.z, (0.24 * cos(a) - 0.05) * l0, k); l.y = lerp(l.y, 0.19 + 0.15 * sin(a), k); l.pitch = lerp(l.pitch, 0.5 + 0.4 * cos(a), k); l.toe = 0; l.splay = 0.15
    r.swing = lerp(r.swing, 1.5 - 1.25 * sin(a * 0.9), k); r.out = lerp(r.out, 0.85 + 0.35 * cos(a * 0.9), k); r.elbow = lerp(r.elbow, 0.4, k); r.curl = 0.05; r.shrug = 0.6 * k; r.twist = 0; r.bend = 0
  }
  b.hx = 0.03 * sin(t * 24) * k
}
export function plunge(p, { age: t, J, calm, hit: { side } }) {
  const b = p.body, turn = calm ? 0 : ease((t - 0.3) / 0.22)
  rows(p, calm ? 0.2 : t, J)
  b.hy = 0.02; b.spin = side * 2.75 * turn
  b.pitch = key(t, [0, 0.35, 0.12, 0.42, 0.3, 0.05, 0.6, -0.42]); b.hipPitch = b.pitch * 0.5; b.roll = 0.12 * sin(t * 10)
  b.headPitch = key(t, [0, 0.4, 0.1, 0.85, 0.26, 0.8, 0.46, -0.75]) // down, then up to us
  for (const r of p.arm) { r.swing = lerp(r.swing, 2.75, turn * 0.75); r.out = lerp(r.out, 0.5, turn * 0.6) }
  frightened(p.face, 1, t)
  p.face.gy = key(t, [0, -0.4, 0.26, -0.7, 0.44, 0.5])
}
const braked = newPose(), left = newPose()
export function brink(p, c) {
  const { age: t, J, calm, hit: { edge, hang, side } } = c, b = p.body, l0 = long(J), out = t - edge
  if (out > 0 && out < 0.12) {
    clear(braked)
    brink(braked, { ...c, age: edge })
    over(p, c, out)
    differ(left, braked, p)
    blend(p, p, left, 1 - ease(out / 0.12))
  } else if (out > 0) over(p, c, out)
  else { // heels in, leaning back, the arms go round
    const k = ease(t / 0.07), shake = calm ? 0 : 0.012 * sin(t * 90)
    b.hy = -0.13 * k + shake; b.hz = 0.1 * k; b.hipPitch = -0.3 * k; b.pitch = -0.55 * k; b.headPitch = lerp(0, 0.3, k)
    for (let i = 0; i < 2; i++) {
      const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i], a = (calm ? 0 : -t * 26) + i * PI
      l.x = o * 0.12; l.y = 0.02 + shake; l.z = (-0.36 + 0.12 * i) * l0; l.pitch = -0.42 * k; l.yaw = -o * 0.15; l.toe = -0.2
      r.swing = 1.6 + 1.5 * sin(a); r.out = 0.75 + 0.35 * cos(a); r.elbow = 0.3; r.curl = 0.05; r.shrug = 0.5
    }
    Object.assign(p.face, { lid: 1.25, lift: 0.9, frown: -0.6, teeth: 1, smile: -0.4, open: 0.2, gy: -0.4 })
  }
}
function over(p, c, out) {
  const { age: t, J, calm, hit: { hang, side } } = c, b = p.body
  if (out < hang) { // the feet run on over nothing; a look down, a look at us
    rows(p, calm ? 0.2 : t * 0.8, J)
    const see = ease((out - hang * 0.45) / 0.08)
    b.hy = 0.02 * sin(out * 20); b.pitch = 0.08; b.hipPitch = 0.05
    b.headPitch = lerp(0.95, 0.05, see); b.headYaw = side * 1.25 * see; b.yaw = side * 0.45 * see
    for (const r of p.arm) { r.swing = lerp(r.swing, 0.5, 0.75); r.out = lerp(r.out, 1.15, 0.8) }
    frightened(p.face, 0.35 + 0.5 * see, t)
    p.face.gy = lerp(-0.8, 0.1, see)
    return
  }
  const fell = out - hang
  plunge(p, { ...c, age: fell + 0.12 })
  if (fell > 0.15) return
  clear(braked)
  over(braked, c, hang - 1e-6)
  differ(left, braked, p)
  blend(p, p, left, 1 - ease(fell / 0.15))
}

/** With reduced motion: sinks down and sits, or steps back from what is in the way. */
export function calmly(p, c) {
  const t = c.age * 0.45 + (c.kind === 'plow' ? 0.3 : 0) // from a slide they are down already
  sits(p, t, c, -0.02)
  for (const l of p.leg) l.y = min(l.y, 0.03)
  hurts(p, c.age < 0.35 ? 0 : 0.2 + (c.age - 0.35) * 0.6, 0.2)
  if (c.age > 0.35) Object.assign(p.face, { gx: 0.2, gy: -0.1 })
  p.body.headPitch = 0.3; p.body.headRoll = 0.14
}
/** Sees it coming: over whatever the body does, `k` 0..1. */
export function scared(p, k) {
  const f = p.face, b = p.body
  f.lid = lerp(f.lid, 1.35, k); f.lift = lerp(f.lift, 1, k); f.frown = lerp(f.frown, -0.7, k); f.howl = 0.85 * k; f.open = lerp(f.open, 0, k); f.smile = lerp(f.smile, -0.3, k)
  b.headPitch = lerp(b.headPitch, -0.08, k * 0.7); b.pitch -= 0.12 * k
  for (const r of p.arm) { r.swing = lerp(r.swing, 1.35, k * 0.55); r.out = lerp(r.out, 0.6, k * 0.5); r.curl = lerp(r.curl, 0, k); r.shrug += 0.4 * k }
}

/** Skids to a stop, turns round to what comes from behind, hands up. */
export function caught(p, c) {
  const { age: t, calm, hit: { side } } = c, b = p.body, l0 = long(c.J)
  const small = ease((t - 0.62) / 0.4), shiver = small * 0.007 * sin(t * 46)
  b.spin = calm ? 0 : -side * key(t, [0, 0, 0.12, 0.08, 0.46, 2.75])
  b.z = key(t, [0, 0, 0.45, -0.2, 1.6, -0.42])
  b.hy = key(t, [0, -0.06, 0.18, -0.16, 0.5, -0.05, 0.62, -0.03, 1.1, -0.24])
  b.hipPitch = key(t, [0, 0, 0.18, -0.26, 0.55, 0.1, 1.1, -0.1])
  b.pitch = key(t, [0, 0.1, 0.18, -0.36, 0.55, -0.22, 0.75, -0.3, 1.2, 0.05])
  b.headPitch = key(t, [0, 0, 0.3, 0, 0.7, -0.25, 1.2, -0.22])
  b.headYaw = (calm ? -side * 1.2 : -side * key(t, [0, 0, 0.13, 0.9, 0.46, 0.1])) + shiver * 3
  b.hx = shiver
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i]
    const step = max(0, sin(clamp((t - 0.12 - i * 0.16) / 0.24) * PI))
    l.x = o * lerp(0.12, 0.07, small); l.y = 0.07 * step; l.z = ((i ? -0.24 : 0.02) * lerp(1, 0.6, small) - 0.04) * l0
    l.pitch = i ? 0 : 0.35 * small; l.toe = l.pitch; l.yaw = -o * lerp(0.18, -0.25, small); l.splay = small * -0.35
    r.swing = key(t, [0, -0.3, 0.18, 0.9, 0.5, 1.5 - 0.12 * i, 1.1, 1.15 - 0.1 * i])
    r.out = key(t, [0, 0.3, 0.18, 1.2, 0.5, 0.95, 1.1, 0.5])
    r.elbow = key(t, [0, 1.2, 0.18, 0.5, 0.5, 1.2, 1.1, 1.85])
    r.twist = -0.25; r.curl = 0.02 + 0.3 * small; r.bend = -0.45; r.shrug = 0.4 + 0.6 * small
  }
  frightened(p.face, 1 - small, t)
  p.face.teeth = small * (0.8 + 0.2 * sin(t * 40)) // they chatter
  p.face.gy = 0.25
}
