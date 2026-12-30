// What lies on the track. A shape tells what to do: red and cream lies low, jump;
// yellow arrows hang down, slide. Every place has its own two of each kind.
import { CylinderGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, MeshPhongMaterial, Object3D } from 'three'
import brush from './brush'
import { CONCRETE, IRON, PLAIN, WOOD } from './grain'
import paint from './paint'
import { moved, random } from './places/parts'

const TOMATO = '#e2442a', CREAM = '#fbf0da', AMBER = '#ffb629', INK = '#1b2630', LAMP = '#ffc04d'

// Slanting stripes on a board that looks at the runner.
function stripes(b, x, y, z, w, h, one, two, n = 6) {
  const step = w / n, lean = h * 0.7
  for (let i = -1; i <= n; i++) {
    const cut = (v) => Math.max(-w / 2, Math.min(w / 2, v)), l = -w / 2 + i * step
    const p = [x + cut(l), y, z], q = [x + cut(l + step), y, z], t = [x + cut(l + step + lean), y + h, z], u = [x + cut(l + lean), y + h, z]
    if (q[0] - p[0] < 0.001 && t[0] - u[0] < 0.001) continue
    b.look((i + 8) % 2 ? one : two, { glow: 0.22, gloss: 0.12 }).face(p, q, t, u)
  }
}
const blinker = (b, x, y, z) => { b.look(INK).post(x, y, z, 0.06, 0.06, 8); b.look(LAMP, { glow: 1.6 }).ball(x, y + 0.13, z, 0.09, 8) }

// Arrows that point down: go under here.
function down(b, y, z, w, n = 3) {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n), k = 0.19
    b.look(AMBER, { glow: 0.75 }).face([x - k, y + 0.3, z], [x, y + 0.06, z], [x, y + 0.24, z], [x - k, y + 0.48, z]).face([x, y + 0.06, z], [x + k, y + 0.3, z], [x + k, y + 0.48, z], [x, y + 0.24, z])
  }
}

const LOW = [
  (b) => { // a barrier in front of new sleepers
    const r = random(3)
    for (const [y, n, dx] of [[0, 4, 0], [0.17, 3, 0.04], [0.34, 2, -0.03]]) for (let i = 0; i < n; i++) b.look(i % 2 ? '#8a6546' : '#77563b', { on: WOOD, per: 0.5 }).soft(dx + (r() - 0.5) * 0.06, y, -0.12 - (n - 1) * 0.13 + i * 0.27, 1.62, 0.165, 0.24, 0.025)
    for (const s of [-0.72, 0.72]) b.look('#33454d', { on: IRON }).soft(s, 0, 0.56, 0.1, 0.66, 0.1, 0.02).soft(s, 0, 0.56, 0.12, 0.06, 0.5, 0.02)
    b.look(CREAM).soft(0, 0.2, 0.62, 1.72, 0.17, 0.05, 0.015).soft(0, 0.43, 0.62, 1.72, 0.2, 0.05, 0.015)
    stripes(b, 0, 0.215, 0.648, 1.68, 0.14, TOMATO, CREAM); stripes(b, 0, 0.445, 0.648, 1.68, 0.17, TOMATO, CREAM)
    blinker(b, -0.72, 0.64, 0.6); blinker(b, 0.72, 0.64, 0.6)
  },
  (b) => { // a drum of rope, lying on its side
    b.look('#b9834f', { on: WOOD, per: 0.6 }).turned(0, 0, 0, [[0, 0], [0.84, 0], [0.86, 0.03], [0.86, 0.1], [0.84, 0.13], [0.5, 0.13]], 22)
    b.look('#e8d5ab', { on: WOOD, per: 2.4 }).turned(0, 0.12, 0, [[0.7, 0], [0.74, 0.04], [0.7, 0.085], [0.74, 0.13], [0.7, 0.17], [0.74, 0.21], [0.7, 0.25], [0.74, 0.29], [0.7, 0.33]], 22)
    b.look('#b9834f', { on: WOOD, per: 0.6 }).turned(0, 0.45, 0, [[0.5, 0], [0.84, 0], [0.86, 0.03], [0.86, 0.12], [0.84, 0.15], [0.16, 0.15], [0.14, 0.05]], 22)
    b.look('#5a3d26').turned(0, 0.5, 0, [[0.14, 0], [0, 0]], 12)
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, c = Math.PI * 2 / 14; b.look(i % 2 ? TOMATO : CREAM, { glow: 0.2 }).turned(0, 0.48, 0, [[0.872, 0], [0.872, 0.1]], 2, a, a + c) }
    blinker(b, -0.5, 0.6, 0.3); blinker(b, 0.5, 0.6, 0.3)
  },
  (b) => { // a pipe across the track, with its wheel
    b.at(moved(0, 0.3, 0), () => {
      b.look('#3f86a6', { on: PLAIN, gloss: 0.4 }).at(new Matrix4().makeRotationZ(Math.PI / 2), () => {
        b.turned(0, -0.92, 0, [[0.2, 0], [0.2, 1.84]], 16)
        b.look(CREAM, { gloss: 0.3 }); for (const y of [-0.92, -0.5, 0.38, 0.8]) b.turned(0, y, 0, [[0.2, 0], [0.3, 0], [0.31, 0.02], [0.31, 0.1], [0.3, 0.12], [0.2, 0.12]], 16)
      })
    })
    b.look('#8d9499', { on: CONCRETE }).soft(-0.62, -0.06, 0, 0.3, 0.2, 0.6, 0.03).soft(0.62, -0.06, 0, 0.3, 0.2, 0.6, 0.03)
    b.look(CREAM).soft(0, 0.14, 0.34, 1.7, 0.26, 0.05, 0.015)
    stripes(b, 0, 0.155, 0.368, 1.66, 0.23, TOMATO, CREAM)
    b.look(INK).post(0, 0.45, 0, 0.05, 0.16, 8)
    b.look(TOMATO, { glow: 0.25 }).pipe(Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * Math.PI * 2) * 0.24, 0.61, Math.sin((i / 16) * Math.PI * 2) * 0.24]), 0.035, 6)
    for (const a of [0, Math.PI / 2]) b.pipe([[Math.cos(a) * 0.24, 0.61, Math.sin(a) * 0.24], [-Math.cos(a) * 0.24, 0.61, -Math.sin(a) * 0.24]], 0.022, 5)
    blinker(b, -0.74, 0.5, 0.2); blinker(b, 0.74, 0.5, 0.2)
  },
]

