// What the characters do besides running: sitting, falling, the eight reactions,
// and what they do when they win. Each fills a pose of the runners' rig (rig.js
// there) for one moment, from the seconds since it began; avatar.js blends.
//
// Hands go to spots in the figure's own space: front is -z, the right hand is [1].
// `extra` is what the rig doesn't know: flip (a whole turn forwards or backwards,
// about the hips) and up (off the ground).
import { clamp, ease, idle, key, lerp } from '../../arcade/runner/moves'

const { cos, sin, PI, min, max, abs } = Math
const TAU = PI * 2
const hold = (r, x, y, z, more) => Object.assign(r, { hold: 1, hx: x, hy: y, hz: z }, more)
const face = (p, more) => Object.assign(p.face, more)
const body = (p, more) => Object.assign(p.body, more)
const side = (i) => (i ? 1 : -1)
const each = (fn) => { fn(0, -1); fn(1, 1) }

// ── reactions: a moment each, over whatever they do ─────────────────
// [seconds, (pose, t, joints)]; the legs stay where the pose below has them.
export const REACTS = {
  wave: [2.2, (p, t, J) => {
    const s = sin(t * 10)
    hold(p.arm[1], 0.31 + 0.055 * s, J.sh[1][1] + 0.27 - 0.012 * s * s, -0.12, { out: 1.35, curl: 0.02, bend: -0.25 * s, shrug: 0.5 })
    p.body.headRoll -= 0.1
    p.body.roll += 0.05
    face(p, { smile: 0.9, open: 0.35, lift: 0.5 })
  }],
  laugh: [2.4, (p, t, J) => {
    const shake = sin(t * 21) * (1 - ease((t - 1.8) / 0.6))
    p.body.pitch += -0.12 + 0.05 * shake
    p.body.headPitch += -0.26 + 0.05 * shake
    p.body.hy += 0.008 * shake
    hold(p.arm[0], -0.05, J.belly[1] + 0.03, -J.round - 0.07, { out: 0.7, curl: 0.3, bend: 0.4 })
    p.arm[1].shrug = 0.5 + 0.4 * shake
    face(p, { smile: 1, open: 0.8 + 0.2 * shake, lid: 0.22, lift: 0.7 })
  }],
  wow: [2, (p, t, J) => {
    const k = ease(t / 0.22)
    each((i, o) => hold(p.arm[i], o * 0.17, J.jaw[1] - 0.03, -0.2, { out: 0.9, curl: 0.12, bend: 0.2, shrug: 0.6 }))
    p.body.pitch -= 0.1 * k
    p.body.headPitch -= 0.06 * k
    face(p, { lid: 1.22, lift: 1, open: 0.95, smile: -0.1, frown: -0.5 })
  }],
  heart: [2.2, (p, t, J) => {
    const beat = 0.012 * max(0, sin(t * 9))
    each((i, o) => hold(p.arm[i], o * (0.035 + beat), J.chest[1] + 0.03, -J.round - 0.13 - beat, { out: 0.85, curl: 0.55, bend: 0.75, wrist: 0.4, shrug: 0.4 }))
    p.body.headRoll += 0.16 * sin(t * 2.6)
    face(p, { smile: 1, lid: 0.72, lift: 0.6, open: 0.15 })
  }],
  clap: [2.2, (p, t, J) => {
    const k = 0.5 + 0.5 * cos(t * 17)
    each((i, o) => hold(p.arm[i], o * (0.02 + 0.09 * k), J.chest[1] + 0.05 + (i ? 0.02 : -0.02), -J.round - 0.17, { out: 0.65, curl: 0.04, bend: 0.2 }))
    p.body.headPitch += 0.04 * k
    face(p, { smile: 0.95, open: 0.4, lift: 0.5 })
  }],
  cry: [2.4, (p, t, J) => {
    const sob = sin(t * 13) * 0.5 + 0.5
    each((i, o) => hold(p.arm[i], o * 0.075, J.eye[0][1] - 0.02, -0.255, { out: 1.05, curl: 0.95, bend: 0.4, wrist: 0.5 * o * sin(t * 8), shrug: 0.4 + 0.4 * sob }))
    p.body.headPitch += 0.24
    p.body.pitch += 0.1
    face(p, { smile: -0.9, open: 0.3 * sob, lid: 0.2, frown: -0.8 })
  }],
  fire: [2.1, (p, t, J) => { // a fist pulled down: yes!
    const pull = key(t % 1.05, [0, 0, 0.2, 0, 0.36, 1, 0.75, 1, 1.05, 0])
    hold(p.arm[1], lerp(0.24, 0.2, pull), lerp(J.sh[1][1] + 0.2, J.chest[1] + 0.0, pull), lerp(-0.12, -0.22, pull), { out: 0.8, curl: 1, bend: 0.2, shrug: 0.6 * (1 - pull) })
    p.body.pitch += 0.1 * pull
    p.body.hy -= 0.03 * pull
    face(p, { smile: 0.7, open: 0.45 * pull, frown: 0.55, lid: 0.85 })
  }],
  think: [2.6, (p, t, J) => {
    hold(p.arm[1], 0.045, J.jaw[1] - 0.075, -0.225, { out: 0.55, curl: 0.72, bend: 0.3 })
    hold(p.arm[0], 0.08, J.chest[1] - 0.05, -J.round - 0.08, { out: 0.6, curl: 0.4 })
    p.body.headRoll -= 0.12
    p.body.headYaw += 0.2
    face(p, { gx: 0.55, gy: 0.65, lift: 0.6, smile: -0.05, frown: 0.2, lid: 0.95 })
  }],
}

