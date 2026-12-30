// The text is there from the start, and the letters light up in time. Needs Tailwind CSS 3.4 or 4.

// Only the start is written down. The end is how the letter looks anyway.
const KEYFRAMES = `
  @keyframes text-light-up {
    from { color: rgb(255 255 255 / 0.2); text-shadow: none; scale: 1 }
  }
`

// As large as the number of letters allows: they always fit into one line.
const LETTERS = [
  'block whitespace-pre text-center font-mono font-bold leading-tight',
  '[font-size:min(6.5rem,143cqw/var(--count))]',
].join(' ')

// --i is the number of the letter. "backwards" keeps it in the first keyframe, unlit,
// until its delay is over.
const LETTER = [
  'inline-block [scale:1.05] motion-reduce:[animation:none]',
  '[text-shadow:0_0_20px_currentColor,0_0_40px_color-mix(in_srgb,currentColor_53%,transparent)]',
  '[animation:text-light-up_0.3s_backwards]',
  '[animation-delay:calc(var(--pace)*2*var(--i))]',
].join(' ')

export default function AnimatedText({ text = 'Hello World!', pace = 80, first = '#22d3ee' }) { // pace in ms
  const letters = [...text]
  return (
    <p className="[container-type:inline-size]" style={{ '--pace': `${pace}ms` }}>
      <style>{KEYFRAMES}</style>
      <span className="sr-only">{text}</span>
      <span className={LETTERS} style={{ '--count': letters.length }} aria-hidden="true">
        {letters.map((letter, i) => (
          <span key={i} className={LETTER} style={{ '--i': i, color: first }}>{letter}</span>
        ))}
      </span>
    </p>
  )
}
