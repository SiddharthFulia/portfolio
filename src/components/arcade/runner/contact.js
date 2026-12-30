// Keeps a figure above the floor and on this side of what it has run into,
// whoever it is and whatever they carry. The corners that stick out farthest
// are picked once from the modelled body; while a hit runs, the pose gives way
// until none of them is inside: feet and hands by themselves, the trunk as one,
// and a back with a load on it lies less flat.
//
//   const contact = makeContact({ geometry, bind, bones, spots, solve, rig })
//   contact.settle(pose, floor, hit)    floor: its height in the root's space
//   contact.lowest(bone…)               for loose things
import { Matrix4, Vector3 } from 'three'
import { B, BONES } from './joints'

const TRUNK = 0, CHEST = 1, ARMS = 2, LEGS = 4, HEAD = 6, OTHER = 7
const group = (bone) => {
  const n = BONES[bone]
  if (!n || /^prop/.test(n)) return OTHER
  if (/^(hips|belly|leg)/.test(n)) return TRUNK
  if (/^(elbow|fore|hand|fing)/.test(n)) return ARMS + (n.endsWith('R') ? 1 : 0)
  if (/^(knee|shin|foot|toe)/.test(n)) return LEGS + (n.endsWith('R') ? 1 : 0)
  return /^(arm|chest|neck)/.test(n) ? CHEST : HEAD
}
const { max, min, abs, sign, sqrt, cos, sin, PI } = Math
const BIG = new Set(['hips', 'belly', 'chest', 'head'].map((n) => B[n]))
const m = new Matrix4(), v = new Vector3()

// Directions spread evenly over a ball.
const around = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - ((i + 0.5) / n) * 2, s = sqrt(1 - y * y), a = i * PI * (3 - sqrt(5)); return [cos(a) * s, y, sin(a) * s] })
const FEW = around(26), MANY = around(90)

