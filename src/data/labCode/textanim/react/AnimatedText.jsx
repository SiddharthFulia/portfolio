// Animated text, cut into letters. The movement is in the CSS. No packages needed.
// To play it again give it another key: <AnimatedText key={turn} />
import styles from './AnimatedText.module.css'

export default function AnimatedText({ text = 'Hello World!', pace = 80 }) { // pace in ms
  const letters = [...text]
  return (
    <p className={styles.text} style={{ '--pace': `${pace}ms` }}>
      <span className={styles.spoken}>{text}</span>
      <span className={styles.letters} style={{ '--count': letters.length }} aria-hidden="true">
        {letters.map((letter, i) => (
          <span key={i} className={styles.letter} style={{ '--i': i }}>{letter}</span>
        ))}
      </span>
    </p>
  )
}