// ── winning ─────────────────────────────────────────────────────────
export function cheer(p, { age, J, st }) {
  idle(p, { age, J, st })
  const T = 0.86, n = Math.floor(age / T), t = (age % T) / T, h = 0.24 * max(0, sin(clamp((t - 0.24) / 0.58) * PI)), b = p.body
  b.hy = h + key(t, [0, -0.1, 0.18, -0.14, 0.32, 0, 0.8, 0, 0.92, -0.11, 1, -0.1])
  b.pitch = key(t, [0, 0.16, 0.18, 0.26, 0.4, -0.12, 0.8, 0, 1, 0.16])
  b.hipPitch = b.pitch * 0.5
  b.headPitch = -0.12
  b.spin = st.jump === 'split' ? TAU * (ease((t - 0.2) / 0.6) + n) : 0
  const fold = sin(clamp((t - 0.3) / 0.45) * PI)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i], lead = (n + i) % 2
    l.y = h + (lead ? 0.17 : 0.05) * max(0, fold); l.z = -0.07 + (lead ? 0.12 : 0) * max(0, fold); l.pitch = 1.1 * max(0, fold); l.toe = 0
    r.swing = key(t, [0, 0.9, 0.18, 0.2, 0.4, 2.75, 0.8, 2.4, 1, 0.9])
    r.out = 0.4; r.elbow = key(t, [0, 1.6, 0.18, 1.3, 0.4, 0.35, 0.8, 0.8, 1, 1.6]); r.curl = 1; r.shrug = 0.6; r.twist = 0
  }
  Object.assign(p.face, { smile: 1, open: 0.65, lift: 0.7, lid: 0.95 })
}

