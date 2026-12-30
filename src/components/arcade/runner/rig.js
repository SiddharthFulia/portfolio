// The skeleton of a figure: where its joints are, and how a pose moves them.
//
// Front is -z, up is y, the right hand is at +x. [0] is left, [1] is right.
// All bones are given in the figure's own space, none hangs on another one:
// the feet are put where the pose wants them, the knees follow.
import { Matrix4, Quaternion, Vector3 } from 'three'

export const BONES = [
  'hips', 'belly', 'chest', 'neck', 'head', 'eyeL', 'eyeR', 'lidL', 'lidR', 'lowL', 'lowR', 'browL', 'browR', 'lipL', 'lipR', 'jaw',
  'armL', 'elbowL', 'foreL', 'handL', 'fingL', 'armR', 'elbowR', 'foreR', 'handR', 'fingR',
  'legL', 'kneeL', 'shinL', 'footL', 'toeL', 'legR', 'kneeR', 'shinR', 'footR', 'toeR', 'propL', 'propR',
]
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]))
export const S = ['L', 'R']
export const APART = 0.62 // the arms stand off the body like this while it is modelled

// Things a hand can hold are modelled here, before the figure, and jump into
// the hand by their size (arm.prop). `flat`: they keep the turn of the chest.
export const PROP = [0, 0.4, -0.9]

const BODY = {
  leg: 0.63,      // height of the hip joints
  ankle: 0.075, ball: 0.1,
  hipW: 0.082, torso: 0.36, shW: 0.165,
  upper: 0.185, fore: 0.17,
  neck: 0.05,
  big: 1.08,      // size of the head
  hand: 1.1, eye: [0.036, 0.041, 0.034],
}

/** The joints of a body while it is modelled: standing, arms apart. */
export function joints(body) {
  const b = { ...BODY, ...body }
  const J = { ...b, thigh: (b.leg - b.ankle) * 0.514, shin: (b.leg - b.ankle) * 0.494 }
  J.hips = [0, b.leg + 0.035, 0]
  J.belly = [0, b.leg + 0.035 + b.torso * 0.24, 0.004]
  J.chest = [0, b.leg + 0.035 + b.torso * 0.52, 0.008]
  const sh = b.leg + b.torso
  J.neck = [0, sh + 0.035, 0.012]
  J.head = [0, sh + 0.035 + b.neck, 0.004]
  J.skull = [0, J.head[1] + 0.165 * b.big, -0.012]
  J.sh = [-1, 1].map((s) => [s * b.shW, sh, 0.012])
  const out = Math.sin(APART), down = Math.cos(APART)
  const along = (p, s, l) => [p[0] + s * out * l, p[1] - down * l, p[2]]
  J.el = [0, 1].map((i) => along(J.sh[i], i ? 1 : -1, b.upper))
  J.wr = [0, 1].map((i) => along(J.el[i], i ? 1 : -1, b.fore))
  J.kn = [0, 1].map((i) => along(J.wr[i], i ? 1 : -1, 0.062 * b.hand))
  J.hip = [-1, 1].map((s) => [s * b.hipW, b.leg, 0])
  J.knee = [-1, 1].map((s) => [s * b.hipW, b.ankle + J.shin, 0])
  J.ank = [-1, 1].map((s) => [s * b.hipW, b.ankle, 0])
  const hs = b.big
  J.eyeSize = b.eye.map((v) => v * hs)
  J.jaw = [0, J.skull[1] - 0.105 * hs, J.skull[2] - 0.15 * hs]
  J.eye = [-1, 1].map((s) => [s * 0.066 * hs, J.skull[1] - 0.008 * hs, J.skull[2] - 0.136 * hs])
  J.brow = [-1, 1].map((s) => [s * 0.07 * hs, J.skull[1] + 0.052 * hs, J.skull[2] - 0.16 * hs])
  J.lip = [-1, 1].map((s) => [s * 0.045 * hs, J.skull[1] - 0.1 * hs, J.skull[2] - 0.15 * hs])
  J.high = J.skull[1] + 0.21 * hs
  return J
}

