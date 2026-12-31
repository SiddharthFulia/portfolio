// Drops that fly, fall and lie flat for a moment: of paint, or with a rough skin of sand and splinters.
import { Color, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three'

export default function makeDrops(env, most = 220, roughness = 0.14) {
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 2), new MeshStandardMaterial({ roughness, envMap: env }), most), list = Array.from({ length: most }, () => ({ left: 0 }))
  const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), big = new Vector3(), UP = new Vector3(0, 1, 0), way = new Vector3(), color = new Color()
  mesh.frustumCulled = false
  mesh.castShadow = true
  for (let i = 0; i < most; i++) { mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); mesh.setColorAt(i, color.set('#fff')) }
  let next = 0, busy = false
  mesh.count = 0 // none in the air, nothing to draw
  const one = (x, y, z, vx, vy, vz, size, left, ink) => {
    const i = next++ % most
    Object.assign(list[i], { x, y, z, vx, vy, vz, size, left, whole: left, flat: 0 })
    mesh.setColorAt(i, color.set(ink))
    mesh.instanceColor.needsUpdate = true
    busy = true
  }
  return {
    mesh,
    one,
    /** A tin lands: a crown of drops, most of them to the outside. */
    burst(x, z, r, ink, n = 34) {
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + Math.random() * 0.4, near = Math.random() < 0.35, v = r * (near ? 0.5 : 1.15) * (0.7 + 0.7 * Math.random())
        one(x + Math.cos(a) * r * 0.35, 0.12, z + Math.sin(a) * r * 0.35, Math.cos(a) * v * 1.5, 2.0 + 2.8 * Math.random() * (near ? 1.4 : 0.8), Math.sin(a) * v * 1.5, 0.035 + 0.075 * Math.random() ** 2 + 0.02, 1.1, ink)
      }
    },
    step(dt) {
      if (!busy) return
      busy = false
      list.forEach((b, i) => {
        if (b.left <= 0) return
        busy = true
        if (b.flat) b.flat += dt; else {
          b.vy -= 12 * dt
          b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt
          if (b.y < 0.02 && b.vy < 0) { b.y = 0.012; b.flat = 1e-6 }
        }
        b.left -= dt
        const k = b.left > 0 ? b.size * Math.min(1, b.left / 0.25) : 0
        if (b.flat) { const wide = 1 + 0.7 * Math.min(1, b.flat * 9); q.identity(); big.set(k * wide, k * 0.16, k * wide) } else {
          const v = Math.hypot(b.vx, b.vy, b.vz), long = 1 + Math.min(1.1, v * 0.13)
          q.setFromUnitVectors(UP, way.set(b.vx, b.vy, b.vz).normalize()); big.set(k / Math.sqrt(long), k * long, k / Math.sqrt(long))
        }
        mesh.setMatrixAt(i, m.compose(at.set(b.x, b.y, b.z), q, big))
      })
      mesh.count = busy ? most : 0
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
