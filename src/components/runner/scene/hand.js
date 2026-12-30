// The great hands of this world, out of soft shapes (arcade/runner/solid.js).
// In lengths of a hand: the wrist is at 0, the fingers go up (+y), the palm looks
// at the viewer (+z), the thumb is on the right. No three.js in here.
//
//   carve('bowl')   an open hand that carries something, on an upright arm
//   carve('reach')  an arm that leans over, one finger stretched out
//   → { position, normal, shade, index }     shade: 0 deep in a fold … 1 free
import { ball, chain, egg, fewer, limb, skinOf } from '../../arcade/runner/solid.js'

const { cos, sin } = Math
const RAD = Math.PI / 180
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

// index, middle, ring, little: knuckle, the three bones, thickness
const FINGERS = [
  { at: [0.150, 0.445, 0.0], long: [0.205, 0.130, 0.095], r: 0.0530 },
  { at: [0.050, 0.475, -0.012], long: [0.230, 0.150, 0.100], r: 0.0545 },
  { at: [-0.050, 0.455, -0.008], long: [0.210, 0.140, 0.098], r: 0.0520 },
  { at: [-0.142, 0.405, 0.006], long: [0.160, 0.100, 0.085], r: 0.0450 },
]

// spread: degrees to the side; bends: degrees towards the palm at the three joints
function finger({ at, long, r }, spread, bends) {
  let a = 0
  const s = spread * RAD, points = [[...at, r * 1.1]]
  let p = at
  bends.forEach((b, i) => {
    a += b * RAD
    p = add(p, [sin(s) * cos(a), cos(s) * cos(a), sin(a)], long[i])
    points.push([...p, r * [0.96, 0.88, 0.76][i]])
  })
  // joints are a little thicker than what is between them, and the tip is soft
  const joints = points.slice(1, 3).map(([x, y, z, q]) => ball(0, [x, y, z], q * 1.07, 0.05))
  return [...chain(0, points, 0.05), ...joints]
}

const thumb = (points) => chain(0, points, 0.07)

function palm() {
  return [
    egg(0, [0.0, 0.25, -0.005], [0.178, 0.255, 0.082], 0.05),
    ...FINGERS.map(({ at, r }) => limb(0, [at[0] * 0.42, 0.06, -0.012], at, 0.066, r * 1.16, 0.06)),
    egg(0, [0.105, 0.165, 0.055], [0.082, 0.155, 0.066], 0.07, [0, 0, -0.42]),   // ball of the thumb
    egg(0, [-0.105, 0.150, 0.042], [0.062, 0.150, 0.056], 0.07),                 // the other side
    egg(0, [0.0, 0.405, 0.036], [0.160, 0.052, 0.046], 0.05),                    // under the fingers
  ]
}

const turnX = (a) => { const c = cos(a), s = sin(a); return ([x, y, z]) => [x, y * c - z * s, y * s + z * c] }
const turnZ = (a) => { const c = cos(a), s = sin(a); return ([x, y, z]) => [x * c - y * s, x * s + y * c, z] }

const POSES = {
  // Palm up and a little to the viewer, the fingers round what it carries.
  bowl: {
    fingers: [[10, [16, 26, 20]], [2, [10, 24, 20]], [-7, [13, 26, 20]], [-17, [20, 28, 22]]],
    thumb: [[0.09, 0.08, 0.02, 0.074], [0.245, 0.235, 0.085, 0.062], [0.335, 0.375, 0.165, 0.054], [0.365, 0.475, 0.250, 0.041]],
    turn: [turnX(-62 * RAD)],
    arm: [[0, -2.7, 0.10, 0.205], [0, -1.2, 0.05, 0.19], [0, -0.30, 0.02, 0.118], [0, -0.02, -0.01, 0.104]],
  },
  // One finger stretched out, the others at rest. The arm bows to the side of the thumb.
  reach: {
    fingers: [[3, [3, 7, 6]], [0, [24, 30, 20]], [-3, [36, 38, 26]], [-9, [40, 38, 28]]],
    thumb: [[0.09, 0.08, 0.03, 0.074], [0.215, 0.235, 0.110, 0.061], [0.262, 0.380, 0.160, 0.053], [0.262, 0.490, 0.185, 0.041]],
    turn: [turnX(0)],
    arm: [[2.05, -1.72, -0.2, 0.27], [1.15, -1.66, -0.12, 0.235], [0.52, -1.42, -0.06, 0.205], [0.16, -0.95, -0.02, 0.175], [0.02, -0.34, 0, 0.118], [0, -0.02, 0, 0.104]],
  },
}

const CELLS = { bowl: 0.03, reach: 0.028, far: 0.055 }

export default function carve(which, cell = CELLS[which]) {
  const name = which === 'far' ? 'bowl' : which
  const { fingers, thumb: t, turn, arm } = POSES[name]
  const go = (p) => turn.reduce((q, f) => f(q), p)
  // the shapes of the hand are turned as a whole: ask them at the place turned back
  const back = name === 'bowl' ? turnX(62 * RAD) : (p) => p
  const hand = [...palm(), ...thumb(t), ...fingers.flatMap(([s, b], i) => finger(FINGERS[i], s, b))].map((s) => {
    if (name !== 'bowl') return s
    const { box: b, d } = s, corners = []
    for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) corners.push(go([x, y, z]))
    return {
      ...s,
      d: (x, y, z) => d(...back([x, y, z])),
      box: [0, 1, 2].map((i) => Math.min(...corners.map((c) => c[i]))).concat([0, 1, 2].map((i) => Math.max(...corners.map((c) => c[i])))),
    }
  })
  const shapes = [...hand, ...chain(0, arm, 0.12)]
  const skin = skinOf({ shapes, cell })
  const out = fewer(skin, 0.3, 0.965)
  const n = out.pos.length / 3, shade = new Float32Array(n), { guess } = skin
  for (let i = 0; i < n; i++) {
    const [x, y, z] = out.pos.slice(i * 3, i * 3 + 3), [a, b, c] = out.nor.slice(i * 3, i * 3 + 3)
    let open = 0
    for (const h of [0.05, 0.11, 0.2]) open += Math.min(1, Math.max(0, guess(x + a * h, y + b * h, z + c * h) / h)) / 3
    shade[i] = open
  }
  return { position: new Float32Array(out.pos), normal: new Float32Array(out.nor), shade, index: new Uint32Array(out.idx) }
}