// ── poses ───────────────────────────────────────────────────────────
const TRUNK = ['x', 'z', 'spin', 'hx', 'hy', 'hz', 'hipYaw', 'hipPitch', 'hipRoll', 'yaw', 'pitch', 'roll', 'headYaw', 'headPitch', 'headRoll']
const ARM = ['swing', 'out', 'twist', 'elbow', 'bend', 'wrist', 'curl', 'shrug', 'hold', 'hx', 'hy', 'hz', 'prop']
const LEG = ['x', 'y', 'z', 'pitch', 'yaw', 'splay', 'toe']
const FACE = ['lid', 'lift', 'frown', 'smile', 'open', 'gx', 'gy']
const zero = (keys) => Object.fromEntries(keys.map((k) => [k, 0]))
export const newPose = () => ({ body: zero(TRUNK), arm: [zero(ARM), zero(ARM)], leg: [zero(LEG), zero(LEG)], face: zero(FACE) })

const each = (a, b, c, fn) => {
  for (const k of TRUNK) a.body[k] = fn(b.body[k], c.body[k])
  for (const k of FACE) a.face[k] = fn(b.face[k], c.face[k])
  for (let i = 0; i < 2; i++) {
    for (const k of ARM) a.arm[i][k] = fn(b.arm[i][k], c.arm[i][k])
    for (const k of LEG) a.leg[i][k] = fn(b.leg[i][k], c.leg[i][k])
  }
}
const minus = (p, q) => p - q
export const differ = (out, a, b) => each(out, a, b, minus)
let w = 0
const plus = (p, q) => p + q * w
export const blend = (out, a, off, weight) => { w = weight; each(out, a, off, plus) }

// ── the pose on the bones ───────────────────────────────────────────
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)
const q = new Quaternion(), qa = new Quaternion(), qb = new Quaternion()
const hipsQ = new Quaternion(), bellyQ = new Quaternion(), chestQ = new Quaternion(), neckQ = new Quaternion(), headQ = new Quaternion()
const v = new Vector3(), a = new Vector3(), b3 = new Vector3(), u = new Vector3(), side = new Vector3(), up = new Vector3(), low = new Vector3(), mid = new Vector3(), away = new Vector3()
const hips = new Vector3(), belly = new Vector3(), chest = new Vector3(), neck = new Vector3(), head = new Vector3(), one = new Vector3(1, 1, 1), size = new Vector3()
const m = new Matrix4()

const facing = (out, yaw, pitch, roll) => out.setFromAxisAngle(Y, yaw).multiply(q.setFromAxisAngle(X, -pitch)).multiply(q.setFromAxisAngle(Z, roll))