export default function makeContact({ geometry, bind, bones, spots, solve, rig }) {
  const P = geometry.attributes.position.array, I = geometry.attributes.skinIndex.array, W = geometry.attributes.skinWeight.array
  const of = new Map()
  for (let i = 0; i < P.length / 3; i++) {
    let k = 0
    for (let j = 1; j < 4; j++) if (W[i * 4 + j] > W[i * 4 + k]) k = j
    const b = I[i * 4 + k]
    if (!of.has(b)) of.set(b, [])
    of.get(b).push(i)
  }
  const picked = []
  for (const [b, list] of of) {
    const found = new Set()
    for (const [x, y, z] of BIG.has(b) ? MANY : FEW) {
      let best = -1e9, who = 0
      for (const i of list) { const d = P[i * 3] * x + P[i * 3 + 1] * y + P[i * 3 + 2] * z; if (d > best) { best = d; who = i } }
      found.add(who)
    }
    for (const i of found) picked.push({ bone: b, group: group(b), x: P[i * 3], y: P[i * 3 + 1], z: P[i * 3 + 2], i: [0, 1, 2, 3].map((j) => I[i * 4 + j]), w: [0, 1, 2, 3].map((j) => W[i * 4 + j]) })
  }
  const body = picked.filter((p) => p.group < OTHER), others = Map.groupBy ? Map.groupBy(picked.filter((p) => p.bone >= BONES.length), (p) => p.bone) : picked.filter((p) => p.bone >= BONES.length).reduce((a, p) => { if (!a.has(p.bone)) a.set(p.bone, []); a.get(p.bone).push(p); return a }, new Map())
  const back = bind.map((b) => b.clone().invert()), now = bind.map(() => new Float32Array(16))
  const place = (b) => { m.multiplyMatrices(bones[b].matrix, back[b]); now[b].set(m.elements) }

  // Where a corner is, in the root's space.
  const at = (p) => {
    let x = 0, y = 0, z = 0
    for (let j = 0; j < 4; j++) {
      const w = p.w[j]
      if (!w) continue
      const e = now[p.i[j]]
      x += w * (e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12]); y += w * (e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13]); z += w * (e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14])
    }
    return v.set(x, y, z).applyMatrix4(rig.matrix)
  }
  // How deep each group is: under the floor, past the front of the thing, above its lower edge.
  const down = new Float32Array(7), into = new Float32Array(7), over = new Float32Array(7)
  const reach = new Float32Array(7) // from the hips to the deepest corner, along the ground
  const hip = new Vector3()
  const measure = (floor, hit, n) => {
    for (let b = 0; b < BONES.length; b++) place(b)
    hip.copy(spots.hips).applyMatrix4(rig.matrix)
    down.fill(-9); into.fill(-9); over.fill(0)
    const { wall, blocks, side = 1, top = 9, under = 0 } = hit, far = wall - hit.deep, ramp = hit.ramp ?? 0
    for (const p of body) {
      const q = at(p), g = p.group, y = q.y - floor
      if (-y > down[g]) { down[g] = -y; reach[g] = Math.hypot(q.x - hip.x, q.z - hip.z) }
      if (blocks === 'over') { // they fly over it: the ground climbs to its top and down again
        if (abs(q.x) > 0.95 || y > top) continue
        const out = max(q.z - wall, far - q.z)
        if (out > ramp) continue
        if (ramp < 0.01 && g >= LEGS && g < HEAD && wall - q.z < top - y) { into[g] = max(into[g], wall - q.z); continue }
        const k = ramp && out > 0 ? 1 - out / ramp : 1
        down[g] = max(down[g], top * k * k * (3 - 2 * k) - y)
      } else if (blocks === 'ahead' || blocks === 'beside') {
        if (y < under || y > top) continue
        const past = blocks === 'ahead' ? wall - q.z : side * q.x - wall
        if (past <= 0) { into[g] = max(into[g], past); continue }
        // arms and legs leave it on the nearest side
        const quick = g >= ARMS && g < HEAD && n < 3
        if (quick && under && y - under < past) over[g] = max(over[g], y - under)
        else if (quick && top < 9 && top - y < past) down[g] = max(down[g], top - y)
        else into[g] = max(into[g], past)
      }
    }
  }
  const lean = (pitch, by) => pitch - sign(pitch) * min(by, abs(pitch))

  return {
    settle(pose, floor, hit, pressed = () => {}) {
      const b = pose.body
      for (let n = 0; n < 5; n++) {
        measure(floor, hit, n)
        const low = max(...down), far = max(...into)
        if (low < 0.003 && far < 0.003 && max(over[2], over[3], over[4], over[5]) < 0.003) return
        // which way "out of the wall" is for a figure that has turned
        const c = cos(b.spin), s = sin(b.spin), nx = hit.blocks === 'beside' ? -(hit.side ?? 1) : 0, nz = hit.blocks === 'beside' ? 0 : 1, ox = nx * c - nz * s, oz = (nx * s + nz * c) / (1 - b.press)
        const hips = max(0, down[TRUNK]), more = max(0, down[CHEST] - hips), flat = min(1, abs(b.pitch) / 0.9)
        // what lies far from the hips is lifted by the back, what lies near them with the hips
        const bend = flat * min(1, max(0, reach[CHEST] - 0.1) / 0.2), by = more / max(0.25, reach[CHEST])
        const nod = max(0, down[HEAD] - hips - more), bent = flat * min(1, max(0, abs(b.headPitch) - 0.7) / 0.3) // the head gives way first, then the back
        if (nod > 0) { b.headPitch = lean(b.headPitch, nod * bent * 2.2); b.pitch = lean(b.pitch, nod * flat * (1.1 - 0.7 * bent)); b.hy += nod * (1 - flat) }
        b.hy += hips + more * (1 - bend)
        if (more > 0) { b.pitch = lean(b.pitch, by * bend); b.hipPitch = lean(b.hipPitch, by * bend * 0.4) }
        const push = max(0, into[TRUNK], into[CHEST], into[HEAD])
        b.hx += ox * push; b.hz += oz * push
        for (let i = 0; i < 2; i++) {
          const l = pose.leg[i], r = pose.arm[i], lift = max(0, down[LEGS + i]) - over[LEGS + i], out = max(0, into[LEGS + i]), up = max(0, down[ARMS + i]) - over[ARMS + i], off = max(0, into[ARMS + i])
          l.y += lift; l.x += ox * out; l.z += oz * out
          if (up || off > 0) { const h = spots.hand[i]; r.hold = 1; r.hx = h.x + ox * (off + push); r.hy = h.y + up + (hips + more * (1 - bend)) * 0.5; r.hz = h.z + oz * (off + push) }
        }
        solve(pose)
        pressed()
      }
      measure(floor, hit, 9)
      const low = max(...down), far = max(...into)
      if (low > 0.001) rig.position.y += low
      if (far > 0.001) { if (hit.blocks === 'beside') rig.position.x -= (hit.side ?? 1) * far; else rig.position.z += far }
      rig.updateMatrix()
    },
    /** How deep a loose or hanging part is under `floor`, below 0 is above it. */
    under(bone, floor) {
      const list = others.get(bone)
      if (!list) return -1
      let d = -9
      for (const p of list) { for (const i of p.i) place(i); d = max(d, floor - at(p).y) }
      return d
    },
    /** Lifts what hangs on a figure until it lies on the floor, and out of the wall. */
    lay(floor, { blocks, wall, under = 0, top = 9 }) {
      for (const [bone, list] of others) {
        const e = bones[bone].matrix.elements, d = this.under(bone, floor)
        if (d > 0.002) e[13] += d
        if (blocks !== 'ahead') continue
        let past = 0
        for (const p of list) { const q = at(p), y = q.y - floor; if (y > under && y < top) past = max(past, min(wall - q.z, under ? y - under : 9)) }
        if (past > 0.002) { if (under) e[13] -= past; else e[14] += past / rig.scale.z }
      }
    },
  }
}
