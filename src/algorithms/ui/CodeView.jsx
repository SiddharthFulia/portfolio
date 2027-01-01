// Code to read, with numbers, colours and the lines of the current step lit.
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { still } from '../../components/redesign/motion'
import { highlight } from './highlight'

const alike = (a, b) => a === b || a.length === b.length && a.every(([k, t], i) => k === b[i][0] && t === b[i][1])
const Tokens = ({ of }) => of.map(([kind, text], i) => <span key={i} data-k={kind}>{text}</span>)
/** One line of code. Drawn again only when its own text or mark changes. */
export const Line = memo(function Line({ n, of, lit, err }) {
  // How far it is indented: where the rest of a line that is too long goes on.
  const lead = of[0]?.[1].match(/^ */)[0].length ?? 0
  return <span className="alg-row" style={{ '--lead': lead }} data-n={n} data-lit={lit || undefined} data-err={err || undefined}><i aria-hidden>{n}</i><span><Tokens of={of} />{'\n'}</span></span>
}, (a, b) => a.n === b.n && a.lit === b.lit && a.err === b.err && alike(a.of, b.of))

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
      <pre><code>{lines.map((of, i) => <Line key={i} n={i + 1} of={of} lit={lit.includes(i + 1)} />)}</code></pre>
    </div>
  )
}

/** The lines of the current step alone, for small screens where the code is far below.
    `sets` has the lines of every step: all are there, so that the tallest keeps the room,
    up to four rows. What does not fit is hidden, and a note in the corner says so. */
export function CodeStrip({ code, lang, lit, sets }) {
  const box = useRef(null)
  const parts = useMemo(() => {
    const lines = highlight(code, lang), rows = code.split('\n')
    return [...new Map(sets.map((s) => [s.join(), s]))].map(([key, s]) => {
      const lead = Math.min(...s.map((n) => rows[n - 1].match(/^ */)[0].length))
      return [key, s.map((n) => [n, lines[n - 1].map(([kind, text], i) => [kind, i ? text : text.slice(lead)])])]
    })
  }, [code, lang, sets])
  const now = lit.join()
  useLayoutEffect(() => {
    const el = box.current, on = el.querySelector('[data-on]')
    el.toggleAttribute('data-more', !!on && on.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom)
  }, [now, parts])
  return (
    <div ref={box} className="alg-strip" aria-hidden>
      {parts.map(([key, rows]) => <div key={key} data-on={key === now || undefined}>{rows.map(([n, of]) => <Line key={n} n={n} of={of} />)}</div>)}
    </div>
  )
}
