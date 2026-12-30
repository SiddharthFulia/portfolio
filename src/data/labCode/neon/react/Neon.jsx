// A neon sign that lights up letter by letter and flickers now and then. No packages needed.
import styles from './Neon.module.css'

// after: how many letters light up before this line does
function Line({ text, after = 0, className = '' }) {
  return (
    <p className={`${styles.line} ${className}`}>
      <span className={styles.spoken}>{text}</span>
      <span aria-hidden="true">
        {[...text].map((letter, i) => (
          <span key={i} className={styles.letter} style={{ '--i': after + i }}>{letter}</span>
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
  glow = 1,    // 0.5 is faint, 2 floods the wall
  flicker = 4, // seconds from one flicker to the next
}) {
  const look = { '--color': color, '--subcolor': subcolor, '--glow': glow, '--flicker': `${flicker}s` }
  return (
    <div className={styles.wall} style={look}>
      <Line text={text} />
      <Line text={subtext} after={text.length} className={styles.sub} />
    </div>
  )
}
