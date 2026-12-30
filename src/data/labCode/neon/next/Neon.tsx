// A neon sign that lights up letter by letter and flickers now and then. No packages needed.
// It needs no JavaScript in the browser, so it can stay a server component.
import type { CSSProperties } from 'react'
import styles from './Neon.module.css'

type Props = {
  text?: string
  subtext?: string
  color?: string
  subcolor?: string
  glow?: number    // 0.5 is faint, 2 floods the wall
  flicker?: number // seconds from one flicker to the next
}

// after: how many letters light up before this line does
function Line({ text, after = 0, className = '' }: { text: string; after?: number; className?: string }) {
  return (
    <p className={`${styles.line} ${className}`}>
      <span className={styles.spoken}>{text}</span>
      <span aria-hidden="true">
        {[...text].map((letter, i) => (
          <span key={i} className={styles.letter} style={{ '--i': after + i } as CSSProperties}>{letter}</span>
        ))}
      </span>
    </p>
  )
}

export default function Neon({
  text = 'Full-Stack AI',
  subtext = 'Engineer',
  color = '#00ffff',
  subcolor = '#ff32a0',
  glow = 1,
  flicker = 4,
}: Props) {
  const look = { '--color': color, '--subcolor': subcolor, '--glow': glow, '--flicker': `${flicker}s` } as CSSProperties
  return (
    <div className={styles.wall} style={look}>
      <Line text={text} />
      <Line text={subtext} after={text.length} className={styles.sub} />
    </div>
  )
}
