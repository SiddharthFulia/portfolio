// How a figure moves. Every move fills a pose (rig.js) for one moment; nothing
// here remembers anything. figures.js blends from one move into the next.
//
// Lengths in metres, angles in radians. A foot is given by its ball on the
// ground, so a foot that stands goes back exactly as fast as the ground does.

const { cos, sin, PI, min, max, exp, abs } = Math
const TAU = PI * 2
const clamp = (x, a = 0, b = 1) => min(b, max(a, x))
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
const lerp = (a, b, t) => a + (b - a) * t

// A value over time from [t, v, t, v, …], soft at every key.
const key = (t, k) => {
  if (t <= k[0]) return k[1]
  for (let i = 2; i < k.length; i += 2) if (t < k[i]) return lerp(k[i - 1], k[i + 1], ease((t - k[i - 2]) / (k[i] - k[i - 2])))
  return k[k.length - 1]
}
// The same without a stop at the keys, for the way of a foot through the air.
const flow = (t, k, n) => {
  const m = k.length / 4 // rows of [t, z, y, pitch]
  let i = 0
  while (i < m - 2 && t > k[(i + 1) * 4]) i++
  const T = (j) => k[clamp(j, 0, m - 1) * 4], V = (j) => k[clamp(j, 0, m - 1) * 4 + n]
  const h = T(i + 1) - T(i), u = (t - T(i)) / h
  const s0 = i ? (V(i + 1) - V(i - 1)) / (T(i + 1) - T(i - 1)) : (V(1) - V(0)) / h
  const s1 = i < m - 2 ? (V(i + 2) - V(i)) / (T(i + 2) - T(i)) : (V(i + 1) - V(i)) / h
  const u2 = u * u, u3 = u2 * u
  return V(i) * (2 * u3 - 3 * u2 + 1) + s0 * h * (u3 - 2 * u2 + u) + V(i + 1) * (3 * u2 - 2 * u3) + s1 * h * (u3 - u2)
}

export const STYLE = {
  pace: 1,        // steps a second, against the others
  kick: 0.3,      // how high the heel comes behind
  knee: 0.2,      // how high the foot is when the knee is in front
  bob: 0.034, low: 0.05, lean: 0.17,
  hips: 0.2, chest: 0.3, roll: 0.07, sway: 0.012, wide: 0.05, toes: 0.04,
  swing: 0.85, back: -0.1, out: 0.2, elbow: 1.65, flex: 0.3, twist: 0.3, fist: 0.95,
  jump: 'hurdle', smile: 0.35,
  load: 0,        // 0..1, what the back carries: it must not go through the ground in a slide.
                  // Below 0 lies flatter: the bars above the track hang at 0.98 m
}

// ── running ─────────────────────────────────────────────────────────
const STEPS = [0, 1.7, 3, 2.7, 6, 3.7, 10, 4.6, 16, 5.6, 24, 6.4] // speed → steps a second
export const stride = (speed, st) => 2 / (key(max(0.5, speed), STEPS) * st.pace) // seconds for two steps
const AIR = new Float32Array(28)

