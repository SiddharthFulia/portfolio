// A row of badges that never stops. Hovering holds it. No packages needed.
import styles from './Marquee.module.css'

const BADGES = [
  { name: 'React', color: '#61dafb' },
  { name: 'Next.js', color: '#ffffff' },
  { name: 'Node.js', color: '#68a063' },
  { name: 'Python', color: '#3776ab' },
  { name: 'TypeScript', color: '#3178c6' },
  { name: 'MongoDB', color: '#47a248' },
  { name: 'PostgreSQL', color: '#4169e1' },
]

export default function Marquee({ badges = BADGES, seconds = 30, gap = 16, reverse = false }) {
  return (
    <div className={styles.marquee} style={{ '--seconds': `${seconds}s`, '--gap': `${gap}px` }}>
      <div className={`${styles.track} ${reverse ? styles.reverse : ''}`}>
        {[false, true].map((copy) => (
          <ul key={String(copy)} className={styles.list} aria-hidden={copy}>
            {badges.map(({ name, color }) => (
              <li key={name} className={styles.badge} style={{ '--color': color }}>{name}</li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  )
}
