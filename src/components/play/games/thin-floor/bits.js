// Splinters, moss, sparks of brass and drops: small things that fly and fall.
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three'

export default function makeBits(most = 140) {
  const mesh = new InstancedMesh(new BoxGeometry(1, 0.45, 0.7), new MeshStandardMaterial({ roughness: 0.7 }), most), list = Array.from({ length: most }, () => ({ left: 0 }))
  const m = new Matrix4(), q = new Quaternion(), at = new Vector3(), big = new Vector3(), color = new Color()
  mesh.frustumCulled = false
  for (let i = 0; i < most; i++) { mesh.setMatrixAt(i, m.makeScale(0, 0, 0)); mesh.setColorAt(i, color.set('#fff')) }
  let next = 0, busy = false
  return {
    mesh,
    burst(x, y, z, { n = 6, colors, speed = 1.5, up = 2, life = 0.7, size = 0.07, wide = 0.5 }) {
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2, r = Math.random(), v = speed * (0.4 + 0.8 * Math.random()), i = next++ % most
        Object.assign(list[i], { x: x + Math.cos(a) * r * wide, y, z: z + Math.sin(a) * r * wide, vx: Math.cos(a) * v, vy: up * (0.5 + 0.8 * Math.random()), vz: Math.sin(a) * v, left: life * (0.6 + 0.6 * Math.random()), life, size: size * (0.5 + Math.random()), turn: a, spin: 8 * (Math.random() - 0.5) })
        mesh.setColorAt(i, color.set(colors[Math.floor(Math.random() * colors.length)]))
      }
      mesh.instanceColor.needsUpdate = true
      busy = true
    },
    step(dt) {
      if (!busy) return
      busy = false
      list.forEach((b, i) => {
        if (b.left <= 0) return
        b.left -= dt
        b.vy -= 11 * dt
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.turn += b.spin * dt
        const k = b.left > 0 ? b.size * Math.min(1, b.left / (b.life * 0.4)) : 0
        q.set(Math.sin(b.turn) * 0.7, Math.cos(b.turn) * 0.7, 0.14, 0).normalize()
        mesh.setMatrixAt(i, m.compose(at.set(b.x, b.y, b.z), q, big.setScalar(k)))
        busy = true
      })
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
