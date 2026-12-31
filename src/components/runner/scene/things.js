// What is on the path: three obstacles, each with a colour, a shape and a sign of
// its own in every place, and the coins.
//   low   amber: a bar to jump over         arrows up
//   high  blue: a panel to slide under      arrows down
//   wall  rose: a tall block to go round    arrows aside
import { BoxGeometry, CylinderGeometry, DynamicDrawUsage, InstancedMesh, Matrix4, Quaternion, TorusGeometry, Vector3 } from 'three'
import kit from './kit'

export const TINTS = { low: '#ffa62b', high: '#2f9bff', wall: '#ff4d7d' }
const BAR = new BoxGeometry(1, 1, 1)
const DARK = { low: '#3a1c12', high: '#0c1f45', wall: '#3a0d2c' }

// a frame of light round a front, w wide and h high, its foot at y
function frame(b, y, z, w, h, t) {
  b.box(0, y, z, w, t, 0.05, 0.02).box(0, y + h - t, z, w, t, 0.05, 0.02)
  for (const k of [-1, 1]) b.box(k * (w - t) / 2, y, z, t, h, 0.05, 0.02)
}

function chevron(b, x, y, z, s, turn) {
  // two bars that meet in the tip; 0 points up, the turn is against the clock
  const c = Math.cos(turn), n = Math.sin(turn)
  for (const k of [-1, 1]) {
    const mx = k * s * 0.5, my = -s * 0.32, long = Math.hypot(s, s * 0.64)
    b.add(BAR, x + mx * c - my * n, y + mx * n + my * c, z, { turn: [0, 0, turn - k * Math.atan2(0.64, 1)], size: [long + s * 0.2, s * 0.30, 0.05] })
  }
}

function shapes() {
  const make = (kind, draw) => {
    const b = kit()
    draw(b, () => b.look(TINTS[kind], { glow: 1.25 }), () => b.look(DARK[kind], { gloss: 0.35, glow: 0.25 }), () => b.look('#ffffff', { glow: 1.1 }), () => b.look(TINTS[kind], { glow: 0.42, gloss: 0.6 }))
    return b.done()
  }
  return {
    low: make('low', (b, light, dark, white, body) => {
      dark(); b.box(-0.80, 0, 0, 0.2, 0.62, 0.5, 0.05).box(0.80, 0, 0, 0.2, 0.62, 0.5, 0.05)
      body(); b.box(0, 0.13, 0, 1.5, 0.42, 0.34, 0.08)
      light(); b.box(0, 0.555, 0, 1.44, 0.05, 0.36, 0.02).box(0, 0.10, 0.15, 1.44, 0.04, 0.05, 0.015)
      for (const k of [-1, 1]) b.ball(k * 0.80, 0.66, 0, 0.085, 10)
      white(); for (const x of [-0.5, 0, 0.5]) chevron(b, x, 0.415, 0.185, 0.155, 0)
    }),
    high: make('high', (b, light, dark, white, body) => {
      dark(); for (const k of [-1, 1]) b.box(k * 0.92, 0, 0, 0.12, 2.52, 0.26, 0.04)
      light(); for (const k of [-1, 1]) b.box(k * 0.92, 0.1, 0.13, 0.03, 2.3, 0.02, 0.008)
      body(); b.box(0, 1.16, 0, 1.72, 1.16, 0.22, 0.09)
      light(); frame(b, 1.16, 0.115, 1.72, 1.16, 0.06); b.box(0, 1.10, 0, 1.6, 0.06, 0.3, 0.02)
      white(); chevron(b, 0, 1.70, 0.13, 0.46, Math.PI); chevron(b, 0, 1.38, 0.13, 0.46, Math.PI)
    }),
    wall: make('wall', (b, light, dark, white, body) => {
      dark(); b.box(0, 0, 0, 1.72, 2.36, 3.7, 0.1)
      body(); b.box(0, 0.16, 1.80, 1.40, 2.04, 0.12, 0.05)
      light(); frame(b, 0.06, 1.86, 1.64, 2.26, 0.07)
      for (const x of [-0.84, 0.84]) for (const y of [0.05, 2.30]) b.box(x, y, 0, 0.05, 0.05, 3.6, 0.015)
      white(); for (const k of [-1, 1]) chevron(b, k * 0.52, 1.2, 1.89, 0.42, -k * Math.PI / 2)
    }),
  }
}

function coin() {
  const b = kit()
  b.look('#ffc247', { glow: 0.5, gloss: 1 }).add(new CylinderGeometry(0.25, 0.25, 0.05, 28), 0, 0, 0, { turn: [Math.PI / 2, 0, 0] })
  b.look('#ffe08a', { glow: 0.75, gloss: 1 }).add(new TorusGeometry(0.255, 0.034, 8, 32))
  for (const k of [-1, 1]) b.look('#fff3c4', { glow: 1 }).add(new CylinderGeometry(0.115, 0.115, 0.02, 4), 0, 0, k * 0.032, { turn: [Math.PI / 2, 0, 0], flat: true })
  return b.done()
}

const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), size = new Vector3(), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), q2 = new Quaternion()

export default function makeThings(stage, air) {
  const solid = air.solid({ mist: 0 }), g = shapes()
  const many = (geometry, n, shadow) => {
    const mesh = new InstancedMesh(geometry, solid, n)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.castShadow = shadow
    mesh.count = 0
    stage.scene.add(mesh)
    return mesh
  }
  const all = { low: many(g.low, 14, true), high: many(g.high, 14, true), wall: many(g.wall, 14, true), coin: many(coin(), 90, false) }
  return {
    all,
    clear() { for (const k in all) all[k].count = 0 },
    put(kind, x, y, z, turn = 0, s = 1, tall = 1, roll = 0) {
      const mesh = all[kind]
      if (mesh.count >= mesh.instanceMatrix.count) return
      q.setFromAxisAngle(Y, turn)
      if (roll) q.multiply(q2.setFromAxisAngle(Z, roll))
      mesh.setMatrixAt(mesh.count++, m.compose(at.set(x, y, z), q, size.set(s, s * tall, s)))
    },
    /** In a bright place they take less of the light, so that their colours stay. */
    done() { solid.color.setScalar(1 - 0.42 * air.now.clouds); for (const k in all) { all[k].visible = all[k].count > 0; if (all[k].visible) all[k].instanceMatrix.needsUpdate = true } },
  }
}
