'use client'

// A cube that turns by itself. Drag it and it spins on for a while. No packages needed.
import { type CSSProperties, useEffect, useRef } from 'react'
import { startCube } from './startCube'
import styles from './Cube.module.css'

type Face = { name: string; from: string; to: string }
type Props = {
  faces?: Face[]
  speed?: number // degrees a second
}

// front, back, right, left, top, bottom
const FACES: Face[] = [
  { name: 'React', from: '#0d9488', to: '#06b6d4' },
  { name: 'Node.js', from: '#16a34a', to: '#4ade80' },
  { name: 'Python', from: '#ca8a04', to: '#facc15' },
  { name: 'MongoDB', from: '#15803d', to: '#22c55e' },
  { name: 'Next.js', from: '#6366f1', to: '#a78bfa' },
  { name: 'Docker', from: '#0369a1', to: '#38bdf8' },
]

export default function Cube({ faces = FACES, speed = 18 }: Props) {
  const scene = useRef<HTMLDivElement>(null)

  useEffect(() => startCube(scene.current!, { speed }).stop, [speed])

  return (
    <div ref={scene} className={styles.scene}>
      <div className={styles.cube}>
        {faces.map(({ name, from, to }) => (
          <div key={name} className={styles.face} style={{ '--from': from, '--to': to } as CSSProperties}>{name}</div>
        ))}
      </div>
    </div>
  )
}
