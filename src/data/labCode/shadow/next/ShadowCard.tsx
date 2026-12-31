// A card with a stack of shadows. No packages needed. The shadows are the first line of the CSS file.
import type { CSSProperties, ReactNode } from 'react'
import styles from './ShadowCard.module.css'

type Props = {
  shadows?: string[] // for one card that needs others than the rest: a string for each layer
  children?: ReactNode
}

export default function ShadowCard({ shadows, children = 'Any content' }: Props) {
  const own = shadows && ({ '--shadows': shadows.join(', ') } as CSSProperties)
  return <div className={styles.card} style={own}>{children}</div>
}
