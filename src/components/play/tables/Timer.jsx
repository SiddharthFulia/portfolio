// The clock of one player: a dial whose hand goes round once a minute, and the time in
// numbers. It runs from what the server said, on the server's clock, so a page that
// slept shows the right time at once.
import { useEffect, useRef } from 'react'
import { getSfx } from '../../arcade/sfx'
import { serverTick } from '../net/link.js'
import { STEP_MS } from '../shared/protocol.js'

const LOW = 30_000, LAST = 10_000
export const clockText = (ms) => {
  if (ms < LAST) return `0:0${(Math.floor(ms / 100) / 10).toFixed(1)}`
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** left: ms at the tick `since`. of: with how many ms the game began. ticks: whether the last seconds are heard. */
export default function Timer({ left, since, running, of, name, ticks }) {
  const box = useRef(null), text = useRef(null), hand = useRef(null), pie = useRef(null), kept = useRef({})

  useEffect(() => {
    let timer = 0, heard = 0
    // When the game is over the clock stays where it was.
    const before = kept.current
    const from = running || before.left !== left || before.since !== since ? left : before.shown ?? left
    kept.current = { left, since, shown: from }
    const show = () => {
      const tick = serverTick(), ms = Math.max(0, running && tick !== null ? left - Math.max(0, tick - since) * STEP_MS : from)
      kept.current.shown = ms
      text.current.textContent = clockText(ms)
      hand.current.style.transform = `rotate(${ms * -0.006}deg)`
      pie.current.style.strokeDashoffset = 1 - Math.min(1, ms / of)
      box.current.dataset.low = ms < LAST ? 'last' : ms < LOW ? 'low' : ''
      if (!running) return
      const s = Math.ceil(ms / 1000)
      if (ticks && ms < LAST && s !== heard && ms > 0) { heard = s; getSfx().tick() }
      // The next change of the numbers; the hand of the dial glides there by itself.
      timer = setTimeout(show, ms < LAST + 200 ? 50 : Math.min(250, (ms % 1000) + 5))
    }
    show()
    const back = () => { if (!document.hidden) { clearTimeout(timer); show() } }
    document.addEventListener('visibilitychange', back)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', back) }
  }, [left, since, running, of, ticks])

  return (
    <div ref={box} className="tb-clock" data-on={running || undefined} role="timer" aria-label={`Time of ${name}`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="22" className="tb-rim" />
        <circle cx="24" cy="24" r="19" className="tb-face" />
        <circle ref={pie} cx="24" cy="24" r="9" className="tb-pie" pathLength="1" transform="rotate(-90 24 24)" />
        <path d="M24 7v4M41 24h-4M24 41v-4M7 24h4" className="tb-hours" />
        <path ref={hand} d="M24 28V10" className="tb-hand" />
        <circle cx="24" cy="24" r="2.4" className="tb-pin" />
      </svg>
      <b ref={text} />
    </div>
  )
}
