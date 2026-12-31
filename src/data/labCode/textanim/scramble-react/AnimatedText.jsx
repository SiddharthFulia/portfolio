// Text that is drawn at random until one letter after the other is right. No packages needed.
import { useEffect, useState } from 'react'
import { startScramble } from './startScramble'
import styles from './AnimatedText.module.css'

export default function AnimatedText({ text = 'Hello World!', pace = 80 }) { // pace in ms
  const [{ letters, solved }, setNow] = useState({ letters: [...text], solved: text.length })

  useEffect(() => startScramble(text, pace, (letters, solved) => setNow({ letters, solved })), [text, pace])

  return (
    <p className={styles.text}>
      <span className={styles.spoken}>{text}</span>
      <span className={styles.letters} style={{ '--count': letters.length }} aria-hidden="true">
        {letters.map((letter, i) => (
          <span key={i} className={`${styles.letter} ${i < solved ? styles.right : ''}`}>{letter}</span>
        ))}
      </span>
    </p>
  )
}