export const WIN = {
  hop: cheer,

  bow(p, { age: t, J }) {
    const u = t % 4.4, k = ease((u - 0.35) / 0.6) * (1 - ease((u - 1.9) / 0.7)), wide = ease(u / 0.4) * (1 - ease((u - 2.4) / 0.6)), after = ease((u - 2.7) / 0.3) * (1 - ease((u - 3.9) / 0.4))
    body(p, { hipPitch: 0.45 * k, pitch: 0.95 * k - 0.06 * after, headPitch: 0.9 * k - 0.1 * after, hz: 0.1 * k, hy: -0.016 - 0.03 * k })
    p.leg[1].z += 0.16 * wide; p.leg[1].pitch = 0.6 * wide; p.leg[1].toe = 0.6 * wide
    hold(p.arm[1], lerp(0.2, 0.0, k), J.chest[1] + 0.03 - 0.2 * k, -0.22 - 0.2 * k, { hold: wide, out: 0.6, curl: 0.25 })
    p.arm[0].swing = lerp(p.arm[0].swing, 0.2, wide); p.arm[0].out = lerp(p.arm[0].out, 1.35, wide); p.arm[0].elbow = lerp(p.arm[0].elbow, 0.25, wide); p.arm[0].curl = 0.15
    if (after > 0) hold(p.arm[0], -0.33 - 0.05 * sin(t * 10), J.sh[0][1] + 0.27, -0.1, { hold: after, out: 1.35, curl: 0.02 })
    face(p, { smile: 0.9, lid: 1 - 0.8 * k, open: 0.3 * after, lift: 0.5 * after })
  },

  dance(p, { age: t }) {
    const w = t * 7.4, s = sin(w), c = cos(w), half = sin(w / 2), bar = Math.floor(t / 3.4) % 2
    body(p, { hx: 0.075 * s, hy: -0.055 + 0.03 * cos(2 * w), hipRoll: -0.16 * s, hipYaw: 0.25 * c, roll: 0.13 * s, yaw: -0.26 * c, headRoll: 0.14 * s, headPitch: 0.05 * cos(2 * w), headYaw: 0.16 * c })
    each((i, o) => {
      const r = p.arm[i], l = p.leg[i], up = max(0, -s * o)
      l.x = o * 0.13; l.y = 0.05 * up ** 2; l.pitch = 0.55 * up; l.toe = l.pitch; l.splay = 0.12 + 0.25 * up
      if (bar) { // the hands roll in front
        const a = w * 1.5 + (i ? PI : 0)
        hold(r, 0.02 * o + 0.03 * cos(a), 0.86 + 0.075 * sin(a), -0.32 + 0.07 * cos(a), { out: 0.9, curl: 0.9, bend: 0.2 })
      } else { r.swing = 2.35 + 0.35 * half * o; r.out = 0.55 + 0.25 * s * o; r.elbow = 0.75 - 0.35 * s * o; r.curl = 0.15; r.bend = 0.4 * s * o; r.shrug = 0.5 }
    })
    face(p, { smile: 1, lid: 0.82, open: 0.35, lift: 0.5 })
  },

  strong(p, { age: t, J }) {
    const T = 2.1, n = Math.floor(t / T) % 3, u = (t % T) / T, k = ease(u / 0.2) * (1 - ease((u - 0.84) / 0.16)), pump = 0.02 * sin(t * 12) * k
    body(p, { hy: -0.03 - 0.05 * k, pitch: -0.05 * k })
    each((i, o) => { p.leg[i].x = o * (0.12 + 0.07 * k); p.leg[i].yaw = -o * 0.45 })
    if (n < 2) { // one side, then the other: an arm up, the fist of the other at the hip
      const i = n, o = side(i)
      hold(p.arm[i], o * 0.27, J.sh[i][1] + 0.16 + pump, -0.05, { hold: k, out: 1.7, curl: 1, bend: 0.7, wrist: 0.2, shrug: 0.4 })
      hold(p.arm[1 - i], -o * (J.round + 0.035), J.hips[1] + 0.05, -0.05, { hold: k, out: 1.1, swing: -0.3, twist: 0.9, curl: 1 })
      Object.assign(p.body, { headYaw: -o * 0.45 * k, roll: o * 0.1 * k, yaw: -o * 0.18 * k, hipYaw: -o * 0.1 * k })
      face(p, { smile: 0.8, frown: 0.35 * k, lift: 0.3, gx: o * 0.5 * k })
    } else {
      each((i, o) => hold(p.arm[i], o * 0.29, J.sh[i][1] + 0.17 + pump, -0.04, { hold: k, out: 1.7, curl: 1, bend: 0.7, shrug: 0.5 }))
      p.body.headPitch = -0.12 * k
      face(p, { smile: 1, open: 0.7 * k, lid: 0.8, frown: 0.3 * k })
    }
  },

  // a guitar of air
  guitar(p, { age: t, J }) {
    const w = t * 8.4, strum = sin(w), solo = Math.floor(t / 2.6) % 2, slide = solo ? 0.5 + 0.5 * sin(t * 4.6) : 0.15
    body(p, { hy: -0.07 + 0.018 * cos(w), hipPitch: -0.14, pitch: solo ? -0.34 : -0.08 + 0.05 * strum, headPitch: solo ? -0.36 : 0.08 + 0.2 * strum, yaw: 0.22, roll: -0.08, hipYaw: 0.1, headYaw: -0.1, hx: 0.02 * sin(w / 2) })
    each((i, o) => { const l = p.leg[i]; l.x = o * 0.17; l.yaw = -o * 0.4; l.splay = 0.2; if (i) { l.pitch = 0.4 * max(0, sin(w)); l.toe = l.pitch } })
    hold(p.arm[1], 0.12, J.hips[1] + 0.09 + 0.055 * strum, -J.round - 0.11, { out: 0.85, curl: 0.7, bend: 0.4 })
    hold(p.arm[0], -0.32 + 0.1 * slide, J.chest[1] + 0.02 - 0.05 * slide, -0.27, { out: 0.9, curl: 0.45 + 0.3 * sin(t * 15), bend: -0.3, wrist: -0.5 })
    face(p, solo ? { smile: 0.5, open: 0.7, lid: 0.12, frown: 0.5 } : { smile: 0.9, open: 0.25, lid: 0.7, lift: 0.4 })
  },

  // a somersault backwards, then both arms up
  flip(p, { age: t, J }, extra) {
    const T = 2.6, u = t % T, air = clamp((u - 0.42) / 0.62), k = sin(air * PI), done = ease((u - 1.12) / 0.2) * (1 - ease((u - 2.25) / 0.35))
    extra.flip = ease(air) * TAU
    extra.up = 0.62 * 4 * air * (1 - air)
    const crouch = key(u, [0, 0, 0.3, 1, 0.42, 0, 1.02, 0, 1.12, 0.8, 1.4, 0])
    body(p, { hy: -0.02 - 0.2 * crouch, pitch: 0.5 * crouch + 0.35 * k, hipPitch: 0.3 * crouch, headPitch: -0.1 + 0.4 * k })
    const tuck = ease(k * 1.5)
    each((i, o) => {
      const l = p.leg[i], r = p.arm[i]
      l.x = o * 0.11; l.y = 0.3 * tuck; l.z = -J.ball - 0.12 * tuck; l.pitch = 0.5 * tuck
      r.swing = key(u, [0, 0.1, 0.3, -0.9, 0.46, 2.6, 0.62, 1, 1, 0.8, 1.2, 2.7, 2.25, 2.7, 2.6, 0.1])
      r.out = lerp(0.2, 0.5, done); r.elbow = lerp(0.5 + 0.9 * tuck, 0.15, done); r.curl = lerp(0.8, 0.1, done)
    })
    face(p, { smile: lerp(0.3, 1, done), open: lerp(0.2, 0.7, done), lift: 0.6 })
  },
}

