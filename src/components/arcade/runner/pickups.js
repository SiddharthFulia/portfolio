// The things on the track that help: each with a shape of its own.
//   const it = makePickup('magnet' | 'shield' | 'boost')
//   scene.add(it.root); it.update(dt, now) every frame; it.dispose()
import { ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, Shape, TorusGeometry, CylinderGeometry } from 'three'

const solid = (color, glow = 0.35) => new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.35 })
const flat = (points, depth = 0.12) => {
  const s = new Shape()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  const g = new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 })
  g.translate(0, 0, -depth / 2)
  return g
}

const KINDS = {
  magnet() {
    const g = new Group()
    g.add(new Mesh(new TorusGeometry(0.22, 0.085, 12, 24, Math.PI), solid('#ff5a3c')))
    for (const x of [-0.22, 0.22]) {
      const a = new Mesh(new CylinderGeometry(0.085, 0.085, 0.16, 16), solid('#ff5a3c')), b = new Mesh(new CylinderGeometry(0.086, 0.086, 0.1, 16), solid('#f6f2ea'))
      a.position.set(x, -0.08, 0)
      b.position.set(x, -0.2, 0)
      g.add(a, b)
    }
    return g
  },
  shield() {
    return new Mesh(flat([[0, 0.34], [0.28, 0.24], [0.26, -0.06], [0, -0.34], [-0.26, -0.06], [-0.28, 0.24]]), solid('#47c4e0'))
  },
  boost() {
    return new Mesh(flat([[0.06, 0.38], [-0.22, -0.04], [-0.03, -0.04], [-0.08, -0.38], [0.22, 0.08], [0.03, 0.08]]), solid('#ffc83d'))
  },
}
KINDS.multiplier = KINDS.boost

export default function makePickup(kind) {
  const root = new Group(), thing = KINDS[kind]()
  thing.position.y = 0.9
  thing.traverse((o) => { o.castShadow = !!o.isMesh })
  root.add(thing)
  return {
    root,
    update(dt, now) {
      thing.rotation.y += dt * 2.2
      thing.position.y = 0.9 + Math.sin(now / 420) * 0.07
    },
    dispose() { root.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() }) },
  }
}
