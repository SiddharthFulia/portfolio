// Every hue runs through the letters without end. Needs Tailwind CSS 3.4 or 4.

// Six stops are enough: from one to the next the straight way is the way around the wheel.
const KEYFRAMES = `
  @keyframes text-hues {
    0%, 100% { color: hsl(0 80% 60%) }
    16.7% { color: hsl(60 80% 60%) }
    33.3% { color: hsl(120 80% 60%) }
    50% { color: hsl(180 80% 60%) }
    66.7% { color: hsl(240 80% 60%) }
    83.3% { color: hsl(300 80% 60%) }
  }
  @keyframes text-breathe { 0%, 100% { scale: 0.9 } 50% { scale: 1.1 } }
`

// As large as the number of letters allows: they always fit into one line.
const LETTERS = [
  'block whitespace-pre text-center font-mono font-bold leading-tight',
  '[font-size:min(6.5rem,143cqw/var(--count))]',
].join(' ')

// --i is the number of the letter. The delay is negative, so every letter is a little
// further along than the one before it.
const LETTER = [
  'inline-block motion-reduce:[animation:none]',
  '[text-shadow:0_0_15px_currentColor,0_0_30px_color-mix(in_srgb,currentColor_65%,black)]',
  '[--delay:calc(var(--pace)*var(--i)*-10)]',
  '[animation:text-hues_calc(var(--pace)*120)_linear_var(--delay)_infinite,text-breathe_calc(var(--pace)*63)_ease-in-out_var(--delay)_infinite]',
].join(' ')

export default function AnimatedText({ text = 'Hello World!', pace = 80 }) { // pace in ms
  const letters = [...text]
  return (
    <p className="[container-type:inline-size]" style={{ '--pace': `${pace}ms` }}>
      <style>{KEYFRAMES}</style>
      <span className="sr-only">{text}</span>
      <span className={LETTERS} style={{ '--count': letters.length }} aria-hidden="true">
        {letters.map((letter, i) => (
          <span key={i} className={LETTER} style={{ '--i': i, color: `hsl(${i * 30} 80% 60%)` }}>{letter}</span>
        ))}
      </span>
    </p>
  )
}