// ── the rest ────────────────────────────────────────────────────────
/** On a stool: `seat` is its height. The hands lie on a table, if there is one. */
export function sit(p, c, { seat = 0.46, table = 0 }) {
  const { age, J } = c, b = p.body, breath = sin(age * 1.7), long = J.thigh * 0.96
  idle(p, c)
  b.hy = seat + 0.1 - J.hips[1] + 0.002 * breath
  b.hx = 0
  b.hipRoll = 0
  b.pitch = 0.07 + 0.012 * breath
  b.hipPitch = 0.05
  // Short legs don't reach the floor from a high stool: they hang.
  const drop = max(0, seat + 0.06 - J.shin - J.ankle)
  each((i, o) => {
    const l = p.leg[i], r = p.arm[i], swing = drop > 0.03 ? 0.03 * sin(age * 1.9 + i * 2.4) : 0
    Object.assign(l, { x: o * (J.hipW + 0.035), y: drop, z: -long - J.ball * 0.6 + swing + 0.03 * i, yaw: -o * 0.16, pitch: drop > 0.03 ? 0.18 : 0, splay: 0.12, toe: 0 })
    if (table) hold(r, o * 0.15, table + 0.045, -0.36 - 0.02 * i, { out: 0.55, curl: 0.35, bend: 0.15 })
    else hold(r, o * (J.hipW + 0.03), seat + 0.19, -long * 0.62, { out: 0.5, curl: 0.25 })
  })
  face(p, { smile: 0.42, lid: 1.06, lift: 0.22 }) // awake, and glad that somebody comes
}

