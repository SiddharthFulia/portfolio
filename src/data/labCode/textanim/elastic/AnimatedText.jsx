// Every letter springs open and swings until it has its size. Needs Tailwind CSS 3.4 or 4.

// Too large, too small, a bit too large: each time it misses by less.
const KEYFRAMES = `
  @keyframes text-spring {
    0% { opacity: 0; scale: 0; rotate: 90deg }
    20% { opacity: 1; scale: 1.33; rotate: 0deg }
    50% { scale: 0.8 }
    80% { scale: 1.07 }
  }
`

// As large as the number of letters allows: they always fit into one line.
const LETTERS = [
  'block whitespace-pre text-center font-mono font-bold leading-tight',
  '[font-size:min(6.5rem,143cqw/var(--count))]',
].join(' ')

// --i is the number of the letter. "backwards" holds it in the first keyframe, unseen,
// until its delay is over.
const LETTER = [
  'inline-block motion-reduce:[animation:none]',
  '[animation:text-spring_calc(var(--pace)*10)_ease-in-out_backwards]',
  '[animation-delay:calc(var(--pace)*2*var(--i))]',
].join(' ')

export default function AnimatedText({
  text = 'Hello World!',
  pace = 80,          // ms
  first = '#22d3ee',  // colour of the first letter
  second = '#a855f7', // and of the last
}) {
  const letters = [...text]
  return (
    <p className="[container-type:inline-size]" style={{ '--pace': `${pace}ms` }}>
      <style>{KEYFRAMES}</style>
      <span className="sr-only">{text}</span>
      <span className={LETTERS} style={{ '--count': letters.length }} aria-hidden="true">
        {letters.map((letter, i) => (
          <span
            key={i}
            className={LETTER}
            style={{ '--i': i, color: `color-mix(in srgb, ${second} ${(100 * i) / letters.length}%, ${first})` }}
          >
            {letter}
          </span>
        ))}
      </span>
    </p>
  )
}
