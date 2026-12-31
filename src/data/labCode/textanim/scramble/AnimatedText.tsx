'use client'

// Text that is drawn at random until one letter after the other is right. No packages needed.
import { type CSSProperties, useEffect, useState } from 'react'
import { startScramble } from './startScramble'
import styles from './AnimatedText.module.css'

type Props = {
  text?: string
  pace?: number // ms
}

export default function AnimatedText({ text = 'Hello World!', pace = 80 }: Props) {
  const [{ letters, solved }, setNow] = useState({ letters: [...text], solved: text.length })

  useEffect(() => startScramble(text, pace, (letters, solved) => setNow({ letters, solved })), [text, pace])

  return (
    <p className={styles.text}>
      <span className={styles.spoken}>{text}</span>
      <span className={styles.letters} style={{ '--count': letters.length } as CSSProperties} aria-hidden="true">
        {letters.map((letter, i) => (
          <span key={i} className={`${styles.letter} ${i < solved ? styles.right : ''}`}>{letter}</span>
        ))}
      </span>
    </p>
  )
}
