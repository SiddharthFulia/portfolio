// A card with a stack of shadows. No packages needed. The shadows are the first line of the CSS file.
import styles from './ShadowCard.module.css'

// shadows: for one card that needs others than the rest, as an array with a string for each layer
export default function ShadowCard({ shadows, children = 'Any content' }) {
  return (
    <div className={styles.card} style={shadows && { '--shadows': shadows.join(', ') }}>{children}</div>
  )
}
