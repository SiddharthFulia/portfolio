// A box with a gradient that wanders slowly behind its content, or stands still. No packages needed.
// The gradient is the first line of the CSS file.
import type { ReactNode } from 'react'
import styles from './GradientBackground.module.css'

type Props = { moving?: boolean; children?: ReactNode }

export default function GradientBackground({ moving = true, children = 'Any content' }: Props) {
  return <div className={`${styles.box} ${moving ? styles.moving : ''}`}>{children}</div>
}
