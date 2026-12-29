// Numbers that roll to their new value, digit by digit.
//
//   <Roll value="1,204" />        rolls whenever the value changes, and once on
//                                 arrival (from zero) unless `quiet`
//
// Outside the half second of rolling this is plain text: same width, readable
// by screen readers, selectable. Not for values that follow a slider.
import { useLayoutEffect, useRef, useState } from 'react'
import { onScreen, play, still } from './play'

const isDigit = (c) => c >= '0' && c <= '9'

// Digits between two values, at most six steps, in the direction of change.
function steps(from, to, up) {
  const a = isDigit(from) ? +from : 0
  const b = +to
  const n = up ? (b - a + 10) % 10 : (a - b + 10) % 10
  const all = Array.from({ length: n + 1 }, (_, i) => (up ? a + i : a - i + 10) % 10)
  return all.length > 6 ? [all[0], ...all.slice(-5)] : all
}

const amount = (s) => parseFloat(s.replace(/[^\d.-]/g, '')) || 0

function Digits({ from, to, onEnd }) {
  const root = useRef(null)
  const up = amount(to) >= amount(from)
  useLayoutEffect(() => {
    const strips = [...root.current.querySelectorAll('[data-strip]')]
    // Gradient text is painted by an ancestor, which moving digits are not part
    // of: hand each digit its own slice of the same gradient.
    if (/^(transparent|rgba\(.*, 0\))$/.test(getComputedStyle(root.current).color)) {
      const all = root.current.getBoundingClientRect()
      strips.forEach((el) => [...el.children].forEach((d) => {
        d.className = 'text-grad'
        d.style.backgroundSize = `${all.width}px 100%`
        d.style.backgroundPosition = `${all.left - el.getBoundingClientRect().left}px 0`
      }))
    }
    let last = null
    strips.forEach((el, i) => {
      const far = `0 ${-100 * (1 - 1 / el.children.length)}%`
      last = play(el, up ? [{ translate: '0 0' }, { translate: far }] : [{ translate: far }, { translate: '0 0' }], {
        duration: 460, delay: Math.min(i * 28, 140), fill: 'both',
      }) || last
    })
    if (!last) { onEnd(); return undefined }
    last.addEventListener('finish', onEnd)
    return () => last.removeEventListener('finish', onEnd)
    // one run per mount: a new value mounts a new run
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const chars = [...to]
  const old = [...from].reverse()
  return (
    <span ref={root} data-rolling>
      {chars.map((c, i) => {
        const was = old[chars.length - 1 - i] ?? ''
        if (!isDigit(c) || was === c) return c
        const list = steps(was, c, up)
        return (
          <span key={i} className="mo-cell">
            <span>{c}</span>
            <span data-strip aria-hidden>
              {(up ? list : [...list].reverse()).map((d, k) => <span key={k}>{d}</span>)}
            </span>
          </span>
        )
      })}
    </span>
  )
}

const zeros = (s) => s.replace(/\d/g, '0')

export default function Roll({ value, quiet = false, className = '' }) {
  const text = value == null ? '' : String(value)
  const root = useRef(null)
  const shown = useRef(null)
  const runs = useRef(0)
  const [run, setRun] = useState(null)

  useLayoutEffect(() => () => { shown.current = null }, [])
  useLayoutEffect(() => {
    const before = shown.current
    shown.current = text
    if (before === text || still() || !/\d/.test(text) || text.length > 24) { setRun(null); return undefined }
    if (before === null) {
      if (quiet) return undefined
      return onScreen(root.current, () => setRun({ from: zeros(text), to: text, id: ++runs.current }))
    }
    setRun({ from: /\d/.test(before) ? before : zeros(text), to: text, id: ++runs.current })
    return undefined
  }, [text, quiet])

  return (
    <span ref={root} className={className}>
      {run && run.to === text ? <Digits key={run.id} from={run.from} to={run.to} onEnd={() => setRun(null)} /> : text}
    </span>
  )
}
