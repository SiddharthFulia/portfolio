// What lies on the track. A shape tells what to do: red and cream lies low, jump;
// yellow arrows hang down, slide. Every place has one of each kind of its own.
import { CylinderGeometry, DynamicDrawUsage, Group, InstancedMesh, Matrix4, MeshPhongMaterial, Object3D } from 'three'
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
// The post of a lamp with a dark bulb, and the light that sits over it.
const socket = (b, x, y, z) => { b.look(INK).post(x, y, z, 0.06, 0.06, 8).ball(x, y + 0.13, z, 0.08, 8) }
const bulb = (x, y, z) => [(b, fine) => { b.look(LAMP, { glow: 1.6 }).ball(x, y + 0.13, z, 0.09, fine ? 14 : 8) }, [x, y + 0.13, z]]

// Arrows that point down: go under here.
function down(b, y, z, w, n = 3) {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n), k = 0.19
    b.look(AMBER, { glow: 0.75 }).face([x - k, y + 0.3, z], [x, y + 0.06, z], [x, y + 0.24, z], [x - k, y + 0.48, z]).face([x, y + 0.06, z], [x + k, y + 0.3, z], [x + k, y + 0.48, z], [x, y + 0.24, z])
  }
}
// The front of a board as a net, so that it can take a dent.
const net = (b, x, y, z, w, h, cols, rows) => b.sheet(Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, k) => [x - w / 2 + (k / cols) * w, y + (i / rows) * h, z])))
// Spilt paint: a flat spot with an uneven edge.
const flat = (x, y, z) => new Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, y, z)
const puddle = (x, z, hue, seed) => [(b) => b.at(flat(x, 0.07, z), () => b.look(hue, { glow: 0.2, gloss: 0.3 }).plate(Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2, k = 0.37 + 0.05 * Math.sin(a * 2 + seed) + 0.045 * Math.sin(a * 5 + seed * 2) + 0.03 * Math.sin(a * 7 + seed * 3); return [Math.cos(a) * k, Math.sin(a) * k] }), 0, 0.004, { sides: false })), [x, 0, z], { spare: true }]

