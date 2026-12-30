// Where the camera of the Scene tab stands: the room a scene's shapes need while
// they move, and the place from which all of it is in the picture, also when the
// scene is turned once around. Node can run it: scripts/test-scene-frame.mjs.

import * as THREE from 'three'

// The forms a scene is built from: class of three.js, its args when a scene
// gives none, and how many steps show its outline (index in args → steps).
export const FORMS = {
  box:          ['BoxGeometry', [1, 1, 1], { 3: 1, 4: 1, 5: 1 }],
  sphere:       ['SphereGeometry', [1, 32, 32], { 1: 16, 2: 16 }],
  icosahedron:  ['IcosahedronGeometry', [1, 0], { 1: 2 }],
  dodecahedron: ['DodecahedronGeometry', [1, 0], { 1: 2 }],
  octahedron:   ['OctahedronGeometry', [1, 0], { 1: 2 }],
  tetrahedron:  ['TetrahedronGeometry', [1, 0], { 1: 2 }],
  torus:        ['TorusGeometry', [1, 0.4, 16, 64], { 2: 8, 3: 24 }],
  torusKnot:    ['TorusKnotGeometry', [1, 0.3, 64, 8], { 2: 64, 3: 6 }],
  cone:         ['ConeGeometry', [1, 2, 32], { 2: 24, 3: 1 }],
  cylinder:     ['CylinderGeometry', [1, 1, 2, 32], { 3: 24, 4: 1 }],
  capsule:      ['CapsuleGeometry', [0.5, 1.4, 8, 16], { 2: 6, 3: 16 }],
  plane:        ['PlaneGeometry', [4, 4], { 2: 1, 3: 1 }],
}

export const LENS = 50                // degrees, upright
const FILL = 0.82                     // how much of the picture the shapes may take
const AROUND = Math.atan2(0.4, 7.2)   // looked at a little from the right ...
const ABOVE = Math.atan2(1.5, Math.hypot(0.4, 7.2)) // ... and from above, like the ready scenes
const HIGH = 0.65                     // flat things are looked down upon

const round = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2)
const TURNS = {
  'spin-y': round.map((a) => [0, a]), 'orbit-center': round.map((a) => [0, a]), 'spin-x': round.map((a) => [a, 0]),
  'spin-xy': round.flatMap((a) => round.filter((_, i) => i % 2).map((b) => [a, b])),
}

/** The outline of one shape wherever its movement takes it: [x, y, z, r], where r
 *  is the circle it makes around an upright line through x, z. */
export function reach({ geometry, args, position: [x, y, z], rotation: [rx, ry, rz], scale, animation }) {
  const [kind, standard, steps] = FORMS[geometry]
  const form = new THREE[kind](...(args ?? standard).map((a, i) => (steps[i] ? Math.min(a, steps[i]) : a)))
  const { position } = form.attributes
  const v = new THREE.Vector3(), turn = new THREE.Matrix4(), angles = new THREE.Euler()
  const grown = animation === 'pulse' ? 1.12 : 1
  const out = []
  for (const [dx, dy] of TURNS[animation] || [[0, 0]]) for (const lift of animation === 'float' ? [-0.08, 0.08] : [0]) {
    turn.makeRotationFromEuler(angles.set(rx + dx, ry + dy, rz))
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      v.set(v.x * scale[0] * grown, v.y * scale[1] * grown + lift, v.z * scale[2] * grown).applyMatrix4(turn)
      if (animation === 'orbit-center') out.push([0, y + v.y, 0, (Math.hypot(x, z) || 1) + Math.hypot(v.x, v.z)])
      else out.push([x + v.x, y + v.y, z + v.z, 0])
    }
  }
  return out.filter((p) => p.every(Number.isFinite))
}

function boxOf(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
  for (const [x, y, z, r] of points) {
    min[0] = Math.min(min[0], x - r); min[1] = Math.min(min[1], y); min[2] = Math.min(min[2], z - r)
    max[0] = Math.max(max[0], x + r); max[1] = Math.max(max[1], y); max[2] = Math.max(max[2], z + r)
  }
  return { min, max, size: max.map((v, i) => v - min[i]) }
}

/** The shapes without the ground they stand on or the wall behind them, if there is something else. */
export function withoutGround(meshes) {
  const all = meshes.map((spec) => { const points = reach(spec); return { spec, points, box: boxOf(points) } }).filter((s) => s.points.length)
  // [the thin side, the two wide ones] of something very flat, or undefined
  const lies = ({ box: { size } }) => [[1, 0, 2], [2, 0, 1], [0, 1, 2]].find(([thin, a, b]) => size[thin] < 0.12 * Math.min(size[a], size[b]))
  const solid = all.filter((s) => !lies(s))
  if (!solid.length) return all
  const rest = boxOf(solid.flatMap((s) => s.points))
  return all.filter((s) => {
    const way = lies(s)
    if (!way) return true
    const [thin, a, b] = way
    const { size, max } = s.box
    const large = size[a] > rest.size[a] && size[b] > rest.size[b] && size[a] * size[b] > 3 * rest.size[a] * rest.size[b]
    const under = thin === 1 && max[1] <= rest.min[1] + 0.15 * rest.size[1]
    return !(large && (s.spec.geometry === 'plane' || under))
  })
}

/** Looks at the shapes once: { target, way, far(aspect) } is what the camera turns
 *  around, the direction it stands in, and how far away. Null without shapes. */
export function frame(meshes) {
  const points = withoutGround(meshes).flatMap((s) => s.points)
  if (!points.length) return null
  const { min, max, size: [w, h, d] } = boxOf(points)
  const cx = (min[0] + max[0]) / 2, cz = (min[2] + max[2]) / 2

  const flat = 1 - Math.min(1, h / (0.35 * Math.min(w, d) || 1))
  const above = ABOVE + (HIGH - ABOVE) * flat
  const s = Math.sin(above), c = Math.cos(above)
  const tan = Math.tan((LENS / 2) * (Math.PI / 180)) * FILL

  // Turned once around, a point makes a circle of radius r at height y. It stays
  // in the picture from these distances on: for its top, its bottom, its sides.
  const rings = points.map(([x, y, z, own]) => [y, Math.hypot(x - cx, z - cz) + own])
  const most = (of) => rings.reduce((m, [y, r]) => Math.max(m, of(y, r)), -Infinity)
  const upper = s + c / tan, lower = c / tan - s
  const top = most((y, r) => y * upper + r * Math.abs(c - s / tan))
  const low = most((y, r) => -y * lower + r * (c + s / tan))
  const cy = (top - low) / (upper + lower) // as much air above as below
  return {
    target: [cx, cy, cz],
    way: [c * Math.sin(AROUND), s, c * Math.cos(AROUND)],
    far: (aspect) => Math.max(top - cy * upper, most((y, r) => (y - cy) * s + r * Math.hypot(c, 1 / (tan * aspect))), 1e-3),
  }
}
