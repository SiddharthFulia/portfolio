// Text that is drawn at random until one letter after the other is right. Needs Tailwind CSS 3.4 or 4.
import { useEffect, useState } from 'react'
import { startScramble } from './startScramble'

// As large as the number of letters allows: they always fit into one line.
const LETTERS = [
  'block whitespace-pre text-center font-mono font-bold leading-tight',
  '[font-size:min(6.5rem,143cqw/var(--count))]',
].join(' ')

export default function AnimatedText({
  text = 'Hello World!',
  pace = 80,          // ms
  first = '#22d3ee',  // a letter that is right
  second = '#a855f7', // one that still changes
}) {
  const [{ letters, solved }, setNow] = useState({ letters: [...text], solved: text.length })

  useEffect(() => startScramble(text, pace, (letters, solved) => setNow({ letters, solved })), [text, pace])

  return (
    <p className="[container-type:inline-size]">
      <span className="sr-only">{text}</span>
      <span className={LETTERS} style={{ '--count': letters.length }} aria-hidden="true">
        {letters.map((letter, i) => (
          <span
            key={i}
            className={i < solved ? 'transition duration-300' : 'opacity-80'}
            style={{ color: i < solved ? first : second }}
          >
            {letter}
          </span>
        ))}
      </span>
    </p>
  )
}
