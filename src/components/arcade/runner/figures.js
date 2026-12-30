// The people who run.
//
//   const figure = makeFigure('ines')
//   scene.add(figure.root)            stands on y = 0 and runs towards -z
//   figure.update(dt, { move, speed, t, lean, turn, power })     every frame
//   figure.saved()                    the shield has held: it bursts
//   figure.dispose()
//
// The game moves figure.root (x for the lane, y for the height of a jump); the
// ground is at y = 0. Every change of move is blended.
//   move   idle run jump slide land stumble fall caught cheer
//   t      0..1, how far a jump or a slide is. The others know their own time.
import { CapsuleGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three'

export { CASTS } from './casts'

const COLORS = { ines: '#e2a33a', anton: '#2c3040', marta: '#e2632f', noor: '#7d5fd0', teo: '#f1ede2', hedda: '#c9b87a', kwame: '#5a6b52', ayla: '#c4573f', bruno: '#8a6a48', lin: '#4c9fb0' }
const swing = (v, to, dt, k = 12) => v + (to - v) * (1 - Math.exp(-k * dt))

export function makeFigure(id) {
  const root = new Group(), body = new Group()
  const skin = new MeshStandardMaterial({ color: '#c98f6b', roughness: 0.7 })
  const cloth = new MeshStandardMaterial({ color: COLORS[id] ?? '#888888', roughness: 0.8 })
  const dark = new MeshStandardMaterial({ color: '#2b2d38', roughness: 0.8 })
  const add = (parent, geometry, material, x, y, z) => {
    const m = new Mesh(geometry, material)
    m.position.set(x, y, z)
    m.castShadow = true
    parent.add(m)
    return m
  }
  root.add(body)
  add(body, new CapsuleGeometry(0.17, 0.26, 6, 14), cloth, 0, 0.88, 0)
  add(body, new SphereGeometry(0.21, 20, 16), skin, 0, 1.36, 0)
  add(body, new SphereGeometry(0.215, 20, 16), dark, 0, 1.4, 0.03)
  const limb = (x, y, long, r, material) => {
    const top = new Group(), low = new Group()
    top.position.set(x, y, 0)
    add(top, new CapsuleGeometry(r, long, 4, 10), material, 0, -long / 2, 0)
    low.position.y = -long
    add(low, new CapsuleGeometry(r * 0.85, long, 4, 10), material, 0, -long / 2, 0)
    top.add(low)
    body.add(top)
    return { top, low }
  }
  const legs = [limb(-0.09, 0.7, 0.32, 0.075, dark), limb(0.09, 0.7, 0.32, 0.075, dark)]
  const arms = [limb(-0.23, 1.06, 0.22, 0.055, cloth), limb(0.23, 1.06, 0.22, 0.055, cloth)]
  let phase = 0, lay = 0, up = 0, run = 0

  return {
    root,
    height: 1.6,
    update(dt, { move = 'idle', speed = 0, lean = 0, turn = 0 } = {}) {
      phase += dt * (speed ? 9 + speed * 0.5 : 2)
      run = swing(run, move === 'run' || move === 'land' ? 1 : 0, dt)
      lay = swing(lay, move === 'slide' ? 1 : move === 'fall' ? -1 : 0, dt)
      up = swing(up, move === 'jump' ? 1 : 0, dt)
      const s = Math.sin(phase) * run
      body.rotation.set(lay * 1.15 - run * 0.12, -turn * 0.4, -lean * 0.3)
      body.position.y = Math.abs(Math.cos(phase)) * 0.06 * run - Math.abs(lay) * 0.35
      legs.forEach((l, i) => { const k = i ? s : -s; l.top.rotation.x = k * 0.9 + up * (i ? 1.2 : 0.4); l.low.rotation.x = -Math.max(0, 0.5 - k) * run - up * 1.1 })
      arms.forEach((a, i) => { const k = i ? -s : s; a.top.rotation.x = k * 0.9 + up; a.low.rotation.x = run * 1.4 })
    },
    saved() {},
    dispose() {
      body.traverse((o) => o.geometry?.dispose())
      for (const m of [skin, cloth, dark]) m.dispose()
    },
  }
}
