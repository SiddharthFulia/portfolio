// What comes off in a crash: hats, loaves, rolls of paper. Each has a bone of
// its own (h.loose in build.js) that sits on its holder until then, flies, bounces
// on the floor and lies there, clear of the body; with the next run it is back in
// its place.
//
//   { bone, anchor, at,            where it belongs
//     fly: how fast it goes up, spin: [x, y, z], late: seconds after the touch
//     slip: { move: [x, y, z], turn: [x, y, z] },    or it only slips out of place
//     thin: paper and straw fall slowly, rolls: goes on for a while
//     flat: [x, y, z] the axis that points up when it lies, long: … that lies down }
import { Matrix4, Quaternion, Vector3 } from 'three'

const rest = new Matrix4(), back = new Matrix4(), one = new Vector3(1, 1, 1), p = new Vector3(), q = new Quaternion(), turn = new Quaternion(), axis = new Vector3(), d = new Vector3()

// Beside which spot of the body it lands (x towards what was hit), and how far the
// body reaches to the sides there. What comes off is thrown to a free place there, in turns to
// the left and the right. The games look from the `side` they name, so the first goes
// to the other one, not between the eye and the body. After a hit from the side they
// lie across the way and are seen from ahead: there it is behind and before. Where
// the eye is low, the place is past the head or the back, or one would not see it.
const LIES = {
  trip: ({ wall, deep }) => [0, wall - deep - 2.05, 0.36], flip: () => [0, 0, 0.66], splat: ({ wall }) => [0, wall + 1.2, 0.4], plow: () => [-0.32, 0.5, 0.5],
  drop: () => [0, 0.4, 0.62], side: () => [-1, -0.04, 0.38], caught: () => [0, -0.42, 0.6],
}
const CLEAR = 0.45, ROW = [0, 0.36, -0.36] // from the body, and from one to the next
const G = 9.8, SAILS = 1.6, HOP = 0.38, KEEPS = 0.5, ROLLS = 3, STOPS = 7
// How far something gets that starts with one metre a second along the ground, until it lies still.
const travel = ({ fly, thin = 1, rolls }, high) => {
  const dt = 1 / 60, drag = thin < 1 ? Math.exp(-dt * SAILS) : 1
  let y = high, up = fly, v = 1, s = 0
  for (let n = 0; n < 400; n++) {
    up = (up - G * dt * thin) * drag; v *= drag; y += up * dt; s += v * dt
    if (y > 0) continue
    if (up > -0.5) break
    y = 0; up *= -HOP; v *= KEEPS
  }
  return s + v / (rolls ? ROLLS : STOPS)
}

// How high the ground is where it is: what has been hit can be lain on too, and
// nothing rolls or flies into it.
const NEAR = 0.13
const ground = ({ p, v }, floor, { blocks, wall, top = 9, under = 0, deep = 1, side }) => {
  if (!blocks) return floor
  const y = p.y - floor, past = blocks === 'beside' ? p.x * side - wall + NEAR : wall + NEAR - p.z
  if (past < 0 || y < under || (blocks !== 'beside' && (past > deep + 2 * NEAR || Math.abs(p.x) > 0.95))) return floor
  if (y > top * 0.7) return top < 9 ? floor + top : floor
  if (blocks === 'beside') { p.x -= side * past; v.x *= -0.4 } else if (past > deep) { p.z -= deep + 2 * NEAR - past; v.z = -Math.abs(v.z) * 0.4 } else { p.z += past; v.z = Math.abs(v.z) * 0.4 }
  return floor
}