const HIGH = [
  (b) => { // a signal bridge over one track
    b.look('#2c4a52', { on: IRON, per: 0.4 })
    for (const s of [-0.94, 0.94]) { b.soft(s, 0, 0, 0.13, 2.62, 0.16, 0.025).soft(s, 0, 0, 0.26, 0.12, 0.34, 0.02); b.look('#d0a050', { gloss: 0.4 }).ball(s, 2.68, 0, 0.1, 8); b.look('#2c4a52', { on: IRON, per: 0.4 }) }
    b.soft(0, 2.42, 0, 2, 0.14, 0.2, 0.02).soft(0, 1.72, 0, 1.9, 0.08, 0.1, 0.015)
    b.look(INK).soft(0, 0.98, 0.02, 1.72, 1.3, 0.14, 0.05)
    b.look(AMBER, { glow: 0.35 }).box(0, 1.0, 0.1, 1.66, 0.045, 0.02, 'b').box(0, 2.2, 0.1, 1.66, 0.045, 0.02, 'b')
    down(b, 1.06, 0.1, 1.56); down(b, 1.36, 0.1, 1.56)
    for (const x of [-0.5, 0, 0.5]) { b.look('#39464f').turned(x, 1.98, 0.09, [[0.13, -0.13], [0.13, 0.13]], 10); b.look(LAMP, { glow: 1.6 }).ball(x, 1.99, 0.12, 0.1, 8) }
  },
  (b) => { // painters' staging, a cloth hanging from it
    b.look('#f3e7d0', { on: IRON, per: 0.4 })
    for (const s of [-0.94, 0.94]) b.soft(s, 0, -0.1, 0.09, 2.75, 0.09, 0.02).soft(s, 0, 0.4, 0.09, 2.2, 0.09, 0.02).box(s, 1.15, 0.15, 0.06, 0.06, 0.5, '')
    b.look('#b9834f', { on: WOOD, per: 0.6 }).soft(0, 2.16, 0.14, 2.06, 0.08, 0.74, 0.02)
    b.look('#33454d').box(0, 2.62, -0.1, 1.9, 0.05, 0.05, '')
    const fold = (x) => Math.sin(x * 9) * 0.045
    b.look('#26343e', { on: PLAIN, sway: 0.012 }).sheet([0, 1].map((k) => Array.from({ length: 13 }, (_, i) => { const x = -0.88 + (i / 12) * 1.76; return [x, k ? 2.18 : 0.98 + Math.sin(x * 5) * 0.025, 0.47 + fold(x) * (k ? 0.4 : 1)] })), false)
    b.look(AMBER, { glow: 0.45 }).box(0, 1.03, 0.525, 1.68, 0.05, 0.012, 'b')
    down(b, 1.12, 0.54, 1.56); down(b, 1.44, 0.54, 1.56)
    for (const [x, hue] of [[-0.6, TOMATO], [-0.3, '#3f8fa8'], [0.55, CREAM]]) b.look('#b8c0c4', { gloss: 0.3 }).turned(x, 2.24, 0.2, [[0.1, 0], [0.12, 0.22]], 9).look(hue, { glow: 0.2 }).turned(x, 2.44, 0.2, [[0.122, 0], [0.122, 0.03], [0, 0.03]], 9)
  },
  (b) => { // an air duct that hangs too low
    b.look('#7f97a6', { on: IRON, per: 0.4, gloss: 0.3 }).soft(0, 1.24, 0, 1.94, 0.92, 0.9, 0.06)
    b.look('#5d7482', { on: IRON, per: 0.4 }); for (const x of [-0.9, 0, 0.9]) b.soft(x, 1.2, 0, 0.09, 1, 0.98, 0.02)
    for (const s of [-0.7, 0.7]) for (const z of [-0.3, 0.3]) b.box(s, 2.1, z, 0.04, 2.4, 0.04, 'd')
    b.look(INK).soft(0, 0.98, 0.5, 1.78, 0.94, 0.07, 0.03)
    b.look(AMBER, { glow: 0.45 }).box(0, 1.0, 0.54, 1.7, 0.045, 0.012, 'b').box(0, 1.84, 0.54, 1.7, 0.045, 0.012, 'b')
    down(b, 1.07, 0.545, 1.56); down(b, 1.36, 0.545, 1.56)
    b.look('#ffe2ad', { glow: 1.4 }).box(0, 1.22, 0.1, 1.5, 0.03, 0.3, '')
  },
]