export function run(p, { phase, speed: v, st, J }) {
  const speed = max(0.05, v) // on the spot the feet still take turns
  const long = (J.thigh + J.shin) / 0.56, fast = clamp((speed - 2) / 9), T = stride(speed, st)
  const reach = min(0.6 * long, speed * T * 0.5), a = reach * 0.44, b = reach * 0.56
  const stand = clamp(reach / (speed * T), 0.1, 0.62)
  const kick = st.kick * (0.4 + 0.6 * fast) * long, knee = st.knee * (0.45 + 0.55 * fast) * long
  AIR.set([
    0, b, 0, 0.85,
    0.17, b + 0.07 * long, kick * 0.72, 1.35,
    0.38, 0.17 * long, kick, 1.5,
    0.58, -0.1 * long, (kick + knee) * 0.5, 0.95,
    0.76, -a - 0.09 * long, knee, 0.25,
    0.9, -a - 0.07 * long, knee * 0.42, -0.16,
    1, -a, 0, -0.12,
  ])
  for (let i = 0; i < 2; i++) {
    const l = p.leg[i], o = i ? 1 : -1, at = (phase + i * 0.5) % 1
    l.x = o * st.wide
    l.yaw = -o * st.toes
    l.splay = 0
    if (at < stand) {
      const u = at / stand
      l.z = lerp(-a, b, u)
      l.y = 0
      l.pitch = u < 0.22 ? lerp(-0.12, 0, u / 0.22) : 0.85 * clamp((u - 0.45) / 0.55) ** 1.5
    } else {
      const s = (at - stand) / (1 - stand)
      l.z = flow(s, AIR, 1)
      l.y = max(0, flow(s, AIR, 2))
      l.pitch = flow(s, AIR, 3)
      l.x += o * 0.02 * sin(s * PI)
    }
    l.toe = clamp(l.pitch, 0, 0.9) * (at < stand ? 1 : exp(-(at - stand) * 9))
  }
  const t = p.body, on = TAU * phase, mid = TAU * (phase - stand / 2)
  const big = 0.55 + 0.45 * fast
  t.hy = -st.low * (0.6 + 0.4 * fast) - st.bob * big * cos(2 * mid)
  t.hx = -st.sway * cos(mid)
  t.hipYaw = -st.hips * big * cos(on)
  t.yaw = st.chest * big * cos(on - 0.15)
  t.hipRoll = -st.roll * big * cos(mid)
  t.roll = st.roll * 0.6 * big * cos(mid - 0.3)
  t.hipPitch = st.lean * 0.7 * big + 0.02 * cos(2 * mid)
  t.pitch = st.lean * (0.6 + 0.6 * fast) + 0.03 * cos(2 * mid - 0.6)
  t.headPitch = 0.03 + 0.025 * cos(2 * mid - 1.2)
  t.headYaw = t.yaw * 0.12
  for (let i = 0; i < 2; i++) {
    const r = p.arm[i], c = (i ? 1 : -1) * cos(on - 0.25)
    r.swing = st.back + st.swing * big * c - t.pitch * 0.4
    r.out = st.out + 0.06 * (1 - c)
    r.twist = st.twist + 0.28 * max(0, c)
    r.elbow = st.elbow * (0.7 + 0.3 * fast) + st.flex * c
    r.curl = st.fist
    r.bend = 0.05
    r.shrug = 0.12 + 0.1 * c
  }
  p.face.lid = 1
  p.face.smile = st.smile
  p.face.open = 0.12 + 0.08 * cos(2 * mid)
  p.face.frown = -0.12
}