/** Nothing under the feet any more: `t` goes from 0 to 1 while they notice. */
export function fall(p, { age, J }) {
  const w = age * 15, k = ease(age / 0.18), long = (J.thigh + J.shin) / 0.56
  body(p, { hy: 0.02, pitch: 0.16 * k, headPitch: -0.3 * k, roll: 0.12 * sin(w * 0.4), hipRoll: 0.1 * sin(w * 0.4 + 1) })
  each((i, o) => {
    const l = p.leg[i], r = p.arm[i], s = w + i * PI
    l.x = o * 0.12; l.y = (0.16 + 0.12 * sin(s)) * k * long; l.z = (-0.06 + 0.2 * cos(s)) * k * long - 0.05; l.pitch = 0.5 + 0.4 * sin(s); l.splay = 0.25
    r.swing = lerp(0.3, 2.5 + 0.6 * sin(s), k); r.out = 0.75 + 0.35 * cos(s); r.elbow = 0.55; r.curl = 0.02; r.shrug = 0.7
  })
  face(p, { lid: 1.22, lift: 1, open: 0.9, smile: -0.4, frown: -0.6 })
}

/** It went to somebody else: the head goes down, then a shrug and half a smile. */
export function sad(p, c) {
  idle(p, c)
  const t = c.age % 6.5, down = ease(t / 0.7) * (1 - ease((t - 3) / 0.7)), shrug = ease((t - 3.5) / 0.25) * (1 - ease((t - 4.5) / 0.4))
  p.body.pitch += 0.2 * down
  p.body.headPitch += 0.42 * down
  p.body.headYaw += 0.14 * sin(t * 3) * down
  p.body.hy -= 0.02 * down
  each((i, o) => {
    const r = p.arm[i]
    r.swing += 0.16 * down; r.curl = lerp(r.curl, 0.1, shrug); r.shrug += shrug
    r.out = lerp(r.out, 0.42, shrug); r.elbow = lerp(r.elbow, 1.45, shrug); r.twist = lerp(r.twist, -0.75, shrug); r.bend = lerp(r.bend, -0.3 * abs(o), shrug)
  })
  p.body.headRoll += 0.14 * shrug
  face(p, { smile: lerp(-0.35, 0.45, max(shrug, ease((t - 3.4) / 0.4))), lid: 1 - 0.45 * down, frown: -0.6 * down, lift: 0.5 * shrug })
}

/** Pride without noise: hands at the hips. For the second and third on the podium. */
export function proud(p, c) {
  idle(p, c)
  const { J } = c
  each((i, o) => hold(p.arm[i], o * (J.round + 0.035), J.hips[1] + 0.045, -0.03, { out: 1.15, swing: -0.35, twist: 0.9, curl: 0.95, bend: 0.4 }))
  p.body.pitch -= 0.06
  face(p, { smile: 0.8, lift: 0.25 })
}