// Every thing: what it measures, in metres from its middle on the ground, and
// its parts, [draw, the point it turns about]. All parts together are the thing
// as it stands; the one somebody runs into comes apart into them (wreck.js).
//   front   how far its front stands towards the runner, deep: from there to its back
//   top     how high it is; under: how high its lower edge hangs
//   half    half its width
const LOW = [
  { // a barrier in front of new sleepers
    name: 'barrier', front: 0.66, deep: 1.32, top: 0.64, half: 0.86,
    parts: {
      sleepers: [(b) => { const r = random(3); for (const [y, n, dx] of [[0, 4, 0], [0.17, 3, 0.04], [0.34, 2, -0.03]]) for (let i = 0; i < n; i++) b.look(i % 2 ? '#8a6546' : '#77563b', { on: WOOD, per: 0.5 }).soft(dx + (r() - 0.5) * 0.06, y, -0.12 - (n - 1) * 0.13 + i * 0.27, 1.62, 0.165, 0.24, 0.025) }, [0, 0, 0]],
      board: [(b) => {
        for (const s of [-0.72, 0.72]) b.look('#33454d', { on: IRON }).soft(s, 0, 0.56, 0.1, 0.66, 0.1, 0.02).soft(s, 0, 0.56, 0.12, 0.06, 0.5, 0.02)
        b.look(CREAM).soft(0, 0.2, 0.62, 1.72, 0.17, 0.05, 0.015).soft(0, 0.43, 0.62, 1.72, 0.2, 0.05, 0.015)
        stripes(b, 0, 0.215, 0.648, 1.68, 0.14, TOMATO, CREAM); stripes(b, 0, 0.445, 0.648, 1.68, 0.17, TOMATO, CREAM)
        socket(b, -0.72, 0.64, 0.6); socket(b, 0.72, 0.64, 0.6)
      }, [0, 0, 0.81]],
      lampL: bulb(-0.72, 0.64, 0.6), lampR: bulb(0.72, 0.64, 0.6),
    },
  },
  { // a drum of rope, lying on its side
    name: 'drum', front: 0.84, deep: 1.7, top: 0.62, half: 0.86,
    parts: {
      drum: [(b) => {
        b.look('#b9834f', { on: WOOD, per: 0.6 }).turned(0, 0, 0, [[0, 0], [0.84, 0], [0.86, 0.03], [0.86, 0.1], [0.84, 0.13], [0.5, 0.13]], 22)
        b.look('#e8d5ab', { on: WOOD, per: 2.4 }).turned(0, 0.12, 0, [[0.7, 0], [0.74, 0.04], [0.7, 0.085], [0.74, 0.13], [0.7, 0.17], [0.74, 0.21], [0.7, 0.25], [0.74, 0.29], [0.7, 0.33]], 22)
        b.look('#b9834f', { on: WOOD, per: 0.6 }).turned(0, 0.45, 0, [[0.5, 0], [0.84, 0], [0.86, 0.03], [0.86, 0.12], [0.84, 0.15], [0.16, 0.15], [0.14, 0.05]], 22)
        b.look('#5a3d26').turned(0, 0.5, 0, [[0.14, 0], [0, 0]], 12)
        for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, c = Math.PI * 2 / 14; b.look(i % 2 ? TOMATO : CREAM, { glow: 0.2 }).turned(0, 0.48, 0, [[0.872, 0], [0.872, 0.1]], 2, a, a + c) }
        socket(b, -0.5, 0.6, 0.3); socket(b, 0.5, 0.6, 0.3)
      }, [0, 0.3, 0]],
      lampL: bulb(-0.5, 0.6, 0.3), lampR: bulb(0.5, 0.6, 0.3),
    },
  },
  { // a pipe across the track, with its wheel
    name: 'pipe', front: 0.38, deep: 0.72, top: 0.64, half: 0.92,
    parts: {
      feet: [(b) => { b.look('#8d9499', { on: CONCRETE }).soft(-0.62, -0.06, 0, 0.3, 0.2, 0.6, 0.03).soft(0.62, -0.06, 0, 0.3, 0.2, 0.6, 0.03) }, [0, 0, 0]],
      pipe: [(b) => {
        b.at(moved(0, 0.3, 0), () => {
          b.look('#3f86a6', { on: PLAIN, gloss: 0.4 }).at(new Matrix4().makeRotationZ(Math.PI / 2), () => {
            b.turned(0, -0.92, 0, [[0.2, 0], [0.2, 1.84]], 16)
            b.look(CREAM, { gloss: 0.3 }); for (const y of [-0.92, -0.5, 0.38, 0.8]) b.turned(0, y, 0, [[0.2, 0], [0.3, 0], [0.31, 0.02], [0.31, 0.1], [0.3, 0.12], [0.2, 0.12]], 16)
          })
        })
        socket(b, -0.74, 0.5, 0.2); socket(b, 0.74, 0.5, 0.2)
      }, [0, 0.3, 0]],
      board: [(b) => { b.look(CREAM).soft(0, 0.14, 0.34, 1.7, 0.26, 0.05, 0.015); stripes(b, 0, 0.155, 0.368, 1.66, 0.23, TOMATO, CREAM) }, [-0.8, 0.38, 0.34]],
      wheel: [(b) => {
        b.look(INK).post(0, 0.45, 0, 0.05, 0.16, 8)
        b.look(TOMATO, { glow: 0.25 }).pipe(Array.from({ length: 17 }, (_, i) => [Math.cos((i / 16) * Math.PI * 2) * 0.24, 0.61, Math.sin((i / 16) * Math.PI * 2) * 0.24]), 0.035, 6)
        for (const a of [0, Math.PI / 2]) b.pipe([[Math.cos(a) * 0.24, 0.61, Math.sin(a) * 0.24], [-Math.cos(a) * 0.24, 0.61, -Math.sin(a) * 0.24]], 0.022, 5)
      }, [0, 0.61, 0]],
      lampL: bulb(-0.74, 0.5, 0.2), lampR: bulb(0.74, 0.5, 0.2),
    },
  },
]