// ── jumping, landing, sliding ───────────────────────────────────────
const JUMPS = {
  // one leg first, as over a hurdle
  hurdle: {
    hy: [0, -0.1, 0.14, 0.02, 0.5, 0.03, 0.85, 0, 1, -0.06], pitch: [0, 0.4, 0.18, 0.08, 0.5, 0.36, 0.85, 0.16, 1, 0.26],
    first: { z: [0, -0.06, 0.2, -0.26, 0.5, -0.32, 0.8, -0.27, 1, -0.2], y: [0, 0.1, 0.2, 0.3, 0.5, 0.34, 0.82, 0.07, 1, 0], pitch: [0, 0.4, 0.25, 0.5, 0.55, 0.15, 0.85, -0.2, 1, -0.1], x: 0.07 },
    last: { z: [0, 0.2, 0.16, 0.34, 0.5, 0.32, 0.8, 0.04, 1, -0.02], y: [0, 0, 0.16, 0.02, 0.5, 0.3, 0.8, 0.12, 1, 0.02], pitch: [0, 0.6, 0.16, 1.15, 0.5, 1.5, 0.8, 0.6, 1, 0.05], x: 0.09 },
    near: { swing: [0, -0.9, 0.22, 1.9, 0.55, 1.5, 0.85, 0.5, 1, 0.1], out: [0, 0.25, 0.25, 0.4, 0.55, 0.7, 1, 0.45], elbow: [0, 1.1, 0.25, 0.5, 0.55, 0.5, 1, 1.2] },
    far: { swing: [0, -0.7, 0.22, 0.7, 0.55, -0.35, 0.85, -0.3, 1, -0.2], out: [0, 0.25, 0.25, 0.9, 0.55, 1.15, 1, 0.5], elbow: [0, 1.1, 0.25, 0.7, 0.55, 0.6, 1, 1.2] },
  },
  // both knees to the chest
  tuck: {
    hy: [0, -0.13, 0.14, 0.03, 0.5, 0.05, 0.85, 0.01, 1, -0.08], pitch: [0, 0.5, 0.17, -0.02, 0.5, 0.42, 0.85, 0.14, 1, 0.3],
    first: { z: [0, 0.02, 0.18, 0.1, 0.5, -0.1, 0.8, -0.18, 1, -0.12], y: [0, 0, 0.18, 0.02, 0.5, 0.36, 0.82, 0.05, 1, 0], pitch: [0, 0.4, 0.18, 1.1, 0.5, 0.5, 0.85, -0.1, 1, -0.05], x: 0.1 },
    last: { z: [0, 0.08, 0.18, 0.16, 0.5, -0.06, 0.8, -0.12, 1, -0.04], y: [0, 0, 0.18, 0.02, 0.5, 0.33, 0.82, 0.07, 1, 0], pitch: [0, 0.5, 0.18, 1.15, 0.5, 0.6, 0.85, 0, 1, 0], x: 0.1 },
    near: { swing: [0, -1.1, 0.2, 2.5, 0.55, 1.1, 0.85, 0.7, 1, 0.1], out: [0, 0.2, 0.25, 0.35, 0.55, 0.75, 1, 0.5], elbow: [0, 0.6, 0.2, 0.25, 0.55, 0.7, 1, 1.1] },
    far: { swing: [0, -1.1, 0.2, 2.4, 0.55, 1, 0.85, 0.6, 1, 0.1], out: [0, 0.2, 0.25, 0.35, 0.55, 0.8, 1, 0.5], elbow: [0, 0.6, 0.2, 0.25, 0.55, 0.7, 1, 1.1] },
  },
  // a leap, both legs long
  split: {
    hy: [0, -0.12, 0.16, 0.03, 0.5, 0.06, 0.85, 0.01, 1, -0.07], pitch: [0, 0.35, 0.2, 0, 0.5, 0.04, 0.85, 0.08, 1, 0.24],
    first: { z: [0, -0.06, 0.25, -0.48, 0.55, -0.58, 0.8, -0.38, 1, -0.2], y: [0, 0.08, 0.25, 0.36, 0.55, 0.4, 0.82, 0.08, 1, 0], pitch: [0, 0.4, 0.25, 0.75, 0.55, 0.9, 0.85, 0.1, 1, -0.05], x: 0.06 },
    last: { z: [0, 0.2, 0.25, 0.5, 0.55, 0.58, 0.8, 0.24, 1, 0], y: [0, 0, 0.25, 0.2, 0.55, 0.42, 0.8, 0.2, 1, 0.02], pitch: [0, 0.6, 0.25, 1.3, 0.55, 1.8, 0.8, 1, 1, 0.1], x: 0.06 },
    near: { swing: [0, -0.4, 0.25, 1.3, 0.55, 1.45, 0.85, 0.7, 1, 0.1], out: [0, 0.3, 0.25, 0.4, 0.55, 0.35, 1, 0.5], elbow: [0, 0.9, 0.25, 0.25, 0.55, 0.15, 1, 1] },
    far: { swing: [0, -0.4, 0.25, -0.2, 0.55, -0.35, 0.85, -0.1, 1, 0], out: [0, 0.3, 0.25, 1.35, 0.55, 1.5, 1, 0.5], elbow: [0, 0.9, 0.25, 0.25, 0.55, 0.15, 1, 1] },
  },
}

export function jump(p, { t, st, J, side }) {
  const j = JUMPS[st.jump], long = (J.thigh + J.shin) / 0.56, b = p.body
  b.hy = key(t, j.hy)
  b.pitch = key(t, j.pitch)
  b.hipPitch = b.pitch * 0.6
  const twist = st.jump === 'tuck' ? 0 : 0.22 * sin(min(1, t * 1.6) * PI)
  b.hipYaw = (side ? 1 : -1) * twist
  b.yaw = -b.hipYaw
  b.headPitch = key(t, [0, 0.1, 0.2, -0.16, 0.55, 0.06, 0.85, 0.26, 1, 0.12])
  for (let i = 0; i < 2; i++) {
    const l = p.leg[i], f = i === side ? j.first : j.last, o = i ? 1 : -1
    l.x = o * f.x; l.y = key(t, f.y) * long; l.z = key(t, f.z) * long
    l.pitch = key(t, f.pitch); l.yaw = -o * 0.06; l.splay = 0.12; l.toe = 0
    const r = p.arm[i], g = i === side ? j.far : j.near
    r.swing = key(t, g.swing); r.out = key(t, g.out); r.elbow = key(t, g.elbow)
    r.twist = 0.1; r.curl = 0.45; r.shrug = 0.35 * sin(t * PI); r.bend = 0
  }
  Object.assign(p.face, { lid: 1.08, lift: 0.7, smile: st.smile + 0.25, open: 0.3 * sin(t * PI) + 0.1, frown: -0.2 })
}

/** The run right after a jump: the knees give in and the arms catch it. */
export function land(p, age) {
  const k = age < 0.07 ? ease(age / 0.07) : 1 - ease((age - 0.07) / 0.24)
  if (k <= 0) return
  p.body.hy -= 0.12 * k
  p.body.pitch += 0.22 * k
  p.body.hipPitch += 0.16 * k
  p.body.headPitch += 0.1 * k
  for (const r of p.arm) { r.out += 0.35 * k; r.elbow -= 0.25 * k; r.swing -= 0.15 * k }
}

