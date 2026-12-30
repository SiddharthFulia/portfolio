// What lives in the places: fish and a whale round the glass tunnel, gulls over
// the bridge, pigeons in the station. One mesh each, moved by a few numbers.
import { Color, InstancedMesh, Matrix4, Mesh, Object3D } from 'three'
import brush from './brush'
import { PLAIN } from './grain'
import paint from './paint'
import { random } from './places/parts'

const spot = new Object3D(), away = new Matrix4().makeScale(0, 0, 0)

const fishShape = () => {
  const b = brush()
  b.tone = (x, y) => (y > 0 ? 1 : 1.25)
  b.look('#ffffff', { gloss: 0.4 })
  const ring = (z, w, h) => Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return [Math.cos(a) * w, Math.sin(a) * h, z] })
  b.sheet([ring(-0.42, 0.005, 0.01), ring(-0.26, 0.07, 0.12), ring(-0.02, 0.09, 0.17), ring(0.22, 0.05, 0.1), ring(0.36, 0.015, 0.035)], false)
  for (const flip of [false, true]) { const p = [0, 0, 0.32], q = [0, 0.17, 0.58], t = [0, 0.02, 0.5], u = [0, -0.17, 0.58]; if (flip) b.face(p, q, t, u); else b.face(u, t, q, p) }
  return b.geometry()
}

const whaleShape = () => {
  const b = brush()
  // [z, half width, top, belly]
  const line = [[-6.6, 0.1, 0.1, -0.15], [-6.2, 0.75, 0.5, -0.7], [-5, 1.25, 0.95, -1.35], [-3.4, 1.5, 1.25, -1.65], [-1.4, 1.55, 1.35, -1.6], [0.8, 1.3, 1.15, -1.2], [2.8, 0.9, 0.85, -0.65], [4.6, 0.48, 0.5, -0.22], [6, 0.22, 0.28, 0], [6.8, 0.1, 0.18, 0.06]]
  b.tone = (x, y, z) => { const low = y < -0.25 - Math.max(0, z) * 0.05; return low ? 2.2 + Math.sin(Math.atan2(x, -y - 0.2) * 22) * 0.4 * (z < 0.5 ? 1 : 0) : 1 }
  b.look('#6fa0bb', { on: PLAIN, gloss: 0.4, glow: 0.3 })
  b.sheet(line.map(([z, w, up, low]) => Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); return [Math.sign(c) * Math.abs(c) ** 0.85 * w, s > 0 ? s * up : -s * low, z] })), false)
  b.tone = null
  const slab = (pts) => { b.face(...pts); b.face(...pts.slice().reverse()) }
  b.look('#5f8fab', { on: PLAIN, glow: 0.26 })
  for (const s of [-1, 1]) {
    // the long flippers, then the flukes
    slab([[s * 1.2, -0.8, -3.5], [s * 2.5, -1.5, -2.9], [s * 4, -2.2, -1.2], [s * 1.3, -0.95, -2.3]])
    slab([[0, 0.12, 6.4], [s * 1.5, 0.18, 7.1], [s * 2.5, 0.24, 8.1], [0, 0.12, 7.4]])
    b.look('#10222e').ball(s * 1.13, -0.18, -5.15, 0.09, 8)
    b.look('#5f8fab', { on: PLAIN, glow: 0.26 })
  }
  slab([[0, 1.15, 1.6], [0, 1.72, 2.7], [0, 1.0, 3], [0, 0.9, 2]])
  return b.geometry()
}

const gullShape = () => {
  const b = brush()
  b.look('#fbf6ea').turned(0, 0, 0, [[0.01, -0.3], [0.07, -0.1], [0.06, 0.12], [0.01, 0.3]], 6)
  for (const s of [-1, 1]) for (const f of [1, -1]) {
    const p = [0, 0.06, 0.02], q = [s * 0.42, 0.1, -0.05], t = [s * 0.4, 0.1, 0.12], u = [0, 0.05, 0.2]
    const v = [s * 0.95, 0.02, 0.1], w = [s * 0.92, 0.02, 0.16]
    if (s * f > 0) { b.look('#fbf6ea').face(p, q, t, u); b.look('#7f8f98').face(q, v, w, t) } else { b.look('#e8e2d4').face(u, t, q, p); b.look('#7f8f98').face(t, w, v, q) }
  }
  return b.geometry()
}

