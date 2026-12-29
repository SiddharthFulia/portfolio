import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { still } from '../redesign/motion'

// A shape comes into the scene once: "pop" grows it around its own middle,
// "ground" raises it from the floor while it turns to the front. Edits later on
// don't replay it, and with reduced motion the shape is simply there.
export default function Born({ how = 'pop', delay = 0, floor = -0.7, children }) {
  const ref = useRef()
  const left = useRef(still() ? 0 : 0.6 + delay)
  const start = left.current ? 0.001 : 1

  useFrame(({ invalidate }, dt) => {
    const g = ref.current
    if (!g || left.current <= 0) return
    left.current = Math.max(0, left.current - Math.min(dt, 0.05))
    const t = Math.min(1, 1 - left.current / 0.6)
    const k = t <= 0 ? 0.001 : 1 - (1 - t) ** 3
    if (how === 'ground') {
      g.scale.set(1, Math.max(0.001, k), 1)
      g.position.y = floor * (1 - k)
      g.rotation.y = -1.1 * (1 - k)
    } else {
      g.scale.setScalar(Math.max(0.001, k + Math.sin(t * Math.PI) * 0.12))
    }
    invalidate()
  })

  return <group ref={ref} scale={how === 'ground' ? [1, start, 1] : start}>{children}</group>
}