export function slide(p, { t, age, J, side, st: { load } }) {
  const b = p.body, up = J.hips[1], long = (J.thigh + J.shin) / 0.56, o = side ? 1 : -1
  const rise = ease((t - 0.78) / 0.22)
  b.hy = 0.158 - up + rise * 0.16 + 0.006 * sin(age * 31) + load * 0.05
  b.hz = 0.1
  b.hipPitch = -0.72 + rise * 0.4 + load * 0.4 * (1 - rise)
  b.pitch = -0.86 + rise * 0.7 + load * 0.62 * (1 - rise)
  b.hipYaw = o * 0.34
  b.hipRoll = -o * 0.2
  b.yaw = o * 0.2
  b.roll = -o * 0.12
  b.headPitch = -0.12 + load * 0.2
  b.headYaw = -o * 0.05
  const f = p.leg[side], l = p.leg[1 - side]
  f.x = o * 0.1; f.y = 0.075 + 0.01 * sin(age * 27); f.z = -0.55 * long; f.pitch = -0.62; f.yaw = 0; f.splay = 0.05; f.toe = -0.15
  l.x = -o * 0.09; l.y = 0.02; l.z = -0.2 * long; l.pitch = 0.75; l.yaw = o * 0.5; l.splay = 0.75; l.toe = 0.4
  // one hand brakes on the ground behind, the other keeps the balance
  const r = p.arm[1 - side], g = p.arm[side]
  r.swing = -0.9; r.out = 0.5; r.elbow = 0.3; r.twist = 0; r.curl = 0.15; r.bend = -0.9; r.shrug = 0.5
  r.hold = 1 - rise; r.hx = -o * 0.34; r.hy = 0.085; r.hz = 0.42
  g.swing = 1.35 + 0.1 * sin(age * 9); g.out = 0.75; g.elbow = 0.55; g.twist = 0; g.curl = 0.3; g.bend = -0.3; g.shrug = 0.2; g.hold = 0
  Object.assign(p.face, { lid: 0.8, lift: -0.2, smile: 0.5, open: 0.05, frown: 0.25 })
}

// ── when it goes wrong ──────────────────────────────────────────────
export const STUMBLE = 0.8
export function stumble(p, c) {
  run(p, { ...c, speed: c.speed * 0.8 })
  const k = sin(clamp(c.age / STUMBLE) * PI) ** 0.7, w = c.age * 15, b = p.body
  b.hy -= 0.075 * k
  b.pitch += 0.62 * k * (1 - 0.3 * c.age)
  b.hipPitch += 0.35 * k
  b.roll += 0.2 * k * sin(w * 0.6)
  b.headPitch = lerp(b.headPitch, 0.14, k)
  b.headRoll = 0.1 * k * sin(w * 0.6 + 1)
  for (let i = 0; i < 2; i++) {
    const r = p.arm[i], s = w + i * 2.2
    r.swing = lerp(r.swing, 0.9 + 1.25 * sin(s), k)
    r.out = lerp(r.out, 0.95 + 0.4 * cos(s), k)
    r.elbow = lerp(r.elbow, 0.5, k)
    r.curl = lerp(r.curl, 0.05, k)
    p.leg[i].x += (i ? 1 : -1) * 0.05 * k
  }
  Object.assign(p.face, { lid: 1 + 0.18 * k, lift: k, open: lerp(p.face.open, 0.75, k), smile: lerp(p.face.smile, -0.4, k), frown: -0.5 * k })
}