const HIGH = [
  { // a signal bridge over one track
    name: 'signal', front: 0.1, deep: 0.2, top: 2.7, under: 0.98, half: 1,
    parts: {
      frame: [(b) => {
        b.look('#2c4a52', { on: IRON, per: 0.4 })
        for (const s of [-0.94, 0.94]) { b.soft(s, 0, 0, 0.13, 2.62, 0.16, 0.025).soft(s, 0, 0, 0.26, 0.12, 0.34, 0.02); b.look('#d0a050', { gloss: 0.4 }).ball(s, 2.68, 0, 0.1, 8); b.look('#2c4a52', { on: IRON, per: 0.4 }) }
        b.soft(0, 2.42, 0, 2, 0.14, 0.2, 0.02)
      }, [0, 0, 0]],
      board: [(b) => {
        b.look('#2c4a52', { on: IRON, per: 0.4 }).soft(0, 1.72, -0.06, 1.7, 0.08, 0.1, 0.015)
        for (const x of [-0.5, 0.5]) b.box(x, 2.2, 0, 0.05, 0.26, 0.04, 'du')
        b.look(INK).soft(0, 0.98, 0.02, 1.72, 1.3, 0.14, 0.05)
        b.look(AMBER, { glow: 0.35 }).box(0, 1.0, 0.1, 1.66, 0.045, 0.02, 'b').box(0, 2.2, 0.1, 1.66, 0.045, 0.02, 'b')
        down(b, 1.06, 0.1, 1.56); down(b, 1.36, 0.1, 1.56)
        for (const x of [-0.5, 0, 0.5]) b.look('#39464f').turned(x, 1.98, 0.09, [[0.13, -0.13], [0.13, 0.13]], 10).look('#5a4636').ball(x, 1.99, 0.12, 0.088, 8)
      }, [0, 2.44, 0]],
      ...Object.fromEntries([-0.5, 0, 0.5].map((x, i) => [`lamp${i}`, [(b) => { b.look(LAMP, { glow: 1.6 }).ball(x, 1.99, 0.12, 0.1, 8) }, [0, 2.44, 0]]])),
    },
  },
  { // painters' staging, a cloth hanging from it
    name: 'cloth', front: 0.5, deep: 0.62, top: 2.7, under: 0.98, half: 0.98,
    parts: {
      frame: [(b) => {
        b.look('#f3e7d0', { on: IRON, per: 0.4 })
        for (const s of [-0.94, 0.94]) b.soft(s, 0, -0.1, 0.09, 2.75, 0.09, 0.02).soft(s, 0, 0.4, 0.09, 2.2, 0.09, 0.02).box(s, 1.15, 0.15, 0.06, 0.06, 0.5, '')
        b.look('#b9834f', { on: WOOD, per: 0.6 }).soft(0, 2.16, 0.14, 2.06, 0.08, 0.74, 0.02)
        b.look('#33454d').box(0, 2.62, -0.1, 1.9, 0.05, 0.05, '')
      }, [0, 0, 0]],
      cloth: [(b, fine) => {
        const fold = (x) => Math.sin(x * 9) * 0.045, rows = fine ? 10 : 1, sway = fine ? 0 : 0.012
        const at = (x, k, z = 0) => [x, 0.98 + 1.2 * k + (1 - k) * Math.sin(x * 5) * 0.025, 0.47 + fold(x) * (1 - 0.6 * k) + z]
        for (const back of fine ? [false, true] : [false]) b.look('#26343e', { on: PLAIN, sway }).sheet(Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: 13 }, (_, i) => at(-0.88 + (i / 12) * 1.76, j / rows, back ? -0.006 : 0))), back)
        b.look(AMBER, { glow: 0.45, sway })
        if (fine) b.sheet([0.04, 0.085].map((k) => Array.from({ length: 13 }, (_, i) => at(-0.84 + (i / 12) * 1.68, k, 0.03))), false); else b.box(0, 1.03, 0.525, 1.68, 0.05, 0.012, 'b')
        down(b, 1.12, 0.54, 1.56); down(b, 1.44, 0.54, 1.56)
      }, [0, 2.18, 0.47]],
      ...Object.fromEntries([[-0.6, TOMATO], [-0.3, '#3f8fa8'], [0.55, CREAM]].map(([x, hue], i) => [`tin${i}`, [(b) => { b.look('#b8c0c4', { gloss: 0.3 }).turned(x, 2.24, 0.2, [[0, 0], [0.1, 0], [0.12, 0.22]], 9).look(hue, { glow: 0.2 }).turned(x, 2.44, 0.2, [[0.122, 0], [0.122, 0.03], [0, 0.03]], 9) }, [x, 2.35, 0.2]]])),
      spot0: puddle(-1.18, 0.6, TOMATO, 1), spot1: puddle(-0.95, -0.35, '#3f8fa8', 4), spot2: puddle(1.2, 0.5, CREAM, 2),
    },
  },
  { // an air duct that hangs too low
    name: 'duct', front: 0.54, deep: 1, top: 2.2, under: 0.98, half: 0.97,
    parts: {
      // in pieces its front steps back behind the board: a dent needs the room
      duct: [(b, fine) => {
        const back = fine ? 0.2 : 0
        b.look('#7f97a6', { on: IRON, per: 0.4, gloss: 0.3 }).soft(0, 1.24, -back / 2, 1.94, 0.92, 0.9 - back, 0.06)
        b.look('#5d7482', { on: IRON, per: 0.4 }); for (const x of [-0.9, 0, 0.9]) b.soft(x, 1.2, x ? 0 : -back / 2, 0.09, 1, x ? 0.98 : 0.98 - back, 0.02)
        for (const s of [-0.7, 0.7]) for (const z of [-0.3, 0.3]) b.box(s, 2.1, z, 0.04, 2.4, 0.04, 'd')
        b.look('#ffe2ad', { glow: 1.4 }).box(0, 1.22, 0.1, 1.5, 0.03, 0.3, '')
      }, [0, 4.5, 0]],
      board: [(b, fine) => {
        b.look(INK)
        if (fine) { net(b, 0, 0.98, 0.535, 1.78, 0.94, 14, 9); b.box(0, 0.98, 0.39, 1.78, 0.94, 0.28, 'f') } else b.soft(0, 0.98, 0.5, 1.78, 0.94, 0.07, 0.03)
        b.look(AMBER, { glow: 0.45 })
        if (fine) { net(b, 0, 1.0, 0.546, 1.7, 0.045, 14, 1); net(b, 0, 1.84, 0.546, 1.7, 0.045, 14, 1) } else b.box(0, 1.0, 0.54, 1.7, 0.045, 0.012, 'b').box(0, 1.84, 0.54, 1.7, 0.045, 0.012, 'b')
        down(b, 1.07, 0.55, 1.56); down(b, 1.36, 0.55, 1.56)
      }, [0, 4.5, 0]],
    },
  },
]
const KINDS = [LOW, HIGH]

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
  const { scene } = stage, apart = new Group()
  scene.add(apart)
  const material = paint(stage, grain, { air: '#4f7689', power: 0 })
  const blocks = KINDS.map((kinds) => kinds.map(({ parts }) => {
    const b = brush()
    for (const [draw, , how] of Object.values(parts)) if (!how?.spare) draw(b)
    return crowd(scene, b.geometry(), material, 40)
  }))
  // The same in pieces, each once: crowds of one, so that they need no paint of their own.
  const pieces = KINDS.map((kinds) => kinds.map(({ parts }) => Object.fromEntries(Object.entries(parts).map(([name, [draw, turns]]) => {
    const b = brush()
    draw(b, true)
    const g = b.geometry(), mesh = crowd(apart, g, material, 1)
    mesh.visible = false
    return [name, { mesh, turns, still: g.attributes.position.array.slice(), lit: g.attributes.normal.array.slice() }]
  }))))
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
    blocks, pieces, coins, flying, under,
    /** What a thing measures: kind 0 lies low, 1 hangs down; where: the place. */
    size: (kind, where) => KINDS[kind][where],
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

