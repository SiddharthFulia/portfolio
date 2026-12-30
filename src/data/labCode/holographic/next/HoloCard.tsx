'use client'

// A foil trading card that tilts and shines under the pointer. No packages needed.
import { type CSSProperties, type PointerEvent, useState } from 'react'
import styles from './HoloCard.module.css'

type Stat = { name: string; value: number }
type Props = { title?: string; kind?: string; stats?: Stat[] }

const STATS: Stat[] = [
  { name: 'Focus', value: 97 },
  { name: 'Night sight', value: 94 },
  { name: 'Hearing', value: 89 },
  { name: 'Patience', value: 92 },
  { name: 'Small talk', value: 41 },
]

export default function HoloCard({ title = 'Night Owl', kind = 'Keeper of the late hours', stats = STATS }: Props) {
  // Where the pointer is on the card, or null. The CSS makes the tilt, the foil and the light of it.
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)

  const move = ({ currentTarget, clientX, clientY }: PointerEvent) => {
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    setAt({ x: (clientX - left) / width, y: (clientY - top) / height })
  }

  return (
    <div
      className={`${styles.holder} ${at ? styles.held : ''}`}
      style={at ? { '--x': at.x, '--y': at.y } as CSSProperties : undefined}
      onPointerDown={move}
      onPointerMove={move}
      onPointerLeave={() => setAt(null)}
    >
      <article className={styles.card}>
        <p className={styles.top}><span>Legendary</span> <span>1 of 1</span></p>
        <div className={styles.seal} aria-hidden="true">{title[0]}</div>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.kind}>{kind}</p>
        <dl className={styles.stats}>
          {stats.map(({ name, value }, i) => (
            <div key={name} style={{ '--value': value, '--i': i } as CSSProperties}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </article>
    </div>
  )
}