export function makeRig(J, bones) {
  const put = (name, at, turn, scale = one) => bones[B[name]].matrix.compose(at, turn, scale)
  // A bone from its own y axis and the direction of the joint's hinge.
  const lay = (name, at, y, x) => {
    away.crossVectors(x, y)
    m.makeBasis(x, y, away).setPosition(at)
    bones[B[name]].matrix.copy(m)
  }
  const hinge = (from, along, l1, l2, d) => { // the joint between two bones that span d
    const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    return [k, Math.sqrt(Math.max(0, l1 * l1 - k * k))]
  }
  const spots = { shoulder: [new Vector3(), new Vector3()], hand: [new Vector3(), new Vector3()], foot: [new Vector3(), new Vector3()], knee: [new Vector3(), new Vector3()], hips, chest, head, chestQ, headQ, hipsQ }

  function solve(p) {
    const t = p.body
    // trunk
    facing(hipsQ, t.hipYaw, t.hipPitch, t.hipRoll)
    facing(chestQ, t.yaw, t.pitch, t.roll)
    facing(headQ, t.headYaw, t.headPitch, t.headRoll)
    bellyQ.slerpQuaternions(hipsQ, chestQ, 0.5)
    neckQ.slerpQuaternions(chestQ, headQ, 0.45)
    hips.set(t.hx, J.hips[1] + t.hy, t.hz)
    belly.set(J.belly[0] - J.hips[0], J.belly[1] - J.hips[1], J.belly[2] - J.hips[2]).applyQuaternion(hipsQ).add(hips)
    chest.set(0, J.chest[1] - J.belly[1], J.chest[2] - J.belly[2]).applyQuaternion(bellyQ).add(belly)
    neck.set(0, J.neck[1] - J.chest[1], J.neck[2] - J.chest[2]).applyQuaternion(chestQ).add(chest)
    head.set(0, J.head[1] - J.neck[1], J.head[2] - J.neck[2]).applyQuaternion(neckQ).add(neck)
    put('hips', hips, hipsQ); put('belly', belly, bellyQ); put('chest', chest, chestQ); put('neck', neck, neckQ); put('head', head, headQ)

    // face
    const f = p.face
    for (let i = 0; i < 2; i++) {
      const s = S[i], o = i ? 1 : -1
      const local = (from, dy = 0, dx = 0, dz = 0) => v.set(from[0] - J.head[0] + dx, from[1] - J.head[1] + dy, from[2] - J.head[2] + dz).applyQuaternion(headQ).add(head)
      size.set(J.eyeSize[0], J.eyeSize[1], J.eyeSize[2])
      local(J.eye[i])
      qa.copy(headQ).multiply(q.setFromAxisAngle(Y, -f.gx * 0.5)).multiply(q.setFromAxisAngle(X, f.gy * 0.4))
      // turned first, then pressed: the ball rolls inside its egg
      m.makeRotationFromQuaternion(q.copy(headQ).invert().multiply(qa))
      bones[B[`eye${s}`]].matrix.makeRotationFromQuaternion(headQ).scale(size).multiply(m).setPosition(v)
      const lid = f.lid * (1 - Math.max(0, f.smile) * 0.12)
      m.makeRotationX(-0.34 + lid * 1.04)
      bones[B[`lid${s}`]].matrix.makeRotationFromQuaternion(headQ).scale(size).multiply(m).setPosition(v)
      m.makeRotationX(-0.74 + 0.28 * Math.max(0, f.smile) + (1 - Math.min(1, lid)) * 0.3)
      bones[B[`low${s}`]].matrix.makeRotationFromQuaternion(headQ).scale(size).multiply(m).setPosition(v)
      local(J.brow[i], f.lift * 0.02 * J.big, 0, 0)
      put(`brow${s}`, v, qa.copy(headQ).multiply(q.setFromAxisAngle(Z, o * f.frown * 0.45)))
      local(J.lip[i], f.smile * 0.014 * J.big, o * (f.smile * 0.006 - f.open * 0.008) * J.big, Math.abs(f.smile) * 0.003)
      put(`lip${s}`, v, headQ)
    }
    v.set(J.jaw[0] - J.head[0], J.jaw[1] - J.head[1] - f.open * 0.042 * J.big, J.jaw[2] - J.head[2] + f.open * 0.006).applyQuaternion(headQ).add(head)
    put('jaw', v, headQ)

    for (let i = 0; i < 2; i++) {
      const s = S[i], o = i ? 1 : -1
      // leg: the ball of the foot stands where the pose says
      const l = p.leg[i]
      const hip = a.set(J.hip[i][0], J.hip[i][1] - J.hips[1], 0).applyQuaternion(hipsQ).add(hips)
      qa.setFromAxisAngle(Y, l.yaw).multiply(q.setFromAxisAngle(X, -l.pitch))
      const foot = b3.set(0, -J.ankle, -J.ball).applyQuaternion(qa).negate()
      foot.x += l.x; foot.y += l.y; foot.z += l.z
      u.subVectors(hip, foot)
      const most = (J.thigh + J.shin) * 0.998
      let d = u.length()
      if (d > most) { foot.addScaledVector(u, (d - most) / d); d = most }
      d = Math.max(d, 0.12)
      u.normalize()
      side.copy(X).applyQuaternion(hipsQ)
      side.addScaledVector(u, -side.dot(u)).normalize().applyAxisAngle(u, -l.splay * o)
      const [k, h] = hinge(hip, u, J.thigh, J.shin, d)
      away.crossVectors(side, u)
      const knee = mid.copy(hip).addScaledVector(u, -k).addScaledVector(away, -h)
      up.subVectors(hip, knee).normalize()
      low.subVectors(knee, foot).normalize()
      lay(`leg${s}`, hip, up, side)
      lay(`shin${s}`, knee, low, side)
      lay(`knee${s}`, knee, u.addVectors(up, low).normalize(), side)
      put(`foot${s}`, foot, qa)
      v.set(0, 0.022 - J.ankle, -J.ball).applyQuaternion(qa).add(foot)
      put(`toe${s}`, v, qa.multiply(q.setFromAxisAngle(X, l.toe)))
      spots.foot[i].copy(foot)
      spots.knee[i].copy(knee)

      // arm: turned from the shoulder; `hold` draws the hand to a spot
      const r = p.arm[i]
      const sh = a.set(J.sh[i][0] - o * r.shrug * 0.012, J.sh[i][1] - J.chest[1] + r.shrug * 0.04, J.sh[i][2] - J.chest[2]).applyQuaternion(chestQ).add(chest)
      qa.copy(chestQ).multiply(q.setFromAxisAngle(X, r.swing)).multiply(q.setFromAxisAngle(Z, o * r.out)).multiply(q.setFromAxisAngle(Y, o * r.twist))
      qb.copy(qa).multiply(q.setFromAxisAngle(X, r.elbow))
      up.set(0, 1, 0).applyQuaternion(qa)
      low.set(0, 1, 0).applyQuaternion(qb)
      side.copy(X).applyQuaternion(qa)
      const el = mid.copy(sh).addScaledVector(up, -J.upper)
      const wr = b3.copy(el).addScaledVector(low, -J.fore)
      if (r.hold > 0.001) {
        v.set(r.hx, r.hy, r.hz)
        wr.lerp(v, Math.min(1, r.hold))
        u.subVectors(sh, wr)
        const far = (J.upper + J.fore) * 0.995
        let e = u.length()
        if (e > far) { wr.addScaledVector(u, (e - far) / e); e = far }
        e = Math.max(e, 0.06)
        u.normalize()
        // the elbow stays on the side where the free arm has it
        side.crossVectors(u, el.sub(sh)).normalize()
        if (side.lengthSq() < 0.5) side.copy(X)
        const [kk, hh] = hinge(sh, u, J.upper, J.fore, e)
        away.crossVectors(side, u)
        el.copy(sh).addScaledVector(u, -kk).addScaledVector(away, hh)
        up.subVectors(sh, el).normalize()
        low.subVectors(el, wr).normalize()
        side.crossVectors(up, low)
        if (side.lengthSq() < 1e-6) side.copy(X); else side.normalize()
        m.makeBasis(side, low, v.crossVectors(side, low))
        qb.setFromRotationMatrix(m)
      }
      lay(`arm${s}`, sh, up, side)
      lay(`fore${s}`, el, low, side)
      lay(`elbow${s}`, el, u.addVectors(up, low).normalize(), side)
      qb.multiply(q.setFromAxisAngle(Y, o * r.wrist)).multiply(q.setFromAxisAngle(Z, -o * r.bend))
      put(`hand${s}`, wr, qb)
      spots.hand[i].copy(wr)
      spots.shoulder[i].copy(sh)
      v.set(0, -0.062 * J.hand, 0).applyQuaternion(qb).add(wr)
      const prop = Math.max(0.0001, r.prop)
      put(`prop${s}`, v, J.flat ? chestQ : qb, size.setScalar(prop))
      put(`fing${s}`, v, qb.multiply(q.setFromAxisAngle(Z, -o * r.curl * 1.75)))
    }
  }
  return { solve, spots }
}