/** Bounces back from what was in the way, sits down, shakes the head, looks round. */
export function fall(p, { age: t, J }) {
  const b = p.body, up = J.hips[1], long = (J.thigh + J.shin) / 0.56
  const sit = 0.112 - up
  b.z = key(t, [0, 0, 0.36, 0.34, 0.62, 0.46])
  b.hy = key(t, [0, -0.03, 0.12, 0.02, 0.36, sit, 0.46, sit + 0.05, 0.56, sit])
  b.hipPitch = key(t, [0, 0.25, 0.14, -0.3, 0.36, -0.62, 0.6, -0.3])
  b.pitch = key(t, [0, 0.35, 0.12, -0.2, 0.34, -0.3, 0.5, -0.55, 0.85, -0.32])
  b.headPitch = key(t, [0, 0.45, 0.14, -0.35, 0.36, 0.1, 0.5, 0.5, 0.8, 0.18, 2, 0.02])
  const dizzy = ease((t - 0.8) / 0.2) * (1 - ease((t - 1.55) / 0.3))
  const look = ease((t - 1.9) / 0.5)
  b.headYaw = 0.42 * dizzy * sin((t - 0.8) * 15) + look * 1.2
  b.yaw = look * 0.8
  b.hipYaw = look * 0.3
  b.headRoll = 0.1 * dizzy * cos((t - 0.8) * 11) - look * 0.08
  const down = ease((t - 0.36) / 0.2)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i]
    l.x = o * key(t, [0, 0.08, 0.3, 0.13, 0.6, 0.15])
    l.y = key(t, [0, 0.05, 0.16, 0.16 + 0.1 * i, 0.38, 0.32 - 0.08 * i, 0.58, 0])
    l.z = key(t, [0, -0.15, 0.2, -0.36, 0.4, -0.52, 0.62, -0.4 - 0.07 * i]) * long
    l.pitch = key(t, [0, 0, 0.3, -0.5, 0.56, -0.35, 0.68, 0])
    l.yaw = -o * 0.22; l.splay = 0.28; l.toe = 0
    r.swing = key(t, [0, 0.6, 0.18, 1.9 - 0.4 * i, 0.38, 0.6, 0.56, -0.8])
    r.out = key(t, [0, 0.5, 0.2, 0.9, 0.56, 0.5])
    r.elbow = key(t, [0, 1, 0.2, 0.4, 0.56, 0.35])
    r.curl = key(t, [0, 0.5, 0.2, 0, 0.7, 0.2])
    r.bend = -0.9 * down; r.shrug = 0.7 * down; r.twist = 0
    r.hold = down; r.hx = o * 0.27; r.hy = 0.085; r.hz = 0.27
  }
  // then a hand goes to the back of the head
  const rub = ease((t - 2.3) / 0.4), r = p.arm[1]
  if (rub > 0) {
    r.hx = lerp(r.hx, 0.2, rub); r.hy = lerp(r.hy, up + sit + J.torso + 0.27 + 0.014 * sin(t * 9), rub); r.hz = lerp(r.hz, 0.13, rub)
    r.bend = lerp(r.bend, 0.7, rub); r.out = lerp(r.out, 1.5, rub); r.shrug = 0.5
  }
  const hit = t < 0.8 ? 1 : 0
  p.face.lid = hit ? key(t, [0, 1.2, 0.1, 0.1, 0.4, 0.1, 0.7, 0.55]) : lerp(0.6, 1, look)
  p.face.open = hit ? 0.6 : 0.25 * (1 - look)
  p.face.smile = lerp(-0.35, 0.45, look)
  p.face.lift = hit ? 0.6 : 0.2 + 0.4 * look
  p.face.frown = -0.35 * (1 - look)
}

/** Skids to a stop, turns round to what comes from behind, hands up. */
export function caught(p, { age: t, J }) {
  const b = p.body
  b.spin = key(t, [0, 0, 0.12, 0.1, 0.5, 2.75])
  b.z = key(t, [0, 0, 0.5, -0.12, 1.6, -0.3])
  const small = ease((t - 0.7) / 0.5), shiver = small * 0.006 * sin(t * 46)
  b.hy = key(t, [0, -0.06, 0.2, -0.14, 0.55, -0.06, 0.8, -0.08, 1.2, -0.15])
  b.hipPitch = key(t, [0, 0, 0.2, -0.22, 0.6, 0.12])
  b.pitch = key(t, [0, 0.1, 0.2, -0.32, 0.6, -0.1, 1.2, 0.12])
  b.headPitch = key(t, [0, 0, 0.3, 0, 1.2, -0.16])
  b.headYaw = key(t, [0, 0, 0.14, 0.75, 0.5, 0.1]) + shiver * 3
  b.hx = shiver
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i]
    const step = max(0, sin(clamp((t - 0.12 - i * 0.16) / 0.24) * PI))
    l.x = o * 0.12; l.y = 0.07 * step; l.z = (i ? -0.24 : 0.02) * lerp(1, 0.7, small) - 0.04
    l.pitch = i ? 0 : 0.35 * small; l.toe = l.pitch; l.yaw = -o * 0.18; l.splay = small * -0.25
    r.swing = key(t, [0, -0.3, 0.2, 0.7, 0.5, 1.15 - 0.12 * i])
    r.out = key(t, [0, 0.3, 0.2, 1.1, 0.55, 0.42])
    r.elbow = key(t, [0, 1.2, 0.2, 0.5, 0.55, 1.75])
    r.twist = -0.25; r.curl = 0.12 + 0.25 * small; r.bend = -0.45; r.shrug = 0.4 + 0.6 * small
  }
  Object.assign(p.face, { lid: 1.2, lift: 1, frown: -0.75, open: 0.55 - 0.3 * small, smile: -0.35, gx: 0, gy: 0.2 })
}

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

