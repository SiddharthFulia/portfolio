// Letters that rise out of a blur. Needs Tailwind CSS 3.4 or 4.

// Only the start is written down. The end is how the letter looks anyway.
const KEYFRAMES = '@keyframes text-rise { from { opacity: 0; translate: 0 20px; filter: blur(4px) } }'

// As large as the number of letters allows: they always fit into one line.
const LETTERS = [
  'block whitespace-pre text-center font-mono font-bold leading-tight',
  '[font-size:min(6.5rem,143cqw/var(--count))]',
].join(' ')

// --i is the number of the letter. "backwards" holds it in the first keyframe, unseen,
// until its delay is over.
const LETTER = [
  'inline-block [animation:text-rise_0.4s_ease_backwards] motion-reduce:[animation:none]',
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
