// A soft blob behind frosted glass that leans towards the pointer. No packages needed.
import styles from './MorphingBlob.module.css'

// Takes a colour apart and turns its hue. A filter with hue-rotate() would be shorter, but it
// makes green and yellow dark. For browsers from 2024 on.
const turning = (color) => `hsl(from ${color} calc(h + var(--hue)) s l)`

// The pointer only leaves a note where it is. The transition in the CSS does the leaning.
function lean({ currentTarget: stage, clientX, clientY }) {
  const { left, top, width, height } = stage.getBoundingClientRect()
  stage.style.setProperty('--x', (clientX - left) / width - 0.5)
  stage.style.setProperty('--y', (clientY - top) / height - 0.5)
}

export default function MorphingBlob({
  colors = ['#25e2f4', '#8c2bee', '#e830ab', '#0d7ff2'],
  hues = 36,    // seconds for a walk through all hues, 0 keeps the colours
  size = 300,   // px
  seconds = 15, // one round through the six shapes
}) {
  const look = {
    '--colors': colors.join(', '),
    '--turning': colors.map(turning).join(', '),
    '--hues': `${hues}s`,
    '--size': `${size}px`,
    '--seconds': `${seconds}s`,
  }
  return (
    <div className={styles.stage} style={look} onPointerMove={lean} onPointerDown={lean} aria-hidden="true">
      <div className={styles.blob} />
      <div className={styles.glass} />
    </div>
  )
}