const spot = new Object3D(), gone = new Matrix4().makeScale(0, 0, 0)

function crowd(scene, geometry, material, most, shadow = true) {
  const mesh = new InstancedMesh(geometry, material, most)
  mesh.frustumCulled = false
  mesh.castShadow = shadow
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.count = 0
  scene.add(mesh)
  return mesh
}

export default function makeThings(stage, grain) {
  const { scene } = stage
  const material = paint(stage, grain, { air: '#4f7689', power: 0 })
  const blocks = [LOW, HIGH].map((kinds) => kinds.map((draw) => { const b = brush(); draw(b); return crowd(scene, b.geometry(), material, 40) }))
  // an old brass token: a thick ring with a raised edge
  const g = brush()
  g.look('#ffffff').turned(0, 0, 0, [[0.095, 0.03], [0.12, 0.045], [0.215, 0.03], [0.235, 0.055], [0.285, 0.055], [0.3, 0.035], [0.3, -0.035], [0.285, -0.055], [0.235, -0.055], [0.215, -0.03], [0.12, -0.045], [0.095, -0.03], [0.095, 0.03]], 18)
  const token = g.geometry().rotateX(Math.PI / 2)
  const brass = stage.bend(new MeshPhongMaterial({ color: '#f0a92c', emissive: '#b06a10', emissiveIntensity: 0.55, specular: '#fff0c0', shininess: 38 }))
  const coins = crowd(scene, token, brass, 160)
  const flying = crowd(scene, token, brass, 24, false)
  const plate = new CylinderGeometry(0.36, 0.36, 0.01, 18), dark = stage.bend(new MeshPhongMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false }))
  const under = crowd(scene, plate, dark, 160, false)
  return {
    blocks, coins, flying, under,
    /** The air of the place, so that far things fade into it. */
    air(world) { material.own.uAir.value.copy(world.now.airSeen); material.own.uNear.value = scene.fog.near; material.own.uFar.value = scene.fog.far; material.own.uSheen.value.copy(world.now.sheen) },
    set(mesh, i, x, y, z, turn = 0, size = 1, tilt = 0) {
      if (size <= 0) { mesh.setMatrixAt(i, gone); return }
      spot.position.set(x, y, z)
      spot.rotation.set(tilt, turn, 0)
      spot.scale.setScalar(size)
      spot.updateMatrix()
      mesh.setMatrixAt(i, spot.matrix)
    },
  }
}

