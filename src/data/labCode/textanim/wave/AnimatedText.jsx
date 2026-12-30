// Letters that swing up and down without end. Needs Tailwind CSS 3.4 or 4.

const KEYFRAMES = '@keyframes text-wave { 0%, 100% { translate: 0 -15px } 50% { translate: 0 15px } }'

// As large as the number of letters allows: they always fit into one line.
const LETTERS = [
  'block whitespace-pre text-center font-mono font-bold leading-tight',
  '[font-size:min(6.5rem,143cqw/var(--count))]',
].join(' ')

// --i is the number of the letter. The delay is negative, so every letter is a little
// further along than the one before it: that turns one movement into a wave.
const LETTER = [
  'inline-block [text-shadow:0_0_10px_color-mix(in_srgb,currentColor_27%,transparent)] motion-reduce:[animation:none]',
  '[animation:text-wave_calc(var(--pace)*42)_ease-in-out_infinite]',
  '[animation-delay:calc(var(--pace)*var(--i)*-3.3)]',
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
