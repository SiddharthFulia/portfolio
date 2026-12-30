// Code to read, with numbers, colours and the lines of the current step lit.
import { memo, useEffect, useMemo, useRef } from 'react'
import { still } from '../../components/redesign/motion'
import { highlight } from './highlight'

export const Tokens = memo(({ of }) => of.map(([kind, text], i) => <span key={i} data-k={kind}>{text}</span>), (a, b) => a.of.length === b.of.length && a.of.every(([k, t], i) => k === b.of[i][0] && t === b.of[i][1]))
Tokens.displayName = 'Tokens'

export default function CodeView({ code, lang, lit = [], label }) {
  const lines = useMemo(() => highlight(code, lang), [code, lang]), box = useRef(null)
  const first = lit[0], end = lit.at(-1)
  // Follows the lit lines inside its own frame, never by moving the page.
  useEffect(() => {
    const el = box.current, a = el?.querySelector(`[data-n="${first}"]`), b = el?.querySelector(`[data-n="${end}"]`)
    if (!a || el.scrollHeight <= el.clientHeight + 2) return
    const top = a.offsetTop, low = b.offsetTop + b.offsetHeight
    if (top < el.scrollTop + 24 || low > el.scrollTop + el.clientHeight - 24) el.scrollTo({ top: Math.max(0, (top + low - el.clientHeight) / 2), behavior: still() ? 'auto' : 'smooth' })
  }, [first, end])
  return (
    <div ref={box} className="alg-code" tabIndex={0} role="region" aria-label={label} data-lenis-prevent>
      <pre><code>{lines.map((of, i) => <span key={i} className="alg-row" data-n={i + 1} data-lit={lit.includes(i + 1) || undefined}><i aria-hidden>{i + 1}</i><span><Tokens of={of} />{'\n'}</span></span>)}</code></pre>
    </div>
  )
}

/** The lines of the current step alone, for small screens where the code is far below. */
export function CodeStrip({ code, lang, lit }) {
  const lines = useMemo(() => highlight(code, lang), [code, lang])
  return (
    <div className="alg-strip" aria-hidden>
      {lit.slice(0, 3).map((n) => <span key={n} className="alg-row"><i>{n}</i><span><Tokens of={lines[n - 1] ?? []} /></span></span>)}
    </div>
  )
}
