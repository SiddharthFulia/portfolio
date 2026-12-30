// A row of badges that never stops. Hovering holds it. No packages needed.
// It needs no JavaScript in the browser, so it can stay a server component.
import type { CSSProperties } from 'react'
import styles from './Marquee.module.css'

type Badge = { name: string; color: string }

type Props = {
  badges?: Badge[]
  seconds?: number // one full round
  gap?: number     // px between two badges
  reverse?: boolean
}

const BADGES: Badge[] = [
  { name: 'React', color: '#61dafb' },
  { name: 'Next.js', color: '#ffffff' },
  { name: 'Node.js', color: '#68a063' },
  { name: 'Python', color: '#3776ab' },
  { name: 'TypeScript', color: '#3178c6' },
  { name: 'MongoDB', color: '#47a248' },
  { name: 'PostgreSQL', color: '#4169e1' },
]

export default function Marquee({ badges = BADGES, seconds = 30, gap = 16, reverse = false }: Props) {
  return (
    <div className={styles.marquee} style={{ '--seconds': `${seconds}s`, '--gap': `${gap}px` } as CSSProperties}>
      <div className={`${styles.track} ${reverse ? styles.reverse : ''}`}>
        {[false, true].map((copy) => (
          <ul key={String(copy)} className={styles.list} aria-hidden={copy}>
            {badges.map(({ name, color }) => (
              <li key={name} className={styles.badge} style={{ '--color': color } as CSSProperties}>{name}</li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}
