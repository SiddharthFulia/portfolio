// What hangs on a figure and flies behind it: scarves, coat tails, braids,
// straps. A string is a row of points that starts on a bone. It is pulled by
// its weight, by the wind of the run and back to its own shape, and it does
// not go through the body.
import { Quaternion, Vector3 } from 'three'

const STEP = 1 / 120
const v = new Vector3(), d = new Vector3(), q = new Quaternion(), turn = new Quaternion(), home = new Vector3(), from = new Vector3()

/** strings: [{ anchor, first, points, stiff, wind, weight, thick, lively }], bind: matrices, bones */
export default function makeCloth(strings, bind, bones, J) {
  const all = strings.map((s) => {
    const n = s.points.length
    return {
      ...s, n,
      rest: s.points.map((p) => new Vector3(...p).applyMatrix4(bind[s.anchor].clone().invert())),
      way: s.points.map((p, i) => new Vector3(...s.points[Math.min(i + 1, n - 1)]).sub(new Vector3(...s.points[Math.min(i, n - 2)])).normalize()),
      long: s.points.map((p, i) => (i ? new Vector3(...p).distanceTo(new Vector3(...s.points[i - 1])) : 0)),
      p: s.points.map((p) => new Vector3(...p)),
      o: s.points.map((p) => new Vector3(...p)),
      seed: s.first * 1.7,
    }
  })
  let left = 0, time = 0, fresh = true
  const was = new Vector3()

  /** A jolt: everything that hangs is thrown, the lighter ends farther. */
  hang.jolt = (x, y, z) => { for (const s of all) for (let i = 1; i < s.n; i++) { const k = (STEP * i) / (s.n - 1); s.o[i].x -= x * k; s.o[i].y -= y * k; s.o[i].z -= z * k } }
  return hang
  function hang(dt, spots, at, back, speed) {
    const ground = 0.02 - Math.max(0, at.y)
    // the figure itself moves: what hangs stays a little behind
    v.copy(at).sub(was)
    was.copy(at)
    if (v.lengthSq() > 0.6) v.set(0, 0, 0)
    const slipX = v.x, slipY = v.y
    left = Math.min(left + dt, STEP * 6)
    const steps = Math.floor(left / STEP)
    left -= steps * STEP
    time += dt

    for (const s of all) {
      const anchor = bones[s.anchor].matrix
      q.setFromRotationMatrix(anchor)
      const wind = speed * Math.cos(back) * s.wind // none from the front while turned to the player
      if (fresh) s.p.forEach((p, i) => { p.copy(s.rest[i]).applyMatrix4(anchor); s.o[i].copy(p) })
      else if (steps) for (let i = 1; i < s.n; i++) { s.p[i].x -= slipX * 0.7; s.p[i].y -= slipY * 0.7; s.o[i].x -= slipX * 0.7; s.o[i].y -= slipY * 0.7 }
      s.p[0].copy(s.rest[0]).applyMatrix4(anchor)
      s.o[0].copy(s.p[0])
      for (let k = 0; k < steps; k++) {
        for (let i = 1; i < s.n; i++) {
          const p = s.p[i], o = s.o[i], far = i / (s.n - 1)
          const vx = (p.x - o.x) / STEP, vy = (p.y - o.y) / STEP, vz = (p.z - o.z) / STEP
          o.copy(p)
          const beat = time * (5 + speed * 0.75) + s.seed - i * 1.25
          const flap = s.lively * (0.5 + speed * 0.32) * far
          const drag = 3.2
          p.x += (vx * 0.985 + (drag * (0 - vx) + Math.sin(beat) * flap * 3) * STEP) * STEP
          p.y += (vy * 0.985 + (drag * (0 - vy) - 9.8 * s.weight + Math.cos(beat * 0.83) * flap * 3.4) * STEP) * STEP
          p.z += (vz * 0.985 + (drag * (wind - vz)) * STEP) * STEP
          // back to its own shape, the first links more than the end
          home.copy(s.rest[i]).applyMatrix4(anchor)
          p.lerp(home, s.stiff * (1 - far * 0.55))
          if (s.thick) keepOut(p, s, spots, J)
          d.subVectors(p, s.p[i - 1])
          const l = d.length() || 1e-6
          p.copy(s.p[i - 1]).addScaledVector(d, s.long[i] / l)
          if (p.y < ground) p.y = ground
        }
      }
      for (let i = 0; i < s.n - 1; i++) {
        d.subVectors(s.p[i + 1], s.p[i]).normalize()
        from.copy(s.way[i]).applyQuaternion(q)
        turn.setFromUnitVectors(from, d).multiply(q)
        bones[s.first + i].matrix.makeRotationFromQuaternion(turn).setPosition(s.p[i])
      }
    }
    fresh = false
  }
}

// A point outside the head, the trunk and the thighs (`legs`: how thick they are, 1 is slim).
function keepOut(p, s, spots, J) {
  push(p, spots.head, J.big * 0.2 + s.thick, 0.15 * J.big, spots.headQ)
  push(p, spots.chest, J.round + s.thick, 0.02, spots.chestQ)
  push(p, spots.hips, J.round * 1.02 + s.thick, 0, spots.hipsQ)
  if (s.legs) for (let i = 0; i < 2; i++) {
    from.copy(spots.hips).lerp(spots.knee[i], 0.55)
    push(p, from, 0.085 * s.legs + s.thick, 0, null)
    push(p, spots.knee[i], 0.07 * s.legs + s.thick, 0, null)
  }
}
function push(p, at, r, up, turnBy) {
  v.set(0, up, 0)
  if (turnBy) v.applyQuaternion(turnBy)
  v.add(at)
  d.subVectors(p, v)
  const l = d.length()
  if (l < r && l > 1e-5) p.copy(v).addScaledVector(d, r / l)
}