/** Where every bone is while the body is modelled. */
export function bindRig(J) {
  const at = {}
  const still = new Quaternion()
  const put = (name, p, turn = still) => { at[name] = new Matrix4().compose(new Vector3(...p), turn, one) }
  for (const n of ['hips', 'belly', 'chest', 'neck', 'head', 'jaw']) put(n, J[n])
  for (let i = 0; i < 2; i++) {
    const s = S[i]
    const arm = new Quaternion().setFromAxisAngle(Z, (i ? 1 : -1) * APART)
    for (const n of ['eye', 'lid', 'low']) at[n + s] = new Matrix4().makeScale(...J.eyeSize).setPosition(...J.eye[i])
    put(`brow${s}`, J.brow[i]); put(`lip${s}`, J.lip[i])
    put(`arm${s}`, J.sh[i], arm); put(`elbow${s}`, J.el[i], arm); put(`fore${s}`, J.el[i], arm); put(`hand${s}`, J.wr[i], arm)
    put(`fing${s}`, J.kn[i], arm); put(`prop${s}`, PROP)
    put(`leg${s}`, J.hip[i]); put(`knee${s}`, J.knee[i]); put(`shin${s}`, J.knee[i]); put(`foot${s}`, J.ank[i])
    put(`toe${s}`, [J.ank[i][0], J.ank[i][1] - J.ankle + 0.022, J.ank[i][2] - J.ball])
  }
  return BONES.map((n) => at[n])
}