export function sealife(stage, grain, look) {
  const water = (swim) => { const m = paint(stage, grain, { ...look, power: 0, side: 2 }); m.defines = { ...m.defines, SWIM: swim }; return m }
  const many = 84, r = random(77)
  const fish = new InstancedMesh(fishShape(), water(1), many)
  const own = Array.from({ length: many }, (_, i) => {
    const flock = i % 6, s = flock % 2 ? 1 : -1
    return { flock, s, a: r() * 6.28, k: 0.6 + r() * 0.8, dx: (r() - 0.5) * 2.6, dy: (r() - 0.5) * 1.9, dz: (r() - 0.5) * 5, size: 0.8 + r() * 0.8 }
  })
  const tints = ['#ff9a4d', '#ffd36b', '#f2f4ee', '#ff7a5c', '#8fd3e8', '#ffb86b']
  own.forEach((f, i) => fish.setColorAt(i, new Color(tints[f.flock])))
  fish.frustumCulled = false
  const whale = new Mesh(whaleShape(), water(2))
  whale.frustumCulled = false
  return {
    parts: [fish, whale],
    /** `gone` is how far into the tunnel the runner is, in metres. */
    update(now, gone) {
      const t = now / 1000
      own.forEach((f, i) => {
        const z0 = -30 - f.flock * 21, lap = (t * (0.7 + f.flock * 0.07)) % 6.283
        const x = f.s * (9.4 + Math.sin(lap + f.flock) * 2.4) + f.dx, y = 1.8 + Math.sin(lap * 2 + f.flock * 2) * 1.2 + f.dy, z = z0 + Math.cos(lap + f.flock) * 6 + f.dz
        spot.position.set(x, y, z)
        spot.rotation.set(0, -Math.atan2(-Math.sin(lap + f.flock) * 6, f.s * Math.cos(lap + f.flock) * 2.4) - Math.PI / 2 + Math.sin(t * 3 + f.a) * 0.12, 0)
        spot.scale.setScalar(f.size)
        spot.updateMatrix()
        fish.setMatrixAt(i, spot.matrix)
      })
      fish.instanceMatrix.needsUpdate = true
      // It comes from behind on the left, crosses over the glass and is gone to the right.
      const way = Math.max(0, Math.min(1, (gone - 8) / 118)), e = way
      whale.visible = way > 0 && way < 1
      whale.position.set(-14 + e * 27, 5 + Math.sin(e * Math.PI) * 5.4, -gone + 2 - 31 * Math.sin(e * Math.PI * 0.66))
      whale.rotation.set(0.12 - e * 0.24 + Math.sin(t * 0.5) * 0.05, -0.5 + e * 0.2, -0.22 + Math.sin(t * 0.7) * 0.06)
    },
  }
}

export function gulls(stage, grain, look) {
  const many = 9, r = random(5)
  const material = paint(stage, grain, { ...look, power: 0, side: 2 })
  material.defines = { ...material.defines, SWIM: 3 }
  const flock = new InstancedMesh(gullShape(), material, many)
  flock.frustumCulled = false
  const own = Array.from({ length: many }, () => ({ r: 7 + r() * 9, h: 7 + r() * 6, a: r() * 6.28, v: 0.25 + r() * 0.2, z: -r() * 34 }))
  return {
    parts: [flock],
    update(now, gone) {
      own.forEach((g, i) => {
        const a = g.a + (now / 1000) * g.v
        spot.position.set(Math.cos(a) * g.r, g.h + Math.sin(a * 2.3) * 1.2, -gone - 26 + g.z + Math.sin(a) * g.r)
        spot.rotation.set(0, -a + Math.PI, Math.sin(a * 1.7) * 0.4)
        spot.scale.setScalar(1.15)
        spot.updateMatrix()
        flock.setMatrixAt(i, spot.matrix)
      })
      flock.instanceMatrix.needsUpdate = true
    },
  }
}

const pigeonShape = () => {
  const b = brush()
  b.look('#8f9aa6').ball(0, 0.16, 0, 0.12, 7, 0.8).look('#5f7a80').ball(0, 0.29, -0.1, 0.065, 6)
  b.look('#737e8a').box(0, 0.13, 0.15, 0.08, 0.04, 0.16).look('#e08a4c').box(-0.03, 0, 0, 0.015, 0.1, 0.015).box(0.03, 0, 0, 0.015, 0.1, 0.015)
  for (const s of [-1, 1]) for (const f of [1, -1]) { const p = [s * 0.06, 0.2, -0.08], q = [s * 0.42, 0.26, -0.02], t = [s * 0.4, 0.26, 0.1], u = [s * 0.06, 0.2, 0.12]; b.look('#aab4bd'); if (s * f > 0) b.face(p, q, t, u); else b.face(u, t, q, p) }
  return b.geometry()
}

/** They sit between the rails and leave when somebody comes running. */
export function pigeons(stage, grain, look) {
  const spots = [[-2.4, -13], [-1.7, -14.2], [0.5, -16], [2.2, -15.2], [2.7, -16.6], [-0.6, -18.4], [1.6, -19], [-2.2, -20.4], [0.2, -52], [1.9, -53.4], [-1.8, -54.6], [2.6, -84], [-0.4, -85.5], [-2.4, -86.4]]
  const material = paint(stage, grain, { ...look, side: 2 })
  material.defines = { ...material.defines, SWIM: 3 }
  const flock = new InstancedMesh(pigeonShape(), material, spots.length)
  flock.frustumCulled = false
  flock.castShadow = true
  const r = random(19), own = spots.map(([x, z]) => ({ x, z, a: r() * 6.28, dx: (r() - 0.5) * 5 + Math.sign(x) * 3, up: 3.4 + r() * 2.4, go: 7 + r() * 5 }))
  return {
    parts: [flock],
    update(now, gone, speed) {
      own.forEach((p, i) => {
        const far = -p.z - gone, t = Math.max(0, (p.go - far) / Math.max(7, speed))
        if (t > 3) { flock.setMatrixAt(i, away); return }
        spot.position.set(p.x + p.dx * t, t > 0 ? 0.1 + p.up * t : 0, p.z - t * 3)
        spot.rotation.set(t > 0 ? -0.5 : 0, p.a + (t > 0 ? 0 : Math.sin(now / 900 + p.a) * 0.6), 0)
        spot.scale.setScalar(1.25)
        spot.updateMatrix()
        flock.setMatrixAt(i, spot.matrix)
      })
      flock.instanceMatrix.needsUpdate = true
    },
  }
}