// ── standing ────────────────────────────────────────────────────────
export function idle(p, { age, J, st }) {
  const b = p.body, breath = sin(age * 1.7), over = sin(age * 0.62)
  b.hy = -0.016 + 0.003 * breath
  b.hx = 0.018 * over
  b.hipRoll = -0.045 * over
  b.roll = 0.03 * over
  b.hipYaw = 0.05 * sin(age * 0.41)
  b.yaw = -0.03 * sin(age * 0.41)
  b.pitch = 0.015 * breath - 0.01
  b.headPitch = 0.02 + 0.02 * sin(age * 0.9)
  b.headYaw = 0.1 * sin(age * 0.47)
  b.headRoll = 0.03 * sin(age * 0.53 + 1)
  for (let i = 0; i < 2; i++) {
    const o = i ? 1 : -1, l = p.leg[i], r = p.arm[i]
    l.x = o * (J.hipW + 0.035); l.y = 0; l.z = -J.ball - (i ? 0.03 : -0.01); l.yaw = -o * 0.24; l.pitch = 0; l.splay = 0.06; l.toe = 0
    r.swing = 0.04 + 0.02 * breath; r.out = 0.17 + (J.round - 0.13) * 1.6; r.twist = 0.3; r.elbow = 0.32; r.curl = 0.5; r.shrug = 0.08 * breath; r.bend = 0.08
  }
  Object.assign(p.face, { lid: 1, smile: 0.3 + st.smile * 0.6, open: 0, lift: 0.15, frown: 0 })
}