export default function makeLoose(list, bind, bones, rig, contact) {
  let flying = 0
  const all = list.map((it, i) => ({
    ...it, on: true, n: it.fly ? flying++ : 0, size: contact.size(it.bone),
    local: bind[it.anchor].clone().invert().multiply(bind[it.bone]),
    p: new Vector3(), v: new Vector3(), q: new Quaternion(), w: new Vector3(),
  }))
  return {
    get many() { return all.length },
    /** age: seconds since the touch, or -1 when nothing has happened. floor: height or null. sunk: how far the root has fallen */
    update(dt, { kind, age, floor, sunk, side, calm, hit }) {
      if (!all.length) return
      back.copy(rig.matrix).invert()
      for (const l of all) {
        rest.multiplyMatrices(bones[l.anchor].matrix, l.local)
        const out = bones[l.bone].matrix
        if (age < 0) { l.on = true }
        if (age < 0 || age < (l.late ?? 0.02) || calm && !l.slip) { out.copy(rest); continue }
        if (l.slip) {
          // out of its place, with a wobble
          const t = Math.min(1, (age - (l.late ?? 0.02)) / 0.12), k = calm ? 1 : t + Math.sin(age * 21) * Math.exp(-age * 5) * 0.35 * t, { move = [0, 0, 0], turn = [0, 0, 0] } = l.slip
          rest.decompose(p, q, d)
          p.add(d.set(...move).multiplyScalar(k).applyQuaternion(q))
          q.multiply(l.q.setFromAxisAngle(axis.set(...turn).normalize(), Math.hypot(...turn) * k))
          out.compose(p, q, one)
          continue
        }
        if (l.on) {
          l.on = false
          l.sunk = sunk
          rest.premultiply(rig.matrix).decompose(l.p, l.q, d)
          const lies = LIES[kind]?.(hit), o = (l.n % 2 ? -1 : 1) * (kind === 'side' ? 1 : -side)
          if (lies) {
            const [x, z, wide] = lies, off = o * (wide + CLEAR + l.size), row = ROW[(l.n >> 1) % 3], far = travel(l, Math.max(0, -contact.under(l.bone, floor)))
            l.v.set((x * side + (kind === 'side' ? row : off) - l.p.x) / far, l.fly, (z + (kind === 'side' ? off : row) - l.p.z) / far)
          } else l.v.set(o * (0.6 + 0.15 * l.n), l.fly, 0.05)
          l.w.set(...(l.spin ?? [3, 2, 1]))
        }
        const falls = floor !== null, thin = l.thin ?? 1 // paper sails
        l.v.y -= G * dt * thin
        if (thin < 1) l.v.multiplyScalar(Math.exp(-dt * SAILS))
        l.p.addScaledVector(l.v, dt)
        l.p.y += l.sunk - sunk // the root falls, it does not
        l.sunk = sunk
        const w = l.w.length()
        if (w > 0.01) l.q.premultiply(q.setFromAxisAngle(axis.copy(l.w).divideScalar(w), w * dt))
        out.compose(l.p, l.q, one).premultiply(back)
        if (!falls) continue
        const deep = contact.under(l.bone, ground(l, floor, hit))
        if (deep <= 0) continue
        l.p.y += deep
        if (l.v.y < -0.5) { l.v.y *= -HOP; l.v.x *= KEEPS; l.v.z *= KEEPS; l.w.multiplyScalar(0.6) } else if (l.v.y <= 0) { // else a corner has touched on the way up
          // it lies: what is round rolls on for a while, the rest settles
          l.v.y = 0
          l.v.multiplyScalar(Math.exp(-dt * (l.rolls ? ROLLS : STOPS))); l.w.multiplyScalar(Math.exp(-dt * (l.rolls ? ROLLS : 7)))
          const own = l.flat ?? l.long
          if (own) {
            d.set(...own).applyQuaternion(l.q)
            if (l.flat) axis.set(0, d.y < 0 ? -1 : 1, 0); else axis.set(d.x, 0, d.z).normalize()
            turn.setFromUnitVectors(d, axis)
            l.q.premultiply(q.identity().slerp(turn, 1 - Math.exp(-dt * (l.rolls && l.flat ? 4 : 11))))
          }
        }
        out.compose(l.p, l.q, one).premultiply(back)
      }
    },
  }
}
