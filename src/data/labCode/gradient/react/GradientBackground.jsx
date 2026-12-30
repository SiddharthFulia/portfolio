// A box with a gradient that wanders slowly behind its content, or stands still. No packages needed.
// The gradient is the first line of the CSS file.
import styles from './GradientBackground.module.css'

export default function GradientBackground({ moving = true, children = 'Any content' }) {
  return <div className={`${styles.box} ${moving ? styles.moving : ''}`}>{children}</div>
}
