// One letter after the other, with a caret behind the newest. Needs Tailwind CSS 3.4 or 4.

const KEYFRAMES = `
  @keyframes text-appear { from { opacity: 0 } }
  @keyframes text-caret { from, to { box-shadow: 2px 0 } }
  @keyframes text-blink { 0% { box-shadow: 2px 0 } 50% { box-shadow: none } }
`

// As large as the number of letters allows: they always fit into one line.
const LETTERS = [
  'block whitespace-pre text-center font-mono font-bold leading-tight',
  '[font-size:min(6.5rem,143cqw/var(--count))]',
].join(' ')

// --i is the number of the letter, so its delay is all it needs to know. The caret is a
// shadow: a border would push the next letter to the side. Behind the last one it blinks.
const LETTER = [
  'inline-block [--delay:calc(var(--pace)*var(--i))] motion-reduce:[animation:none]',
  '[animation:text-appear_0.12s_var(--delay)_backwards,text-caret_var(--pace)_var(--delay)]',
  'motion-safe:last:[animation:text-appear_0.12s_var(--delay)_backwards,text-blink_1s_var(--delay)_steps(1)_infinite]',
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
