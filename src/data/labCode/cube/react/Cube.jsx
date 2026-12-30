// A cube that turns by itself. Drag it and it spins on for a while. No packages needed.
import { useEffect, useRef } from 'react'
import { startCube } from './startCube'
import styles from './Cube.module.css'

// front, back, right, left, top, bottom
const FACES = [
  { name: 'React', from: '#0d9488', to: '#06b6d4' },
  { name: 'Node.js', from: '#16a34a', to: '#4ade80' },
  { name: 'Python', from: '#ca8a04', to: '#facc15' },
  { name: 'MongoDB', from: '#15803d', to: '#22c55e' },
  { name: 'Next.js', from: '#6366f1', to: '#a78bfa' },
  { name: 'Docker', from: '#0369a1', to: '#38bdf8' },
]

export default function Cube({ faces = FACES, speed = 18 }) { // degrees a second
  const scene = useRef(null)

  useEffect(() => startCube(scene.current, { speed }).stop, [speed])

  return (
    <div ref={scene} className={styles.scene}>
      <div className={styles.cube}>
        {faces.map(({ name, from, to }) => (
          <div key={name} className={styles.face} style={{ '--from': from, '--to': to }}>{name}</div>
        ))}
      </div>
    </div>
  )
}
