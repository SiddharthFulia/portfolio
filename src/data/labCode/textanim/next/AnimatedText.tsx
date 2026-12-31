// Animated text, cut into letters. The movement is in the CSS. No packages needed.
// It needs no JavaScript in the browser, so it can stay a server component.
import type { CSSProperties } from 'react'
import styles from './AnimatedText.module.css'

type Props = {
  text?: string
  pace?: number // ms
}

export default function AnimatedText({ text = 'Hello World!', pace = 80 }: Props) {
  const letters = [...text]
  return (
    <p className={styles.text} style={{ '--pace': `${pace}ms` } as CSSProperties}>
      <span className={styles.spoken}>{text}</span>
      <span className={styles.letters} style={{ '--count': letters.length } as CSSProperties} aria-hidden="true">
        {letters.map((letter, i) => (
          <span key={i} className={styles.letter} style={{ '--i': i } as CSSProperties}>{letter}</span>
        ))}
      </span>
    </p>
  )
}
