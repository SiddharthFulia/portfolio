// A cube that turns by itself. Drag it and it spins on for a while. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useRef } from 'react'
import { startCube } from './startCube'

// front, back, right, left, top, bottom
const FACES = [
  { name: 'React', from: '#0d9488', to: '#06b6d4' },
  { name: 'Node.js', from: '#16a34a', to: '#4ade80' },
  { name: 'Python', from: '#ca8a04', to: '#facc15' },
  { name: 'MongoDB', from: '#15803d', to: '#22c55e' },
  { name: 'Next.js', from: '#6366f1', to: '#a78bfa' },
  { name: 'Docker', from: '#0369a1', to: '#38bdf8' },
]
const SIDES = ['rotateY(0deg)', 'rotateY(180deg)', 'rotateY(90deg)', 'rotateY(-90deg)', 'rotateX(90deg)', 'rotateX(-90deg)']

// The margin is there because a corner reaches further out than a side. A finger on the
// cube turns it and doesn't scroll (touch-none).
const SCENE = [
  '[--size:min(300px,56vw)] mx-auto my-[calc(var(--size)*0.45)] size-[var(--size)]',
  'cursor-grab touch-none select-none [perspective:calc(var(--size)*4)] active:cursor-grabbing',
].join(' ')
const CUBE = 'relative h-full [transform-style:preserve-3d] [transform:rotateX(-25deg)_rotateY(45deg)]'
const FACE = [
  'absolute inset-0 grid place-items-center rounded-[8%] border border-white/[0.12] [backface-visibility:hidden]',
  'text-[length:calc(var(--size)*0.11)] font-bold tracking-wider text-white',
  'shadow-[inset_0_0_30px_rgb(0_0_0/0.25)] [text-shadow:0_2px_10px_rgb(0_0_0/0.5)]',
].join(' ')

export default function Cube({ faces = FACES, speed = 18 }) { // degrees a second
  const scene = useRef(null)

  useEffect(() => startCube(scene.current, { speed }).stop, [speed])

  return (
    <div ref={scene} className={SCENE}>
      <div className={CUBE}>
        {faces.map(({ name, from, to }, i) => (
          // Turned to its side first and then moved out by half an edge: "out" is where it looks by then.
          <div
            key={name}
            className={FACE}
            style={{
              background: `linear-gradient(135deg, ${from}, ${to})`,
              transform: `${SIDES[i]} translateZ(calc(var(--size) / 2))`,
            }}
          >
            {name}
          </div>
        ))}
      </div>
    </div>
  )
}