// What each of them does while being chosen: (pose, seconds of it, joints).
// The hands go to spots in the figure's own space; front is -z.
const hold = (r, x, y, z, more) => Object.assign(r, { hold: 1, hx: x, hy: y, hz: z }, more)
const wave = (p, t, J, i = 1) => {
  const s = sin(t * 10), o = i ? 1 : -1
  hold(p.arm[i], o * (0.31 + 0.055 * s), J.sh[i][1] + 0.27 - 0.012 * s * s, -0.1, { out: 1.35, curl: 0.02, bend: -0.25 * s, shrug: 0.5 })
  p.body.headRoll = (i ? -1 : 1) * 0.1
  p.body.roll = (i ? 1 : -1) * 0.05
  Object.assign(p.face, { smile: 0.9, open: 0.35, lift: 0.5 })
}
export const OWN = {
  // waves, then looks at the watch
  ines: [2.1, (p, t, J) => wave(p, t, J), 2.2, (p, t, J) => {
    hold(p.arm[0], 0.0, J.chest[1] + 0.07, -0.25, { out: 0.7, bend: 0.1, wrist: 0.9, curl: 0.8 })
    Object.assign(p.body, { headPitch: 0.42, headYaw: 0.14, pitch: 0.06 })
    Object.assign(p.face, { gy: -0.5, lift: t > 0.9 ? 0.9 : 0, smile: 0.1, open: t > 0.9 ? 0.3 : 0 })
    p.leg[1].pitch = -0.22 * max(0, sin(t * 11)) // taps a foot
  }],
  // a bow like at the end of a concert, then a few strokes on a violin of air
  anton: [2.3, (p, t, J) => {
    const k = ease(t / 0.5) * (1 - ease((t - 1.4) / 0.6))
    Object.assign(p.body, { hipPitch: 0.42 * k, pitch: 0.95 * k, headPitch: 0.9 * k, hz: 0.09 * k })
    hold(p.arm[1], 0.03, J.chest[1] + 0.05 - 0.16 * k, -0.2 - 0.18 * k, { out: 0.6, curl: 0.3 })
    Object.assign(p.arm[0], { swing: -0.5, out: 0.6, elbow: 0.7 })
    p.face.lid = 1 - 0.75 * k
  }, 3, (p, t, J) => {
    const bow = sin(t * 4.2)
    hold(p.arm[0], -0.24, J.sh[0][1] + 0.05, -0.27, { out: 0.7, curl: 0.55 + 0.3 * sin(t * 13), bend: -0.5, wrist: -0.9 })
    hold(p.arm[1], 0.06 + 0.14 * bow, J.sh[0][1] + 0.05 - 0.09 * bow, -0.24, { out: 1.3, curl: 0.7, bend: 0.3 })
    Object.assign(p.body, { headRoll: 0.2, headYaw: 0.3, headPitch: 0.12, roll: 0.05 * bow, hx: 0.02 * bow, yaw: 0.06 * bow })
    Object.assign(p.face, { lid: 0.25, smile: 0.7, lift: 0.4 })
  }],
  // knocks on the helmet, then the fists go to the hips
  marta: [1.7, (p, t, J) => {
    const knock = max(0, sin(t * 15)) * (t < 1.1 ? 1 : 0)
    hold(p.arm[1], 0.17, J.skull[1] + 0.2 - 0.025 * knock, -0.06, { out: 1.5, curl: 0.9, bend: 0.5, shrug: 0.7 })
    Object.assign(p.body, { headRoll: 0.07, headPitch: 0.05 + 0.03 * knock })
    Object.assign(p.face, { smile: 0.8, lift: 0.5, gx: 0.3, gy: 0.6 })
  }, 2.8, (p, t, J) => {
    for (let i = 0; i < 2; i++) hold(p.arm[i], (i ? 1 : -1) * (J.round + 0.035), J.hips[1] + 0.045, -0.03, { out: 1.15, swing: -0.35, twist: 0.9, curl: 0.95, bend: 0.4 })
    Object.assign(p.body, { pitch: -0.08, headPitch: 0.12 * sin(t * 3.1), roll: 0.03 })
    Object.assign(p.face, { smile: 0.75, lift: 0.2 })
  }],
  // a few steps of a dance on the spot
  noor: [4.4, (p, t, J) => {
    const w = t * 6.6, s = sin(w), c = cos(w), b = p.body
    b.hx = 0.055 * s; b.hipRoll = -0.14 * s; b.hipYaw = 0.22 * c * 0.6; b.roll = 0.1 * s; b.yaw = -0.2 * c * 0.6
    b.hy = -0.045 + 0.022 * cos(2 * w); b.headRoll = 0.12 * s; b.headPitch = 0.05 + 0.06 * cos(2 * w); b.headYaw = 0.12 * c
    for (let i = 0; i < 2; i++) {
      const o = i ? 1 : -1, r = p.arm[i], up = 0.5 + 0.5 * sin(w * 0.5 + i * PI)
      r.swing = 0.3 + 0.9 * up; r.out = 0.75 + 0.5 * up; r.elbow = 1.25 - 0.3 * s * o; r.twist = -0.3; r.curl = 0.25; r.bend = 0.4 * s * o; r.shrug = 0.4 * up
      p.leg[i].pitch = 0.5 * max(0, -s * o); p.leg[i].toe = p.leg[i].pitch; p.leg[i].splay = 0.1 + 0.2 * max(0, -s * o)
    }
    Object.assign(p.face, { smile: 0.95, lid: 0.8, open: 0.2 })
  }],
  // claps the flour off his hands, then a hand on the belly and a wave
  teo: [1.9, (p, t, J) => {
    const k = 0.5 + 0.5 * cos(t * 13), y = J.chest[1] - 0.0
    for (let i = 0; i < 2; i++) hold(p.arm[i], (i ? 1 : -1) * (0.022 + 0.085 * k), y + (i ? 0.03 : -0.02) * cos(t * 6), -J.round - 0.15, { out: 0.6, curl: 0.04, bend: 0.2, wrist: -0.1 })
    Object.assign(p.body, { headPitch: 0.28, pitch: 0.03 })
    Object.assign(p.face, { gy: -0.5, smile: 0.6 })
  }, 2.4, (p, t, J) => { wave(p, t * 0.85, J); hold(p.arm[0], -0.05, J.belly[1] + 0.02, -J.round - 0.075, { out: 0.7, curl: 0.25, bend: 0.5 }) }],
  // tips the hat, then studies something small in her hand
  hedda: [1.8, (p, t, J) => {
    hold(p.arm[1], 0.24, J.skull[1] + 0.1, -0.17, { out: 1.2, curl: 0.7, bend: 0.3 })
    const nod = sin(clamp((t - 0.35) / 0.9) * PI)
    Object.assign(p.body, { headPitch: 0.28 * nod, pitch: 0.08 * nod })
    Object.assign(p.face, { smile: 0.8, lid: 1 - 0.4 * nod })
  }, 3, (p, t, J) => {
    hold(p.arm[0], -0.05, J.chest[1] + 0.05, -0.29, { out: 0.5, curl: 0.35, wrist: 1, bend: 0.2, prop: 1 })
    hold(p.arm[1], 0.07, J.chest[1] + 0.14 + 0.01 * sin(t * 3), -0.3 + 0.02 * sin(t * 2), { out: 0.7, curl: 0.8, bend: 0.2 })
    Object.assign(p.body, { headPitch: 0.36, headYaw: 0.1, pitch: 0.1, headRoll: 0.1 * sin(t * 1.4) })
    Object.assign(p.face, { gy: -0.4, lid: 0.72, lift: 0.5, smile: 0.35 })
  }],
  // opens a map, looks up, looks back at it
  kwame: [4.6, (p, t, J) => {
    const wide = 0.06 + 0.1 * ease(t / 0.5) * (1 - ease((t - 4) / 0.5)), up = ease((t - 1.7) / 0.3) * (1 - ease((t - 2.8) / 0.3))
    for (let i = 0; i < 2; i++) hold(p.arm[i], (i ? 1 : -1) * wide, J.chest[1] + 0.03, -0.3, { out: 0.55, curl: 0.8, wrist: 0.2, prop: 1 })
    Object.assign(p.body, { headPitch: lerp(0.4, -0.05, up), headYaw: lerp(0.14 * sin(t * 2.2), 0.4, up), pitch: 0.05 })
    Object.assign(p.face, { gy: lerp(-0.5, 0.1, up), gx: up * -0.3, frown: 0.35 * (1 - up), smile: 0.2, lift: up })
  }],
  // stretches one arm over the chest, then the other
  ayla: [1.9, (p, t, J) => reach(p, t, J, 1), 1.9, (p, t, J) => reach(p, t, J, 0), 1.7, (p, t) => {
    for (const r of p.arm) Object.assign(r, { swing: 0.1, out: 0.3, elbow: 0.25 + 0.2 * sin(t * 18), curl: 0.2, shrug: 0.4 + 0.3 * sin(t * 9) })
    p.body.hy = -0.03 + 0.02 * sin(t * 18); p.face.smile = 0.8
  }],
  // tastes from the spoon and thinks about it
  bruno: [3.6, (p, t, J) => {
    const up = ease((t - 0.7) / 0.5) * (1 - ease((t - 2) / 0.5)), stir = t < 0.8 || t > 2.6 ? 1 : 0
    hold(p.arm[1], lerp(0.09 + 0.05 * cos(t * 7) * stir, 0.09, up), lerp(J.chest[1] - 0.04, J.lip[0][1] - 0.13, up), lerp(-0.34 + 0.05 * sin(t * 7) * stir, -0.3, up), { out: 0.9, curl: 0.95, bend: 0.2, prop: 1, wrist: 0.3 * up })
    hold(p.arm[0], -0.09, J.chest[1] - 0.08, -0.33, { out: 0.5, curl: 0.5, bend: 0.3 })
    Object.assign(p.body, { headPitch: lerp(0.32, -0.02, up), headRoll: up * 0.12 })
    const good = t > 2.1
    Object.assign(p.face, { gy: up ? 0 : -0.5, lid: up > 0.6 ? 0.1 : 1, open: up > 0.4 && up < 0.95 ? 0.4 : 0, smile: good ? 1 : 0.2, lift: good ? 0.9 : 0.1 })
  }],
  // a finger into the wind, then after the kite with the eyes
  lin: [3.8, (p, t, J) => {
    const u = ease((t - 1.6) / 0.5)
    hold(p.arm[1], 0.2, J.skull[1] + 0.22, -0.16, { out: 1.4, curl: 0.55, bend: -0.1, shrug: 0.5 })
    Object.assign(p.body, { headPitch: lerp(-0.12, -0.3, u), headYaw: lerp(-0.2, 0.5, u), headRoll: 0.06, pitch: -0.05, yaw: 0.1 * u })
    for (const l of p.leg) { l.pitch = 0.5 * u; l.toe = l.pitch }
    p.body.hy += 0.03 * u
    Object.assign(p.face, { gy: 0.6, gx: lerp(0.4, -0.4, u), smile: 0.7, open: 0.25 * u, lift: 0.6 })
  }],
}
function reach(p, t, J, i) {
  const o = i ? 1 : -1
  hold(p.arm[i], -o * 0.2, J.sh[0][1] - 0.02, -0.24, { out: 0.6, curl: 0.2, shrug: 0.3 })
  hold(p.arm[1 - i], o * 0.03, J.sh[0][1] - 0.02, -0.29, { out: 0.5, curl: 0.8 })
  Object.assign(p.body, { yaw: o * 0.3, headYaw: -o * 0.25, hipYaw: o * 0.05, roll: -o * 0.04 })
  Object.assign(p.face, { lid: 0.65, smile: 0.4 })
}
