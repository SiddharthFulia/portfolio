// What comes off in a crash: hats, loaves, rolls of paper. Each has a bone of
// its own (h.loose in build.js) that sits on its holder until then, flies, bounces
// on the floor and lies there; with the next run it is back in its place.
//
//   { bone, anchor, at,            where it belongs
//     fly: [up, along], spin: [x, y, z], late: seconds after the touch
//     slip: { move: [x, y, z], turn: [x, y, z] },    or it only slips out of place
//     swing: how far it wobbles before it rests }
import { Matrix4, Quaternion, Vector3 } from 'three'

const rest = new Matrix4(), back = new Matrix4(), one = new Vector3(1, 1, 1), p = new Vector3(), q = new Quaternion(), axis = new Vector3(), d = new Vector3()
const WAY = { trip: [0, -1], flip: [0, 0.5], splat: [0, 0.55], plow: [0.3, -0.5], drop: [0, 0.6], side: [-0.8, 0.1], caught: [0, -0.3], plunge: [0, 0.05], brink: [0, 0.05] }

export default function makeLoose(list, bind, bones, rig, contact) {
  const all = list.map((it, i) => ({
    ...it, i, on: true, old: 0,
    local: bind[it.anchor].clone().invert().multiply(bind[it.bone]),
    p: new Vector3(), v: new Vector3(), q: new Quaternion(), w: new Vector3(),
  }))
  return {
    get many() { return all.length },
    home() { for (const l of all) { l.on = true; l.old = 0 } },
    /** age: seconds since the touch, or -1 when nothing has happened. floor: height or null. sunk: how far the root has fallen */
    update(dt, { kind, age, floor, sunk, side, calm }) {
      if (!all.length) return
      back.copy(rig.matrix).invert()
      for (const l of all) {
        rest.multiplyMatrices(bones[l.anchor].matrix, l.local)
        const out = bones[l.bone].matrix
        if (age < 0) { l.on = true; l.old = 0 }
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
          const [x, z] = WAY[kind] ?? [0, 0], [up, along] = l.fly, odd = ((l.i * 0.618 + 0.3) % 1) - 0.5
          l.v.set(x * side * along + odd * 1.3, up, z * along + odd * 0.4)
          l.w.set(...(l.spin ?? [3, 2, 1]))
        }
        const falls = floor !== null, thin = l.thin ?? 1 // paper sails
        l.v.y -= 9.8 * dt * thin
        if (thin < 1) l.v.multiplyScalar(Math.exp(-dt * 1.6))
        l.p.addScaledVector(l.v, dt)
        l.p.y += l.sunk - sunk // the root falls, it does not
        l.sunk = sunk
        const w = l.w.length()
        if (w > 0.01) l.q.premultiply(q.setFromAxisAngle(axis.copy(l.w).divideScalar(w), w * dt))
        out.compose(l.p, l.q, one).premultiply(back)
        if (!falls) continue
        const deep = contact.under(l.bone, floor)
        if (deep <= 0) continue
        l.p.y += deep
        if (l.v.y < -0.5) { l.v.y *= -0.38; l.v.x *= 0.7; l.v.z *= 0.7; l.w.multiplyScalar(0.6) } else {
          // it lies: what is round rolls on for a while, the rest settles
          l.v.y = 0
          const slow = Math.exp(-dt * (l.rolls ? 1.4 : 6))
          l.v.multiplyScalar(slow); l.w.multiplyScalar(Math.exp(-dt * (l.rolls ? 1.4 : 7)))
        }
        out.compose(l.p, l.q, one).premultiply(back)
      }
    },
  }
}
